// Browsers with import maps (Safari 16.4+, Chrome 89+) get current three.js. iOS 15 stays on 0.170, which is known to run there.
const lib='https://cdn.jsdelivr.net/npm/three@'+(HTMLScriptElement.supports?.('importmap')?'0.188.0':'0.170.0')+'/', add=n=>import(`${lib}examples/jsm/lines/${n}.js/+esm`)
const [THREE,{LineSegments2},{LineSegmentsGeometry},{LineMaterial}]=await Promise.all([import(lib+'+esm'),add('LineSegments2'),add('LineSegmentsGeometry'),add('LineMaterial')])

// Everything is in Blender's metres: x right, y along the track, z up. Each video frame is hung in front of the
// camera that rendered it, so the visitor can turn their head and live 3D still sits exactly on the picture.
const $=id=>document.getElementById(id), V=(x,y,z)=>new THREE.Vector3(x,y,z), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}, css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()
const CYAN=css('--cyan'),ORANGE=css('--orange'),RED=css('--red'),INK=css('--ink'), Q=new URLSearchParams(location.search), STEP=+Q.get('step')||1, HOLD=Q.get('t')   // ?t=11.5 opens frozen at that second
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, tall=innerHeight>innerWidth, ASPECT=tall?18/35:16/9, ZOOM=tall?.84:1, CROP=tall?.94:.88   // upright screens get their own film; must match film.py
const host=$('scene'), scene=new THREE.Scene(), eye=new THREE.PerspectiveCamera(50,1,.05,400)
const gl=new THREE.WebGLRenderer({antialias:true}); gl.setPixelRatio(Math.min(devicePixelRatio,2)); gl.outputColorSpace=THREE.SRGBColorSpace

const film=document.createElement('video'); Object.assign(film,{muted:true,defaultMuted:true,loop:true,playsInline:true,preload:'auto'})
// AV1 is about half the size, but only for devices that decode it without straining; H.264 for everyone else, iOS 15 included
const reel=tall?'line-tall':'line', av1=await navigator.mediaCapabilities?.decodingInfo({type:'file',video:{contentType:'video/mp4; codecs="av01.0.08M.08"',width:1920,height:1080,bitrate:4e6,framerate:24}}).catch(()=>null)
film.innerHTML=(av1?.powerEfficient?`<source src="${reel}-av1.mp4" type="video/mp4">`:'')+`<source src="${reel}.mp4" type="video/mp4">`
film.style.cssText='position:absolute;width:1px;height:1px;opacity:.01;pointer-events:none'; host.append(film)   // older iOS only decodes a video that is on the page
const tex=new THREE.VideoTexture(film); tex.colorSpace=THREE.SRGBColorSpace; tex.generateMipmaps=false; tex.minFilter=THREE.LinearFilter
const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,depthTest:false,depthWrite:false})); screen.renderOrder=-10; screen.frustumCulled=false; scene.add(screen)

// ---- drawing: every line is claimed anew each frame, unused ones hide ----
const pool=[]; let used=0
function line(pts,color,width=2.5,alpha=1){
  if(alpha<.01||!pts.length)return
  let l=pool[used++]; if(!l){l=new LineSegments2(new LineSegmentsGeometry(),new LineMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false})); l.frustumCulled=false; l.material.resolution.set(innerWidth,innerHeight); pool.push(l); scene.add(l)}
  l.geometry.dispose(); l.geometry=new LineSegmentsGeometry(); l.geometry.setPositions(pts.flatMap(p=>[p.x,p.y,p.z])); l.material.color.set(color); l.material.linewidth=width; l.material.opacity=alpha; l.visible=true
}
const glow=(pts,c,w,a)=>{line(pts,c,w*4,a*.16); line(pts,c,w,a)}
const tags=new Map()
function tag(id,text,at,color,alpha,big,dy=0,ax=.5,ay=1){   // ax, ay: which point of the text sits on `at`
  let e=tags.get(id); if(!e){e={el:document.createElement('b')}; $('labels').append(e.el); tags.set(id,e)}
  if(e.text!==text)e.el.textContent=e.text=text
  e.el.className=big?'big':''; e.el.style.setProperty('--c',color); Object.assign(e,{at:at.clone(),alpha,dy,ax,ay,on:alpha>.01})
}
const fills=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:CYAN,transparent:true,side:THREE.DoubleSide,depthTest:false,depthWrite:false})); m.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24),3)); m.geometry.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,3,2,6,3,6,7,0,3,7,0,7,4,1,5,6,1,6,2]); m.frustumCulled=false; scene.add(m); return m})
function measure(a,b,color,alpha,grow=1,end=.05){          // a dimension that draws itself from a to b
  const e=a.clone().lerp(b,ease(grow)), t=b.clone().sub(a).cross(e.clone().sub(eye.position)).normalize().multiplyScalar(end)
  glow([a,e,a.clone().add(t),a.clone().sub(t),e.clone().add(t),e.clone().sub(t)],color,3,alpha); return e
}

let D,f=0,F={},look={x:0,y:0},want={x:0,y:0},room={x:0,y:0},drag=null,far=0,frozen=false,touched=false
const pose=new THREE.Object3D(), EDGE=[0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]
const HEIGHTS=[0,.035,.060,-.030,-.045,-.020]             // wire height at each support, as modelled
function support(k){                                       // the k-th support ahead of (or behind) the pantograph
  const n=Math.floor((F.s+D.yf)/27)+k, portal=((n%2)+2)%2===0, h=HEIGHTS[((n%6)+6)%6]; return {y:n*27-F.s,portal,x:portal?.2:-.2,z:D.zc+h,mast:portal?-3.33:-2.89}
}
function wire(y){const n=Math.floor((F.s+y)/27)-Math.floor((F.s+D.yf)/27),a=support(n),b=support(n+1),u=(y-a.y)/27; return V(mix(a.x,b.x,u),y,mix(a.z,b.z,u))}
function boxCorners(a,b){const p=(y)=>[V(a[0],y,b[2]),V(b[0],y,b[2]),V(b[0],y,a[2]),V(a[0],y,a[2])]; return [...p(a[1]),...p(b[1])]}
const film3=new THREE.PerspectiveCamera(50,ASPECT,.05,400)   // the camera Blender used for this frame
function flat(c){                                          // what a detector sees: the box around it in the picture
  let x0=9,x1=-9,y0=9,y1=-9; for(const q of c){const p=q.clone().project(film3); x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
  const at=(x,y)=>{const p=V(x,y,.5).unproject(film3).sub(film3.position).normalize(), d=V(0,0,-1).applyQuaternion(film3.quaternion); return p.multiplyScalar(1.5/p.dot(d)).add(film3.position)}
  x0=Math.max(x0,-1.02);x1=Math.min(x1,1.02);y0=Math.max(y0,-1.02);y1=Math.min(y1,1.02); return {p:[at(x0,y1),at(x1,y1),at(x1,y0),at(x0,y0)],r:[x0,y0,x1,y1]}
}
function box(i,c,flatC,lift,alpha){
  const q=c.map((v,k)=>flatC.p[k%4].clone().lerp(v,lift)); glow(EDGE.slice(0,8).map(k=>q[k]),CYAN,2.8,alpha); if(lift>.01)glow(EDGE.slice(8).map(k=>q[k]),CYAN,1.8,alpha*.62*lift)
  const a=fills[i].geometry.attributes.position; q.forEach((v,k)=>a.setXYZ(k,v.x,v.y,v.z)); a.needsUpdate=true; fills[i].material.opacity=alpha*.055*lift; fills[i].visible=true; return q
}
// ---- the film's six moments, in seconds ----
const ACTS=[[4.9,9.7],[10.0,12.9],[13.1,15.3],[16.7,18.8],[20.9,22.65],[18.9,20.7]]   // setting distance comes last: that is when a mast is in view
const inside=(t,[a,b],s=.45)=>ease((t-a)/s)*ease((b-t)/s)
let said=''
function say(html,a){ if(html&&html!==said)$('say').innerHTML=said=html; $('say').style.opacity=a }

function draw(){
  used=0; fills.forEach(m=>m.visible=false); for(const e of tags.values())e.on=false
  const t=f/D.fps, w=ACTS.map(a=>inside(t,a)), head=D.zc+F.lift, yc=(D.yf+D.yr)/2; let act=w.findIndex(x=>x>0)
  if(act===0){                                             // flat boxes, then depth
    const near=support(1).y<14?support(1):support(0), lift=ease((t-6.7)/1.3), gap=near.y-yc
    const P=boxCorners([-.9,D.yf-.05,head-.35],[.9,D.yr+.05,head+.005]), A=boxCorners([near.x-.36,near.y-.13,near.z-.01],[near.x+.38,near.y+.13,near.z+.45]), fp=flat(P), fa=flat(A)
    const on=near.y>film3.position.y+.8?1:0; box(0,P,fp,lift,w[0]); if(on)box(1,A,fa,lift,w[0]*ease((14-near.y)/2))
    tag('p','pantograph',fp.p[0].clone().lerp(P[0],lift),CYAN,w[0],false,-5,0); if(on)tag('a','steady arm',fa.p[0].clone().lerp(A[0],lift),CYAN,w[0]*ease((14-near.y)/2),false,-5,0)
    if(on&&lift>0&&gap>.2){const z=head+.30,a=V(.55,yc,z),b=V(.55,near.y,z); line([a,V(.55,yc,head+.005)],ORANGE,1.8,w[0]*lift*.8); if(lift>.9)line([b,V(near.x+.38,near.y,z)],ORANGE,1.8,w[0]*.8); measure(a,b,ORANGE,w[0]*lift,lift); tag('g',gap.toFixed(1)+' m',a.clone().lerp(b,Math.min(.4,.5/gap)),ORANGE,w[0]*lift,true,0,0,.5)}
    say(t<6.9?'<strong>A detector sees flat boxes</strong>It knows where things are in the picture, not how far away.':gap<.45?'<strong>Now it is overhead</strong>This is the moment to take a reading.':'<strong>Give the boxes depth</strong>Now you can see how far the arm still has to come.',w[0]*(t<6.9?ease((6.9-t)/.3):ease((t-6.9)/.3)))
  }
  if(act===1){                                             // stagger, read against the painted ruler
    const y=D.yf-.026,z=head+.05,g=(t-10.1)/.8,a=V(0,y,z),b=V(F.stagger,y,z); line([V(0,y,head-.058),V(0,y,z+.03)],INK,2,w[1]*.9)
    measure(a,b,ORANGE,w[1],g,.018); line([b,V(F.stagger,y,head-.02)],ORANGE,2,w[1]*ease(g)); tag('s',Math.abs(F.stagger*1000).toFixed(0)+' mm',a.clone().lerp(b,.5),ORANGE,w[1]*ease(g),true,-14)
    say('<strong>Stagger</strong>How far the wire sits from the centre. The pantograph’s known width turns pixels into millimetres.',w[1])
  }
  if(act===2&&F.x2!==null){                                // two wires at once
    const y=D.yf-.026,z=head+.05,g=(t-13.2)/.8,d=(F.x2-F.stagger)*1000; measure(V(F.stagger,y,z),V(F.x2,y,z),d>500?RED:ORANGE,w[2],g,.018)
    for(const x of [F.stagger,F.x2])line([V(x,y,z),V(x,y,head-.02)],ORANGE,2,w[2]); tag('d',d.toFixed(0)+' mm',V((F.stagger+F.x2)/2,y,z),ORANGE,w[2]*ease(g),true,-14)
    say('<strong>Double contact</strong>Two wires touching at once. More than 500&nbsp;mm apart raises an alert.',w[2])
  }
  if(act===3){                                             // rail to wire
    const x=1.62,y=7.5,c=wire(y),g=(t-16.8)/.9,a=V(x,y,D.rail),b=V(x,y,c.z);   // just ahead of the train, where the rail shows
    measure(a,b,ORANGE,w[3],g,.12); line([b,c],ORANGE,1.8,w[3]*ease(g)*.8); line([a,V(.87,y,D.rail)],ORANGE,1.8,w[3]*.8)
    tag('h',(c.z-D.rail).toFixed(2)+' m',a.clone().lerp(b,.56),ORANGE,w[3]*ease(g),true,0,0,.5); say('<strong>Height</strong>Rail to wire: the train’s height, plus roof to camera frame, plus what the camera sees above it.',w[3])
  }
  if(act===4){                                             // track centre to mast
    const o=support(1), z=head+.42,g=(t-21)/.7,a=V(0,o.y,z),b=V(o.mast,o.y,z)
    line([V(0,o.y,z+.25),V(0,o.y,head-.1)],INK,2,w[4]*.8); measure(a,b,ORANGE,w[4],g,.08); tag('m',Math.abs(o.mast).toFixed(2)+' m',a.clone().lerp(b,.5),ORANGE,w[4]*ease(g),true,-14)
    say('<strong>Setting distance</strong>Track centre to mast. A depth camera on the roof edge looks out sideways to find it.',w[4])
  }
  if(act===5){                                             // rise or fall between supports
    const k=Math.floor((D.frames[19*D.fps][D.cols.indexOf('s')]+D.yf)/27)+1-Math.floor((F.s+D.yf)/27), a0=support(k),b0=support(k+1),g=ease((t-19)/.9)   // one span throughout, the one ahead at 19 s
    const y0=Math.max(a0.y,film3.position.y+1.2),end=mix(y0,b0.y,g),pts=[wire(y0),wire(end)],mm=(b0.z-a0.z)/27*1000,c=Math.abs(mm)>3?RED:ORANGE
    glow(pts,c,4,w[5]); for(const q of [a0,b0])if(q.y>y0-.01&&q.y<=end+.01)line([V(q.x,q.y,q.z-.25),V(q.x,q.y,q.z+.25)],c,3,w[5]); tag('r',`${mm<0?'−':'+'}${Math.abs(mm).toFixed(1)} mm/m`,wire(mix(y0,b0.y,.3)),c,w[5]*g,true,-16)
    say('<strong>Gradient</strong>How much the wire rises or falls between masts. More than 3&nbsp;mm per metre raises an alert.',w[5])
  }
  if(act<0)say('',0)
  for(let i=used;i<pool.length;i++)pool[i].visible=false
}
function place(){
  const w=innerWidth,h=innerHeight
  for(const e of tags.values()){
    if(!e.on){e.el.style.opacity=0;continue}
    const p=e.at.clone().project(eye), W=e.el.offsetWidth,H=e.el.offsetHeight; if(p.z>1){e.el.style.opacity=0;continue}
    const px=(p.x+1)/2*w, side=e.ay<1, x=clamp(side?(px+16+W>w-12?px-16-W:px+16):px-W*e.ax,12,w-W-12),y=clamp((1-p.y)/2*h-H*e.ay+e.dy,52,h-H-150); e.el.style.opacity=e.alpha; e.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
  }
}
function toFrame(time){
  f=clamp(Math.floor(time*D.fps/STEP+.02)*STEP,0,D.n-1); const r=D.frames[f]; F={}; D.cols.forEach((c,i)=>F[c]=r[i])
  pose.position.set(F.x,F.y,F.z); pose.quaternion.set(F.qx,F.qy,F.qz,F.qw); const tx=D.sensor/2/F.lens*ZOOM, ty=tx/ASPECT
  film3.position.copy(pose.position); film3.quaternion.copy(pose.quaternion); film3.fov=2*Math.atan(ty)*180/Math.PI; film3.updateProjectionMatrix(); film3.updateMatrixWorld()
  screen.quaternion.copy(pose.quaternion); screen.position.copy(V(0,0,-50).applyQuaternion(pose.quaternion).add(pose.position)); screen.scale.set(50*tx,50*ty,1)
  const a=innerWidth/innerHeight, ey=Math.min(ty*CROP,tx*CROP/a), ex=ey*a; eye.fov=2*Math.atan(ey)*180/Math.PI; eye.aspect=a; eye.updateProjectionMatrix()
  room={x:Math.max(0,Math.atan(tx)-Math.atan(ex))*.96,y:Math.max(0,Math.atan(ty)-Math.atan(ey))*.90}   // how far you can turn before the picture ends
}
function render(){
  look.x+=(want.x-look.x)*.09; look.y+=(want.y-look.y)*.09
  const x=clamp(look.x,-1,1)*room.x, y=clamp(look.y,-1,1)*room.y*(1-.45*Math.abs(look.x))
  eye.position.copy(pose.position); eye.quaternion.copy(pose.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(y,x,0,'YXZ'))); eye.updateMatrixWorld()
  draw(); gl.render(scene,eye); place()
}
function resize(){gl.setSize(innerWidth,innerHeight,false); pool.forEach(l=>l.material.resolution.set(innerWidth,innerHeight)); if(D)toFrame(f/D.fps)}
const freeze=v=>{frozen=v; v?film.pause():film.play().catch(()=>{}); met()}, met=()=>{if(!touched){touched=true; setTimeout(()=>$('hint').textContent='Rendered scene. Readings come from its geometry.',1500)}}

host.addEventListener('pointerdown',e=>{far=0; drag={x:e.clientX,y:e.clientY,lx:want.x,ly:want.y}; host.setPointerCapture(e.pointerId); host.classList.add('held')})
host.addEventListener('pointermove',e=>{if(!drag){if(e.pointerType==='mouse'&&!calm)want={x:(.5-e.clientX/innerWidth)*1.1,y:(.5-e.clientY/innerHeight)*1.1};return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y; far=Math.max(far,Math.hypot(dx,dy)); want={x:clamp(drag.lx+dx/innerWidth*2.6,-1,1),y:clamp(drag.ly+dy/innerHeight*2.6,-1,1)}; if(far>12)met()})
const up=()=>{drag=null; host.classList.remove('held')}
host.addEventListener('pointerup',up); host.addEventListener('pointercancel',up); host.addEventListener('click',()=>{if(far<6)freeze(!film.paused)})   // a click is the gesture iOS accepts for play()
host.addEventListener('wheel',e=>{e.preventDefault(); const T=film.duration; if(T)film.currentTime=((film.currentTime+clamp(e.deltaY,-90,90)*.0035)%T+T)%T},{passive:false})
addEventListener('keydown',e=>{const k={ArrowLeft:['x',.25],ArrowRight:['x',-.25],ArrowUp:['y',.3],ArrowDown:['y',-.3]}[e.key]; if(k){want[k[0]]=clamp(want[k[0]]+k[1],-1,1);met();e.preventDefault()} else if(e.key===' '&&!e.target.matches('a')){e.preventDefault();freeze(!film.paused)}})

if(matchMedia('(pointer: coarse)').matches)$('hint').textContent='Drag to look. Tap to freeze time.'
try{
  D=await (await fetch('track.json')).json(); host.append(gl.domElement); gl.domElement.style.opacity=0; addEventListener('resize',resize); toFrame(0); resize()
  const next=(_,m)=>{toFrame(m.mediaTime); gl.domElement.style.opacity=1; film.requestVideoFrameCallback(next)}
  if(film.requestVideoFrameCallback)film.requestVideoFrameCallback(next); else film.addEventListener('timeupdate',()=>gl.domElement.style.opacity=1)
  gl.setAnimationLoop(()=>{if(!film.requestVideoFrameCallback)toFrame(film.currentTime); render()})
  if(HOLD!==null){film.addEventListener('loadeddata',()=>film.currentTime=+HOLD,{once:true}); film.load()}
  else if(calm){$('hint').textContent='Paused for reduced motion. Space or tap starts the ride.'; film.addEventListener('loadeddata',()=>film.currentTime=.01,{once:true}); film.load()}
  else film.play().catch(()=>{$('hint').textContent='Tap to start the ride.'})
}catch(e){console.error(e); $('hint').textContent='The ride could not load. Reload to try again.'}
