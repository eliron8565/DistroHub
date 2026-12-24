/* OSPulse live homepage construction — build the real page, never a separate intro. */
(() => {
  'use strict';
  const root=document.documentElement;
  const normal=()=>root.classList.remove('osp-prebuild');
  const motionOff=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Direct entry to Home always plays the signature cursor build. Navigating
  // back inside the SPA does not rerun this module, so it stays lightweight.
  if(motionOff || (location.hash && location.hash!=='#home') || !Element.prototype.animate){
    normal();return;
  }

  const specs=[
    ['.site-header','NAVIGATION'],
    ['#home .hero-copy h1','HEADLINE'],
    ['#home .hero-copy>p','DESCRIPTION'],
    ['#home .hero-actions','BUTTONS'],
    ['#home .boot','BOOT MENU'],
    ['#home .hero-metrics','METRICS'],
    ['#home .family-card:nth-child(1)','LINUX'],
    ['#home .family-card:nth-child(2)','GAMING'],
    ['#home .family-card:nth-child(3)','BSD'],
    ['#home .family-card:nth-child(4)','MOBILE'],
    ['#home .family-card:nth-child(5)','ALTERNATIVE'],
    ['#home .family-card:nth-child(6)','MEDIA'],
    ['#home .feature-strip>div:nth-child(1)','SOURCES'],
    ['#home .feature-strip>div:nth-child(2)','SPEED'],
    ['#home .feature-strip>div:nth-child(3)','PRIVACY']
  ];
  const items=specs.map(([selector,label])=>({el:document.querySelector(selector),label})).filter(x=>x.el);
  if(items.length<6){normal();return;}

  const css=document.createElement('style');
  css.id='osp-build-css';
  css.textContent=[
    'html.osp-building .site-header:not(.osp-placed),html.osp-building #home .hero-copy>*:not(.osp-placed),html.osp-building #home .boot:not(.osp-placed),html.osp-building #home .family-card:not(.osp-placed),html.osp-building #home .feature-strip>div:not(.osp-placed){opacity:0!important}',
    'html.osp-building #home.page.active,html.osp-building #home.page.active>*,html.osp-building #home .hero-copy>*,html.osp-building #home .boot,html.osp-building #home .family-card,html.osp-building #home .feature-strip>div,html.osp-building .site-header{animation:none!important;transition:none!important}',
    '#osp-live-build{position:fixed;inset:0;z-index:2147482000;overflow:hidden;pointer-events:none;contain:layout style;transition:opacity .35s ease}',
    '#osp-live-build.osp-finished{opacity:0}',
    '#osp-live-build .osp-worker{position:absolute;left:0;top:0;z-index:4;opacity:0;will-change:transform;transition:opacity .14s ease}',
    '#osp-live-build .osp-worker:before{content:"";position:absolute;left:0;top:0;width:23px;height:28px;background:var(--c);clip-path:polygon(0 0,0 100%,7px 19px,13px 29px,19px 26px,14px 17px,23px 16px)}',
    '#osp-live-build .osp-worker:after{content:"";position:absolute;left:8px;top:10px;width:9px;height:9px;border:1px solid white;border-radius:50%;background:var(--c)}',
    '#osp-live-build .osp-tag{position:absolute;left:18px;top:28px;border:1px solid var(--c);border-radius:5px;padding:3px 7px;background:#0f0f10;color:#ededed;font:400 12px IBM Plex Mono,monospace;white-space:nowrap}',
    '#osp-live-build .osp-tail{position:absolute;left:11px;top:13px;width:var(--tail,75px);height:2px;transform-origin:0 50%;transform:rotate(var(--angle));background:linear-gradient(90deg,var(--c),transparent);opacity:.72}',
    '#osp-live-build .osp-wire{position:absolute;border:1px solid var(--c);border-radius:10px;box-sizing:border-box;pointer-events:none;will-change:transform}',
    '#osp-live-build .osp-target{position:absolute;border:1px dashed var(--c);border-radius:10px;box-sizing:border-box;pointer-events:none;opacity:.18}',
    '#osp-live-build .osp-route{position:absolute;left:0;top:0;height:2px;transform-origin:0 50%;background:linear-gradient(90deg,transparent,var(--c),rgba(255,255,255,.95));border-radius:3px;pointer-events:none;will-change:transform,opacity}',
    '#osp-live-build .osp-beacon{position:absolute;width:24px;height:24px;border:1px solid var(--c);border-radius:7px;transform:translate(-50%,-50%) rotate(45deg);pointer-events:none;animation:ospBeacon .55s ease-out both}',
    '#osp-live-build .osp-beacon:after{content:"";position:absolute;inset:7px;border-radius:50%;background:var(--c)}',
    '#osp-live-build .osp-verify{position:absolute;overflow:hidden;border-radius:10px;pointer-events:none;box-sizing:border-box;opacity:.8}',
    '#osp-live-build .osp-verify:after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 32%,color-mix(in srgb,var(--c) 24%,transparent) 50%,transparent 68%);animation:ospVerify .46s cubic-bezier(.2,.7,.2,1) both}',
    '@keyframes ospBeacon{0%{opacity:0;scale:.5}40%{opacity:.85;scale:1}100%{opacity:0;scale:1.15}}',
    '@keyframes ospVerify{from{transform:translate3d(-110%,0,0)}to{transform:translate3d(110%,0,0)}}',
    '#osp-live-build .osp-impact{position:absolute;left:var(--x);top:var(--y);width:36px;height:36px;border-radius:50%;border:1px solid var(--c);transform:translate(-50%,-50%);animation:ospImpact .46s ease-out both;pointer-events:none}',
    '#osp-live-build .osp-particle{position:absolute;left:var(--x);top:var(--y);width:3px;height:3px;background:var(--c);border-radius:50%;animation:ospBuildSpark .45s ease-out both;pointer-events:none}',
    '@keyframes ospImpact{0%{opacity:.85;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(-50%,-50%) scale(2.6)}}',
    '@keyframes ospBuildSpark{0%{opacity:.95;transform:translate3d(0,0,0)}100%{opacity:0;transform:translate3d(var(--dx),var(--dy),0)}}',
    '@media(max-width:680px){#osp-live-build .osp-tag{font-size:11px}#osp-live-build .osp-tail{opacity:.5}}'
  ].join('\n');
  document.head.appendChild(css);
  root.classList.add('osp-building');
  normal();

  const layer=document.createElement('div');
  layer.id='osp-live-build';
  layer.setAttribute('aria-hidden','true');
  document.body.appendChild(layer);
  const palette=['#f0a93b','#ededed','#4cc38a'];
  const cursors=palette.map(color=>{
    const el=document.createElement('div');
    el.className='osp-worker';
    el.style.setProperty('--c',color);
    const tail=document.createElement('span');tail.className='osp-tail';
    const tag=document.createElement('span');tag.className='osp-tag';
    el.append(tail,tag);layer.appendChild(el);
    return el;
  });
  let stopped=false;
  const pendingAnimations=new Set();
  const pendingTimers=new Set();
  const later=(fn,ms)=>{
    const id=setTimeout(()=>{pendingTimers.delete(id);fn();},ms);
    pendingTimers.add(id);return id;
  };
  const wait=ms=>new Promise(resolve=>later(resolve,ms));
  const animate=(el,frames,options)=>{
    const anim=el.animate(frames,options);
    pendingAnimations.add(anim);
    return anim;
  };
  const burst=(x,y,color)=>{
    const ring=document.createElement('i');
    ring.className='osp-impact';
    ring.style.setProperty('--x',x+'px');ring.style.setProperty('--y',y+'px');
    ring.style.setProperty('--c',color);
    layer.appendChild(ring);
    ring.addEventListener('animationend',()=>ring.remove(),{once:true});
    for(let k=0;k<3;k++){
      const p=document.createElement('i');p.className='osp-particle';
      p.style.setProperty('--x',x+'px');p.style.setProperty('--y',y+'px');p.style.setProperty('--c',color);
      const a=(k*2*Math.PI/3)+(Math.random()*.32);
      p.style.setProperty('--dx',(Math.cos(a)*28)+'px');
      p.style.setProperty('--dy',(Math.sin(a)*28)+'px');
      layer.appendChild(p);
      p.addEventListener('animationend',()=>p.remove(),{once:true});
    }
  };

  const deliver=(item,operator,ms,number)=>new Promise(resolve=>{
    const el=item.el;
    const r=el.getBoundingClientRect();
    const visible=r.width>4 && r.height>4 && r.bottom>0 && r.top<innerHeight;
    if(stopped || !visible){el.classList.add('osp-placed');resolve();return;}
    const color=palette[operator],cursor=cursors[operator],isMobile=innerWidth<690;
    const dir=number%2===0?-1:1;
    const dx=dir*Math.min(isMobile?100:185,Math.max(70,innerWidth*.15));
    const dy=(operator===1?-1:1)*(isMobile?29:54);
    const anchorX=r.left+Math.min(24,r.width*.13);
    const anchorY=r.top+Math.min(20,r.height*.18);
    const motion={duration:ms,easing:'cubic-bezier(.42,0,.18,1)',fill:'both'};
    const start='translate3d('+dx+'px,'+dy+'px,0)';
    const end='translate3d(0,0,0)';
    cursor.style.left=anchorX+'px';cursor.style.top=anchorY+'px';
    cursor.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
    cursor.querySelector('.osp-tag').textContent=item.label.charAt(0)+item.label.slice(1).toLowerCase();
    cursor.style.opacity='1';

    const target=document.createElement('div');
    target.className='osp-target';
    const wire=document.createElement('div');
    wire.className='osp-wire';
    for(const node of [target,wire]){
      Object.assign(node.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
      node.style.setProperty('--c',color);
      layer.appendChild(node);
    }
    // Each magnetic trajectory draws once on the compositor, not in a JS loop.
    const route=document.createElement('div');
    route.className='osp-route';
    route.style.left=(anchorX+dx)+'px';
    route.style.top=(anchorY+dy)+'px';
    route.style.width=Math.hypot(dx,dy)+'px';
    route.style.setProperty('--c',color);
    layer.appendChild(route);
    const routeAngle=Math.atan2(-dy,-dx);
    const rot='rotate('+routeAngle+'rad)';
    const pathAnim=animate(route,[
      {transform:rot+' scaleX(.03)',opacity:0,offset:0},
      {transform:rot+' scaleX(.65)',opacity:.65,offset:.6},
      {transform:rot+' scaleX(1)',opacity:0,offset:1}
    ],motion);
    const a=animate(cursor,[{transform:start},{transform:end}],motion);
    const b=animate(wire,[{transform:start,opacity:.65},{transform:end,opacity:.35}],motion);
    el.classList.add('osp-placed');
    const d=animate(el,[{transform:start,opacity:.84},{transform:end,opacity:1}],motion);
    const c=animate(target,[{opacity:0},{opacity:.2,offset:.55},{opacity:0}],motion);
    const settle=()=>{
      // Removing the final-keyframe animation returns the real element to its
      // natural layout at exactly the position where the cursor dropped it.
      for(const anim of [a,b,c,d,pathAnim]){try{anim.cancel();}catch(e){}pendingAnimations.delete(anim);}
      wire.remove();target.remove();route.remove();
      if(!stopped){
        const beacon=document.createElement('div');
        beacon.className='osp-beacon';
        beacon.style.left=anchorX+'px';
        beacon.style.top=anchorY+'px';
        beacon.style.setProperty('--c',color);
        layer.appendChild(beacon);
        later(()=>beacon.remove(),570);
        const verify=document.createElement('div');
        verify.className='osp-verify';
        Object.assign(verify.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
        verify.style.setProperty('--c',color);
        layer.appendChild(verify);
        later(()=>verify.remove(),490);
      }
      cursor.style.opacity='0';
      if(!stopped)burst(Math.max(10,Math.min(innerWidth-10,anchorX)),Math.max(10,Math.min(innerHeight-10,anchorY)),color);
      resolve();
    };
    later(settle,ms+15);
  });

  const run=async()=>{
    // Real page construction, grouped by actual layout. No loading modal,
    // no forced scrolling, and no artificial wait for the OS catalog.
    const groups=[
      {ids:[0],ms:450},
      {ids:[1,2,4],ms:590},
      {ids:[3,5,6],ms:560},
      {ids:[7,8,9],ms:480},
      {ids:[10,11,12],ms:430},
      {ids:[13,14],ms:430}
    ];
    const list=specs.map(spec=>items.find(x=>x.label===spec[1])||null);
    for(const group of groups){
      if(stopped)return;
      await Promise.all(group.ids.map((idx,slot)=>{
        const item=list[idx];return item?deliver(item,slot,group.ms,idx):Promise.resolve();
      }));
      if(!stopped)await wait(170);
    }
    finish();
  };
  const finish=()=>{
    if(stopped)return;
    stopped=true;
    for(const anim of pendingAnimations){try{anim.cancel();}catch(e){}}
    pendingAnimations.clear();
    for(const timer of pendingTimers)clearTimeout(timer);
    pendingTimers.clear();
    items.forEach(item=>item.el.classList.add('osp-placed'));
    window.removeEventListener('hashchange',finish);
    window.removeEventListener('ospulse:page-changed',onNavigate);
    window.removeEventListener('pagehide',finish);
    document.removeEventListener('visibilitychange',onVisibility);
    document.removeEventListener('keydown',onKey);
    // Preserve the short-lived docking animations through the fade-out.
    // The homepage's own entrance animations stay disabled after assembly.
    let hold=document.getElementById('osp-built-hold-css');
    if(!hold){
      hold=document.createElement('style');
      hold.id='osp-built-hold-css';
      hold.textContent='html.osp-built-done #home.page.active,html.osp-built-done #home.page.active>.hero-grid,html.osp-built-done #home.page.active>.family-grid,html.osp-built-done #home.page.active>.feature-strip,html.osp-built-done #home .hero-copy>*,html.osp-built-done #home .boot,html.osp-built-done #home .family-card{animation:none!important}';
      document.head.appendChild(hold);
    }
    root.classList.add('osp-built-done');
    root.classList.remove('osp-building');
    layer.classList.add('osp-finished');
    setTimeout(()=>{layer.remove();css.remove();},600);
  };
  const onVisibility=()=>{if(document.visibilityState==='hidden')finish();};
  const onKey=e=>{if(e.key==='Escape')finish();};
  const onNavigate=e=>{if(e.detail?.page!=='home')finish();};
  window.addEventListener('ospulse:page-changed',onNavigate);
  window.addEventListener('hashchange',finish);
  window.addEventListener('pagehide',finish);
  document.addEventListener('visibilitychange',onVisibility);
  document.addEventListener('keydown',onKey);
  // A watchdog guarantees a usable page even on throttled/older browsers.
  later(finish,5300);
  requestAnimationFrame(()=>{run().catch(finish);});
})();
