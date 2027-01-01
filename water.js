;(()=>{
const el=document.querySelector('.water'),canvas=el.firstElementChild
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)')
let renderer
try{renderer=new THREE.WebGLRenderer({canvas,alpha:true})}
catch{el.removeAttribute('tabindex');el.removeAttribute('role');el.style.cursor='auto';return}
const scene=new THREE.Scene(),camera=new THREE.Camera()
const u={size:{value:new THREE.Vector2()},phase:{value:0},spin:{value:0},mobile:{value:0}}
// Cache only the lettering. The shader bends the mask as the glass moves.
const heading=document.querySelector('.hero h1')
const mask=document.createElement('canvas'),ctx=mask.getContext('2d')
const letters=new THREE.CanvasTexture(mask)
letters.flipY=false
letters.generateMipmaps=false
letters.minFilter=THREE.LinearFilter
u.letters={value:letters}
function captureTitle(){
 const style=getComputedStyle(heading),box=heading.getBoundingClientRect(),area=el.getBoundingClientRect()
 const scale=canvas.width/area.width
 mask.width=canvas.width;mask.height=canvas.height
 ctx.scale(scale,canvas.height/area.height)
 ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
 ctx.letterSpacing=style.letterSpacing
 ctx.textBaseline='middle'
 const range=document.createRange()
 for(const match of heading.textContent.matchAll(/\S+/g)){
  range.setStart(heading.firstChild,match.index)
  range.setEnd(heading.firstChild,match.index+match[0].length)
  const rect=range.getBoundingClientRect()
  ctx.save()
  ctx.translate(rect.left-area.left,rect.top+rect.height/2-area.top+parseFloat(style.fontSize)*.08)
  ctx.scale(rect.width/ctx.measureText(match[0]).width,box.height/heading.offsetHeight)
  ctx.fillText(match[0],0,0)
  ctx.restore()
 }
 letters.needsUpdate=true
 wake()
}
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
 uniforms:u,transparent:true,
 vertexShader:'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;
 uniform sampler2D letters;
 uniform vec2 size;
 uniform float phase,spin,mobile;
 float beam(float d,float w){return exp(-d*d/(w*w));}
 void main(){
 float x=v.x,t=phase,a=spin+.38*t;
 float p=x*7.5-a;
 // Advect narrow ripples faster than the broad rolling surface.
 float flow=15.*x-2.15*t+.48*sin(p);
 float ripple=sin(flow)+.38*sin(1.86*flow+.65*sin(p));
 float center=.006*ripple+.495+.207*cos(3.55*x-.04)+.027*sin(9.*x-t)+.025*sin(p);
 float radius=.006*cos(flow-.7)+.187+.044*sin(p-1.6)+.025*cos(13.*x-t)+.032*mobile;
 float upper=.081*size.x/size.y+.015*sin(flow*.55)+.014*sin(p);
 center=mix(center,upper+radius,(1.-mobile)*smoothstep(.42,.79,x)*.88);
 radius=min(radius,min(center,1.-center)-.005); float q=(v.y-center)/radius,r=abs(q);
 if(r>1.) discard;
 float z=sqrt(max(0.,1.-r*r));
 float fold=sin(p*.82+2.57-.18*a);
 float d=q-fold;
 float f=sin(12.*x-2.*q-t);
 vec2 pt=v*size+vec2(16.*q*sin(p)+9.*f,28.*q*(z-.35)+11.*sin(p+q)+7.*f);
 vec2 g=abs(fract(pt/mix(32.,24.,mobile)+.5)-.5)*mix(32.,24.,mobile);
 float grid=1.-smoothstep(.15,1.1,min(g.x,g.y));
 float c=.87+.065*f+.04*cos(9.*x+q*4.-t)-.19*grid;
 c-=.29*pow(r,4.);
 c+=.25*beam(q-.45*sin(p),.35)*sin(p+1.);
 float k=.5+.5*cos(p*1.6+q*2.);
 c+=.29*beam(d+.16,.17)-(.22+.58*k)*beam(d,.081)+.6*beam(d-.065,.035)-.25*beam(d-.12,.018);
 c+=.25*beam(d+.095,.021);
 float b=1.-r;
 c+=.32*beam(b-.18,.12)-(.38+.55*k)*beam(b-.096,.057)+.65*beam(b-.058,.025)-.43*beam(b-.031,.014)+.45*beam(b-.018,.009);
 c+=.24*beam(d+.31+.14*f,.075)*k;
 float stream=q-.32*sin(flow*.52)-.13*sin(flow+.8*q);
 c+=.12*beam(stream,.105)-.065*beam(stream+.13,.16);
 c+=.14*beam(b-.22-.046*sin(flow+q),.036)*(.5+.5*cos(flow*.73));
 vec2 bend=(pt-v*size)*.46*z+vec2(1.3,2.4)*ripple*z;
 float ink=texture2D(letters,v+bend/size).a;
 float shine=smoothstep(.94,1.42,c);
 c=clamp(c,0.,1.)*(1.-ink*(.55-.22*shine));
 float alpha=(.89+.10*r)*(1.-smoothstep(.986,1.,r));
 gl_FragColor=vec4(vec3(c,c,c+.006),alpha);
 }`
})))
let visible=true,id=0,last=0,angle=0,speed=0,drag=null
function wake(){if(visible&&!document.hidden&&!id)id=requestAnimationFrame(draw)}
function draw(now){
 id=0
 if(!visible||document.hidden)return
 const dt=Math.min(.04,(now-last)/1000);last=now
 if(!reduceMotion.matches&&!drag){
  u.phase.value+=dt*.59
  angle+=speed*dt;speed*=Math.exp(-5*dt)
 }
 u.spin.value=angle
 renderer.render(scene,camera)
 el.classList.add('ready')
 const deg=String((Math.round(angle*180/Math.PI)%360+360)%360)
 if(el.getAttribute('aria-valuenow')!==deg)el.setAttribute('aria-valuenow',deg)
 if(!reduceMotion.matches&&!drag)wake()
}
new ResizeObserver(()=>{
 let w=el.clientWidth,h=el.clientHeight
 let scale=Math.min(devicePixelRatio,1.75,Math.sqrt(1500000/(w*h)))
 renderer.setSize(w*scale,h*scale,false)
 u.size.value.set(w,h);u.mobile.value=+(innerWidth<=760);captureTitle()
}).observe(el)
document.fonts.ready.then(captureTitle)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(el)
document.addEventListener('visibilitychange',wake)
reduceMotion.addEventListener('change',()=>{speed=0;wake()})
el.onpointerdown=e=>{
 if(drag||e.button!==0)return
 el.setPointerCapture(e.pointerId);drag=e;speed=0
}
el.onpointermove=e=>{
 if(drag?.pointerId!==e.pointerId)return
 const delta=(e.clientX-drag.clientX)*7/el.clientWidth
 angle+=delta;speed=Math.max(-8,Math.min(8,delta*1000/Math.max(10,e.timeStamp-drag.timeStamp)))
 drag=e;wake()
}
el.onlostpointercapture=e=>{
 if(drag?.pointerId!==e.pointerId)return
 if(e.timeStamp-drag.timeStamp>90||reduceMotion.matches)speed=0
 drag=null;wake()
}
el.onkeydown=e=>{
 const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]
 if(!step&&!['Home','End'].includes(e.key))return
 e.preventDefault();speed=0;angle=step?angle+step*Math.PI/12:e.key==='Home'?0:359*Math.PI/180;wake()
}
})()


