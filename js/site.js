(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;
/* ---------- settings (persisted, all optional) ---------- */
const canVibrate='vibrate' in navigator;
const defaults={motion:matchMedia('(prefers-reduced-motion:reduce)').matches?'reduced':'full',haptics:'on',sound:'off',cursor:'on'};
let S={...defaults};
try{Object.assign(S,JSON.parse(localStorage.getItem('sss-settings')||'{}'))}catch(e){}
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
function apply(){
  root.classList.toggle('reduced',S.motion==='reduced');
  root.classList.toggle('cur-on',S.cursor==='on'&&fine);
  $$('[data-s]').forEach(el=>el.value=S[el.dataset.s]);
  try{localStorage.setItem('sss-settings',JSON.stringify(S))}catch(e){}
}
$$('[data-s]').forEach(el=>el.addEventListener('change',()=>{S[el.dataset.s]=el.value;apply();haptic('light')}));
if(!canVibrate)$('#hapticNote').textContent='This device doesn’t support vibration, so you’ll see visual feedback instead.';
apply();
const setBtn=$('#setBtn'),panel=$('#settings');
setBtn.addEventListener('click',()=>{panel.hidden=!panel.hidden;setBtn.setAttribute('aria-expanded',!panel.hidden)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;setBtn.focus()}});
/* ---------- haptics: only on deliberate actions, never on hover ---------- */
const pat={light:10,medium:25,success:[15,40,15],error:[40,30,40]};
function haptic(k){if(canVibrate&&S.haptics==='on')try{navigator.vibrate(pat[k])}catch(e){}}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-haptic]');if(t)haptic(t.dataset.haptic);
  const b=e.target.closest('.btn');if(b&&S.motion==='full'){ // visual ripple fallback
    const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,s=document.createElement('span');
    s.className='ripple';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
    b.append(s);setTimeout(()=>s.remove(),650);
  }
});
/* ---------- nav ---------- */
const menu=$('#menu'),mb=$('#menuBtn');
mb.addEventListener('click',()=>{const o=menu.classList.toggle('open');mb.setAttribute('aria-expanded',o);mb.textContent=o?'Close':'Menu';haptic('light')});
$$('#menu a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');mb.setAttribute('aria-expanded',false);mb.textContent='Menu';haptic('light')}));
const links=$$('#menu a');
$$('main section').forEach(s=>new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(l=>l.classList.toggle('on',l.hash==='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'}).observe(s));
const prog=$('#progress');
addEventListener('scroll',()=>{prog.style.transform=`scaleX(${scrollY/(root.scrollHeight-innerHeight)||0})`},{passive:true});
$('#yr').textContent=new Date().getFullYear();
/* ---------- tabs ---------- */
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>{
  $$('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));
  $$('.panel').forEach(p=>p.hidden=p.id!==b.dataset.p);haptic('light');
}));
/* ---------- filters ---------- */
function filters(el,cats,cb){
  el.innerHTML='';['All',...cats].forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=c;b.setAttribute('aria-pressed',i===0);
    b.onclick=()=>{$$('button',el).forEach(x=>x.setAttribute('aria-pressed',x===b));cb(i?c:null);haptic('light')};el.append(b)});
}
/* ---------- photography (photos/photos.json) ---------- */
let photos=[],shown=[],cur=0;
Promise.resolve(window.PHOTOS||[]).then(list=>{
  photos=list.sort((a,b)=>(a.order??999)-(b.order??999));
  const used=[...new Set(photos.map(p=>p.category))];
  if(used.length>1)filters($('#photoFilters'),used,drawPhotos);drawPhotos(null);
});
function drawPhotos(c){
  const g=$('#photoGrid');g.innerHTML='';shown=photos.filter(p=>!c||p.category===c);
  if(!shown.length){g.innerHTML='<p class="empty">Photographs will appear here. Add yours to photos/photos.json — see README.</p>';return}
  shown.forEach((p,i)=>{const b=document.createElement('button');b.className='ph-item';b.type='button';b.dataset.cursor='Open';b.dataset.haptic='medium';b.setAttribute('aria-label','Open '+p.title);
    b.innerHTML=`<img src="${p.thumb||p.web}" alt="${p.alt||p.title}" loading="lazy" width="${p.w||''}" height="${p.h||''}">`;
    const im=$('img',b);im.onload=()=>im.classList.add('in');if(im.complete)im.classList.add('in');
    b.onclick=()=>openLb(i);g.append(b)});
}
const lb=$('#lb'),li=$('#lbImg');let last;
function openLb(i){last=document.activeElement;lb.hidden=false;document.body.style.overflow='hidden';show(i);$('#lbClose').focus()}
function closeLb(){lb.hidden=true;document.body.style.overflow='';last&&last.focus()}
function show(i){cur=(i+shown.length)%shown.length;const p=shown[cur];li.classList.remove('z');li.src=p.web;li.alt=p.alt||p.title;
  const m=[p.category,p.date,p.location,p.camera,p.lens,p.exif].filter(Boolean).join(' · '); // only fields the photographer supplied
  $('#lbCap').innerHTML=`<strong>${p.title}</strong>${p.description?'<br>'+p.description:''}${m?'<br><small>'+m+'</small>':''}`}
$('#lbClose').onclick=closeLb;$('#lbPrev').onclick=()=>show(cur-1);$('#lbNext').onclick=()=>show(cur+1);li.onclick=()=>li.classList.toggle('z');
addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1);
  if(e.key==='Tab'){const f=$$('button',lb);const a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&a===f.at(-1)){e.preventDefault();f[0].focus()}}});
let sx=0;lb.addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});
lb.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>60)show(cur+(d<0?1:-1))});
/* ---------- tilt, magnetic, cursor (pointer devices only) ---------- */
function tilt(els){if(!fine)return;els.forEach(c=>{
  c.addEventListener('pointermove',e=>{if(S.motion!=='full')return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    c.style.transform=`perspective(900px) rotateX(${(.5-y)*6}deg) rotateY(${(x-.5)*6}deg)`;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')});
  c.addEventListener('pointerleave',()=>c.style.transform='')})}
if(fine){
  $$('.btn,.mail').forEach(b=>{b.addEventListener('pointermove',e=>{if(S.motion!=='full')return;const r=b.getBoundingClientRect();
    b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.2}px,${(e.clientY-r.top-r.height/2)*.3}px)`});b.addEventListener('pointerleave',()=>b.style.transform='')});
  const c=$('#cursor'),d=$('span',c);let x=0,y=0,tx=0,ty=0;
  addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY},{passive:true});
  (function loop(){x+=(tx-x)*.2;y+=(ty-y)*.2;c.style.transform=`translate(${x}px,${y}px)`;requestAnimationFrame(loop)})();
  document.addEventListener('pointerover',e=>{const t=e.target.closest('[data-cursor]');c.classList.toggle('lbl',!!t);d.textContent=t?t.dataset.cursor:''});
}
/* ---------- 3D hero (Three.js loaded only when it can run) ---------- */
const cv=$('#hero3d');
function fallback(){cv.replaceWith(Object.assign(document.createElement('div'),{className:'hero-fb',ariaHidden:'true'}));
  const s=document.createElement('style');s.textContent='.hero-fb{position:absolute;right:8%;top:18%;width:min(38vw,26rem);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff,#8a8d94 35%,#1b1d22 70%);box-shadow:0 0 80px rgba(79,163,247,.3)}';document.head.append(s)}
function gl(){try{return !!document.createElement('canvas').getContext('webgl')}catch(e){return false}}
if(!gl()||(navigator.deviceMemory&&navigator.deviceMemory<2)||navigator.connection?.saveData){fallback()}
else{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onerror=fallback;s.onload=hero3d;document.head.append(s)}
function hero3d(){
  const T=window.THREE,r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,50);cam.position.z=7;
  const faces=[0,1,2,3,4,5].map(i=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,128,128);
    g.addColorStop(0,'#050506');g.addColorStop(.45,i%2?'#d9dadf':'#2a2c33');g.addColorStop(.55,'#4fa3f7');g.addColorStop(1,'#08090b');x.fillStyle=g;x.fillRect(0,0,128,128);x.fillStyle='#fff';x.fillRect(20+i*12,0,10,128);return c});
  const env=new T.CubeTexture(faces);env.needsUpdate=true;
  const m=new T.Mesh(new T.TorusKnotGeometry(1.2,.42,220,32),new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.12,envMap:env,envMapIntensity:1.4}));
  const grp=new T.Group();grp.add(m);sc.add(grp,new T.AmbientLight(0xffffff,.4));const l=new T.PointLight(0x4fa3f7,2,20);l.position.set(3,2,4);sc.add(l);
  let px=0,py=0,sy=0,run=true;
  addEventListener('pointermove',e=>{px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5},{passive:true});
  addEventListener('scroll',()=>sy=scrollY,{passive:true});
  function size(){const w=cv.clientWidth,h=cv.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();grp.position.set(w>700?2.2:0,w>700?0:1.6,0);grp.scale.setScalar(w>700?1:.8)}
  size();addEventListener('resize',size);
  new IntersectionObserver(e=>run=e[0].isIntersecting).observe(cv);
  let t=0;(function f(){requestAnimationFrame(f);if(!run)return;const full=S.motion==='full';t+=full?.005:0;
    grp.rotation.y+=((px*1.2+t)-grp.rotation.y)*.06;grp.rotation.x+=((py*.8+sy*.001)-grp.rotation.x)*.06;
    l.position.x=px*8;r.render(sc,cam)})();
}
})();
