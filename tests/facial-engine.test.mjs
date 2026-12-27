import assert from 'node:assert/strict';import fs from 'node:fs';
import {FacialAnimator,samplePhoneme} from '../check-rig/facial-engine.js';
import {AvatarPoseEngine} from '../check-rig/pose-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const align=read('../rig/phoneme-alignment.json'),cues=read('../rig/speaking-cues.json'),mocap=read('../rig/mocap.json');
const raw=fs.readFileSync(new URL('../rig/model.glb',import.meta.url)),D=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
assert.equal(Object.keys(align.clips).length,13);
let phoneCount=0,frames=0,seals=0,open=0,maxJaw=0;
const rig=new AvatarPoseEngine(D,cues,mocap,align);
for(const [key,clip] of Object.entries(align.clips)){
 let last=0;for(const [p,a,b] of clip.phones){assert(a>=last-.011&&b>a&&b<=clip.duration+.01);last=b;phoneCount++}
 let f=new FacialAnimator(align),prev=null;
 for(let t=0;t<clip.duration;t+=1/60){
  const p=f.frame({playing:true,key,time:t},{warmth:.35,emphasis:.3},1/60);
  for(const x of Object.values(p.morphs))assert(Number.isFinite(x)&&x>=0&&x<=1);
  const z=p.morphs;const s=p.diag.closure;
  if(s>.91){assert(z.jawOpen<.035);assert(z.aa<.09);seals++}
  if(z.aa>.2)open++;
  maxJaw=Math.max(maxJaw,z.jawOpen);frames++;
  if(prev&&s<.4&&prev.diag.closure<.4)assert(Math.abs(z.jawOpen-prev.morphs.jawOpen)<.09);
  prev=p;
  if(Math.round(t*60)%8===0){const q=rig.sample({playing:true,key,time:t},1000+frames*16,1/60);assert(q.diagnostics.aligned);for(const joint of D.skins[0].joints)assert(Math.abs(Math.hypot(...q.local[joint])-1)<1e-5)}
 }
 assert(f.mouth.jawOpen<.002,key);
}
assert(seals>100&&open>100);assert(maxJaw<.11);
let f=new FacialAnimator(align),blink=0,minGaze=1,maxX=0,eyeContact=0;
for(let i=0;i<600;i++){const p=f.frame({listening:true,expressionTime:i/60},{},1/60);assert(p.morphs.jawOpen<.001);assert(p.diag.mode==='listening');blink=Math.max(blink,p.diag.blink);maxX=Math.max(maxX,Math.abs(p.lookX));if(Math.abs(p.lookX)<.02)eyeContact++}
assert(blink>.85);assert(maxX<.09);assert(eyeContact>590);
const reduced=f.frame({listening:true},{},1/60,{reduced:true});assert.equal(reduced.lookX,0);assert.equal(reduced.diag.blink,0);
const fallback=f.frame({playing:true,key:'missing',time:2},{},1/60,{legacyMouth:{aa:.3,jawOpen:.03}});assert(!fallback.diag.aligned&&fallback.morphs.aa>0);
const r=new AvatarPoseEngine(D,cues,mocap,align);r.faceMode='stage1';assert.equal(r.sample({playing:true,key:'data',time:1.5},1000,1/60).diagnostics,null);r.faceMode='enhanced';assert(r.sample({playing:true,key:'data',time:1.5},1017,1/60).diagnostics);
console.log('PASS',phoneCount,'acoustically aligned phones;',frames,'facial samples;',seals,'closure frames; listening, gaze, blink, fallback, and Stage 1 A/B');
