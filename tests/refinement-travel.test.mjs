import assert from 'node:assert/strict';
import {presenterTravel,PRESENTER_TRAVEL_MS} from '../check-rig/body-engine.js';
const start=1000;let prev=null,minStep=0,maxStep=0;
for(let i=0;i<=110;i++){
 const now=start+i*10,a=presenterTravel(now,{enter:start}),b=presenterTravel(now,{leave:start});
 assert(Math.abs(a.blend+b.blend-1)<1e-10);
 assert(Math.abs(a.depth+b.depth+.37)<1e-10);
 assert(Math.abs(a.step+b.step)<1e-10);
 if(prev){assert(a.blend>=prev.blend);assert(Math.abs(a.depth-prev.depth)<.01)}
 prev=a;minStep=Math.min(minStep,a.step);maxStep=Math.max(maxStep,a.step);
}
assert.equal(prev.progress,1);assert(Math.abs(prev.depth)<1e-10);
assert(minStep<-.2&&maxStep>.2);assert.equal(presenterTravel(start+PRESENTER_TRAVEL_MS/2,{enter:start,reduced:true}).depth,0);
console.log('PASS smooth forward/back depth, camera blend, alternating shoulder step, reduced motion');
