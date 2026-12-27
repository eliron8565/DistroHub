/* Home page boot menu: real catalog entries, moved through with the mouse or the arrow keys. */
(() => {
  'use strict';
  const PICKS = [['Linux Mint', '#4f8f2f', 'linuxmint'], ['Ubuntu', '#c8440f', 'ubuntu'], ['Bazzite', '#6d3bd1', ''], ['Fedora', '#2f5aa0', 'fedora'], ['Arch Linux', '#1273a5', 'archlinux'], ['Debian', '#a81d45', 'debian'], ['NixOS', '#41609e', 'nixos'], ['Tails', '#56347c', 'tails'], ['FreeBSD', '#a02623', 'freebsd']];
  const FAMILIES = { Linux: 'Linux', Gaming: 'Gaming', BSD: 'BSD', Mobile: 'Mobile', Alternative: 'Alternative', Media: 'Media' };
  let current = 0;
  const $ = id => document.getElementById(id);
  const find = name => (window.app?.systems || []).find(s => s.name === name);

  function show(index, focus) {
    const list = [...document.querySelectorAll('#bootList [role=option]')];
    if (!list.length) return;
    current = (index + list.length) % list.length;
    list.forEach((b, i) => { b.setAttribute('aria-selected', String(i === current)); b.tabIndex = i === current ? 0 : -1; });
    if (focus) list[current].focus();
    const [name, color, slug] = PICKS[current], system = find(name);
    const disc = $('bootDisc');
    disc.style.setProperty('--c', color);
    disc.replaceChildren(slug ? Object.assign(new Image(), { src: `https://cdn.simpleicons.org/${slug}/ffffff`, alt: '' }) : Object.assign(document.createElement('b'), { textContent: name }));
    const pane = disc.parentElement;
    pane.classList.remove('turn'); void pane.offsetWidth; pane.classList.add('turn'); // disc and text arrive together
    $('bootName').textContent = name;
    if (!system) return;
    const need = window.OSPulseRequirements?.get(system) || {};
    $('bootText').textContent = system.description;
    $('bootBase').textContent = system.base || '—';
    $('bootLevel').textContent = system.difficulty || '—';
    $('bootRam').textContent = need.minRam || '—';
    $('bootDisk').textContent = need.storage || '—';
  }
  const details = () => { const s = find(PICKS[current][0]); if (s) window.app.open(s); };

  function counts() {
    const systems = window.app?.systems || [];
    document.querySelectorAll('.family-card').forEach(card => {
      const type = FAMILIES[card.dataset.family], el = card.querySelector('.family-count');
      if (el && type) el.textContent = systems.filter(s => String(s.type).toLowerCase() === type.toLowerCase() || (s.category || []).some(c => String(c).toLowerCase() === type.toLowerCase())).length || '';
    });
  }
  const PAIRS = [['Linux Mint', 'Ubuntu'], ['Fedora', 'Arch Linux'], ['Debian', 'Ubuntu'], ['FreeBSD', 'OpenBSD']];
  function pairs() {
    const box = $('comparePairs');
    if (!box) return;
    PAIRS.forEach(([a, b]) => {
      const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'oslab-badge', dir: 'ltr', textContent: `${a} / ${b}` });
      btn.onclick = () => { const A = find(a), B = find(b); if (!A || !B) return; $('compareA').value = A.id; $('compareB').value = B.id; window.app.compare(); };
      box.append(btn);
    });
  }
  function build() {
    pairs();
    const host = $('bootList');
    if (!host) return;
    PICKS.forEach(([name], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'option');
      b.append(name, document.createElement('small'));
      b.onclick = () => (i === current ? details() : show(i));
      host.insertBefore(b, $('randomBtnHome'));
    });
    host.addEventListener('keydown', e => {
      if (e.target.getAttribute('role') !== 'option') return;
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); show(current + step, true); }
    });
    $('bootOpen').onclick = details;
    show(0);
    const ready = () => {
      [...host.querySelectorAll('[role=option]')].forEach((b, i) => { b.lastChild.textContent = find(PICKS[i][0])?.difficulty || ''; });
      show(current); counts();
    };
    window.addEventListener('ospulse:catalog-ready', ready);
    let n = 0; const timer = setInterval(() => { counts(); if (++n === 6) clearInterval(timer); }, 1000); // later scripts add systems
    if (window.app?.systems?.length) ready();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true }); else build();
})();
