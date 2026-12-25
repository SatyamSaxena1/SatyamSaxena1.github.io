// Six scenes, one looping shot. Built on ../gust/gust.js. The still pictures come from tools/story/pictures.py.
// Browsers with import maps get current three.js. iOS 15 stays on 0.170, as in railway/line/line.js.
const Q=new URLSearchParams(location.search)                              // for testing: ?scene=1..6 opens there, ?calm acts as reduced motion, ?old uses the iOS 15 library, ?speed=4 plays faster
const lib='https://cdn.jsdelivr.net/npm/three@'+(HTMLScriptElement.supports?.('importmap')&&!Q.has('old')?'0.188.0':'0.170.0')+'/+esm'
const $=id=>document.getElementById(id), hint=t=>$('hint').textContent=t
try{ await main(await import(lib)) }catch(e){ console.error(e); $('scene').style.background=`center/cover url(room-${innerHeight>innerWidth?'tall':'wide'}.webp)`; hint('The cards could not load. Reload to try again.') }

async function main(THREE){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t,0,1); return t*t*(3-2*t)}
let seed=7; const rnd=(a=0,b=1)=>{seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return a+(b-a)*((t^t>>>14)>>>0)/4294967296}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches||Q.has('calm'), touch=matchMedia('(pointer: coarse)').matches, tall=innerHeight>innerWidth
const SHAPE=tall?{cols:4,rows:9,dist:9.6,tanY:.62,film:1600/2360,fit:.275,low:.36,high:.57}:{cols:6,rows:6,dist:8.2,tanY:.46,film:1.6,fit:.63,low:.3,high:.41}   // must match tools/story/pictures.py
const {cols:COLS,rows:ROWS,dist:DIST}=SHAPE, DW=1.02, DH=.6, BASE=.42, BACK=-1.45, W=COLS*DW, TOP=BASE+ROWS*DH, MID=BASE+ROWS*DH/2, CAP=TOP+.32, OUT=.62, CW=.6, HS=tall?.27:.32, K=HS/.32
const DY=1.5, DZ=DIST+1.65, DX=tall?.8:2.05, DD=tall?1.15:.95            // the desk stands behind the place the room was pictured from, so it leaves the shot by itself

// ---- data. Near-duplicate words share one drawer, so a thread always means something ----
const MERGE={cameras:'camera',engineers:'engineer',jobs:'job',models:'model',coding:'code',gpt:'chatgpt',ml:'machine learning',machine:'machine learning',learning:'machine learning',learn:'machine learning'}, tidy=w=>MERGE[w]||w
const host=$('scene'), scene=new THREE.Scene(), eye=new THREE.PerspectiveCamera(40,1,.03,60), gl=new THREE.WebGLRenderer({antialias:true})
const load=n=>new THREE.TextureLoader().loadAsync(`${n}-${tall?'tall':'wide'}.webp`)
const [D,room,wideOpen,deskPic,floorPic]=await Promise.all([fetch('../../assets/zk/graph.json').then(r=>r.json()),load('room'),load('open'),load('desk'),load('floor'),...['700 20px "Cormorant Garamond"','600 20px "Josefin Sans"','600 20px Caveat'].map(f=>document.fonts.load(f))])
const TOPICS=[['#c9dcc4','jailbreak ZephyrusM16 sideloaded GamingLaptops Piracy tech technews RealDebrid LegacyJailbreak eGPU Addons4Kodi setupapp AltStore StremioAddons AV1 FPGA flipperzero selfhosted pcmasterrace macbook Windows10 RISCV storage DataHoarder EmulationOnAndroid privacytoolsIO'],
  ['#c3d4e4','cinematography AnalogCommunity hometheater movies VintageLenses imax Screenwriting projectors SonyAlpha unrealengine4 TrueFilm'],
  ['#efe0b9','learnmachinelearning LocalLLaMA ChatGPTCoding StableDiffusion ChatGPTPro LangChain ClaudeAI ChatGPT MachineLearning LocalLLM Oobabooga datascience AutoGPT AI_Agents ollama comfyui aiArt HPC']].map(([c,s])=>[c,s.split(' ')])
const SUBJECTS=['phone and computer','film and camera','AI']                 // in the order of TOPICS; the rest is study and work
const words=[...new Set(D.concepts.map(tidy))].sort(), notes=D.notes.map((n,i)=>({...n,i,shared:[...new Set(n.kw.filter(k=>D.concepts.includes(k)).map(tidy))].sort(),stock:TOPICS.find(([,s])=>s.includes(n.sub))?.[0]||'#efc9ab',about:SUBJECTS[TOPICS.findIndex(([,s])=>s.includes(n.sub))]||'study and work'}))
const by=Object.fromEntries(words.map(w=>[w,notes.filter(n=>n.shared.includes(w))])), loose=notes.filter(n=>!n.shared.length).length, tied=notes.filter(n=>n.shared.length>1).length
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]

// ---- stage ----
let ratio=Math.min(devicePixelRatio,2); gl.toneMapping=THREE.AgXToneMapping; gl.toneMappingExposure=1.25; gl.shadowMap.enabled=true; gl.shadowMap.type=THREE.PCFSoftShadowMap; gl.setClearColor('#05060c'); host.append(gl.domElement)
const film=new THREE.PerspectiveCamera(2*Math.atan(SHAPE.tanY)*180/Math.PI,SHAPE.film,.05,60); film.position.set(0,MID+.15,DIST); film.updateMatrixWorld(); film.updateProjectionMatrix()
const filmMatrix=film.projectionMatrix.clone().multiply(film.matrixWorldInverse), clock={value:0}, SUN=V()
const key=new THREE.SpotLight('#ffb878',230,0,.62,1,1.7), KEY={room:[V(3.2,TOP+3.6,6.5),V(.2,MID-.3,0),tall?330:230],desk:[V(-DX*1.25,DY+1.9,DZ-1.5),V(DX*.1,DY,DZ),tall?26:34]}; key.castShadow=true; key.shadow.mapSize.setScalar(touch?1024:2048); key.shadow.bias=-.0012; key.shadow.normalBias=.04; key.shadow.radius=touch?1.5:2.5; scene.add(key,key.target)
const moon=new THREE.DirectionalLight('#93a8ee',.5); moon.position.set(-8,3,6); const sky=new THREE.HemisphereLight('#8288a6','#54341e',.62), lamps=[]; scene.add(moon,sky)
const moonlit=[]; for(const s of [-1,1]){const l=new THREE.PointLight('#ff9d4c',9,5,1.6), w=new THREE.PointLight('#6f96ff',14,7,1.5); l.position.set(s*W*.36,CAP+.7,.1); w.position.set(s*(W/2+1.6),3.2,-.4); moonlit.push(w); lamps.push(l); scene.add(l,w)}
const DIM=.74; let focus=0                                                                // scene 4: 1 while one hanging card is picked. The room goes dark around it, its threads and its drawers

// ---- the picture, hung on simple shapes. Past its edges the room falls into the dark ----
for(const t of [room,wideOpen,deskPic,floorPic]){t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8}
const DESK_VIEW=tall?[V(0,DY+3,DZ+2.7),V(0,DY+.2,DZ-1.3)]:[V(0,DY+2.05,DZ+3.3),V(0,DY+.4,DZ-1.5)], film2=film.clone(); film2.position.copy(DESK_VIEW[0]); film2.lookAt(DESK_VIEW[1]); film2.updateMatrixWorld()
const deskMatrix=film2.projectionMatrix.clone().multiply(film2.matrixWorldInverse), glow=new THREE.Color(1,1,1), gale={value:0}, home={value:0}            // home: 1 when the camera is at the desk, where the picture taken from there is exact
const EDGE='float edge(vec4 p){vec2 f=abs(p.xy/max(p.w,.01)*.5); return p.w<.6?-1.:.5-max(f.x,f.y);} vec2 at(vec4 p){return clamp(p.xy/max(p.w,.01)*.5+.5,.002,.998);}'
function picture(kind,map=room){                                          // kind: room (falls back to the desk view past its edge), desk, drawer, pane, drape
  const m=new THREE.MeshBasicMaterial({map,toneMapped:false,side:kind==='pane'||kind==='drape'?THREE.DoubleSide:THREE.FrontSide,transparent:kind==='pane'}); m.color=glow
  const from={drawer:'position+vec3(rest,0.)',pane:'rest',drape:'rest'}[kind]||'position', attr={drawer:'attribute vec2 rest;',pane:'attribute vec3 rest;',drape:'attribute vec3 rest;'}[kind]||''
  m.customProgramCacheKey=()=>'picture '+kind                             // each kind is its own shader
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{filmA:{value:kind==='desk'?deskMatrix:filmMatrix},filmB:{value:deskMatrix},past:{value:floorPic},gale,home,clock})
    s.vertexShader=`uniform mat4 filmA,filmB; uniform float gale,clock; varying vec4 vA,vB; varying float vFold; ${attr}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvA=filmA*vec4(${from},1.); vB=filmB*vec4(${from},1.); vFold=0.;`+(kind==='drape'?`
      float h=1.-uv.y, wave=clock*5.+uv.y*7.+uv.x*4.+rest.x*3.; transformed.z+=gale*h*(.95*h+.3*sin(wave)); transformed.x-=sign(rest.x)*gale*h*(.45*h+.1*sin(wave*.7)); transformed.y+=gale*h*h*.35; vFold=gale*h*cos(wave);`:''))
    s.fragmentShader='uniform sampler2D past; uniform float gale,home; varying vec4 vA,vB; varying float vFold;\n'+EDGE+s.fragmentShader.replace('#include <map_fragment>',`float e=edge(vA); vec3 near_=texture2D(map,at(vA)).rgb;
      ${kind==='room'?'float eb=edge(vB); vec3 beyond=texture2D(past,at(vB)).rgb*smoothstep(-.12,.02,eb); near_=mix(beyond,near_,smoothstep(0.,.05,e)*(1.-home*smoothstep(0.,.04,eb)));':'near_*=smoothstep(-.1,0.,e);'}
      diffuseColor.rgb*=near_*(1.+.4*vFold);
      ${kind==='pane'?'vec2 g=vMapUv; float bar=abs(fract(g.y*5.+.5)-.5)/5.; if(g.x>.09&&g.x<.91&&abs(g.x-.5)>.03&&bar>.006&&g.y>.03&&g.y<.97)diffuseColor.a=mix(1.,.3,min(1.,gale*1.5));':''}`)}
  return m
}
const shade=new THREE.ShadowMaterial({color:'#04040a',opacity:.6,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
const roomSkin=picture('room')
function hang(quads){
  const g=new THREE.BufferGeometry(), p=quads.flatMap(([a,b,c,d])=>[a,b,c,a,c,d].flat()); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals()
  const s=new THREE.Mesh(g,shade); s.receiveShadow=true; s.renderOrder=1; scene.add(new THREE.Mesh(g,roomSkin),s)
}
hang([[[-16,-1,BACK],[16,-1,BACK],[16,15,BACK],[-16,15,BACK]]]); for(let z=BACK;z<DZ+1;z+=1.5)hang([[[-16,0,z+1.5],[16,0,z+1.5],[16,0,z],[-16,0,z]]])
const side=z=>W/2+.18+Math.max(0,z), outline=[[.16,0],[.16,.22],[.04,.42],[0,.42],[0,TOP+.02],[.05,TOP+.09],[.22,TOP+.25],[.22,CAP],[-1.4,CAP]]
hang(outline.slice(1).flatMap(([z,y],i)=>{const [a,b]=outline[i], p=side(a), q=side(z); return [[[-p,b,a],[p,b,a],[q,y,z],[-q,y,z]],[[p,b,a],[p,b,-1.4],[q,y,-1.4],[q,y,z]],[[-p,b,-1.4],[-p,b,a],[-q,y,z],[-q,y,-1.4]]]}))

// ---- drawing on paper ----
const INK='#2a211a', RED='#b01f2b'
const canvas=(w,h,draw)=>{const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); return c}
const texture=c=>{const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t}
const grain=canvas(256,256,g=>{for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?`rgba(90,60,20,${rnd(.03,.12)})`:`rgba(255,255,255,${rnd(.04,.16)})`; g.fillRect(rnd(0,256),rnd(0,256),rnd(1,5),1)}})
function wrap(g,text,w){const out=['']; for(const word of text.split(/\s+/)){const l=out[out.length-1], n=l?l+' '+word:word; if(l&&g.measureText(n).width>w)out.push(word); else out[out.length-1]=n} return out}
function face(g,n,x,y,w,h){
  const p=w*.06; g.save(); g.translate(x,y); g.beginPath(); g.rect(0,0,w,h); g.clip(); g.fillStyle=n.stock; g.fillRect(0,0,w,h)
  g.fillStyle=g.createPattern(grain,'repeat'); g.fillRect(0,0,w,h); const e=g.createRadialGradient(w/2,h/2,h*.45,w/2,h/2,w*.62); e.addColorStop(0,'#7a4a1000'); e.addColorStop(1,'#7a4a1038'); g.fillStyle=e; g.fillRect(0,0,w,h)
  g.lineWidth=w/420; g.strokeStyle='#4a6a9a38'; for(let k=.38;k<.98;k+=.115){g.beginPath(); g.moveTo(0,h*k); g.lineTo(w,h*k); g.stroke()} g.strokeStyle=RED+'99'; g.beginPath(); g.moveTo(0,h*.2); g.lineTo(w,h*.2); g.stroke()
  g.fillStyle=INK; g.font=`600 ${w*.042}px "Josefin Sans"`; g.fillText('r/'+n.sub,p,h*.14); g.textAlign='right'; g.fillText(n.id,w-p,h*.14); g.textAlign='left'
  let s=w*.08,l; do{g.font=`700 ${s}px "Cormorant Garamond"`; l=wrap(g,n.title,w-2*p); s*=.94}while(l.length*s>h*.47); l.forEach((t,i)=>g.fillText(t,p,h*.2+s*1.13*(i+1)))
  g.fillStyle=RED; let u=p, f=w*.075; do{g.font=`600 ${f}px Caveat`; f*=.94}while(n.shared.reduce((a,c)=>a+g.measureText(c).width+w*.05,-w*.05)>w-2*p); for(const c of n.shared){const m=g.measureText(c).width; g.fillText(c,u,h*.92); g.fillRect(u,h*.945,m,w/300); u+=m+w*.05}
  g.restore()
}
const BOW='float wave=clock*7.+air.y, bow=.10*sin(air.y*3.)+air.x*.30*sin(wave);', BEND='\ntransformed.z+=bow*position.x*position.x+air.x*(.042*sin(position.x*6.+wave)+.02*sin(position.y*7.+wave*1.3));'
function paper(count,map,cellW,cellH){                                    // look.x: still a saved post (white, no words picked out yet). look.y: extra light
  const g=new THREE.PlaneGeometry(1,.6,12,4), add=k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(count*2),2); g.setAttribute(k,a); return a}, cell=add('cell'), air=add('air'), look=add('look')
  const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide}),count)
  m.material.onBeforeCompile=s=>{Object.assign(s.uniforms,{clock,sun:{value:SUN},size:{value:new THREE.Vector2(cellW,cellH)}})
    s.vertexShader='attribute vec2 cell,air,look; uniform float clock; uniform vec2 size; varying vec2 vCell,vLook,vCard;\n'+s.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=cell+uv*size; vCell=cell; vLook=look; vCard=uv;')
      .replace('#include <beginnormal_vertex>',BOW+' vec3 objectNormal=normalize(vec3(-2.*bow*position.x-air.x*.25*cos(position.x*6.+wave),-air.x*.14*cos(position.y*7.+wave*1.3),1.));')
      .replace('#include <begin_vertex>','#include <begin_vertex>'+BEND)
    s.fragmentShader='uniform vec3 sun; varying vec2 vCell,vLook,vCard;\n'+s.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=texture2D(map,vCell+vec2(.0012,.0012)).rgb*.92;\nelse if(vCard.y<.19)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72),vLook.x);\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.985,.95)*min(1.,dot(diffuseColor.rgb,vec3(.3,.6,.1))*1.22),vLook.x);')
      .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vLook.y*vec3(1.,.9,.74)+diffuseColor.rgb*vec3(1.,.62,.32)*max(0.,dot(-normal,(viewMatrix*vec4(sun,0.)).xyz))*.42;\n#include <opaque_fragment>')}
  m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide})
  m.customDepthMaterial.onBeforeCompile=s=>{s.uniforms.clock=clock; s.vertexShader='attribute vec2 air; uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',BOW+'\n#include <begin_vertex>'+BEND)}
  m.castShadow=m.receiveShadow=true; m.frustumCulled=false; scene.add(m); return {m,cell,air,look}
}
const SW=4096, SH=21*154, cloud=paper(notes.length,texture(canvas(SW,SH,g=>notes.forEach((n,i)=>face(g,n,i%16*256,(i>>4)*154,256,154)))),1/16,154/SH)
notes.forEach((n,i)=>{cloud.cell.setXY(i,i%16/16,1-((i>>4)+1)*154/SH); cloud.air.setXY(i,0,rnd(0,6.28))})
const HW=680, HH=408                                                       // sharper sheets: one for cards you are reading, one for the card at each stop of the walk
function sheet(cols,rows){const c=canvas(HW*cols,HH*rows,()=>{}), p=paper(cols*rows,texture(c),1/cols,1/rows); p.m.castShadow=false; p.draw=f=>{f(c.getContext('2d')); p.m.material.map.needsUpdate=true}; p.cell.setXY(0,0,1-1/rows); p.write=(i,n)=>{face(c.getContext('2d'),n,i%cols*HW,Math.floor(i/cols)*HH,HW,HH); p.cell.setXY(i,i%cols/cols,1-(Math.floor(i/cols)+1)/rows); p.cell.needsUpdate=p.m.material.map.needsUpdate=true}; return p}
const hand=sheet(3,4), lens=sheet(2,1); hand.m.receiveShadow=false; hand.m.renderOrder=9; hand.m.material.depthTest=hand.m.material.depthWrite=false; hand.m.material.transparent=true; for(let i=0;i<12;i++)hand.look.setXY(i,0,.85)

// ---- desk and lamp ----
const grainy=(base,s)=>texture(canvas(512,512,g=>{g.fillStyle=base; g.fillRect(0,0,512,512); for(let i=0;i<800;i++){const y=rnd(0,512); g.strokeStyle=rnd()<.6?`rgba(20,8,2,${rnd(.04,.22)})`:`rgba(255,190,120,${rnd(.02,.08)})`; g.lineWidth=rnd(.4,2.2); g.beginPath(); for(let x=0;x<=512;x+=32)g.lineTo(x,y+Math.sin(x/81+y*.02)*s); g.stroke()}})), wood=grainy('#5b3218',3)
const dw=tall?2.5:6.2, dd=tall?3.1:2.9, LX=-dw/2+(tall?.36:.42), LZ=DZ-dd/2+.4, LS=tall?.72:.85, deskSkin=picture('desk',deskPic)
const stand=(g,x,y,z,turn=0,shadow=true)=>{g.rotateY(turn).translate(x,y,z); const o=new THREE.Mesh(g,deskSkin); o.castShadow=shadow; const s=new THREE.Mesh(g,shade); s.receiveShadow=true; s.renderOrder=1; scene.add(o); if(shadow)scene.add(s)}
const turned2=(p)=>new THREE.LatheGeometry(p.map(([r,h])=>new THREE.Vector2(r*LS,h*LS)),48)
stand(new THREE.BoxGeometry(dw,.12,dd),0,DY-.06,DZ); stand(new THREE.BoxGeometry(dw-.3,.9,dd-.3),0,DY-.57,DZ)
stand(turned2([[0,0],[.24,0],[.25,.03],[.20,.05],[.07,.10],[.045,.16],[.085,.24],[.10,.32],[.06,.42],[.028,.48],[.028,.74]]),LX,DY,LZ); stand(turned2([[.36,.60],[.355,.61],[.20,1],[.205,1]]),LX,DY,LZ,0,false); stand(new THREE.CircleGeometry(.205*LS,48).rotateX(-Math.PI/2),LX,DY+LS,LZ,0,false)   // the lid carries the far rim of the shade
if(!tall)for(const [w,h,d,turn,y] of [[.62,.13,.86,.06,0],[.56,.10,.80,-.10,.13],[.50,.12,.72,.16,.23]])stand(new THREE.BoxGeometry(w,h,d),dw/2-.44,DY+y+h/2,DZ-.72,turn)

{const l=new THREE.PointLight('#ffa25a',tall?1.5:2.2,5,1); l.position.set(LX*.3,DY+1.3,DZ-.2); scene.add(l)}               // lamplight bounced into the gaps between the papers

// ---- windows: panes and curtains wear the shut picture, and the open one waits behind them ----
const WX=tall?3.84:5.02, WW=1.7, WH=4.4, WY=3.3, moving=new THREE.Group(), panes=[]; let push=0; scene.add(moving)
const worn=(g,x,y,z)=>{const p=g.attributes.position, a=new Float32Array(p.count*3); for(let i=0;i<p.count;i++)a.set([p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z],i*3); g.setAttribute('rest',new THREE.BufferAttribute(a,3)); return g}
for(const s of [-1,1]){
  const hole=new THREE.Mesh(new THREE.PlaneGeometry(WW+1.24,5.8).translate(s*WX,2.9,BACK+.012),picture('hole',wideOpen)); moving.add(hole)
  for(const e of [-1,1]){
    const g=new THREE.PlaneGeometry(WW/2,WH).translate(-e*WW/4,0,0), x=s*WX+e*WW/2, pane=new THREE.Mesh(worn(g,x,WY,BACK+.12),picture('pane')); pane.position.set(x,WY,BACK+.12); pane.side=e; pane.renderOrder=1; panes.push(pane)
    const c=new THREE.PlaneGeometry(.72,5.7,14,26), cx=s*WX+e*(WW/2+.24), drape=new THREE.Mesh(worn(c,cx,2.91,BACK+.33),picture('drape')); drape.position.set(cx,2.91,BACK+.33); drape.frustumCulled=false; moving.add(pane,drape)
  }
}
const gusty=()=>now===GUST||now===DESK&&(T<2.4||T>LASTS[DESK]-1.1)||now===FILE&&T<1.6||now===FLOOR&&T>LASTS[FLOOR]-1.4
function windows(dt){                                                      // they bang open, and ease shut when the wind drops
  const to=gusty()?1:0; push+=((to-gale.value)*(to?55:2.6)-push*(to?5.5:3.2))*dt; gale.value+=push*dt; if(gale.value<0){gale.value=0; push=0}
}
function drawWindows(){
  const g=gale.value; moving.visible=g>.003; for(const p of panes)p.rotation.y=p.side*g*(1.2+.05*Math.sin(live*3.1+p.position.x))
  const dark=1-.9*focus, quiet=clamp((1-web.soft.value)/(1-REST),0,1); glow.setScalar((calm?1:1-.16*Math.min(1,g)*(.5+.5*Math.sin(live*11)*Math.sin(live*4.3)))*(1-DIM*focus)); for(const w of moonlit)w.intensity=(14+26*g)*dark; for(const l of lamps)l.intensity=9*dark; sky.intensity=.62*dark; key.intensity*=dark; moon.intensity*=dark; shade.opacity=.6*(1-.5*quiet)*(1-focus)       // softer shadows in scene 4, so the labels behind the cards can be read
}

// ---- drawers ----
const drawers=Array.from({length:COLS*ROWS},(_,i)=>({w:words[i]||'',i,x:(i%COLS-(COLS-1)/2)*DW,y:BASE+(ROWS-1-Math.floor(i/COLS)+.5)*DH,open:0,busy:0})), slot=Object.fromEntries(drawers.filter(d=>d.w).map(d=>[d.w,d]))
const N=drawers.length, fg=new THREE.BoxGeometry(DW-.07,DH-.06,.05).translate(0,0,.012); fg.setAttribute('rest',new THREE.InstancedBufferAttribute(new Float32Array(drawers.flatMap(d=>[d.x,d.y])),2))
const many=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n); o.frustumCulled=false; scene.add(o); return o}
const fronts=many(fg,picture('drawer'),N), frontShade=many(fg,shade,N), holes=many(new THREE.PlaneGeometry(DW-.05,DH-.04),new THREE.MeshBasicMaterial({color:'#050302'}),N), insides=many(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({map:wood}),N*4)
frontShade.receiveShadow=insides.castShadow=insides.receiveShadow=true; frontShade.renderOrder=1
const label=(g,t,x,y,w,size)=>{g.fillStyle=INK; g.textAlign='center'; do g.font=`700 ${size--}px "Cormorant Garamond"`; while(g.measureText(t).width>w); g.fillText(t,x,y)}
const LW=256, LH=108, ink=new THREE.PlaneGeometry(.535,.226).translate(0,.075,.046); ink.setAttribute('cell',new THREE.InstancedBufferAttribute(new Float32Array(drawers.flatMap(d=>[d.i%5/5,1-(Math.floor(d.i/5)+1)/9])),2))
const names=many(ink,new THREE.MeshBasicMaterial({map:texture(canvas(LW*5,LH*9,g=>drawers.forEach(d=>{if(d.w)label(g,d.w,(d.i%5+.5)*LW,(Math.floor(d.i/5)+.66)*LH,LW-22,62)}))),transparent:true,depthWrite:false,toneMapped:false}),N)
names.material.onBeforeCompile=s=>{s.vertexShader='attribute vec2 cell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=cell+uv*vec2(.2,.111111);')}; names.renderOrder=2; const bright=new THREE.Color(); for(const d of drawers)fronts.setColorAt(d.i,bright.setScalar(1))
const M=new THREE.Matrix4(), NONE=new THREE.Matrix4().makeScale(0,0,0), put=(mesh,i,x,y,z,sx=1,sy=1,sz=1)=>{M.makeScale(sx,sy,sz); M.setPosition(x,y,z); mesh.setMatrixAt(i,M)}
function moveDrawer(d){
  const z=d.open*OUT, on=d.open>.01; opens.value[d.i]=z; for(const m of [fronts,frontShade,names])put(m,d.i,d.x,d.y,z)
  if(on){put(holes,d.i,d.x,d.y,.003); const l=z+.02, c=z-l/2-.02; put(insides,d.i*4,d.x-.44,d.y-.09,c,.03,.34,l); put(insides,d.i*4+1,d.x+.44,d.y-.09,c,.03,.34,l); put(insides,d.i*4+2,d.x,d.y-.25,c,.88,.03,l); put(insides,d.i*4+3,d.x,d.y-.02,z-.03,DW-.09,DH-.09,.03)}
  else{holes.setMatrixAt(d.i,NONE); for(let k=0;k<4;k++)insides.setMatrixAt(d.i*4+k,NONE)}
}

// ---- cards and the places they can be ----
const UP=new THREE.Quaternion(), turned=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z)), order={}
const C=notes.map((n,i)=>{const home=n.shared.length===1?slot[n.shared[0]]:null; if(home)order[home.w]=(order[home.w]||0)+1
  return {n,i,home,kind:home?'in':n.shared.length?'hang':'floor',deep:home?.1+order[home.w]*.03:0,p:V(),q:new THREE.Quaternion(),v:V(),w:V(),s:CW,lit:0,push:V(),spin:0,a:rnd(0,6.28),pace:rnd(.6,1.5),flex:0,place:null,tween:null,queue:[],
    desk:V((rnd()+rnd()-1)*DX,DY+.012+i*.0009,DZ+.1+(rnd()+rnd()-1)*DD),deskA:rnd(-.7,.7),rest:V(rnd(-1,1)*(tall?1.7:4),.02+i*.0003,rnd(.6,tall?3.8:3.2)),restA:rnd(-.9,.9),hang:null,tilt:rnd(-.075,.075)}})
const strung=C.filter(c=>c.kind==='hang')
for(const c of strung){const d=c.n.shared.map(w=>slot[w]), m=k=>d.reduce((a,b)=>a+b[k],0)/d.length; c.mid=[m('x'),m('y')]}
// Free spots between the labels, as seen from where scene 4 stands. Each card takes one near its drawers, so none covers another card or a label.
const CAMZ=DIST-(tall?.3:.8), HX=tall?2.02:W/2+.85, shrink=z=>(CAMZ-z)/(CAMZ-.04), F=shrink(1.12), spots=[]
for(let r=-3;r<ROWS*2;r++){const y=drawers[0].y+.075-r*DH/2, step=r>=0&&r%2===0?DW:(HS+.055)/F, off=step===DW?(COLS%2?.5:0):r&2?.5:0
  for(let k=-14;k<=14;k++){const x=(k+off)*step; if(Math.abs(x*F)<=HX)spots.push([x,y])}}
{const miss=(c,s)=>{const x=(s[0]*F-c.mid[0])*(tall?1.6:1), y=s[1]-c.mid[1]; return x*x+y*y}, free=spots.slice()
  for(const c of strung){let b=0; free.forEach((s,i)=>{if(miss(c,s)<miss(c,free[b]))b=i}); c.spot=free.splice(b,1)[0]}
  for(let k=0;k<12;k++){for(const a of strung)for(const b of strung)if(miss(a,b.spot)+miss(b,a.spot)<miss(a,a.spot)+miss(b,b.spot)-1e-6)[a.spot,b.spot]=[b.spot,a.spot]
    for(const c of strung)free.forEach((s,i)=>{if(miss(c,s)<miss(c,c.spot))[c.spot,free[i]]=[free[i],c.spot]})}
  for(const c of strung){const z=rnd(1.06,1.18), f=shrink(z); c.hang=V(c.spot[0]*f+rnd(-.012,.012),MID+.1+(c.spot[1]-MID-.1)*f+rnd(-.012,.012),z)}}
let live=0, flutter=0
const flat=(q,a)=>q.setFromEuler(E1.set(-Math.PI/2,0,a)), E1=new THREE.Euler()
const PLACE={
  desk:(c,p,q)=>{p.copy(c.desk).add(c.push); p.y+=flutter*.07*Math.abs(Math.sin(live*8+c.i)); flat(q,c.deskA+c.spin); return CW},
  over:(c,p,q)=>{p.set(c.home.x,c.home.y+.44,OUT-c.deep); q.copy(UP); return CW},
  in:(c,p,q)=>{p.set(c.home.x,c.home.y-.05,c.home.open*OUT-c.deep); q.copy(UP); return CW},
  hang:(c,p,q)=>{const a=c.tilt+Math.sin(live*.9+c.i)*.02; p.copy(c.hang); p.x+=Math.sin(a)*HS*.3; q.setFromAxisAngle(T3.set(0,0,1),a); return HS},
  floor:(c,p,q)=>{p.copy(c.rest).add(c.push); flat(q,c.restA+c.spin); return CW}}
const T1=V(), T2=V(), T3=V(), T4=V(), NRM=V(), dq=new THREE.Quaternion(), q2=new THREE.Quaternion(), pointer=new THREE.Vector2(9,9), ray=new THREE.Raycaster(), lean={x:0,y:0}; let wind=0
const send=(c,place,delay=0,dur=1.6,lift=0,vel=null)=>c.queue.push({place,at:live+delay,dur,lift,vel}), halt=c=>{c.queue.length=0}
function blow(c,dt){                                                       // paper slides along its own plane and brakes hard across it
  c.a+=dt*c.pace*.55; const R=tall?1.5:3.3, r=R*(.35+.75*Math.abs(Math.sin(c.pace*7+c.a*.31)))
  T1.set(Math.cos(c.a)*r*1.25,MID+.25+Math.sin(c.a*1.7+c.pace*9)*(tall?2.9:1.75),2.3+Math.sin(c.a)*1.7).sub(c.p).multiplyScalar(1.5).clampLength(0,8)
  T1.x+=-Math.sin(c.a)*1.3+lean.x*3.4; T1.y+=Math.sin(live*1.3+c.p.x*1.1)*.9+lean.y*1.6; T1.z+=Math.cos(c.a)*1.1; T1.sub(c.v)
  NRM.set(0,0,1).applyQuaternion(c.q); const across=T1.dot(NRM); c.v.addScaledVector(NRM,across*dt*3.4).addScaledVector(T1,dt*.95); c.v.y-=dt*.7
  T2.crossVectors(NRM,T1); c.w.addScaledVector(T2,dt*1.5); c.w.multiplyScalar(1-dt*.75)
  if(wind>.02){ray.ray.closestPointToPoint(c.p,T3); const d=T3.distanceTo(c.p); if(d<1.3){T3.subVectors(c.p,T3).normalize(); c.v.addScaledVector(T3,dt*24*wind*(1.3-d)); c.w.addScaledVector(T3,dt*6*wind)}}   // a moving hand makes wind; a still one lets you catch a card
  c.p.addScaledVector(c.v,dt); if(c.p.z>=.62)c.inside=false; else if(c.inside)c.v.z=Math.max(c.v.z,4); else{c.p.z=.62; c.v.z=Math.abs(c.v.z)*.4} if(c.p.z>5.1)c.v.z-=dt*9; if(c.p.y<.12){c.p.y=.12; c.v.y=Math.abs(c.v.y)*.5+.4}
  const s=c.w.length(); if(s>.001)c.q.premultiply(dq.setFromAxisAngle(T3.copy(c.w).divideScalar(s),s*dt)).normalize(); c.flex+=(clamp(c.v.length()*.4,.25,1)-c.flex)*Math.min(1,dt*3); c.s+=(CW-c.s)*Math.min(1,dt*3)
}
function step(c,dt){
  const n=c.queue[0]; if(n&&live>=n.at){c.queue.shift(); c.tween=null
    if(n.place){c.push.set(0,0,0); c.spin=0; c.tween={...n,t:0,p0:c.p.clone(),q0:c.q.clone(),s0:c.s,f0:Math.max(c.flex,.35)}} else{c.inside=c.p.z<.62; c.place=null; c.v.copy(n.vel); c.w.set(rnd(-4,4),rnd(-3,3),rnd(-3,3))}}
  const t=c.tween
  if(t){t.t+=dt/t.dur; const u=ease(t.t), s=PLACE[t.place](c,T1,q2); c.p.lerpVectors(t.p0,T1,u); c.p.y+=Math.sin(u*Math.PI)*t.lift; c.s=mix(t.s0,s,u); c.flex=t.f0*(1-u); c.q.slerpQuaternions(t.q0,q2,ease(u*1.2))
    if(t.place==='floor'){const k=(1-u)*Math.min(1,u*4); c.p.x+=Math.sin(t.t*9+c.i)*.3*k; c.q.premultiply(dq.setFromAxisAngle(T3.set(0,0,1),Math.sin(t.t*9+c.i)*.4*k))}
    if(c.home&&(t.place==='over'||t.place==='in'))c.home.busy=1
    if(t.t>=1){c.place=t.place; c.tween=null}
  } else if(c.place){c.s=PLACE[c.place](c,c.p,c.q); c.flex=c.place==='desk'?flutter*.8:0} else blow(c,dt)
}

// ---- threads: one thin, equal strand from a card to each drawer it belongs in ----
const opens={value:new Float32Array(N)}, web={grow:{value:0},hot:{value:-9},dim:{value:0},soft:{value:1},own:{value:-9},pull:{value:0},trail:{value:Array.from({length:16},()=>new THREE.Vector4(-9,-9,0,0))}}, wires={}
{const pos=[],nor=[],run=[],idx=[], R=.0048, RINGS=14, SIDES=5; let k=0
  for(const c of strung)for(const w of c.n.shared){const d=slot[w], a=V(c.hang.x,c.hang.y+HS*.285,c.hang.z+.003), b=V(d.x,d.y-.15,.125), m=V((a.x+b.x)/2,(a.y+b.y)/2-.16*a.distanceTo(b),(a.z+b.z)/2+.12), curve=new THREE.QuadraticBezierCurve3(a,m,b), late=rnd(), base=pos.length/3; wires[c.i+w]=curve
    for(let i=0;i<=RINGS;i++){const s=i/RINGS, p=curve.getPoint(s), t=curve.getTangent(s), x=V(0,1,0).cross(t).normalize(), y=V().crossVectors(t,x); for(let j=0;j<SIDES;j++){const o=x.clone().multiplyScalar(Math.cos(j/SIDES*6.283)).addScaledVector(y,Math.sin(j/SIDES*6.283)); pos.push(p.x+o.x*R,p.y+o.y*R,p.z+o.z*R); nor.push(o.x,o.y,o.z); run.push(s,c.i,d.i,late); if(i<RINGS){const q=base+i*SIDES+j, r=base+i*SIDES+(j+1)%SIDES; idx.push(q,r,q+SIDES,r,r+SIDES,q+SIDES)}}} k++}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('run',new THREE.Float32BufferAttribute(run,4)); g.setIndex(idx)
  const m=new THREE.MeshLambertMaterial({color:'#c21d2b',emissive:'#5a0810',transparent:true}); m.onBeforeCompile=s=>{Object.assign(s.uniforms,{...web,opens})
    s.vertexShader=`attribute vec4 run; uniform float opens[${N}]; uniform float hot,own,pull; uniform vec4 trail[16]; varying float vOwn; varying vec2 vRun; varying float vHot; varying vec3 vWay;\n`+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*(-.0026-.00035*(modelViewMatrix*vec4(position,1.)).z); transformed.z+=run.x*run.x*opens[int(run.z+.5)]; vRun=run.xw; vOwn=abs(run.y-own)<.5?1.:0.; vHot=abs(run.y-hot)<.5?1.:0.; vWay=vec3(0.); for(int i=0;i<16;i++)if(abs(run.y-trail[i].x)<.5&&abs(run.z-trail[i].y)<.5&&trail[i].z>vWay.y)vWay=vec3(sign(trail[i].w),trail[i].z,abs(trail[i].w)-1.);').replace('#include <project_vertex>',`#include <project_vertex>
  for(int i=0;i<2;i++)if(abs(run.y-trail[i].x)<.5&&abs(run.z-trail[i].y)<.5){vec4 near_=projectionMatrix*(mvPosition+vec4(0.,0.,pull,0.)); gl_Position.z=near_.z/near_.w*gl_Position.w;}   // on the way, the wire being followed shows in front of any card it passes behind`)
    s.fragmentShader='uniform float grow,dim,soft; varying float vOwn; varying vec2 vRun; varying float vHot; varying vec3 vWay;\n'+s.fragmentShader.replace('#include <map_fragment>','if(vOwn>.5||1.-vRun.x>=clamp(grow*1.7-vRun.y*.7,0.,1.))discard;').replace('#include <opaque_fragment>','outgoingLight*=mix(1.,mix(.34,.9,vHot),dim); {float at_=vWay.x>0.?vRun.x:1.-vRun.x, on=vWay.x==0.?0.:1.-smoothstep(vWay.y-.012,vWay.y+.012,at_); vec3 lit=mix(vec3(1.5,.07,.04),vec3(1.15,.40,.004),vWay.z); outgoingLight=mix(outgoingLight,lit*(1.+1.6*exp(-90.*(at_-vWay.y)*(at_-vWay.y))),on);}\ndiffuseColor.a=soft;\n#include <opaque_fragment>')}
  web.mesh=new THREE.Mesh(g,m); web.mesh.frustumCulled=false; web.mesh.renderOrder=2.5; scene.add(web.mesh)}
// The picked card's own threads in scene 4. They move with the card, as thin as all the others, and are drawn under the ink of the labels.
const REST=.5, FADED=.07, mine=(()=>{const R=24, S=5, n=8, g=new THREE.BufferGeometry(), idx=[]
  for(let k=0;k<n;k++)for(let i=0;i<R;i++)for(let j=0;j<S;j++){const q=(k*(R+1)+i)*S+j, r=(k*(R+1)+i)*S+(j+1)%S; idx.push(q,r,q+S,r,r+S,q+S)}
  const pos=new THREE.BufferAttribute(new Float32Array(n*(R+1)*S*3),3), m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(1.25,.03,.02),transparent:true,depthTest:false,depthWrite:false})), bend=new THREE.QuadraticBezierCurve3(), P=V(), t=V(), x=V(), y=V()
  g.setAttribute('position',pos); g.setIndex(idx); m.frustumCulled=false; m.visible=false; m.renderOrder=1.5; scene.add(m)
  return {m,draw(c,from){c.n.shared.slice(0,n).forEach((w,k)=>{const d=slot[w]; bend.v0.copy(from); {const X=from.x-d.x, Y=from.y-d.y-.075, k=1/Math.max(Math.abs(X)/.31,Math.abs(Y)/.155,1); bend.v2.set(d.x+X*k*focus,mix(d.y-.15,d.y+.075+Y*k,focus),mix(.125,.06,focus)+d.open*OUT)}   // from the knob to the edge of the label that faces the card
      bend.v1.addVectors(bend.v0,bend.v2).multiplyScalar(.5); bend.v1.y-=.16*from.distanceTo(bend.v2); bend.v1.z+=.12
      for(let i=0;i<=R;i++){bend.getPoint(i/R,P); bend.getTangent(i/R,t); x.set(0,1,0).cross(t).normalize(); y.crossVectors(t,x); const r=.0022+.00035*P.distanceTo(eye.position); for(let j=0;j<S;j++){const a=j/S*6.283, u=Math.cos(a)*r, v=Math.sin(a)*r; pos.setXYZ((k*(R+1)+i)*S+j,P.x+x.x*u+y.x*v,P.y+x.y*u+y.y*v,P.z+x.z*u+y.z*v)}}})
    g.setDrawRange(0,Math.min(n,c.n.shared.length)*R*S*6); pos.needsUpdate=true; m.material.opacity=mix(REST,1,focus)}}})()
// The wire being followed lights up from card to drawer to card. Gold means it joins two different subjects. Never thicker: only brighter.
const along=(h,x,o)=>x<.46?wires[h.from.i+h.w].getPoint(ease((x-.06)/.4),o):wires[h.to.i+h.w].getPoint(1-ease((x-.46)/.42),o)   // where the light is, x from 0 to 1 through the journey
const spark=new THREE.Sprite(new THREE.SpriteMaterial({map:texture(canvas(64,64,g=>{const e=g.createRadialGradient(32,32,0,32,32,32); e.addColorStop(0,'#fff'); e.addColorStop(.25,'#ffffff88'); e.addColorStop(1,'#fff0'); g.fillStyle=e; g.fillRect(0,0,64,64)})),blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,toneMapped:false})); spark.renderOrder=5; scene.add(spark)
function light(one){
  const list=[]; spark.visible=false; web.pull.value=0
  if(one)for(const w of one.n.shared)list.push([one.i,slot[w].i,1.1,1])
  if(walk&&(now===WALK||now===FLOOR)){
    if(over&&over.word&&slot[over.word])list.push([walk.c.i,slot[over.word].i,1.1,1])
    walk.trail.forEach((h,k)=>{const live_=k===walk.trail.length-1&&walk.left>0&&now===WALK, u=live_?1-walk.left/walk.dur:1, g=h.gold?2:1, a=live_&&u<.46?ease((u-.06)/.4):1.1, b=live_&&u<.88?ease((u-.46)/.42):1.1
      list.push([h.from.i,slot[h.w].i,a,g],[h.to.i,slot[h.w].i,b,-g])
      if(live_&&u>.06&&u<.9){along(h,u,spark.position); spark.visible=true; web.pull.value=.4*ease((u-.06)/.08)*ease((.9-u)/.08); spark.scale.setScalar(.075+.02*Math.sin(live*20)); spark.material.color.set(h.gold?'#ffc45a':'#ff6a52')}})
  }
  web.trail.value.forEach((v,k)=>{const t=list[list.length-1-k]; t?v.set(...t):v.set(-9,-9,0,0)})
}
const tail=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshLambertMaterial({color:'#c21d2b',emissive:'#5a0810'})); tail.visible=false; tail.castShadow=true; scene.add(tail)

// ---- camera: every move starts from wherever the camera is, so no route can jump ----
const rig={p:V(),l:V(),k:1,shot:null}, still=new THREE.PerspectiveCamera(), SHOT={
  desk:DESK_VIEW, room:[V(0,MID+.15,DIST-.05),V(0,MID-(tall?.1:.28),0)], ties:[V(0,MID+.1,DIST-(tall?.3:.8)),V(0,MID-(tall?.1:.22),0)], floor:tall?[V(0,2.5,7.4),V(0,.15,2)]:[V(0,1.8,6.3),V(0,.15,1.6)]}
function shoot([p,l],dur,k=1,via=null){rig.shot={p0:rig.p.clone(),l0:rig.l.clone(),k0:rig.k,p1:p,l1:l,k1:k,via,dur,t:0}; if(!dur){rig.p.copy(p); rig.l.copy(l); rig.k=k; rig.shot=null}}
const curve=(o,a,b,c,t)=>o.copy(a).multiplyScalar((1-t)*(1-t)).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t)
const W1=V()
function track(dt){const s=rig.shot; if(!s)return; s.t=Math.min(1,s.t+dt/s.dur); const x=s.t, u=x*x*x*(x*(x*6-15)+10); if(s.via){curve(rig.p,s.p0,s.via[0],s.p1,u); curve(rig.l,s.l0,s.via[1],s.l1,u)} else{rig.p.lerpVectors(s.p0,s.p1,u); rig.l.lerpVectors(s.l0,s.l1,u)} if(s.wire){const f=ease(x/.24)*ease((1-x)/.3); along(s.wire,x,W1); rig.l.lerp(W1,f); W1.z=Math.max(1.8,W1.z+.95); W1.y-=.05; rig.p.lerp(W1,f)} rig.k=mix(s.k0,s.k1,u); if(x===1)rig.shot=null}

// ---- what is said, and when (seconds into each scene). Scene 5 speaks for itself in caption() ----
const BEATS=[
  [[0,'The wind takes it all back','Every card returns to the heap it came from.'],[4.2,'Years of saved posts','I kept them all and never went back to any of them.'],[12,'Niklas Luhmann had an answer','The sociologist kept a Zettelkasten, or slip-box: one idea on each card, and links instead of folders.']],
  [[0,'Then one night, a gust','Everything lifts off the desk at once.'],[3.6,'A script fetches what I saved','It signs in to Reddit and reads each title, text and top comments.'],[8.4,'It picks the words that stand out','The ones used a lot in this post, and rarely in the others.'],[14,'Shared words become drawers',`The ${words.length} that turn up in the most posts get one each.`]],
  [[0,'Each card looks for its drawer','One shared word, and it goes straight in.']],
  [[0,`${tied} cards belong in more than one drawer`,'A folder would make me choose. Here a card can hang between them all.'],[7.6,'So I only need to remember one word','Any drawer a card is tied to leads back to it.']],
  null,
  [[0,`${loose} cards share none of these words`,'They never found a drawer. Not everything connects.'],[7,'They can wait','A new post that shares a word can still tie one in.']]]

// ---- the story ----
const DESK=0, GUST=1, FILE=2, TIES=3, WALK=4, FLOOR=5, LASTS=[19.5,19.5,8.5,14.5,1e9,14], BACKHOME=7
let now=DESK, T=0, frozen=calm, held=null, next=null, grip=0, near=null, last=null, walk=null, over=null; const log=[]
const gust=c=>V(rnd(-1.4,1.4),rnd(1.4,3.6),rnd(-9,-5)), spill=c=>V(rnd(-1.6,1.6),rnd(1.6,4),c.kind==='in'?rnd(2.5,6):rnd(-.3,2))
function enter(n){
  now=n; T=0; log.push(n+1)
  if(n!==WALK&&n!==FLOOR)walk=null
  if(n===DESK){shoot(SHOT.desk,6.4,.6,[V(0,4.2,DIST-.4),V(0,1.6,DZ-5)]); for(const c of C){halt(c); const d=rnd(0,1.4); send(c,null,d,0,0,spill(c)); send(c,'desk',d+1.1+rnd(0,2),2.1,.9)}}
  if(n===GUST){shoot(SHOT.room,5.2); for(const c of C){halt(c); send(c,null,(1-c.i/C.length)*2.3+rnd(0,.4),0,0,gust(c))}}
  if(n===FILE){shoot(SHOT.room,2); for(const c of C){halt(c); if(c.kind==='in'){const d=rnd(0,4.6); send(c,'over',d,1.5,.3); send(c,'in',d+1.52,.45)} else if(c.kind==='hang')send(c,'hang',rnd(0,4.4),2.1,.25); else send(c,'floor',rnd(0,3.6),3)}}
  if(n===TIES)shoot(SHOT.ties,5)
  if(n===WALK){const c=last||strung.slice().sort((a,b)=>b.n.shared.length-a.n.shared.length)[Math.floor(rnd(0,9))]; last=null; walk={c:null,seen:[],trail:[],hops:0,limit:3,wait:0,by:null,done:false}; stop(c,3.8)}
  if(n===FLOOR){if(walk){const h=walk.c.hang, f=V(clamp(h.x*.3,-.8,.8),.03,2.7), path=new THREE.CatmullRomCurve3([V(h.x,h.y-HS*.29,h.z),V(mix(h.x,f.x,.3),h.y*.5,h.z+.3),V(f.x-.1,.3,2.2),f,V(f.x+.35,.025,2.95),V(f.x+.55,.025,2.6),V(f.x+.2,.025,2.45)]); tail.geometry.dispose(); tail.geometry=new THREE.TubeGeometry(path,90,.006,6); shoot(SHOT.floor,5,1,[V(h.x*.6,1.5,5),f])} else shoot(SHOT.floor,4)}
  offer()
}
const view=c=>{const D=(tall?.86:.82)*K, h=c.hang; return [V(h.x,h.y-.045*K,h.z+D),V(h.x,h.y-.055*K,h.z)]}
const onward=(c,w)=>by[w].map(n=>C[n.i]).filter(o=>o.kind==='hang'&&o!==c&&!walk.seen.includes(o))
function stop(c,dur,word=null){                                            // travel to a card, past the drawer whose word leads there
  const [p,l]=view(c), d=word&&slot[word], from=walk.c; walk.from=from; walk.c=c; walk.by=word; walk.seen.push(c); walk.wait=0; walk.left=walk.dur=dur; walk.gold=!!(word&&from&&from.n.about!==c.n.about); if(word&&from)walk.trail.push({from,to:c,w:word,gold:walk.gold}); log.push(c.n.id)
  shoot([p,l],dur,.13,d?[V(d.x,d.y,1.75),V(d.x,d.y,.1)]:from?[V((from.hang.x+c.hang.x)/2,(from.hang.y+c.hang.y)/2,3.1),V((from.hang.x+c.hang.x)/2,(from.hang.y+c.hang.y)/2,1)]:null)
  if(rig.shot&&word&&from)rig.shot.wire=walk.trail[walk.trail.length-1]                 // the camera rides behind the light
  const k=walk.seen.length%2; lens.write(k,c.n); walk.lens=walk.lens||[]; walk.lens[k]=c
  walk.words=c.n.shared.filter(w=>onward(c,w).length); walk.done=!walk.words.length||walk.hops>=walk.limit; tag(walk.done?[]:walk.words); offer()
}
function follow(w,mine){                                                   // mine: the visitor chose, so the walk goes on longer
  if(!walk||walk.done)return; if(mine){walk.limit=Math.min(7,Math.max(walk.limit,walk.hops+3)); if(!calm)frozen=false}
  const o=onward(walk.c,w), across=mine||walk.trail.some(h=>h.gold)?[]:o.filter(c=>c.n.about!==walk.c.n.about), rich=o.filter(c=>c.n.shared.some(x=>x!==w&&by[x].length>2)), pool=across.length?across:rich.length?rich:o; walk.hops++; const c=pool[Math.floor(rnd(0,pool.length))]; calm?cut(()=>stop(c,0,w)):stop(c,5,w)
}
const wander=()=>{const fresh=walk.words.filter(x=>x!==walk.by), w=fresh.length?fresh:walk.words; return !walk.trail.some(h=>h.gold)&&w.find(x=>onward(walk.c,x).some(c=>c.n.about!==walk.c.n.about))||w[0]}   // nobody chose: prefer a word that leads to another subject
function tell(dt){
  T+=dt; if(now===DESK)flutter=ease((T-LASTS[0]+2)/2); else flutter=Math.max(0,flutter-dt*.5)
  web.grow.value=clamp(web.grow.value+(now>=TIES?dt/3:-dt/.5),0,1)
  if(now===WALK){walk.left-=dt; if(walk.left<=0){walk.wait+=dt; if(walk.done){if(walk.wait>(walk.gold?10:5))enter(FLOOR)} else if(walk.wait>6)follow(wander())}}
  else if(T>LASTS[now])enter((now+1)%6)
}
function settle(n){                                                        // put everything where a scene has it at rest
  rig.shot=null; for(const c of C){halt(c); c.tween=null; c.push.set(0,0,0); c.spin=0; c.place=n===DESK?'desk':n===GUST?null:c.kind; if(!c.place){c.p.set(rnd(-1,1)*(tall?1.6:4),rnd(.4,TOP+1),rnd(.9,4)); c.v.set(0,0,0)} else c.s=PLACE[c.place](c,c.p,c.q)}
  walk=null; now=n; T=n===DESK?BACKHOME+.5:0; flutter=0; gale.value=n===GUST?1:0; push=0; web.grow.value=n>=TIES?1:0; web.soft.value=n===TIES?REST:1; log.push(n+1)
  if(n===WALK){enter(WALK); rig.p.copy(rig.shot.p1); rig.l.copy(rig.shot.l1); rig.k=.13; rig.shot=null; walk.left=0} else shoot([SHOT.desk,SHOT.room,SHOT.room,SHOT.ties,0,SHOT.floor][n],0,n===DESK?.6:1)
  if(n===GUST)for(let i=0;i<150;i++)advance(1/60); T=n===DESK?T:0; offer()
}
function cut(f){const s=gl.domElement.style; s.transition='opacity .25s'; s.opacity=0; setTimeout(()=>{f(); s.opacity=''},270)}   // reduced motion: scenes fade instead of flying
function onwards(){if(held)return close(); if(!calm)return enter((now+1)%6); const b=BEATS[now], more=b&&b.find(x=>x[0]>T); if(more){T=more[0]; return} if(now===WALK&&!walk.done)return follow(wander()); cut(()=>settle((now+1)%6))}

// ---- words to choose from at each stop ----
const OPEN=.3, tags=[], tagSkin={}, tagShape=new THREE.PlaneGeometry(.17*K,.072*K)
function tag(list){for(const t of tags)scene.remove(t); tags.length=0; over=null; const row=tall?2:4, h=walk.c.hang
  list.slice(0,6).forEach((w,i)=>{const skin=tagSkin[w]=tagSkin[w]||new THREE.MeshBasicMaterial({map:texture(canvas(340,144,(g,W,H)=>{g.fillStyle='#b51a27'; g.fillRect(W/2-3,0,6,30); g.shadowColor='#0009'; g.shadowBlur=8; g.fillStyle='#f3e6c4'; g.fillRect(10,26,W-20,H-38); g.shadowBlur=0; g.fillStyle=g.createPattern(grain,'repeat'); g.fillRect(10,26,W-20,H-38); label(g,w,W/2,100,W-50,64)})),transparent:true,depthTest:false,toneMapped:false})
    const m=new THREE.Mesh(tagShape,skin), r=Math.floor(i/row), n=Math.min(row,list.length-r*row); m.renderOrder=6; m.position.set(h.x+(i%row-(n-1)/2)*.178*K,h.y-HS*.3-(.03+r*.066)*K,h.z+.02); m.word=w; m.scale.setScalar(.001); scene.add(m); tags.push(m)})}

// ---- reading: cards come to you from wherever they are ----
const grid=()=>{const c=clamp(Math.floor(innerWidth/185),2,4), r=clamp(Math.floor((innerHeight-(innerHeight<481?120:250))/112),1,tall?4:3); return {n:Math.min(12,c*r),r,c}}
function read(all,word='',page=0){
  if(held){next={all,word,page}; return} const n=grid().n; page%=Math.ceil(all.length/n); held={all,word,page,cards:all.slice(page*n,page*n+n)}; held.lit=!word&&now===TIES&&all[0].kind==='hang'; if(held.lit)held.at=station(all[0]); held.cards.forEach((c,i)=>hand.write(i,c.n)); resize()
  if(!word&&all[0].kind==='hang')last=all[0]; hint(held.lit?`${tap} another card, or elsewhere to put this one back.`:all.length>n?`${tap} the cards for more, or elsewhere to put them back.`:`${tap} anywhere to put ${all.length>1?'them':'it'} back.`)
}
function station(c){                                                       // where a picked card stands in scene 4: near its own place, and clear of the drawers it belongs in
  still.position.copy(rig.p); still.lookAt(rig.l); still.updateMatrixWorld(); still.fov=eye.fov; still.aspect=eye.aspect; still.updateProjectionMatrix()
  const Z=2, tan=eye.userData.y, dist=rig.p.z-Z, hy=tan*dist, hx=hy*eye.aspect, small=innerHeight<481, top=1-2*(small?46:innerWidth<641?136:52)/innerHeight, low=-1+2*(small?74:176)/innerHeight, flat=(x,y,z)=>T1.set(x,y,z).project(still)
  const keep=c.n.shared.map(w=>{const d=slot[w], z=.05+OPEN*OUT, a=flat(d.x-.32,d.y-.22,z).clone(), b=flat(d.x+.32,d.y+.22,z).clone(); return [a.x,a.y,b.x,b.y]}), home=flat(c.hang.x,c.hang.y,c.hang.z).clone(); let best=null
  for(const f of [1,.86,.72,.6]){const w=Math.min(hx*(tall?1.3:.56),hy*(tall?.9:.8))*f, a=w/2/hx, b=w*.3/hy
    for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){const x=mix(-1+a+.02,1-a-.02,i/16), y=mix(low+b,top-b,j/16); let bad=0; for(const k of keep)bad+=Math.max(0,Math.min(x+a,k[2])-Math.max(x-a,k[0]))*Math.max(0,Math.min(y+b,k[3])-Math.max(y-b,k[1])); let near_=0; for(const k of keep)near_+=Math.max(0,.34-Math.hypot(Math.max(0,k[0]-x-a,x-a-k[2])*eye.aspect,Math.max(0,k[1]-y-b,y-b-k[3])))   // leave some thread to look at
      const cost=bad*1e4+near_*9+Math.hypot((x-home.x)*eye.aspect,y-home.y); if(!best||cost<best.cost)best={cost,bad,x,y,w}}
    if(!best.bad)break}
  return {p:V(best.x,best.y,flat(0,rig.l.y,Z).z).unproject(still),w:best.w,bad:best.bad}
}
const close=()=>{if(held){next=next||{}; status()}}, openDrawer=d=>read(by[d.w].map(n=>C[n.i]),d.w)
function showHand(dt){
  hand.m.visible=!!held; mine.m.visible=!!(held&&held.lit); web.own.value=mine.m.visible?held.all[0].i:-9; if(!held)return
  grip=clamp(grip+(next?-dt/.5:dt/.95),0,1); if(grip===0&&next){const n=next; held=null; next=null; hand.m.visible=false; n.all?read(n.all,n.word,n.page):resize(); return}
  const {c,r}=grid(), n=held.cards.length, k=n===1?1:Math.min(c,Math.max(2,Math.ceil(n/Math.min(r,Math.ceil(n/c))))), rows=Math.ceil(n/k), z=.9, gap=.01, hy=eye.userData.y*z, hx=hy*eye.aspect, top=1-2*(innerHeight<481?46:innerWidth<641?104:64)/innerHeight, low=-1+2*(innerHeight<481?74:150)/innerHeight
  const w=Math.min(hx*1.9/k-gap,(hy*(top-low)/rows-gap)/.6,hx*(k===1?1.8:k<3?.98:.5),n===1?.42:.29), h=w*.6
  for(let i=0;i<12;i++){
    if(i>=n){hand.m.setMatrixAt(i,NONE); continue}
    const q=held.cards[i], u=ease(grip*1.6-i*.05), end=Math.floor(i/k)===rows-1?n-k*(rows-1):k
    T1.set((i%k-(end-1)/2)*(w+gap),hy*(top+low)/2+((rows-1)/2-Math.floor(i/k))*(h+gap),-z).applyMatrix4(still.matrixWorld); T3.lerpVectors(q.p,T1,u); T3.y+=Math.sin(u*Math.PI)*.12
    if(held.lit){const v=calm?1:u; T3.lerpVectors(q.p,held.at.p,v); q2.copy(UP).multiply(dq.setFromAxisAngle(NRM.set(0,0,1),Math.sin(q.i*7)*.03)); dq.slerpQuaternions(q.q,q2,v); const s=mix(q.s,held.at.w,v); hand.m.material.opacity=calm?u:1; hand.look.setXY(0,0,mix(.4,1.05,focus)); hand.look.needsUpdate=true; hand.air.setXY(0,(1-v)*.4+.03,q.i); M.compose(T3,dq,T2.setScalar(s)); hand.m.setMatrixAt(0,M); mine.draw(q,T3.add(T1.set(0,s*.285,.003).applyQuaternion(dq))); continue}
    if(!i){hand.m.material.opacity=1; hand.look.setXY(0,0,.85); hand.look.needsUpdate=true}
    q2.copy(still.quaternion).multiply(dq.setFromAxisAngle(NRM.set(0,0,1),Math.sin(q.i*7)*.022)); dq.slerpQuaternions(q.q,q2,u); hand.air.setXY(i,(1-u)*.5+.03,q.i); M.compose(T3,dq,T2.setScalar(mix(q.s,w,u))); hand.m.setMatrixAt(i,M)
  }
  hand.air.needsUpdate=hand.m.instanceMatrix.needsUpdate=true; if(!next)for(const x of held.word?[held.word]:held.all[0].place==='hang'?held.all[0].n.shared:[])slot[x].busy=Math.max(slot[x].busy,held.word?1:held.lit?OPEN:.45)
}

// ---- one card shows how its words are found ----
const heroCard=C[notes.findIndex(n=>n.title.startsWith('Lawyer trying to learn'))], hero=sheet(1,1); let heroAt='', heroU=0
hero.m.receiveShadow=false; hero.m.renderOrder=8; Object.assign(hero.m.material,{depthTest:false,depthWrite:false,transparent:true}); hero.look.setXY(0,0,.85)
function showHero(){
  const [,,pickAt,shareAt]=BEATS[GUST].map(b=>b[0]), end=LASTS[GUST], n=heroCard.n
  heroU=now===GUST&&!held?calm?+(T>=BEATS[GUST][1][0]):ease((T-3.4)/1.5)*(1-ease((T-end+1.4)/1.4)):0; hero.m.visible=heroU>0; if(!heroU)return
  const shown=calm?(T>=pickAt?8:0):clamp(Math.floor((T-pickAt-.5)/.5)+1,0,8), split=T>=shareAt+(calm?0:.6), k=shown+(split?'s':'')
  if(k!==heroAt){heroAt=k; hero.draw(g=>{face(g,{...n,shared:[]},0,0,HW,HH); let x=HW*.06, y=HH*.74; g.font=`600 ${HW*.066}px Caveat`
    n.kw.slice(0,shown).forEach(w=>{const m=g.measureText(w).width; if(x+m>HW*.94){x=HW*.06; y+=HH*.16} const kept=D.concepts.includes(w); g.globalAlpha=split&&!kept?.32:1; g.fillStyle=split&&kept?RED:INK; g.fillText(w,x,y); if(split&&kept)g.fillRect(x,y+HH*.022,m,3); x+=m+HW*.05}); g.globalAlpha=1})}
  const z=.9, hy=eye.userData.y*z, w=Math.min(hy*eye.aspect*1.75,hy*1.15,.44); T1.set(0,hy*.16,-z).applyMatrix4(still.matrixWorld); T3.lerpVectors(heroCard.p,T1,heroU); q2.copy(still.quaternion).multiply(dq.setFromAxisAngle(NRM.set(0,0,1),calm?0:Math.sin(live*.8)*.02)); dq.slerpQuaternions(heroCard.q,q2,heroU)
  hero.air.setXY(0,(1-heroU)*.5+.04,2); M.compose(T3,dq,T2.setScalar(mix(heroCard.s,w,heroU))); hero.m.setMatrixAt(0,M); hero.air.needsUpdate=hero.look.needsUpdate=hero.m.instanceMatrix.needsUpdate=true
}

// ---- words on screen ----
const tap=touch?'Tap':'Click', DO=['Push the heap, or pick up a post.','Push the wind, or catch a card.','Open a drawer to see what is inside.','Pick a hanging card to see what it joins.','Pick a word to follow it.','Pick up a card that never found a place.']
const status=()=>hint(frozen&&!calm?(touch?'Time is frozen. Tap the room to go on.':'Time is frozen. Press Space to go on.'):DO[now]+(calm?` ${tap} the room to go on.`:''))
let said='', timer; function say(a,b){const h=`<strong>${a}</strong>${b}`; if(h===said)return; said=h; const el=$('say'); clearTimeout(timer); el.style.opacity=0; timer=setTimeout(()=>{el.innerHTML=h; el.style.opacity=1},el.innerHTML?260:0)}
function caption(){
  if(held&&!next){const c=held.all[0], s=c.n.shared, m=held.all.length, k=held.cards.length
    if(held.word)return say(held.word,`${m} saved posts share this word.${k<m?` Here are ${k} of them.`:''}`)
    if(now<FILE)return say('One I saved and forgot',`From r/${c.n.sub}.`)
    return s.length>1?say(list(s),s.length===2?'This post belongs in both drawers, so it ties them together.':`This post belongs in all ${s.length} drawers, so it ties them together.`):s.length?say(s[0],'This post has one shared word, so it sits in one drawer.'):say('No shared word','This post has nothing in common with the rest, so it has no drawer.')}
  if(near&&near.key)return say(near.w,`${by[near.w].length} saved posts share this word. Press Enter to read them.`)
  if(now!==WALK){const b=BEATS[now]; let i=b.length-1; while(b[i][0]>T)i--; return say(b[i][1],b[i][2])}
  const w=walk.by, a=walk.from&&walk.from.n.about, b=walk.c.n.about
  if(walk.left>.6&&w)return say(`Following “${w}”`,walk.gold?'to a card about something else.':'to another card that shares it.')
  if(walk.gold&&!(walk.done&&walk.wait>5.5))return say('The wire turns gold between two subjects',`“${w}” ties my ${a} saves to my ${b} saves. No folder would do that.`)
  if(walk.done)return say('The thread runs out here',`${walk.hops} ${walk.hops===1?'word':'words'} led through ${walk.hops+1} posts, with no searching.`)
  w?say(`“${w}” led here`,'Pick a word to go on, or wait and see.'):say('One idea leads to another','Each of these words leads to another card. Pick one.')
}

// ---- time ----
const look={x:0,y:0}, want={x:0,y:0}, speed=+Q.get('speed')||1
function advance(dt){live+=dt; clock.value=live; windows(dt); for(const d of drawers)d.busy=0; if(!held){tell(dt); track(dt)} for(const c of C)step(c,dt)}
function frame(dt){
  wind*=Math.exp(-dt*3); look.x+=(want.x-look.x)*Math.min(1,dt*5); look.y+=(want.y-look.y)*Math.min(1,dt*5); const k0=rig.k*(1-.8*grip), s=calm?0:k0
  still.position.copy(rig.p); still.up.set(0,1,0); still.lookAt(rig.l); still.updateMatrixWorld()
  eye.position.copy(rig.p); eye.position.x+=clamp(-look.x*.55*k0+Math.sin(live*.23)*.1*s,-.6,.6); eye.position.y+=look.y*.3*k0+Math.sin(live*.17)*.05*s; T4.copy(rig.l); T4.x+=look.x*.18*k0; eye.lookAt(T4); eye.updateMatrixWorld(); home.value=1-ease((eye.position.distanceTo(DESK_VIEW[0])-.5)/2)
  ray.setFromCamera(pointer,eye)
  if(!frozen)for(let i=0;i<speed;i++)advance(dt); else{for(const d of drawers)d.busy=0; if(calm)for(const c of C)if(c.place)c.s=PLACE[c.place](c,c.p,c.q)}
  const k=ease((rig.p.z-DIST)/(DZ+2-DIST)), A=KEY.room, B=KEY.desk; key.position.lerpVectors(A[0],B[0],k); key.target.position.lerpVectors(A[1],B[1],k); key.intensity=mix(A[2],B[2],k); moon.intensity=mix(.75,.2,k); const lit=held&&held.lit&&(!next||next.all&&!next.word); focus+=((lit?1:0)-focus)*Math.min(1,dt*(lit?4:6)); if(focus<.002)focus=0; drawWindows(); SUN.copy(key.position).sub(key.target.position).normalize()
  showHand(dt); showHero()
  const spilt=now===DESK&&T<2.4&&!calm, w=walk&&now===WALK; if(w&&walk.by&&walk.left>.4)slot[walk.by].busy=Math.max(slot[walk.by].busy,.35)
  for(const d of drawers){const t=d.busy||(spilt&&d.w?1:d===near&&!held?(d.key?.6:.2):0); d.open+=(t-d.open)*Math.min(1,dt*(t?7:4)); if(d.open<.004&&!t)d.open=0; moveDrawer(d); fronts.setColorAt(d.i,bright.setScalar(held&&held.lit&&held.all[0].n.shared.includes(d.w)?mix(1,1.14/(1-DIM*focus),Math.min(1,focus*1.05)):1))}
  for(const m of [fronts,frontShade,names,holes,insides])m.instanceMatrix.needsUpdate=true; fronts.instanceColor.needsUpdate=true
  const one=held&&!held.word&&!held.lit&&held.all[0].place==='hang'?held.all[0].i:-9; web.hot.value=w?walk.c.i:-9; light(one>=0?C[one]:null); web.dim.value+=((w||one>=0?1:walk&&now===FLOOR?.6:0)-web.dim.value)*Math.min(1,dt*3); {const to=now!==TIES?1:mix(REST,FADED,focus); web.soft.value=web.grow.value<=0?to:web.soft.value+(to-web.soft.value)*Math.min(1,dt*4)} web.mesh.visible=web.grow.value>0
  lens.m.visible=!!(w&&walk.lens)
  C.forEach((c,i)=>{
    const z=w?walk.lens.indexOf(c):-1, post=1-ease((DIST-.6-c.p.z)/3.4), size=c.s*mix(1,1.3,post); c.lit+=((w&&c===walk.c?.5:c===last&&held?.4:0)-c.lit)*Math.min(1,dt*2)
    M.compose(c.p,c.q,T1.setScalar(size)); if(z>=0){lens.m.setMatrixAt(z,M); lens.air.setXY(z,c.flex,cloud.air.getY(i)); lens.look.setXY(z,0,c.lit)}
    cloud.m.setMatrixAt(i,z>=0||held&&held.cards.includes(c)||c===heroCard&&heroU>0?NONE:M); cloud.air.setX(i,c.flex); cloud.look.setXY(i,post,c.lit)})
  if(w)for(let i=0;i<2;i++)if(!walk.lens[i]||held&&held.cards.includes(walk.lens[i]))lens.m.setMatrixAt(i,NONE)
  for(const p of [cloud,lens])p.m.instanceMatrix.needsUpdate=p.air.needsUpdate=p.look.needsUpdate=true
  for(const t of tags){const on=w&&walk.left<.9&&!held&&t.position.distanceTo(walk.c.hang)<.6; t.visible=!!w; t.scale.setScalar(Math.max(.001,t.scale.x+((on?t===over?1.12:1:0)-t.scale.x)*Math.min(1,dt*8)))}
  tail.visible=now===FLOOR&&!!walk; if(tail.visible)tail.geometry.setDrawRange(0,Math.ceil(90*ease(T/3.2))*36)
  caption()
}
function resize(){const a=innerWidth/innerHeight; eye.userData.y=Math.min(clamp(SHAPE.fit/a,SHAPE.low,SHAPE.high),SHAPE.tanY*SHAPE.film*.95/a); eye.fov=2*Math.atan(eye.userData.y)*180/Math.PI; eye.aspect=a; eye.updateProjectionMatrix(); gl.setPixelRatio(held?Math.min(devicePixelRatio,2):ratio); gl.setSize(innerWidth,innerHeight,false)}

// ---- hands ----
const at=e=>pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
const drawerAt=()=>{if(now<GUST||now===WALK)return null; const r=ray.ray, k=(.05-r.origin.z)/r.direction.z, x=r.origin.x+r.direction.x*k, y=r.origin.y+r.direction.y*k; return k>0&&drawers.find(d=>d.w&&Math.abs(x-d.x)<DW/2&&Math.abs(y-d.y)<DH/2)||null}
function pick(slack){                                                           // what is under the finger, with some slack for small cards
  ray.setFromCamera(pointer,eye); if(heroU>.5){hero.m.computeBoundingSphere(); if(ray.intersectObject(hero.m).length)return {card:heroCard}} if(tags.length&&now===WALK){const t=ray.intersectObjects(tags)[0]; if(t)return {word:t.object.word}}
  cloud.m.computeBoundingSphere(); const can=c=>c.place!=='in'&&!(c.tween&&c.tween.place==='in')&&!(now===WALK&&c===walk.c), hit=ray.intersectObject(cloud.m).map(h=>C[h.instanceId]).find(can); if(hit)return {card:hit}
  const d=now===GUST?null:drawerAt(); let best=null, far=slack||(now===GUST?56:now===TIES?30:d?0:touch?34:20); for(const c of C){if(!can(c))continue; T1.copy(c.p).project(eye); if(T1.z>1)continue; const r=Math.hypot((T1.x-pointer.x)*innerWidth/2,(T1.y-pointer.y)*innerHeight/2); if(r<far){far=r; best=c}} return best?{card:best}:d?{drawer:d}:{}
}
const plane=new THREE.Plane(V(0,1,0),0), spot=V(), was=V(); let onPaper=false
function sweep(first,power){                                               // push paper about on the desk, or on the floor
  const kind=now===DESK&&T>5?'desk':now===FLOOR?'floor':null; if(!kind||held||frozen&&!calm)return false; plane.constant=kind==='desk'?-DY-.1:-.02; ray.setFromCamera(pointer,eye); if(!ray.ray.intersectPlane(plane,spot))return false
  if(!first&&was.y===1){const dx=clamp(spot.x-was.x,-.4,.4), dz=clamp(spot.z-was.z,-.4,.4); for(const c of C)if(c.place===kind){const x=c.p.x-spot.x, z=c.p.z-spot.z, f=Math.max(0,1-Math.hypot(x,z)/.55)*power; if(f>0){c.push.x+=dx*f; c.push.z+=dz*f; c.spin+=(x*dz-z*dx)*f*2; const h=kind==='desk'?c.desk:c.rest, mx=kind==='desk'?dw/2-.3:tall?1.8:4.6, z0=kind==='desk'?DZ:2, mz=kind==='desk'?dd/2-.25:1.6; c.push.x=clamp(h.x+c.push.x,-mx,mx)-h.x; c.push.z=clamp(h.z+c.push.z,z0-mz,z0+mz)-h.z}}}
  was.set(spot.x,1,spot.z); return kind==='desk'?Math.abs(spot.x)<dw/2&&Math.abs(spot.z-DZ)<dd/2:spot.z>.3&&spot.z<4.5
}
let drag=null, far=0, down={}
host.addEventListener('pointerdown',e=>{far=0; at(e); down=!held?pick():held.lit&&!next?pick(touch?12:6):{}; was.y=0; onPaper=sweep(true,1); drag={x:e.clientX,y:e.clientY,lx:want.x,ly:want.y}; host.setPointerCapture(e.pointerId); host.classList.add('held')})
host.addEventListener('pointermove',e=>{const ox=pointer.x, oy=pointer.y; at(e); if(ox<5)wind=Math.min(1,wind+Math.hypot(pointer.x-ox,pointer.y-oy)*2.5)
  if(drag){const dx=e.clientX-drag.x, dy=e.clientY-drag.y; far=Math.max(far,Math.hypot(dx,dy)); if(onPaper)sweep(false,1); else{want.x=clamp(drag.lx+dx/innerWidth*2.4,-1,1); want.y=clamp(drag.ly+dy/innerHeight*2.4,-1,1)}}
  else if(e.pointerType==='mouse'){sweep(false,.3); if(!calm){want.x=-pointer.x*.55; want.y=pointer.y*.4} ray.setFromCamera(pointer,eye); near=held?null:drawerAt(); const t=now===WALK&&tags.length?ray.intersectObjects(tags)[0]:null; over=t?t.object:null; host.classList.toggle('over',!!(near||over))}})
const up=e=>{drag=null; host.classList.remove('held'); if(e.pointerType!=='mouse')setTimeout(()=>{if(!drag)pointer.set(9,9)},60)}
host.addEventListener('pointerup',up); host.addEventListener('pointercancel',up); host.addEventListener('pointerleave',()=>{if(!drag){pointer.set(9,9); near=over=null}})
host.addEventListener('click',e=>{if(far>7)return; at(e); near=null
  if(held){if(next)return; ray.setFromCamera(pointer,eye); hand.m.computeBoundingSphere(); if(held.lit&&down.card&&down.card.kind==='hang'&&!ray.intersectObject(hand.m).length)return read([down.card]); held.all.length>held.cards.length&&ray.intersectObject(hand.m).length?next={...held,page:held.page+1}:close(); return}
  if(down.word)follow(down.word,true); else if(down.card&&now===WALK){if(walk.left<=0&&!walk.done){const w=walk.c.n.shared.find(x=>down.card.n.shared.includes(x)); walk.hops++; walk.limit=Math.min(7,walk.hops+3); if(!calm)frozen=false; calm?cut(()=>stop(down.card,0,w)):stop(down.card,5,w)}}
  else if(down.card)read([down.card]); else if(down.drawer)openDrawer(down.drawer); else calm?onwards():freeze(!frozen)})
function freeze(v){frozen=v; status()}

// ---- keyboard and screen readers: real buttons for whatever the scene offers ----
const goOn=document.createElement('button'); goOn.type='button'; goOn.textContent=calm?'Next':'Next scene'; goOn.onclick=onwards; $('drawers').append(goOn); let turnOf=0
function offer(){
  const box=$('drawers'), had=box.contains(document.activeElement)&&document.activeElement!==goOn, add=(t,f,d)=>{const b=document.createElement('button'); b.type='button'; b.textContent=t; b.onclick=()=>held&&(!held.lit||d)?close():f(); if(d){b.onfocus=()=>{near=d; d.key=true}; b.onblur=()=>{d.key=false; if(near===d)near=null}} box.insertBefore(b,goOn); return b}
  for(const d of drawers)d.key=false; if(near)near=null; while(box.firstChild!==goOn)box.removeChild(box.firstChild)
  if(now===WALK&&walk){if(!walk.done)walk.words.forEach(w=>{const b=add(`Follow the word ${w}`,()=>follow(w,true)); b.onfocus=()=>over=tags.find(t=>t.word===w)||null; b.onblur=()=>over=null})}
  else{const pool=now===TIES?strung:now===FLOOR?C.filter(c=>c.kind==='floor'):C; add(['Pick up a post','Catch a card','Read a card','Pick a hanging card',,'Pick up a card'][now],()=>read([pool[turnOf++*37%pool.length]])); if(now===FILE||now===TIES)for(const w of words)add(`Open the drawer ${w}, ${by[w].length} posts`,()=>openDrawer(slot[w]),slot[w])}
  if(had)goOn.focus({preventScroll:true}); status()
}
addEventListener('keydown',e=>{
  const k={ArrowLeft:['x',.25],ArrowRight:['x',-.25],ArrowUp:['y',.25],ArrowDown:['y',-.25]}[e.key], tagName=e.target.tagName
  if(e.key==='Escape')close(); else if(held&&k&&k[0]==='x'){const n=Math.ceil(held.all.length/grid().n); if(!next&&n>1)next={...held,page:held.page+(e.key==='ArrowRight'?1:n-1)}; e.preventDefault()}
  else if(k){want[k[0]]=clamp(want[k[0]]+k[1],-1,1); e.preventDefault()} else if(e.key===' '&&tagName!=='BUTTON'&&tagName!=='A'){held?close():calm?onwards():freeze(!frozen); e.preventDefault()}})
let zero=null; const tilted=e=>{if(e.gamma===null)return; zero=zero||{g:e.gamma,b:e.beta}; const turn=(screen.orientation?.angle??window.orientation??0), side=Math.abs(turn)===90, s=turn===90?1:-1
  const g=side?(e.beta-zero.b)*s:e.gamma-zero.g, b=side?(e.gamma-zero.g)*-s:e.beta-zero.b; lean.x=clamp(g/28,-1,1); lean.y=clamp(-b/34,-1,1); if(!drag&&!calm){want.x=-lean.x*.8; want.y=lean.y*.6}}
if(touch&&window.DeviceOrientationEvent){const listen=()=>addEventListener('deviceorientation',tilted)
  if(DeviceOrientationEvent.requestPermission){$('tilt').hidden=false; $('tilt').onclick=()=>DeviceOrientationEvent.requestPermission().then(a=>{if(a==='granted')listen()}).catch(()=>{}).then(()=>$('tilt').hidden=true)} else listen()}
addEventListener('orientationchange',()=>zero=null)

// ---- go ----
resize(); addEventListener('resize',resize); const wide=!tall; matchMedia('(orientation: portrait)').addEventListener('change',e=>{if(e.matches===wide)location.reload()})
settle(clamp((+Q.get('scene')||1)-1,0,5))
window.story={log,eye,C,rig,stopAt:c=>stop(c,3.6),advance,read,close,freeze,station,still,slot,HS,OPEN,OUT,pick:(x,y)=>{pointer.set(x,y); return pick()},get focus(){return focus},draw:n=>{for(let i=0;i<n;i++)frame(1/60); gl.render(scene,eye); gl.domElement.classList.add('on')},get now(){return now},get T(){return T},get walk(){return walk},get dt(){return beat},get held(){return held},follow,enter,settle,strung,spots,words,tied,loose}   // for the route test only
let lastT=performance.now(), slow=0, beat=0
gl.setAnimationLoop(t=>{const gap=t-lastT, dt=beat=clamp(gap/1000,0,.05); lastT=t; frame(dt); gl.render(scene,eye); gl.domElement.classList.add('on')
  if(gap<200&&!held){slow=gap>38?slow+1:Math.max(0,slow-2); if(slow>45&&ratio>1){ratio=Math.max(1,ratio-.25); slow=0; resize()}}})
}
