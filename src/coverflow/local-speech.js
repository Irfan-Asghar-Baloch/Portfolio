// Estimated phoneme schedule for new device-generated speech. Browser word
// boundary events correct the clock where available. This is not acoustic alignment.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const letters={a:'AE',b:'B',c:'K',d:'D',e:'EH',f:'F',g:'G',h:'HH',i:'IH',j:'JH',k:'K',l:'L',m:'M',n:'N',o:'OW',p:'P',q:'K',r:'R',s:'S',t:'T',u:'UW',v:'V',w:'W',x:'K S',y:'Y',z:'Z'};
const vowel=/^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/;
const expansions=[[/\bASP\.NET\b/gi,'A S P dot net'],[/\.NET\b/gi,'dot net'],[/\bC#/gi,'C sharp'],[/\bFastAPI\b/gi,'Fast A P I'],[/\bDataInsightLab\b/gi,'Data Insight Lab'],[/\bMaxChat\b/gi,'Max Chat'],[/\bMaxRemind\b/gi,'Max Remind'],[/\bSignalR\b/gi,'Signal R'],[/\bWebRTC\b/gi,'Web R T C'],[/\bHL7\b/gi,'H L seven'],[/\b(API|EHR|EMR|LLM|MIS|SQL|CSV|RAG|ROI|AI|REST|HR|FDE|CGPA)s?\b/g,(m)=>m.split('').join(' ')]];
const digits=['zero','one','two','three','four','five','six','seven','eight','nine'];
export function speakable(text){
 let s=String(text).replace(/\b(\d+)\.(\d+)\b/g,(_,a,b)=>[...a].map(x=>digits[Number(x)]).join(' ')+' point '+[...b].map(x=>digits[Number(x)]).join(' '));
 for(const [r,v] of expansions)s=s.replace(r,v);
 return s;
}
export function estimateClip(text,dict={}){
 // Keep original display tokens independent from spoken expansions; decimal,
 // acronym and technical punctuation must survive timed caption grouping.
 const original=String(text).match(/\S+/g)||[],spokenParts=original.map(speakable),spoken=spokenParts.join(' ');
 const phones=[],words=[],captions=[];
 let t=.06,cStart=0,chunk=[],charIndex=0;
 const add=(p,len)=>{phones.push([p,t,t+len]);t+=len};
 for(let i=0;i<original.length;i++){
  const token=original[i],expanded=spokenParts[i],matches=[...expanded.matchAll(/[a-zA-Z0-9]+(?:'[a-zA-Z]+)?/g)];
  for(let j=0;j<matches.length;j++){
   const m=matches[j],term=m[0].toLowerCase(),start=t;
   let seq=dict[term]||[...term].flatMap(c=>(letters[c]||'AH').split(' '));
   if(!seq.length)seq=['AH'];
   const duration=clamp(.078*seq.length+.055,.16,.67),weights=seq.map(p=>vowel.test(p)?1.5:1),sum=weights.reduce((x,y)=>x+y,0);
   seq.forEach((p,k)=>add(p,duration*weights[k]/sum));
   words.push([term,start,t,charIndex+m.index]);
   if(j<matches.length-1)add('SIL',.022);
  }
  const sentence=/[.!?]["')\]]?$/.test(token),shortPause=/[,;:]$/.test(token);
  add('SIL',sentence?.20:shortPause?.095:.035);
  chunk.push(token);charIndex+=expanded.length+1;
  if(chunk.length>=8||sentence||i===original.length-1){captions.push({start:cStart,end:t,text:chunk.join(' ')});cStart=t;chunk=[]}
 }
 add('SIL',.14);
 const energy=[];let pi=0;
 for(let i=0;i<=Math.ceil(t*100);i++){while(pi<phones.length-1&&i/100>=phones[pi][2])pi++;energy.push(phones[pi]&&phones[pi][0]!=='SIL'&&i/100<phones[pi][2]?.66:0)}
 return {spoken,duration:t,phones,words,captions,energy,estimated:true};
}
export function chooseLocalVoice(voices=[]){
 const local=voices.filter(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang));
 return local.find(v=>/guy|david|mark|male|james|daniel|ryan/i.test(v.name))||local.find(v=>/^en[-_]US/i.test(v.lang))||local[0]||null;
}
export class SpeechClock {
 constructor(clip,now){this.clip=clip;this.anchor=now;this.offset=0;this.limit=clip.duration;this.lastIndex=-1}
 boundary(index,now){
  const w=this.clip.words.findLastIndex(v=>v[3]<=index);
  if(w<0||w<=this.lastIndex)return;
  this.lastIndex=w;this.offset=this.clip.words[w][1];this.anchor=now;
  this.limit=this.clip.words[w+1]?.[1]||this.clip.duration;
 }
 time(now){
  const elapsed=Math.max(0,now-this.anchor)/1000;
  // Some OS voices omit or delay word-boundary callbacks. A bounded grace
  // period keeps normal boundaries stable, then the estimated clock continues.
  const nominal=this.offset+elapsed,grace=Math.max(0,elapsed-.55)*.75;
  return clamp(nominal,0,Math.min(this.limit+grace,this.clip.duration))
 }
}

// Retiming the estimated phoneme/caption plan to the actual generated waveform.
// The mouth's intensity follows short waveform RMS windows; phoneme identity
// remains estimated rather than acoustic forced alignment.
export function fitClipToAudio(clip,audio,duration,sampleRate=24000){
 const scale=duration/Math.max(.01,clip.duration);
 const energy=[];
 for(let f=0;f<=Math.ceil(duration*100);f++){
  const i=Math.floor(f*sampleRate/100),end=Math.min(audio.length,i+Math.round(sampleRate*.02));
  let sum=0;for(let j=i;j<end;j++)sum+=audio[j]*audio[j];
  energy.push(Math.min(1,Math.sqrt(sum/Math.max(1,end-i))*5));
 }
 return {...clip,duration,phones:clip.phones.map(([p,s,e])=>[p,s*scale,e*scale]),words:clip.words.map(([w,s,e,i])=>[w,s*scale,e*scale,i]),captions:clip.captions.map(c=>({...c,start:c.start*scale,end:c.end*scale})),energy};
}
