import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const raw=fs.readFileSync(new URL('../rig/model.glb',import.meta.url)),n=raw.readUInt32LE(12),d=JSON.parse(raw.subarray(20,20+n)),offset=28+n;
const read=i=>{const a=d.accessors[i],v=d.bufferViews[a.bufferView],c={VEC3:3,VEC4:4,VEC2:2,SCALAR:1,MAT4:16}[a.type],size={5126:4,5123:2,5125:4,5121:1}[a.componentType];return Array.from({length:a.count*c},(_,k)=>{const p=offset+(v.byteOffset||0)+(a.byteOffset||0)+k*size;return a.componentType===5126?raw.readFloatLE(p):size===2?raw.readUInt16LE(p):size===4?raw.readUInt32LE(p):raw[p]})};
const count=(x)=>x.length/4;
let checks=0;function test(name,fn){fn();console.log('PASS',name);checks++}
test('Valid GLB header and all buffer bounds',()=>{assert.equal(raw.readUInt32LE(0),0x46546c67);assert.equal(raw.readUInt32LE(8),raw.length);for(const v of d.bufferViews)assert((v.byteOffset||0)+v.byteLength<=d.buffers[0].byteLength)});
test('All skin weights normalized; all joints valid',()=>{for(const m of d.meshes)for(const p of m.primitives){const j=read(p.attributes.JOINTS_0),w=read(p.attributes.WEIGHTS_0);for(let i=0;i<count(w);i++){assert(w.slice(i*4,i*4+4).every(x=>Number.isFinite(x)&&x>=0));assert(Math.abs(w.slice(i*4,i*4+4).reduce((a,b)=>a+b,0)-1)<.002);assert(j.slice(i*4,i*4+4).every(x=>x<73))}}});
test('Neckband matches the collar seam and skin binding',()=>{const [shirt,band]=d.meshes[9].primitives.slice(1,3),a=read(shirt.attributes.POSITION).slice(-225),b=read(band.attributes.POSITION);assert.equal(b.length,225);for(let i=0;i<b.length;i++)assert(Math.abs(b[i]-a[i]-(i%3===2?.0010:0))<1e-6);assert.deepEqual(read(shirt.attributes.JOINTS_0).slice(-300),read(band.attributes.JOINTS_0));assert.deepEqual(read(shirt.attributes.WEIGHTS_0).slice(-300),read(band.attributes.WEIGHTS_0));});
test('Closed-lip consonant no longer opens the lower teeth',()=>{const m=d.meshes[7],p=m.primitives[0],t=p.targets[m.extras.targetNames.indexOf('PP')];assert(read(t.POSITION).every(v=>v===0));});
test('All corrected positions and animation deltas remain finite',()=>{for(const m of d.meshes)for(const p of m.primitives){assert(read(p.attributes.POSITION).every(Number.isFinite));for(const t of p.targets||[])if(t.POSITION!==undefined)assert(read(t.POSITION).every(Number.isFinite));}});
console.log(checks+' mesh tests passed.');
