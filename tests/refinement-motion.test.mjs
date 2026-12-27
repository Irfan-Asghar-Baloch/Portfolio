import assert from 'node:assert/strict';
import fs from 'node:fs';
import {HumanBodyAnimator} from '../check-rig/body-engine.js';
import {estimateClip} from '../src/coverflow/local-speech.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),b=new HumanBodyAnimator(read('../rig/phoneme-alignment.json'),read('../rig/mocap.json'));
const clip=estimateClip('The project helps business owners validate records and build practical solutions. Explore the demo to see the report.',read('../rig/guide-pronunciation.json'));
const kinds=new Set(b.dynamicPlan(clip).map(e=>e.kind));assert(kinds.size>=3);
const idle=[];for(let i=0;i<360;i++)idle.push(b.frame({},1/60,i*1000/60));
const rest=idle.at(-1);assert(Math.abs(rest.targets[1][0]+rest.targets[-1][0])>.01);
assert(Math.abs(idle[0].targets[1][1]-rest.targets[1][1])>.001);
let gaps=0,motion=0,min=.8;
for(let i=0;i<clip.duration*60;i++){
 const p=b.frame({playing:true,key:'dynamic',dynamicClip:clip,time:i/60},1/60,8000+i*1000/60);
 if(p.ready>.9&&p.weight<.05){assert(Math.max(p.targets[1][2],p.targets[-1][2])>.075);gaps++}
 motion=Math.max(motion,p.weight);min=Math.min(min,p.targets[1][0]-p.targets[-1][0]);
}
assert(gaps>5);assert(motion>.3);assert(min>.25);
console.log('PASS asymmetric breathing idle, held ready pose between beats, 3+ semantic gesture styles, hand spacing');
