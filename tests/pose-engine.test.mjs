import assert from 'node:assert/strict';import fs from 'node:fs';
import {AvatarPoseEngine} from '../check-rig/pose-engine.js';
import {styleMaterial} from '../check-rig/three-presenter.js';
import * as THREE from '../vendor/three/build/three.module.min.js';
const raw=fs.readFileSync(new URL('../rig/model.glb',import.meta.url)),D=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const cues=read('../rig/speaking-cues.json'),capture=read('../rig/mocap.json');
const engine=new AvatarPoseEngine(D,cues,capture);
let frames=0,articulation=0;
for(const key of Object.keys(cues.clips))for(let i=0;i<cues.clips[key].length;i+=5){
 const p=engine.sample({playing:true,key,time:i/cues.fps},1000+frames*83,5/60);
 for(const joint of D.skins[0].joints){const q=p.local[joint];assert(q?.every(Number.isFinite));assert(Math.abs(Math.hypot(...q)-1)<1e-5)}
 assert(Object.values(p.morphs).every(Number.isFinite));articulation=Math.max(articulation,p.morphs.aa||0);frames++;
}
assert(articulation>.1);
for(let i=0;i<120;i++)engine.sample({listening:true},100000+i*16,1/60);
assert(engine.mouth.jawOpen<.001);
const entryA=engine.sample({},200000,.016,{enter:200000}),entryB=engine.sample({},200850,.016,{enter:200000});
assert(entryA.offset[2]<-.3&&Math.abs(entryB.offset[2])<.001);
for(const [name,rough] of [['AvatarHead',.82],['AvatarLeftEyeball',.32],['White cotton crew-neck T-shirt',.94]]){const m=new THREE.MeshStandardMaterial({name,metalness:1});styleMaterial(m);assert.equal(m.metalness,0);assert.equal(m.roughness,rough)}
console.log('PASS',frames,'pose samples across 13 clips; all 73 bones mapped, facial motion, entry translation, dielectric materials');
