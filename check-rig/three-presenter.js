import * as THREE from '../vendor/three/build/three.module.min.js';
import {GLTFLoader} from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {presenterTravel} from './body-engine.js';
import {AvatarPoseEngine} from './pose-engine.js';
import {IrfanRig as LegacyRig} from './real-presenter.js';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const basePath=name=>new URL(name,document.baseURI);
// Low-resolution procedural studio light probe: no HDRI download or third-party image.
function studioProbe(){
 const w=128,h=64,data=new Float32Array(w*h*4);
 const lights=[[-.48,.40,.77,2.7,.17],[.60,.22,.76,1.4,.22],[.36,.45,-.82,1.8,.20]];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=2*Math.PI*(x+.5)/w,b=Math.PI*(y+.5)/h,dx=-Math.cos(a)*Math.sin(b),dy=Math.cos(b),dz=Math.sin(a)*Math.sin(b);
  let l=.15+.16*Math.max(0,dy);
  for(const [lx,ly,lz,power,width] of lights){const d=dx*lx+dy*ly+dz*lz;l+=power*Math.exp((d-1)/(width*width))}
  const i=(y*w+x)*4;data[i]=l;data[i+1]=l*.98;data[i+2]=l*.95;data[i+3]=1;
 }
 const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.FloatType);
 tex.mapping=THREE.EquirectangularReflectionMapping;tex.colorSpace=THREE.LinearSRGBColorSpace;tex.needsUpdate=true;return tex;
}
export function styleMaterial(material) {
 const name=material.name||'';
 material.metalness=0;material.metalnessMap=null;
 material.envMapIntensity=.45;
 if(/AvatarHead|AvatarBody/.test(name)){
  material.roughness=.82; material.roughnessMap=null;
  material.envMapIntensity=.28;
  if(material.normalMap)material.normalScale.set(.28,.28);
 }else if(/Eyeball/.test(name)){
  material.roughness=.32;material.roughnessMap=null;material.envMapIntensity=.72;
  if(material.normalMap)material.normalScale.set(.14,.14);
 }else if(/Teeth/.test(name)){
  material.roughness=.7;material.roughnessMap=null;material.envMapIntensity=.18;
  if(material.normalMap)material.normalScale.set(.12,.12);
 }else{material.roughness=.94;material.envMapIntensity=.22;}
 material.needsUpdate=true;
 return material;
}
export class ThreeIrfanRig {
 constructor(canvas,host,readVoice){
  this.canvas=canvas;this.host=host;this.readVoice=readVoice;this.active=true;this.ready=false;this.targetYaw=0;this.cameraMode='presenter';this.enter=0;this.leave=0;this.motionMode='capture';this.faceMode='enhanced';this.bodyMode='stage3';this.bodyDiagnostics=null;this.faceDiagnostics=null;this.yaw=0;this.last=0;this.running=true;this.frameId=0;
  this.load().catch(e=>{console.warn('PBR renderer unavailable:',e);this.useLegacy(e)});
 }
 status(s){const e=document.getElementById('rig-render-note');if(e)e.textContent=s}
 async load(){
  const canvas=this.canvas;
  this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  const renderer=this.renderer;renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;renderer.shadowMap.enabled=false;
  this.scene=new THREE.Scene();
  const pmrem=new THREE.PMREMGenerator(renderer),env=studioProbe();
  this.envMap=pmrem.fromEquirectangular(env);this.scene.environment=this.envMap.texture;env.dispose();pmrem.dispose();this.scene.environmentIntensity=.38;
  this.camera=new THREE.PerspectiveCamera(29,1,.05,20);
  const ambient=new THREE.HemisphereLight(0xf4f7ff,0x756961,.95);this.scene.add(ambient);
  const light=(color,intensity,x,y,z)=>{const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);l.target.position.set(0,1.43,0);this.scene.add(l,l.target);return l};
  light(0xffeee3,1.35,-2.1,3.8,3.3);
  light(0xe2eeff,.72,2.4,2.5,2.6);light(0xd7f5ef,.9,1.1,2.8,-2.3);
  const [data,timing,mocap,alignment]=await Promise.all([fetch(basePath('rig/model.glb')).then(r=>{if(!r.ok)throw Error('Model file missing');return r.arrayBuffer()}),fetch(basePath('rig/speaking-cues.json')).then(r=>r.json()),fetch(basePath('rig/mocap.json')).then(r=>r.json()),fetch(basePath('rig/phoneme-alignment.json')).then(r=>r.ok?r.json():null).catch(()=>null)]);
  const view=new DataView(data),header=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,view.getUint32(12,true))));
  const gltf=await new GLTFLoader().parseAsync(data,basePath('rig/').href);
  this.engine=new AvatarPoseEngine(header,timing,mocap,alignment);this.engine.faceMode=alignment?this.faceMode:'stage1';this.engine.motionMode=this.motionMode;this.engine.bodyMode=alignment?this.bodyMode:'stage2';
  this.root=new THREE.Group();this.root.add(gltf.scene);this.scene.add(this.root);
  this.bones=header.nodes.map(n=>gltf.scene.getObjectByName(n.name));
  this.skinned=[];this.meshes=[];
  gltf.scene.traverse(o=>{
    if(!o.isMesh)return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    if(materials.some(m=>/Cornea|Eyelashes/.test(m.name||''))){o.visible=false;return}
    for(const m of materials)styleMaterial(m);
    o.frustumCulled=false;
    if(o.isSkinnedMesh)this.skinned.push(o);
    if(o.morphTargetDictionary&&o.morphTargetInfluences)this.meshes.push(o);
  });
  const missing=header.skins[0].joints.filter(i=>!this.bones[i]?.isBone);
  if(missing.length||!this.skinned.length||!this.meshes.length)throw Error('Rig mapping incomplete: '+missing.length);
  this.ready=true;this.host.classList.add('rig-ready');document.getElementById('ask-launch')?.classList.add('rig-is-ready');this.status(alignment?'Three.js · Facial and body engines ready':'Three.js · Stage 1 compatibility');
  this.canvas.dataset.renderer='three';this.canvas.dataset.bones=String(header.skins[0].joints.length);this.canvas.dataset.morphMeshes=String(this.meshes.length);
  this.frameId=requestAnimationFrame(t=>this.frame(t));
 }
 frame(now){
  if(!this.running)return;this.frameId=requestAnimationFrame(t=>this.frame(t));
  if(!this.active||!this.ready)return;
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(w<5||h<5)return;
  const dt=clamp((now-(this.last||now-16))/1000,.001,.15);this.last=now;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p=this.engine.sample(this.readVoice()||{},now,dt,{enter:this.enter,leave:this.leave,reduced});
  this.faceDiagnostics=p.diagnostics;this.bodyDiagnostics=p.bodyDiagnostics;this.canvas.dataset.bodyMode=p.bodyDiagnostics.mode;this.canvas.dataset.bodyPhase=p.bodyDiagnostics.phase||'';this.canvas.dataset.faceMode=this.engine.faceMode;this.canvas.dataset.phoneme=p.diagnostics?.phone||'';
  for(let i=0;i<p.local.length;i++){const b=this.bones[i];if(!b?.isBone||!p.local[i])continue;b.quaternion.fromArray(p.local[i]);if(/^(Left|Right)Hand$/.test(b.name))b.scale.setScalar(.87)}
  for(const o of this.meshes)for(const [name,i] of Object.entries(o.morphTargetDictionary))o.morphTargetInfluences[i]=clamp(p.morphs[name]||0,0,1);
  this.yaw+=(this.targetYaw+p.yawOffset-this.yaw)*(1-Math.exp(-dt/.25));
  this.root.position.fromArray(p.offset);this.root.rotation.y=this.yaw;
  // Camera uses the same physical model dimensions as V13, with perspective.
  const travel=presenterTravel(now,{enter:this.enter,leave:this.leave,reduced});
  let [cy,span]=this.cameraMode==='dock'?[1.64,.63]:this.cameraMode==='face'?[1.70,.48]:[1.47,.98];
  // Smoothly reframe the same world-space model instead of snapping camera
  // presets. The rig itself supplies alternating shoulder/arm movement.
  if((this.enter||this.leave)&&!reduced&&this.cameraMode==='presenter'){
   cy=1.64+(1.47-1.64)*travel.blend;span=.63+(.98-.63)*travel.blend;
  }
  this.canvas.dataset.travel=String(travel.progress.toFixed(3));
  const distance=2.1;this.camera.position.set(0,cy,distance);this.camera.lookAt(0,cy,0);this.camera.fov=2*Math.atan(span/(2*distance))*180/Math.PI;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  const dpr=Math.min(window.devicePixelRatio||1,1.5);if(this.w!==w||this.h!==h||this.dpr!==dpr){this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h,false);this.w=w;this.h=h;this.dpr=dpr}
  this.renderer.render(this.scene,this.camera);
  this.canvas.dataset.frames=String((Number(this.canvas.dataset.frames)||0)+1);
 }
 useLegacy(err){
  this.running=false;cancelAnimationFrame(this.frameId);this.renderer?.dispose();this.envMap?.dispose();this.ready=false;
  const old=this.canvas,fresh=old.cloneNode(false);old.replaceWith(fresh);this.canvas=fresh;
  fresh.dataset.renderer='legacy';this.status('Compatibility renderer');
  const legacy=new LegacyRig(fresh,this.host,this.readVoice);this.legacy=legacy;legacy.view(this.cameraMode);legacy.setMotionMode(this.motionMode);if(!this.active)legacy.hide();
  const poll=()=>{if(legacy.ready){this.ready=true;this.status('Compatibility renderer · 3D loaded')}else requestAnimationFrame(poll)};poll();
 }
 setFaceMode(m){this.faceMode=m==='stage1'?'stage1':'enhanced';if(this.engine)this.engine.faceMode=this.faceMode;}
 setBodyMode(m){this.bodyMode=m==='stage2'?'stage2':'stage3';if(this.engine)this.engine.bodyMode=this.bodyMode;}
 getBodyDiagnostics(){return this.bodyDiagnostics;}
 getFaceDiagnostics(){return this.faceDiagnostics}
 setMotionMode(m){this.motionMode=m;if(this.engine)this.engine.motionMode=m;this.legacy?.setMotionMode(m)}
 view(m){this.cameraMode=m;this.enter=this.leave=0;this.legacy?.view(m)}
 show(){this.active=true;this.legacy?.show()}
 hide(){this.active=false;this.legacy?.hide()}
 walk(){this.cameraMode='presenter';this.enter=performance.now();this.leave=0;this.legacy?.walk()}
 retreat(){this.leave=performance.now();this.enter=0;this.legacy?.retreat()}
}
export {ThreeIrfanRig as IrfanRig};
