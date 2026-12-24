import {speechPose,performancePose,blinkAt,clamp,smooth} from './motion.js';
export class IrfanRig{constructor(canvas,scene,readVoice){const self=this;this.active=true;this.ready=false;this.targetYaw=0;const setStatus=s=>{const e=document.getElementById('rig-render-note');if(e)e.textContent=s};const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});const cpu=!gl;const ctx=cpu?canvas.getContext('2d',{alpha:true}):null;
const vshader=`#version 300 es
in vec3 p;in vec3 n;in vec2 uv;in vec4 joints;in vec4 weights;
uniform mat4 skin[73];uniform vec4 cam;uniform float yaw;uniform float kind;out vec3 norm;out vec2 tex;out vec3 wp;

float softEllipse(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.79,1.07,length((p-c)/r));}
float hairMask(vec2 u){
 float x=abs(u.x-.5);float edge=.155+.52*pow(clamp(x/.50,0.,1.),1.4);
 float m=1.-smoothstep(edge-.015,edge+.027,u.y);
 float nearEar=softEllipse(u,vec2(u.x<.5?.21:.79,.438),vec2(.072,.102));
 return m*(1.-nearEar);
}
float beardMask(vec2 u){
 float x=abs(u.x-.5);
 float upper=.550-.18*pow(clamp(x/.28,0.,1.),1.5);
 // cheeks, sideburns and chin, with an untouched lip and nostril zone.
 float lower=.704-.10*pow(clamp(x/.30,0.,1.),2.);
 float m=smoothstep(upper-.025,upper+.032,u.y)*(1.-smoothstep(lower-.018,lower+.018,u.y))*(1.-smoothstep(.225,.27,x));
 float lips=softEllipse(u,vec2(.5,.521),vec2(.071,.033));
 float nose=softEllipse(u,vec2(.5,.451),vec2(.080,.033));
 float ears=softEllipse(u,vec2(u.x<.5?.22:.78,.432),vec2(.060,.090));
 float moustache=softEllipse(u,vec2(.5,.486),vec2(.079,.025));
 return max(m,moustache)*(1.-lips)*(1.-nose)*(1.-ears);
}

void main(){mat4 M=skin[int(joints.x)]*weights.x+skin[int(joints.y)]*weights.y+skin[int(joints.z)]*weights.z+skin[int(joints.w)]*weights.w;vec3 styled=p;if(kind==1.){float top=hairMask(uv)*smoothstep(1.72,1.82,p.y);styled.y+=top*.018;styled.z+=top*.006;float beard=beardMask(uv)*(1.-smoothstep(1.585,1.635,p.y))*smoothstep(1.51,1.555,p.y);styled.y-=beard*.007;styled.z+=beard*.008;}vec3 x=(M*vec4(styled,1.)).xyz;vec3 N=mat3(M)*n;float c=cos(yaw),s=sin(yaw);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);x=R*x;wp=x;norm=R*N;tex=uv;float d=max(.5,cam.w-x.z);gl_Position=vec4((x.x*cam.x)/d,((x.y-cam.z)*cam.y)/d,-x.z*.1,1.);}`;
const fshader=`#version 300 es
precision highp float;in vec3 norm;in vec2 tex;in vec3 wp;uniform sampler2D base;uniform vec4 factor;uniform float kind;out vec4 outColor;
float softEllipse(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.79,1.07,length((p-c)/r));}
float hairMask(vec2 u){
 float x=abs(u.x-.5);float edge=.155+.52*pow(clamp(x/.50,0.,1.),1.4);
 float m=1.-smoothstep(edge-.015,edge+.027,u.y);
 float nearEar=softEllipse(u,vec2(u.x<.5?.21:.79,.438),vec2(.072,.102));
 return m*(1.-nearEar);
}
float beardMask(vec2 u){
 float x=abs(u.x-.5);
 float upper=.550-.18*pow(clamp(x/.28,0.,1.),1.5);
 // cheeks, sideburns and chin, with an untouched lip and nostril zone.
 float lower=.704-.10*pow(clamp(x/.30,0.,1.),2.);
 float m=smoothstep(upper-.025,upper+.032,u.y)*(1.-smoothstep(lower-.018,lower+.018,u.y))*(1.-smoothstep(.225,.27,x));
 float lips=softEllipse(u,vec2(.5,.521),vec2(.071,.033));
 float nose=softEllipse(u,vec2(.5,.451),vec2(.080,.033));
 float ears=softEllipse(u,vec2(u.x<.5?.22:.78,.432),vec2(.060,.090));
 float moustache=softEllipse(u,vec2(.5,.486),vec2(.079,.025));
 return max(m,moustache)*(1.-lips)*(1.-nose)*(1.-ears);
}

void main(){vec4 a=texture(base,tex)*factor;if(kind==1.){float hair=hairMask(tex);float beard=beardMask(tex);float l=dot(a.rgb,vec3(.299,.587,.114));float detail=clamp((l-.12)*.38,0.,.21);vec3 blackHair=vec3(.028,.026,.024)+vec3(detail*.65);vec3 blackBeard=vec3(.023,.020,.018)+vec3(detail*1.18);a.rgb=mix(a.rgb,blackHair,hair*.94);a.rgb=mix(a.rgb,blackBeard,beard*.78);}
 if(kind==2.){float l=dot(a.rgb,vec3(.299,.587,.114));a.rgb=vec3(.045,.051,.054)+l*vec3(.27,.28,.29);}
 vec3 N=normalize(norm);vec3 L=normalize(vec3(-.55,.9,1.));vec3 fill=normalize(vec3(.75,.35,.4));float d=.57+.39*max(0.,dot(N,L))+.12*max(0.,dot(N,fill));float h=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),30.)*.045;outColor=vec4(a.rgb*d+h,a.a);}`;
const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
let program,U;if(!cpu){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vshader));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fshader));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
U=Object.fromEntries(['skin[0]','cam','yaw','base','factor','kind'].map(k=>[k,gl.getUniformLocation(program,k)]));gl.uniform1i(U.base,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv=q=>[-q[0],-q[1],-q[2],q[3]], Q=(x,y,z,a)=>[x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2)], I=[0,0,0,1];
function mat(q,t=[0,0,0]){const[x,y,z,w]=q;return new Float32Array([1-2*y*y-2*z*z,2*x*y+2*z*w,2*x*z-2*y*w,0,2*x*y-2*z*w,1-2*x*x-2*z*z,2*y*z+2*x*w,0,2*x*z+2*y*w,2*y*z-2*x*w,1-2*x*x-2*y*y,0,...t,1])}
function mul(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o}
let test='',until=0,shape='',camera='presenter',mouth={},gesture={},last=0,meshes=[],D,ibm,timing,world=[],rotation=[];let enter=0,leave=0,yaw=0;

const neutralTex=()=>{let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));return t};
async function init(){
 const [data,t]=await Promise.all([fetch(new URL('./rig/model.glb',document.baseURI)).then(r=>r.arrayBuffer()),fetch(new URL('./rig/voice-motion.json',document.baseURI)).then(r=>r.json())]);timing=t;const dv=new DataView(data),len=dv.getUint32(12,true);D=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,len)));const offset=28+len;
 function accessor(k){let a=D.accessors[k],v=D.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],bs=C.BYTES_PER_ELEMENT,loc=offset+(v.byteOffset||0)+(a.byteOffset||0);if(!v.byteStride||v.byteStride===n*bs)return new C(data,loc,n*a.count);let out=new C(n*a.count);for(let i=0;i<a.count;i++)out.set(new C(data,loc+i*v.byteStride,n),i*n);return out}
 ibm=accessor(D.skins[0].inverseBindMatrices);
 const white=cpu?{data:new Uint8ClampedArray([255,255,255,255]),w:1,h:1}:neutralTex(), textures=await Promise.all(D.images.map(async im=>{let v=D.bufferViews[im.bufferView],bitmap=await createImageBitmap(new Blob([new Uint8Array(data,offset+(v.byteOffset||0),v.byteLength)],{type:im.mimeType}));if(cpu){let c=document.createElement('canvas');c.width=Math.min(bitmap.width,512);c.height=Math.min(bitmap.height,512);let g=c.getContext('2d');g.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();return {data:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}}let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);bitmap.close();return t}));
 for(const m of D.meshes)for(const p of m.primitives){let material=D.materials[p.material];if(material.name.includes('Cornea'))continue;let pos=accessor(p.attributes.POSITION),norm=accessor(p.attributes.NORMAL);const targets=(p.targets||[]).map((target,i)=>({name:m.extras.targetNames[i],p:target.POSITION!==undefined?accessor(target.POSITION):null,n:target.NORMAL!==undefined?accessor(target.NORMAL):null}));if(cpu){meshes.push({pos,norm,wp:new Float32Array(pos.length),wn:new Float32Array(norm.length),targets,joints:accessor(p.attributes.JOINTS_0),weights:accessor(p.attributes.WEIGHTS_0),uv:accessor(p.attributes.TEXCOORD_0),indices:accessor(p.indices),tex:textures[material.pbrMetallicRoughness?.baseColorTexture?.index]||white,factor:material.pbrMetallicRoughness?.baseColorFactor||[1,1,1,1],kind:material.name==='AvatarHead'?1:material.name==='outfit'?2:0});continue}const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 function attr(name,arr,size,dynamic=false){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,arr instanceof Uint16Array?gl.UNSIGNED_SHORT:arr instanceof Uint8Array?gl.UNSIGNED_BYTE:gl.FLOAT,false,0,0);return b}
 const pb=attr('p',pos,3,true),nb=attr('n',norm,3,true);attr('uv',accessor(p.attributes.TEXCOORD_0),2);attr('joints',accessor(p.attributes.JOINTS_0),4);attr('weights',accessor(p.attributes.WEIGHTS_0),4);
 const index=accessor(p.indices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
 meshes.push({vao,pb,nb,pos,norm,wp:new Float32Array(pos.length),wn:new Float32Array(norm.length),targets,indexType:index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,count:index.length,tex:textures[material.pbrMetallicRoughness?.baseColorTexture?.index]||white,factor:material.pbrMetallicRoughness?.baseColorFactor||[1,1,1,1],kind:material.name==='AvatarHead'?1:material.name==='outfit'?2:0});
 }
 self.ready=true;scene.classList.add('rig-ready');document.getElementById('ask-launch').classList.add('rig-is-ready');setStatus('Rigged 3D sample · independent facial and finger controls');requestAnimationFrame(frame);
}
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.06,(now-(last||now-16))/1000);if(now-last<(cpu?95:23))return;last=now;
 if(!self.active||canvas.clientWidth<5||canvas.clientHeight<5)return;let voice=readVoice()||{},playing=!!voice.playing,t=now/1000,active=false,phase=0,env=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 mouth=speechPose(timing,voice.key,voice.time||0,playing,mouth,dt);gesture=performancePose(timing,{playing,key:voice.key,time:voice.time||0},gesture,dt);
 let blink=blinkAt(t);if(active&&test==='blink')blink=Math.max(blink,Math.max(0,1-Math.abs(phase-.5)*14));let eye=active&&test==='eyes'?Math.sin(phase*Math.PI*2)*.18:.02*Math.sin(t*.7);
 const greet=playing&&voice.key==='greeting'?Math.sin(Math.PI*clamp((voice.time||0)/3.8))*.48:0;const L=Math.max(gesture.left||0,greet*.32),R=Math.max(gesture.right||0,greet);
 const f={eyeBlinkLeft:blink,eyeBlinkRight:blink,eyeLookInLeft:Math.max(0,-eye)*.5,eyeLookOutLeft:Math.max(0,eye)*.5,eyeLookOutRight:Math.max(0,-eye)*.5,eyeLookInRight:Math.max(0,eye)*.5,browInnerUp:(L+R)*.08,mouthSmileLeft:.025,mouthSmileRight:.025};
 if(!shape){let a=mouth.open||0,round=mouth.round||0,spread=mouth.spread||0,press=mouth.press||0,teeth=mouth.teeth||0;Object.assign(f,{aa:a*(1-round)*.52,oh:a*round*.58,ou:round*a*.30,E:a*spread*.24,FF:teeth*a*.22,PP:press*.42,jawOpen:a*.055})}else f[shape]=.72;
 function visit(i,pm,pq){const node=D.nodes[i],name=node.name||'',base=node.rotation||I;let q=base,delta=I;const applyWorld=(x,y,z,a)=>{delta=qmul(qinv(pq),qmul(Q(x,y,z,a),pq));q=qmul(delta,q)};
 if(name==='Spine2')applyWorld(0,1,0,.055*(R-L));if(name==='Head'){applyWorld(1,0,0,.018*Math.sin(t*1.3)+.035*(gesture.nod||0));applyWorld(0,1,0,.025*Math.sin(t*.75))}if(name==='LeftEye'||name==='RightEye')q=qmul(q,Q(0,1,0,eye));
 const side=name.startsWith('Left')?1:-1,g=side===1?L:R;
 if(/^(Left|Right)Arm$/.test(name))applyWorld(0,0,1,-side*(1.30-.18*g));
 if(/^(Left|Right)ForeArm[12]?$/.test(name)){applyWorld(1,0,0,-.25-.43*g);if(!/[12]$/.test(name))applyWorld(0,0,1,side*.13*g)}
 if(/^(Left|Right)Hand$/.test(name)){applyWorld(0,1,0,side*.15*g);applyWorld(1,0,0,.09*g)}
 if(/Hand(Index|Middle|Ring|Pinky)[123]$/.test(name))q=qmul(q,Q(1,0,0,.12+.16*(1-g)));if(/HandThumb[123]$/.test(name))q=qmul(q,Q(1,0,0,.08+.05*g));
 const m=mul(pm,mat(q,node.translation));world[i]=m;rotation[i]=qmul(pq,q);for(const c of node.children||[])visit(c,m,rotation[i]);}
 visit(0,mat(I),I);let skin=new Float32Array(73*16);D.skins[0].joints.forEach((n,i)=>skin.set(mul(world[n],ibm.subarray(i*16,i*16+16)),i*16));
 const pix=cpu?Math.min(1,320/canvas.clientWidth,420/canvas.clientHeight):Math.min(devicePixelRatio,1.6);const W=Math.round(canvas.clientWidth*pix),H=Math.round(canvas.clientHeight*pix);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;if(!cpu)gl.viewport(0,0,W,H)}
 canvas.style.opacity=leave?String(1-smooth((now-leave)/460)):enter?String(smooth((now-enter)/620)):'1';if(cpu){const [cy,span]=camera==='face'?[1.65,.43]:[1.38,.99];yaw+=(self.targetYaw-yaw)*Math.min(1,dt*5);drawCPU(W,H,cy,span,yaw,skin,f);return}gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(U['skin[0]'],false,skin);const [cy,span]=camera==='face'?[1.65,.43]:[1.38,.99];let size=2/span;gl.uniform4f(U.cam,size*H/W*2,size*2,cy,2);yaw+=(self.targetYaw-yaw)*Math.min(1,dt*5);gl.uniform1f(U.yaw,yaw+(reduced?0:.024*Math.sin(t*.45)));
 for(const m of meshes){gl.bindVertexArray(m.vao);if(m.targets.length){m.wp.set(m.pos);m.wn.set(m.norm);for(const a of m.targets){let w=f[a.name]||0;if(w<.001)continue;if(a.p)for(let i=0;i<m.wp.length;i++)m.wp[i]+=a.p[i]*w;if(a.n)for(let i=0;i<m.wn.length;i++)m.wn[i]+=a.n[i]*w}gl.bindBuffer(gl.ARRAY_BUFFER,m.pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.wp);gl.bindBuffer(gl.ARRAY_BUFFER,m.nb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.wn)}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.uniform4fv(U.factor,m.factor);gl.uniform1f(U.kind,m.kind);gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0)}
 
}


const soft=(a,b,x)=>smooth((x-a)/(b-a)),ell=(u,v,x,y,rx,ry)=>1-soft(.79,1.07,Math.hypot((u-x)/rx,(v-y)/ry));
function masks(u,v){let x=Math.abs(u-.5),edge=.155+.52*Math.pow(clamp(x/.50),1.4),hair=(1-soft(edge-.015,edge+.027,v))*(1-ell(u,v,u<.5?.21:.79,.438,.072,.102)),upper=.550-.18*Math.pow(clamp(x/.28),1.5),lower=.704-.10*Math.pow(clamp(x/.30),2),m=soft(upper-.025,upper+.032,v)*(1-soft(lower-.018,lower+.018,v))*(1-soft(.225,.27,x));let beard=Math.max(m,ell(u,v,.5,.486,.079,.025))*(1-ell(u,v,.5,.521,.071,.033))*(1-ell(u,v,.5,.451,.080,.033))*(1-ell(u,v,u<.5?.22:.78,.432,.060,.090));return [hair,beard]}
function drawCPU(W,H,cy,span,yaw,skin,f){
 const frame=ctx.createImageData(W,H),pixels=frame.data,depth=new Float32Array(W*H);depth.fill(-Infinity);const c=Math.cos(yaw),s=Math.sin(yaw),scale=H/span;
 for(const m of meshes){
  m.wp.set(m.pos);m.wn.set(m.norm);for(const a of m.targets){let w=f[a.name]||0;if(w<.001)continue;if(a.p)for(let i=0;i<m.wp.length;i++)m.wp[i]+=a.p[i]*w;if(a.n)for(let i=0;i<m.wn.length;i++)m.wn[i]+=a.n[i]*w}
  const n=m.pos.length/3,screen=new Float32Array(n*4);
  for(let i=0;i<n;i++){let p=i*3,u=m.wp[p],v=m.wp[p+1],w=m.wp[p+2],nx=m.wn[p],ny=m.wn[p+1],nz=m.wn[p+2];if(m.kind===1){const [h,b]=masks(m.uv[i*2],m.uv[i*2+1]);let top=h*soft(1.72,1.82,v),beard=b*(1-soft(1.585,1.635,v))*soft(1.51,1.555,v);v+=top*.018-beard*.007;w+=top*.006+beard*.008}let x=0,y=0,z=0,X=0,Y=0,Z=0;for(let j=0;j<4;j++){let k=i*4+j,a=m.weights[k];if(a<.0001)continue;let o=m.joints[k]*16;x+=(skin[o]*u+skin[o+4]*v+skin[o+8]*w+skin[o+12])*a;y+=(skin[o+1]*u+skin[o+5]*v+skin[o+9]*w+skin[o+13])*a;z+=(skin[o+2]*u+skin[o+6]*v+skin[o+10]*w+skin[o+14])*a;X+=(skin[o]*nx+skin[o+4]*ny+skin[o+8]*nz)*a;Y+=(skin[o+1]*nx+skin[o+5]*ny+skin[o+9]*nz)*a;Z+=(skin[o+2]*nx+skin[o+6]*ny+skin[o+10]*nz)*a}let xx=c*x+s*z,zz=-s*x+c*z,sc=scale*2/Math.max(.5,2-zz),k=i*4;screen[k]=W*.5+xx*sc;screen[k+1]=H*.5-(y-cy)*sc;screen[k+2]=zz;screen[k+3]=.59+.42*Math.max(0,(-.38*X+.63*Y+.69*Z)/Math.max(.001,Math.hypot(X,Y,Z)))}
 const ids=m.indices,tex=m.tex;
 for(let i=0;i<ids.length;i+=3){const I=ids[i],J=ids[i+1],K=ids[i+2],a=I*4,b=J*4,d=K*4,ax=screen[a],ay=screen[a+1],bx=screen[b],by=screen[b+1],cx=screen[d],cy=screen[d+1],den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.03)continue;let x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(x1<x0||y1<y0)continue;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let A=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den,B=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den,C=1-A-B;if(A<0||B<0||C<0)continue;let z=A*screen[a+2]+B*screen[b+2]+C*screen[d+2],idx=y*W+x;if(z<=depth[idx])continue;depth[idx]=z;let u=A*m.uv[I*2]+B*m.uv[J*2]+C*m.uv[K*2],v=A*m.uv[I*2+1]+B*m.uv[J*2+1]+C*m.uv[K*2+1];let ti=(Math.min(tex.h-1,Math.max(0,Math.floor(v*tex.h)))*tex.w+Math.min(tex.w-1,Math.max(0,Math.floor(u*tex.w))))*4;let r=tex.data[ti]*m.factor[0],g=tex.data[ti+1]*m.factor[1],bl=tex.data[ti+2]*m.factor[2],l=.299*r+.587*g+.114*bl;if(m.kind===1){let [h,b]=masks(u,v),det=clamp((l/255-.12)*.38,0,.21)*255, mix=(a,b,t)=>a+(b-a)*t;r=mix(r,7+det*.65,h*.94);g=mix(g,6+det*.65,h*.94);bl=mix(bl,6+det*.65,h*.94);r=mix(r,6+det*1.18,b*.78);g=mix(g,5+det*1.18,b*.78);bl=mix(bl,5+det*1.18,b*.78)}else if(m.kind===2){r=11+l*.27;g=13+l*.28;bl=14+l*.29}let light=A*screen[a+3]+B*screen[b+3]+C*screen[d+3],pi=idx*4;pixels[pi]=r*light;pixels[pi+1]=g*light;pixels[pi+2]=bl*light;pixels[pi+3]=255;}
 }
 }
 ctx.putImageData(frame,0,0);
}

this.view=m=>{camera=m;enter=leave=0;canvas.style.opacity='1'};this.show=()=>{self.active=true};this.hide=()=>{self.active=false};this.walk=()=>{camera='presenter';enter=performance.now();leave=0};this.retreat=()=>{leave=performance.now();enter=0};init().catch(e=>{console.error(e);setStatus('3D model unavailable: '+e.message)});}}