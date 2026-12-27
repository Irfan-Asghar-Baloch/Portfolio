import {clamp,smooth} from './motion.js';
import {sampleMocap,slerp} from './mocap.js';
import {armTarget,elbowSolution,between,rotate,sub,unit,handOrientation} from './conversational.js';
import {mouthPose,gesturePose,naturalBlink,eyeFocus,fingerPose,expressionPose} from './speaking-motion.js';
export class IrfanRig{constructor(canvas,scene,readVoice){const self=this;this.active=true;this.ready=false;this.targetYaw=0;const setStatus=s=>{const e=document.getElementById('rig-render-note');if(e)e.textContent=s};const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});const cpu=!gl;const ctx=cpu?canvas.getContext('2d',{alpha:true}):null;
const vshader=`#version 300 es
in vec3 p;in vec3 n;in vec2 uv;in vec4 joints;in vec4 weights;
uniform mat4 skin[73];uniform vec4 cam;uniform float yaw;uniform float kind;out vec3 norm;out vec2 tex;out vec3 wp;

float softEllipse(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.79,1.07,length((p-c)/r));}
float hairMask(vec2 u){
 float x=abs(u.x-.5);float edge=.155+.52*pow(clamp(x/.50,0.,1.),1.4);
 float m=1.-smoothstep(edge-.015,edge+.027,u.y);
 float nearEar=softEllipse(u,vec2(u.x<.5?.21:.79,.438),vec2(.072,.102));
 return m*(1.-nearEar);
}
float beardMask(vec2 u){
 float x=abs(u.x-.5);
 float upper=.550-.18*pow(clamp(x/.28,0.,1.),1.5);
 // cheeks, sideburns and chin, with an untouched lip and nostril zone.
 float lower=.704-.10*pow(clamp(x/.30,0.,1.),2.);
 float m=smoothstep(upper-.025,upper+.032,u.y)*(1.-smoothstep(lower-.018,lower+.018,u.y))*(1.-smoothstep(.225,.27,x));
 float lips=softEllipse(u,vec2(.5,.521),vec2(.071,.033));
 float nose=softEllipse(u,vec2(.5,.451),vec2(.080,.033));
 float ears=softEllipse(u,vec2(u.x<.5?.22:.78,.432),vec2(.060,.090));
 float moustache=softEllipse(u,vec2(.5,.486),vec2(.079,.025));
 return max(m,moustache)*(1.-lips)*(1.-nose)*(1.-ears);
}

void main(){mat4 M=skin[int(joints.x)]*weights.x+skin[int(joints.y)]*weights.y+skin[int(joints.z)]*weights.z+skin[int(joints.w)]*weights.w;vec3 styled=p;vec3 x=(M*vec4(styled,1.)).xyz;vec3 N=mat3(M)*n;float c=cos(yaw),s=sin(yaw);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);x=R*x;wp=x;norm=R*N;tex=uv;float d=max(.5,cam.w-x.z);gl_Position=vec4((x.x*cam.x)/d,((x.y-cam.z)*cam.y)/d,-x.z*.1,1.);}`;
const fshader=`#version 300 es
precision highp float;in vec3 norm;in vec2 tex;in vec3 wp;uniform sampler2D base;uniform sampler2D normalMap;uniform float hasNormal;uniform vec4 factor;uniform float kind;out vec4 outColor;
float softEllipse(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.79,1.07,length((p-c)/r));}
float hairMask(vec2 u){
 float x=abs(u.x-.5);float edge=.155+.52*pow(clamp(x/.50,0.,1.),1.4);
 float m=1.-smoothstep(edge-.015,edge+.027,u.y);
 float nearEar=softEllipse(u,vec2(u.x<.5?.21:.79,.438),vec2(.072,.102));
 return m*(1.-nearEar);
}
float beardMask(vec2 u){
 float x=abs(u.x-.5);
 float upper=.550-.18*pow(clamp(x/.28,0.,1.),1.5);
 // cheeks, sideburns and chin, with an untouched lip and nostril zone.
 float lower=.704-.10*pow(clamp(x/.30,0.,1.),2.);
 float m=smoothstep(upper-.025,upper+.032,u.y)*(1.-smoothstep(lower-.018,lower+.018,u.y))*(1.-smoothstep(.225,.27,x));
 float lips=softEllipse(u,vec2(.5,.521),vec2(.071,.033));
 float nose=softEllipse(u,vec2(.5,.451),vec2(.080,.033));
 float ears=softEllipse(u,vec2(u.x<.5?.22:.78,.432),vec2(.060,.090));
 float moustache=softEllipse(u,vec2(.5,.486),vec2(.079,.025));
 return max(m,moustache)*(1.-lips)*(1.-nose)*(1.-ears);
}

void main(){vec4 a=texture(base,tex)*factor; if(kind==2.){float l=dot(a.rgb,vec3(.299,.587,.114));a.rgb=vec3(.045,.051,.054)+l*vec3(.27,.28,.29);}
 if(kind==3.){float l=dot(a.rgb,vec3(.299,.587,.114));float iris=(1.-smoothstep(.35,.66,l))*smoothstep(.06,.17,l);a.rgb=mix(a.rgb,vec3(l*.66,l*.48,l*.34),iris*.82);}
 vec3 N=normalize(norm);
 if(hasNormal>.5){vec3 dp1=dFdx(wp),dp2=dFdy(wp);vec2 du1=dFdx(tex),du2=dFdy(tex);vec3 T=cross(dp2,N)*du1.x+cross(N,dp1)*du2.x;vec3 B=cross(dp2,N)*du1.y+cross(N,dp1)*du2.y;float inv=inversesqrt(max(1e-8,max(dot(T,T),dot(B,B))));vec3 map=texture(normalMap,tex).xyz*2.-1.;map.xy*=.38;N=normalize(mat3(T*inv,B*inv,N)*map);}
 vec3 L=normalize(vec3(-.48,.82,1.));vec3 fill=normalize(vec3(.73,.27,.55));float d=kind==4.?.58+.36*max(0.,dot(N,L))+.17*max(0.,dot(N,fill)):.82+.14*max(0.,dot(N,L))+.05*max(0.,dot(N,fill));float h=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),kind==3.?55.:34.)*(kind==3.?.12:.012);outColor=vec4(a.rgb*d+h,a.a);}`;
const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
let program,U;if(!cpu){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vshader));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fshader));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
U=Object.fromEntries(['skin[0]','cam','yaw','base','normalMap','hasNormal','factor','kind'].map(k=>[k,gl.getUniformLocation(program,k)]));gl.uniform1i(U.base,0);gl.uniform1i(U.normalMap,1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv=q=>[-q[0],-q[1],-q[2],q[3]], Q=(x,y,z,a)=>[x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2)], I=[0,0,0,1];
function mat(q,t=[0,0,0]){const[x,y,z,w]=q;return new Float32Array([1-2*y*y-2*z*z,2*x*y+2*z*w,2*x*z-2*y*w,0,2*x*y-2*z*w,1-2*x*x-2*z*z,2*y*z+2*x*w,0,2*x*z+2*y*w,2*y*z-2*x*w,1-2*x*x-2*y*y,0,...t,1])}
function mul(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o}
let test='',until=0,shape='',camera='presenter',mouth={},gesture={},last=0,meshes=[],D,ibm,timing,world=[],rotation=[];let enter=0,leave=0,yaw=0,captureData=null,capturePose={},motionMode='capture',targets={},listeningBlend=0,face={};
this.setMotionMode=mode=>{motionMode=mode};

const neutralTex=()=>{let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));return t};
async function init(){
 const [data,t,moc]=await Promise.all([fetch(new URL('./rig/model.glb',document.baseURI)).then(r=>r.arrayBuffer()),fetch(new URL('./rig/speaking-cues.json',document.baseURI)).then(r=>r.json()),fetch(new URL('./rig/mocap.json',document.baseURI)).then(r=>r.json())]);timing=t;captureData=moc;const dv=new DataView(data),len=dv.getUint32(12,true);D=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,len)));const offset=28+len;
 function accessor(k){let a=D.accessors[k],v=D.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],bs=C.BYTES_PER_ELEMENT,loc=offset+(v.byteOffset||0)+(a.byteOffset||0);if(!v.byteStride||v.byteStride===n*bs)return new C(data,loc,n*a.count);let out=new C(n*a.count);for(let i=0;i<a.count;i++)out.set(new C(data,loc+i*v.byteStride,n),i*n);return out}
 ibm=accessor(D.skins[0].inverseBindMatrices);
 const white=cpu?{data:new Uint8ClampedArray([255,255,255,255]),w:1,h:1}:neutralTex(), textures=await Promise.all(D.images.map(async im=>{let v=D.bufferViews[im.bufferView],bitmap=await createImageBitmap(new Blob([new Uint8Array(data,offset+(v.byteOffset||0),v.byteLength)],{type:im.mimeType}));if(cpu){let c=document.createElement('canvas');c.width=Math.min(bitmap.width,512);c.height=Math.min(bitmap.height,512);let g=c.getContext('2d');g.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();return {data:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}}let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);bitmap.close();return t}));
 for(const m of D.meshes)for(const p of m.primitives){let material=D.materials[p.material];if(material.name.includes('Cornea')||material.name==='AvatarEyelashes')continue;let pos=accessor(p.attributes.POSITION),norm=accessor(p.attributes.NORMAL);const targets=(p.targets||[]).map((target,i)=>({name:m.extras.targetNames[i],p:target.POSITION!==undefined?accessor(target.POSITION):null,n:target.NORMAL!==undefined?accessor(target.NORMAL):null}));if(cpu){meshes.push({pos,norm,wp:new Float32Array(pos.length),wn:new Float32Array(norm.length),targets,joints:accessor(p.attributes.JOINTS_0),weights:accessor(p.attributes.WEIGHTS_0),uv:accessor(p.attributes.TEXCOORD_0),indices:accessor(p.indices),tex:textures[material.pbrMetallicRoughness?.baseColorTexture?.index]||white,factor:material.pbrMetallicRoughness?.baseColorFactor||[1,1,1,1],kind:material.name==='AvatarHead'?1:material.name==='outfit'?2:material.name.includes('Eyeball')?3:/Charcoal|White cotton|Tailored/.test(material.name)?4:0});continue}const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 function attr(name,arr,size,dynamic=false){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,arr instanceof Uint16Array?gl.UNSIGNED_SHORT:arr instanceof Uint8Array?gl.UNSIGNED_BYTE:gl.FLOAT,false,0,0);return b}
 const pb=attr('p',pos,3,true),nb=attr('n',norm,3,true);attr('uv',accessor(p.attributes.TEXCOORD_0),2);attr('joints',accessor(p.attributes.JOINTS_0),4);attr('weights',accessor(p.attributes.WEIGHTS_0),4);
 const index=accessor(p.indices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
 meshes.push({vao,pb,nb,pos,norm,wp:new Float32Array(pos.length),wn:new Float32Array(norm.length),targets,indexType:index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,count:index.length,tex:textures[material.pbrMetallicRoughness?.baseColorTexture?.index]||white,normalTex:textures[material.normalTexture?.index]||white,hasNormal:material.normalTexture?1:0,factor:material.pbrMetallicRoughness?.baseColorFactor||[1,1,1,1],kind:material.name==='AvatarHead'?1:material.name==='outfit'?2:material.name.includes('Eyeball')?3:/Charcoal|White cotton|Tailored/.test(material.name)?4:0});
 }
 self.ready=true;scene.classList.add('rig-ready');document.getElementById('ask-launch').classList.add('rig-is-ready');setStatus('Rigged 3D model loaded');requestAnimationFrame(frame);
}
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.20,(now-(last||now-16))/1000);if(now-last<(cpu?42:14))return;last=now;
 if(!self.active||canvas.clientWidth<5||canvas.clientHeight<5)return;let voice=readVoice()||{},playing=!!voice.playing,t=now/1000,active=false,phase=0,env=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 mouth=mouthPose(timing,voice,mouth,dt);gesture=gesturePose(timing,voice,gesture,dt);capturePose=sampleMocap(captureData,voice,reduced?'procedural':motionMode,dt,capturePose);
 let blink=naturalBlink(t,voice),eye=eyeFocus(t,voice,reduced?{}:gesture);
 listeningBlend+=(Number(!!voice.listening)-listeningBlend)*(1-Math.exp(-dt/.35));
 face=expressionPose(voice,gesture,mouth,face,dt);
 const arms={};
 const travel=enter||leave, tp=travel?clamp((now-travel)/850):1, step=reduced?0:Math.sin(tp*Math.PI*4)*Math.sin(tp*Math.PI), walkWeight=travel&&!reduced?Math.sin(tp*Math.PI):0;
 const travelZ=enter?-.32*(1-smooth(tp)):leave?-.32*smooth(tp):0;
 if(voice.expression==='blink')blink=Math.max(blink,Math.max(0,1-Math.abs((voice.expressionTime||0)-.12)/.12));
 const L=reduced?0:gesture.left||0,R=reduced?0:gesture.right||0;
 const lift=gesture.engaged||0;
 const smile=face.smile*(1-Math.min(.66,(mouth.jawOpen||0)*2.4+(mouth.PP||0)*.5));
 const brow=face.brow,lookX=eye.x,lookY=eye.y;
 const thinking=voice.expression==='thinking';
 const f={...mouth,eyeBlinkLeft:blink,eyeBlinkRight:blink,
 eyeLookInLeft:Math.max(0,-lookX)*.35,eyeLookOutLeft:Math.max(0,lookX)*.35,
 eyeLookOutRight:Math.max(0,-lookX)*.35,eyeLookInRight:Math.max(0,lookX)*.35,
 eyeLookUpLeft:Math.max(0,lookY)*.4,eyeLookUpRight:Math.max(0,lookY)*.4,
 eyeLookDownLeft:Math.max(0,-lookY)*.4,eyeLookDownRight:Math.max(0,-lookY)*.4,
 browInnerUp:brow+listeningBlend*.075+(thinking?.12:0),browOuterUpLeft:brow*.55+L*.065,browOuterUpRight:brow*.55+R*.065,
 browDownLeft:face.focus*.62,browDownRight:face.focus*.41,eyeSquintLeft:(face.squint+smile*.11)*(1-blink),eyeSquintRight:(face.squint*.88+smile*.09)*(1-blink),eyeWideLeft:face.wide*(1-blink),eyeWideRight:face.wide*.83*(1-blink),
 mouthSmileLeft:smile,mouthSmileRight:smile*.86,cheekSquintLeft:smile*.37+face.cheek,cheekSquintRight:smile*.30+face.cheek*.82};
 if(voice.expression==='open'&&!playing){f.aa=.44;f.jawOpen=.045}
 if(voice.expression==='closed'&&!playing){f.PP=.14;f.jawOpen=0;f.mouthPressLeft=.055;f.mouthPressRight=.055;f.mouthClose=.075}
 function visit(i,pm,pq){const node=D.nodes[i],name=node.name||'',base=node.rotation||I;let q=base,delta=I;const applyWorld=(x,y,z,a)=>{delta=qmul(qinv(pq),qmul(Q(x,y,z,a),pq));q=qmul(delta,q)};
 const turn=reduced?0:gesture.turn||0,breath=reduced?0:Math.sin(t*1.42+.18*Math.sin(t*.37)),lean=reduced?0:gesture.lean||0,tilt=reduced?0:gesture.tilt||0,nod=reduced?0:gesture.nod||0;
 if(name==='Hips'){applyWorld(0,0,1,(reduced?0:.012*Math.sin(t*.46))+.018*turn+.028*step)}
 if(name==='Spine'){applyWorld(0,0,1,(reduced?0:.019*Math.sin(t*.43))+.040*turn+.010*listeningBlend);applyWorld(1,0,0,-.021*breath+.043*lean+.028*listeningBlend)}
 if(name==='Spine2'){applyWorld(0,1,0,.14*turn);applyWorld(1,0,0,.018*breath-.040*lean);applyWorld(0,0,1,.047*(R-L)+.022*step)}
 if(name==='Neck'){applyWorld(0,1,0,-.038*turn);applyWorld(1,0,0,.052*nod)}
 if(name==='Head'){applyWorld(1,0,0,.016*breath+.25*nod+.023*listeningBlend);applyWorld(0,1,0,-.060*turn+lookX*.30);applyWorld(0,0,1,-.081*tilt+.026*listeningBlend+face.tilt)}
 if(name==='LeftEye'||name==='RightEye'){q=qmul(q,Q(0,1,0,lookX));q=qmul(q,Q(1,0,0,-lookY))}
 const side=name.startsWith('Left')?1:-1,g=side===1?L:R,handPose=reduced?{}:side===1?gesture.poseL:gesture.poseR,spread=handPose?.open||0;
 if(/^(Left|Right)Shoulder$/.test(name)){applyWorld(0,0,1,side*(.065*g+.013*breath+.042*step));applyWorld(0,1,0,-side*.06*g)}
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
 if(capturePose.quats?.[name]&&capturePose.weight>.001){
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
     const guided=armTarget(side,gesture,capturePose,voice,t,dt,targets[side],reduced);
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
   const weight=.43+.45*clamp((pose?.up||0)*2.2),direction=unit([forward[0]*weight-side*.16*(1-weight),forward[1]*weight-.91*(1-weight),forward[2]*weight+.06*(1-weight)]);
   const desired=handOrientation(direction,side,g,pose?.palm||0);
   q=qmul(qinv(pq),desired);
 }
 const m=mul(pm,mat(q,node.translation));
 // Scale the hand subtree about the wrist, not the forearm or model.
 if(/^(Left|Right)Hand$/.test(name)){for(let c=0;c<3;c++)for(let r=0;r<3;r++)m[c*4+r]*=.87;}
 world[i]=m;rotation[i]=qmul(pq,q);for(const c of node.children||[])visit(c,m,rotation[i]);}
 visit(0,mat(I),I);let skin=new Float32Array(73*16);D.skins[0].joints.forEach((n,i)=>{const m=mul(world[n],ibm.subarray(i*16,i*16+16));m[12]+=.013*step;m[13]+=.009*Math.abs(step);m[14]+=travelZ;skin.set(m,i*16)});
 const pix=cpu?Math.min(1,540/canvas.clientWidth,630/canvas.clientHeight):Math.min(devicePixelRatio,1.6);const W=Math.round(canvas.clientWidth*pix),H=Math.round(canvas.clientHeight*pix);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;if(!cpu)gl.viewport(0,0,W,H)}
 canvas.style.opacity='1';if(cpu){const [cy,span]=camera==='dock'?[1.64,.63]:camera==='face'?[1.70,.48]:[1.445,1.045];yaw+=((self.targetYaw+.035*step)-yaw)*(1-Math.exp(-dt/.25));drawCPU(W,H,cy,span,yaw,skin,f);return}gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(U['skin[0]'],false,skin);const [cy,span]=camera==='dock'?[1.64,.63]:camera==='face'?[1.70,.48]:[1.445,1.045];let size=2/span;gl.uniform4f(U.cam,size*H/W*2,size*2,cy,2);yaw+=((self.targetYaw+.035*step)-yaw)*(1-Math.exp(-dt/.25));gl.uniform1f(U.yaw,yaw);
 for(const m of meshes){gl.bindVertexArray(m.vao);if(m.targets.length){m.wp.set(m.pos);m.wn.set(m.norm);for(const a of m.targets){let w=f[a.name]||0;if(w<.001)continue;if(a.p)for(let i=0;i<m.wp.length;i++)m.wp[i]+=a.p[i]*w;if(a.n)for(let i=0;i<m.wn.length;i++)m.wn[i]+=a.n[i]*w}gl.bindBuffer(gl.ARRAY_BUFFER,m.pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.wp);gl.bindBuffer(gl.ARRAY_BUFFER,m.nb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.wn)}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,m.normalTex);gl.uniform1f(U.hasNormal,m.hasNormal);gl.uniform4fv(U.factor,m.factor);gl.uniform1f(U.kind,m.kind);gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0)}
 
}


const soft=(a,b,x)=>smooth((x-a)/(b-a)),ell=(u,v,x,y,rx,ry)=>1-soft(.79,1.07,Math.hypot((u-x)/rx,(v-y)/ry));
function masks(u,v){let x=Math.abs(u-.5),edge=.155+.52*Math.pow(clamp(x/.50),1.4),hair=(1-soft(edge-.015,edge+.027,v))*(1-ell(u,v,u<.5?.21:.79,.438,.072,.102)),upper=.550-.18*Math.pow(clamp(x/.28),1.5),lower=.704-.10*Math.pow(clamp(x/.30),2),m=soft(upper-.025,upper+.032,v)*(1-soft(lower-.018,lower+.018,v))*(1-soft(.225,.27,x));let beard=Math.max(m,ell(u,v,.5,.486,.079,.025))*(1-ell(u,v,.5,.521,.071,.033))*(1-ell(u,v,.5,.451,.080,.033))*(1-ell(u,v,u<.5?.22:.78,.432,.060,.090));return [hair,beard]}
function drawCPU(W,H,cy,span,yaw,skin,f){
 const frame=ctx.createImageData(W,H),pixels=frame.data,depth=new Float32Array(W*H);depth.fill(-Infinity);const c=Math.cos(yaw),s=Math.sin(yaw),scale=H/span;
 for(const m of meshes){
  m.wp.set(m.pos);m.wn.set(m.norm);for(const a of m.targets){let w=f[a.name]||0;if(w<.001)continue;if(a.p)for(let i=0;i<m.wp.length;i++)m.wp[i]+=a.p[i]*w;if(a.n)for(let i=0;i<m.wn.length;i++)m.wn[i]+=a.n[i]*w}
  const n=m.pos.length/3,screen=new Float32Array(n*4);
  for(let i=0;i<n;i++){let p=i*3,u=m.wp[p],v=m.wp[p+1],w=m.wp[p+2],nx=m.wn[p],ny=m.wn[p+1],nz=m.wn[p+2];let x=0,y=0,z=0,X=0,Y=0,Z=0;for(let j=0;j<4;j++){let k=i*4+j,a=m.weights[k];if(a<.0001)continue;let o=m.joints[k]*16;x+=(skin[o]*u+skin[o+4]*v+skin[o+8]*w+skin[o+12])*a;y+=(skin[o+1]*u+skin[o+5]*v+skin[o+9]*w+skin[o+13])*a;z+=(skin[o+2]*u+skin[o+6]*v+skin[o+10]*w+skin[o+14])*a;X+=(skin[o]*nx+skin[o+4]*ny+skin[o+8]*nz)*a;Y+=(skin[o+1]*nx+skin[o+5]*ny+skin[o+9]*nz)*a;Z+=(skin[o+2]*nx+skin[o+6]*ny+skin[o+10]*nz)*a}let xx=c*x+s*z,zz=-s*x+c*z,sc=scale*2/Math.max(.5,2-zz),k=i*4;screen[k]=W*.5+xx*sc;screen[k+1]=H*.5-(y-cy)*sc;screen[k+2]=zz;screen[k+3]=m.kind===4?.62+.38*Math.max(0,(-.42*X+.65*Y+.65*Z)/Math.max(.001,Math.hypot(X,Y,Z))):.82+.18*Math.max(0,(-.32*X+.55*Y+.77*Z)/Math.max(.001,Math.hypot(X,Y,Z)))}
 const ids=m.indices,tex=m.tex;
 for(let i=0;i<ids.length;i+=3){const I=ids[i],J=ids[i+1],K=ids[i+2],a=I*4,b=J*4,d=K*4,ax=screen[a],ay=screen[a+1],bx=screen[b],by=screen[b+1],cx=screen[d],cy=screen[d+1],den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.03)continue;let x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(x1<x0||y1<y0)continue;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let A=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den,B=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den,C=1-A-B;if(A<0||B<0||C<0)continue;let z=A*screen[a+2]+B*screen[b+2]+C*screen[d+2],idx=y*W+x;if(z<=depth[idx])continue;depth[idx]=z;let u=A*m.uv[I*2]+B*m.uv[J*2]+C*m.uv[K*2],v=A*m.uv[I*2+1]+B*m.uv[J*2+1]+C*m.uv[K*2+1];let ti=(Math.min(tex.h-1,Math.max(0,Math.floor(v*tex.h)))*tex.w+Math.min(tex.w-1,Math.max(0,Math.floor(u*tex.w))))*4;let r=tex.data[ti]*m.factor[0],g=tex.data[ti+1]*m.factor[1],bl=tex.data[ti+2]*m.factor[2],l=.299*r+.587*g+.114*bl;if(m.kind===4){let tx=Math.max(0,Math.min(tex.w-1,u*(tex.w-1))),ty=Math.max(0,Math.min(tex.h-1,v*(tex.h-1))),ix=Math.floor(tx),iy=Math.floor(ty),jx=Math.min(tex.w-1,ix+1),jy=Math.min(tex.h-1,iy+1),fx=tx-ix,fy=ty-iy;let a=(iy*tex.w+ix)*4,b=(iy*tex.w+jx)*4,c=(jy*tex.w+ix)*4,d=(jy*tex.w+jx)*4;let sample=k=>((tex.data[a+k]*(1-fx)+tex.data[b+k]*fx)*(1-fy)+(tex.data[c+k]*(1-fx)+tex.data[d+k]*fx)*fy)*m.factor[k];r=sample(0);g=sample(1);bl=sample(2)}if(m.kind===2){r=11+l*.27;g=13+l*.28;bl=14+l*.29}else if(m.kind===3){let iris=(1-soft(.35,.66,l/255))*soft(.06,.17,l/255)*.82;r=r+(l*.66-r)*iris;g=g+(l*.48-g)*iris;bl=bl+(l*.34-bl)*iris}let light=A*screen[a+3]+B*screen[b+3]+C*screen[d+3],pi=idx*4;pixels[pi]=r*light;pixels[pi+1]=g*light;pixels[pi+2]=bl*light;pixels[pi+3]=255;}
 }
 }
 ctx.putImageData(frame,0,0);
}

this.view=m=>{camera=m;enter=leave=0;canvas.style.opacity='1'};this.show=()=>{self.active=true};this.hide=()=>{self.active=false};this.walk=()=>{camera='presenter';enter=performance.now();leave=0};this.retreat=()=>{leave=performance.now();enter=0};init().catch(e=>{console.error(e);setStatus('3D model unavailable: '+e.message)});}}