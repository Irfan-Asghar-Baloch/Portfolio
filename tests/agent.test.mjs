import assert from 'node:assert/strict';
import fs from 'node:fs';
import {route,topics,tour,projectKeys} from '../src/coverflow/intent.js';
import {voiceScripts} from '../src/coverflow/topics.js';
const cues=JSON.parse(fs.readFileSync(new URL('../rig/speaking-cues.json',import.meta.url)));
const cases={'Tell me about DataInsightLab':'data','show E H R demo':'ehr','explain LLM support API':'support','enterprise MIS':'mis','HL7 claims':'claims','Max Chat':'chat','what skills does he have':'skills','what is FDE':'approach','tell me about his experience':'experience','how can I contact him':'contact','who are you':'welcome','what is the weather':'unknown'};
for(const [q,k] of Object.entries(cases))assert.equal(route(q).key,k,q);
assert.equal(route('next project',5).key,'data');
assert.equal(route('previous project',0).key,'chat');
assert.equal(route('show this project',3).key,'mis');
assert.equal(route('show me the case study of DataInsightLab').detail,true);
assert.equal(route('take a tour').action,'tour');assert.equal(route('stop').action,'stop');assert.equal(route('close').action,'close');
for(const k of Object.keys(topics)){assert(voiceScripts[k],k);assert(cues.clips[k].length>10,k);assert(cues.captions[k].length>0,k);assert(fs.statSync(new URL('../voice/'+k+'.mp3',import.meta.url)).size>1000,k);}
assert(projectKeys.every(k=>tour.includes(k)));
assert(tour.every(k=>topics[k].section));
console.log('PASS 12 question intents, 7 follow-up/control intents, 13 recorded answers, guided tour');
