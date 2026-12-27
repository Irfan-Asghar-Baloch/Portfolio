// Two-bone IK reinterprets measured motion as a restrained presenter pose.
// Shoulder, elbow and wrist positions are constrained in world space.
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k);
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>scale(a,1/Math.max(1e-8,Math.hypot(...a)));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function armTarget(side,gesture,mocap,voice,t,dt,prior,reduced=false){
 const left=side===1,k=left?'left':'right',energy=reduced?0:gesture[k]||0;
 const capture=mocap.guide?.[left?0:1]||[0,0,0],w=reduced?0:(mocap.weight||0)*energy;
 const pose=reduced?null:left?gesture.poseL:gesture.poseR,up=pose?.up||0,reach=pose?.reach||0,wide=pose?.wide||0;
 const restX=left?.213:.222,restY=left?1.102:1.087;
 const breath=reduced?0:Math.sin(t*1.35+(left?.1:.6));
 const target=[side*(restX+.072*wide-.032*reach+.010*capture[0]*w),
 restY+.220*up+.026*capture[1]*w+.003*breath,
 .019+.181*reach+.020*capture[2]*w];
 const alpha=1-Math.exp(-dt/.18);
 return prior?target.map((v,i)=>prior[i]+(v-prior[i])*alpha):target;
}
export function elbowSolution(shoulder,target,lengthA,lengthB,side){
 const diff=sub(target,shoulder),direction=unit(diff),dist=clamp(Math.hypot(...diff),Math.abs(lengthA-lengthB)+.008,lengthA+lengthB-.009);
 const pole=[side*.16,-1,-.28],perp=unit(sub(pole,scale(direction,dot(pole,direction))));
 const along=(lengthA*lengthA-lengthB*lengthB+dist*dist)/(2*dist);
 const height=Math.sqrt(Math.max(0,lengthA*lengthA-along*along));
 return {elbow:add(shoulder,add(scale(direction,along),scale(perp,height))),wrist:add(shoulder,scale(direction,dist))};
}
export function between(a,b){
 a=unit(a);b=unit(b);const d=clamp(dot(a,b),-1,1);
 if(d<-.99999){const axis=unit(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));return [...axis,0]}
 const q=[...cross(a,b),1+d],n=Math.hypot(...q);return n<1e-9?[0,0,0,1]:q.map(v=>v/n);
}
export function rotate(q,v){const s=q.slice(0,3),u=cross(s,v),uu=cross(s,u);return add(v,add(scale(u,2*q[3]),scale(uu,2)))}
export function handOrientation(forward,side,energy,palm=0){
 // Local +Y points to fingertips; +Z points toward the palm. Set the
 // wrist to a relaxed diagonal instead of exposing a flat spread palm.
 const y=unit(forward),hint=unit([-side*(.98-.43*palm),-.09+.85*palm,-.23+.26*palm]),x=unit(cross(y,hint)),z=cross(x,y);
 const a=x[0],b=y[0],c=z[0],d=x[1],e=y[1],f=z[1],g=x[2],h=y[2],i=z[2],tr=a+e+i;
 let q;if(tr>0){const s=Math.sqrt(tr+1)*2;q=[(h-f)/s,(c-g)/s,(d-b)/s,s/4]}
 else if(a>e&&a>i){const s=Math.sqrt(1+a-e-i)*2;q=[s/4,(b+d)/s,(c+g)/s,(h-f)/s]}
 else if(e>i){const s=Math.sqrt(1+e-a-i)*2;q=[(b+d)/s,s/4,(f+h)/s,(c-g)/s]}
 else{const s=Math.sqrt(1+i-a-e)*2;q=[(c+g)/s,(f+h)/s,s/4,(d-b)/s]}
 return q;
}
