// Procedural SVG illustrations (original, generated in the browser; no external assets).
function rng(seed){let s=seed>>>0;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296}
function bouquet(seed,pal){const r=rng(seed);let p='';
  p+=`<rect width="300" height="300" fill="${pal.bg}"/>`;
  p+=`<path d="M150 290 L120 170 L180 170 Z" fill="${pal.wrap}" opacity=".9"/>`;
  for(let i=0;i<7;i++){const x=150+(r()-.5)*60;p+=`<path d="M150 230 Q${x} 180 ${x+(r()-.5)*40} ${110+r()*30}" stroke="#4e7a3a" stroke-width="4" fill="none"/>`}
  for(let i=0;i<5;i++){const x=95+r()*110,y=95+r()*60;p+=`<ellipse cx="${x}" cy="${y}" rx="22" ry="10" fill="#6c9a4f" transform="rotate(${r()*180} ${x} ${y})"/>`}
  for(let i=0;i<9;i++){const x=90+r()*120,y=70+r()*80,c=pal.fl[i%pal.fl.length],R=16+r()*14;
    for(let k=0;k<6;k++){const a=k*Math.PI/3+r();p+=`<circle cx="${x+Math.cos(a)*R*.55}" cy="${y+Math.sin(a)*R*.55}" r="${R*.55}" fill="${c}" opacity=".92"/>`}
    p+=`<circle cx="${x}" cy="${y}" r="${R*.35}" fill="${pal.core}"/>`}
  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">${p}</svg>`}
function homeItem(kind,c){const bg=c.bg;let s=`<rect width="300" height="300" fill="${bg}"/><rect y="230" width="300" height="70" fill="${c.floor}"/>`;
  if(kind==='mug')s+=`<rect x="95" y="120" width="100" height="110" rx="18" fill="${c.main}"/><path d="M195 145 q45 0 45 35 q0 35 -45 35" stroke="${c.main}" stroke-width="16" fill="none"/><path d="M120 100 q10 -20 0 -40 M150 100 q10 -20 0 -40" stroke="#cbbfae" stroke-width="5" fill="none"/>`;
  if(kind==='lamp')s+=`<path d="M100 90 L200 90 L225 160 L75 160 Z" fill="${c.main}"/><rect x="145" y="160" width="10" height="70" fill="#8a7d6b"/><rect x="110" y="225" width="80" height="12" rx="6" fill="#5b5146"/>`;
  if(kind==='vase')s+=`<path d="M125 100 q-35 60 -10 130 h70 q25 -70 -10 -130 Z" fill="${c.main}"/><path d="M150 100 q-10 -40 -30 -60 M150 100 q10 -50 35 -70" stroke="#7f8f5a" stroke-width="5" fill="none"/>`;
  if(kind==='pillow')s+=`<rect x="70" y="120" width="160" height="110" rx="36" fill="${c.main}"/><path d="M90 175 h120" stroke="rgba(255,255,255,.5)" stroke-width="4" stroke-dasharray="8 8"/>`;
  if(kind==='plaid')s+=`<rect x="60" y="130" width="180" height="100" rx="14" fill="${c.main}"/>`+[0,1,2,3].map(i=>`<rect x="${75+i*42}" y="130" width="12" height="100" fill="rgba(255,255,255,.35)"/>`).join('');
  if(kind==='candle')s+=`<rect x="115" y="130" width="70" height="100" rx="10" fill="${c.main}"/><path d="M150 130 v-18" stroke="#333" stroke-width="3"/><path d="M150 85 q12 15 0 28 q-12 -13 0 -28" fill="#ffb02e"/>`;
  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">${s}</svg>`}
function bake(kind){let s=`<rect width="300" height="300" fill="#f3e3cf"/><ellipse cx="150" cy="235" rx="120" ry="22" fill="#e2c9a8"/>`;
  if(kind==='bread')s+=`<ellipse cx="150" cy="185" rx="110" ry="55" fill="#c98a45"/>`+[0,1,2].map(i=>`<path d="M${95+i*45} 160 q20 20 40 0" stroke="#f1d2a3" stroke-width="7" fill="none"/>`).join('');
  if(kind==='croissant')s+=`<path d="M50 200 Q150 60 250 200 Q205 175 150 178 Q95 175 50 200 Z" fill="#d79a4d"/>`+[0,1,2,3].map(i=>`<path d="M${95+i*35} 140 q8 30 0 50" stroke="#b6732f" stroke-width="5" fill="none"/>`).join('');
  if(kind==='cake')s+=`<rect x="80" y="140" width="140" height="80" rx="10" fill="#f6d1d8"/><rect x="80" y="170" width="140" height="10" fill="#b5476a"/><path d="M80 140 q35 -30 70 0 q35 -30 70 0" fill="#fff"/><circle cx="150" cy="112" r="12" fill="#d22f4b"/>`;
  if(kind==='bun')s+=[0,1,2].map(i=>`<circle cx="${95+i*55}" cy="190" r="40" fill="#e0a560"/><circle cx="${95+i*55}" cy="182" r="10" fill="#7b3f1c"/>`).join('');
  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">${s}</svg>`}
function tooth(c){return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M30 18 q20 -10 40 0 q15 10 8 35 q-5 20 -10 37 q-4 6 -8 -4 q-4 -16 -10 -16 q-6 0 -10 16 q-4 10 -8 4 q-5 -17 -10 -37 q-7 -25 8 -35 Z" fill="#fff" stroke="${c}" stroke-width="4"/></svg>`}
function tapAt(x,y){let t=document.getElementById('__tap');if(!t){t=document.createElement('div');t.id='__tap';document.body.appendChild(t)}t.style.left=x+'px';t.style.top=y+'px';t.style.display='block'}
function tapOff(){const t=document.getElementById('__tap');if(t)t.style.display='none'}
function toast(msg){const t=document.querySelector('.toast');t.textContent=msg;t.classList.add('on')}
