import {APPROACH_MS,RETREAT_MS} from './rig/motion.js';
import {IrfanRig} from "./rig/real-presenter.js";
'use strict';
const $=id=>document.getElementById(id);
// The pendant cord changes and persists the theme, with reduced-motion support.
function initializeTheme(){
 const root=document.documentElement,toggle=$('theme-toggle'),label=$('theme-label');
 if(!toggle||!label)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let changing=false;
 function update(theme){
  const light=theme==='light';
  root.dataset.theme=light?'light':'dark';
  const next=light?'dark':'light';
  const text='Pull the cord to switch to '+next+' theme';
  toggle.setAttribute('aria-label',text);toggle.title=text;
  label.textContent=light?'Dark':'Light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light?'#f6f8f8':'#10171b');
 }
 function persist(theme){
  update(theme);

 }
 update(root.dataset.theme);
 toggle.addEventListener('click',()=>{
  if(changing)return;
  const theme=root.dataset.theme==='light'?'dark':'light';
  if(motion.matches){persist(theme);return}
  changing=true;toggle.classList.add('pendant-pulling');
  // Let the physical pull/swing complete before switching the full palette.
  setTimeout(()=>{
   toggle.classList.remove('pendant-pulling');
   if(motion.matches){persist(theme);changing=false;return}
   root.classList.add('theme-transitioning');
   // Native view transition provides a whole-page crossfade, including gradients.
   if(typeof document.startViewTransition==='function'){
    try{
     const transition=document.startViewTransition(()=>persist(theme));
     transition.finished.catch(()=>{}).finally(()=>{root.classList.remove('theme-transitioning');changing=false});
     return;
    }catch{/* Older browsers use normal CSS color transitions. */}
   }
   persist(theme);
   setTimeout(()=>{root.classList.remove('theme-transitioning');changing=false},600);
  },320);
 });
}
initializeTheme();

const projects=[
{name:'DataInsightLab',kind:'Personal project · Business analytics · Deployed frontend',summary:'Help salon owners understand booking data without manually inspecting CSV spreadsheets.',solution:'An upload-to-report application that validates and cleans CSV records and produces a business analytics view.',tags:['Python','Pandas','React','CSV analytics'],audience:'Salon owners and operations teams working with booking exports.',problem:'Booking datasets can contain missing values, duplicate rows and inconsistent records, making it difficult to understand performance.',contribution:'Built the upload-to-report workflow: CSV import, data cleaning, validation and analytics. The deployed interface currently supports salon booking datasets.',value:'Makes data-quality issues and business insights easier to inspect in a single workflow.',validation:'Measure time from upload to usable report; check validation accuracy against known sample datasets.',demo:'https://data-insight-lab-wzm2.vercel.app',image:'./data-insight-lab.jpg',status:'Live demo'},
{name:'EHR Demo Agent',kind:'Professional contribution · In development',summary:'Connect a healthcare product demonstration with a meeting, voice introduction and EHR screen share.',solution:'An AI-assisted meeting workflow that connects voice playback and EHR screen sharing; further automation is in progress.',tags:['.NET','LLMs','Recall','Speech services'],audience:'Healthcare product demonstration teams and meeting participants.',problem:'Demonstrations need coordinated meeting, voice and application workflows; disconnected steps can interrupt the experience.',contribution:'Meeting integration, sequential audio playback, speech-provider fallbacks and runtime telemetry. Automated EHR login and dashboard navigation remain ongoing work.',value:'Supports a more connected demonstration workflow. This is still under development.',validation:'Track completion of demo steps, speech playback reliability and failure recovery in test meetings.',nodes:['Meeting','Voice intro','EHR share'],status:'In development'},
{name:'LLM Support API',kind:'Personal practice project · AI',summary:'Translate free-text support requests into structured, actionable responses.',solution:'An LLM-backed API that extracts intent, retrieves relevant context and returns validated structured responses.',tags:['Python','FastAPI','Gemini','Pydantic'],audience:'Support workflows that need to interpret customer requests and access order services.',problem:'Free-text support requests need clear intent and reliable integration with order services.',contribution:'Gemini intent extraction, Pydantic responses, RAG retrieval, and external API timeout and error handling.',value:'Provides a structured interface for downstream support actions instead of relying only on unstructured text.',validation:'Evaluate intent accuracy, schema validity and correct fallback behavior on a labeled test set.',nodes:['Request','LLM + RAG','Structured response']},
{name:'Enterprise MIS',kind:'Professional contribution · Enterprise software',summary:'Connect HR, attendance, payroll and business operations through consistent backend workflows.',solution:'Backend APIs and SQL workflows for attendance, loans, payroll, attachments and operational reporting.',tags:['ASP.NET Core','SQL Server','Dapper'],audience:'HR, payroll and operations teams using enterprise management software.',problem:'HR and business operations need consistent data across departments, workflows and reports.',contribution:'Backend APIs for attendance, loans, medical and payroll workflows, transactional updates, attachments and Excel reporting.',value:'Supports consistent processing and reporting across related business operations.',validation:'Check transaction integrity, reporting accuracy and processing of representative business-rule scenarios.',nodes:['Operations','REST APIs','SQL & reports']},
{name:'EMR & Claims',kind:'Professional contribution · Healthcare',summary:'Improve the reliability of healthcare data ingestion and mapping workflows.',solution:'Data-validation and mapping logic for Excel claims imports, duplicate checks and HL7 processing.',tags:['C#','SQL Server','HL7','Excel'],audience:'Healthcare and claims-processing teams handling imported records.',problem:'Imported claims must map accurately to patients, payers, physicians and charges.',contribution:'Excel import validation, duplicate checks, mapping logic, HL7 parsing and application maintenance.',value:'Supports consistent data ingestion and helps identify validation issues before further processing.',validation:'Measure duplicate detection and mapping correctness against known expected records.',nodes:['Import','Validate & map','Claims data']},
{name:'MaxChat',kind:'Professional contribution · Real-time systems',summary:'Connect messaging workflows through real-time backend services.',solution:'Communication APIs, database workflows and SignalR events supporting real-time messaging.',tags:['.NET','SignalR','WebRTC'],audience:'Users and teams relying on timely communication within an application.',problem:'Messaging workflows require live updates and connected backend services.',contribution:'Communication APIs, SignalR events, database queries and real-time integrations.',value:'Supports live communication and connected message delivery workflows.',validation:'Test event delivery, reconnect behavior, and response latency under representative conditions.',nodes:['Client','SignalR','Messaging API']}
];
let selected=0,detailsOpen=false,drag=null,dragged=false;
const stage=$('cover-stage'),track=$('cover-track');
function el(tag,cls,text){const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a}
function link(label,url,cls='btn secondary'){const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function button(label,fn,cls='btn secondary'){const a=el('button',cls,label);a.type='button';a.addEventListener('click',fn);return a}
function makeVisual(p){const visual=el('div','visual'+(p.image?' actual':''));if(p.image){const img=new Image();img.src=p.image;img.alt='Actual DataInsightLab website home and file upload';img.draggable=false;visual.append(img)}else{const d=el('div','diagram');d.append(el('div','diagram-head','Workflow concept'));const row=el('div','diagram-row');p.nodes.forEach((n,i)=>{if(i)row.append(el('span','diagram-arrow','→'));row.append(el('span','diagram-node',n))});d.append(row,el('div','diagram-caption','Illustrative system flow · not a product screenshot'));visual.append(d)}return visual}
function draw(){
 projects.forEach((p,i)=>{
  const b=el('button','cover-card');b.type='button';b.setAttribute('aria-label','Select '+p.name);
  b.append(makeVisual(p));
  const t=el('div','card-title');t.append(el('span','',p.name),el('small','',p.status||'Case study'));b.append(t);
  b.addEventListener('click',()=>{if(dragged)return;if(selected===i)toggleDetails(!detailsOpen);else choose(i)});
  track.append(b);
  const dot=button('',()=>choose(i),'');dot.setAttribute('aria-label','Select '+p.name);$('dots').append(dot);
 });
 render();
}
function distance(i){const n=projects.length;let d=i-selected;while(d>n/2)d-=n;while(d<-n/2)d+=n;return d}
function layout(delta=0){
 const small=window.innerWidth<=700;
 [...track.children].forEach((b,i)=>{
  const d=distance(i),abs=Math.abs(d);
  b.style.setProperty('--shift',((small?70:79)*d+delta/(small?3.2:6))+'%');
  b.style.setProperty('--z',(-abs*55)+'px');
  b.style.setProperty('--tilt',(-Math.sign(d)*Math.min(abs,1)*18)+'deg');
  b.style.setProperty('--scale',String(abs===0?1:.84));
  b.style.setProperty('--opacity',String(abs===0?1:abs===1?.96:0));
  b.style.setProperty('--order',String(9-abs));
  b.dataset.away=String(abs>1);b.dataset.side=d<0?'previous':d>0?'next':'active';
  b.classList.toggle('selected',abs===0);b.setAttribute('aria-pressed',String(abs===0));
  b.tabIndex=abs>1?-1:0;b.setAttribute('aria-hidden',String(abs>1));
 });
}
function render(){
 const p=projects[selected];layout();
 $('category').textContent=p.kind;$('project-title').textContent=p.name;
 $('project-problem').textContent=p.problem;$('project-solution').textContent=p.solution;$('project-value').textContent=p.value;
 $('project-tags').replaceChildren(...p.tags.map(t=>el('span','',t)));
 $('counter').textContent=String(selected+1).padStart(2,'0')+' / '+String(projects.length).padStart(2,'0');
 [...$('dots').children].forEach((b,i)=>b.setAttribute('aria-current',String(i===selected)));
 $('prev').setAttribute('aria-label','Previous project: '+projects[(selected+projects.length-1)%projects.length].name);
 $('next').setAttribute('aria-label','Next project: '+projects[(selected+1)%projects.length].name);
 const a=$('project-actions'),trigger=button('View case study',()=>toggleDetails(!detailsOpen));
 trigger.id='case-toggle';trigger.setAttribute('aria-controls','details');trigger.setAttribute('aria-expanded','false');
 a.replaceChildren(trigger);if(p.demo)a.prepend(link('Live demo ↗',p.demo,'btn primary'));
}
function choose(i){
 const next=(i+projects.length)%projects.length;
 if(next===selected){layout();return}
 if(document.activeElement&&$('details').contains(document.activeElement))stage.focus({preventScroll:true});
 selected=next;detailsOpen=false;$('details').hidden=true;render();
 const info=$('selected-info');
 info.classList.remove('case-enter');void info.offsetWidth;info.classList.add('case-enter');
}
function renderDetail(){
 const p=projects[selected],d=$('details');d.replaceChildren();
 const close=button('×',()=>{toggleDetails(false);$('case-toggle').focus({preventScroll:true})},'close');close.setAttribute('aria-label','Close case study');
 d.append(close,el('h3','','Case study: '+p.name));
 const grid=el('div','details-grid');
 for(const [h,v] of [['Business context & users',p.audience],['My contribution',p.contribution],['Proposed success measures',p.validation]]){
  const col=el('div');col.append(el('h4','',h),el('p','',v));grid.append(col)
 }
 d.append(grid,el('p','privacy-note','Success measures are proposed validation criteria, not reported results.'));
 if(p.demo){const a=link('Open verified project demo ↗',p.demo,'text-link');d.append(a)}
 else d.append(el('p','privacy-note','A public demo is not available for this project.'));
 d.hidden=false;
}
function toggleDetails(on){
 detailsOpen=on;const trigger=$('case-toggle');trigger.setAttribute('aria-expanded',String(on));trigger.textContent=on?'Hide case study':'View case study';
 if(on){renderDetail();$('details').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 else $('details').hidden=true;
}
$('prev').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
stage.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(selected+(e.key==='ArrowRight'?1:-1))}});
stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};dragged=false});
stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dragged&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){dragged=true;stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');track.classList.add('dragging')}if(dragged)layout(Math.max(-160,Math.min(160,dx)))});
function end(e){if(!drag)return;const dx=e.clientX-drag.x;const was=dragged;drag=null;stage.classList.remove('dragging');track.classList.remove('dragging');if(was&&Math.abs(dx)>40)choose(selected+(dx<0?1:-1));else layout();if(was)setTimeout(()=>dragged=false,100)}
stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',()=>{drag=null;dragged=false;stage.classList.remove('dragging');track.classList.remove('dragging');layout()});stage.addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault()}},true);window.addEventListener('resize',()=>layout());draw();
const avatar=$('avatar-panel'),perspective=$('avatar-perspective'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
avatar.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduce.matches)return;const r=avatar.getBoundingClientRect();perspective.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*12+'deg');perspective.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*8+'deg')});
avatar.addEventListener('pointerleave',()=>{perspective.style.setProperty('--rx','0deg');perspective.style.setProperty('--ry','0deg')});
// Type the business headline once; preserve the full-size layout and accessible text.
function typeHeadline(){
 const rows=[...document.querySelectorAll('.business-headline .type-line')];
 if(reduce.matches||!rows.length)return;
 const words=rows.map(row=>row.querySelector('.typed').textContent);
 rows.forEach(row=>row.querySelector('.typed').textContent='');
 let i=0,j=0;
 function step(){
  if(reduce.matches){rows.forEach((row,k)=>{row.querySelector('.typed').textContent=words[k];row.classList.remove('is-typing')});return}
  const row=rows[i],out=row.querySelector('.typed');
  row.classList.add('is-typing');out.textContent=words[i].slice(0,++j);
  if(j<words[i].length){setTimeout(step,37);return}
  row.classList.remove('is-typing');
  if(++i<rows.length){j=0;setTimeout(step,200)}
 }
 setTimeout(step,180);
}
typeHeadline();
// Compact profile highlights: reveal and count up once on entry.
function animateHighlights(){
 const section=document.querySelector('.proof');
 if(!section||reduce.matches||!('IntersectionObserver'in window))return;
 const items=[...section.querySelectorAll('.proof-item')];
 const counts=[...section.querySelectorAll('[data-counter]')];
 section.classList.add('proof-motion-ready');
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  observer.disconnect();
  items.forEach((item,i)=>{item.style.setProperty('--proof-delay',reduce.matches?'0ms':i*90+'ms');item.classList.add('is-visible')});
  if(reduce.matches)return;
  counts.forEach(count=>{count.textContent=count.dataset.counter==='experience'?'0 years':'0.00/4.0'});
  const started=performance.now(),duration=850;
  function tick(now){
   const progress=reduce.matches?1:Math.min((now-started)/duration,1);
   const eased=1-Math.pow(1-progress,3);
   counts.forEach(count=>{
    if(count.dataset.counter==='experience'){
     const n=Math.floor(eased*2);
     count.textContent=progress===1?'2+ years':n+(n===1?' year':' years');
    }else{
     count.textContent=(3.96*eased).toFixed(2)+'/4.0';
    }
   });
   if(progress<1)requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 },{threshold:.15});
 observer.observe(section);
}
animateHighlights();
// FDE delivery workflow: keyboard-accessible stages and a one-time connector reveal.
function initializeWorkflow(){
 const workflow=$('delivery-workflow');
 if(!workflow)return;
 const phases=[
  {stage:'Discover',title:'Understand the business',description:'Understand stakeholders, existing workflows, operational challenges, constraints and success criteria before choosing a technology.',deliverable:'Clear problem statement & success criteria'},
  {stage:'Design',title:'Architect the solution',description:'Map requirements, data flows and integrations. Choose software, AI or both based on the business need, then define a feasible delivery plan.',deliverable:'Solution architecture & delivery plan'},
  {stage:'Build',title:'Engineer & integrate',description:'Develop a usable prototype, build APIs and integrations, test business rules, validate data and handle failure cases.',deliverable:'Working solution & validation tests'},
  {stage:'Deploy & iterate',title:'Validate business value',description:'Plan deployment, check reliability and usability, collect stakeholder feedback, and assess agreed success criteria before deciding what to improve.',deliverable:'Deployment & feedback loop'}
 ];
 const tabs=[...workflow.querySelectorAll('[role="tab"]')],panel=$('workflow-panel');
 let selectedPhase=0;
 function setPhase(i,focus=false){
  if(i<0||i>=phases.length)return;
  const phase=phases[i],changed=i!==selectedPhase;
  selectedPhase=i;
  tabs.forEach((tab,j)=>{tab.setAttribute('aria-selected',String(i===j));tab.tabIndex=i===j?0:-1});
  panel.setAttribute('aria-labelledby',tabs[i].id);
  $('workflow-stage').textContent=phase.stage;
  $('workflow-title').textContent=phase.title;
  $('workflow-desc').textContent=phase.description;
  $('workflow-deliverable').textContent=phase.deliverable;
  if(changed&&!reduce.matches){panel.classList.remove('workflow-panel-enter');void panel.offsetWidth;panel.classList.add('workflow-panel-enter')}
  if(focus)tabs[i].focus({preventScroll:true});
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>setPhase(i));
  tab.addEventListener('keydown',e=>{
   const vertical=matchMedia('(max-width: 700px)').matches;
   let next;
   if(e.key==='Home')next=0;
   else if(e.key==='End')next=tabs.length-1;
   else if(e.key===(vertical?'ArrowDown':'ArrowRight'))next=(i+1)%tabs.length;
   else if(e.key===(vertical?'ArrowUp':'ArrowLeft'))next=(i+tabs.length-1)%tabs.length;
   else return;
   e.preventDefault();setPhase(next,true);
  });
 });
 function orientation(){workflow.querySelector('[role="tablist"]').setAttribute('aria-orientation',matchMedia('(max-width: 700px)').matches?'vertical':'horizontal')}
 orientation();window.addEventListener('resize',orientation);
 if(!reduce.matches&&'IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){workflow.classList.add('workflow-visible');observer.disconnect()}
  },{threshold:.15});
  observer.observe(workflow);
 }else workflow.classList.add('workflow-visible');
}
initializeWorkflow();
// Shared evidence links select a real case study in the existing carousel.
function bindCaseStudyLinks(root){
 root.querySelectorAll('[data-project]').forEach(link=>{
  link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   const index=Number(link.dataset.project);
   if(!Number.isInteger(index)||index<0||index>=projects.length)return;
   e.preventDefault();choose(index);
   $('project-title').setAttribute('tabindex','-1');
   $('project-title').focus({preventScroll:true});
   $('work').scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});
  });
 });
}
// Capabilities link to evidence in the existing case-study carousel.
function initializeCapabilities(){
 const grid=$('capability-grid');
 if(!grid)return;
 const cards=[...grid.querySelectorAll('.capability-card')];
 cards.forEach((card,i)=>{
  card.style.setProperty('--capability-delay',(i%3)*85+'ms');
  const toggle=card.querySelector('.capability-button'),related=card.querySelector('.capability-related');
  function resetTilt(){card.style.setProperty('--cap-rx','0deg');card.style.setProperty('--cap-ry','0deg')}
  toggle.addEventListener('click',()=>{
   const expanded=toggle.getAttribute('aria-expanded')==='true';
   toggle.setAttribute('aria-expanded',String(!expanded));related.hidden=expanded;card.classList.toggle('capability-open',!expanded);resetTilt();
  });
  card.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||reduce.matches||!related.hidden)return;
   const rect=card.getBoundingClientRect();
   card.style.setProperty('--cap-rx',((.5-(e.clientY-rect.top)/rect.height)*4).toFixed(2)+'deg');
   card.style.setProperty('--cap-ry',(((e.clientX-rect.left)/rect.width-.5)*5).toFixed(2)+'deg');
  });
  card.addEventListener('pointerleave',resetTilt);
  bindCaseStudyLinks(related);
 });
 if(!reduce.matches&&'IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('capability-revealed');observer.unobserve(entry.target)}});
  },{threshold:.12});
  cards.forEach(card=>observer.observe(card));
 }
}
initializeCapabilities();

// Professional timeline: animate the rail once and preserve native disclosure controls.
function initializeExperience(){
 const journey=$('experience-journey');
 if(!journey)return;
 bindCaseStudyLinks(journey);
 const timeline=journey.querySelector('.experience-timeline');
 if(!reduce.matches&&'IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){journey.classList.add('experience-visible');observer.disconnect()}
  },{threshold:.15});
  observer.observe(timeline);
 }else journey.classList.add('experience-visible');
}
initializeExperience();
// One-time story reveal; all career stages remain readable without animation.
function initializeAbout(){
 const story=$('about-story');
 if(!story||reduce.matches||!('IntersectionObserver'in window))return;
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){story.classList.add('about-visible');observer.disconnect()}
 },{threshold:.15});
 observer.observe(story);
}
initializeAbout();
// One-time contact entrance, including the footer; links remain usable without motion.
function initializeContact(){
 const contact=$('contact-layout'),footer=document.querySelector('.footer');
 if(!contact||reduce.matches||!('IntersectionObserver'in window))return;
 const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('contact-visible');observer.unobserve(entry.target)}});
 },{threshold:.12});
 observer.observe(contact);
 if(footer)observer.observe(footer);
}
initializeContact();





const lines=['Hi, I’m Irfan Asghar, a Full Stack AI Engineer.','I am working toward Forward Deployed Engineering, connecting business problems with practical AI solutions.','My approach is to understand the workflow, design and build a solution, and validate it with the people who use it.'];
const introAudio=new Audio('./intro.mp3');introAudio.preload='metadata';
let voiceRun=0,playing=false;
function setVoice(active){playing=active;$('intro-btn').setAttribute('aria-pressed',String(active));$('intro-label').textContent=active?'Mute intro':'Unmute intro';$('avatar-audio').classList.toggle('playing',active);$('voice-status').textContent=active?'Playing introduction':'Audio muted';$('transcript').classList.toggle('speaking',active)}
function captions(){if(!playing)return;const t=introAudio.currentTime;const line=lines[t<4.38?0:t<11.17?1:2];if($('transcript').textContent!==line)$('transcript').textContent=line}
function mute(){voiceRun++;introAudio.pause();introAudio.currentTime=0;setVoice(false);$('transcript').textContent='Introduction muted. Click unmute to listen again.'}
async function startVoice(){const token=++voiceRun;introAudio.currentTime=0;setVoice(true);captions();try{await introAudio.play();if(token!==voiceRun)return;captions()}catch{if(token!==voiceRun)return;setVoice(false);$('transcript').textContent=lines.join(' ')+' (Audio playback unavailable.)'}}
introAudio.addEventListener('timeupdate',captions);introAudio.addEventListener('ended',()=>{setVoice(false);$('transcript').textContent='Introduction complete. Click unmute to replay.'});$('intro-btn').onclick=()=>playing?mute():startVoice();window.addEventListener('pagehide',()=>introAudio.pause());
const menu=$('menu');menu.onclick=()=>{const open=$('navlinks').classList.toggle('open');menu.setAttribute('aria-expanded',String(open))};$('navlinks').addEventListener('click',()=>{$('navlinks').classList.remove('open');menu.setAttribute('aria-expanded','false')});
const voiceScripts = {"greeting":"Welcome! I'm Irfan's digital portfolio guide.","welcome":"Welcome! I'm Irfan's digital portfolio guide. Ask about a project, his engineering experience, or let me take you on a guided tour.","approach":"Irfan's delivery approach starts with understanding the business problem. Then he designs, builds, validates, and improves solutions with user feedback.","data":"Data Insight Lab helps salon owners turn booking spreadsheets into useful business insights. It cleans and validates records, then presents an analytics report.","ehr":"The E H R demo agent connects meeting interactions, voice playback, and screen sharing. Automated login and navigation are still in development.","skills":"Irfan combines dot net, Python, React, SQL Server, and applied AI. His focus is connecting reliable software with practical business needs.","experience":"Irfan has over two years of professional dot net experience at Max Remind, with enterprise and healthcare workflows and an additional AI engineering role.","support":"The L L M support API extracts intent from support requests, retrieves relevant context, and returns structured responses with validation and error handling.","mis":"Enterprise M I S connects attendance, payroll, and operations through backend APIs and SQL workflows. The goal is consistent business processing and reporting.","claims":"For E M R and claims, Irfan contributed to Excel import validation, duplicate checks, data mapping, and H L seven processing.","chat":"Max Chat supports real-time messaging with dot net communication APIs, Signal R events, database workflows, and application integration.","contact":"You can contact Irfan through email, LinkedIn, or WhatsApp. His portfolio includes the direct links, and he welcomes technical and career conversations.","unknown":"I don't have verified information for that question. Ask about Irfan's projects, skills, delivery approach, or experience. I won't invent details."};
const dock=$('assistant'),launch=$('ask-launch'),chat=$('chat'),scene=$('agent-scene'),input=$('ask-input');
const labels={home:'Introduction',work:'Case studies',approach:'Delivery approach',expertise:'Expertise',experience:'Experience',about:'About Irfan',contact:'Contact'};
const topics={
 welcome:{section:'home'},approach:{section:'approach'},data:{section:'work',project:0},ehr:{section:'work',project:1},
 skills:{section:'expertise'},experience:{section:'experience'},support:{section:'work',project:2},mis:{section:'work',project:3},
 claims:{section:'work',project:4},chat:{section:'work',project:5},contact:{section:'contact'},unknown:{}
};
const projectKeys=['data','ehr','support','mis','claims','chat'];
const tourOrder=['welcome','approach','data','ehr','skills','experience','contact'];
let micMode='idle',recognition=null,recognitionEpoch=0,micTimeout=null,browserVoiceConsent=false,voiceQueue=[];
let voiceOn=false, player=null, currentKey='welcome', tourIndex=-1, tourTimer=null, serial=0, lastProject=null, voiceLead=0, userMuted=false, avatarExpanded=false;
const canvas=$('rig-canvas');
const rig=new IrfanRig(canvas,scene,()=>({playing:!!player&&!player.paused&&!player.ended&&(player.currentTime>=voiceLead),listening:micMode==='listening',key:currentKey,time:Math.max(0,(player?.currentTime||0)-voiceLead)}));
rig.view('full');rig.show();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function state(label,mode=''){const sub=$('avatar-subtitle');if(sub)sub.hidden=mode!=='speaking'; const status=$('avatar-status');const message=label==='Ready to guide you'?'Tap mic to ask':label;if(status.textContent!==message)status.textContent=message;status.dataset.mode=mode; $('agent-state').textContent=label;scene.classList.toggle('speaking',mode==='speaking');scene.classList.toggle('listening',mode==='listening'); }
function halt(){voiceQueue=[];serial++;clearTimeout(tourTimer);tourTimer=null;if(player){player.pause();player.onended=null;player.onerror=null;player=null}voiceLead=0;state('Ready to guide you')}
function endTour(){tourIndex=-1;$('agent-tour').hidden=false;$('agent-next').hidden=true;$('agent-stop').hidden=true;$('agent-progress').textContent='6 case studies'}
function updateAvatarVoice(){const b=$('avatar-mute');b.setAttribute('aria-pressed',String(!voiceOn));b.setAttribute('aria-label',voiceOn?'Mute avatar voice':'Enable avatar voice');b.title=voiceOn?'Mute avatar voice':'Enable avatar voice';}
let avatarMoving=false,dockRect=null;
function rememberDock(){
 const r=canvas.getBoundingClientRect();
 return {width:r.width,height:r.height,right:innerWidth-r.right,bottom:innerHeight-r.bottom};
}
function dockInStage(){
 const r=canvas.getBoundingClientRect(),d=dockRect;
 return {x:(innerWidth-d.right-d.width/2-r.left)/r.width,y:(innerHeight-d.bottom-d.height/2-r.top)/r.height,w:d.width/r.width,h:d.height/r.height};
}
function afterTravel(ms,done){if(motion.matches){done();return}setTimeout(()=>requestAnimationFrame(done),ms+70)}
function openAgent(on){
 if(avatarMoving||on===avatarExpanded)return;
 cancelListening();halt();endTour();avatarExpanded=on;document.body.classList.toggle('presenter-open',on);
 dock.hidden=true;launch.hidden=false;document.body.classList.remove('agent-open');
 avatarMoving=!motion.matches;launch.classList.add('is-traveling');launch.setAttribute('aria-busy',String(avatarMoving));$('avatar-controls').hidden=true;
 if(on){
  // Activate a waist-up, fixed-size speaking stage. The small corner invitation is replaced by the presenter; no walking or zoom.
  dockRect=rememberDock();launch.classList.add('is-expanded');
  launch.setAttribute('aria-expanded','true');launch.setAttribute('aria-label','Return avatar to corner');
  if(playing)mute();rig.show();
  if(motion.matches)rig.view('presenter');else rig.walk(dockInStage());
  currentKey='greeting';voiceOn=!userMuted;updateAvatarVoice();
  if(voiceOn)speak('greeting',serial,{entrance:true});else state('Voice muted');
  afterTravel(APPROACH_MS,()=>{avatarMoving=false;launch.classList.remove('is-traveling');launch.removeAttribute('aria-busy');$('avatar-controls').hidden=false});
 }else{
  // Brief restrained retreat, then restore the small waist-up invitation.
  if(!motion.matches)rig.retreat(dockInStage());
  afterTravel(RETREAT_MS,()=>{
   rig.view('full');rig.show();launch.classList.remove('is-expanded','is-traveling');launch.removeAttribute('aria-busy');
   launch.setAttribute('aria-expanded','false');launch.setAttribute('aria-label','Talk to Irfan AI');
   avatarMoving=false;launch.focus({preventScroll:true});
  });
 }
}
launch.onclick=()=>openAgent(!avatarExpanded);$('meet-rig').onclick=()=>openAgent(true);$('ask-close').onclick=()=>openAgent(false);
$('avatar-close').onclick=()=>openAgent(false);
$('avatar-tour').onclick=()=>{if(!avatarExpanded)return;cancelListening();halt();endTour();voiceQueue=tourOrder.slice(1);playVoiceTopic(tourOrder[0])};
$('avatar-mute').onclick=()=>{cancelListening();voiceOn=!voiceOn;userMuted=!voiceOn;halt();updateAvatarVoice();if(voiceOn)speak('greeting',serial);else state('Voice muted')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&avatarExpanded)openAgent(false)});
let rigDrag=null;
const rigCanvas=$('rig-canvas');
rigCanvas.addEventListener('pointerdown',e=>{if(dock.hidden)return;rigDrag=e.clientX;rigCanvas.setPointerCapture(e.pointerId)});
rigCanvas.addEventListener('pointermove',e=>{if(rigDrag===null)return;rig.targetYaw=Math.max(-.17,Math.min(.17,rig.targetYaw+(e.clientX-rigDrag)*.004));rigDrag=e.clientX});
rigCanvas.addEventListener('pointerup',()=>rigDrag=null);rigCanvas.addEventListener('pointercancel',()=>rigDrag=null);
rigCanvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rig.targetYaw=Math.max(-.17,Math.min(.17,rig.targetYaw+(e.key==='ArrowRight'?.06:-.06)))}});
document.querySelectorAll('[data-rig-view]').forEach(b=>b.onclick=()=>rig.view(b.dataset.rigView));
$('rig-walk').onclick=()=>rig.walk();
function navigate(topic,detail=false) {
 if(!topic.section)return;
 const section=$(topic.section);if(!section)return;
 if(Number.isInteger(topic.project)){choose(topic.project);lastProject=topic.project;if(detail){detailsOpen=true;renderDetail();$('case-toggle').setAttribute('aria-expanded','true');$('case-toggle').textContent='Hide case study'}}
 else if(topic.section==='work')lastProject=selected;
 document.querySelectorAll('.agent-target').forEach(x=>x.classList.remove('agent-target'));const target=Number.isInteger(topic.project)?$('selected-info'):section.querySelector('.section-head')||section.querySelector('h2')||section;
 target.classList.add('agent-target');setTimeout(()=>target.classList.remove('agent-target'),2300);
 section.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
 $('agent-location').textContent='Viewing · '+(Number.isInteger(topic.project)?projects[topic.project].name:labels[topic.section]);
}
function appendMessage(text,type='response',topic=null){const message=el('div',type,text);if(topic&&Number.isInteger(topic.project)){const p=projects[topic.project];if(p.demo)message.append(document.createElement('br'),link('Open live demo ↗',p.demo,'text-link'));const more=button('View case study',()=>navigate(topic,true),'text-link');more.style.cssText='background:none;border:0;color:#9ee4d6;font-size:11px;text-align:left;padding:5px 0;display:block';message.append(more)}chat.append(message);chat.scrollTop=chat.scrollHeight;}
function finish(id){if(id!==serial)return;state('Ready to guide you');if(voiceQueue.length&&avatarExpanded){tourTimer=setTimeout(()=>{if(id===serial&&voiceQueue.length)playVoiceTopic(voiceQueue.shift())},750);return}if(tourIndex>=0){tourTimer=setTimeout(()=>{if(id===serial)nextTour()},1200)}}
function speak(key,id,options={}){$('agent-caption').textContent=voiceScripts[key];if(!voiceOn){state('Voice muted');if(tourIndex>=0)tourTimer=setTimeout(()=>finish(id),Math.max(3500,voiceScripts[key].split(' ').length*250));return}
 voiceLead=options.entrance&&!motion.matches?APPROACH_MS/1000:0;const audio=new Audio('./voice/'+(voiceLead?key+'-entry':key)+'.mp3');player=audio;state(voiceLead?'Coming forward…':'Preparing voice…');if(voiceLead)$('agent-caption').textContent='Irfan’s AI assistant is joining you…';const chunks=voiceScripts[key].match(/(?:\S+\s*){1,7}/g)||[voiceScripts[key]];
 const updateCaption=()=>{if(id===serial&&Number.isFinite(audio.duration)&&audio.duration>0){if(audio.currentTime<voiceLead)return;state('Speaking','speaking');const elapsed=Math.max(0,audio.currentTime-voiceLead),duration=Math.max(.1,audio.duration-voiceLead);const n=Math.min(chunks.length-1,Math.floor(elapsed/duration*chunks.length));$('agent-caption').textContent=chunks[n].trim();$('avatar-subtitle').textContent=chunks[n].trim()}};
 audio.onplaying=()=>{if(id===serial){if(!voiceLead)state('Speaking','speaking');updateCaption()}};audio.ontimeupdate=updateCaption;audio.onended=()=>{$('agent-caption').textContent=voiceScripts[key];finish(id)};audio.onerror=()=>{if(id===serial){state('Voice unavailable · tap mic to retry');if(tourIndex>=0)tourTimer=setTimeout(()=>finish(id),4500)}};audio.play().catch(()=>{if(id===serial){state('Tap unmute to hear reply');if(tourIndex>=0)tourTimer=setTimeout(()=>finish(id),4500)}});
}
function respond(key,options={}){halt();currentKey=key;const id=serial,topic=options.topic||topics[key];navigate(topic,options.detail);const text=options.text||voiceScripts[key];$('agent-caption').textContent=voiceScripts[key];appendMessage(text,'response',topic);speak(key,id)}
function nextTour(){if(tourIndex<0)return;tourIndex++;if(tourIndex>=tourOrder.length){endTour();state('Tour complete');return}$('agent-progress').textContent=(tourIndex+1)+' / '+tourOrder.length;respond(tourOrder[tourIndex])}
function startTour(){halt();tourIndex=-1;$('agent-tour').hidden=true;$('agent-next').hidden=false;$('agent-stop').hidden=false;tourIndex=0;$('agent-progress').textContent='1 / '+tourOrder.length;respond(tourOrder[0])}
$('agent-tour').onclick=startTour;$('agent-next').onclick=nextTour;$('agent-stop').onclick=()=>{halt();endTour();state('Tour stopped')};
$('agent-voice').onclick=()=>{voiceOn=!voiceOn;userMuted=!voiceOn;$('agent-voice').textContent=voiceOn?'Voice on':'Voice off';$('agent-voice').setAttribute('aria-pressed',String(voiceOn));$('agent-voice').title=voiceOn?'Mute voice':'Enable voice';halt();if(voiceOn)speak(currentKey,serial);else{state('Voice muted');if(tourIndex>=0)tourTimer=setTimeout(()=>finish(serial),4500)}};
function interpret(question){const q=question.toLowerCase().replace(/[^a-z0-9 .]/g,' ');
 if(/guided tour|start tour|walk me through|show me around|tour shuru/.test(q))return {tour:true};
 if(/next project|next case|agla project/.test(q))return {key:projectKeys[(selected+1)%projects.length]};
 if(/previous project|previous case|pichla project/.test(q))return {key:projectKeys[(selected+projects.length-1)%projects.length]};
 const patterns=[/data\s*insight|csv|salon|booking|pandas/,/ehr|demo agent|screen shar|meeting/,/llm support|support api|gemini|pydantic/,/enterprise mis|\bmis\b|payroll|attendance/,/\bemr\b|claim|hl7/,/max\s*chat|messaging|signalr/];
 let idx=patterns.findIndex(r=>r.test(q));
 if(idx<0&&lastProject!==null&&/\b(it|this|that|its|contribution|technolog|demo link|live demo|validation|business value|how does|how did|more detail)\b/.test(q))idx=lastProject;
 if(idx>=0){const p=projects[idx],detail=/detail|contribution|technical|technology|stack|validation|problem|solution|value|metric|\bhow\b|case study/.test(q);return {key:projectKeys[idx],detail,text:detail?voiceScripts[projectKeys[idx]]+' '+p.contribution+' Proposed validation: '+p.validation:undefined}}
 if(/fde|forward deploy|approach|discover|delivery|stakeholder|business first/.test(q))return {key:'approach'};
 if(/experience|maxremind|job|company|professional|years|role|career/.test(q))return {key:'experience'};
 if(/skill|stack|python|react|sql|backend|\.net|dotnet|expertise|rag/.test(q))return {key:'skills'};
 if(/contact|hire|email|linkedin|whatsapp|instagram|tiktok|reach|connect/.test(q))return {key:'contact'};
 if(/cgpa|gpa|education|degree|study|university/.test(q))return {key:'unknown',topic:{section:'about'},text:'Irfan has a BSCS CGPA of 3.96/4.0. Other educational details are not verified in this preview.'};
 if(/about|who is|introduce|yourself|irfan|hello|\bhi\b/.test(q))return {key:'welcome',topic:{section:'about'},text:'Irfan Asghar is a Full Stack AI Engineer with a foundation in enterprise .NET development, aspiring to Forward Deployed Engineering.'};
 if(/all project|projects|case studies|business problems|portfolio|work/.test(q))return {key:projectKeys[selected],text:'There are six case studies. '+projects.map(p=>p.name).join(' · ')+'. Here is the selected project: '+voiceScripts[projectKeys[selected]]};
 if(/roi|results|impact|saving|salary/.test(q))return {key:'unknown',text:'Verified ROI, time savings, salary, or performance measurements have not been published. I won’t invent them.'};
 return {key:'unknown'};
}
function ask(question){const q=question.trim();if(!q)return;halt();endTour();appendMessage(q,'user-message');const r=interpret(q);if(r.tour){startTour();return}respond(r.key,r)}
$('ask-form').onsubmit=e=>{e.preventDefault();ask(input.value);input.value=''};
$('prompts').onclick=e=>{if(e.target.tagName==='BUTTON')ask(e.target.textContent)};


// Voice-only Q&A: a single explicit microphone session, then local portfolio intent + prerecorded reply.
// No custom API, transcript logging, storage, or chat messages are used.
function setMicMode(mode){
 micMode=mode;const b=$('avatar-mic');b.setAttribute('aria-pressed',String(mode!=='idle'));
 b.setAttribute('aria-label',mode==='idle'?'Ask aloud':'Stop microphone');b.title=mode==='idle'?'Ask aloud':'Stop microphone';
}
function cancelListening(){
 recognitionEpoch++;clearTimeout(micTimeout);micTimeout=null;const r=recognition;recognition=null;
 if(r){r.onresult=r.onerror=r.onend=r.onstart=null;try{r.abort()}catch{}}
 setMicMode('idle');
}
function playVoiceTopic(key,opts={}){
 currentKey=key;navigate(opts.topic||topics[key]||{},opts.detail);speak(key,serial);
}
function answerVoice(question){
 if(!avatarExpanded)return;
 halt();endTour();const r=interpret(question);
 // The spoken answer is a verified bundled clip, not generated or invented text.
 if(r.tour){voiceQueue=tourOrder.slice(1);playVoiceTopic(tourOrder[0]);return}
 playVoiceTopic(r.key,r);
}
function voiceError(code){
 return ({'not-allowed':'Microphone permission needed','service-not-allowed':'Speech recognition blocked','audio-capture':'No microphone detected','network':'Recognition unavailable · retry','no-speech':'No speech heard · tap mic','language-not-supported':'English speech not supported','aborted':'Tap mic to ask'})[code]||'Could not hear you · try again';
}
async function listen(){
 if(micMode!=='idle'){cancelListening();state('Tap mic to ask');return}
 if(!avatarExpanded)return;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){state('Voice input unavailable in this browser');return}
 halt();endTour();if(playing)mute();const token=++recognitionEpoch;setMicMode('preparing');state('Preparing microphone…');
 let local=false;
 try{
  const probe=new SR();
  if('processLocally' in probe&&typeof SR.available==='function'){
   const status=await SR.available({langs:['en-US'],processLocally:true});
   if(token!==recognitionEpoch||!avatarExpanded)return;
   local=status==='available';
   if(status==='downloadable'&&typeof SR.install==='function'&&window.confirm('Download the browser’s English speech-recognition language pack for on-device voice input?')){
    state('Preparing on-device speech…');local=await SR.install({langs:['en-US'],processLocally:true});
   }
  }
 }catch{local=false}
 if(token!==recognitionEpoch||!avatarExpanded)return;
 if(!local&&!browserVoiceConsent){
  if(!window.confirm('On-device recognition is unavailable. Your browser may send microphone audio to its speech-recognition service. This portfolio does not store audio or transcripts. Continue with browser speech recognition?')){
   cancelListening();state('Microphone not enabled');return;
  }
  browserVoiceConsent=true;
 }
 if(token!==recognitionEpoch||!avatarExpanded)return;
 const r=new SR();recognition=r;r.lang='en-US';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;
 if(local&&'processLocally' in r)r.processLocally=true;
 let pending='',failure='';
 r.onstart=()=>{if(token===recognitionEpoch){setMicMode('listening');state('Listening…','listening');}};
 r.onresult=e=>{
  if(token!==recognitionEpoch)return;
  for(let i=e.resultIndex;i<e.results.length;i++){
   const result=e.results[i];if(!result.isFinal)continue;
   const candidates=Array.from(result,a=>a.transcript.trim()).filter(Boolean);
   pending=candidates.find(q=>{const m=interpret(q);return m.tour||m.key!=='unknown'})||candidates[0]||'';
   if(pending){state('Preparing reply…');try{r.stop()}catch{}break}
  }
 };
 r.onerror=e=>{if(token!==recognitionEpoch)return;failure=voiceError(e.error);state(failure)};
 r.onend=()=>{
  if(token!==recognitionEpoch)return;clearTimeout(micTimeout);micTimeout=null;recognition=null;setMicMode('idle');
  const question=pending;pending='';
  if(question){voiceOn=true;userMuted=false;updateAvatarVoice();answerVoice(question)}
  else state(failure||'No question heard · tap mic');
 };
 try{r.start();micTimeout=setTimeout(()=>{if(token===recognitionEpoch){try{r.stop()}catch{cancelListening();state('Tap mic to ask')}}},20000)}
 catch(e){cancelListening();state(voiceError(e.name==='NotAllowedError'?'not-allowed':'service-not-allowed'))}
}
$('avatar-mic').onclick=listen;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&micMode!=='idle'){cancelListening();state('Tap mic to ask')}});
window.addEventListener('pagehide',()=>{cancelListening();halt()});
