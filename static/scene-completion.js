// Interactive scene completion demo: small WebGL2 Gaussian splat viewer, no dependencies.
(async()=>{const $=i=>document.getElementById('scn-'+i),view=$('view'),cv=$('gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:false});
const fail=m=>{$('err').textContent=m;$('err').style.display='grid'};
await new Promise(r=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();r()}},{rootMargin:'600px'});o.observe(view)});
let DATA;try{const q=await fetch('./static/scene-completion.json');if(!q.ok)throw q.status;DATA=await q.json()}catch(e){fail('The 3D scene could not be loaded.');return}
$('pa').firstChild.src=DATA.img[1];$('pb').firstChild.src=DATA.img[0];
if(!gl){$('err').style.display='grid';return}
const med=DATA.med,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,BG=[15/255,23/255,42/255];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},col=(m,i)=>[m[i],m[i+4],m[i+8]],ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
let sd=7;const rnd=()=>{sd=sd*1664525+1013904223>>>0;return sd/4294967296},gau=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.2831853*rnd());
async function decode(s){const z=Uint8Array.from(atob(s.data),c=>c.charCodeAt(0)),b=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),n=s.n,P=new Float32Array(n*3),C=new Float32Array(n*6),R=new Uint8Array(n*4),p=[0,0,0],h=[0,0,0],B=(j,i)=>b[j*n+i],uz=v=>v&1?-(v+1)/2:v/2;
 for(let i=0;i<n;i++){const q=[],z=[];for(let k=0;k<3;k++){p[k]+=uz(B(k*2,i)+256*B(k*2+1,i));P[i*3+k]=s.lo[k]+p[k]/8191*(s.hi[k]-s.lo[k]);z[k]=Math.exp(2*(s.sl+B(6+k,i)/63*(s.sh-s.sl)))}
  const g=B(9,i);let e=1;for(let k=0,j=0;k<4;k++)if(k!=g){q[k]=(B(10+j++,i)/127*2-1)*Math.SQRT1_2;e-=q[k]*q[k]}q[g]=Math.sqrt(Math.max(0,e));const [w,x,y,Z]=q,m=[1-2*(y*y+Z*Z),2*(x*y-Z*w),2*(x*Z+y*w),2*(x*y+Z*w),1-2*(x*x+Z*Z),2*(y*Z-x*w),2*(x*Z-y*w),2*(y*Z+x*w),1-2*(x*x+y*y)];
  let j=0;for(let r=0;r<3;r++)for(let c=r;c<3;c++)C[i*6+j++]=m[r*3]*m[c*3]*z[0]+m[r*3+1]*m[c*3+1]*z[1]+m[r*3+2]*m[c*3+2]*z[2];
  for(let k=0;k<3;k++)h[k]+=uz(B(13+k,i));R[i*4]=(h[1]+h[0])*255/63;R[i*4+1]=h[0]*255/63;R[i*4+2]=(h[2]+h[0])*255/63;R[i*4+3]=B(16,i)*255/31}
 const g0=s.g0,g=n-g0,mu=[0,0,0],sg=[0,0,0];for(let i=g0;i<n;i++)for(let k=0;k<3;k++)mu[k]+=P[i*3+k]/g;for(let i=g0;i<n;i++)for(let k=0;k<3;k++)sg[k]+=(P[i*3+k]-mu[k])**2/g;
 const N=new Float32Array(g*3),D=new Float32Array(g);for(let i=0;i<g;i++){for(let k=0;k<3;k++)N[i*3+k]=mu[k]+gau()*Math.sqrt(sg[k])*.75;D[i]=rnd()}
 return{n,g0,P,C,R,N,D,path:s.path}}
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o},prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);return p};
const H='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
const ps=prog(H+`uniform sampler2D tp,tc,tr;uniform mat3 R;uniform vec3 T;uniform vec2 F,S;uniform float med,hl,vis;layout(location=0) in vec2 q;layout(location=1) in uint id;out vec2 v;out vec4 c;
void main(){int i=int(id);ivec2 a=ivec2(i%256,i/256);vec4 p=texelFetch(tp,a,0);vec3 x=R*p.xyz+T;gl_Position=vec4(0,0,2,1);if(x.z<.03*med)return;vec4 k=texelFetch(tc,ivec2(a.x*2,a.y),0),l=texelFetch(tc,ivec2(a.x*2+1,a.y),0);
bool gen=l.z>.5;float u=p.w;mat3 s=mat3(k.x,k.y,k.z,k.y,k.w,l.x,k.z,l.x,l.y);if(gen){float e=.0055*med;s=s*u*u+mat3(e*e)*(1.-u)*(1.-u);}s=R*s*transpose(R);
vec3 j0=vec3(F.x/x.z,0,-F.x*x.x/(x.z*x.z)),j1=vec3(0,F.y/x.z,-F.y*x.y/(x.z*x.z));float A=dot(j0,s*j0)+.15,B=dot(j0,s*j1),D=dot(j1,s*j1)+.15;float m=.5*(A+D),r=sqrt(max(.25*(A-D)*(A-D)+B*B,1e-9)),l1=m+r,l2=max(m-r,.05);vec2 e1=abs(B)>1e-5?normalize(vec2(B,l1-A)):(A>=D?vec2(1,0):vec2(0,1));
c=texelFetch(tr,a,0);if(gen){vec3 n=mix(vec3(.506,.549,.973),vec3(.176,.831,.749),smoothstep(0.,.6,u));c.rgb=mix(n,c.rgb,smoothstep(.55,1.,u));c.rgb=mix(c.rgb,vec3(.176,.831,.749)*(.45+.75*dot(c.rgb,vec3(.33))),hl*.8);c.a=mix(.55,c.a,u)*vis;}
v=q*2.8;vec2 o=min(sqrt(l1),400.)*v.x*e1+min(sqrt(l2),400.)*v.y*vec2(-e1.y,e1.x);gl_Position=vec4((F*x.xy/x.z+o)/S*2.*vec2(1,-1),0,1);}`,
H+`in vec2 v;in vec4 c;out vec4 o;void main(){float a=c.a*exp(-.5*dot(v,v));if(a<.004)discard;o=vec4(c.rgb*a,a);}`);
const pl=prog(H+`uniform mat3 R;uniform vec3 T;uniform vec2 F,S;layout(location=0) in vec3 p;void main(){vec3 x=R*p+T;gl_Position=vec4(F*x.xy/S*2.*vec2(1,-1),0,x.z);}`,H+`uniform float a;out vec4 o;void main(){o=vec4(vec3(.376,.647,.98)*a,a);}`);
const loc=(p,...n)=>Object.fromEntries(n.map(k=>[k,gl.getUniformLocation(p,k)])),us=loc(ps,'tp','tc','tr','R','T','F','S','med','hl','vis'),ul=loc(pl,'R','T','F','S','a');
const va=gl.createVertexArray();gl.bindVertexArray(va);const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.enableVertexAttribArray(1);gl.vertexAttribIPointer(1,1,gl.UNSIGNED_INT,0,0);gl.vertexAttribDivisor(1,1);
const vl=gl.createVertexArray();gl.bindVertexArray(vl);const lb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,lb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
const tex=[0,1,2].map(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);return t});
let X,Hh,pt,ord,keys;
function use(x){X=x;Hh=Math.ceil(X.n/256);const c=new Float32Array(512*Hh*4),r=new Uint8Array(256*Hh*4);r.set(X.R);for(let k=0;k<X.n;k++){for(let j=0;j<6;j++)c[k*8+j]=X.C[k*6+j];c[k*8+6]=k>=X.g0?1:0}
 gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,512,Hh,0,gl.RGBA,gl.FLOAT,c);gl.activeTexture(gl.TEXTURE2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,Hh,0,gl.RGBA,gl.UNSIGNED_BYTE,r);
 pt=new Float32Array(256*Hh*4);for(let k=0;k<X.n;k++){pt[k*4]=X.P[k*3];pt[k*4+1]=X.P[k*3+1];pt[k*4+2]=X.P[k*3+2];pt[k*4+3]=1}ord=new Uint32Array(X.n);keys=new Uint16Array(X.n);}
function move(t,time){for(let i=0,k=X.g0;k<X.n;i++,k++){const u=ss((t-.12-X.D[i]*.4)/.48),v=1-u,w=v*.05*med;for(let c=0;c<3;c++)pt[k*4+c]=X.N[i*3+c]*v+X.P[k*3+c]*u+w*Math.sin(time*.9+i*1.7+c*2.1);pt[k*4+3]=u}
 gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,Hh,0,gl.RGBA,gl.FLOAT,pt)}
const cnt=new Uint32Array(65537);function sort(R,T){let lo=1e9,hi=-1e9;const n=X.n,z=sort.z&&sort.z.length>=n?sort.z:(sort.z=new Float32Array(n));for(let i=0;i<n;i++){const d=R[6]*pt[i*4]+R[7]*pt[i*4+1]+R[8]*pt[i*4+2];z[i]=d;if(d<lo)lo=d;if(d>hi)hi=d}cnt.fill(0);const f=65535/(hi-lo||1);for(let i=0;i<n;i++)cnt[(keys[i]=(hi-z[i])*f|0)+1]++;for(let i=0;i<65536;i++)cnt[i+1]+=cnt[i];for(let i=0;i<n;i++)ord[cnt[keys[i]]++]=i;gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,ord,gl.DYNAMIC_DRAW)}
try{use(await decode(DATA))}catch(e){$('err').textContent='This demo needs a newer browser.';$('err').style.display='grid';return}
const c0=DATA.path[6],r0=col(c0,0),u0=col(c0,1),f0=col(c0,2),o0=[c0[3],c0[7],c0[11]],piv=add(o0,f0,med*.95);
const frus=[];for(const j of[0,12]){const m=DATA.path[j],o=[m[3],m[7],m[11]],d=.11*med,h=.5/DATA.f*d,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>add(add(add(o,col(m,0),x*h),col(m,1),y*h),col(m,2),d));for(let i=0;i<4;i++)frus.push(...o,...q[i],...q[i],...q[(i+1)%4])}gl.bindBuffer(gl.ARRAY_BUFFER,lb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(frus),gl.STATIC_DRAW);
let yaw=.1,pit=.13,zoom=1,ty=.1,tp=.13,tz=1,t=0,goal=null,hl=0,hlOn=false,fly=0,flyOn=false,flyT=0,idle=!calm,last=0,on=true,dirty=true;const S=$('t');
function look(eye,at){const f=nrm(sub(at,eye)),r=nrm(cross(u0,f)),d=cross(f,r);return[r,d,f,eye]}
function pathCam(s){const p=X.path,x=Math.min(p.length-1.001,Math.max(0,s*(p.length-1))),i=x|0,a=x-i,m=p[i].map((v,k)=>v*(1-a)+p[i+1][k]*a),f=nrm(col(m,2)),r=nrm(cross(col(m,1),f));return[r,cross(f,r),f,[m[3],m[7],m[11]]]}
function mixCam(a,b,k){const f=nrm(add(a[2].map(v=>v*(1-k)),b[2],k)),d=add(a[1].map(v=>v*(1-k)),b[1],k),r=nrm(cross(d,f));return[r,cross(f,r),f,add(a[3].map(v=>v*(1-k)),b[3],k)]}
function draw(now){const w=cv.width,h=cv.height,D=med*1.85*zoom,dir=add(add(f0.map(v=>v*Math.cos(yaw)*Math.cos(pit)),r0,Math.sin(yaw)*Math.cos(pit)),u0,Math.sin(pit));let c=look(add(piv,dir,-D),piv);const k=ss(fly);if(k>0)c=mixCam(c,pathCam(1-ss(flyT)),k);
 const R=[...c[0],...c[1],...c[2]],T=[-dot(c[0],c[3]),-dot(c[1],c[3]),-dot(c[2],c[3])],F=(1-k)*Math.min(.5*w,.95*h)+k*DATA.f*Math.max(w,h);move(t,now);sort(R,T);
 gl.viewport(0,0,w,h);gl.clearColor(...BG,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.useProgram(ps);gl.bindVertexArray(va);gl.uniform1i(us.tp,0);gl.uniform1i(us.tc,1);gl.uniform1i(us.tr,2);gl.uniformMatrix3fv(us.R,true,R);gl.uniform3fv(us.T,T);gl.uniform2f(us.F,F,F);gl.uniform2f(us.S,w,h);gl.uniform1f(us.med,med);gl.uniform1f(us.hl,ss(hl));gl.uniform1f(us.vis,ss(t/.12));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,X.n);
 if(k<1){gl.useProgram(pl);gl.bindVertexArray(vl);gl.uniformMatrix3fv(ul.R,true,R);gl.uniform3fv(ul.T,T);gl.uniform2f(ul.F,F,F);gl.uniform2f(ul.S,w,h);gl.uniform1f(ul.a,.9*(1-k));gl.drawArrays(gl.LINES,0,frus.length/3)}gl.bindVertexArray(null)}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1e3);last=now;if(!on||document.hidden)return;
 if(goal!==null){const v=dt/6;t+=Math.sign(goal-t)*Math.min(Math.abs(goal-t),v);S.value=t*1000;dirty=true;if(t===goal)goal=null}
 if(idle)ty=.1+.17*Math.sin(now/3800);const e=1-Math.exp(-dt*7),a=[ty-yaw,tp-pit,tz-zoom];yaw+=a[0]*e;pit+=a[1]*e;zoom+=a[2]*e;const h=hlOn-hl,g=flyOn-fly;hl+=Math.sign(h)*Math.min(Math.abs(h),dt*3);fly+=Math.sign(g)*Math.min(Math.abs(g),dt/1.1);if(flyOn&&fly>=1){flyT+=dt/9;if(flyT>=1){flyT=1;setFly(false)}}
 if(dirty||idle||h||g||flyOn||Math.abs(a[0])+Math.abs(a[1])+Math.abs(a[2])>1e-4||(t>0&&t<1&&!calm)){draw(now/1e3);dirty=false}}
function setFly(v){flyOn=v;if(v){flyT=0;if(t<1&&goal===null)goal=1}$('fly').setAttribute('aria-pressed',v)}
S.oninput=()=>{goal=null;t=S.value/1000;dirty=true};$('hl').onclick=()=>{hlOn=!hlOn;$('hl').setAttribute('aria-pressed',hlOn)};$('fly').onclick=()=>setFly(!flyOn);$('rst').onclick=()=>{setFly(false);t=calm?1:0;S.value=t*1000;goal=calm?null:1;dirty=true};
let dr=null;view.onpointerdown=e=>{dr=[e.clientX,e.clientY,ty=yaw,tp];idle=false;view.setPointerCapture(e.pointerId)};view.onpointermove=e=>{if(!dr)return;ty=Math.max(-.28,Math.min(.5,dr[2]-(e.clientX-dr[0])/view.clientWidth*1.6));if(e.pointerType!='touch')tp=Math.max(-.05,Math.min(.5,dr[3]+(e.clientY-dr[1])/view.clientHeight*.9))};view.onpointerup=view.onpointercancel=()=>dr=null;
view.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();tz=Math.max(.65,Math.min(1.35,tz*Math.exp(e.deltaY*.003)))},{passive:false});
new ResizeObserver(()=>{const d=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(view.clientWidth*d);cv.height=Math.round(view.clientHeight*d);dirty=true}).observe(view);new IntersectionObserver(e=>{on=e[0].isIntersecting;dirty=true}).observe(view);
if(calm){t=1;S.value=1000}else goal=1;
requestAnimationFrame(frame)})();
