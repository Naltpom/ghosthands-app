function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
const LIMBS=['#22D3EE','#FBBF24','#A78BFA','#FB7185']
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`}
/** Un faisceau blanc ou teinté, projecteur en 0,0, vers le bas. */
function beam(c,col){const l=640;c.save();c.globalCompositeOperation='lighter'
  for(const [w0,w1,a,bl] of [[6,64,.2,16],[3,34,.26,8],[1,9,.3,3]]){const q=c.createLinearGradient(0,0,0,l);q.addColorStop(0,rgba(col,a*1.3));q.addColorStop(.45,rgba(col,a*.6));q.addColorStop(1,rgba(col,a*.38));c.fillStyle=q;c.filter=`blur(${bl*2}px)`;c.beginPath();c.moveTo(-w0,0);c.lineTo(w0,0);c.lineTo(w1,l);c.lineTo(-w1,l);c.fill()}
  c.restore()}
function draw(c,W,H,total,part='all',out=[]){
  const r=rng(7), hz=H*.5, me={x:W*.5,y:H*.665}
  let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#070A14');g.addColorStop(.42,'#141A38');g.addColorStop(.52,'#2A2350');g.addColorStop(.62,'#0E1124');g.addColorStop(1,'#04060B')
  c.fillStyle=g;c.fillRect(0,0,W,H)
  const halo=(x,y,R,col,a,sx=1)=>{c.save();c.translate(x,y);c.scale(sx,1);const q=c.createRadialGradient(0,0,0,0,0,R);q.addColorStop(0,rgba(col,a));q.addColorStop(.4,rgba(col,a*.35));q.addColorStop(1,rgba(col,0));c.fillStyle=q;c.beginPath();c.arc(0,0,R,0,7);c.fill();c.restore()}
  c.globalCompositeOperation='lighter'
  halo(W*.5,hz,W*.5,'#5B4BD6',.35,1.9)
  const beams=()=>[-.1,.27,.73,1.1].forEach((fx,i)=>{const x=W*fx,y=-H*.05;c.save();c.translate(x,y);c.rotate(Math.atan2(x-me.x,me.y-y));beam(c,LIMBS[i]);c.restore()})
  if(part==='all')beams()
  // sol opaque : rien ne traverse entre les silhouettes
  c.globalCompositeOperation='source-over'
  g=c.createLinearGradient(0,hz-6,0,H*.76);g.addColorStop(0,'rgba(46,41,85,0)');g.addColorStop(.03,'#2A264F');g.addColorStop(.3,'#17162E');g.addColorStop(1,'#06070F');c.fillStyle=g;c.fillRect(0,hz-6,W,H)
  const ROWS=22
  const person=(x,y,s,d,k)=>{
    const L=Math.pow(1-d,1.6),col=`rgb(${Math.round(6+L*40)},${Math.round(7+L*34)},${Math.round(15+L*70)})`
    c.globalCompositeOperation='source-over';c.fillStyle=col;c.strokeStyle=col
    c.beginPath();c.ellipse(x,y,s*.3,s*.38,0,0,7);c.fill()
    c.beginPath();c.ellipse(x,y+s*1.05,s*.7,s*.72,0,0,7);c.fill()
  }
  const arm=(x,y,s,d,side)=>{const L=Math.pow(1-d,1.6);c.globalCompositeOperation='source-over';c.strokeStyle=`rgb(${Math.round(6+L*40)},${Math.round(7+L*34)},${Math.round(15+L*70)})`;c.lineWidth=s*.24;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x+side*s*.55,y+s*.8);c.lineTo(x+side*s*.66,y-s*.05);c.lineTo(x+side*s*.5,y-s*.85);c.stroke()
    return {x:x+side*s*.5,y:y-s*1.05}}
  const glow=(x,y,q,col,k=.5)=>{c.globalCompositeOperation='lighter';halo(x,y,q*8,col,k);halo(x,y,q*2.6,'#FFFFFF',.75);c.fillStyle='#fff';c.beginPath();c.arc(x,y,q*.75,0,7);c.fill()}
  const fade=()=>{
  c.globalCompositeOperation='source-over'
  g=c.createLinearGradient(0,H*.74,0,H);g.addColorStop(0,'rgba(4,6,11,0)');g.addColorStop(.55,'rgba(4,6,11,.86)');g.addColorStop(1,'rgba(4,6,11,1)');c.fillStyle=g;c.fillRect(0,H*.74,W,H*.26)
  }
  const people=[]
  for(let i=0;i<ROWS;i++){const d=i/(ROWS-1),y=hz+6+Math.pow(d,1.9)*(H*.44),s=4+Math.pow(d,1.7)*58,step=s*1.3,n=Math.ceil(W/step)+2
    for(let k=0;k<n;k++)people.push({x:(k-.6+(i%2)*.5+(r()-.5)*.5)*step,y:y+(r()-.5)*s*.4,s:s*(.88+r()*.24),d,i,k:r(),side:r()<.5?-1:1})}
  const free=people.filter(p=>p.y<=me.y+34&&p.x>4&&p.x<W-4&&Math.hypot(p.x-me.x,p.y-me.y)>60).sort((a,b)=>a.k-b.k)
  const lit=new Set(free.slice(0,Math.min(total-1,Math.round(free.length*.95))))
  const lights=new Map()
  const meRow=people.findIndex(p=>p.y>me.y+34)
  const flare=()=>{c.globalCompositeOperation='lighter';halo(me.x,me.y,120,'#FFE2B0',.5);halo(me.x,me.y,46,'#FFF6E5',.85);halo(me.x,me.y,170,'#FFF1D6',.35,1.5);halo(me.x,me.y,200,'#FFF6E5',.55,.02);c.save();c.translate(me.x,me.y);c.scale(1,.016);c.translate(-me.x,-me.y);halo(me.x,me.y,190,'#FFF6E5',.9);c.restore();c.fillStyle='#fff';c.beginPath();c.arc(me.x,me.y,5.5,0,7);c.fill()}
  const mine=()=>{const s=32;person(me.x+4,me.y+s*1.1,s,.55,0);arm(me.x+20,me.y+s*.95,s,.55,-1);if(part==='all')flare()}
  if(part.startsWith('front'))c.clearRect(0,0,W,H)
  people.forEach((p,i)=>{
    if(part.startsWith('front')?i<meRow||i%2!==+part[5]:part!=='all'&&i>=meRow)return
    if(i===meRow&&!part.startsWith('front'))mine()
    person(p.x,p.y,p.s,p.d)
    if(lit.has(p)){const h=arm(p.x,p.y,p.s,p.d,p.side),q=.55+p.s*.05,ci=p.k*97%1<.14?Math.floor(p.k*991)%4:4;lights.set(p,[h.x,h.y,q,ci]);if(part==='all')glow(h.x,h.y,q,[...LIMBS,'#FFDFAE'][ci],.42)}
    else if(p.d>.6&&p.k>.72)arm(p.x,p.y,p.s,p.d,p.side)
  })
  free.forEach(p=>lights.has(p)&&out.push(lights.get(p).map(v=>+v.toFixed(1))))
  if(part==='flare'){c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,W,H);flare();return}
  if(part.startsWith('front'))return
  // brume à l'horizon : la salle continue
  c.globalCompositeOperation='lighter';halo(W*.5,hz+6,W*.42,'#6A57E8',.3,2);
  if(part==='all')fade()
}
