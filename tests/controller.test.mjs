import assert from 'node:assert/strict';import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const elems=new Map();const eventHandlers={};
function fake(){return {hidden:false,disabled:false,value:'',textContent:'',attributes:{},classList:{values:new Set(),add(x){this.values.add(x)},remove(x){this.values.delete(x)}},setAttribute(k,v){this.attributes[k]=v},append(){},focus(){},querySelector(){return null}}}
const el=id=>{if(!elems.has(id))elems.set(id,fake());return elems.get(id)};
globalThis.document={getElementById:el,querySelector:()=>null,createElement:fake,addEventListener:(n,cb)=>eventHandlers[n]=cb};
globalThis.window={addEventListener(){}};globalThis.matchMedia=()=>({matches:true});globalThis.requestAnimationFrame=()=>{};
globalThis.fetch=async()=>({json:async()=>({})});
const navigations=[],spoken=[];globalThis.mockNav=(...a)=>navigations.push(a);globalThis.mockSelected=()=>2;globalThis.mockStopIntro=()=>{};
globalThis.MockRig=class{view(v){this.mode=v}show(){}walk(){}retreat(){}};
let utterance=null,canceled=0;
const wav=new Float32Array(24000).fill(.1);
let unavailable=false;
globalThis.mockVoiceSession={
 unlock(){},create(text){return {text,voice:'bm_lewis',rate:.96,pitch:1,volume:1}},
 start(owner,u){utterance=u;spoken.push(u);if(unavailable){utterance=null;u.onerror({error:'model unavailable'});return}u.onstart({duration:1,audio:wav,sampleRate:24000,time:()=>.3})},
 cancel(){canceled++;utterance=null},release(){}
};
globalThis.Audio=class{constructor(){throw Error('Recorded playback is prohibited in live guide')}};
let r;class Recognition{constructor(){r=this}start(){}abort(){this.aborted=true}}
window.SpeechRecognition=Recognition;
const url=f=>new URL(f,import.meta.url).href;
let src=fs.readFileSync(new URL('../src/coverflow/human-agent.js',import.meta.url),'utf8')
.replace(/import \{navigatePortfolio.*?from '.+?';/,'const {mockNav:navigatePortfolio,mockSelected:getSelectedProject,mockStopIntro:stopIntro}=globalThis;')
.replace(/import \{IrfanRig\}.*?;/,'const IrfanRig=globalThis.MockRig;')
.replace("'./intent.js'",JSON.stringify(url('../src/coverflow/intent.js')))
.replace("'./topics.js'",JSON.stringify(url('../src/coverflow/topics.js')))
.replace("'./guide-engine.js'",JSON.stringify(url('../src/coverflow/guide-engine.js')))
.replace("'./local-speech.js'",JSON.stringify(url('../src/coverflow/local-speech.js')))
.replace(/import \{voiceSession\}.*?;/,'const voiceSession=globalThis.mockVoiceSession;');
await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const wait=()=>new Promise(r=>setTimeout(r,8));
el('ask-launch').onclick();await wait();assert.equal(el('human-controls').hidden,false);assert(utterance.text.includes('Welcome'));

el('human-topic').value='data';el('human-topic').onchange();assert.deepEqual(navigations.at(-1),['work',0,false]);assert(utterance.text.includes('salon owners'));assert(canceled>0);
el('human-mute').onclick();assert.equal(utterance,null);assert(el('human-caption').textContent.includes('salon owners'));
el('human-tour').onclick();assert.equal(utterance,null);assert(el('human-caption').textContent.includes('delivery approach'));
el('human-mute').onclick();
el('human-tour').onclick();assert(utterance.text.includes('delivery approach'));utterance.onend();assert(utterance.text.includes('salon owners'));el('human-stop').onclick();assert.equal(utterance,null);
await el('human-mic').onclick();assert.equal(r,undefined);assert.equal(el('human-consent').hidden,false);
await el('human-allow').onclick();assert(r);assert.equal(el('human-state').textContent,'Listening…');r.onresult({resultIndex:0,results:[[{transcript:'show EHR demo agent'}]]});assert(utterance.text.includes('demo agent'));assert.deepEqual(navigations.at(-1),['work',1,false]);assert(r.aborted);
el('human-example').value='What technologies does it use?';el('human-example').onchange();
assert(utterance.text.includes('dot net'));utterance.onend();
el('human-example').value='What problem does DataInsightLab solve?';el('human-example').onchange();
assert(utterance.text.includes('Booking datasets'));assert.equal(el('human-state').textContent,'Speaking');
utterance.onend();
assert(el('human-caption').textContent.includes('Booking datasets'));
el('human-example').value='What technologies does it use?';el('human-example').onchange();
assert(utterance.text.includes('Pandas'));utterance.onend();
el('human-example').value='Show the live demo';el('human-example').onchange();
assert.equal(el('human-answer-link').hidden,false);assert(el('human-answer-link').href.includes('data-insight-lab'));
el('human-stop').onclick();assert(canceled>0);assert.equal(el('human-answer-link').hidden,true);
// If the model fails, captions remain visible; no alternate voice plays.
unavailable=true;let count=spoken.length;
el('human-example').value='What technologies does it use?';el('human-example').onchange();
assert.equal(spoken.length,count+1);assert(el('human-caption').textContent.includes('Lewis voice unavailable'));
unavailable=false;el('human-topic').value='data';el('human-topic').onchange();assert.equal(spoken.length,count+2);
for(const u of spoken){assert.equal(u.voice,'bm_lewis');assert.equal(u.rate,.96);assert.equal(u.pitch,1);assert.equal(u.volume,1)}
el('human-close').onclick();await wait();assert.equal(el('human-controls').hidden,true);assert.equal(utterance,null);assert.equal(el('ask-launch').attributes['aria-expanded'],'false');
console.log('PASS controller: one voice for greeting, projects, Q&A, tour, mute, navigation, mic, missing voice and close');
