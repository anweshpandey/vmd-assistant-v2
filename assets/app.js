// VMD Assistant AI — UI logic. Depends on: marked, hljs, assets/free-mode.js,
// assets/gateway.js and assets/commands.js (loaded before this file).
(function () {
'use strict';

const VMD_SYSTEM_PROMPT = `You are VMD Assistant AI, a world-class computational chemist and expert developer in Visual Molecular Dynamics (VMD) software, Tcl scripting, atom selection algebra, trajectory analysis, and structure visualization.
Core expertise: VMD atom selections including resid, serial, index, chain, resname, name, within X of, same residue as; trajectory analysis with measure rmsd, measure hbonds, SASA, center of mass, salt bridges; PBCTools including pbc wrap and pbc box; and publication-quality representations and Tachyon/OSPRay rendering.
Answer scientifically and practically. When asked for Tcl, provide complete runnable Tcl code in a fenced Tcl code block. Explain important selection semantics and frame/PBC assumptions. Never invent VMD commands. If a command depends on a plugin or external package, say so.`;

const QUICK_PROMPTS = [
  ['fa-cube',          'Atom selection',  'Select residues 10–50 on chain A and explain resid vs serial vs index.'],
  ['fa-bullseye',      'Binding pocket',  'Select all residues with any atom within 5 Å of a ligand named LIG.'],
  ['fa-chart-line',    'Trajectory RMSD', 'Write a complete Tcl script to calculate backbone RMSD over every trajectory frame.'],
  ['fa-wave-square',   'RMSF',            'Write a VMD Tcl script for C-alpha RMSF and save frame-independent results to a text file.'],
  ['fa-arrows-rotate', 'PBC wrapping',    'Show a robust PBCTools workflow to unwrap/fix molecules and wrap solvent around a protein.'],
  ['fa-link',          'Hydrogen bonds',  'Show how to calculate hydrogen bonds across a trajectory with VMD measure hbonds.'],
  ['fa-camera',        'Tachyon render',  'Give publication-quality VMD/Tachyon commands for a 1920×1080 render.']
];

const VMD_COMMANDS = window.VMD_COMMANDS || [];
const FREE_MODELS = window.VMD_FREE_MODELS || [];
let selectedModel = 'auto';
let selectedProvider = 'auto';

const $ = (id) => document.getElementById(id);
const chatInput = $('chat-input');
const chatView = $('view-chat');

/* ---------- Helpers ---------- */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function showToast(msg, error = false) {
  const t = $('toast');
  $('toast-text').textContent = msg;
  $('toast-icon').className = error ? 'fa-solid fa-triangle-exclamation text-rose-400 mt-0.5' : 'fa-solid fa-circle-info text-cyan-400 mt-0.5';
  t.classList.remove('translate-y-20', 'opacity-0');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => t.classList.add('translate-y-20', 'opacity-0'), 3500);
}
function copyText(s) {
  if (!navigator.clipboard) return showToast('Clipboard access failed', true);
  navigator.clipboard.writeText(s).then(() => showToast('Copied to clipboard')).catch(() => showToast('Clipboard access failed', true));
}
function autoGrow() {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 180) + 'px';
}
function enhanceCode(container) {
  container.querySelectorAll('pre').forEach(pre => {
    if (pre.querySelector('.code-actions')) return;
    const code = pre.querySelector('code')?.innerText || pre.innerText;
    const actions = document.createElement('div');
    actions.className = 'code-actions absolute top-2 right-2 flex gap-1';
    const copy = document.createElement('button');
    copy.type = 'button'; copy.textContent = 'Copy'; copy.onclick = () => copyText(code);
    const use = document.createElement('button');
    use.type = 'button'; use.textContent = 'Use'; use.onclick = () => fillPrompt(code, 'Code inserted into the prompt.');
    actions.append(copy, use);
    pre.appendChild(actions);
  });
  container.querySelectorAll('pre code').forEach(c => window.hljs && hljs.highlightElement(c));
}

/* ---------- Chat ---------- */
function appendMessage(role, text) {
  chatView.classList.add('has-chat');
  const wrap = document.createElement('div');
  wrap.className = `msg ${role}`;
  const av = document.createElement('div');
  av.className = 'msg-avatar';
  av.innerHTML = role === 'user' ? '<i class="fa-solid fa-user" aria-hidden="true"></i>' : '<i class="fa-solid fa-atom" aria-hidden="true"></i>';
  const body = document.createElement('div');
  body.className = 'msg-body' + (role === 'user' ? '' : ' markdown-body');
  if (role === 'user') body.textContent = text;
  else { body.innerHTML = marked.parse(text); enhanceCode(body); }
  wrap.append(av, body);
  $('chat-thread').appendChild(wrap);
  const scroller = $('chat-messages');
  scroller.scrollTop = scroller.scrollHeight;
  return body;
}

async function ask(query) {
  if (!query.trim()) return;
  appendMessage('user', query);
  const loading = appendMessage('assistant', '<i class="fa-solid fa-spinner fa-spin text-cyan-400"></i> Thinking…');
  loading.setAttribute('aria-busy', 'true');
  try {
    const result = await window.VMDGateway.chat({ query, model: selectedModel, provider: selectedProvider, system: VMD_SYSTEM_PROMPT });
    loading.innerHTML = marked.parse(result.text);
    enhanceCode(loading);
    setActiveModel(result.model || selectedModel);
    if (result.fallback) showToast(`Free AI fallback: ${result.fallback}`);
  } catch (e) {
    loading.innerHTML = `<span class="text-rose-400"><i class="fa-solid fa-triangle-exclamation mr-1"></i>${escapeHtml(e.message)}</span>`;
    showToast(e.message, true);
  } finally {
    loading.removeAttribute('aria-busy');
    $('chat-messages').scrollTop = $('chat-messages').scrollHeight;
  }
}

function submitPrompt() {
  const q = chatInput.value.trim();
  if (!q) return;
  chatInput.value = '';
  autoGrow();
  ask(q);
}

// Workflow cards and quick-analysis items fill the composer; the user sends with Enter.
function fillPrompt(q, message = 'Prompt ready — press Enter to send.') {
  q = String(q || '').trim();
  if (!q) return;
  switchTab('chat');
  chatInput.value = q;
  autoGrow();
  chatInput.focus();
  chatInput.setSelectionRange(q.length, q.length);
  showToast(message);
}

$('chat-form').addEventListener('submit', e => { e.preventDefault(); submitPrompt(); });
chatInput.addEventListener('input', autoGrow);
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (!e.shiftKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); submitPrompt(); }
});
$('new-chat').addEventListener('click', () => {
  $('chat-thread').innerHTML = '';
  chatView.classList.remove('has-chat');
  $('chat-messages').scrollTop = 0;
  chatInput.focus();
});

document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-workflow]');
  if (!el) return;
  e.preventDefault();
  fillPrompt(el.getAttribute('data-workflow'));
});

/* ---------- Navigation ---------- */
function switchTab(tab, navBtn) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + tab));
  const active = navBtn || document.querySelector(`.nav-btn[data-tab="${tab}"]:not([data-scroll])`);
  document.querySelectorAll('.nav-btn').forEach(b => {
    const on = b === active;
    b.classList.toggle('active-nav', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (tab === 'cheatsheet') renderCheatSheet();
  closeDrawer();
}
document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => {
  switchTab(b.dataset.tab, b);
  if (b.dataset.scroll) {
    chatView.classList.remove('has-chat');
    $(b.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}));
document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.goto)));

// Mobile drawer
const menuToggle = $('menu-toggle');
function openDrawer() {
  document.body.classList.add('nav-open');
  $('sidebar-scrim').classList.remove('hidden');
  menuToggle.setAttribute('aria-expanded', 'true');
}
function closeDrawer() {
  if (!document.body.classList.contains('nav-open')) return;
  document.body.classList.remove('nav-open');
  $('sidebar-scrim').classList.add('hidden');
  menuToggle.setAttribute('aria-expanded', 'false');
}
menuToggle.addEventListener('click', () => document.body.classList.contains('nav-open') ? closeDrawer() : openDrawer());
$('sidebar-scrim').addEventListener('click', closeDrawer);

// Quick analysis list in the sidebar
const qa = $('quick-prompts');
QUICK_PROMPTS.forEach(([icon, title, q]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'qa-card';
  b.setAttribute('data-workflow', q);
  b.innerHTML = `<span class="qa-head"><i class="fa-solid ${icon}" aria-hidden="true"></i><span class="qa-title">${escapeHtml(title)}</span></span><span class="qa-desc block">${escapeHtml(q)}</span>`;
  qa.appendChild(b);
});

/* ---------- Model menu ---------- */
const modelBtn = $('model-menu-btn');
const modelMenu = $('model-menu');
function modelDisplay(id) { return id === 'auto' ? 'Auto · Free' : (FREE_MODELS.find(x => x.id === id)?.name || id); }
function setActiveModel(id) {
  $('model-label').textContent = modelDisplay(id);
  $('active-model-note').textContent = modelDisplay(id) + ' (Cloudflare Gateway)';
}
function setMenuOpen(open) {
  modelMenu.classList.toggle('hidden', !open);
  modelBtn.setAttribute('aria-expanded', String(open));
}
function renderModelMenu() {
  modelMenu.innerHTML = '';
  const addSection = (title, items) => {
    const h = document.createElement('div');
    h.className = 'px-2 pt-2 pb-1 text-[10px] uppercase tracking-widest text-slate-400 font-bold';
    h.textContent = title;
    modelMenu.appendChild(h);
    items.forEach(([id, name, desc, enabled = true]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(id === selectedModel));
      b.disabled = !enabled;
      b.className = `w-full text-left rounded-lg px-3 py-2.5 ${enabled ? 'hover:bg-slate-800' : 'opacity-40 cursor-not-allowed'}`;
      b.innerHTML = `<div class="flex items-center justify-between gap-2"><span class="text-xs font-semibold ${enabled ? 'text-slate-100' : 'text-slate-400'}">${escapeHtml(name)}</span>${id === selectedModel ? '<i class="fa-solid fa-check text-cyan-400 text-[10px]" aria-hidden="true"></i>' : ''}</div><div class="text-[11px] text-slate-400 mt-0.5 leading-relaxed">${escapeHtml(desc)}</div>`;
      if (enabled) b.onclick = () => {
        selectedModel = id;
        selectedProvider = FREE_MODELS.find(x => x.id === id)?.provider || 'auto';
        setMenuOpen(false);
        setActiveModel(id);
        renderModelMenu();
        showToast(`Selected ${modelDisplay(id)}.`);
        modelBtn.focus();
      };
      modelMenu.appendChild(b);
    });
  };
  addSection('Free AI', [
    ['auto', 'Auto · Free', 'Automatic free routing. Never switches to a paid model.'],
    ...FREE_MODELS.filter(x => x.provider === 'openrouter').map(x => [x.id, x.name, x.description]),
    ...FREE_MODELS.filter(x => ['gemini', 'groq'].includes(x.provider)).map(x => [x.id, x.name, x.description])
  ]);
  addSection('Coming later', [
    ['paid-openai', 'OpenAI / GPT', 'Paid API account required.', false],
    ['paid-claude', 'Anthropic / Claude', 'Paid API account required.', false],
    ['paid-deepseek', 'DeepSeek API', 'Paid DeepSeek API account required.', false],
    ['paid-gemini', 'Gemini paid API', 'Paid Gemini API account required.', false]
  ]);
  const note = document.createElement('div');
  note.className = 'px-3 py-2.5 text-[11px] text-slate-400 bg-slate-900/60 rounded-lg mt-2';
  note.innerHTML = '<strong class="text-slate-200">Free-only:</strong> Auto never falls back to paid providers.';
  modelMenu.appendChild(note);
}
modelBtn.addEventListener('click', () => setMenuOpen(modelMenu.classList.contains('hidden')));
document.addEventListener('click', e => {
  if (!e.target.closest('#model-menu-btn') && !e.target.closest('#model-menu')) setMenuOpen(false);
});

/* ---------- Command library ---------- */
let activeCat = 'all';
function renderCategories() {
  const el = $('category-buttons');
  el.innerHTML = '';
  ['all', 'selections', 'trajectory', 'pbc', 'tcl', 'graphics'].forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c === 'all' ? 'All' : c;
    b.setAttribute('aria-pressed', String(activeCat === c));
    b.className = `px-3 py-1.5 rounded-lg text-xs capitalize ${activeCat === c ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'}`;
    b.onclick = () => { activeCat = c; renderCategories(); renderCheatSheet(); };
    el.appendChild(b);
  });
}
function renderCheatSheet() {
  const q = $('cheatsheet-search').value.toLowerCase();
  const list = VMD_COMMANDS.filter(x => (activeCat === 'all' || x.category === activeCat) &&
    [x.title, x.syntax, x.description, ...x.tags].join(' ').toLowerCase().includes(q));
  const g = $('cheatsheet-grid');
  g.innerHTML = list.length ? '' : '<div class="panel rounded-xl p-8 text-center text-xs text-slate-400 col-span-full">No commands match your search.</div>';
  list.forEach(x => {
    const c = document.createElement('div');
    c.className = 'panel rounded-xl p-4';
    c.innerHTML = `<div class="flex justify-between gap-2"><span class="text-[10px] uppercase tracking-wider px-2 py-1 rounded-full bg-slate-800 text-cyan-300">${escapeHtml(x.category)}</span><button type="button" class="ask-c text-[11px] text-slate-300 hover:text-cyan-300"><i class="fa-solid fa-wand-magic-sparkles mr-1" aria-hidden="true"></i>Ask AI</button></div><h3 class="font-semibold text-sm text-white mt-2">${escapeHtml(x.title)}</h3><p class="text-xs text-slate-400 mt-1 leading-relaxed">${escapeHtml(x.description)}</p><pre class="code-block mt-2 text-xs text-cyan-300"><code class="language-tcl">${escapeHtml(x.example)}</code></pre>`;
    c.querySelector('.ask-c').onclick = () => fillPrompt(`Explain the VMD command '${x.title}' (syntax: ${x.syntax}) with step-by-step examples and a Tcl script.`);
    g.appendChild(c);
  });
  enhanceCode(g);
}
$('cheatsheet-search').addEventListener('input', renderCheatSheet);
renderCategories();
renderCheatSheet();

/* ---------- Snippets (local only) ---------- */
const SNIP_KEY = 'vmd_assistant_v2_snippets';
function getSnips() { try { return JSON.parse(localStorage.getItem(SNIP_KEY) || '[]'); } catch { return []; } }
function saveSnips(a) { localStorage.setItem(SNIP_KEY, JSON.stringify(a)); renderSnippets(); }
function renderSnippets() {
  const g = $('snippets-grid');
  const a = getSnips();
  g.innerHTML = '';
  if (!a.length) {
    g.innerHTML = '<div class="panel rounded-xl p-8 text-center text-xs text-slate-400 col-span-full">No saved snippets yet. Add your first Tcl script.</div>';
    return;
  }
  a.forEach((s, i) => {
    const c = document.createElement('div');
    c.className = 'panel rounded-xl p-4';
    c.innerHTML = `<div class="flex justify-between"><div><div class="text-[10px] uppercase text-emerald-400">${escapeHtml(s.tag || 'Tcl')}</div><h3 class="font-semibold text-sm mt-1">${escapeHtml(s.title)}</h3></div><button type="button" class="del text-slate-400 hover:text-rose-400" aria-label="Delete snippet ${escapeHtml(s.title)}"><i class="fa-solid fa-trash" aria-hidden="true"></i></button></div><pre class="code-block mt-3 text-xs"><code class="language-tcl">${escapeHtml(s.code)}</code></pre>`;
    c.querySelector('.del').onclick = () => { a.splice(i, 1); saveSnips(a); showToast('Snippet deleted'); };
    g.appendChild(c);
  });
  enhanceCode(g);
}
renderSnippets();

/* ---------- Modals ---------- */
let lastFocus = null;
function openModal(id, focusId) {
  lastFocus = document.activeElement;
  const m = $(id);
  m.classList.replace('hidden', 'flex');
  ($(focusId) || m.querySelector('input,textarea,button'))?.focus();
}
function closeModal(id) {
  const m = $(id);
  if (m.classList.contains('hidden')) return;
  m.classList.replace('flex', 'hidden');
  lastFocus?.focus?.();
}
document.querySelectorAll('[data-modal]').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); });
  m.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...m.querySelectorAll('button,input,textarea,a[href]')].filter(el => !el.disabled && el.offsetParent);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  closeModal('snippet-modal');
  closeModal('feedback-modal');
  setMenuOpen(false);
  closeDrawer();
});

$('new-snippet').onclick = () => openModal('snippet-modal', 'snippet-title');
$('close-snippet').onclick = () => closeModal('snippet-modal');
$('save-snippet').onclick = () => {
  const title = $('snippet-title').value.trim(), tag = $('snippet-tag').value.trim(), code = $('snippet-code').value.trim();
  if (!title || !code) return showToast('Title and script are required', true);
  const a = getSnips();
  a.unshift({ title, tag, code });
  saveSnips(a);
  ['snippet-title', 'snippet-tag', 'snippet-code'].forEach(id => { $(id).value = ''; });
  closeModal('snippet-modal');
  showToast('Snippet saved locally');
};

$('feedback-btn').onclick = () => openModal('feedback-modal', 'feedback-text');
$('close-feedback').onclick = () => closeModal('feedback-modal');
$('feedback-close-2').onclick = () => closeModal('feedback-modal');
$('feedback-github').onclick = () => {
  const msg = $('feedback-text').value.trim();
  if (!msg) return showToast('Please enter your feedback first.', true);
  const title = encodeURIComponent('VMD Assistant AI feedback');
  const body = encodeURIComponent(msg + '\n\n---\nSent from VMD Assistant AI');
  window.open(`https://github.com/anweshpandey/vmd-assistant-v2/issues/new?title=${title}&body=${body}`, '_blank', 'noopener');
};

/* ---------- Gateway status ---------- */
function setGatewayStatus(state, main, sub) {
  const el = $('gateway-status');
  el.dataset.state = state;
  el.querySelector('.status-main').textContent = main;
  el.querySelector('.status-sub').textContent = sub;
}

renderModelMenu();
setActiveModel('auto');
autoGrow();
(async () => {
  try {
    const s = await window.VMDGateway.health();
    if (s && s.ok) setGatewayStatus('online', 'Free AI · Online', 'Powered by Cloudflare');
    else setGatewayStatus('offline', 'Free AI · Offline', 'Gateway unavailable');
  } catch {
    setGatewayStatus('offline', 'Free AI · Offline', 'Gateway unavailable');
  }
})();
})();
