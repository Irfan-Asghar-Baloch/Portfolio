import assert from 'node:assert/strict';
import {VoiceSession,VOICE_ID} from '../src/coverflow/voice-session.js';
import {estimateClip,fitClipToAudio} from '../src/coverflow/local-speech.js';
let worker,source,interrupted=0,started=0,ended=0;
class Worker{constructor(){worker=this;this.messages=[]}postMessage(x){this.messages.push(x)}terminate(){}}
class Context{constructor(){this.state='running';this.currentTime=1;this.destination={}}resume(){return Promise.resolve()}createBuffer(ch,n,sr){return {duration:n/sr,copyToChannel(){}}}createBufferSource(){return source={connect(){},start(){this.started=true},stop(){this.stopped=true},disconnect(){}}}}
const session=new VoiceSession(()=>({Worker,AudioContext:Context}));
const intro=session.create('hello');assert.equal(intro.voice,VOICE_ID);
session.start('hero',intro,()=>interrupted++);const old=worker.messages.at(-1).id;
const reply=session.create('answer');reply.onstart=e=>{started++;assert.equal(e.duration,1);assert.equal(e.time(),0);};reply.onend=()=>ended++;
session.start('agent',reply,()=>{});assert.equal(interrupted,1);const id=worker.messages.at(-1).id;
const audio=new Float32Array(24000).fill(.1);
await session.receive({type:'audio',id:old,audio,sampleRate:24000,voice:VOICE_ID});assert.equal(started,0);
await session.receive({type:'audio',id,audio,sampleRate:24000,voice:VOICE_ID});assert.equal(started,1);assert(source.started);
session.cancel('hero');assert(!source.stopped);
session.release('agent',intro);assert.equal(session.active.u,reply);
source.onended();assert.equal(ended,1);assert.equal(session.active,null);
const next=session.create('test');let error;next.onerror=e=>error=e.error;session.start('agent',next,()=>{});
await session.receive({type:'audio',id:worker.messages.at(-1).id,audio,sampleRate:24000,voice:'other'});assert(error.includes('Invalid Lewis'));
const clip=estimateClip('Hello there.');
const fitted=fitClipToAudio(clip,audio,1);
assert.equal(fitted.duration,1);assert(Math.abs(fitted.phones.at(-1)[2]-1)<.001);assert(fitted.energy[0]>.4);
console.log('PASS fixed Lewis speaker, interruption, stale reply rejection, real playback clock, waveform amplitude, alternate voice rejection');
