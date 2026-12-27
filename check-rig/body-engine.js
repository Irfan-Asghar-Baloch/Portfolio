// Stage 3: phrase-aligned recorded wrist trajectories, restrained presentation
// retargeting, and critically damped transitions. The original rig stays intact.
import {clamp} from './motion.js';
const mix=(a,b,u)=>a+(b-a)*u;
const quint=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
const norm=v=>Math.hypot(...v);
export const PRESENTER_TRAVEL_MS=1100;
export function presenterTravel(now,{enter=0,leave=0,reduced=false}={}){
 const travel=enter||leave,progress=travel?clamp((now-travel)/PRESENTER_TRAVEL_MS):1;
 const u=quint(progress),envelope=travel&&!reduced?Math.sin(Math.PI*progress):0;
 // Two alternating shoulder/hip steps. Upper body remains in frame; this is
 // a staged approach/backstep rather than captured foot locomotion.
 const step=envelope*Math.sin(progress*Math.PI*4),lift=envelope*Math.abs(Math.sin(progress*Math.PI*2));
 return {progress,blend:enter?u:leave?1-u:1,approach:envelope,step:leave?-step:step,lift,
  depth:reduced?0:travel?(enter?-.37*(1-u):-.37*u):0};
}

const words={
 greeting:[['welcome','welcome',1,.70],['portfolio','explain',1,.37]],
 welcome:[['welcome','welcome',1,.70],['project','offer',-1,.58],['experience','explain',-1,.44],['guided','guide',1,.65]],
 data:[['helps','explain',-1,.57],['insights','offer',1,.67],['cleans','count',1,.50],['validates','count',1,.44],['report','conclude',-1,.47]],
 approach:[['approach','explain',1,.50],['problem','offer',-1,.60],['designs','count',1,.54],['validates','count',1,.48],['feedback','conclude',-1,.50]],
 ehr:[['connects','explain',1,.55],['sharing','guide',-1,.59],['navigation','explain',-1,.43],['development','conclude',1,.33]],
 skills:[['python','count',1,.52],['applied','count',1,.45],['connecting','offer',-1,.64],['business','conclude',-1,.44]],
 experience:[['years','explain',1,.55],['experience','count',1,.43],['healthcare','offer',-1,.56],['engineering','conclude',-1,.45]],
 support:[['intent','explain',1,.55],['context','offer',-1,.58],['structured','explain',-1,.53],['validation','count',1,.40]],
 mis:[['payroll','count',1,.50],['operations','guide',-1,.58],['workflows','explain',-1,.48],['reporting','conclude',1,.45]],
 claims:[['claims','explain',-1,.48],['validation','count',1,.57],['checks','count',1,.43],['mapping','offer',-1,.48]],
 chat:[['messaging','explain',1,.55],['communication','offer',-1,.55],['events','count',-1,.45],['integration','conclude',1,.50]],
 contact:[['contact','welcome',1,.60],['whatsapp','guide',1,.48],['links','offer',-1,.58],['conversations','conclude',-1,.48]],
 unknown:[['information','explain',1,.33],['projects','offer',-1,.49],['approach','explain',-1,.38],['details','conclude',1,.27]]
};
// Each source interval is a measured motion-capture stroke from CMU trial 18_08.
// Peak and boundaries are frame indices in the included 30Hz wrist guide.
const fragments=[
 {start:247,peak:272,end:298,lead:1},
 {start:310,peak:336,end:365,lead:-1},
 {start:438,peak:461,end:469,lead:1}
];
const style={
 welcome:[.92,.85,.48,.68,.70,.02],offer:[.69,.90,.38,.84,.73,.04],
 explain:[.78,.67,.19,.46,.43,.17],guide:[.66,.72,.90,.60,.59,.10],
 count:[.71,.63,.08,.30,.30,.56],conclude:[.48,.58,.09,.45,.40,.06]
};
const zero=()=>({up:0,reach:0,wide:0,palm:0,open:0,precision:0});
const isWord=(s,w)=>s.replace(/\(\d+\)$/,'')===w;
function makePlan(key,alignment){
 const clip=alignment?.clips?.[key],rows=words[key]||[],out=[];
 if(!clip)return out;
 for(let i=0;i<rows.length;i++){
  const [word,kind,side,power]=rows[i],match=clip.words.find(w=>isWord(w[0],word));
  if(!match)continue;
  const peak=clamp(match[1]+Math.min(.22,(match[2]-match[1])*.55),.45,clip.duration-.6);
  const fragment=fragments[(kind==='welcome'?0:kind==='guide'?2:i+1)%3];
  out.push({word,kind,side,power,peak,fragment,rise:kind==='welcome'?.82:.67,hold:kind==='count'?.10:.21,fall:kind==='count'?.72:.93});
 }
 return out;
}
export function strokeGuide(data,fragment,phase,side){
 if(!data?.wristGuide)return [0,0,0];
 const pos=phase<.5?mix(fragment.start,fragment.peak,phase*2):mix(fragment.peak,fragment.end,(phase-.5)*2);
 const i=Math.floor(pos),j=Math.min(data.wristGuide.length-1,i+1);
 const srcSide=side===fragment.lead?fragment.lead:-fragment.lead;
 const k=srcSide===1?0:1;
 return data.wristGuide[i][k].map((v,c)=>mix(v,data.wristGuide[j][k][c],pos-i));
}
function spring(state,target,dt,tau=.16,maxSpeed=1.25){
 // Exact critically damped solution for a constant target over dt.
 const w=2/tau,x=state.x-target,v=state.v,e=Math.exp(-w*dt),a=v+w*x;
 const next=target+(x+a*dt)*e;
 const change=clamp(next-state.x,-maxSpeed*dt,maxSpeed*dt);
 return {x:state.x+change,v:clamp((v-w*a*dt)*e,-maxSpeed,maxSpeed)};
}
const rest=(side,reduced=false)=>reduced?[side*(side===1?.213:.222),side===1?1.102:1.087,.019]:[side*(side===1?.190:.211),side===1?1.112:1.094,side===1?.044:.030];
export class HumanBodyAnimator{
 constructor(alignment,capture){
  this.capture=capture;this.plans=Object.fromEntries(Object.keys(words).map(k=>[k,makePlan(k,alignment)]));
  this.clips=alignment?.clips||{};this.dynamicPlans=new WeakMap();this.states={};this.elapsed=0;this.key='';this.phase='idle';this.lastTime=0;
 }
 dynamicPlan(clip){
  if(this.dynamicPlans.has(clip))return this.dynamicPlans.get(clip);
  let previous=-2,plan=[];
  const filler=/^(about|there|their|these|those|which|would|could|should|includes|through|because|between|using|listed|portfolio)$/;
  for(const w of clip.words){
   if(w[0].length<4||filler.test(w[0])||w[1]<.45||w[1]-previous<1.55+(plan.length%3)*.18||w[1]>clip.duration-.66)continue;
   const i=plan.length,word=w[0],kind=/^(first|second|third|steps|four|six|nine|point|validat)/.test(word)?'count':/^(show|contact|links|navigate|section|explore|demo)/.test(word)?'guide':/^(build|solution|value|business|helps|benefit|practical)/.test(word)?'offer':i%4===3?'conclude':'explain';
   const side=i%4<2?1:-1,power=kind==='count'?.44:kind==='guide'?.55:kind==='conclude'?.37:.49;
   plan.push({word,kind,side,power,peak:w[1]+.10,fragment:fragments[i%3],rise:kind==='guide'?.9:.73,hold:kind==='count'?.12:.32,fall:1.04});
   previous=w[1];
  }
  this.dynamicPlans.set(clip,plan);return plan;
 }
 frame(voice,dt,now,{reduced=false,enter=0,leave=0}={}){
  dt=clamp(dt,.001,.15);this.elapsed+=dt;
  const demo=voice.expression==='gesture',speaking=!!voice.playing&&!voice.buffering;
  const active=(speaking||demo)&&!reduced,listening=!!voice.listening&&!reduced;
  const time=demo?(voice.expressionTime||0)%7:Math.max(0,voice.time||0);
  const key=demo?'demo':voice.key||'';
  const plan=demo?[
   {word:'Welcome',kind:'welcome',side:1,power:.65,peak:1,fragment:fragments[0],rise:.8,hold:.2,fall:.9},
   {word:'Explain',kind:'explain',side:-1,power:.62,peak:3.3,fragment:fragments[1],rise:.72,hold:.25,fall:1},
   {word:'Conclude',kind:'conclude',side:-1,power:.52,peak:5.6,fragment:fragments[2],rise:.72,hold:.12,fall:.7}
  ]:voice.dynamicClip?this.dynamicPlan(voice.dynamicClip):this.plans[key]||[];
  const duration=demo?7:voice.dynamicClip?.duration||this.clips[key]?.duration||12;
  const ready=active?quint(time/.65)*quint((duration-time)/.75):0;
  const targets={1:rest(1,reduced),'-1':rest(-1,reduced)},pose={1:zero(),'-1':zero()};
  const strengths={1:0,'-1':0};let turn=0,lean=0,emphasis=0,word='',weight=0,nod=0,warmth=0,focus=0;
  if(active){
   // Maintain a conversational ready pose across phrase gaps rather than
   // returning both arms to identical idle positions on every beat.
   const next=plan.find(ev=>ev.peak>=time-.5)||plan.at(-1),prev=[...plan].reverse().find(ev=>ev.peak<=time+.5)||next;
   const lead=next&&prev?mix(prev.side,next.side,quint((time-(prev.peak+.25))/Math.max(.6,next.peak-prev.peak))):1;
   for(const side of [1,-1]){
    const support=.5+.5*side*lead,p=pose[side],v=targets[side];
    v[0]-=side*ready*(.008+.018*support);
    v[1]+=ready*(.014+.058*support);
    v[2]+=ready*(.018+.052*support);
    p.open=ready*(.06+.10*support);p.palm=ready*(.06+.12*support);p.up=ready*.14*support;
   }
   for(const ev of plan){
    const delta=time-ev.peak;
    if(delta < -ev.rise || delta > ev.hold+ev.fall)continue;
    const env=delta<0?quint(1+delta/ev.rise):delta<=ev.hold?1:quint(1-(delta-ev.hold)/ev.fall);
    const u=delta<0?.5*(1+delta/ev.rise):.5+.5*clamp((delta-ev.hold)/ev.fall);
    const magnitude=env*ev.power*ready;
    if(magnitude>weight){weight=magnitude;word=ev.word}
    for(const side of [1,-1]){
     const lead=side===ev.side, g=strokeGuide(this.capture,ev.fragment,u,lead?ev.fragment.lead:-ev.fragment.lead);
     // The support hand follows its captured counterpart at a smaller amplitude.
     const m=magnitude*(lead?1:ev.kind==='welcome'?.40:ev.kind==='guide'?.16:.24);
     const [up,reach,wide,palm,open,precision]=style[ev.kind];
     const p=pose[side];strengths[side]+=m;
     p.up+=m*up*(.38+.62*g[1]);p.reach+=m*reach*(.5+.5*g[2]);p.wide+=m*wide*(.45+.55*g[0]);
     p.palm+=m*palm;p.open+=m*open;p.precision+=m*precision;
     // Position contributions retain the measured curved wrist path rather
     // than merely scaling a fixed one-dimensional gesture.
     targets[side][0]+=side*m*(.096*wide+.041*g[0]-.037*reach);
     targets[side][1]+=m*(.205*up+.091*g[1]);
     targets[side][2]+=m*(.17*reach+.125*g[2]);
    }
    turn+=ev.side*magnitude;lean+=magnitude*.55;emphasis+=magnitude;
    // Brief nod timed to selected spoken emphasis, not every syllable.
    nod+=ev.power*Math.exp(-Math.pow((delta-.04)/.27,2))*(ev.kind==='count'?.65:.43);
    warmth+=magnitude*(ev.kind==='welcome'?1:ev.kind==='offer'?.65:.27);
    focus+=magnitude*(ev.kind==='count'||ev.kind==='explain'?.90:.18);
   }
  }
  const travel=presenterTravel(now,{enter,leave,reduced}),approach=travel.approach,footfall=travel.step;
  const idleMotion=reduced?0:Math.sin(this.elapsed*.55+.7*Math.sin(this.elapsed*.19));
  const body={nod:reduced?0:nod,tilt:reduced?0:.05*turn+.008*idleMotion,yaw:.098*turn+.012*idleMotion,roll:-.047*turn+.027*footfall+.010*idleMotion,pitch:-.056*lean-.060*approach-.025*Number(listening),shift:.018*turn+.015*footfall+.005*idleMotion,breath:reduced?0:.010*Math.sin(this.elapsed*1.25)+.004*Math.sin(this.elapsed*.72),leftShoulder:.038*strengths[1]+.024*footfall+.004*idleMotion,rightShoulder:.038*strengths[-1]-.024*footfall-.004*idleMotion};
  const smooth=(name,target,tau,speed)=>{
   const s=this.states[name]||{x:target,v:0};this.states[name]=spring(s,target,dt,tau,speed);return this.states[name].x;
  };
  for(const side of [1,-1]){
   const p=pose[side],v=targets[side];
   v[1]+=ready*.014+(.004*body.breath/.014);
   v[2]+=ready*.012;
   if(!reduced&&!active){v[0]+=side*.004*idleMotion;v[1]+=.005*Math.sin(this.elapsed*.67+side);v[2]+=.004*Math.sin(this.elapsed*.43+side);}
   if(!reduced){p.open+=active?0:.055;p.palm+=active?0:.035;
    // Arms counter-swing gently against alternating shoulders during approach.
    v[2]+=Math.max(0,side*footfall)*.052;v[1]+=Math.abs(footfall)*.009;v[0]+=side*approach*.006;
   }
   v[0]=side*clamp(side*v[0],.145,.34);v[1]=clamp(v[1],1.075,1.37);v[2]=clamp(v[2],.019,.31);
   targets[side]=v.map((x,i)=>smooth('w'+side+i,x,.22,.65));
   for(const k of Object.keys(p))p[k]=smooth('p'+side+k,clamp(p[k]),.24,3.2);
   strengths[side]=smooth('s'+side,clamp(strengths[side]),.24,3);
  }
  for(const k of Object.keys(body))body[k]=smooth('b'+k,body[k],.30,.7);
  const phase=approach>.001?enter?'approaching':'retreating':listening?'listening':active?'speaking':'idle';
  return {targets,pose,strengths,body,phase,word,weight,ready,emphasis:clamp(emphasis),warmth:clamp(warmth),focus:clamp(focus),offset:[body.shift,.008*travel.lift,travel.depth]};
 }
}
