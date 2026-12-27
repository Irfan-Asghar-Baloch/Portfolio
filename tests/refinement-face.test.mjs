import assert from 'node:assert/strict';
import fs from 'node:fs';
import {AvatarPoseEngine} from '../check-rig/pose-engine.js';
import {estimateClip} from '../src/coverflow/local-speech.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const raw=fs.readFileSync(new URL('../rig/model.glb',import.meta.url)),D=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
const rig=new AvatarPoseEngine(D,read('../rig/speaking-cues.json'),read('../rig/mocap.json'),read('../rig/phoneme-alignment.json'));
const clip=estimateClip('Build useful business solutions, validate records, then show the demo. Explore the project to see the practical workflow.',read('../rig/guide-pronunciation.json'));
let brow=0,nod=0,smile=0,samples=0,blinks=0,maxJaw=0;
for(let i=0;i<clip.duration*60;i++){
 const p=rig.sample({playing:true,key:'dynamic',time:i/60,dynamicClip:clip},1000+i*1000/60,1/60);
 brow=Math.max(brow,p.morphs.browInnerUp);nod=Math.max(nod,p.bodyDiagnostics.body.nod);smile=Math.max(smile,p.morphs.mouthSmileLeft);blinks=Math.max(blinks,p.diagnostics.blink);maxJaw=Math.max(maxJaw,p.morphs.jawOpen);samples++;
 assert(Object.values(p.morphs).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
}
assert(brow>.06&&nod>.07&&smile>.07&&blinks>.7&&maxJaw<.11);
for(let i=0;i<150;i++){const p=rig.sample({listening:true,expressionTime:i/60},20000+i*1000/60,1/60);if(i===149){assert(p.morphs.jawOpen<.001);assert(Math.abs(p.diagnostics.lookX)<.02);assert(p.bodyDiagnostics.phase==='listening')}}
console.log('PASS',samples,'dynamic expression samples; body-linked brow, nod, smile, blink, bounded jaw and listening settlement');
