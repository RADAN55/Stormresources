{
const E = window.ELP;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href = u => /^(https?:|\.\/)/.test(u) ? u : E.HUB + u; // ./ = a folder in this site
const ORDER = ['k2','g35','g68','g912'];
const DOMAINS = ['word','listen','read','speak','write'];

/* ---------- storage (optional) ---------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem('elpk12:'+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('elpk12:'+k, JSON.stringify(v)); }catch(e){} }
};

/* ---------- dates ---------- */
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayNum = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const key = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const pretty = d => d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
const SET0 = dayNum(new Date(2026, 11, 13));

/* The day's items: different strides keep the pairings changing */
function pick(band, d){
  const B = E.BANDS[band], n = dayNum(d), m = (a, s) => ((n * s) % a.length + a.length) % a.length;
  return { v:B.V[m(B.V,5)], l:B.L[m(B.L,3)], r:B.R[m(B.R,7)], s:B.S[m(B.S,1)], w:B.W[m(B.W,9)],
    c:E.COACH[m(E.COACH,1)], no: n - SET0 + 1 };
}

/* ---------- speech: phone-safe ---------- */
const synth = window.speechSynthesis;
let voices = [], rate = store.get('rate', 0.9), voiceName = store.get('voice', '');
function loadVoices(){
  if(!synth) return;
  voices = synth.getVoices().filter(v => /^en/i.test(v.lang));
  voices.sort((a,b) => (b.localService - a.localService) || (/en-US/i.test(b.lang) - /en-US/i.test(a.lang)));
  document.querySelectorAll('select.voice').forEach(fillVoices);
}
function fillVoices(sel){
  sel.innerHTML = voices.length ? voices.map(v => `<option${v.name===voiceName?' selected':''}>${esc(v.name)}</option>`).join('') : '<option>Default voice</option>';
}
if(synth){ loadVoices(); synth.onvoiceschanged = loadVoices; }
/* Call only from a tap: phones need the tap to allow sound */
function say(text, btn){
  if(!synth){ note(btn, 'Audio is not available in this browser.'); return; }
  try{
    if(synth.speaking || synth.pending) synth.cancel();
    synth.resume();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find(x => x.name === voiceName) || voices[0];
    if(v){ u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = rate;
    if(btn){ btn.setAttribute('aria-busy','true'); u.onend = u.onerror = () => btn.removeAttribute('aria-busy'); }
    synth.speak(u);
  }catch(e){ note(btn, 'Audio could not start. Tap Test audio, then try again.'); }
}
function note(btn, msg){ const p = btn && btn.closest('.task, .audio')?.querySelector('.fb'); if(p){ p.textContent = msg; p.className = 'fb no'; } }

/* ---------- daily set ---------- */
let offset = 0;
function setHTML(band, d){
  const B = E.BANDS[band], p = pick(band, d), done = store.get('done:'+band+':'+key(d), {});
  const count = DOMAINS.filter(k => done[k]).length;
  const k2 = band === 'k2';
  const choice = (q, i, id) => `<p class="q">${esc(q.q)}</p><div class="opts" role="group">${q.c.map((c,j)=>`<button class="opt" data-q="${id}" data-i="${j}" data-a="${q.a}">${esc(c)}</button>`).join('')}</div><p class="fb" data-fb="${id}" role="status"></p>`;
  const tiles = k2 ? shuffle(p.w.tiles.replace(/\.$/,'').split(' '), dayNum(d)) : [];
  return `
  <div class="sethead">
    <div><div class="kicker">${esc(B.name)} · Set ${p.no > 0 ? p.no : 'preview'}</div><h2>${esc(pretty(d))}</h2></div>
    <div class="datebar">
      <button data-nav="-1" aria-label="Previous day" ${offset<=-7?'disabled':''}>‹</button>
      <button data-nav="0" style="padding:0 14px">Today</button>
      <button data-nav="1" aria-label="Next day" ${offset>=7?'disabled':''}>›</button>
      <div class="meter" aria-label="${count} of 5 done">${DOMAINS.map(k=>`<i class="${done[k]?'on':''}"></i>`).join('')} ${count}/5</div>
    </div>
  </div>
  <div class="set" data-band="${band}" data-date="${key(d)}">
    <div class="task word ${done.word?'done':''}" data-k="word">
      <div class="big">${esc(p.v[0])}</div>
      <p><strong>Word of the day.</strong> ${esc(p.v[1])}.</p>
      <p class="es">Spanish: ${esc(p.v[2])}</p>
      <p>“${esc(p.v[3])}”</p>
      <div class="play" style="grid-column:1/-1"><button class="btn sm" data-say="${esc(p.v[0]+'. '+p.v[3])}">Hear it</button><button class="btn sm ghost" data-mark="word">${done.word?'Learned ✓':'I can use it'}</button></div>
    </div>

    <div class="task ${done.listen?'done':''}" data-k="listen">
      <div class="th"><h3>Listening</h3><span class="tag">${done.listen?'Done':'Listen'}</span></div>
      <p>Tap Play and listen. You can play it twice.</p>
      <div class="play"><button class="btn sm" data-say="${esc(p.l.s)}">▶ Play</button><button class="btn sm ghost" data-show>Show the words</button></div>
      <p class="passage" hidden>${esc(p.l.s)}</p>
      ${choice(p.l, 0, 'listen')}
    </div>

    <div class="task ${done.read?'done':''}" data-k="read">
      <div class="th"><h3>Reading</h3><span class="tag">${done.read?'Done':'Read'}</span></div>
      <div class="passage"><h4>${esc(p.r.t)}</h4><p>${esc(p.r.p)}</p></div>
      ${k2?`<div class="play"><button class="btn sm ghost" data-say="${esc(p.r.t+'. '+p.r.p)}">Read it to me</button></div>`:''}
      ${p.r.qs.map((q,i)=>choice(q,i,'read'+i)).join('')}
    </div>

    <div class="task ${done.speak?'done':''}" data-k="speak">
      <div class="th"><h3>Speaking</h3><span class="tag">${done.speak?'Done':'Speak'}</span></div>
      <p><strong>${esc(p.s.p)}</strong></p>
      <div class="frame">${esc(p.s.f)}</div>
      <div class="play"><button class="btn sm" data-timer="${k2?20:band==='g912'?60:40}">Start talking · <span class="timer">${k2?20:band==='g912'?60:40}</span>s</button><button class="btn sm ghost" data-say="${esc(p.s.m)}">Hear a model</button></div>
      <p class="model" hidden>${esc(p.s.m)}</p>
      <div class="checks">
        <label><input type="checkbox" data-chk="speak"> I answered the question.</label>
        <label><input type="checkbox" data-chk="speak"> I used the frame${k2?'':' and added a reason'}.</label>
        <label><input type="checkbox" data-chk="speak"> I spoke for the whole time.</label>
      </div>
    </div>

    <div class="task ${done.write?'done':''}" data-k="write">
      <div class="th"><h3>Writing</h3><span class="tag">${done.write?'Done':'Write'}</span></div>
      ${k2 ? `
        <p>Tap the words to build the sentence. Start with a capital letter.</p>
        <div class="built" data-built aria-label="Your sentence"></div>
        <div class="tiles">${tiles.map(t=>`<button data-tile>${esc(t)}</button>`).join('')}</div>
        <div class="play"><button class="btn sm ghost" data-say="${esc(p.w.tiles)}">Hear the sentence</button><button class="btn sm ghost" data-reset>Start over</button></div>
        <p class="fb" data-fb="tiles" role="status"></p>
        <input type="hidden" data-goal="${esc(p.w.tiles.replace(/\.$/,''))}">`
      : `
        <p><strong>${esc(p.w.p)}</strong></p>
        <div class="frame">${esc(p.w.f)}</div>
        <div class="wb" aria-label="Word bank">${p.w.b.map(w=>`<button data-wb>${esc(w)}</button>`).join('')}</div>
        <label class="small" for="w-${band}">Your writing (stays on this device)</label>
        <textarea id="w-${band}" data-text="${band}:${key(d)}" data-n="${p.w.n}">${esc(store.get('text:'+band+':'+key(d),''))}</textarea>
        <p class="small"><span data-count>0</span> words · goal ${p.w.n}</p>
        <div class="checks">
          <label><input type="checkbox" data-chk="write"> I answered the prompt.</label>
          <label><input type="checkbox" data-chk="write"> I used two words from the bank.</label>
          <label><input type="checkbox" data-chk="write"> I checked capitals and periods.</label>
        </div>`}
    </div>

    <div class="coach"><strong>Coach note · ${esc(p.c[0])}</strong><p style="margin:0">${esc(p.c[1])}</p></div>
    <div class="audio">
      <button class="btn sm ghost" data-test>Test audio</button>
      <label>Voice <select class="voice" aria-label="Voice"></select></label>
      <label>Speed <select data-rate aria-label="Speed"><option value="0.7"${rate==0.7?' selected':''}>Slow</option><option value="0.9"${rate==0.9?' selected':''}>Normal</option><option value="1.05"${rate==1.05?' selected':''}>Quick</option></select></label>
      <span class="small">Synthesized voice from this device. No sound? Turn off silent mode and tap Test audio.</span>
      <p class="fb" role="status" style="width:100%"></p>
    </div>
  </div>`;
}

function shuffle(orig, seed){
  const a = orig.slice(); let s = seed % 2147483647 || 1;
  for(let i = a.length - 1; i > 0; i--){ s = s * 16807 % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if(a.join(' ') === orig.join(' ') && a.length > 1) a.push(a.shift());
  return a;
}

function mark(box, k){
  const set = box.closest('.set'), band = set.dataset.band, dk = set.dataset.date;
  const done = store.get('done:'+band+':'+dk, {}); if(done[k]) return;
  done[k] = 1; store.set('done:'+band+':'+dk, done);
  const t = set.querySelector(`[data-k="${k}"]`); t.classList.add('done');
  const tag = t.querySelector('.tag'); if(tag) tag.textContent = 'Done';
  const m = set.parentElement.querySelector('.meter'), n = DOMAINS.filter(x => done[x]).length;
  if(m){ m.querySelectorAll('i').forEach((i,j) => i.classList.toggle('on', j < n)); m.lastChild.textContent = ' ' + n + '/5'; m.setAttribute('aria-label', n + ' of 5 done'); }
  if(k === 'word'){ const b = t.querySelector('[data-mark]'); if(b) b.textContent = 'Learned ✓'; }
  renderToday();
}

function renderSet(el, band){
  const d = addDays(today(), offset);
  el.innerHTML = setHTML(band, d);
  el.querySelectorAll('select.voice').forEach(fillVoices);
  el.querySelectorAll('textarea[data-text]').forEach(countWords);
}
function countWords(t){
  const n = (t.value.trim().match(/\S+/g) || []).length;
  const c = t.closest('.task').querySelector('[data-count]'); if(c) c.textContent = n;
}

/* one listener for every set on the page */
let timerId = null;
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  const host = b.closest('[data-host]');
  if(b.dataset.nav !== undefined){ const v = +b.dataset.nav; offset = v === 0 ? 0 : Math.max(-7, Math.min(7, offset + v)); if(host) renderSet(host, host.dataset.host); return; }
  if(b.dataset.say !== undefined){ say(b.dataset.say, b); return; }
  if(b.hasAttribute('data-test')){ say('Hello! The audio is working. Let’s practice English today.', b); const f = b.closest('.audio').querySelector('.fb'); f.textContent = 'If you heard a voice, audio is ready.'; f.className = 'fb ok'; return; }
  if(b.hasAttribute('data-show')){ const p = b.closest('.task').querySelector('.passage'); p.hidden = !p.hidden; b.textContent = p.hidden ? 'Show the words' : 'Hide the words'; return; }
  if(b.dataset.mark){ mark(b, b.dataset.mark); return; }
  if(b.classList.contains('opt')){
    const task = b.closest('.task'), q = b.dataset.q, right = b.dataset.i === b.dataset.a;
    b.closest('.opts').querySelectorAll('.opt').forEach(o => o.classList.remove('wrong'));
    b.classList.add(right ? 'right' : 'wrong');
    const fb = task.querySelector(`[data-fb="${q}"]`);
    fb.textContent = right ? 'Correct!' : 'Not quite. Look again and try another answer.';
    fb.className = 'fb ' + (right ? 'ok' : 'no');
    const needed = task.querySelectorAll('.opts').length, got = task.querySelectorAll('.opt.right').length;
    if(got >= needed) mark(b, task.dataset.k);
    return;
  }
  if(b.dataset.timer){
    const span = b.querySelector('.timer'), start = +b.dataset.timer; let left = start;
    clearInterval(timerId); span.textContent = left;
    timerId = setInterval(() => { left--; span.textContent = Math.max(left,0); if(left <= 0){ clearInterval(timerId); const m = b.closest('.task').querySelector('.model'); if(m) m.hidden = false; } }, 1000);
    return;
  }
  if(b.hasAttribute('data-tile')){
    const task = b.closest('.task'), built = task.querySelector('[data-built]');
    const c = document.createElement('button'); c.textContent = b.textContent; c.dataset.back = '1'; built.appendChild(c); b.remove();
    checkTiles(task); return;
  }
  if(b.dataset.back){ const task = b.closest('.task'); const t = document.createElement('button'); t.dataset.tile = ''; t.textContent = b.textContent; task.querySelector('.tiles').appendChild(t); b.remove(); checkTiles(task); return; }
  if(b.hasAttribute('data-reset')){ const task = b.closest('.task'); task.querySelectorAll('[data-built] button').forEach(x => { const t = document.createElement('button'); t.dataset.tile=''; t.textContent = x.textContent; task.querySelector('.tiles').appendChild(t); x.remove(); }); checkTiles(task); return; }
  if(b.hasAttribute('data-wb')){ const t = b.closest('.task').querySelector('textarea'); t.value = (t.value + (t.value && !/\s$/.test(t.value) ? ' ' : '') + b.textContent + ' '); t.focus(); t.dispatchEvent(new Event('input', {bubbles:true})); return; }
  if(b.id === 'copyFrames'){ const txt = [...document.querySelectorAll('#bFrames li')].map(li => li.textContent).join('\n'); const msg = $('#copyMsg');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => msg.textContent = 'Copied.').catch(() => msg.textContent = 'Copy did not work here. Select the frames and copy them.'); return; }
});
function checkTiles(task){
  const goal = task.querySelector('[data-goal]').dataset.goal, got = [...task.querySelectorAll('[data-built] button')].map(x => x.textContent).join(' ');
  const left = task.querySelectorAll('.tiles button').length, fb = task.querySelector('[data-fb="tiles"]');
  if(left) { fb.textContent = ''; fb.className = 'fb'; return; }
  if(got === goal){ fb.textContent = 'Yes! ' + goal + '.'; fb.className = 'fb ok'; mark(task, 'write'); }
  else { fb.textContent = 'All the words are used, but the order is different. Tap a word to move it back.'; fb.className = 'fb no'; }
}
document.addEventListener('change', e => {
  const t = e.target;
  if(t.matches('select.voice')){ voiceName = t.value; store.set('voice', voiceName); document.querySelectorAll('select.voice').forEach(s => s.value = voiceName); }
  if(t.matches('[data-rate]')){ rate = +t.value; store.set('rate', rate); }
  if(t.matches('[data-chk]')){ const task = t.closest('.task'); const all = [...task.querySelectorAll('[data-chk]')]; if(all.every(c => c.checked)) mark(t, t.dataset.chk); }
});
document.addEventListener('input', e => {
  const t = e.target; if(!t.matches('textarea[data-text]')) return;
  store.set('text:' + t.dataset.text, t.value); countWords(t);
});

/* ---------- cards ---------- */
const resCard = r => `<a class="res" href="${esc(href(r.u))}"><span>${esc(r.k)}</span><strong>${esc(r.t)}</strong><p>${esc(r.d)}</p></a>`;
function renderToday(){
  const d = today();
  $('#todayLine').textContent = 'Today’s practice · ' + pretty(d);
  $('#todayCards').innerHTML = ORDER.map(b => {
    const B = E.BANDS[b], p = pick(b, d), done = store.get('done:'+b+':'+key(d), {}), n = DOMAINS.filter(k => done[k]).length;
    return `<a class="tcard" href="#${b}" style="--t:${B.tone}"><span class="kicker" style="margin:0">${esc(B.name)}</span><b>${esc(p.v[0])}</b><small>Word of the day · ${esc(p.v[2])}</small><small>Reading: ${esc(p.r.t)}</small><span class="go">${n ? n + ' of 5 done · keep going' : 'Start today’s set'} →</span></a>`;
  }).join('');
}
function renderHome(){
  renderToday();
  $('#campusCards').innerHTML = E.CAMPUS.map(c => `<a class="cc" href="${esc(c.u)}" style="--c:${c.c}"><span>${esc(c.k)}</span><h3>${esc(c.t)}</h3><p>${esc(c.d)}</p><span class="go">Open the campus →</span></a>`).join('');
  const all = () => { const q = $('#q').value.trim().toLowerCase(); const list = E.RES.filter(r => !q || (r.t + ' ' + r.d + ' ' + r.k).toLowerCase().includes(q)); $('#allRes').innerHTML = list.length ? list.map(resCard).join('') : '<p>No match. Try a shorter word.</p>'; };
  $('#q').oninput = all; all();
}
function renderBand(b){
  const B = E.BANDS[b];
  document.querySelector('[data-view=band]').style.setProperty('--t', B.tone);
  $('#bHead').innerHTML = `<div class="wrap"><div class="kicker" style="color:#C8C4DE">EL Publishing</div><h1>${esc(B.name)}</h1><p>${esc(B.lede)}</p><div class="chips">${ORDER.map(x => `<a class="chip${x===b?' on':''}" href="#${x}">${esc(E.BANDS[x].short)}</a>`).join('')}<a class="chip" href="#teachers">Teachers</a><a class="chip" href="#families">Families</a></div></div>`;
  const host = $('#bSet'); host.dataset.host = b; renderSet(host, b);
  const list = E.RES.filter(r => r.b.split(' ').includes(b));
  $('#bResT').textContent = list.length + ' resources for ' + B.name.toLowerCase();
  $('#bRes').innerHTML = list.map(resCard).join('');
  $('#bFrames').innerHTML = B.frames.map(f => `<li>${esc(f)}</li>`).join('');
  $('#bRout').innerHTML = B.routines.map(r => `<div><b>${esc(r[0])}</b><p>${esc(r[1])}</p></div>`).join('');
  $('#bWing').textContent = 'The ELPA21 Academy campus has spec sheets and practice rooms for the ' + B.wings + '. Many Voices Academy holds every EL Publishing resource in one walkable school.';
  $('#copyMsg').textContent = '';
}
let acBand = store.get('acBand', 'g912');
function renderAcademy(){
  $('#acChips').innerHTML = ORDER.map(x => `<button class="chip" aria-pressed="${x===acBand}" data-ac="${x}">${esc(E.BANDS[x].name)}</button>`).join('');
  const host = $('#acSet'); host.dataset.host = acBand; renderSet(host, acBand);
}
document.addEventListener('click', e => { const c = e.target.closest('[data-ac]'); if(!c) return; acBand = c.dataset.ac; store.set('acBand', acBand); offset = 0; renderAcademy(); });

function renderTeachers(){
  $('#tRes').innerHTML = E.RES.filter(r => r.b.split(' ').includes('t')).map(resCard).join('');
  const feed = $('#feed');
  if(feed.dataset.loaded) return; feed.dataset.loaded = '1';
  const fallback = () => { feed.innerHTML = `<a href="${E.HUB}today-in-el.html"><strong>Open Today in EL on the hub</strong><br><small>Today’s picks and the full feed, updated every morning.</small></a>`; };
  fallback();
  const url = location.hostname === 'radan55.github.io' ? '/everyteacher/daily/feed.json' : E.HUB + 'daily/feed.json';
  try{
    fetch(url, {cache:'no-cache'}).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
      const items = (j.items || []).filter(i => i.bucket === 'el').slice(0, 6);
      if(!items.length) return;
      feed.innerHTML = items.map(i => `<a href="${esc(/^https?:/.test(i.link)?i.link:'#')}"><strong>${esc(i.title)}</strong><br><small>${esc(i.source)} · ${esc(i.date)}</small></a>`).join('') + `<a href="${E.HUB}today-in-el.html"><strong>See the full feed →</strong></a>`;
      $('#feedNote').textContent = 'The newest English learner teaching articles, updated ' + (j.updated ? String(j.updated).slice(0,10) : 'daily') + ' on the EL Publishing hub.';
    }).catch(() => {});
  }catch(e){}
}
const TIPS = [
  ['Talk in your home language. A strong first language helps English grow.', 'Hable en su idioma. Un idioma materno fuerte ayuda a que el inglés crezca.'],
  ['Read together for 15 minutes a day, in any language.', 'Lean juntos 15 minutos al día, en cualquier idioma.'],
  ['Ask one question about school each day: What did you learn today?', 'Haga una pregunta sobre la escuela cada día: ¿Qué aprendiste hoy?'],
  ['Do today’s practice set together on a phone. It takes about 15 minutes.', 'Hagan juntos la práctica de hoy en un teléfono. Toma unos 15 minutos.']
];
function renderFamilies(){
  $('#tips').innerHTML = TIPS.map(t => `<div><p><strong>${esc(t[0])}</strong></p><p class="es" lang="es">${esc(t[1])}</p></div>`).join('');
  $('#fRes').innerHTML = E.RES.filter(r => r.b.split(' ').includes('f')).map(resCard).join('');
}

/* ---------- routing on plain #names ---------- */
function route(){
  const h = (location.hash || '#home').slice(1);
  const view = ORDER.includes(h) ? 'band' : (['home','academy','teachers','families'].includes(h) ? h : 'home');
  document.querySelectorAll('[data-view]').forEach(s => s.hidden = s.dataset.view !== view);
  document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (view === 'home' ? 'home' : h)));
  document.querySelectorAll('nav a[aria-current]').forEach(a => a.setAttribute('aria-current','page'));
  offset = 0;
  if(view === 'home') renderHome();
  if(view === 'band') renderBand(h);
  if(view === 'academy') renderAcademy();
  if(view === 'teachers') renderTeachers();
  if(view === 'families') renderFamilies();
  const t = { home:'EL Publishing K–12', academy:'Daily Academy · EL Publishing', teachers:'For teachers · EL Publishing', families:'For families · EL Publishing' };
  document.title = view === 'band' ? E.BANDS[h].name + ' · EL Publishing' : t[view];
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();

/* the date can change while the page is open */
let lastKey = key(today());
setInterval(() => { const k = key(today()); if(k !== lastKey){ lastKey = k; route(); } }, 60000);
}
