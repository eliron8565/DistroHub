class DistroHubApp {
  constructor(){
    this.systems=[]; this.gaming=[]; this.filtered=[];
    this.favorites=new Set(this.safeJson('dh:favorites',[]));
    this.history=this.safeJson('dh:history',[]); this.comparisons=this.safeJson('dh:comparisons',[]);
    this.authMode='login'; this.user=null; this.init();
  }
  safeJson(key,fallback){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v??fallback}catch{return fallback}}
  async init(){this.bindNavigation();this.bindUI();this.bindActions();await this.loadData();this.renderAll();window.dispatchEvent(new Event('ospulse:catalog-ready'));await this.initAuth()}
  async getJson(path){const url=new URL(path,document.baseURI).href;const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error(`${path}: ${r.status}`);const data=await r.json();return Array.isArray(data)?data:(Array.isArray(data?.data)?data.data:(Array.isArray(data?.systems)?data.systems:[]))}
  normalize(s,fallbackType='Linux'){
    if(!s||typeof s!=='object')return null;
    const category=Array.isArray(s.category)?s.category:(s.category?[String(s.category)]:[]);
    const architecture=Array.isArray(s.architecture)?s.architecture:(s.architecture?[String(s.architecture)]:[]);
    return {...s,name:String(s.name||'Unnamed OS'),id:String(s.id||this.slug(s.name||Math.random())),type:String(s.type||fallbackType),category,architecture,useCases:Array.isArray(s.useCases)?s.useCases:[],description:String(s.description||s.fullDescription||''),license:String(s.license||'Open source'),openSource:s.openSource!==false};
  }
  async loadData(){
    this.failed='';
    try{
      const [linux,extra,gaming,open,ai,more,more2]=await Promise.all([
        this.getJson('data/distros.json'),this.getJson('data/extra-distros.json'),this.getJson('data/gaming-os.json'),this.getJson('data/operating-systems.json'),
        this.getJson('data/ai-distros.json').catch(()=>[]),
        this.getJson('data/linux-expansion.json').catch(()=>[]),this.getJson('data/linux-expansion-2.json').catch(()=>[])
      ]);
      const map=new Map();
      const noGitHubLinux = s => {
        const text = JSON.stringify(s || {}).toLowerCase();
        return !text.includes('github.com') && !text.includes('github.io') && !text.includes('githubusercontent') && !text.includes('discovery candidate') && !String(s?.id || '').startsWith('auto-');
      };
      [...linux,...extra,...ai].filter(noGitHubLinux).map(x=>this.normalize(x,'Linux')).filter(Boolean).forEach(x=>map.set(x.name,x));
      open.map(x=>this.normalize(x)).filter(Boolean).forEach(x=>{if(!map.has(x.name))map.set(x.name,x)});
      const known=new Set([...map.keys()].map(n=>n.toLowerCase()));
      [...more,...more2].filter(noGitHubLinux).map(x=>this.normalize(x,'Linux')).filter(Boolean).forEach(x=>{const k=x.name.toLowerCase();if(!known.has(k)){known.add(k);map.set(x.name,x)}});
      this.systems=[...map.values()];this.loaded=true; // other modules add their entries only after this
      this.gaming=gaming.map(x=>this.normalize(x,'Gaming')).filter(Boolean);
      this.filtered=[...this.systems];
      this.setText('statTotal',`${this.systems.length}`);this.setText('gamingCount',this.gaming.length);
      console.info(`[DistroHub] Loaded ${this.systems.length} systems and ${this.gaming.length} gaming systems.`);
    }catch(e){
      console.error('[DistroHub] Catalog load failed:',e);
      this.systems=[];this.gaming=[];this.filtered=[];this.failed=navigator.onLine===false?'offline':'server';
    }
  }
  slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
  setText(id,value){const el=document.getElementById(id);if(el)el.textContent=value}
  bindNavigation(){
    document.querySelectorAll('[data-page]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();this.showPage(a.dataset.page)}));
    window.addEventListener('hashchange',()=>this.routeHash());this.routeHash();
  }
  routeHash(){const raw=location.hash.replace(/^#/,'');const p=raw.split('?')[0]||'home';this.showPage(['home','explore','gaming','compare','favorites','recommend'].includes(p)?p:'home',false)}
  showPage(p,scroll=true){
    const previous=this.currentPage||null;
    document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===p));
    document.querySelectorAll('.main-nav a').forEach(x=>x.classList.toggle('active',x.dataset.page===p));
    if(scroll)history.replaceState(null,'','#'+p);
    if(p==='favorites')this.renderFavorites();
    if(p==='explore'){
      const q=new URLSearchParams(location.hash.split('?')[1]||'');
      const type=q.get('type'); if(type&&document.getElementById('typeFilter')){document.getElementById('typeFilter').value=type;this.applyFilters()}
    }
    // Navigation owns the page position; page-specific animation owns the motion.
    window.scrollTo({top:0,behavior:'instant'});
    if(previous!==p){
      this.currentPage=p;
      window.dispatchEvent(new CustomEvent('ospulse:page-changed',{
        detail:{page:p,previous,initial:previous===null}
      }));
    }
  }
  bindUI(){
    this.on('searchInput','input',()=>this.applyFilters());
    ['typeFilter','difficultyFilter','archFilter','licenseFilter','sortFilter'].forEach(id=>this.on(id,'change',()=>this.applyFilters()));
    this.on('clearFilters','click',()=>{['searchInput','typeFilter','difficultyFilter','archFilter','licenseFilter'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=''});this.applyFilters()});
    this.on('randomBtn','click',()=>{if(this.systems.length)this.open(this.systems[Math.floor(Math.random()*this.systems.length)])});
    this.on('themeToggle','click',()=>this.toggleTheme());this.on('compareRun','click',()=>this.compare());this.on('quizRun','click',()=>this.recommend());
    this.on('modalClose','click',()=>this.closeModal());this.on('authClose','click',()=>this.closeAuth());
    this.on('accountBtn','click',()=>{
      if(this.user){
        if(typeof window.OSPulseOpenProfile==='function') window.OSPulseOpenProfile();
        else this.openAuth();
      } else this.openAuth();
    });
    this.on('loginFromFav','click',()=>this.openAuth());this.on('authSwitch','click',()=>this.switchAuth());this.on('authForgot','click',()=>this.setAuthMode('reset'));this.bindRecovery();this.on('authForm','submit',e=>this.authSubmit(e));
    this.on('mobileNav','click',()=>document.querySelector('.main-nav')?.classList.toggle('open'));
    document.querySelectorAll('.game-chip').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.game-chip').forEach(x=>x.classList.remove('active'));b.classList.add('active');this.renderGaming(b.dataset.gameFilter)}));
    document.querySelectorAll('.family-card').forEach(a=>a.addEventListener('click',e=>{if(a.dataset.family){e.preventDefault();location.hash='explore?type='+encodeURIComponent(a.dataset.family)}}));
  }
  bindActions(){
    document.addEventListener('click',e=>{
      const el=e.target.closest?.('[data-act]');if(!el)return;const id=el.dataset.os;
      if(el.dataset.act==='favorite')this.toggleFavorite(id);
      else if(el.dataset.act==='open')this.openById(id);
      else if(el.dataset.act==='gaming')this.openGaming(id);
      else if(el.dataset.act==='visit')this.historyEvent(id);
      else if(el.dataset.act==='clear')document.getElementById('clearFilters')?.click();
      else if(el.dataset.act==='retry')this.loadData().then(()=>this.renderAll());
    });
  }
  on(id,event,fn){document.getElementById(id)?.addEventListener(event,fn)}
  renderAll(){this.renderTypes();this.applyFilters();this.renderGaming('all');this.populateCompare();this.renderFavorites();this.updateStats()}
  renderTypes(){const el=document.getElementById('typeFilters');if(!el)return;el.innerHTML='';['Linux','Gaming','BSD','Mobile','Alternative','Retro','Media'].forEach(t=>{const b=document.createElement('button');b.className='chip';b.textContent=t;b.onclick=()=>{const f=document.getElementById('typeFilter');if(f)f.value=t;this.applyFilters()};el.appendChild(b)})}
  applyFilters(){
    const q=(document.getElementById('searchInput')?.value||'').toLowerCase().trim();
    const type=document.getElementById('typeFilter')?.value||'';const diff=document.getElementById('difficultyFilter')?.value||'';const arch=document.getElementById('archFilter')?.value||'';const lic=document.getElementById('licenseFilter')?.value||'';
    const matches=this.systems.filter(s=>{
      const hay=[s.name,s.description,s.type,s.base,s.desktop,s.license,...s.category,...s.useCases,...s.architecture].filter(Boolean).join(' ').toLowerCase();
      const typeOK=!type||s.type.toLowerCase()===type.toLowerCase()||s.category.some(x=>String(x).toLowerCase()===type.toLowerCase());
      const diffOK=!diff||String(s.difficulty||'').toLowerCase()===diff.toLowerCase();
      const archOK=!arch||s.architecture.some(a=>String(a).toLowerCase().includes(arch.toLowerCase()));
      const licOK=!lic||(s.openSource===true);
      return (!q||hay.includes(q))&&typeOK&&diffOK&&archOK&&licOK;
    });
    this.filtered=matches;
    const sort=document.getElementById('sortFilter')?.value||'name';
    if(sort==='type')this.filtered.sort((a,b)=>a.type.localeCompare(b.type)||a.name.localeCompare(b.name));
    else if(sort==='new')this.filtered.sort((a,b)=>String(b.addedAt||'').localeCompare(String(a.addedAt||''))||a.name.localeCompare(b.name));
    else if(sort==='open')this.filtered.sort((a,b)=>Number(b.openSource)-Number(a.openSource)||a.name.localeCompare(b.name));
    else this.filtered.sort((a,b)=>a.name.localeCompare(b.name));
    if(this.systems.length>0 && this.filtered.length===0 && !q && !type && !diff && !arch && !lic)this.filtered=[...this.systems];
    document.querySelectorAll('#typeFilters .chip').forEach(c=>c.classList.toggle('active',(c.dataset.catalogFilter||c.textContent)===type));
    this.renderSystems(this.filtered,'systemGrid');
  }
  renderSystems(list,target='systemGrid'){
    const el=document.getElementById(target);if(!el)return;
    if(target==='systemGrid')this.setText('resultsCount',this.failed?'':`${list.length} systems`);
    if(target==='systemGrid'&&!list.length){el.innerHTML=this.emptyCatalog();return}
    el.innerHTML=list.length?list.map(s=>this.card(s)).join(''):target==='favoritesGrid'?'<div class="empty"><h3>No favorites yet</h3><p>Press the heart on any system to keep it here.</p></div>':'<div class="empty"><i class="fa-solid fa-satellite-dish"></i><h3>No matching systems</h3><p>Try a different filter or search term.</p></div>';
  }
  /* Says what went wrong and offers the way out. */
  emptyCatalog(){
    if(this.failed)return `<div class="empty"><h3>The catalog did not load</h3><p>${this.failed==='offline'?'This device is offline. Connect to the internet and try again.':'The site could not read its list of systems. This is on our side, not your computer.'}</p><button class="btn" type="button" data-act="retry">Try again</button></div>`;
    const value=id=>document.getElementById(id)?.value||'';
    const used=[value('searchInput').trim(),value('typeFilter'),value('difficultyFilter'),value('archFilter'),value('licenseFilter')&&'Open Source'].filter(Boolean);
    return `<div class="empty"><h3>No matching systems</h3><p>Nothing in the catalog matches all of these together</p><p class="empty-terms">${used.map(x=>`<bdi>${this.esc(x)}</bdi>`).join('')}</p><button class="btn" type="button" data-act="clear">Clear filters</button></div>`;
  }
  card(s){
    const fav=this.favorites.has(s.id);const logo=s.logo||this.logoFor(s);
    return `<article class="system-card ${this.esc(String(s.type).toLowerCase())}" data-id="${this.esc(s.id)}"><div class="card-top"><div class="system-logo">${String(logo).startsWith('http')?`<img src="${this.esc(logo)}" alt="${this.esc(s.name)} logo" loading="lazy">`:`<i class="${this.esc(logo)}"></i>`}</div><button class="fav-btn ${fav?'active':''}" aria-label="${fav?'Remove':'Add'} ${this.esc(s.name)} favorite" data-act="favorite" data-os="${this.esc(s.id)}"><i class="fa-${fav?'solid':'regular'} fa-heart"></i></button></div><div class="card-kicker">${this.esc(s.type||'Linux')} ${s.openSource===false?'':'• Open Source'}</div><h3>${this.esc(s.name)}</h3><p>${this.esc(s.description)}</p><div class="tags">${s.addedBy==='ai'?'<span class="ai-tag">Added by AI</span>':''}${s.category.slice(0,3).map(x=>`<span>${this.esc(x)}</span>`).join('')}</div><div class="card-meta"><span><b>Base</b>${this.esc(s.base||'—')}</span><span><b>Arch</b>${this.esc(s.architecture[0]||'x86_64')}</span></div><div class="card-actions"><button class="btn small ghost" data-act="open" data-os="${this.esc(s.id)}">Details</button><a class="btn small primary" href="${this.link(s.download||s.downloadUrl||s.website)}" target="_blank" rel="noopener noreferrer" data-act="visit" data-os="${this.esc(s.id)}">Official site</a></div></article>`;
  }
  logoFor(s){if(s.type==='Linux')return 'fa-brands fa-linux';if(s.type==='BSD')return 'fa-solid fa-terminal';if(s.type==='Mobile')return 'fa-solid fa-mobile-screen-button';if(s.type==='Media')return 'fa-solid fa-tv';if(s.type==='Gaming')return 'fa-solid fa-gamepad';return 'fa-solid fa-atom'}
  esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  /* Only web links may reach an href, so catalog data can never carry a javascript: link. */
  link(v){try{const u=new URL(String(v||''));return /^https?:$/.test(u.protocol)?this.esc(u.href):'#'}catch{return '#'}}
  openById(id){const s=[...this.systems,...this.gaming].find(x=>x.id===id);if(s)this.open(s)}
  open(s){this.historyEvent(s.id);const modal=document.getElementById('systemModal'),body=document.getElementById('modalBody');if(!modal||!body)return;const logo=s.logo?`<img src="${this.esc(s.logo)}" alt="" loading="lazy">`:`<i class="${this.logoFor(s)}"></i>`;body.innerHTML=`<div class="modal-system"><div class="modal-logo">${logo}</div><div><div class="card-kicker">${this.esc(s.type)}${s.openSource===false?'':', open source'}</div><h2>${this.esc(s.name)}</h2><p>${this.esc(s.description)}</p></div></div><div class="detail-grid">${this.detail('License',s.license)}${this.detail('Base',s.base)}${this.detail('Desktop',s.desktop||s.desktopEnvironment)}${this.detail('Architecture',s.architecture.join(', '))}${this.detail('Package manager',s.packageManager)}${this.detail('Difficulty',s.difficulty)}${this.detail('Gaming',(s.gamingTags||[]).join(' • '))}${this.detail('Performance',s.performance?`${s.performance}/10`:null)}</div>${s.addedBy==='ai'?`<p class="ai-note">Added automatically on ${this.esc(s.addedAt)} after an AI review of the project. Check the official site before you install it.</p>`:''}<div class="modal-actions"><a class="btn primary" href="${this.link(s.download||s.downloadUrl)}" target="_blank" rel="noopener noreferrer">Official download</a><a class="btn ghost" href="${this.link(s.website)}" target="_blank" rel="noopener noreferrer">Website</a><a class="btn ghost" href="${this.link(s.docs||s.wiki)}" target="_blank" rel="noopener noreferrer">Documentation</a></div>`;modal.classList.add('show');modal.setAttribute('aria-hidden','false')}
  detail(k,v){return v?`<div><span>${this.esc(k)}</span><strong>${this.esc(v)}</strong></div>`:''}
  closeModal(){document.getElementById('systemModal')?.classList.remove('show')}
  toggleFavorite(id){if(this.favorites.has(id))this.favorites.delete(id);else this.favorites.add(id);localStorage.setItem('dh:favorites',JSON.stringify([...this.favorites]));const s=this.systems.find(x=>x.id===id)||this.gaming.find(x=>x.id===id);if(s&&window.DistroHubSupabase){(this.favorites.has(id)?DistroHubSupabase.saveFavorite(id,s.name,s.type):DistroHubSupabase.removeFavorite(id,s.id)).then(r=>{if(r?.reason==='auth')this.toast('Favorite saved locally. Sign in to sync it across devices.')}).catch(()=>{})}this.renderAll()}
  historyEvent(id){if(!id)return;this.history=[id,...this.history.filter(x=>x!==id)].slice(0,30);localStorage.setItem('dh:history',JSON.stringify(this.history));const s=this.systems.find(x=>x.id===id)||this.gaming.find(x=>x.id===id);if(s&&window.DistroHubSupabase)DistroHubSupabase.recordHistory(id,s.name,s.type).catch(()=>{})}
  renderFavorites(){const list=this.systems.filter(s=>this.favorites.has(s.id));this.setText('favoriteCount',list.length);this.setText('historyCount',this.history.length);this.setText('comparisonCount',this.comparisons.length);this.renderSystems(list,'favoritesGrid')}
  renderGaming(filter){let list=this.gaming;if(filter&&filter!=='all')list=list.filter(s=>(s.gamingTags||[]).includes(filter));const el=document.getElementById('gamingGrid');if(!el)return;el.innerHTML=list.map(s=>`<article class="game-card" data-id="${this.esc(s.id)}"><div class="game-score"><span>${this.esc(s.performance??'—')}/10</span><small>Performance</small></div><div class="game-logo">${s.logo?`<img src="${this.esc(s.logo)}" alt="" loading="lazy">`:'<i class="fa-solid fa-gamepad"></i>'}</div><div class="card-kicker">GAMING OS</div><h3>${this.esc(s.name)}</h3><p>${this.esc(s.description)}</p><div class="game-bars"><span>Steam <b>${this.esc(s.steam||'—')}</b></span><span>Proton <b>${this.esc(s.proton||'—')}</b></span><span>Handheld <b>${this.esc(s.handheld||'—')}</b></span></div><div class="card-actions"><button class="btn small game-btn" data-act="gaming" data-os="${this.esc(s.id)}">Details</button><a class="btn small primary" href="${this.link(s.download)}" target="_blank" rel="noopener noreferrer">Download</a></div></article>`).join('')||'<div class="empty"><h3>No gaming systems found</h3></div>'}
  openGaming(id){const s=this.gaming.find(x=>x.id===id);if(s)this.open(s)}
  populateCompare(){const html=this.systems.map(s=>`<option value="${this.esc(s.id)}">${this.esc(s.name)}</option>`).join('');['compareA','compareB'].forEach(id=>{const el=document.getElementById(id);if(el)el.insertAdjacentHTML('beforeend',html)})}
  compare(){const a=this.systems.find(s=>s.id===document.getElementById('compareA')?.value),b=this.systems.find(s=>s.id===document.getElementById('compareB')?.value);const problem=!a&&!b?'Choose a system in both lists.':!a?'System A is empty. Choose a system.':!b?'System B is empty. Choose a system.':a.id===b.id?'Both lists have the same system. Change one of them.':'';this.fieldError('compareError',problem);if(problem)return document.getElementById(!a||a===b?'compareA':'compareB').focus();const rows=[['Type','type'],['Base','base'],['License','license'],['Desktop','desktop'],['Architecture','architecture'],['Difficulty','difficulty'],['Package Manager','packageManager'],['Gaming','gaming'],['Privacy','privacy'],['Security','security'],['Hardware','hardware']];document.getElementById('comparisonResult').innerHTML=`<div class="compare-table"><div class="compare-head"><div>Feature</div><strong>${this.esc(a.name)}</strong><strong>${this.esc(b.name)}</strong></div>${rows.map(([l,k])=>`<div class="compare-row"><span>${l}</span><div>${this.esc(Array.isArray(a[k])?a[k].join(', '):a[k]||'—')}</div><div>${this.esc(Array.isArray(b[k])?b[k].join(', '):b[k]||'—')}</div></div>`).join('')}</div>`;this.comparisons=[{a:a.id,b:b.id,date:Date.now()},...this.comparisons].slice(0,20);localStorage.setItem('dh:comparisons',JSON.stringify(this.comparisons));this.renderFavorites()}
  recommend(){const use=(document.getElementById('quizUse')?.value||'').toLowerCase(),arch=(document.getElementById('quizArch')?.value||'').toLowerCase(),diff=document.getElementById('quizDifficulty')?.value||'';const ranked=this.systems.map(s=>{let score=0;const hay=[s.description,s.type,s.base,...s.category,...s.useCases].join(' ').toLowerCase();if(hay.includes(use))score+=6;if(arch&&s.architecture.join(' ').toLowerCase().includes(arch))score+=4;if(s.difficulty===diff)score+=3;if(use==='gaming'&&s.type==='Gaming')score+=8;if(use==='mobile'&&s.type==='Mobile')score+=8;if(use==='old pc'&&s.category.some(x=>/old|lightweight/i.test(x)))score+=6;return {...s,score}}).filter(s=>s.score>0).sort((a,b)=>b.score-a.score).slice(0,5);document.getElementById('quizResults').innerHTML=ranked.map(s=>`<button class="recommend-item" data-act="open" data-os="${this.esc(s.id)}"><span>${this.esc(s.name)}</span><small>${this.esc(s.difficulty||s.type)}</small></button>`).join('')||'<p>No strong match found. Try broader answers.</p>'}
  async initAuth(){if(!window.DistroHubSupabase)return;try{const sb=await window.DistroHubSupabase.loadClient();if(!sb)return;const {data}=await sb.auth.getUser();this.setUser(data?.user||null);sb.auth.onAuthStateChange((_e,s)=>this.setUser(s?.user||null))}catch(e){console.warn('[DistroHub] Auth unavailable',e)}}
  setUser(user){this.user=user;this.setText('accountLabel',user?(user.email?.split('@')[0]||'Account'):'Sign in');if(user)this.toast('Signed in. Favorites now sync across your devices.')}
  openAuth(){document.getElementById('authModal')?.classList.add('show')}
  closeAuth(){document.getElementById('authModal')?.classList.remove('show')}
  /* One form, four modes: login, signup, reset (ask for an email link) and update (choose a new password). */
  setAuthMode(mode){
    this.authMode=mode;
    const t={
      login:['Welcome back','Sign in to sync your favorites and history.','Sign in','Create an account'],
      signup:['Create your OSPulse account','Save favorites and history across devices.','Create account','Already have an account? Sign in'],
      reset:['Reset your password','Enter your email and we will send you a link to choose a new password.','Send link','Back to sign in'],
      update:['Choose a new password','At least 8 characters.','Save password','']
    }[mode];
    this.setText('authTitle',t[0]);this.setText('authSubtitle',t[1]);this.setText('authSubmit',t[2]);this.setText('authSwitch',t[3]);
    const show=(id,on)=>document.getElementById(id)?.classList.toggle('hidden',!on);
    const email=document.getElementById('authEmail'),password=document.getElementById('authPassword');
    show('emailField',mode!=='update');show('passwordField',mode!=='reset');show('usernameField',mode==='signup');
    show('rememberDeviceRow',mode==='login'||mode==='signup');show('authForgot',mode==='login');show('authSwitch',mode!=='update');
    email.required=mode!=='update';password.required=mode!=='reset';password.value='';
    password.autocomplete=mode==='login'?'current-password':'new-password';
    this.authNotice('');this.fieldError('authEmailError','');this.fieldError('authPasswordError','');
  }
  fieldError(id,text){
    const el=document.getElementById(id);if(!el)return;
    el.textContent=text;el.hidden=!text;
    document.querySelector(`[aria-describedby="${id}"]`)?.setAttribute('aria-invalid',String(Boolean(text)));
  }
  /* Names the exact problem next to the field that has it. */
  checkAuthFields(){
    const email=document.getElementById('authEmail'),password=document.getElementById('authPassword'),value=email.value.trim();
    const e=this.authMode==='update'?'':!value?'Enter your email address.':!value.includes('@')?'The @ is missing from this address.':!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)?'This address is not complete. It should look like name@example.com':'';
    const p=this.authMode==='reset'?'':!password.value?'Enter a password.':this.authMode!=='login'&&password.value.length<8?'This password is too short. Use at least 8 characters.':'';
    this.fieldError('authEmailError',e);this.fieldError('authPasswordError',p);
    if(e)email.focus();else if(p)password.focus();
    return !e&&!p;
  }
  authError(error){
    const text={
      invalid_credentials:'Wrong email or password.',
      email_not_confirmed:'This account is not confirmed yet. Open the link in the email we sent you.',
      user_already_exists:'There is already an account with this email. Sign in or reset the password.',
      email_exists:'There is already an account with this email. Sign in or reset the password.',
      email_address_invalid:'This email address was not accepted. Check it for typing mistakes.',
      weak_password:'This password is too easy to guess. Make it longer or add numbers.',
      same_password:'This is already your password. Choose a different one.',
      session_expired:'This link has expired or was already used. Ask for a new one.',
      over_email_send_rate_limit:'Too many emails were sent. Wait an hour and try again.',
      over_request_rate_limit:'Too many attempts. Wait a few minutes and try again.'
    }[error?.code];
    if(text)return text;
    if(navigator.onLine===false)return 'This device is offline. Connect to the internet and try again.';
    if(error?.name==='AuthRetryableFetchError')return 'Signing in is not available right now. Try again later.';
    return error?.message||'Signing in is not available right now. Try again later.';
  }
  authNotice(text){const el=document.getElementById('authNotice');if(el){el.textContent=text;el.classList.toggle('hidden',!text)}}
  switchAuth(){this.setAuthMode(this.authMode==='login'?'signup':'login')}
  /* The link in the email returns here. Supabase signs the visitor in and reports PASSWORD_RECOVERY. */
  bindRecovery(){
    window.addEventListener('osPulseAuthChanged',e=>{if(e.detail?.event==='PASSWORD_RECOVERY'){this.setAuthMode('update');this.openAuth()}});
    if(/(^#|&)error_code=/.test(location.hash)){
      history.replaceState(null,'',location.pathname+'#home');
      this.setAuthMode('reset');this.openAuth();this.authNotice('This link has expired or was already used. Ask for a new one.');
    }
  }
  async authSubmit(e){
    e.preventDefault();
    const button=document.getElementById('authSubmit');if(button.disabled||!this.checkAuthFields())return;
    button.disabled=true;this.authNotice('');
    try{
      const sb=await DistroHubSupabase.loadClient();
      if(!sb)return this.authNotice('Signing in is not available right now. Try again later.');
      const email=document.getElementById('authEmail').value.trim(),password=document.getElementById('authPassword').value,username=document.getElementById('authUsername')?.value.trim()||'';
      const redirect=location.origin+location.pathname;
      if(this.authMode==='reset'){
        const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:redirect});
        if(error)return this.authNotice(error.status===429?'Too many emails were sent. Wait an hour and try again.':'The email could not be sent. Try again later.');
        // Same answer whether or not the account exists, so nobody can test which emails are registered.
        return this.authNotice('If this email has an account, a link is on its way. Check your spam folder too.');
      }
      if(this.authMode==='update'){
        const {error}=await sb.auth.updateUser({password});
        if(error)return this.authNotice(this.authError(error));
        await sb.auth.signOut({scope:'others'}).catch(()=>{}); // a stolen session ends with the old password
        this.closeAuth();this.setAuthMode('login');return this.toast('Password changed. You are signed in.');
      }
      const result=this.authMode==='login'?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password,options:{data:{username},emailRedirectTo:redirect}});
      if(result.error)return this.authNotice(this.authError(result.error));
      const created=this.authMode==='signup';
      this.closeAuth();this.toast(created?'Account created. Check your email if verification is required.':'Signed in');
    }catch{this.authNotice('Signing in is not available right now. Try again later.')}
    finally{button.disabled=false}
  }
  async signOut(){try{const sb=await DistroHubSupabase.loadClient();if(sb)await sb.auth.signOut()}catch{}this.setUser(null);this.toast('Signed out.')}
  toggleTheme(){
    const flip=()=>{document.body.classList.toggle('light');localStorage.setItem('dh:theme',document.body.classList.contains('light')?'light':'dark')};
    // The whole page fades as one picture instead of each part changing at its own pace.
    if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.startViewTransition(flip);else flip();
  }
  updateStats(){this.setText('favoriteCount',this.favorites.size);this.setText('historyCount',this.history.length);this.setText('comparisonCount',this.comparisons.length)}
  toast(msg){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>t.classList.remove('show'),4000)}
}
window.addEventListener('DOMContentLoaded',()=>{window.app=new DistroHubApp()});
