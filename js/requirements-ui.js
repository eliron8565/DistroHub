/* Render hardware requirements into every OS details modal. */
(() => {
  'use strict';
  const render = (system) => {
    const req = window.OSPulseRequirements?.get(system);
    if (!req) return;
    const body = document.getElementById('modalBody');
    const grid = body?.querySelector('.detail-grid');
    if (!body || !grid || body.querySelector('.requirements-panel')) return;
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const item = (icon, label, value) => `<div class="req-item"><i class="fa-solid ${icon}"></i><span><small>${esc(label)}</small><strong>${esc(value)}</strong></span></div>`;
    const panel = document.createElement('section');
    panel.className = 'requirements-panel';
    panel.innerHTML = `<div class="requirements-head"><div><span class="req-kicker">HARDWARE CHECK</span><h3>System requirements</h3></div><span class="req-badge">MIN / RECOMMENDED</span></div><div class="requirements-grid">${item('fa-memory','RAM',`${req.minRam} minimum · ${req.recommendedRam} recommended`)}${item('fa-microchip','CPU',`${req.minCpu} minimum · ${req.recommendedCpu} recommended`)}${item('fa-hard-drive','Storage',req.storage)}${item('fa-display','GPU / Graphics',req.gpu)}${item('fa-microchip','Architecture',req.arch)}</div><p class="requirements-note"><i class="fa-solid fa-circle-info"></i> ${esc(req.notes)}</p></section>`;
    body.insertBefore(panel, grid);
  };
  const patch = () => {
    const app = window.app;
    if (!app || app.__requirementsPatched || typeof app.open !== 'function') return false;
    const original = app.open.bind(app);
    app.open = (system) => { const result = original(system); requestAnimationFrame(() => render(system)); return result; };
    app.__requirementsPatched = true;
    return true;
  };
  const tryPatch = () => { if (!patch()) setTimeout(tryPatch, 100); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryPatch, {once:true}); else tryPatch();
  window.addEventListener('load', tryPatch);
})();
