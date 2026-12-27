import assert from 'node:assert/strict';
import fs from 'node:fs';
import {AvatarPoseEngine} from '../check-rig/pose-engine.js';
import {HumanBodyAnimator,strokeGuide} from '../check-rig/body-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const cues=read('../rig/speaking-cues.json'),capture=read('../rig/mocap.json'),alignment=read('../rig/phoneme-alignment.json');
const raw=fs.readFileSync(new URL('../rig/model.glb',import.meta.url)),D=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let frames=0,events=0,strokes=0,peakSpeed=0,peakReach=0,asym=0,minGap=1;
for(const [key,clip] of Object.entries(alignment.clips)){
 const engine=new AvatarPoseEngine(D,cues,capture,alignment),body=engine.body;
 const plan=body.plans[key];assert(plan.length>=2,key);events+=plan.length;
 for(const event of plan){
  assert(event.peak>0&&event.peak<clip.duration);
  const a=strokeGuide(capture,event.fragment,0,event.fragment.lead),b=strokeGuide(capture,event.fragment,.5,event.fragment.lead);
  assert(dist(a,b)>.05,key);strokes++;
 }
 let prev=null,last=null;
 for(let i=0;i<Math.ceil((clip.duration+1)*60);i++){
  const voice={key,time:i/60,playing:i/60<clip.duration,listening:i/60>=clip.duration};
  const p=engine.sample(voice,1000+i*1000/60,1/60),d=p.bodyDiagnostics;
  for(const j of D.skins[0].joints){assert(p.local[j].every(Number.isFinite));assert(Math.abs(Math.hypot(...p.local[j])-1)<1e-5)}
  assert.equal(d.mode,'stage3');assert(d.wristL&&d.wristR);assert(Object.values(p.morphs).every(Number.isFinite));
  const {wristL:l,wristR:r,elbowL:el,elbowR:er}=d;
  assert(l[0]>.09&&r[0]<-.09,JSON.stringify({key,l,r}));assert(l[1]<1.43&&r[1]<1.43);
  assert(el[0]>.10&&er[0]<-.10,JSON.stringify({key,el,er}));
  minGap=Math.min(minGap,dist(l,r));
  peakReach=Math.max(peakReach,l[2],r[2]);asym=Math.max(asym,Math.abs(l[1]-r[1]));
  if(prev){const speed=Math.max(dist(l,prev.l),dist(r,prev.r))*60;peakSpeed=Math.max(peakSpeed,speed);assert(speed<1.35,JSON.stringify({key,i,speed}))}
  prev={l,r};last=d;frames++;
 }
 assert(last.phase==='listening');assert(Math.abs(last.wristL[2]-.019)<.06);assert(Math.abs(last.wristR[2]-.019)<.06);
 engine.bodyMode='stage2';assert.equal(engine.sample({},22000,1/60).bodyDiagnostics.mode,'stage2');
}
const body=new HumanBodyAnimator(alignment,capture);
let last=null;
for(let i=0;i<=66;i++){const p=body.frame({},1/60,3000+i*1000/60,{enter:3000});if(i===0)assert(p.offset[2]<-.36);last=p}
assert(Math.abs(last.offset[2])<.001);
for(let i=0;i<60;i++)last=body.frame({key:'data',time:i/60,playing:true},1/60,4000+i*1000/60,{reduced:true});
assert(last.weight===0&&last.ready===0);assert(Math.abs(last.targets[1][2]-.019)<.005);
assert(peakReach>.13&&asym>.04&&minGap>.2);
console.log('PASS',events,'word-aligned gesture events,',strokes,'capture strokes,',frames,'pose frames; peak wrist speed',peakSpeed.toFixed(2),'m/s; min wrist gap',minGap.toFixed(2),'m; listening, entry, reduced motion and Stage 2 comparison');
