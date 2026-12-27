// Fixed neural voice: Lewis (British male), with local WAV-like PCM synthesis.
// Shared ownership prevents the intro and avatar from speaking simultaneously.
export const VOICE_ID='bm_lewis';
export class VoiceSession {
 constructor(platform=()=>globalThis.window){this.platform=platform;this.active=null;this.worker=null;this.context=null;this.serial=0}
 unlock(){
  const p=this.platform(),Context=p?.AudioContext||p?.webkitAudioContext;
  if(!Context)return;
  try{if(!this.context)this.context=new Context();if(this.context.state==='suspended')this.context.resume().catch(()=>{})}catch{}
 }
 create(text){return {text,voice:VOICE_ID,rate:.96,pitch:1,volume:1}}
 ensureWorker(){
  if(this.worker)return this.worker;
  const p=this.platform();if(!p?.Worker)throw Error('Browser workers unavailable');
  const worker=new p.Worker(new URL('../../vendor/kokoro/lewis-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=e=>this.receive(e.data);
  worker.onerror=()=>{if(this.worker===worker){this.worker=null;worker.terminate();this.fail('Speech engine could not load.')}};
  return this.worker=worker;
 }
 start(owner,u,onInterrupted){
  if(this.active){const prev=this.active;this.cancel(prev.owner);prev.onInterrupted?.()}
  this.unlock();this.active={owner,u,onInterrupted,id:++this.serial,source:null};
  try{if(!this.context)throw Error('AudioContext unavailable');this.ensureWorker().postMessage({type:'speak',id:this.serial,text:u.text})}
  catch(error){this.fail(String(error?.message||error))}
 }
 fail(message){const a=this.active;if(a){this.active=null;a.u.onerror?.({error:message})}}
 async receive(m){
  const a=this.active;if(!a)return;
  if(m.type==='progress'){a.u.onprogress?.(m);return}
  if(m.id!==a.id)return;
  if(m.type==='generating'){a.u.onprogress?.({status:'generating'});return}
  if(m.type==='error'){this.fail(m.error);return}
  if(m.type!=='audio')return;
  try{
   const ctx=this.context;await ctx.resume();if(this.active!==a)return;
   if(m.voice!==VOICE_ID||!m.audio?.length||m.sampleRate!==24000)throw Error('Invalid Lewis audio');
   const buffer=ctx.createBuffer(1,m.audio.length,m.sampleRate);buffer.copyToChannel(m.audio,0);
   const source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);a.source=source;
   const start=ctx.currentTime;a.started=start;
   source.onended=()=>{if(this.active===a){this.active=null;a.u.onend?.()}};
   source.start();
   a.u.onstart?.({duration:buffer.duration,time:()=>Math.min(buffer.duration,Math.max(0,ctx.currentTime-start)),audio:m.audio,sampleRate:m.sampleRate});
  }catch(error){if(this.active===a)this.fail(String(error?.message||error))}
 }
 release(owner,u){if(this.active?.owner===owner&&this.active.u===u)this.active=null}
 cancel(owner){
  if(this.active?.owner!==owner)return;
  const a=this.active;this.active=null;
  a.u.onstart=a.u.onend=a.u.onerror=a.u.onprogress=a.u.onboundary=null;
  if(a.source){a.source.onended=null;try{a.source.stop();a.source.disconnect()}catch{}}
  this.worker?.postMessage({type:'cancel',id:++this.serial});
 }
}
export const voiceSession=new VoiceSession();
