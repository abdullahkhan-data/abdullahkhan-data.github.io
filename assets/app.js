/* =====================================================================
   EDIT YOUR LINKS HERE. Leave a link empty ('') to hide its button.
   ===================================================================== */
const EMAIL = ['abdullahkhancsc', 'gmail.com'].join('@');
const PHONE = ['+966', '54', '425', '7949'];           // shown as +966 54 425 7949
const PHONE_RAW = PHONE.join('');
const WA_MSG = 'Hi Abdullah, I found your portfolio and would like to discuss an AI project.';

const LINKS = {
  toptal:   '',   // e.g. 'https://www.toptal.com/resume/your-name'
  linkedin: 'https://www.linkedin.com/in/ak901d',
  github:   'https://github.com/abdullahkhan-data',
  booking:  'https://topmate.io/abdullah_khan',
  cv:       'Abdullah_Khan_AI_Engineer_CV.pdf',
  whatsapp: 'https://wa.me/' + PHONE_RAW.slice(1) + '?text=' + encodeURIComponent(WA_MSG),
  phone:    'tel:' + PHONE_RAW
};

/* Contact form: get a free access key at https://web3forms.com (enter your email,
   the key arrives by email) and paste it here. Until then the form opens the
   visitor's email app with the brief already filled in. */
const WEB3FORMS_KEY = 'f6b3d601-c59b-47a7-bc59-2e2fac3d5559';

/* =====================================================================
   CASE STUDIES: edit data/cases.json, then run `uv run --python 3.12 tools/build.py`.
   The build writes assets/cases.js (window.CASES), the static cards in index.html
   and the crawlable pages in /work/<id>/.
   ===================================================================== */
const CASES = window.CASES || [];

/* =====================================================================
   Helpers
   ===================================================================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

/* links */
$$('[data-link]').forEach(a => {
  const url = LINKS[a.dataset.link];
  if (url) { a.href = url; if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } }
  else a.classList.add('hidden');
});
$('#phoneText').textContent = PHONE.join(' ');
$('#waText').textContent = PHONE.join(' ') + ' · usually replies fast';
$('#emailText').textContent = EMAIL;
$('#yr').textContent = new Date().getFullYear();

/* =====================================================================
   Work grid
   ===================================================================== */
const grid = $('#workGrid');
/* Cards are static links to /work/<id>/ (rendered by tools/build.py). With JS, a plain
   click opens the same case in a side panel instead; modifier-clicks still open the page. */

const FILTER_NAMES = { all: 'all areas', platform: 'LLM platforms', agents: 'agents & RAG', multimodal: 'multimodal', data: 'data & ML' };
$$('.filter').forEach(f => f.addEventListener('click', () => {
  $$('.filter').forEach(x => x.setAttribute('aria-pressed', x === f));
  const k = f.dataset.f;
  let shown = 0;
  $$('.wcard').forEach(card => {
    const match = k === 'all' || card.dataset.cat.split(' ').includes(k);
    card.classList.toggle('out', !match);
    card.classList.remove('pop');
    if (match) { shown++; void card.offsetWidth; card.classList.add('pop', 'in'); }
  });
  grid.classList.toggle('filtered', k !== 'all');
  $('#fcount').textContent = k === 'all' ? '' : `Showing ${shown} of ${CASES.length} case studies · ${FILTER_NAMES[k]}`;
}));

/* spotlight that follows the mouse */
document.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest('.wcard, .cap');
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  el.style.setProperty('--my', (e.clientY - r.top) + 'px');
});

/* =====================================================================
   Case study panel (deep-linkable: #case-<id>)
   ===================================================================== */
const modal = $('#modal'), body = $('#mBody');
let current = -1, lastFocus = null;

function renderCase(i) {
  const c = CASES[i];
  const tpl = document.getElementById('dg-' + c.id);
  const list = xs => `<ul>${xs.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
  body.innerHTML = `
    <div class="eyebrow">${esc(c.client)}</div>
    <h2 id="mTitle">${esc(c.title)}</h2>
    <p class="sum">${esc(c.summary)}</p>
    <div class="cs-grid">
      <h3 class="cs-k">Problem</h3><p>${esc(c.context)}</p>
      ${c.constraints ? `<h3 class="cs-k">Constraints</h3>${list(c.constraints)}` : ''}
      <h3 class="cs-k">Approach</h3>${list(c.approach)}
      <h3 class="cs-k">Impact</h3><div><div class="results">${c.results.map(r => `<div class="result"><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div>${c.measured ? `<p class="note"><strong>How it was measured:</strong> ${esc(c.measured)}</p>` : ''}${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}</div>
      <h3 class="cs-k">My role</h3><p>${esc(c.role || '')}</p>
      <h3 class="cs-k">Stack</h3><div class="tags" style="margin:0">${c.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
    </div>
    <figure class="diagram"><div class="diagram-head"><span>Architecture</span><span>simplified · no client data</span></div>${tpl ? tpl.innerHTML : ''}</figure>
    <p class="more-link"><a href="work/${encodeURIComponent(c.id)}/">Open as a full page <span aria-hidden="true">→</span></a></p>`;
  $('#mCrumb').textContent = `Case study ${String(i + 1).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')}`;
  $('.panel').scrollTop = 0;
}
function openCase(i, push = true) {
  if (i < 0) return;
  current = (i + CASES.length) % CASES.length;
  renderCase(current);
  if (!modal.classList.contains('open')) { lastFocus = document.activeElement; }
  modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  if (push) history.replaceState(null, '', '#case-' + CASES[current].id);
  setTimeout(() => $('.panel [data-close]').focus(), 50);
}
function closeCase() {
  modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  history.replaceState(null, '', '#work');
  if (lastFocus) lastFocus.focus();
}
grid.addEventListener('click', e => {
  const card = e.target.closest('.wcard'); if (!card) return;
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const i = CASES.findIndex(c => c.id === card.dataset.id);
  if (i < 0) return; // no data: follow the link to the static page
  e.preventDefault();
  openCase(i);
});
$$('[data-close]').forEach(b => b.addEventListener('click', closeCase));
$('#mPrev').addEventListener('click', () => openCase(current - 1));
$('#mNext').addEventListener('click', () => openCase(current + 1));
function caseFromHash() {
  const m = location.hash.match(/^#case-([\w-]+)/);
  if (m) { const i = CASES.findIndex(c => c.id === m[1]); if (i >= 0) openCase(i, false); }
}
window.addEventListener('hashchange', caseFromHash);
caseFromHash();

/* =====================================================================
   Command palette (Ctrl/Cmd + K)
   ===================================================================== */
const cmdk = $('#cmdk'), cin = $('#cmdkInput'), clist = $('#cmdkList');
const COMMANDS = [
  ...CASES.map((c, i) => ({ label: c.title, hint: 'case study', run: () => openCase(i) })),
  ...[['work', 'Case studies'], ['capabilities', 'Capabilities'], ['engage', 'Work with me'], ['process', 'How I work'], ['experience', 'Experience'], ['journey', 'From coursework to production'], ['labs', 'Open source & demos'], ['stack', 'Stack'], ['about', 'Education & feedback'], ['faq', 'FAQ'], ['contact', 'Contact']]
    .map(([id, label]) => ({ label, hint: 'section', run: () => document.getElementById(id).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) })),
  { label: 'Copy email address', hint: 'action', run: copyEmail },
  { label: 'Send a project brief', hint: 'action', run: () => { document.getElementById('cform').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); setTimeout(() => $('#cform input[name=name]').focus(), 500); } },
  { label: 'Message on WhatsApp', hint: 'link', run: () => window.open(LINKS.whatsapp, '_blank', 'noopener') },
  { label: 'Download CV (PDF)', hint: 'link', run: () => { location.href = LINKS.cv; } },
  { label: 'Capability statement (PDF)', hint: 'link', run: () => { location.href = 'Abdullah_Khan_Capability_Statement.pdf'; } },
  { label: 'All case studies (pages)', hint: 'link', run: () => { location.href = 'work/'; } },
  { label: 'Toggle light / dark theme', hint: 'action', run: toggleTheme },
  ...['toptal', 'linkedin', 'github', 'booking'].filter(k => LINKS[k]).map(k => ({ label: ({ toptal: 'Open Toptal profile', linkedin: 'Open LinkedIn', github: 'Open GitHub', booking: 'Book a call' }[k]), hint: 'link', run: () => window.open(LINKS[k], '_blank', 'noopener') }))
];
let sel = 0, filtered = COMMANDS;
function drawCmds() {
  const q = cin.value.trim().toLowerCase();
  filtered = COMMANDS.filter(c => c.label.toLowerCase().includes(q) || c.hint.includes(q));
  sel = Math.min(sel, Math.max(filtered.length - 1, 0));
  clist.innerHTML = filtered.length
    ? filtered.map((c, i) => `<li role="option" id="cmd-${i}" aria-selected="${i === sel}" class="${i === sel ? 'sel' : ''}" data-i="${i}">${esc(c.label)}<span>${c.hint}</span></li>`).join('')
    : '<li role="option" aria-disabled="true">No results</li>';
  if (filtered.length) { cin.setAttribute('aria-activedescendant', 'cmd-' + sel); const el = document.getElementById('cmd-' + sel); if (el) el.scrollIntoView({ block: 'nearest' }); }
  else cin.removeAttribute('aria-activedescendant');
}
function openCmdk() { cmdk.classList.add('open'); cin.value = ''; sel = 0; drawCmds(); setTimeout(() => cin.focus(), 10); }
function closeCmdk() { cmdk.classList.remove('open'); }
function runCmd(i) { const c = filtered[i]; if (!c) return; closeCmdk(); c.run(); }
$('#cmdkBtn').addEventListener('click', openCmdk);
cin.addEventListener('input', () => { sel = 0; drawCmds(); });
clist.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) runCmd(+li.dataset.i); });
cmdk.addEventListener('click', e => { if (e.target === cmdk) closeCmdk(); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk.classList.contains('open') ? closeCmdk() : openCmdk(); return; }
  if (cmdk.classList.contains('open')) {
    if (e.key === 'Escape') closeCmdk();
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % filtered.length; drawCmds(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + filtered.length) % filtered.length; drawCmds(); }
    else if (e.key === 'Enter') runCmd(sel);
    return;
  }
  if (modal.classList.contains('open')) {
    if (e.key === 'Escape') closeCase();
    else if (e.key === 'ArrowRight') openCase(current + 1);
    else if (e.key === 'ArrowLeft') openCase(current - 1);
    else if (e.key === 'Tab') { // keep focus inside the panel
      const f = $$('.panel button, .panel a[href]').filter(x => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  }
});

/* =====================================================================
   Theme, email, nav, progress
   ===================================================================== */
function isDark() {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
}
function toggleTheme() {
  document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch (e) {}
}
$('#themeBtn').addEventListener('click', toggleTheme);

function copyEmail() {
  const done = () => toast('Email copied: ' + EMAIL);
  if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(done, () => { location.href = 'mailto:' + EMAIL; });
  else location.href = 'mailto:' + EMAIL;
}
$('#copyEmail').addEventListener('click', copyEmail);

/* live clock: shows visitors when I'm working */
(function clock() {
  const el = $('#clock'); if (!el) return;
  const fmt = tz => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(new Date());
  const tick = () => { el.textContent = `${fmt('Asia/Riyadh')} in Riyadh · ${fmt('America/Los_Angeles')} in San Francisco`; };
  tick(); setInterval(tick, 30000);
})();

/* contact form */
(function form() {
  const f = $('#cform'), st = $('#fstatus'), btn = $('#fsend');
  if (!f) return;
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (d.botcheck) return;
    let ok = true;
    ['name', 'email', 'message'].forEach(n => {
      const el = f.elements[n];
      const bad = !el.value.trim() || (n === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
      el.classList.toggle('invalid', bad); if (bad) ok = false;
    });
    if (!ok) { st.className = 'fstatus err'; st.textContent = 'Please add your name, a valid email and a short message.'; return; }
    const subject = `Project brief from ${d.name}${d.company ? ' (' + d.company + ')' : ''}`;
    const text = `Name: ${d.name}\nEmail: ${d.email}\nCompany: ${d.company || '-'}\nEngagement: ${d.engagement}\nStart: ${d.timeline}\n\n${d.message}`;
    if (!WEB3FORMS_KEY) {
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      st.className = 'fstatus ok'; st.textContent = 'Your email app should open with the brief filled in. If it doesn’t, email ' + EMAIL + '.';
      return;
    }
    btn.disabled = true; st.className = 'fstatus'; st.textContent = 'Sending…';
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject, from_name: 'Portfolio website', replyto: d.email, name: d.name, email: d.email, company: d.company, engagement: d.engagement, timeline: d.timeline, message: d.message })
      });
      const j = await r.json();
      if (!j.success) throw new Error(j.message);
      f.reset(); st.className = 'fstatus ok'; st.textContent = 'Thanks, your brief is in my inbox. I’ll reply within one business day.';
    } catch (err) {
      st.className = 'fstatus err'; st.textContent = 'Couldn’t send just now. Please email ' + EMAIL + ' or use WhatsApp.';
    } finally { btn.disabled = false; }
  });
})();

const fab = $('.wa-fab');
const nav = $('#nav'), bar = $('#progress');
const sections = $$('main section[id]');
const navLinks = $$('.nav-links a');
function onScroll() {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  nav.classList.toggle('scrolled', y > 10);
  if (fab) fab.classList.toggle('show', y > innerHeight * 0.8);
  bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  let active = '';
  for (const s of sections) if (s.offsetTop - 120 <= y) active = s.id;
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + active));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* =====================================================================
   Reveal on scroll + count-up
   ===================================================================== */
if ('IntersectionObserver' in window && !reduced) {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(el); });

  const co = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
    const tick = now => {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    el.textContent = '0'; requestAnimationFrame(tick); co.unobserve(el);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach(el => co.observe(el));
} else {
  $$('.reveal').forEach(el => el.classList.add('in'));
}

/* =====================================================================
   Typed line
   ===================================================================== */
(function typed() {
  const el = $('#typed'); if (!el || reduced) return;
  const words = ['LLM platforms', 'AI agents', 'guarded RAG', 'Arabic NLP', 'GPU inference', 'MLOps pipelines'];
  let w = 0, i = words[0].length, dir = -1, hold = 30;
  setInterval(() => {
    if (document.hidden) return;
    if (hold > 0) { hold--; return; }
    i += dir;
    if (dir > 0 && i >= words[w].length) { dir = -1; hold = 30; }
    else if (dir < 0 && i <= 0) { dir = 1; w = (w + 1) % words.length; hold = 4; }
    el.textContent = words[w].slice(0, Math.max(i, 0));
  }, 60);
})();

/* =====================================================================
   Hero network canvas (a slowly drifting graph of nodes)
   ===================================================================== */
(function network() {
  const cv = $('#net'); if (!cv) return;
  const ctx = cv.getContext('2d');
  let W, H, pts = [], raf, mouse = { x: -999, y: -999 };
  const dpr = Math.min(devicePixelRatio || 1, 2);
  function color() { return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#34d3be'; }
  function size() {
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (W * H) / 16000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.6 + .6 }));
  }
  function draw() {
    const c = color();
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!reduced) { p.x += p.vx; p.y += p.vy; }
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    ctx.strokeStyle = c; ctx.fillStyle = c;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
        if (d < 15000) { ctx.globalAlpha = (1 - d / 15000) * .35; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      const md = (a.x - mouse.x) ** 2 + (a.y - mouse.y) ** 2;
      if (md < 30000) { ctx.globalAlpha = (1 - md / 30000) * .6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!reduced) raf = requestAnimationFrame(draw);
  }
  const hero = $('.hero');
  hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  new IntersectionObserver(([en]) => { cancelAnimationFrame(raf); if (en.isIntersecting) draw(); }).observe(hero);
  addEventListener('resize', () => { size(); if (reduced) draw(); });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) draw(); });
  size(); draw();
})();
