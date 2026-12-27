import {HumanBodyAnimator} from './body-engine.js';
import {FacialAnimator} from './facial-engine.js';
import {clamp,smooth} from './motion.js';
import {sampleMocap,slerp} from './mocap.js';
import {armTarget,elbowSolution,between,rotate,sub,unit,handOrientation} from './conversational.js';
import {mouthPose,gesturePose,naturalBlink,eyeFocus,fingerPose,expressionPose} from './speaking-motion.js';
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv=q=>[-q[0],-q[1],-q[2],q[3]], Q=(x,y,z,a)=>[x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2)], I=[0,0,0,1];
function mat(q,t=[0,0,0]){const[x,y,z,w]=q;return new Float32Array([1-2*y*y-2*z*z,2*x*y+2*z*w,2*x*z-2*y*w,0,2*x*y-2*z*w,1-2*x*x-2*z*z,2*y*z+2*x*w,0,2*x*z+2*y*w,2*y*z-2*x*w,1-2*x*x-2*y*y,0,...t,1])}
function mul(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o}
export class AvatarPoseEngine {
 constructor(D,timing,captureData,alignment=null){this.facial=new FacialAnimator(alignment);this.body=new HumanBodyAnimator(alignment,captureData);this.bodyMode=alignment?'stage3':'stage2';this.faceMode=alignment?'enhanced':'stage1';this.D=D;this.timing=timing;this.captureData=captureData;this.mouth={};this.gesture={};this.capturePose={};this.targets={};this.listeningBlend=0;this.face={};this.motionMode='capture';}
 sample(voice,now,dt,{enter=0,leave=0,reduced=false}={}) {
 let {D,timing,captureData,mouth,gesture,capturePose,targets,listeningBlend,face,motionMode}=this;
 const t=now/1000,playing=!!voice.playing,world=[],rotation=[],local=[];
 mouth=mouthPose(timing,voice,mouth,dt);gesture=gesturePose(timing,voice,gesture,dt);capturePose=sampleMocap(captureData,voice,reduced?'procedural':motionMode,dt,capturePose);
 let blink=naturalBlink(t,voice),eye=eyeFocus(t,voice,reduced?{}:gesture);
 listeningBlend+=(Number(!!voice.listening)-listeningBlend)*(1-Math.exp(-dt/.35));
 face=expressionPose(voice,gesture,mouth,face,dt);
 const arms={};
 const human=this.bodyMode==='stage3'&&motionMode==='capture'?this.body.frame(voice,dt,now,{enter,leave,reduced}):null;
 const travel=enter||leave, tp=travel?clamp((now-travel)/850):1, step=reduced?0:Math.sin(tp*Math.PI*4)*Math.sin(tp*Math.PI), walkWeight=travel&&!reduced?Math.sin(tp*Math.PI):0;
 const travelZ=enter?-.32*(1-smooth(tp)):leave?-.32*smooth(tp):0;
 if(voice.expression==='blink')blink=Math.max(blink,Math.max(0,1-Math.abs((voice.expressionTime||0)-.12)/.12));
 const L=reduced?0:human?human.strengths[1]:gesture.left||0,R=reduced?0:human?human.strengths[-1]:gesture.right||0;
 const lift=gesture.engaged||0;
 const smile=face.smile*(1-Math.min(.66,(mouth.jawOpen||0)*2.4+(mouth.PP||0)*.5));
 const brow=face.brow;let lookX=eye.x,lookY=eye.y,headAdjust=[0,0,0],diagnostics=null;
 const thinking=voice.expression==='thinking';
 let f={...mouth,eyeBlinkLeft:blink,eyeBlinkRight:blink,
 eyeLookInLeft:Math.max(0,-lookX)*.35,eyeLookOutLeft:Math.max(0,lookX)*.35,
 eyeLookOutRight:Math.max(0,-lookX)*.35,eyeLookInRight:Math.max(0,lookX)*.35,
 eyeLookUpLeft:Math.max(0,lookY)*.4,eyeLookUpRight:Math.max(0,lookY)*.4,
 eyeLookDownLeft:Math.max(0,-lookY)*.4,eyeLookDownRight:Math.max(0,-lookY)*.4,
 browInnerUp:brow+listeningBlend*.075+(thinking?.12:0),browOuterUpLeft:brow*.55+L*.065,browOuterUpRight:brow*.55+R*.065,
 browDownLeft:face.focus*.62,browDownRight:face.focus*.41,eyeSquintLeft:(face.squint+smile*.11)*(1-blink),eyeSquintRight:(face.squint*.88+smile*.09)*(1-blink),eyeWideLeft:face.wide*(1-blink),eyeWideRight:face.wide*.83*(1-blink),
 mouthSmileLeft:smile,mouthSmileRight:smile*.86,cheekSquintLeft:smile*.37+face.cheek,cheekSquintRight:smile*.30+face.cheek*.82};
 if(voice.expression==='open'&&!playing){f.aa=.44;f.jawOpen=.045}
 if(voice.expression==='closed'&&!playing){f.PP=.14;f.jawOpen=0;f.mouthPressLeft=.055;f.mouthPressRight=.055;f.mouthClose=.075}
 if(this.faceMode==='enhanced'){
  const expressionGesture=human?{...gesture,left:human.strengths[1],right:human.strengths[-1],
   emphasis:Math.max(gesture.emphasis||0,human.emphasis),warmth:Math.max(gesture.warmth||0,human.warmth),
   focus:Math.max(gesture.focus||0,human.focus),nod:human.body.nod}:gesture;
  const result=this.facial.frame(voice,expressionGesture,dt,{reduced,legacyMouth:mouth});
  f=result.morphs;lookX=result.lookX;lookY=result.lookY;headAdjust=result.head;diagnostics=result.diag;
 }
 function visit(i,pm,pq){const node=D.nodes[i],name=node.name||'',base=node.rotation||I;let q=base,delta=I;const applyWorld=(x,y,z,a)=>{delta=qmul(qinv(pq),qmul(Q(x,y,z,a),pq));q=qmul(delta,q)};
 const turn=reduced?0:gesture.turn||0,breath=reduced?0:Math.sin(t*1.42+.18*Math.sin(t*.37)),lean=reduced?0:gesture.lean||0,tilt=reduced?0:human?human.body.tilt:gesture.tilt||0,nod=reduced?0:human?human.body.nod:gesture.nod||0;
 if(name==='Hips'&&human){applyWorld(0,0,1,human.body.roll*.46)}
 else if(name==='Hips'){applyWorld(0,0,1,(reduced?0:.012*Math.sin(t*.46))+.018*turn+.028*step)}
 if(name==='Spine'&&human){applyWorld(0,0,1,human.body.roll*.54);applyWorld(1,0,0,human.body.pitch*.56+human.body.breath)}
 else if(name==='Spine'){applyWorld(0,0,1,(reduced?0:.019*Math.sin(t*.43))+.040*turn+.010*listeningBlend);applyWorld(1,0,0,-.021*breath+.043*lean+.028*listeningBlend)}
 if(name==='Spine2'&&human){applyWorld(0,1,0,human.body.yaw);applyWorld(1,0,0,human.body.pitch*.44-human.body.breath*.35);applyWorld(0,0,1,.018*(R-L))}
 else if(name==='Spine2'){applyWorld(0,1,0,.14*turn);applyWorld(1,0,0,.018*breath-.040*lean);applyWorld(0,0,1,.047*(R-L)+.022*step)}
 if(name==='Neck'){applyWorld(0,1,0,-.038*turn);applyWorld(1,0,0,.052*nod)}
 if(name==='Head'){applyWorld(1,0,0,.016*breath+(human ? .19 : .25)*nod+.023*listeningBlend+headAdjust[0]);applyWorld(0,1,0,-.060*turn+lookX*.30+headAdjust[1]);applyWorld(0,0,1,(human ? .65 : -.081)*tilt+.026*listeningBlend+face.tilt+headAdjust[2])}
 if(name==='LeftEye'||name==='RightEye'){q=qmul(q,Q(0,1,0,lookX));q=qmul(q,Q(1,0,0,-lookY))}
 const side=name.startsWith('Left')?1:-1,g=side===1?L:R,handPose=reduced?{}:human?human.pose[side]:side===1?gesture.poseL:gesture.poseR,spread=handPose?.open||0;
 if(/^(Left|Right)Shoulder$/.test(name)&&human){applyWorld(0,0,1,side*(side===1?human.body.leftShoulder:human.body.rightShoulder));applyWorld(0,1,0,-side*.045*g)}
 else if(/^(Left|Right)Shoulder$/.test(name)){applyWorld(0,0,1,side*(.065*g+.013*breath+.042*step));applyWorld(0,1,0,-side*.06*g)}
 if(/^(Left|Right)Arm$/.test(name)){
   // Lower the T-pose arm, then introduce small outward and forward shoulder movement.
   applyWorld(0,0,1,-side*(1.43-.19*g));applyWorld(1,0,0,-.085-.18*g);
 }
 if(/^(Left|Right)ForeArm$/.test(name)){
   // Elbow flexion alone, no repeated bend on the non-hierarchical twist helpers.
   applyWorld(1,0,0,-.60-.87*g-.035*lift);applyWorld(0,0,1,-side*(.07+.16*g));
 }
 if(/^(Left|Right)ForeArm[12]$/.test(name)){q=qmul(q,Q(0,1,0,-side*.09*g))}
 if(/^(Left|Right)Hand$/.test(name)){
   q=qmul(q,Q(0,1,0,side*(.065+.24*spread)));applyWorld(1,0,0,.07-.09*g);applyWorld(0,0,1,side*.075*g);
 }
 const finger=name.match(/Hand(Index|Middle|Ring|Pinky)([123])$/);
 if(finger){
   const rank={Index:0,Middle:1,Ring:2,Pinky:3}[finger[1]],j=Number(finger[2]);
   // Curl toward the palm, with a relaxed finger cascade and minimal splay.
   const fingerMotion=fingerPose(side,rank,j,handPose,listeningBlend,reduced?0:t);
   q=qmul(q,Q(1,0,0,fingerMotion.curl));
   if(j===1)q=qmul(q,Q(0,0,1,fingerMotion.splay));
 }
 if(/HandThumb[123]$/.test(name)){
   q=qmul(q,Q(1,0,0,.13+.055*(handPose?.precision||0)));
   if(name.endsWith('1'))q=qmul(q,Q(0,0,1,-side*(.44-.19*(handPose?.open||0)+.07*(handPose?.precision||0))));
 }
 if(!human&&capturePose.quats?.[name]&&capturePose.weight>.001){
   const influence=name==='Hips'?.13:name==='Head'||name.startsWith('Neck')?.24:name.startsWith('Spine')?.20:/Shoulder$/.test(name)?.08:0;
   q=slerp(q,capturePose.quats[name],capturePose.weight*influence);
 }
 const getChild=(n,pattern)=>(n.children||[]).map(j=>D.nodes[j]).find(v=>pattern.test(v.name||''));
 const worldAlign=(local,childVector,desired)=>{
   const current=qmul(pq,local),d=between(rotate(current,childVector),desired);
   return qmul(qinv(pq),qmul(d,current));
 };
 if(/^(Left|Right)Arm$/.test(name)){
   const elbow=getChild(node,/ForeArm$/),wrist=elbow&&getChild(elbow,/Hand$/);
   if(elbow&&wrist){
     const pivot=mul(pm,mat(base,node.translation)),shoulder=[pivot[12],pivot[13],pivot[14]];
     const guided=human?human.targets[side]:armTarget(side,gesture,capturePose,voice,t,dt,targets[side],reduced);
     targets[side]=guided;
     arms[side]=elbowSolution(shoulder,guided,Math.hypot(...elbow.translation),Math.hypot(...wrist.translation),side);
     q=worldAlign(q,elbow.translation,sub(arms[side].elbow,shoulder));
   }
 }
 if(/^(Left|Right)ForeArm$/.test(name)&&arms[side]){
   const wrist=getChild(node,/Hand$/),p=mul(pm,mat(base,node.translation));
   if(wrist)q=worldAlign(q,wrist.translation,sub(arms[side].wrist,[p[12],p[13],p[14]]));
 }
 if(/^(Left|Right)Hand$/.test(name)&&arms[side]){
   const forward=unit(sub(arms[side].wrist,arms[side].elbow));
   // Follow the forearm, then angle fingers slightly toward the centre.
   const pose=handPose;
   // Limit wrist deflection by blending the forearm direction with a relaxed,
   // slightly inward fingertip vector, rather than forcing a right angle.
   const weight=(human ? .76+.18*clamp((pose?.up||0)*2.2):.43+.45*clamp((pose?.up||0)*2.2)),direction=unit([forward[0]*weight-side*.16*(1-weight),forward[1]*weight-.91*(1-weight),forward[2]*weight+.06*(1-weight)]);
   const desired=handOrientation(direction,side,g,pose?.palm||0);
   q=qmul(qinv(pq),desired);
 }
 const qn=Math.hypot(...q);q=qn>1e-8?q.map(v=>v/qn):I;
 const m=mul(pm,mat(q,node.translation));
 // Scale the hand subtree about the wrist, not the forearm or model.
 if(/^(Left|Right)Hand$/.test(name)){for(let c=0;c<3;c++)for(let r=0;r<3;r++)m[c*4+r]*=.87;}
 world[i]=m;rotation[i]=qmul(pq,q);local[i]=q;for(const c of node.children||[])visit(c,m,rotation[i]);}
 visit(0,mat(I),I);
 Object.assign(this,{mouth,gesture,capturePose,targets,listeningBlend,face});
 return {local, morphs:f, diagnostics, bodyDiagnostics:human?{mode:'stage3',phase:human.phase,word:human.word,weight:human.weight,wristL:arms[1]?.wrist,wristR:arms[-1]?.wrist,elbowL:arms[1]?.elbow,elbowR:arms[-1]?.elbow,body:human.body}: {mode:'stage2'}, offset:human?human.offset:[.013*step,.009*Math.abs(step),travelZ], yawOffset:human?human.body.yaw*.19:.035*step};
 }
}
