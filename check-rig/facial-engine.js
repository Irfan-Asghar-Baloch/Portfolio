// Stage 2 facial controller. Audio clock drives phoneme coarticulation.
// Eye engagement and upper-face acting run separately from articulation.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:0));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,k)=>a+(b-a)*k;
const ease=(a,b,dt,tau)=>mix(a,b,1-Math.exp(-Math.max(0,dt)/tau));
const silence=/^(SIL|SPN|NOISE|\[.*\]|<.*>)$/i;
const names=['aa','E','ih','oh','ou','PP','FF','SS','CH','TH','DD','kk','nn','RR'];
const phonemeShape={
 AA:['aa',.66,.085],AE:['aa',.60,.075],AH:['aa',.40,.052],AO:['oh',.59,.068],
 AW:['aa',.52,.064,'ou',.28],AY:['aa',.52,.064,'ih',.23],EH:['E',.52,.052],
 ER:['RR',.46,.038],EY:['E',.51,.049,'ih',.17],IH:['ih',.45,.033],IY:['E',.49,.032],
 OW:['oh',.58,.05,'ou',.18],OY:['oh',.51,.055,'ih',.22],UH:['ou',.45,.033],UW:['ou',.56,.039],
 P:['PP',.50,0],B:['PP',.50,0],M:['PP',.46,0],F:['FF',.52,.016],V:['FF',.48,.015],
 S:['SS',.45,.025],Z:['SS',.43,.025],SH:['CH',.49,.030],CH:['CH',.52,.034],JH:['CH',.49,.033],ZH:['CH',.44,.03],
 TH:['TH',.46,.025],DH:['TH',.43,.025],T:['DD',.40,.024],D:['DD',.40,.024],
 K:['kk',.40,.035],G:['kk',.40,.033],N:['nn',.37,.022],NG:['nn',.32,.028],L:['nn',.44,.026],
 R:['RR',.48,.034],W:['ou',.51,.021],Y:['ih',.42,.025],HH:['aa',.22,.02]
};
const clean=p=>String(p||'SIL').toUpperCase().replace(/[0-9]$/,'');
const shape=p=>phonemeShape[clean(p)]||null;
const close=p=>/^(P|B|M)$/.test(clean(p));
export function samplePhoneme(clip,time){
 const list=clip?.phones||[];if(!list.length||time<0||time>=clip.duration)return {phone:'SIL',energy:0,closure:0,weights:{},jaw:0};
 let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m][2]<=time)lo=m+1;else hi=m}
 const current=list[lo],previous=list[lo-1],next=list[lo+1];
 if(!current||time<current[1]-.02)return {phone:'SIL',energy:0,closure:0,weights:{},jaw:0};
 const ph=clean(current[0]);const pos=clamp(time-current[1],0,Math.max(0,current[2]-current[1]));
 const len=Math.max(.01,current[2]-current[1]);
 // Smooth shared consonant/vowel boundaries, without overlapping open vowels into a lip seal.
 const bw=Math.min(.042,len*.33);
 const before=previous&&Math.abs(previous[2]-current[1])<.025?.5*(1-smooth(pos/bw)):0;
 const after=next&&Math.abs(next[1]-current[2])<.025?.5*(1-smooth((len-pos)/bw)):0;
 const mixlist=[[current,1-before-after],[previous,before],[next,after]];
 const weights={};let jaw=0,closure=0;
 for(const [item,w] of mixlist){
  if(!item||w<=0)continue;const s=shape(item[0]);if(!s)continue;
  weights[s[0]]=(weights[s[0]]||0)+s[1]*w;
  jaw+=s[2]*w;
  if(s[3]){const frac=smooth(pos/len)*.55;weights[s[0]]-=s[1]*w*frac;weights[s[3]]=(weights[s[3]]||0)+s[4]*w*frac}
  if(close(item[0]))closure+=w;
 }
 // Lip anticipation for P/B/M starts before the sound; the closure wins over open shapes.
 if(close(ph))closure=Math.max(closure,.94);
 if(next&&close(next[0])&&next[1]-time<.065)closure=Math.max(closure,.85*smooth((.065-(next[1]-time))/.065));
 const f=time*100,i=Math.floor(f),e=clip.energy||[],energy=mix(e[i]||0,e[i+1]||0,f-i);
 if(silence.test(ph)&&!close(ph)&&closure<.1){for(const k of Object.keys(weights))weights[k]*=energy*.2;jaw*=energy*.2}
 return {phone:ph,energy:clamp(energy),closure:clamp(closure),weights,jaw};
}
export class FacialAnimator {
 constructor(alignment,seed=561903){this.alignment=alignment;this.seed=seed>>>0;this.mouth={};this.upper={};this.clock=0;this.nextBlink=1.8;this.blinkAt=-1;this.blinkDuration=.2;this.gazeAt=.9;this.gazeStart=[0,0];this.gazeTarget=[0,0];this.gazeFrom=0;this.gaze=[0,0];this.lastKey='';this.lastTime=-1;this.mode='idle';this.modeTime=0;this.diag={};this.head=[0,0,0];this.lastPhone='SIL';this.pauseSince=0;}
 rand(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
 frame(voice,gesture,dt,{reduced=false,legacyMouth={}}={}){
  dt=clamp(dt,0,.15);this.clock+=dt;const t=this.clock;
  const active=!!voice.playing&&!voice.buffering&&!voice.listening;
  const mode=voice.listening?'listening':voice.expression==='thinking'?'thinking':active?'speaking':'idle';
  if(mode!==this.mode){this.mode=mode;this.modeTime=t;if(mode==='listening'){this.gazeAt=t+.15;this.nextBlink=Math.min(this.nextBlink,t+.65)}}
  const clip=voice.dynamicClip||this.alignment?.clips?.[voice.key],time=Number(voice.time)||0;
  const seeking=active&&(this.lastKey!==voice.key||Math.abs(time-this.lastTime)>.40);
  if(seeking)this.mouth={};
  this.lastKey=voice.key||'';this.lastTime=time;
  const speech=active&&clip?samplePhoneme(clip,time+.018):{phone:'SIL',energy:0,closure:0,weights:{},jaw:0};
  let raw={};const seal=active? speech.closure:0,energy=active?speech.energy:0;
  if(active&&clip){
   for(const k of names){const v=speech.weights[k]||0;raw[k]=k==='PP'?Math.max(v,seal*.44):v*(1-.985*seal)*(.33+.67*energy)}
   const sum=names.reduce((v,k)=>v+raw[k],0),norm=Math.min(1,.79/Math.max(.001,sum));for(const k of names)raw[k]*=norm;
   raw.jawOpen=speech.jaw*(.22+.78*energy)*(1-seal*.997);
   raw.mouthClose=.11*seal;
   raw.mouthPressLeft=.048*seal;raw.mouthPressRight=.044*seal;
   raw.mouthPucker=(raw.ou+raw.oh)*.075;raw.mouthFunnel=(raw.ou+raw.oh)*.047;
   raw.mouthStretchLeft=(raw.E+raw.ih)*.044;raw.mouthStretchRight=(raw.E+raw.ih)*.041;
  }else if(active&&!clip){raw={...legacyMouth}}
  // Close quickly during pauses; interpolate attack/release instead of frame-locked jumps.
  if(active&&speech.phone==='SIL'&&this.lastPhone!=='SIL')this.pauseSince=t;
  if(active&&speech.phone==='SIL'&&t-this.pauseSince>.18&&t-this.pauseSince<.30&&this.nextBlink-t<1.0&&t-this.blinkAt>2.0)this.nextBlink=Math.min(this.nextBlink,t+.04);
  this.lastPhone=speech.phone;
  const keys=[...names,'jawOpen','mouthClose','mouthPressLeft','mouthPressRight','mouthPucker','mouthFunnel','mouthStretchLeft','mouthStretchRight'];
  for(const k of keys){
   const target=raw[k]||0,prev=this.mouth[k]||0,closed=k==='PP'||k==='mouthClose'||k.startsWith('mouthPress');
   const tau=seal>.55?(closed?.011:.014):target>prev?.024:.049;
   this.mouth[k]=ease(prev,target,dt,tau);
   if(seal>.8&&!closed)this.mouth[k]*=1-.72*seal;
  }
  if(!active&&voice.expression==='open'){this.mouth.aa=.50;this.mouth.jawOpen=.072}
  if(!active&&voice.expression==='closed'){this.mouth.PP=.44;this.mouth.jawOpen=0;this.mouth.mouthClose=.12}
  // Eyelids: individual closing/reopening speeds, variable intervals, phrase-end blinks.
  if(t>=this.nextBlink){this.blinkAt=t;this.blinkDuration=.165+this.rand()*.075;this.nextBlink=t+2.5+this.rand()*3.1;if(mode==='listening')this.nextBlink+=.3}
  const b=t-this.blinkAt,d=this.blinkDuration;
  const blinkAt=(v)=>v<0||v>d?0:v<d*.39?smooth(v/(d*.39)):1-smooth((v-d*.39)/(d*.61));
  let blinkL=blinkAt(b),blinkR=blinkAt(b-.009);
  if(voice.expression==='blink'){const e=voice.expressionTime||0;blinkL=Math.max(blinkL,blinkAt(e));blinkR=Math.max(blinkR,blinkAt(e-.008))}
  if(reduced&&voice.expression!=='blink')blinkL=blinkR=0;
  // Gaze stays near the camera. Thoughtful side glances and micro-saccades have bounded angles.
  if(t>=this.gazeAt){
   this.gazeStart=[...this.gaze];this.gazeFrom=t;
   const direct=mode==='listening'||this.rand()<.71;
   this.gazeTarget=direct?[(this.rand()-.5)*.016,(this.rand()-.5)*.012]:[(this.rand()<.5?-1:1)*(.035+this.rand()*.042),mode==='thinking'?.043:(this.rand()-.5)*.025];
   this.gazeAt=t+(mode==='listening'?1.9:1.2)+this.rand()*1.9;
  }
  const s=smooth((t-this.gazeFrom)/.10);this.gaze=this.gazeStart.map((v,i)=>mix(v,this.gazeTarget[i],s));
  const lookX=reduced?0:this.gaze[0],lookY=reduced?0:this.gaze[1];
  const warm=gesture.warmth||0,emphasis=gesture.emphasis||0,focus=gesture.focus||0;
  const greeting=voice.key==='greeting'||voice.key==='welcome';
  const elapsed=t-this.modeTime;
  const smileTarget=voice.expression==='smile'?.44:active?(greeting?.17:.065)+.16*warm:mode==='listening'?.084:.035;
  const smile=smileTarget*(1-.68*seal)*(1-.35*clamp(this.mouth.jawOpen*10));
  const brow=active?.035+.27*emphasis+.035*energy:mode==='thinking'?.17:mode==='listening'?.065:.015;
  const upper={mouthSmileLeft:smile,mouthSmileRight:smile*.88,cheekSquintLeft:smile*.34,cheekSquintRight:smile*.29,
   browInnerUp:brow*.78,browOuterUpLeft:brow*.58+(gesture.left||0)*.04,browOuterUpRight:brow*.49+(gesture.right||0)*.04,
   browDownLeft:active?.06*focus:0,browDownRight:active?.045*focus:0,
   eyeSquintLeft:smile*.08,eyeSquintRight:smile*.067,eyeWideLeft:mode==='listening'?.060:active?.04+.045*emphasis:.045,
   eyeWideRight:mode==='listening'?.055:active?.036+.04*emphasis:.041};
  for(const [k,v] of Object.entries(upper))this.upper[k]=ease(this.upper[k]||0,v,dt,.17);
  const morphs={...this.mouth,...this.upper,eyeBlinkLeft:blinkL,eyeBlinkRight:blinkR};
  for(const [side,bv] of [['Left',blinkL],['Right',blinkR]]){morphs['eyeWide'+side]*=1-bv;morphs['eyeSquint'+side]*=1-bv}
  // Eyeball bones do primary gaze. Small lid follow avoids driving the eye twice.
  Object.assign(morphs,{eyeLookInLeft:Math.max(0,-lookX)*.15,eyeLookOutLeft:Math.max(0,lookX)*.15,eyeLookOutRight:Math.max(0,-lookX)*.15,eyeLookInRight:Math.max(0,lookX)*.15,eyeLookUpLeft:Math.max(0,lookY)*.16,eyeLookUpRight:Math.max(0,lookY)*.16,eyeLookDownLeft:Math.max(0,-lookY)*.16,eyeLookDownRight:Math.max(0,-lookY)*.16});
  for(const k of Object.keys(morphs))morphs[k]=clamp(morphs[k]);
  const nod=mode==='listening'?.032*Math.exp(-Math.pow((elapsed-1.1)/.30,2)):0;
  const h=[reduced?0:nod+(active?.022*(gesture.nod||0):0),reduced?0:lookX*.25,reduced?0:mode==='thinking'?.027:mode==='listening'?.012:0];
  this.head=this.head.map((v,i)=>ease(v,h[i],dt,.18));
  this.diag={mode,phone:active?(clip?speech.phone:'Estimated'):'SIL',closure:seal,energy,blink:Math.max(blinkL,blinkR),aligned:!!clip&&!clip.estimated,lookX,lookY};
  return {morphs,lookX,lookY,head:this.head,diag:this.diag};
 }
}
