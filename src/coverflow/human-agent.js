import {navigatePortfolio,getSelectedProject,stopIntro} from './app.js';
import {IrfanRig} from '../../check-rig/three-presenter.js';
import {topics,tour} from './intent.js';
import {PortfolioGuide} from './guide-engine.js';
import {estimateClip,fitClipToAudio} from './local-speech.js';
import {voiceSession} from './voice-session.js';
import {voiceScripts} from './topics.js';
const $=id=>document.getElementById(id),panel=$('human-agent'),scene=$('agent-scene'),controls=$('human-controls'),launch=$('ask-launch'),mic=$('human-mic'),caption=$('human-caption');
const transitionMs=1100;
const guide=new PortfolioGuide();let liveSpeech=null,pronunciation={},speechTimer=0,answerLink=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let opened=false,moving=false,muted=false,phase='idle',phaseTime=performance.now(),key='greeting',ticket=0,queue=[],recognition=null,micTimer=0,consented=false,buffering=false;
const rig=new IrfanRig($('rig-canvas'),scene,()=>({playing:!!liveSpeech?.started,key,time:liveSpeech?.clock?.time(performance.now())??0,dynamicClip:liveSpeech?.clip,buffering,listening:phase==='listening',expression:phase==='thinking'?'thinking':'neutral',expressionTime:(performance.now()-phaseTime)/1000}));
rig.view('dock');rig.show();
const messages={idle:'Ready',speaking:'Speaking',listening:'Listening…',thinking:'Processing…',entering:'Joining you…',leaving:'Returning…',loading:'Preparing voice…',error:'Voice unavailable'};
function setPhase(p,txt){phase=p;phaseTime=performance.now();$('human-state').textContent=messages[p]||p;if(txt)caption.textContent=txt;mic.textContent=p==='listening'?'■ Stop listening':'🎙 Ask a question';mic.disabled=moving}
function cancelMic(){clearTimeout(micTimer);if(recognition){const r=recognition;recognition=null;r.onend=r.onresult=r.onerror=null;try{r.abort()}catch{}}}
function cancel(){ticket++;queue=[];cancelMic();clearTimeout(speechTimer);voiceSession.cancel('agent');liveSpeech=null;clearLink();buffering=false;$('human-consent').hidden=true}
function clearLink(){const link=$('human-answer-link');link.hidden=true;link.removeAttribute?.('href');answerLink=null}
function showLink(url){if(!url)return;const link=$('human-answer-link');link.href=url;link.hidden=false;answerLink=url}
function stop(){cancel();setPhase('idle','Ready for your next question.')}
function closeAgent(){if(!opened||moving)return;cancel();guide.reset();consented=false;moving=true;panel.classList.add('leaving');setPhase('leaving','');rig.retreat();setTimeout(()=>{opened=false;moving=false;panel.classList.remove('open');panel.classList.remove('leaving');document.body?.classList.remove('guide-active');controls.hidden=true;$('human-more').open=false;launch.setAttribute('aria-expanded','false');rig.view('dock');setPhase('idle');launch.focus({preventScroll:true})},reduced.matches?0:transitionMs)}
function openAgent(){if(opened||moving)return;voiceSession.unlock();stopIntro();guide.reset();opened=true;moving=true;panel.classList.remove('leaving');panel.classList.add('open');document.body?.classList.add('guide-active');controls.hidden=false;launch.setAttribute('aria-expanded','true');rig.walk();setPhase('entering',"I’m Irfan’s digital portfolio guide.");const start=ticket;setTimeout(()=>{moving=false;mic.disabled=false;if(opened&&start===ticket)speak('greeting',{navigate:false});else if(opened)setPhase('idle','Ready for your next question.')},reduced.matches?0:transitionMs)}
function speak(k,options={}){
 if(!opened||!topics[k])return;
 const t=topics[k];guide.select(k);
 beginSpeech(voiceScripts[k],{key:k,sequence:options.sequence||[],section:options.navigate===false?null:options.section||t.section,project:options.project??t.project,detail:options.detail});
}
function setMuted(value){muted=value;if(muted&&liveSpeech){const text=liveSpeech.text,url=answerLink;cancel();showLink(url);setPhase('idle',text)}$('human-mute').textContent=muted?'Voice muted':'Voice on';$('human-mute').setAttribute('aria-pressed',String(muted))}
function finishLive(run,text,error=false){
 if(ticket!==run)return;clearTimeout(speechTimer);const old=liveSpeech;liveSpeech=null;
 if(old){if(error)voiceSession.cancel('agent');else voiceSession.release('agent',old.utterance);old.utterance.onstart=old.utterance.onend=old.utterance.onerror=old.utterance.onboundary=null}
 buffering=false;
 const rest=queue.slice();queue=[];
 if(!error&&rest.length){const next=rest.shift();speak(next,{sequence:rest});return}
 setPhase(error?'error':'idle',text+(error?' (Lewis voice unavailable.)':''));
}
function beginSpeech(text,options={}){
 if(!opened)return;
 cancel();stopIntro();const run=ticket;queue=options.sequence||[];key=options.key||'dynamic';
 if(options.section)navigatePortfolio(options.section,options.project,!!options.detail);
 showLink(options.link);
 if(muted){queue=[];setPhase('idle',text);return}
 const clip=estimateClip(text,pronunciation),utterance=voiceSession.create(clip.spoken);
 if(!utterance){queue=[];setPhase('error',text+' (Lewis voice unavailable. Captions only.)');return}
 buffering=true;liveSpeech={text,clip,utterance,started:false,clock:null};
 setPhase('loading',text);
 utterance.onprogress=p=>{if(ticket===run&&liveSpeech&&!liveSpeech.started)$('human-state').textContent=p.status==='generating'?'Generating Lewis voice…':(p.file?.endsWith('.onnx')&&Number.isFinite(p.progress)?'Loading Lewis model '+Math.round(p.progress)+'%…':'Loading Lewis voice model…')};
 utterance.onstart=e=>{if(ticket!==run||!liveSpeech)return;clearTimeout(speechTimer);liveSpeech.started=true;liveSpeech.clip=fitClipToAudio(clip,e.audio,e.duration,e.sampleRate);liveSpeech.clock={time:e.time};buffering=false;setPhase('speaking');speechTimer=setTimeout(()=>finishLive(run,text,true),Math.max(18000,e.duration*2000+10000))};
 
 utterance.onend=()=>finishLive(run,text);utterance.onerror=()=>finishLive(run,text,true);
 speechTimer=setTimeout(()=>finishLive(run,text,true),180000);
 try{voiceSession.start('agent',utterance,()=>{if(ticket===run){cancel();setPhase('idle',text)}})}catch{finishLive(run,text,true)}
}
function speakAnswer(result){beginSpeech(result.text,{...result,key:'dynamic'})}
function handleQuestion(q){const result=guide.respond(q,getSelectedProject());
 if(result.type==='action'){if(result.action==='stop')return stop();if(result.action==='close')return closeAgent();if(result.action==='tour')return startTour();if(result.action==='mute'||result.action==='unmute'){setMuted(result.action==='mute');return setPhase('idle',muted?'Voice muted.':'Voice enabled.')}}
 if(result.type==='answer')return speakAnswer(result);
 speak(result.key,{detail:result.detail,section:result.section,project:result.project})}

function startTour(){if(opened&&!moving)speak(tour[0],{sequence:tour.slice(1)})}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
async function listen(forceBrowser=false){
 if(!opened||moving)return;if(phase==='listening'){stop();return}cancel();stopIntro();const run=ticket;
 if(!Recognition){setPhase('error','Speech recognition is unavailable in this browser. Choose a topic below.');return}
 setPhase('thinking','Checking microphone availability…');let local=false;
 if(!forceBrowser&&typeof Recognition.available==='function'){
  try{const status=await Recognition.available({langs:['en-US'],processLocally:true});if(ticket!==run)return;local=status==='available';
   if(!local&&status==='downloadable'){setPhase('idle','On-device language pack is not installed. Browser recognition requires your consent.');}
  }catch{}
 }
 if(ticket!==run)return;
 if(!local&&!forceBrowser&&!consented){$('human-consent').hidden=false;setPhase('idle','For voice questions, choose whether to allow browser speech recognition.');return}
 try{
  const r=new Recognition();recognition=r;r.lang='en-US';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;if('processLocally' in r)r.processLocally=local;
  setPhase('listening',local?'Listening on this device…':'Listening through browser speech recognition…');
  r.onresult=e=>{if(recognition!==r||ticket!==run)return;const question=e.results[e.resultIndex][0].transcript;cancelMic();setPhase('thinking');handleQuestion(question)};
  r.onerror=e=>{if(recognition!==r||ticket!==run)return;cancelMic();setPhase('error',e.error==='not-allowed'?'Microphone permission was denied. Choose a topic or allow microphone access in Chrome.':'Could not recognize speech. Try again or choose a topic.')};
  r.onend=()=>{if(recognition===r&&ticket===run){cancelMic();setPhase('idle','No question detected. Try again.')}};
  r.start();micTimer=setTimeout(()=>{if(recognition===r){cancelMic();setPhase('idle','Listening timed out. Try again.')}},12000);
 }catch{cancelMic();setPhase('error','Microphone could not start. Choose a topic or try again.')}
}
launch.onclick=openAgent;$('human-close').onclick=closeAgent;$('human-stop').onclick=stop;mic.onclick=()=>listen();
$('human-allow').onclick=()=>{consented=true;$('human-consent').hidden=true;listen(true)};
$('human-no').onclick=()=>{$('human-consent').hidden=true;setPhase('idle','Choose a topic below to hear the answer without using a microphone.')};
$('human-mute').onclick=()=>setMuted(!muted);
$('human-tour').onclick=startTour;const picker=$('human-topic');for(const [k,t] of Object.entries(topics)){if(k==='unknown'||k==='greeting')continue;const opt=document.createElement('option');opt.value=k;opt.textContent=t.label;picker.append(opt)}
picker.onchange=()=>{if(picker.value&&!moving)speak(picker.value);picker.value=''};
$('human-example').onchange=()=>{const q=$('human-example').value;if(q&&!moving)handleQuestion(q);$('human-example').value=''};

fetch('./rig/guide-pronunciation.json').then(r=>r.json()).then(x=>pronunciation=x).catch(()=>{});
document.addEventListener('keydown',e=>{if(opened&&e.key==='Escape')closeAgent()});window.addEventListener('pagehide',cancel);
const hero=document.querySelector('#home .hero-content');if(hero){const b=document.createElement('button');b.className='btn secondary';b.type='button';b.textContent='Talk to my AI assistant';b.onclick=openAgent;const row=hero.querySelector('.hero-actions')||hero.querySelector('.actions');if(row)row.append(b)}
function update(){
 if(phase==='speaking'&&liveSpeech?.started){const t=liveSpeech.clock.time(performance.now()),line=liveSpeech.clip.captions.find(x=>t>=x.start&&t<x.end)?.text||liveSpeech.text;if(caption.textContent!==line)caption.textContent=line}
 requestAnimationFrame(update)
}requestAnimationFrame(update);
