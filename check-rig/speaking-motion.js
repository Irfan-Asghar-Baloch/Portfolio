import {clamp,smooth} from './motion.js';
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,dt,tau=.14)=>mix(a,b,1-Math.exp(-Math.max(0,dt)/tau));
const env=(d,rise,hold,fall)=>d<0?smooth((d+rise)/rise):d<hold?1:1-smooth((d-hold)/fall);
export function mouthPose(timing,voice,prior={},dt=.016){
 const names=timing?.names||[],frames=timing?.clips?.[voice.key],on=voice.playing&&!voice.buffering&&!!frames?.length;
 const pos=on?clamp((voice.time+.034)*timing.fps,0,frames.length-1):0;
 const i=Math.floor(pos),j=Math.min(i+1,(frames?.length||1)-1),f=pos-i;
 const val=k=>on?mix(frames[i][k]||0,frames[j][k]||0,f):0;
 const out={};let sum=0;
 const closure=clamp(val(names.length+1)*1.52),amp=val(names.length+2);
 const pp=names.indexOf('PP'),lipSeal=Math.max(closure,pp>=0?clamp(val(pp)*1.4):0);
 for(let k=0;k<names.length;k++){
  const name=names[k],v=val(k),old=prior[name]||0;
  // Lip consonants win over open vowels. Smoothing is faster for closure than release.
  const target=name==='PP'?Math.min(.48,v*.98):v*.94*(1-lipSeal*.985);
  out[name]=ease(old,target,dt,name==='PP'?.012:target>old?.025:.047);sum+=out[name];
 }
 const scale=Math.min(1,.87/Math.max(.001,sum));
 for(const name of names)out[name]*=scale;
 // Let the existing facial blendshapes supply most articulation. Avoid stacking
 // jaw rotation on a wide vowel or showing a permanent open mouth.
 const vowel=(out.aa||0)+(out.oh||0)+(out.E||0)+(out.ih||0);
 const open=val(names.length)*(.42-.16*clamp(vowel))*(1-lipSeal*.995);
 out.jawOpen=ease(prior.jawOpen||0,open,dt,lipSeal>.4?.018:.039);
 out.mouthClose=ease(prior.mouthClose||0,Math.min(.14,lipSeal*.14),dt,.029);
 out.mouthPressLeft=out.mouthPressRight=ease(prior.mouthPressLeft||0,lipSeal*.072,dt,.035);
 const rounded=(out.oh||0)+(out.ou||0);
 out.mouthPucker=ease(prior.mouthPucker||0,rounded*.055,dt,.032);out.mouthFunnel=ease(prior.mouthFunnel||0,rounded*.045,dt,.035);
 const spread=(out.E||0)+(out.ih||0);
 out.mouthStretchLeft=ease(prior.mouthStretchLeft||0,spread*.065*(1-lipSeal),dt,.038);
 out.mouthStretchRight=ease(prior.mouthStretchRight||0,spread*.058*(1-lipSeal),dt,.038);
 out.energy=ease(prior.energy||0,amp,dt,.095);
 return out;
}
// Open-palm presenting motions, staggered across sides and held briefly at
// meaningful phrase boundaries. Positions come from the media timeline.
// Phrase-specific gestures with different wrist paths, not a repeated wave.
// Semantic beats aligned to each known recording's caption intervals.
const plans={
 greeting:[[.95,.65,1,.045,'welcome'],[2.9,.31,1,.025,'conclude']],
 welcome:[[1.0,.65,1,.04,'welcome'],[4.75,.46,-1,.045,'offer'],[7.35,.39,-1,.06,'explain'],[9.75,.55,1,.09,'guide']],
 data:[[1.15,.43,-1,.025,'explain'],[3.0,.49,1,.035,'offer'],[5.45,.45,1,.09,'together'],[8.02,.47,-1,.035,'count'],[10.05,.29,-1,.025,'conclude']],
 approach:[[1.3,.43,1,.035,'explain'],[3.9,.53,-1,.05,'offer'],[6.25,.55,1,.035,'count'],[7.7,.28,1,.04,'count'],[9.65,.39,-1,.05,'conclude']]
};
const styles={
 welcome:{up:.75,reach:.75,wide:.37,palm:.62,open:.63,precision:.05},
 offer:{up:.48,reach:.85,wide:.29,palm:.89,open:.65,precision:.06},
 explain:{up:.73,reach:.68,wide:.21,palm:.40,open:.42,precision:.24},
 guide:{up:.61,reach:.65,wide:.89,palm:.60,open:.61,precision:.13},
 together:{up:.58,reach:.69,wide:-.25,palm:.51,open:.41,precision:.12},
 count:{up:.78,reach:.58,wide:.09,palm:.20,open:.26,precision:.69},
 conclude:{up:.29,reach:.37,wide:.09,palm:.39,open:.37,precision:.05}
};
const pose0=()=>({up:0,reach:0,wide:0,palm:0,open:0,precision:0});
export function gesturePose(timing,voice,prior={},dt=.016){
 const raw={left:0,right:0,nod:0,turn:0,emphasis:0,engaged:0,lean:0,tilt:0,warmth:0,attention:0,focus:0,poseL:pose0(),poseR:pose0()};
 const demo=voice.expression==='gesture',speaking=voice.playing&&!voice.buffering;
 if(speaking||demo){
  const t=demo?(voice.expressionTime||0)%7:voice.time;
  const duration=demo?7:(timing?.clips?.[voice.key]?.length||720)/(timing?.fps||60);
  const phrases=demo?[]:timing?.captions?.[voice.key]||[];
  const last=phrases.at(-1)?.end||duration-.3;
  const ready=smooth(t/.6)*smooth((Math.min(duration,last+.35)-t)/.65);
  // During a speaking turn, keep one hand gently poised between phrase beats.
  // Both wrists only fall to idle when the turn actually ends.
  // One leading hand stays loosely poised across a phrase. Avoid mirrored waves.
  const fallback=(timing?.gestures?.[voice.key]||[]).map(([peak,power,side,support],i)=>[peak,power*.85,i%2===0?1:-1,support*.4,['explain','offer','count','conclude'][i%4]]);
  const events=demo?[[.9,.62,1,.06,'welcome'],[3.0,.49,-1,.055,'offer'],[5.2,.50,-1,.04,'count']]:(plans[voice.key]||fallback);
  const leadMix=events.reduce((v,[peak,power,side])=>v+side*power*env(t-peak,1.2,.42,1.35),0);
  const lead=clamp(.5+leadMix*.65);
  for(const [side,a] of [[1,raw.poseL],[-1,raw.poseR]]){
   const bias=side===1?lead:1-lead;
   a.up=ready*(.10+.18*bias);a.reach=ready*(.10+.16*bias);
   a.wide=ready*.025;a.palm=ready*(.075+.12*bias);a.open=ready*(.06+.08*bias);
  }
  for(const [i,[peak,power,side,support,style]] of events.entries()){
   const d=t-peak, e=env(d,.90+i%2*.12,.24+i%3*.12,1.15),v=power*e;
   const secondary=support*env(d-.22,.62,.30,1.02);
   const lead=side===1?'left':'right',other=side===1?'right':'left';
   const a=side===1?raw.poseL:raw.poseR,b=side===1?raw.poseR:raw.poseL;
   raw[lead]+=v;raw[other]+=secondary;
   for(const k of Object.keys(a)){a[k]+=v*styles[style][k];b[k]+=secondary*styles[style][k]*.63}
   const prep=power*env(d+.18,1.03,.28,1.18);
   raw.nod+=power*env(d-.08,.31,.10,.52)*.65;
   raw.turn+=side*prep;raw.lean+=prep*.57;raw.tilt+=side*prep*.48;
   raw.warmth+=v*(style==='welcome'?1:style==='offer'?.65:.28);
   raw.focus+=v*(style==='count'||style==='explain'?1:.2);
   raw.emphasis+=v;
  }
  // Sustained warmth on greetings; more focused expression when explaining details.
  raw.warmth+=ready*(voice.key==='greeting'||voice.key==='welcome'?.30:.04);
  raw.focus+=ready*(voice.key==='data'||voice.key==='approach'?.16:0);
  raw.engaged=ready;
 }else if(voice.listening){
  raw.attention=1;raw.warmth=.27;
  // Listening: one brief, restrained acknowledgement, then settle.
  const elapsed=voice.expressionTime||0;
  raw.nod=.40*env(elapsed-1.1,.35,.12,.60)+.12*env(elapsed-4.7,.32,.10,.64);raw.lean=.19;raw.tilt=.12;
 }else if(voice.expression==='thinking'){raw.attention=.45;raw.tilt=.23;}
 for(const k of ['left','right','emphasis','nod','engaged','warmth','attention','lean','focus'])raw[k]=clamp(raw[k]);
 raw.turn=clamp(raw.turn,-.8,.8);raw.tilt=clamp(raw.tilt,-.6,.6);
 for(const p of [raw.poseL,raw.poseR])for(const k of Object.keys(p))p[k]=clamp(p[k],k==='wide'?-.35:0,1);
 const out={};
 for(const [k,v] of Object.entries(raw)){
  if(typeof v==='object'){out[k]={};for(const [j,f] of Object.entries(v))out[k][j]=ease(prior[k]?.[j]||0,f,dt,.19)}
  else out[k]=ease(prior[k]||0,v,dt,k==='engaged'?.32:k==='nod'?.12:.17);
 }
 return out;
}
export function fingerPose(side,rank,j,pose={},listening=0,time=0){
 const opening=clamp(pose.open||0),precision=clamp(pose.precision||0);
 // Keep pinky/ring softly flexed even when the index leads an emphasis.
 const cascade=[.20,.27,.34,.41][rank],joint=[0,.64,1,.61][j];
 const curl=(cascade*(1-.40*opening)+precision*[-.07,.05,.11,.16][rank]+.025*listening)*joint;
 const flex=.024*Math.sin(time*1.9+rank*.94+side*.8)*(.35+.65*opening);
 return {curl:Math.max(0,curl+flex),splay:j===1?-side*(rank-1.5)*(.008+.017*opening):0};
}
export function expressionPose(voice,gesture,mouth,prior={},dt=.016){
 const active=voice.playing&&!voice.buffering,thinking=voice.expression==='thinking';
 const warm=gesture.warmth||0,emphasis=gesture.emphasis||0,attention=gesture.attention||0;
 const energy=mouth.energy||0;
 const focus=gesture.focus||0,seal=mouth.PP||0;
 const target={smile:voice.expression==='smile'?.43:active?.065+.22*warm:voice.listening?.065:.038,
 brow:active?.05+.36*emphasis+.055*energy:thinking?.16:.035*attention,
 focus:active?.11*focus:thinking?.065:0,
 squint:active?.025+.09*warm:.012,tilt:thinking?.045:0,
 cheek:active?.025+.15*warm*(1-seal)+.036*energy:voice.listening?.025:0,
 wide:active?.055*emphasis+.025*energy:voice.listening?.018:0};
 const out={};for(const [k,v] of Object.entries(target))out[k]=ease(prior[k]||0,v,dt,.18);
 return out;
}
export function naturalBlink(t,voice){
 const sequence=[2.6,4.3,3.8,.43,5.2,3.1,5.6],cycle=sequence.reduce((a,b)=>a+b,0);
 let phase=((t%cycle)+cycle)%cycle;
 for(const interval of sequence){if(phase<interval){const d=phase-(interval-.24);return d<0?0:d<.072?smooth(d/.072):d<.205?1-smooth((d-.072)/.133):0}phase-=interval}
 return 0;
}
export function eyeFocus(t,voice,gesture={}){
 const pattern=[[0,0],[-.045,.012],[0,0],[.013,-.006],[0,0],[.052,.010],[0,0],[-.029,-.012]];
 const interval=voice.listening?3.9:2.6,step=Math.floor(t/interval),f=smooth((t%interval)/.22);
 const a=pattern[((step-1)%pattern.length+pattern.length)%pattern.length],b=pattern[step%pattern.length];
 return {x:mix(a[0],b[0],f)*1.25+(gesture.turn||0)*.025,y:mix(a[1],b[1],f)*1.15+(voice.listening?.009:voice.expression==='thinking'?.035:0)};
}
