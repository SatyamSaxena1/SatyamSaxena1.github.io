// Route test. In the page's console: await (await import('./check.js')).default(['idle','first','last','random','hurry','detour'])
// Plays whole loops without drawing them. Fails if the camera or a card jumps, or a loop does not come back to the heap it started from.
export default function(routes){
  const s=window.story, out=[]; s.freeze(true); const dt=1/60, home=s.C.map(c=>c.desk.clone())
  for(const route of routes){
    s.enter(0); for(let i=0;i<8.5*60;i++)s.advance(dt)                    // settle on the desk first
    s.log.length=0; const p=s.rig.p.clone(), l=s.rig.l.clone(), was=s.C.map(c=>c.p.clone()); let cam=0, turn=0, paper=0, where='', low=9, t=0, hops=0, seen=[0]
    const dir=s.rig.l.clone().sub(p).normalize(), d2=dir.clone()
    do{
      if(s.now===4&&s.walk){const w=s.walk, n=w.words.length, go=x=>{hops++; s.follow(x,true)}
        if(!w.done&&w.left<=0&&w.wait>.5){if(route==='first')go(w.words[0]); if(route==='last')go(w.words[n-1]); if(route==='random')go(w.words[Math.floor(Math.random()*n)])}
        if(route==='hurry'&&!w.done&&w.left<2&&w.left>1.9)go(w.words[n>>1])   // chooses again before arriving
        if(route==='detour'&&!w.done&&w.wait>1&&hops<3){hops++; w.hops++; /* straight to a card that may share no word */ s.stopAt(s.strung[(hops*41)%s.strung.length])}}
      s.advance(dt); t+=dt; if(seen[seen.length-1]!==s.now)seen.push(s.now)
      const v=s.rig.p.distanceTo(p); if(v>cam){cam=v; where='scene '+(s.now+1)} p.copy(s.rig.p); d2.copy(s.rig.l).sub(p).normalize(); turn=Math.max(turn,d2.angleTo(dir)); dir.copy(d2); low=Math.min(low,p.y)
      s.C.forEach((c,i)=>{paper=Math.max(paper,c.p.distanceTo(was[i])); was[i].copy(c.p)})
    }while(!(s.now===0&&s.T>8.5&&seen.length>2)&&t<240)
    const lost=Math.max(...s.C.map((c,i)=>c.p.distanceTo(home[i]))), ok=cam<.2&&turn<.05&&paper<.6&&lost<.01&&t<240&&seen.join('')==='0123450'
    out.push({route,ok,seconds:Math.round(t),scenes:seen.map(x=>x+1).join('>'),stops:s.log.filter(x=>typeof x==='string').join(' '),fastestCameraStep:+cam.toFixed(3)+' in '+where,sharpestTurn:+(turn*57.3).toFixed(2)+' deg',fastestCard:+paper.toFixed(3),lowestCamera:+low.toFixed(2),lost:+lost.toFixed(4)})
  }
  s.freeze(false); return out
}
// Scene 4: await (await import('./check.js')).ties(). Fails if a picked card, or any other hanging card, covers the label of a drawer the picked card belongs in.
export function ties(){
  const s=window.story, V=s.rig.p.constructor, v=new V(), hit=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
  s.freeze(true); s.settle(3); s.station(s.strung[0]); const box=(x,y,z,w,h)=>{const a=v.set(x-w/2,y-h/2,z).project(s.still).clone(), b=v.set(x+w/2,y+h/2,z).project(s.still); return [a.x,a.y,b.x,b.y]}
  const covered=[], hidden=[], sizes=[]
  for(const c of s.strung){const at=s.station(c), card=box(at.p.x,at.p.y,at.p.z,at.w,at.w*.6); sizes.push(Math.round((card[2]-card[0])*innerWidth/2)); if(card[0]<-1||card[2]>1||card[1]<-1||card[3]>1)covered.push(c.n.title+' (off screen)')
    for(const w of c.n.shared){const d=s.slot[w], l=box(d.x,d.y+.075,.046+s.OPEN*s.OUT,.4,.13), area=(l[2]-l[0])*(l[3]-l[1]); if(hit(l,card)>0)covered.push(c.n.title+' / '+w); for(const o of s.strung)if(o!==c&&hit(l,box(o.hang.x,o.hang.y,o.hang.z,s.HS,s.HS*.6))>area*.12)hidden.push(w)}}
  return {ok:!covered.length&&!hidden.length,cards:s.strung.length,covered,hidden:[...new Set(hidden)],smallest:Math.min(...sizes)+' px',largest:Math.max(...sizes)+' px',mostDrawers:Math.max(...s.strung.map(c=>c.n.shared.length))}
}
