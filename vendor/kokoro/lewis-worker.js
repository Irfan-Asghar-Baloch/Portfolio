// Browser-only speech inference. No response text is sent outside this worker.
import {KokoroTTS,env,modelEnv} from './kokoro.web.js';
modelEnv.allowRemoteModels=false;
modelEnv.allowLocalModels=true;
modelEnv.localModelPath=new URL('./',import.meta.url).href;
modelEnv.useBrowserCache=false;
modelEnv.backends.onnx.wasm.numThreads=1;
env.wasmPaths=new URL('./',import.meta.url).href;
let modelPromise=null;
function model(){
 if(!modelPromise)modelPromise=KokoroTTS.from_pretrained('model',{dtype:'q8',device:'wasm',progress_callback:p=>postMessage({type:'progress',status:p.status,progress:p.progress,file:p.file})}).catch(e=>{modelPromise=null;throw e});
 return modelPromise;
}
// Limit utterance length so the neural tokenizer cannot silently truncate text.
function chunks(text){
 const sentences=text.match(/[^.!?;]+[.!?;]*|[.!?;]+/g)||[text],out=[];
 for(const sentence of sentences){
  let part='';
  for(const word of sentence.trim().split(/\s+/)){if(part&&part.length+word.length>180){out.push(part);part=''}part+=(part?' ':'')+word}
  if(part)out.push(part);
 }
 return out;
}
// These two immutable introductions were rendered with the same q8 model,
// exact Lewis embedding and speed. Play immediately while the model warms.
const introText="Hi, I’m Irfan Asghar, a Full Stack A I Engineer. I am working toward Forward Deployed Engineering, connecting business problems with practical A I solutions. My approach is to understand the workflow, design and build a solution, and validate it with the people who use it.";
const ready=new Map([["Welcome! I'm Irfan's digital portfolio guide.",'greeting.wav'],[introText,'hero.wav']]);
async function readReady(file){
 const response=await fetch(new URL('./ready/'+file,import.meta.url));
 if(!response.ok)throw Error('Ready clip unavailable');
 const bytes=await response.arrayBuffer(),view=new DataView(bytes);
 // IEEE float mono 24 kHz WAV; skip optional RIFF chunks.
 if(view.getUint32(0,false)!==0x52494646||view.getUint32(8,false)!==0x57415645)throw Error('Invalid WAV');
 let format=false;
 for(let i=12;i+8<=bytes.byteLength;){
  const tag=view.getUint32(i,false),size=view.getUint32(i+4,true),start=i+8;
  if(start+size>bytes.byteLength)throw Error('Truncated WAV');
  if(tag===0x666d7420){format=view.getUint16(start,true)===3&&view.getUint16(start+2,true)===1&&view.getUint32(start+4,true)===24000&&view.getUint16(start+14,true)===32}
  if(tag===0x64617461&&format&&size%4===0){const out=new Float32Array(size/4);for(let j=0;j<out.length;j++)out[j]=view.getFloat32(start+j*4,true);return out}
  i=start+size+(size&1);
 }
 throw Error('Unsupported cached WAV');
}
let latest=0,chain=Promise.resolve();
self.onmessage=e=>{
 const m=e.data;
 if(m.type==='cancel'){latest=m.id;return}
 if(m.type!=='speak')return;
 latest=m.id;
 chain=chain.catch(()=>{}).then(async()=>{
  const {id,text}=m;if(id!==latest)return;
  try{
   if(ready.has(text)){
    try{const audio=await readReady(ready.get(text));if(id!==latest)return;postMessage({type:'audio',id,audio,sampleRate:24000,voice:'bm_lewis'},[audio.buffer]);model().catch(()=>{});return}
    catch{/* If a ready clip is unavailable, synthesize the same voice. */}
   }
   const tts=await model();if(id!==latest)return;
   postMessage({type:'generating',id});
   const parts=[];let length=0;const gap=1200;
   for(const piece of chunks(text)){
    if(id!==latest)return;
    const result=await tts.generate(piece,{voice:'bm_lewis',speed:.96});
    if(id!==latest)return;
    const audio=new Float32Array(result.audio);
    if(!audio.length||audio.some(x=>!Number.isFinite(x)))throw Error('Invalid speech audio');
    parts.push(audio);length+=audio.length+gap;
   }
   if(!parts.length)throw Error('Empty speech');
   const audio=new Float32Array(length-gap);let offset=0;
   for(const p of parts){audio.set(p,offset);offset+=p.length+gap}
   if(id===latest)postMessage({type:'audio',id,audio,sampleRate:24000,voice:'bm_lewis'},[audio.buffer]);
  }catch(error){if(id===latest)postMessage({type:'error',id,error:String(error?.message||error)})}
 });
};
