// Interpolate the real motion capture clip with a continuous, eased pose filter.
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function slerp(a,b,t){
 let dot=a.reduce((s,v,i)=>s+v*b[i],0);if(dot<0){dot=-dot;b=b.map(x=>-x)}
 dot=clamp(dot,-1,1);
 if(dot>.9995){const q=a.map((v,i)=>v+(b[i]-v)*t),n=Math.hypot(...q);return q.map(v=>v/n)}
 const theta=Math.acos(dot),den=Math.sin(theta);
 return a.map((v,i)=>(Math.sin((1-t)*theta)*v+Math.sin(t*theta)*b[i])/den)
}
export function sampleMocap(data,voice,mode,dt,current={}){
 if(!data)return current;
 const testing=voice.expression==='gesture',active=mode==='capture'&&(voice.playing||testing);
 const duration=testing?10.4:voice.key==='greeting'?4.3:12;
 let clock=testing?(voice.expressionTime||0)%duration:(voice.time||0);
 const start=voice.key==='greeting'&&!testing?8.7:data.clipStart,end=voice.key==='greeting'&&!testing?12.8:data.clipEnd;
 // Blend into and out of the actual sequence. At the loop seam the avatar
 // returns to the same idle pose, instead of jumping between capture frames.
 const envelope=active?ease(clock/.65)*ease((duration-clock-(testing?.40:0))/.84):0;
 const maxAlpha=1-Math.exp(-dt/.17);
 const weight=(current.weight||0)+(envelope-(current.weight||0))*maxAlpha;
 const t=start+clamp(clock/duration)*(end-start);
 const position=clamp(t*data.fps,0,data.frames.length-1),i=Math.floor(position),j=Math.min(i+1,data.frames.length-1),a=position-i;
 const quats={};
 for(let k=0;k<data.names.length;k++){
   const name=data.names[k],next=slerp(data.frames[i][k],data.frames[j][k],a);
   const prev=current.quats?.[name];
   quats[name]=!active&&prev?prev:prev?slerp(prev,next,1-Math.exp(-dt/.11)):next;
 }
 const guide=data.wristGuide?.[i]?.map((v,k)=>v.map((x,l)=>x+(data.wristGuide[j][k][l]-x)*a)); 
 return {weight,quats,guide}
}
