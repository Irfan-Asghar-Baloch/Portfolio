// Shared articulated gait, fixed-lens projection and recorded-speech performance.
export const APPROACH_MS=620;
export const RETREAT_MS=460;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t, tau=2*Math.PI;
// Alternating grounded stance & swing, articulated hip, knee and ankle.
function leg(phase,amount,bob,direction){
 const cycle=((phase%1)+1)%1, stance=.62;
 const swing=cycle>=stance, f=swing?(cycle-stance)/(1-stance):cycle/stance;
 const stride=190*amount, z=direction*(swing?mix(-stride,stride,smooth(f)):mix(stride,-stride,f));
 const lift=swing?Math.sin(Math.PI*f)**1.45*138*amount:0;
 const l1=590,l2=587, y=l1+l2-bob-lift, d=Math.min(l1+l2,Math.hypot(y,z));
 const bend=Math.acos(clamp((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1));
 const hip=Math.atan2(z,y)+Math.atan2(l2*Math.sin(bend),l1+l2*Math.cos(bend));
 const heelToe=swing?.14*Math.sin(Math.PI*f*2):mix(-.09,.10,f);
 return {hip:hip*amount,knee:-bend*amount,ankle:(-hip+bend+heelToe)*amount,lift};
}
export function gaitPose(p,direction=1){
 p=clamp(p);const active=smooth(p/.115)*smooth((1-p)/.20),phase=p*2;
 const sway=Math.sin(tau*phase),bob=(14+13*(1-Math.cos(tau*phase*2)))*active;
 const l=leg(phase+.62,active,bob,direction),r=leg(phase+.12,active,bob,direction);
 const arm=.22*(direction===1?1:.76),lean=(direction===1?.036:-.02)*active;
 return {active,heading:-.22*Math.sin(Math.PI*(direction===1?p:1-p)),hipL:l.hip,hipR:r.hip,kneeL:l.knee,kneeR:r.knee,ankleL:l.ankle,ankleR:r.ankle,
 armL:-direction*arm*sway*active,armR:direction*arm*sway*active,
 elbowL:-.06*Math.max(0,sway)*active,elbowR:-.06*Math.max(0,-sway)*active,
 shift:24*sway*active,bob,depth:0,pelvisYaw:direction*.052*sway*active,pelvisRoll:.034*sway*active,
 chestYaw:-direction*.05*sway*active,lean,footLiftL:l.lift,footLiftR:r.lift};
}
// Fixed lens: translate the rig diagonally across the stage, then approach in depth.
// Projection changes as distance changes; no image or container zoom. First footfalls stay visible.
export function cameraFor(mode,p,W,H,dock){
 const near=Math.min(H/1500,W/1080),full=Math.min(H/2940,W/1060);
 const focal=Math.max(W*1.08,H*.96),anchor=290;
 const normal=(scale,center)=>({scale,x:W/2,y:H/2+(anchor-center)*scale,anchor,distance:focal/scale});
 if(mode==='full')return normal(full,1490);
 if(mode==='face')return normal(Math.min(H/550,W/540),280);
 if(mode!=='approach'&&mode!=='retreat')return normal(near,738);
 const m=dock||{x:.83,y:.76,w:.29,h:.42};
 const tiny=Math.min(H*m.h/2940,W*m.w/1060);
 const clock=mode==='retreat'?1-p:p;
 const progress=smooth(clock),lateral=smooth(clock/.84);
 // Follow a shallow diagonal first, keeping distance steady for the initial contact.
 const forward=smooth((clock-.10)/.90);
 const far=focal/tiny,close=focal/near,distance=mix(far,close,forward);
 const scale=focal/distance;
 const depthProgress=clamp((scale-tiny)/Math.max(.00001,near-tiny));
 const startY=H*m.y+(anchor-1490)*tiny,endY=H/2+(anchor-738)*near;
 return {scale,x:mix(W*m.x,W/2,lateral),y:mix(startY,endY,depthProgress)+Math.sin(Math.PI*progress)*H*.018,anchor,distance};
}
export function speechPose(timing,key,time,playing,prior={},dt=.016){
 const frames=timing?.clips?.[key],names=['open','round','spread','teeth','press','stress'];let target=[0,0,0,0,0,0];
 if(playing&&frames?.length){
  const pos=clamp(time*timing.fps,0,frames.length-1),i=Math.floor(pos),j=Math.min(i+1,frames.length-1),f=pos-i;
  target=names.map((_,k)=>mix(frames[i][k]||0,frames[j][k]||0,f));
 }
 return Object.fromEntries(names.map((name,i)=>{
  const prev=prior[name]||0,tau=name==='open'?(target[i]>prev?.025:.034):name==='press'?.030:.054;
  return [name,mix(prev,target[i],1-Math.exp(-dt/tau))];
 }));
}
export function performancePose(timing,voice,prior={},dt=.016){
 let left=0,right=0,nod=0;
 if(voice.playing){
  const time=voice.time||0;
  for(const [peak,power,side,support] of timing?.gestures?.[voice.key]||[]){
   const d=time-peak;
   // Deliberate anticipation, a stroke at the emphasized word, then slower return to rest.
   const env=d<0?smooth((d+.37)/.37):d<.10?1:1-smooth((d-.10)/.79);
   if(env<=0)continue;
   if(side<0){left+=power*env;right+=support*env}else{right+=power*env;left+=support*env}
   nod+=power*(smooth((d+.17)/.17)-smooth((d-.06)/.38));
  }
 }
 const ease=(a,b)=>mix(a||0,clamp(b),1-Math.exp(-dt/.095));
 return {left:ease(prior.left,left),right:ease(prior.right,right),nod:ease(prior.nod,nod)};
}
export function blinkAt(t){const k=Math.floor(t/4.8),phase=t%4.8,center=3.5+.62*Math.sin(k*1.73);return clamp(1-Math.abs(phase-center)/.115)}
// Shared joint articulation for GPU and CPU. Relaxed during pauses, not a looping wave.
export function articulation(name,walking,pose,mouth,voice,t,red){
 const L=red?0:pose.left||0,R=red?0:pose.right||0,a=walking.active,b=red?0:.005*Math.sin(t*1.3);
 const walkingRest=.65*a, nod=red?0:.028*(pose.nod||0);
 if(name==='root')return {r:[0,0,0],tr:[walking.shift,walking.bob,walking.depth]};
 let r=[0,0,0];
 switch(name){
  case 'pelvis':r=[walking.lean,walking.pelvisYaw,walking.pelvisRoll];break;
  case 'spine':r=[b,0,0];break;
  case 'chest':r=[b,.024*(R-L)+walking.chestYaw,.013*(R-L)];break;
  case 'neck':r=[-b,-walking.pelvisYaw*.25,0];break;
  case 'head':r=[nod-walking.lean*.4+(voice.listening?.010:0),.028*(R-L)+(red?0:.007*Math.sin(t*.65)),.018*(L-R)];break;
  case 'jaw':r=[-mouth.open*.05,0,0];break;
  case 'upperL':r=[-.09*L+walking.armL,.04*L,-.018-.045*L-.015*a];break;
  case 'upperR':r=[-.09*R+walking.armR,-.04*R,.018+.045*R+.015*a];break;
  case 'foreL':r=[-.24*L+walking.elbowL,.13*L,.02+.065*L+.035*walkingRest];break;
  case 'foreR':r=[-.24*R+walking.elbowR,-.13*R,-.02-.065*R-.035*walkingRest];break;
  case 'handL':r=[.015-.07*L,.06*L,.025-.055*L+.02*a];break;
  case 'handR':r=[.015-.07*R,-.06*R,-.025+.055*R-.02*a];break;
  case 'thighL':r=[walking.hipL,0,-.022*a];break;
  case 'thighR':r=[walking.hipR,0,.022*a];break;
  case 'shinL':r=[walking.kneeL,0,0];break;
  case 'shinR':r=[walking.kneeR,0,0];break;
  case 'footL':r=[walking.ankleL,0,0];break;
  case 'footR':r=[walking.ankleR,0,0];break;
  default:if(name.startsWith('finger')){const s=name.includes('L')?L:R,i=+(name[7]||0);r=[(.012+s*.045)*(name.endsWith('b')?1:.65)*(1+i*.025),0,0]}
 }
 return {r,tr:[0,0,0]};
}
