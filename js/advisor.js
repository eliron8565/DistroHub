/* OSPulse AI advisor chat. Talks only to our own Edge Function; there is no AI key in this file. */
(() => {
  'use strict';
  const ENDPOINT = 'https://ucwqjkokqfrbhlhpqmqa.supabase.co/functions/v1/os-advisor';
  const TEXT = {
    en: {
      open: 'Ask the advisor', title: 'OS advisor', close: 'Close', reset: 'Start over', send: 'Send', placeholder: 'What do you need the computer for?',
      hello: 'Tell me about your computer and what you use it for, and I will suggest a system that fits.',
      starters: ['I have an old laptop with 4 GB of RAM', 'I want to play Steam games', 'I am moving from Windows for the first time'],
      wait: 'Thinking…', privacy: 'Messages are sent to an AI service. Do not share passwords or personal details. AI can be wrong.',
      basic: 'The AI is not available right now, so these are the closest matches from the catalog:', nomatch: 'The AI is not available right now, and I found no clear match in the catalog. Try words such as gaming, old computer, privacy or server.',
      slow_down: 'Too many messages in a short time. Wait a minute and try again.', daily_limit: 'Today’s message limit has been reached. Try again tomorrow, or use “Find my OS”.'
    },
    he: {
      open: 'שאלה ליועץ', title: 'יועץ מערכות הפעלה', close: 'סגירה', reset: 'שיחה חדשה', send: 'שליחה', placeholder: 'למה משמש המחשב שלך?',
      hello: 'ספרו לי על המחשב שלכם ולמה הוא משמש, ואציע מערכת שמתאימה לכם.',
      starters: ['יש לי מחשב נייד ישן עם 4GB זיכרון', 'אני רוצה לשחק במשחקי Steam', 'אני עובר מ-Windows בפעם הראשונה'],
      wait: 'חושב…', privacy: 'ההודעות נשלחות לשירות AI. אל תשתפו סיסמאות או פרטים אישיים. ה-AI עלול לטעות.',
      basic: 'ה-AI לא זמין כרגע, אז אלה ההתאמות הקרובות ביותר מהקטלוג:', nomatch: 'ה-AI לא זמין כרגע ולא מצאתי התאמה ברורה בקטלוג. נסו מילים כמו גיימינג, מחשב ישן, פרטיות או שרת.',
      slow_down: 'נשלחו יותר מדי הודעות בזמן קצר. חכו דקה ונסו שוב.', daily_limit: 'הגעתם למגבלת ההודעות להיום. נסו שוב מחר.'
    }
  };
  // Used only when the AI is unavailable: maps everyday words (English and Hebrew) to catalog terms.
  const TOPICS = [
    [/gam(e|ing)|steam|proton|משחק|גיימינג/i, ['gaming', 'steam']],
    [/\bold\b|slow|weak|lightweight|\b[1-4] ?gb|ישן|חלש|איטי/i, ['lightweight', 'old hardware', 'old pc']],
    [/beginner|first time|new to|windows|easy|מתחיל|פעם ראשונה|ווינדוס|קל/i, ['beginner']],
    [/privacy|private|anonym|פרטיות|אנונימ/i, ['privacy']],
    [/security|pentest|hack|אבטחה|סייבר/i, ['security']],
    [/server|nas|homelab|שרת/i, ['server']],
    [/program|develop|coding|תכנות|פיתוח|מתכנת/i, ['development', 'programming']],
    [/school|student|study|לימוד|סטודנט|בית ספר/i, ['student', 'education']],
    [/video|music|media|\btv\b|kodi|טלוויזיה|מדיה|סרט/i, ['media', 'multimedia']],
    [/raspberry|\barm\b/i, ['arm']]
  ];
  let history = [], busy = false, els = null, lastFocus = null;
  const lang = () => window.OSPulseI18n?.current || 'en';
  const t = key => (TEXT[lang()] || TEXT.en)[key];
  const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
  const icon = name => { const i = make('i', { className: name }); i.setAttribute('aria-hidden', 'true'); return i; };

  function localMatches(question) {
    const terms = TOPICS.filter(([re]) => re.test(question)).flatMap(([, words]) => words);
    if (!terms.length) return [];
    return (window.app?.systems || []).map(s => {
      const tags = [s.type, s.difficulty, ...(s.category || []), ...(s.useCases || []), ...(s.architecture || [])].join(' ').toLowerCase();
      return { s, score: terms.filter(w => tags.includes(w)).length };
    }).filter(x => x.score).sort((a, b) => b.score - a.score || (a.s.difficulty === 'Beginner' ? -1 : 0) - (b.s.difficulty === 'Beginner' ? -1 : 0) || a.s.name.localeCompare(b.s.name)).slice(0, 3).map(x => x.s.name);
  }

  // dir="auto" looks only at the first letter, so a Hebrew answer that starts with "4GB" or a system name came out left to right.
  function direction(text) {
    const rtl = (text.match(/[\u0590-\u08ff]/g) || []).length, ltr = (text.match(/[a-z\u00c0-\u024f\u0400-\u04ff]/gi) || []).length;
    return rtl && rtl >= ltr / 2 ? 'rtl' : 'ltr';
  }

  // textContent only: an answer can never become HTML.
  function say(who, text) {
    const el = make('div', { className: `advisor-msg ${who}`, textContent: text, dir: direction(text) });
    els.log.append(el); els.log.scrollTop = els.log.scrollHeight; return el;
  }
  function offer(names) {
    const box = make('div', { className: 'advisor-options' });
    for (const name of names) {
      const system = [...(window.app?.systems || []), ...(window.app?.gaming || [])].find(s => s.name.toLowerCase() === String(name).toLowerCase());
      if (!system) continue;
      const b = make('button', { type: 'button' }, make('span', { textContent: system.name }), make('small', { textContent: system.difficulty || system.type }));
      b.onclick = () => { if (matchMedia('(max-width:560px)').matches) close(); window.app.open(system); };
      box.append(b);
    }
    if (box.children.length) { els.log.append(box); els.log.scrollTop = els.log.scrollHeight; }
  }
  function welcome() {
    history = []; els.log.textContent = ''; say('bot', t('hello'));
    const box = make('div', { className: 'advisor-options advisor-starters' });
    for (const q of t('starters')) { const b = make('button', { type: 'button', textContent: q }); b.onclick = () => ask(q); box.append(b); }
    els.log.append(box);
  }

  async function ask(question) {
    question = question.trim().slice(0, 600);
    if (!question || busy) return;
    busy = true; els.send.disabled = true;
    els.log.querySelector('.advisor-starters')?.remove();
    say('me', question); history.push({ role: 'user', content: question });
    const waiting = say('bot wait', t('wait'));
    const session = history;
    let messages = history.slice(-7);
    while (messages[0].role !== 'user') messages = messages.slice(1);
    let data = null, error = 'unavailable';
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(50000),
        headers: { 'Content-Type': 'application/json', apikey: window.DISTROHUB_SUPABASE_PUBLISHABLE_KEY || '' },
        body: JSON.stringify({ messages, lang: lang() })
      });
      const body = await r.json();
      if (r.ok && typeof body.reply === 'string') data = body; else error = body.error;
    } catch { /* network problem or advisor not deployed: use the catalog */ }
    busy = false; els.send.disabled = false; waiting.remove();
    if (session !== history) return; // the visitor started a new chat meanwhile
    if (data) {
      say('bot', data.reply); history.push({ role: 'assistant', content: data.reply.slice(0, 1500) });
      offer(Array.isArray(data.systems) ? data.systems : []);
    } else {
      history.pop();
      if (error === 'slow_down' || error === 'daily_limit') say('bot', t(error));
      else { const names = localMatches(question); say('bot', t(names.length ? 'basic' : 'nomatch')); offer(names); }
    }
  }

  function open() { lastFocus = document.activeElement; els.panel.hidden = false; els.fab.hidden = true; els.input.focus(); }
  function close() { els.panel.hidden = true; els.fab.hidden = false; (lastFocus?.isConnected && lastFocus !== document.body ? lastFocus : els.fab).focus(); }
  function translate() {
    els.fabText.textContent = t('open'); els.title.textContent = t('title'); els.input.placeholder = t('placeholder'); els.privacy.textContent = t('privacy');
    [[els.fab, 'open'], [els.close, 'close'], [els.reset, 'reset'], [els.send, 'send'], [els.input, 'placeholder']].forEach(([el, k]) => el.setAttribute('aria-label', t(k)));
    document.querySelectorAll('[data-advisor-label]').forEach(el => { el.textContent = t('open'); });
    if (!history.length && !busy) welcome();
  }
  function build() {
    els = { fabText: make('span'), title: make('h2', { id: 'advisorTitle' }), log: make('div', { className: 'advisor-log' }), privacy: make('p', { className: 'advisor-privacy' }) };
    els.fab = make('button', { type: 'button', className: 'advisor-fab' }, icon('fa-regular fa-comments'), els.fabText);
    els.reset = make('button', { type: 'button' }, icon('fa-solid fa-rotate-left'));
    els.close = make('button', { type: 'button' }, icon('fa-solid fa-xmark'));
    els.input = make('textarea', { rows: 1, maxLength: 600 });
    els.send = make('button', { type: 'submit' }, icon('fa-solid fa-arrow-up'));
    const form = make('form', { className: 'advisor-form' }, els.input, els.send);
    els.panel = make('section', { className: 'advisor', hidden: true }, make('div', { className: 'advisor-head' }, els.title, make('div', {}, els.reset, els.close)), els.log, form, els.privacy);
    els.panel.setAttribute('role', 'dialog'); els.panel.setAttribute('aria-labelledby', 'advisorTitle');
    els.log.setAttribute('role', 'log'); els.log.setAttribute('aria-live', 'polite');
    document.body.append(els.fab, els.panel);
    const submit = e => { e.preventDefault(); if (busy) return; const q = els.input.value; els.input.value = ''; ask(q); };
    form.addEventListener('submit', submit);
    els.input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) submit(e); });
    els.panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    els.fab.onclick = open; els.close.onclick = close; els.reset.onclick = () => { welcome(); els.input.focus(); };
    document.querySelectorAll('[data-advisor-open]').forEach(b => b.addEventListener('click', open));
    window.addEventListener('ospulse:language', translate); translate();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true }); else build();
})();
