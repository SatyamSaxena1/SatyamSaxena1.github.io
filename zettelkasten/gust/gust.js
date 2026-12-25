// Browsers with import maps (Safari 16.4+, Chrome 89+) get current three.js. iOS 15 stays on 0.170, as in railway/line/line.js.
const lib='https://cdn.jsdelivr.net/npm/three@'+(HTMLScriptElement.supports?.('importmap')?'0.188.0':'0.170.0')+'/+esm'
const $=id=>document.getElementById(id), hint=t=>$('hint').textContent=t
try{ await main(await import(lib)) }catch(e){ console.error(e); $('scene').style.background=`center/cover url(room-${innerHeight>innerWidth?'tall':'wide'}.webp)`; hint('The cards could not load. Reload to try again.') }

async function main(THREE){
// The room is one still picture from Blender (tools/gust/room.py). Every live surface looks up its colour where Blender's
// camera saw it, so drawers carry their own wood and light as they slide, and the view shifts properly when you lean.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t,0,1); return t*t*(3-2*t)}
let seed=7; const rnd=(a=0,b=1)=>{seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return a+(b-a)*((t^t>>>14)>>>0)/4294967296}
const Q=new URLSearchParams(location.search), HOLD=Q.get('t')          // ?t=21 opens frozen at that second
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(pointer: coarse)').matches, tall=innerHeight>innerWidth
const SHAPE=tall?{cols:5,rows:9,dist:11.5,tanY:.62,film:1600/2360,fit:.275,low:.36,high:.57}:{cols:9,rows:5,dist:9.4,tanY:.46,film:1.6,fit:.63,low:.3,high:.41}   // must match room.py
const {cols:COLS,rows:ROWS}=SHAPE, DW=1.02, DH=.6, BASE=.42, BACK=-1.45, W=COLS*DW, TOP=BASE+ROWS*DH, MID=BASE+ROWS*DH/2, CAP=TOP+.32, OUT=.62, CW=.6

// ---- data: a post belongs to a concept when the concept is among its keywords, as in assets/js/zk-graph.js ----
const host=$('scene'), scene=new THREE.Scene(), eye=new THREE.PerspectiveCamera(40,1,.05,60), gl=new THREE.WebGLRenderer({antialias:true})
const [D,room]=await Promise.all([fetch('../../assets/zk/graph.json').then(r=>r.json()),new THREE.TextureLoader().loadAsync(`room-${tall?'tall':'wide'}.webp`),...['700 20px "Cormorant Garamond"','600 20px "Josefin Sans"','600 20px Caveat'].map(f=>document.fonts.load(f))])
const TOPICS=[['#c9dcc4','jailbreak ZephyrusM16 sideloaded GamingLaptops Piracy tech technews RealDebrid LegacyJailbreak eGPU Addons4Kodi setupapp AltStore StremioAddons AV1 FPGA flipperzero selfhosted pcmasterrace macbook Windows10 RISCV storage DataHoarder EmulationOnAndroid privacytoolsIO'],
  ['#c3d4e4','cinematography AnalogCommunity hometheater movies VintageLenses imax Screenwriting projectors SonyAlpha unrealengine4 TrueFilm'],
  ['#efe0b9','learnmachinelearning LocalLLaMA ChatGPTCoding StableDiffusion ChatGPTPro LangChain ClaudeAI ChatGPT MachineLearning LocalLLM Oobabooga datascience AutoGPT AI_Agents ollama comfyui aiArt HPC']].map(([c,s])=>[c,s.split(' ')])   // green hardware, blue film, buff AI; careers are salmon
const words=D.concepts.slice().sort(), notes=D.notes.map((n,i)=>({...n,i,shared:n.kw.filter(k=>words.includes(k)),stock:TOPICS.find(([,s])=>s.includes(n.sub))?.[0]||'#efc9ab'}))
const by=Object.fromEntries(words.map(w=>[w,notes.filter(n=>n.shared.includes(w))])), loose=notes.filter(n=>!n.shared.length).length

// ---- stage ----
let ratio=Math.min(devicePixelRatio,2); gl.setPixelRatio(ratio); gl.toneMapping=THREE.AgXToneMapping; gl.toneMappingExposure=1.25; gl.shadowMap.enabled=true; gl.shadowMap.type=THREE.PCFSoftShadowMap; host.append(gl.domElement)
const film=new THREE.PerspectiveCamera(2*Math.atan(SHAPE.tanY)*180/Math.PI,SHAPE.film,.05,60); film.position.set(0,MID+.15,SHAPE.dist); film.updateMatrixWorld(); film.updateProjectionMatrix()
const filmMatrix=film.projectionMatrix.clone().multiply(film.matrixWorldInverse), clock={value:0}
const key=new THREE.SpotLight('#ffb878',tall?330:230,0,.62,1,1.7); key.position.set(3.2,TOP+3.6,6.5); key.target.position.set(.2,MID-.3,0); key.castShadow=true; key.shadow.mapSize.setScalar(touch?1024:2048); key.shadow.bias=-.0012; key.shadow.normalBias=.04; key.shadow.radius=touch?1.5:2.5; scene.add(key,key.target)
const moon=new THREE.DirectionalLight('#7f9fff',.75); moon.position.set(-8,3,6); scene.add(moon,new THREE.HemisphereLight('#7186c4','#4a2c18',.75))
for(const s of [-1,1]){const l=new THREE.PointLight('#ff9d4c',9,5,1.6), w=new THREE.PointLight('#6f96ff',14,7,1.5); l.position.set(s*W*.36,CAP+.7,.1); w.position.set(s*(W/2+1.6),3.2,-.4); scene.add(l,w)}

// ---- the picture, hung on simple shapes ----
room.colorSpace=THREE.SRGBColorSpace; room.anisotropy=8
function picture(offsets){                                              // offsets: where each drawer sat when the picture was taken
  const m=new THREE.MeshBasicMaterial({map:room,toneMapped:false})
  m.onBeforeCompile=s=>{s.uniforms.filmMatrix={value:filmMatrix}
    s.vertexShader=`uniform mat4 filmMatrix; varying vec4 vFilm;${offsets?'attribute vec2 rest;':''}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvFilm=filmMatrix*vec4(position${offsets?'+vec3(rest,0.)':''},1.);`)
    s.fragmentShader='varying vec4 vFilm;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,vFilm.xy/vFilm.w*.5+.5);')}
  return m
}
const shade=new THREE.ShadowMaterial({color:'#04040a',opacity:.6,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
function hang(quads){                                                   // quads: four corners each, anticlockwise from the front
  const g=new THREE.BufferGeometry(), p=quads.flatMap(([a,b,c,d])=>[a,b,c,a,c,d].flat()); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals()
  const s=new THREE.Mesh(g,shade); s.receiveShadow=true; s.renderOrder=1; scene.add(new THREE.Mesh(g,picture()),s)
}
hang([[[-16,-1,BACK],[16,-1,BACK],[16,15,BACK],[-16,15,BACK]],[[-16,0,9],[16,0,9],[16,0,BACK],[-16,0,BACK]]])
const side=z=>W/2+.18+Math.max(0,z), outline=[[.16,0],[.16,.22],[.04,.42],[0,.42],[0,TOP+.02],[.05,TOP+.09],[.22,TOP+.25],[.22,CAP],[-1.4,CAP]]   // depth and height, floor to top
hang(outline.slice(1).flatMap(([z,y],i)=>{const [a,b]=outline[i], p=side(a), q=side(z); return [[[-p,b,a],[p,b,a],[q,y,z],[-q,y,z]],[[p,b,a],[p,b,-1.4],[q,y,-1.4],[q,y,z]],[[-p,b,-1.4],[-p,b,a],[-q,y,z],[-q,y,-1.4]]]}))

// ---- drawing on paper ----
const INK='#2a211a', RED='#b01f2b'
const canvas=(w,h,draw)=>{const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); return c}
const texture=c=>{const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t}
const grain=canvas(256,256,g=>{for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?`rgba(90,60,20,${rnd(.03,.12)})`:`rgba(255,255,255,${rnd(.04,.16)})`; g.fillRect(rnd(0,256),rnd(0,256),rnd(1,5),1)}})
function wrap(g,text,w){const out=['']; for(const word of text.split(/\s+/)){const l=out[out.length-1], n=l?l+' '+word:word; if(l&&g.measureText(n).width>w)out.push(word); else out[out.length-1]=n} return out}
function face(g,n,x,y,w,h){                                             // one index card
  const p=w*.06; g.save(); g.translate(x,y); g.beginPath(); g.rect(0,0,w,h); g.clip(); g.fillStyle=n.stock; g.fillRect(0,0,w,h)
  g.fillStyle=g.createPattern(grain,'repeat'); g.fillRect(0,0,w,h); const e=g.createRadialGradient(w/2,h/2,h*.45,w/2,h/2,w*.62); e.addColorStop(0,'#7a4a1000'); e.addColorStop(1,'#7a4a1038'); g.fillStyle=e; g.fillRect(0,0,w,h)
  g.lineWidth=w/420; g.strokeStyle='#4a6a9a38'; for(let k=.38;k<.98;k+=.115){g.beginPath(); g.moveTo(0,h*k); g.lineTo(w,h*k); g.stroke()} g.strokeStyle=RED+'99'; g.beginPath(); g.moveTo(0,h*.2); g.lineTo(w,h*.2); g.stroke()
  g.fillStyle=INK; g.font=`600 ${w*.042}px "Josefin Sans"`; g.fillText('r/'+n.sub,p,h*.14); g.textAlign='right'; g.fillText(n.id,w-p,h*.14); g.textAlign='left'
  let s=w*.08,l; do{g.font=`700 ${s}px "Cormorant Garamond"`; l=wrap(g,n.title,w-2*p); s*=.94}while(l.length*s>h*.47); l.forEach((t,i)=>g.fillText(t,p,h*.2+s*1.13*(i+1)))
  g.fillStyle=RED; g.font=`600 ${w*.075}px Caveat`; let u=p; for(const c of n.shared){const m=g.measureText(c).width; if(u+m>w-p)break; g.fillText(c,u,h*.92); g.fillRect(u,h*.945,m,w/300); u+=m+w*.05}
  g.restore()
}
const SUN=key.position.clone().sub(key.target.position).normalize()
const BOW='float wave=clock*7.+air.y, bow=.10*sin(air.y*3.)+air.x*.30*sin(wave);', BEND='\ntransformed.z+=bow*position.x*position.x+air.x*(.042*sin(position.x*6.+wave)+.02*sin(position.y*7.+wave*1.3));'
function paper(count,map,cellW,cellH,glow=0){                                  // many cards, one draw call: every face sits on one sheet
  const g=new THREE.PlaneGeometry(1,.6,12,4), cell=new THREE.InstancedBufferAttribute(new Float32Array(count*2),2), air=new THREE.InstancedBufferAttribute(new Float32Array(count*2),2); g.setAttribute('cell',cell); g.setAttribute('air',air)
  const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide}),count)
  m.material.onBeforeCompile=s=>{Object.assign(s.uniforms,{clock,sun:{value:SUN},size:{value:new THREE.Vector2(cellW,cellH)},glow:{value:glow}})
    s.vertexShader='attribute vec2 cell,air; uniform float clock; uniform vec2 size; varying vec2 vCell;\n'+s.vertexShader   // air: how hard the wind flexes the card, and its own beat
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=cell+uv*size; vCell=cell;')
      .replace('#include <beginnormal_vertex>',BOW+' vec3 objectNormal=normalize(vec3(-2.*bow*position.x-air.x*.25*cos(position.x*6.+wave),-air.x*.14*cos(position.y*7.+wave*1.3),1.));')
      .replace('#include <begin_vertex>','#include <begin_vertex>'+BEND)
    s.fragmentShader='uniform vec3 sun; uniform float glow; varying vec2 vCell;\n'+s.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=texture2D(map,vCell+vec2(.0012,.0012)).rgb*.92;')
      .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*glow*vec3(1.,.9,.74)+diffuseColor.rgb*vec3(1.,.62,.32)*max(0.,dot(-normal,(viewMatrix*vec4(sun,0.)).xyz))*.42;\n#include <opaque_fragment>')}   // lamplight glowing through the sheet
  m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide})   // shadows bend with the card, or it would shade itself in dots
  m.customDepthMaterial.onBeforeCompile=s=>{s.uniforms.clock=clock; s.vertexShader='attribute vec2 air; uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',BOW+'\n#include <begin_vertex>'+BEND)}
  m.castShadow=m.receiveShadow=true; m.frustumCulled=false; scene.add(m); return {m,cell,air}
}
const SW=4096, SH=21*154, cloud=paper(notes.length,texture(canvas(SW,SH,g=>notes.forEach((n,i)=>face(g,n,i%16*256,(i>>4)*154,256,154)))),1/16,154/SH)
notes.forEach((n,i)=>{cloud.cell.setXY(i,i%16/16,1-((i>>4)+1)*154/SH); cloud.air.setXY(i,0,rnd(0,6.28))})

// ---- drawers: the fronts are the picture, the insides are live ----
const drawers=words.map((w,i)=>({w,i,x:(i%COLS-(COLS-1)/2)*DW,y:BASE+(ROWS-1-Math.floor(i/COLS)+.5)*DH,open:0,busy:0})), slot=Object.fromEntries(drawers.map(d=>[d.w,d]))
const N=drawers.length, fg=new THREE.BoxGeometry(DW-.07,DH-.06,.05).translate(0,0,.012); fg.setAttribute('rest',new THREE.InstancedBufferAttribute(new Float32Array(drawers.flatMap(d=>[d.x,d.y])),2))
const wood=texture(canvas(256,256,g=>{g.fillStyle='#5b3218'; g.fillRect(0,0,256,256); for(let i=0;i<420;i++){const y=rnd(0,256); g.strokeStyle=rnd()<.6?`rgba(25,10,3,${rnd(.05,.25)})`:`rgba(255,190,120,${rnd(.03,.1)})`; g.beginPath(); g.moveTo(0,y); g.lineTo(256,y+rnd(-5,5)); g.stroke()}}))
const many=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n); o.frustumCulled=false; scene.add(o); return o}
const fronts=many(fg,picture(true),N), frontShade=many(fg,shade,N), holes=many(new THREE.PlaneGeometry(DW-.05,DH-.04),new THREE.MeshBasicMaterial({color:'#050302'}),N), insides=many(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({map:wood}),N*4)
frontShade.receiveShadow=insides.castShadow=insides.receiveShadow=true; frontShade.renderOrder=1
const LW=256, LH=108, ink=new THREE.PlaneGeometry(.535,.226).translate(0,.075,.046); ink.setAttribute('cell',new THREE.InstancedBufferAttribute(new Float32Array(drawers.flatMap(d=>[d.i%5/5,1-(Math.floor(d.i/5)+1)/9])),2))
const names=many(ink,new THREE.MeshBasicMaterial({map:texture(canvas(LW*5,LH*9,g=>drawers.forEach(d=>{let s=62; g.fillStyle=INK; g.textAlign='center'; do g.font=`700 ${s--}px "Cormorant Garamond"`; while(g.measureText(d.w).width>LW-22); g.fillText(d.w,(d.i%5+.5)*LW,(Math.floor(d.i/5)+.66)*LH)}))),transparent:true,depthWrite:false,toneMapped:false}),N)
names.material.onBeforeCompile=s=>{s.vertexShader='attribute vec2 cell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=cell+uv*vec2(.2,.111111);')}; names.renderOrder=2
const M=new THREE.Matrix4(), NONE=new THREE.Matrix4().makeScale(0,0,0), put=(mesh,i,x,y,z,sx=1,sy=1,sz=1)=>{M.makeScale(sx,sy,sz); M.setPosition(x,y,z); mesh.setMatrixAt(i,M)}
function moveDrawer(d){
  const z=d.open*OUT, on=d.open>.01; for(const m of [fronts,frontShade,names])put(m,d.i,d.x,d.y,z)
  if(on){put(holes,d.i,d.x,d.y,.003); const l=z+.02, c=z-l/2-.02; put(insides,d.i*4,d.x-.44,d.y-.09,c,.03,.34,l); put(insides,d.i*4+1,d.x+.44,d.y-.09,c,.03,.34,l); put(insides,d.i*4+2,d.x,d.y-.25,c,.88,.03,l); put(insides,d.i*4+3,d.x,d.y-.02,z-.03,DW-.09,DH-.09,.03)}
  else{holes.setMatrixAt(d.i,NONE); for(let k=0;k<4;k++)insides.setMatrixAt(d.i*4+k,NONE)}
}

// ---- thread between drawers that share posts: more posts, thicker thread ----
const pairs={}; for(const n of notes)for(const a of n.shared)for(const b of n.shared)if(a<b)pairs[a+' '+b]=(pairs[a+' '+b]||0)+1
const twist=texture(canvas(32,32,g=>{g.fillStyle='#b51a27'; g.fillRect(0,0,32,32); g.strokeStyle='#7c0d18'; g.lineWidth=7; for(const x of [-32,0,32]){g.beginPath(); g.moveTo(x,32); g.lineTo(x+32,0); g.stroke()}})); twist.wrapS=twist.wrapT=THREE.RepeatWrapping
const ranked=Object.entries(pairs).sort((a,b)=>b[1]-a[1]), [topPair,topCount]=ranked[0], [topA,topB]=topPair.split(' ')
const ties=ranked.slice(0,24).map(([k,v])=>{const [a,b]=k.split(' ').map(w=>slot[w]), far=Math.hypot(a.x-b.x,a.y-b.y), r=.004+v*.0018, at=(d,z)=>V(d.x,d.y-.15,z), bow=Math.abs(a.x-b.x)<.5&&far>DH*1.5?DW/2:0   // an upright thread bows into the gap, clear of the names
  const curve=new THREE.CatmullRomCurve3([at(a,.12),V(mix(a.x,b.x,.25)+bow,mix(a.y,b.y,.25)-.15-.07*far,.26),V(mix(a.x,b.x,.5)+bow,mix(a.y,b.y,.5)-.15-.10*far,.32),V(mix(a.x,b.x,.75)+bow,mix(a.y,b.y,.75)-.15-.07*far,.26),at(b,.12)]), map=twist.clone(); map.repeat.set(Math.round(far/(r*9)),1)
  const m=new THREE.Mesh(new THREE.TubeGeometry(curve,72,r,7),new THREE.MeshLambertMaterial({map,emissive:'#3a0408'})); m.castShadow=m.receiveShadow=true; m.visible=false; scene.add(m); return m})
const tie=(m,g)=>{m.visible=g>0; m.geometry.setDrawRange(0,Math.ceil(72*clamp(g,0,1))*42)}

// ---- the loop, in seconds: storm, filing, thread, burst ----
const FILE=9, TIED=17.2, REST=20, BURST=26.4, LOOP=30, order={}
const C=notes.map((n,i)=>{const home=slot[n.shared[0]]; if(home)order[home.w]=(order[home.w]||0)+1
  return {n,i,home,deep:home?.1+order[home.w]*.022:0,p:V(rnd(-1,1)*(tall?2.2:4.6),rnd(.4,TOP+1),rnd(.9,4)),v:V(),w:V(rnd(-2,2),rnd(-2,2),rnd(-2,2)),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0,6),rnd(0,6),rnd(0,6))),
    a:rnd(0,6.28),pace:rnd(.6,1.5),late:rnd(0,4.7),go:rnd(0,1.5),flex:1,rest:V(rnd(-1,1)*(tall?2.5:5.2),.02+i*.0003,rnd(.6,tall?3.4:3)),flat:new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2+rnd(-.05,.05),rnd(-.05,.05),rnd(0,6.28))),from:null,out:true,size:rnd(.94,1.04)}})
const UP=new THREE.Quaternion(), T1=V(), T2=V(), T3=V(), NRM=V(), dq=new THREE.Quaternion(), ONE=V(1,1,1), pointer=new THREE.Vector2(9,9), ray=new THREE.Raycaster(), lean={x:0,y:0}
let now=0, live=0

function blow(c,dt){                                                    // paper slides along its own plane and brakes hard across it; that is what makes it look like paper
  c.a+=dt*c.pace*.55; const R=tall?1.5:3.3, r=R*(.35+.75*Math.abs(Math.sin(c.pace*7+c.a*.31)))
  T1.set(Math.cos(c.a)*r*1.25,MID+.25+Math.sin(c.a*1.7+c.pace*9)*(tall?2.9:1.75),2.3+Math.sin(c.a)*1.7).sub(c.p).multiplyScalar(1.5)
  T1.x+=-Math.sin(c.a)*1.3+lean.x*3.4; T1.y+=Math.sin(live*1.3+c.p.x*1.1)*.9+lean.y*1.6; T1.z+=Math.cos(c.a)*1.1; T1.sub(c.v)   // the air, relative to the card
  NRM.set(0,0,1).applyQuaternion(c.q); const across=T1.dot(NRM); c.v.addScaledVector(NRM,across*dt*3.4).addScaledVector(T1,dt*.95); c.v.y-=dt*.7
  T2.crossVectors(NRM,T1); c.w.addScaledVector(T2,dt*1.5); c.w.multiplyScalar(1-dt*.75)
  ray.ray.closestPointToPoint(c.p,T3); const d=T3.distanceTo(c.p); if(d<1.2){T3.subVectors(c.p,T3).normalize(); c.v.addScaledVector(T3,dt*17*(1.2-d)); c.w.addScaledVector(T3,dt*4)}   // your hand
  c.p.addScaledVector(c.v,dt); if(c.p.z<.62){c.p.z=.62; c.v.z=Math.abs(c.v.z)*.4} if(c.p.z>5.1)c.v.z-=dt*9; if(c.p.y<.12){c.p.y=.12; c.v.y=Math.abs(c.v.y)*.5+.4}
  const s=c.w.length(); if(s>.001)c.q.premultiply(dq.setFromAxisAngle(T3.copy(c.w).divideScalar(s),s*dt)).normalize(); c.flex+=(clamp(c.v.length()*.4,.25,1)-c.flex)*dt*3
}
const inside=(c,out)=>out.set(c.home.x,c.home.y-.05,c.home.open*OUT-c.deep)
function settle(c){c.out=false; c.flex=0; c.from=null; c.v.set(0,0,0); if(c.home){inside(c,c.p); c.q.copy(UP)} else{c.p.copy(c.rest); c.q.copy(c.flat)}}
function move(c,dt){
  if(now<FILE){if(c.out)blow(c,dt); else launch(c); return}
  if(now>=BURST){if(!c.out&&now-BURST>c.go)launch(c); if(c.out)blow(c,dt); else if(c.home)inside(c,c.p); return}
  if(!c.out){if(c.home)inside(c,c.p); return}
  const s=now-FILE-c.late; if(s<0){blow(c,dt); return}
  c.from||={p:c.p.clone(),q:c.q.clone()}; c.flex=Math.max(0,c.flex-dt*.7)
  if(c.home){const d=c.home, u=ease(s/1.75); d.busy=1
    if(u<.8){const a=u/.8; c.p.lerpVectors(c.from.p,T1.set(d.x,d.y+.44,OUT-c.deep),a); c.p.y+=Math.sin(a*Math.PI)*.4; c.q.slerpQuaternions(c.from.q,UP,ease(a*1.2))} else c.p.lerpVectors(T1.set(d.x,d.y+.44,OUT-c.deep),inside(c,T2),(u-.8)/.2)
    if(u>=1)settle(c)
  } else{const u=ease(s/3); c.p.lerpVectors(c.from.p,c.rest,u); c.p.x+=Math.sin(s*3.6+c.i)*.34*(1-u); c.p.y+=Math.abs(Math.sin(s*3.6+c.i))*.12*(1-u); c.q.slerpQuaternions(c.from.q,c.flat,ease(s/2.6)); dq.setFromAxisAngle(T3.set(0,0,1),Math.sin(s*3.6+c.i)*.4*(1-u)); c.q.premultiply(dq); if(u>=1)settle(c)}
}
function launch(c){c.out=true; c.from=null; c.flex=1; if(c.home)c.p.z=OUT*.9; c.v.set(rnd(-1.6,1.6),rnd(1.2,4),c.home?rnd(2.5,6):rnd(-.5,1.5)); c.w.set(rnd(-5,5),rnd(-4,4),rnd(-4,4))}

// ---- reading a drawer: its posts come up from wherever they are filed ----
const HW=680, HH=408, handSheet=canvas(HW*3,HH*4,()=>{}), hand=paper(12,texture(handSheet),1/3,1/4,.85); hand.m.castShadow=hand.m.receiveShadow=false
const still=new THREE.PerspectiveCamera(); still.position.copy(film.position); still.lookAt(0,MID-(tall?.1:.28),0); still.updateMatrixWorld()   // the cards hang in the room, so they shift a little as you lean
let held=null, next=null, grip=0, page=0, cards=[], near=null
const grid=()=>{const c=clamp(Math.floor(innerWidth/185),2,4), r=clamp(Math.floor((innerHeight-(innerHeight<481?120:250))/112),1,tall?4:3); return {c,r,n:Math.min(12,c*r)}}
function open(w,p=0){
  if(held){next=[w,p]; return} const all=by[w], n=grid().n; page=p%Math.ceil(all.length/n); held=slot[w]; cards=all.slice(page*n,page*n+n).map(x=>C[x.i])
  const g=handSheet.getContext('2d'); cards.forEach((c,i)=>{face(g,c.n,i%3*HW,Math.floor(i/3)*HH,HW,HH); hand.cell.setXY(i,i%3/3,1-(Math.floor(i/3)+1)/4)}); hand.cell.needsUpdate=true; hand.m.material.map.needsUpdate=true
  resize(); if(now<FILE||now>=BURST)now=FILE; if(!calm)frozen=false
  hint(all.length>n?`${tap} the cards for more, or elsewhere to put them back.`:`${tap} anywhere to put them back.`)
}
const close=()=>{if(held){next=next||['']; freeze(frozen)}}
function showHand(dt){
  hand.m.visible=!!held; if(!held){return}
  grip=clamp(grip+(next?-dt/.5:dt/.95),0,1); if(grip===0&&next){const [w,p]=next; held=null; next=null; cards=[]; hand.m.visible=false; w?open(w,p):resize(); return}
  const {c,r}=grid(), n=cards.length, k=Math.min(c,Math.max(2,Math.ceil(n/Math.min(r,Math.ceil(n/c))))), rows=Math.ceil(n/k), z=3.1, hy=eye.userData.y*z, hx=hy*eye.aspect, top=1-2*(innerHeight<481?46:innerWidth<641?104:64)/innerHeight, low=-1+2*(innerHeight<481?74:150)/innerHeight
  const w=Math.min(hx*1.9/k-.03,(hy*(top-low)/rows-.03)/.6,hx*(k<3?.98:.5),.98), h=w*.6
  for(let i=0;i<12;i++){
    if(i>=n){hand.m.setMatrixAt(i,NONE); continue}
    const q=cards[i], u=ease(grip*1.6-i*.05), last=Math.floor(i/k)===rows-1?n-k*(rows-1):k
    T1.set((i%k-(last-1)/2)*(w+.03),hy*(top+low)/2+((rows-1)/2-Math.floor(i/k))*(h+.03),-z).applyMatrix4(still.matrixWorld); const d=q.home; T2.set(d.x,d.y+.1,.55); if(!next)d.busy=Math.max(d.busy,1-ease(grip*1.5-.3))
    T3.lerpVectors(T2,T1,u); T3.y+=Math.sin(u*Math.PI)*.25; dq.setFromAxisAngle(NRM.set(0,0,1),Math.sin(q.i*7)*.022*u); hand.air.setXY(i,(1-u)*.5+.03,q.i); M.compose(T3,dq,T2.setScalar(mix(CW,w,u))); hand.m.setMatrixAt(i,M)
  }
  hand.air.needsUpdate=hand.m.instanceMatrix.needsUpdate=true; if(!next)held.busy=1
}

// ---- words on screen ----
const tap=touch?'Tap':'Click', rest=tap+(touch?' a drawer to read it. Drag to look.':' a drawer to read it. Space freezes time.')
let said='', timer; function say(html){if(html===said)return; said=html; const el=$('say'); clearTimeout(timer); el.style.opacity=0; timer=setTimeout(()=>{el.innerHTML=html; el.style.opacity=1},el.innerHTML?260:0)}
function caption(){
  if(held&&!next){const n=by[held.w].length, s=cards.length; return say(`<strong>${held.w}</strong>${n} saved posts share this word.${s<n?` Here are ${s} of them.`:''}`)}
  if(near&&near.key)return say(`<strong>${near.w}</strong>${by[near.w].length} saved posts share this word. Press Enter to read them.`)
  say(now<FILE||now>BURST+1?'<strong>Years of saved posts</strong>I kept them all and never went back to any of them.':now<TIED-.6?`<strong>Each card looks for its drawer</strong>There is one drawer for each of the ${words.length} words they share most.`:now<22.4?`<strong>Thread ties drawers that share posts</strong>${topCount} posts belong to both “${topA}” and “${topB}”, so their thread is the thickest.`:`<strong>${loose} cards share none of these words</strong>They stay on the floor. Not everything connects.`)
}

// ---- time ----
let frozen=calm||HOLD!==null; const look={x:0,y:0}, want={x:0,y:0}
function advance(dt){                                                   // one step of the room
  live+=dt; clock.value=live; for(const d of drawers)d.busy=0
  if(held){if(now<REST)now=Math.min(REST,now+dt*1.6)} else now=(now+dt)%LOOP
  for(const c of C)move(c,dt)
}
function frame(dt){
  look.x+=(want.x-look.x)*Math.min(1,dt*5); look.y+=(want.y-look.y)*Math.min(1,dt*5); const s=calm||HOLD!==null?0:1
  eye.position.set(clamp(-look.x*.55+Math.sin(live*.23)*.10*s,-.6,.6),MID+.15+look.y*.3+Math.sin(live*.17)*.05*s,SHAPE.dist+Math.cos(live*.11)*.08*s-.05); eye.lookAt(look.x*.18,MID-(tall?.1:.28),0); eye.updateMatrixWorld()
  ray.setFromCamera(pointer,eye)
  if(!frozen||held&&!calm)advance(dt); else{for(const d of drawers)d.busy=0; for(const c of C)if(!c.out&&c.home)inside(c,c.p)}
  showHand(dt)
  const burst=now>BURST-.1&&now<BURST+2.4; for(const d of drawers){const t=d.busy?d.busy:burst?1:d===near&&!held?(d.key?.6:.2):0; d.open+=(t-d.open)*Math.min(1,dt*(t?7:4)); if(d.open<.004&&!t)d.open=0; moveDrawer(d)}
  for(const m of [fronts,frontShade,names,holes,insides])m.instanceMatrix.needsUpdate=true
  C.forEach((c,i)=>{if(cards.includes(c))cloud.m.setMatrixAt(i,NONE); else{M.compose(c.p,c.q,T1.setScalar(CW*c.size)); cloud.m.setMatrixAt(i,M)} cloud.air.setX(i,c.flex)}); cloud.m.instanceMatrix.needsUpdate=cloud.air.needsUpdate=true
  ties.forEach((m,i)=>tie(m,held?0:now<BURST?(now-TIED-i*.08)/1.1:0)); caption()
}
function resize(){
  const a=innerWidth/innerHeight, y=clamp(SHAPE.fit/a,SHAPE.low,SHAPE.high), top=SHAPE.tanY*SHAPE.film*.95/a; eye.userData.y=Math.min(y,top); eye.fov=2*Math.atan(eye.userData.y)*180/Math.PI; eye.aspect=a; eye.updateProjectionMatrix(); gl.setPixelRatio(held?Math.min(devicePixelRatio,2):ratio); gl.setSize(innerWidth,innerHeight,false)
}

// ---- hands, keys and tilt ----
const at=e=>pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
function under(){ray.setFromCamera(pointer,eye); const r=ray.ray, k=(.05-r.origin.z)/r.direction.z, x=r.origin.x+r.direction.x*k, y=r.origin.y+r.direction.y*k; return drawers.find(d=>Math.abs(x-d.x)<DW/2&&Math.abs(y-d.y)<DH/2)||null}
let drag=null, far=0
host.addEventListener('pointerdown',e=>{far=0; at(e); drag={x:e.clientX,y:e.clientY,lx:want.x,ly:want.y}; host.setPointerCapture(e.pointerId); host.classList.add('held')})
host.addEventListener('pointermove',e=>{at(e); if(drag){const dx=e.clientX-drag.x, dy=e.clientY-drag.y; far=Math.max(far,Math.hypot(dx,dy)); want.x=clamp(drag.lx+dx/innerWidth*2.4,-1,1); want.y=clamp(drag.ly+dy/innerHeight*2.4,-1,1)} else if(e.pointerType==='mouse'){if(!calm){want.x=-pointer.x*.55; want.y=pointer.y*.4} near=held?null:under(); host.classList.toggle('over',!!near)}})
const up=e=>{drag=null; host.classList.remove('held'); if(e.pointerType!=='mouse')setTimeout(()=>{if(!drag)pointer.set(9,9)},60)}
host.addEventListener('pointerup',up); host.addEventListener('pointercancel',up); host.addEventListener('pointerleave',()=>{if(!drag){pointer.set(9,9); near=null}})
host.addEventListener('click',e=>{if(far>7)return; at(e); near=null
  if(held){if(next)return; ray.setFromCamera(pointer,eye); hand.m.computeBoundingSphere(); const more=by[held.w].length>cards.length&&ray.intersectObject(hand.m).length; more?next=[held.w,page+1]:close(); return}
  const d=under(); if(d)open(d.w); else freeze(!frozen)})
function freeze(v){frozen=v; hint(v?(touch?'Time is frozen. Tap the room to go on.':'Time is frozen. Press Space to go on.'):rest)}
addEventListener('keydown',e=>{
  const k={ArrowLeft:['x',.25],ArrowRight:['x',-.25],ArrowUp:['y',.25],ArrowDown:['y',-.25]}[e.key], button=e.target.tagName==='BUTTON'
  if(e.key==='Escape')close(); else if(held&&k&&k[0]==='x'){if(!next&&by[held.w].length>cards.length)next=[held.w,page+(e.key==='ArrowRight'?1:Math.ceil(by[held.w].length/grid().n)-1)]; e.preventDefault()}
  else if(k){want[k[0]]=clamp(want[k[0]]+k[1],-1,1); e.preventDefault()} else if(e.key===' '&&!button&&e.target.tagName!=='A'){held?close():freeze(!frozen); e.preventDefault()}})
for(const d of drawers){const b=document.createElement('button'); b.type='button'; b.textContent=`${d.w}, ${by[d.w].length} posts`   // the same drawers for keyboards and screen readers
  b.onfocus=()=>{near=d; d.key=true}; b.onblur=()=>{d.key=false; if(near===d)near=null}; b.onclick=()=>held?held===d?close():next=[d.w,0]:open(d.w); $('drawers').append(b)}
let zero=null; const tilted=e=>{if(e.gamma===null)return; zero=zero||{g:e.gamma,b:e.beta}; const turn=(screen.orientation?.angle??window.orientation??0), side=Math.abs(turn)===90, s=turn===90?1:-1
  const g=side?(e.beta-zero.b)*s:e.gamma-zero.g, b=side?(e.gamma-zero.g)*-s:e.beta-zero.b; lean.x=clamp(g/28,-1,1); lean.y=clamp(-b/34,-1,1); if(!drag&&!calm){want.x=-lean.x*.8; want.y=lean.y*.6}}
if(touch&&window.DeviceOrientationEvent){const listen=()=>addEventListener('deviceorientation',tilted)
  if(DeviceOrientationEvent.requestPermission){$('tilt').hidden=false; $('tilt').onclick=()=>DeviceOrientationEvent.requestPermission().then(a=>{if(a==='granted')listen()}).catch(()=>{}).then(()=>$('tilt').hidden=true)} else listen()}   // iOS asks first
addEventListener('orientationchange',()=>zero=null)

// ---- go ----
resize(); addEventListener('resize',resize); let wide=!tall; matchMedia('(orientation: portrait)').addEventListener('change',e=>{if(e.matches===wide)location.reload()})   // the other shape has its own room
eye.position.copy(film.position); eye.updateMatrixWorld(); ray.setFromCamera(pointer,eye)
if(calm){now=REST; C.forEach(settle); hint(touch?'Tap a drawer to read it. Tap the room to start the wind.':'Click a drawer to read it. Space starts the wind.')} else{for(let t=+HOLD||2.5;t>0;t-=1/60){advance(1/60); const b=now>BURST-.1&&now<BURST+2.4; for(const d of drawers)d.open+=((d.busy||b?1:0)-d.open)*.1} hint(HOLD!==null?'Time is frozen.':rest)}
let last=performance.now(), slow=0
gl.setAnimationLoop(t=>{const gap=t-last, dt=clamp(gap/1000,0,.05); last=t; frame(dt); gl.render(scene,eye); gl.domElement.classList.add('on')
  if(gap<200&&!held){slow=gap>38?slow+1:Math.max(0,slow-2); if(slow>45&&ratio>1){ratio=Math.max(1,ratio-.25); slow=0; resize()}}})   // below about 26 a second, trade sharpness for smoothness; phones saving power sit at a steady 30, which is fine
}
