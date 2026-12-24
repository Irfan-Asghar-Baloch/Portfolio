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
  try{localStorage.setItem('portfolio-theme',theme)}catch{/* Theme still works without storage. */}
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
const assistant=$('assistant'),launch=$('ask-launch'),chat=$('chat');function openChat(open){assistant.hidden=!open;launch.setAttribute('aria-expanded',String(open));if(open)$('ask-input').focus();else launch.focus()}launch.onclick=()=>openChat(assistant.hidden);$('ask-close').onclick=()=>openChat(false);assistant.addEventListener('keydown',e=>{if(e.key==='Escape')openChat(false)});
function answer(q){
 const t=q.toLowerCase();
 const caseIndex=[/datainsight|csv|salon/,/ehr demo|demo agent|meeting/,/llm support|support api/,/enterprise mis|payroll|attendance/,/emr|claim|hl7/,/maxchat|messaging/].findIndex(pattern=>pattern.test(t));
 if(caseIndex>=0){const p=projects[caseIndex];return [p.name+': '+p.problem+' '+p.contribution+' '+p.value+' Proposed validation: '+p.validation,p.demo||'#work']}
 if(/fde|forward deploy|approach|discover|delivery|stakeholder/.test(t))return ['Irfan is a Full Stack AI Engineer aspiring to Forward Deployed Engineering. His intended approach: understand the users and workflow, design around business constraints, build a practical solution, then deploy, validate and iterate with feedback.','#approach'];
 if(/roi|metric|measur|impact|results/.test(t))return ['Case studies describe business value enabled and proposed success measures. Verified ROI, time savings or performance improvements have not been published; I will not invent them.','#work'];
 if(/project|business problem|case stud|agent/.test(t))return ['Selected challenges include salon data analysis (DataInsightLab), connected EHR demonstrations (in development), structured support requests, enterprise MIS operations, claims data validation and real-time communication.','#work'];
 if(/experience|maxremind|role/.test(t))return ['Irfan has 2+ years of professional .NET experience at MaxRemind, contributing to enterprise and healthcare workflows, and an additional AI engineering role. FDE is his career direction, not a current job title.','#experience'];
 if(/skill|stack|python|react|sql|backend/.test(t))return ['His toolkit connects enterprise integration, AI automation, user-facing delivery and reliable data workflows using ASP.NET Core, Python, FastAPI, React, SQL Server, LLMs and RAG.','#expertise'];
 if(/contact|hire|email|linkedin/.test(t))return ['Please contact Irfan directly to discuss a role, availability or a business workflow worth solving.','#contact'];
 return ['I don’t have verified information for that question. Ask about Irfan’s projects, delivery approach, capabilities or experience.','#about'];
}
function ask(q){if(!q.trim())return;chat.append(el('div','user-message',q.trim()));const [text,url]=answer(q),r=el('div','response',text);if(url.startsWith('#')){const a=el('a','text-link','Explore section ↗');a.href=url;a.onclick=()=>openChat(false);r.append(document.createElement('br'),a)}else r.append(document.createElement('br'),link('Open live demo ↗',url,'text-link'));chat.append(r);$('prompts').hidden=true;chat.scrollTop=chat.scrollHeight}
$('ask-form').onsubmit=e=>{e.preventDefault();ask($('ask-input').value);$('ask-input').value=''};$('prompts').addEventListener('click',e=>{if(e.target.tagName==='BUTTON')ask(e.target.textContent)});
