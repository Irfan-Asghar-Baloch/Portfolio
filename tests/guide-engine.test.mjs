import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PortfolioGuide} from '../src/coverflow/guide-engine.js';
import {projects} from '../src/coverflow/project-data.js';
import {estimateClip,SpeechClock,chooseLocalVoice} from '../src/coverflow/local-speech.js';
import {AvatarPoseEngine} from '../check-rig/pose-engine.js';
const guide=new PortfolioGuide(),ask=(q,n=0)=>guide.respond(q,n);
const expected=[
 ['Tell me about DataInsightLab','data'],['show E H R demo','ehr'],['explain LLM Support API','support'],['enterprise MIS','mis'],['EMR claims','claims'],['MaxChat','chat']
];
for(const [q,k] of expected){const r=ask(q);assert.equal(r.key,k,q)}
ask('DataInsightLab');let r=ask('What technologies does it use?');assert.equal(r.facet,'stack');assert(r.text.includes('Pandas')&&r.text.includes('React'));
r=ask('What problem does it solve?');assert.equal(r.facet,'problem');assert(r.text.includes('duplicate'));
r=ask('What did he contribute?');assert(r.text.includes('CSV import'));assert.equal(r.facet,'contribution');
r=ask('How can we validate it?');assert.equal(r.facet,'validation');assert(r.text.includes('not measured'));
r=ask('What is the ROI?');assert(r.text.includes('does not claim measured'));
r=ask('Show the live demo');assert.equal(r.link,projects[0].demo);
assert.equal(ask('Repeat that').link,projects[0].demo);
r=ask('EHR Demo Agent live demo');assert.equal(r.link,null);assert(r.text.includes('does not have a public'));
r=ask('Is the project complete?');assert(r.text.includes('remain in development'));
r=ask('Compare DataInsightLab and EHR Demo Agent');assert(r.text.includes('DataInsightLab')&&r.text.includes('EHR Demo Agent'));
r=ask('DataInsightLab and EHR');assert(r.text.includes('Which case study'));assert.equal(ask('second').key,'ehr');
r=ask('What is his CGPA?');assert(r.text.includes('3.96'));
assert(ask('What is his experience?').text.includes('two years'));
assert(ask('What are his skills?').text.includes('Python'));
assert(ask('What is his FDE approach?').text.includes('four delivery'));
assert(ask('How can I contact him?').text.includes('WhatsApp'));
assert(ask('How many projects?').text.includes('six'));
assert.equal(ask('What is his salary?').key,'unknown');
assert.equal(ask('weather').key,'unknown');
assert.equal(ask('next project',5).key,'data');
assert.equal(ask('previous project',0).key,'chat');
for(const action of ['stop','close','mute','unmute'])assert.equal(ask(action).action,action);
assert.equal(ask('take a tour').action,'tour');
assert(ask('privacy').text.includes('does not save'));
guide.reset();assert.equal(ask('repeat').key,'welcome');
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const dict=read('../rig/guide-pronunciation.json');
const clip=estimateClip('DataInsightLab uses Pandas and React. Irfan builds practical solutions.',dict);
assert(clip.duration>1&&clip.phones.some(p=>p[0]==='P')&&clip.captions.length>1);
const clock=new SpeechClock(clip,1000);assert(clock.time(1250)>.2);clock.boundary(clip.words[2][3],1300);assert(clock.time(1300)===clip.words[2][1]);assert(clock.time(1600)<=clip.words[3][1]);
assert.equal(chooseLocalVoice([{name:'Cloud',localService:false,lang:'en-US'}]),null);
assert.equal(chooseLocalVoice([{name:'David',localService:true,lang:'en-US'}]).name,'David');
const raw=fs.readFileSync(new URL('../rig/model.glb',import.meta.url)),D=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
const engine=new AvatarPoseEngine(D,read('../rig/speaking-cues.json'),read('../rig/mocap.json'),read('../rig/phoneme-alignment.json'));
let frames=0,motion=0,mouth=0;
for(let i=0;i<clip.duration*60;i++){
 const p=engine.sample({playing:true,key:'dynamic',time:i/60,dynamicClip:clip},1000+i*1000/60,1/60);
 assert(p.bodyDiagnostics.mode==='stage3');assert.equal(p.diagnostics.aligned,false);
 assert(Object.values(p.morphs).every(Number.isFinite));motion=Math.max(motion,p.bodyDiagnostics.weight);mouth=Math.max(mouth,p.morphs.PP||0,p.morphs.aa||0);
 frames++;
}
assert(motion>.15&&mouth>.12);
console.log('PASS contextual Q&A, grounded facts, commands, clarification, demo links, private fallback, local voice selection, boundary clock and',frames,'dynamic speaking frames');
