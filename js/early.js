/* Runs before anything is painted, so the page never flashes the wrong theme or language. */
(() => {
  const root = document.documentElement;
  let theme, lang;
  try { theme = localStorage.getItem('dh:theme'); lang = localStorage.getItem('ospulse-lang'); } catch { /* storage blocked */ }
  if (theme === 'light') document.body.classList.add('light');
  if (lang && lang !== 'en') {
    root.lang = lang;
    if (lang === 'he' || lang === 'ar') { root.dir = 'rtl'; document.body.classList.add('rtl'); }
    root.classList.add('osp-wait');
    setTimeout(() => root.classList.remove('osp-wait'), 3000); // never leave the page hidden
  }
})();
