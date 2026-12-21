// app.js — สลับฉาก + ลูกเล่น 2D  (ข้อความทั้งหมดแก้ที่ config.js)
// ?preview = หน้าแก้ไข (editor/) ส่งข้อมูลที่กำลังกรอกมาให้ดูตัวอย่าง ไม่ต้องบันทึกไฟล์
const C = (() => {
  try {
    if (!/[?&]preview\b/.test(location.search)) return CONFIG;
    const c = JSON.parse(localStorage.getItem('xmas-draft')).cfg;
    c.photos?.forEach((p, i) => p.src ||= `images/photos/${i % 6 + 1}.jpg`);   // ช่องที่ยังไม่ใส่รูป = โชว์ภาพตัวอย่าง
    c.music = ''; return c;
  } catch { return CONFIG; }
})();
// {to} / {from} ในข้อความ = ชื่อจาก names (เปลี่ยนชื่อที่เดียว เปลี่ยนทั้งเว็บ)
(function fill(o) { for (const k in o) if (typeof o[k] === 'string' && k !== 'src') o[k] = o[k].replaceAll('{to}', C.names.to).replaceAll('{from}', C.names.from); else if (o[k] && typeof o[k] === 'object' && k !== 'names') fill(o[k]); })(C);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const make = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text != null ? { textContent: text } : {});
const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };  // เล่นแอนิเมชันซ้ำ

// ของในถาด -> ไฟล์สติกเกอร์ / จุดวางของ (x%, y%) เรียงตามลำดับที่ของจะไปติด
const ART = { ball: 'item-ball', candy: 'item-candy', gift: 'item-gift', heart: 'item-heart', roseRed: 'item-rosered', roseWhite: 'item-rosewhite', tulip: 'item-tulip', poinsettia: 'item-poinsettia', pine: 'item-pine' };
const SLOTS = {
  tree: [[50, 47], [31, 73], [50, 27], [69, 73], [36, 57], [64, 57], [50, 79], [41, 37], [59, 37], [40, 66], [60, 66], [76, 80]],
  bouquet: [[50, 30], [34, 33], [66, 33], [50, 17], [38, 21], [62, 21], [22, 38], [78, 38], [50, 40]]
};

// ---------- ข้อความจาก config ----------
const get = p => p.split('.').reduce((o, k) => o?.[k], C);
$$('[data-t]').forEach(e => e.textContent = get(e.dataset.t) ?? '');
document.title = `Merry Christmas ${C.names.to}`;

// ---------- รูป (โหลดทีหลัง) ----------
// รูปของลูกค้า: ไม่เจอไฟล์ตามชื่อ = ลองนามสกุลอื่นให้เอง (.jpg .jpeg .png .webp) / ไม่เจอเลย = fail()
const EXT = ['.jpg', '.jpeg', '.png', '.webp', '.JPG', '.JPEG', '.PNG'];
function photo(img, src, fail) {
  const base = src.replace(/\.[^./]+$/, ''), tries = [src, ...EXT.map(e => base + e).filter(x => x !== src)];
  let i = 0; img.onerror = () => { if (++i < tries.length) img.src = tries[i]; else { img.onerror = null; fail?.(); } };
  img.src = src;
}
const pol = (p, lazy = true) => {
  const f = make('figure', 'pol'), m = make('img');
  m.alt = ''; if (lazy) m.loading = 'lazy'; photo(m, p.src);
  f.append(m, make('figcaption', '', p.caption)); return f;
};
if (C.photos?.length) {
  photo($('#outp img'), C.photos[0].src);
  $('.stash').append(...C.photos.map(p => pol(p)));
  const four = C.photos.slice(0, 4);
  $('.pics.top').append(...four.slice(0, 2).map(p => pol({ src: p.src })));
  $('.pics.bot').append(...four.slice(2).map(p => pol({ src: p.src })));
}

// ---------- เพลง ----------
const music = $('#music'), mBtn = $('#musicBtn');
if (C.music) music.src = C.music; else mBtn.hidden = true;     // ไม่มีเพลง = ซ่อนปุ่มเพลง
const setMusic = on => { on ? music.play().catch(() => {}) : music.pause(); mBtn.classList.toggle('off', !on); };
mBtn.onclick = () => setMusic(music.paused);
document.addEventListener('click', function first(e) {        // เบราว์เซอร์มือถือให้เล่นเสียงหลังแตะจอเท่านั้น
  if (e.target.closest('#musicBtn')) return;
  document.removeEventListener('click', first); if (C.music) setMusic(true);
});

// ---------- หิมะ + หัวใจ/ดาวกากเพชรลอย (canvas เดียว) ----------
const SPR = new Image(); SPR.src = 'images/sprites.webp';   // สติกเกอร์ 6 ชิ้นเรียงแนวนอน ชิ้นละ 96px (เรนเดอร์จาก Blender)
(() => {
  const cv = $('#snow'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, raf = 0;
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
  const mk = top => {
    const sp = Math.random() < .3;                          // 3 ใน 10 เป็นหัวใจ/ดาว ที่เหลือเป็นหิมะ
    return { x: Math.random() * W, y: top ? -24 : Math.random() * H, r: sp ? 8 + Math.random() * 7 : 1.2 + Math.random() * 2.2,
      v: sp ? .22 + Math.random() * .3 : .35 + Math.random() * .6, p: Math.random() * 7, a: Math.random() * 6, s: (Math.random() - .5) * .02, k: sp ? Math.random() * 6 | 0 : -1 };
  };
  const flakes = Array.from({ length: calm ? 14 : 30 }, () => mk());   // ไม่เกิน 80
  function draw() {
    g.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.v * (calm ? .4 : 1); f.p += .012; f.x += Math.sin(f.p) * .35; f.a += f.s;
      if (f.y > H + 24) Object.assign(f, mk(1));
      if (f.k >= 0) {
        if (!SPR.complete) continue;
        g.save(); g.translate(f.x, f.y); g.rotate(Math.sin(f.a) * .5); g.drawImage(SPR, f.k * 96, 0, 96, 96, -f.r, -f.r, f.r * 2, f.r * 2); g.restore(); continue;
      }
      g.beginPath(); g.arc(f.x, f.y, f.r + 1.4, 0, 7); g.fillStyle = 'rgba(170,180,205,.22)'; g.fill();
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fillStyle = '#fff'; g.fill();
    }
    raf = requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) draw(); });
  draw();
})();

// ---------- เสียงกรุ๊งกริ๊งแบบกล่องดนตรี (สร้างเสียงเอง ไม่ใช้ไฟล์) / เงียบตามปุ่มเพลง ----------
const sfx = (() => {
  let ac = null;
  const NOTE = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];   // โด เร มี ซอล ลา โด
  const tone = (f, t, vol = .045) => {
    for (const [mul, v] of [[1, vol], [2.01, vol * .25]]) {
      const o = ac.createOscillator(), gn = ac.createGain(); o.frequency.value = f * mul;
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v, t + .006); gn.gain.exponentialRampToValueAtTime(.0001, t + .9);
      o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + 1);
    }
  };
  const ready = () => { if (music.paused) return false; ac ??= new AudioContext(); ac.resume?.(); return true; };
  return {
    ping() { if (ready()) tone(NOTE[Math.random() * 5 | 0], ac.currentTime); },
    yay() { if (ready()) [0, 2, 3, 5].forEach((n, i) => tone(NOTE[n], ac.currentTime + i * .11, .05)); },   // ไล่เสียงขึ้นตอนถูก
    shutter() {                                             // แชะ-แชะ ชัตเตอร์กล้อง (เสียงซ่า 2 จังหวะสั้น ๆ)
      if (!ready()) return;
      const r = ac.sampleRate, n = r * .12 | 0, b = ac.createBuffer(1, n, r), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) { const k = i < n * .4 ? i : i - n * .4; d[i] = (Math.random() * 2 - 1) * Math.exp(-k / (r * .008)) * (i < n * .4 ? .9 : .6); }
      const src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = .3; src.buffer = b; src.connect(g).connect(ac.destination); src.start();
    }
  };
})();

// แตะของที่กดได้ = หัวใจ/ดาวเล็ก ๆ เด้งขึ้นมา (แตะที่ว่างไม่มีอะไร จะได้ไม่รก)
document.addEventListener('pointerdown', e => {
  if (e.button > 0 || !e.target.closest('button, canvas, .pol, .stub, .b, .env, .gbox, .machine, .cap, #cam')) return;
  const t = make('i', 'tap'); t.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--k:${Math.random() * 6 | 0};--r:${(Math.random() - .5) * 50 | 0}deg`;
  document.body.append(t); setTimeout(() => t.remove(), 950); sfx.ping();
});

// ---------- วงปากกาวาดเอง (ใช้แทนพลุตอนถูก) ----------
// ok = วง + ติ๊ก / ring = วงอย่างเดียว / no = ขีดกากบาท / heart = หัวใจเล็ก ๆ ท้ายข้อความ
function mark(el, kind = 'ok', delay = 0) {
  const P = 10, W = el.offsetWidth + P * 2, H = el.offsetHeight + P * 2, ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'), d = [], j = () => (Math.random() - .5) * 3;
  svg.setAttribute('class', 'mark'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.style.cssText = `left:${-P}px;top:${-P}px;width:${W}px;height:${H}px`;
  if (kind === 'ok' || kind === 'ring') {                   // วงรีมือ วนเกินรอบนิดนึงเหมือนวาดจริง
    let path = ''; const a0 = -2.4 + j() * .1;
    for (let i = 0; i <= 30; i++) {
      const a = a0 + i / 30 * 2.12 * Math.PI, k = 1 + .035 * Math.sin(i * 1.3) + (i > 26 ? .06 : 0);
      path += (i ? 'L' : 'M') + (W / 2 + Math.cos(a) * (W / 2 - 4) * k).toFixed(1) + ' ' + (H / 2 + Math.sin(a) * (H / 2 - 4) * k).toFixed(1);
    }
    d.push(path);
  }
  if (kind === 'ok') d.push(`M${W - 8 + j()} ${H / 2 + 4} l9 11 l${22 + j()} -30`);      // ติ๊กอยู่นอกวงทางขวา
  if (kind === 'no') { const c = W / 2, h = Math.min(W * .16, 46); d.push(`M${c - h} ${H * .28 + j()} L${c + h} ${H * .72}`, `M${c + h - 2} ${H * .26} L${c - h + j()} ${H * .74}`); }   // กากบาทตรงกลางคำ
  if (kind === 'heart') { const x = W - 4, y = H / 2 - 2; d.push(`M${x} ${y + 9} c-9 -6 -12 -12 -7 -16 c3 -2 6 -1 7 3 c1 -4 4 -5 7 -3 c5 4 2 10 -7 16`); }
  getComputedStyle(el).position === 'static' && (el.style.position = 'relative');
  el.append(svg);
  let t = delay;
  for (const pd of d) {
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', pd); svg.append(p);
    const L = p.getTotalLength(), dur = Math.min(.25 + L / 900, .8);
    p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect();
    p.style.transition = `stroke-dashoffset ${dur}s ${t}s ease-in-out`; p.style.strokeDashoffset = 0; t += dur;
  }
  return svg;
}

// ---------- ฉาก ----------
const SCENES = {
  gift(el) {   // แตะกล่อง -> แตะซอง -> แตะการ์ด (กันแตะเบิ้ลระหว่างแอนิเมชัน 0.9 วิ)
    const steps = [['#gbox', 'open'], ['#env', 'read'], ['.letter-card']];
    let s = 0, t = 0, g3 = null;
    use3D(el).then(x => g3 = x);                            // กล่อง 3D มาแทนกล่องวาดเมื่อโหลดเสร็จ
    el.onclick = e => {
      const [sel, cls] = steps[s];
      if (Date.now() - t < 900 || !e.target.closest(sel)) return;
      t = Date.now(); s++;
      if (s === 1) g3?.open();
      cls ? el.classList.add(cls) : next();
    };
  },

  code(el) {
    const pin = String(C.code.pin), tags = $('#tags');
    tags.innerHTML = '<i></i>'.repeat(pin.length);
    $('#cut').replaceChildren(...[...C.code.title].map(ch => ch === ' ' ? make('br') : make('b', '', ch)));
    let v = '', busy = false, wrong = 0;
    const show = () => $$('i', tags).forEach((t, i) => t.textContent = v[i] || '');
    const help = C.code.helpAfter ?? 3, hint = $('.hint', el);
    $('#pad').onclick = async e => {
      const b = e.target.closest('button');
      if (!b || busy) return;
      v = b.classList.contains('del') ? v.slice(0, -1) : (v + b.textContent).slice(0, pin.length);
      show();
      if (v.length < pin.length) return;
      busy = true; await wait(250);
      if (v === pin) { mark(tags, 'ok'); sfx.yay(); await wait(1700); next(); return; }   // ถูก = วงปากกา + ติ๊ก
      replay(tags, 'shake'); navigator.vibrate?.(200); wrong++;
      if (help && wrong >= help) {                          // ผิดบ่อย = ใบ้ตัวเลขข้างหน้าให้
        const n = wrong >= help + 2 ? 4 : 2;
        hint.textContent = `${C.code.hint}  ใบ้: ขึ้นต้นด้วย ${pin.slice(0, n)}`; replay(hint, 'pop');
      }
      await wait(600); v = ''; show(); busy = false;
    };
  },

  async chat() {
    if (C.chatBg) $('#chat').style.backgroundImage = `url("${C.chatBg}")`;   // พื้นหลังแชตที่ใส่เอง
    const box = $('#msgs'), ch = $('#choices'), stat = $('#cstat'), run = box.dataset.run = Date.now();
    box.replaceChildren();                                  // เข้าฉากซ้ำ = เริ่มแชทใหม่
    const ava = $('#ava'); ava.textContent = [...C.names.from][0] ?? '';
    if (C.avatar) { const m = make('img'); m.alt = ''; photo(m, C.avatar, () => m.remove()); ava.append(m); }
    const bubble = (t, side) => {
      const b = make('div', 'b ' + side, t); b.dataset.time = new Date().toTimeString().slice(0, 5);   // เวลาจริงตอนข้อความขึ้น
      box.append(b); box.scrollTop = box.scrollHeight; return b;
    };
    let tapAt = 0, tapOn = null;                            // แตะ 2 ทีที่ข้อความ = ใส่หัวใจ
    box.onclick = e => {
      const b = e.target.closest('.b:not(.dots)'); if (!b) return;
      if (b === tapOn && Date.now() - tapAt < 400) { b.classList.toggle('loved'); tapAt = 0; } else { tapOn = b; tapAt = Date.now(); }
    };
    let mine = null;
    const ask = list => new Promise(done => {
      ch.replaceChildren(...list.map(t => { const b = make('button', '', t); b.onclick = () => { ch.classList.remove('up'); done(t); }; return b; }));
      ch.classList.add('up');
    });
    let last;
    for (const m of C.chat) {
      if (box.dataset.run != run) return;                   // มีรอบใหม่เริ่มแล้ว หยุดรอบเก่า
      if (m.say) {
        if (mine) { mine.classList.add('read'); mine = null; await wait(350); }   // อีกฝั่งอ่านแล้ว
        stat.textContent = 'กำลังพิมพ์…';
        const d = bubble('', 'l dots'); d.innerHTML = '<i></i><i></i><i></i>';
        await wait(Math.min(500 + m.say.length * 45, 2200));   // จุด ... นานตามความยาวข้อความ
        d.remove(); bubble(m.say, 'l'); stat.textContent = 'ออนไลน์'; await wait(450);
      } else { mine = bubble(await ask(m.choose), 'r'); await wait(650); }
      last = m;
    }
    mine?.classList.add('read');
    if (last?.say) await ask(['ไปต่อ']);
    next();
  },

  quiz() {
    const Q = C.quiz, qa = $('#qa'), stickers = ['cookie', 'ornament', 'bear'];
    let i = 0, score = 0, lock = false;
    const put = (sel, t) => { $(sel).textContent = t; };
    const show = () => {
      replay($('#qcard'), 'pop'); put('#qfb', '');
      if (i === Q.length) {
        const r = score / Q.length;
        put('#qn', 'สรุปผล'); put('#qq', `ตอบถูก ${score} จาก ${Q.length} ข้อ`);
        qa.replaceChildren(make('p', 'qend', C.quizEnd[r === 1 ? 2 : r >= .5 ? 1 : 0]), make('button', 'btn next', 'ไปต่อ')); return;
      }
      put('#qn', `ข้อ ${i + 1} จาก ${Q.length}`); put('#qq', Q[i].q);
      $('#qstk').src = `images/stickers/${stickers[i % 3]}.webp`;
      qa.replaceChildren(...Q[i].choices.map((t, k) => { const b = make('button', '', t); b.onclick = () => pick(b, k); return b; }));
    };
    const pick = async (b, k) => {
      if (lock) return; lock = true;
      const ok = k === Q[i].answer, right = qa.children[Q[i].answer]; score += ok;
      b.classList.add(ok ? 'ok' : 'no'); mark(b, ok ? 'ok' : 'no');   // ถูก = วง + ติ๊ก / ผิด = กากบาท แล้ววงข้อที่ถูกให้ดู
      if (!ok && right) { right.classList.add('ok'); mark(right, 'ring', .45); }
      ok ? sfx.yay() : navigator.vibrate?.(80);
      put('#qfb', ok ? 'ถูกต้องงง' : 'ผิดน้าาา');
      await wait(1600); i++; lock = false; show();
    };
    show();
  },

  gacha(el) {
    const pool = [...C.gacha.coupons].sort(() => Math.random() - .5), hint = $('#gHint'), again = $('#again');
    let left = Math.min(C.gacha.spins, pool.length), st = 'idle', g3 = null;
    use3D(el).then(x => g3 = x);                            // ตู้ 3D มาแทนตู้วาดเมื่อโหลดเสร็จ
    const spin = async () => {
      if (st !== 'idle' || !left) return;
      st = 'spin'; left--; el.classList.remove('open', 'coupon'); replay(el, 'spin'); g3?.spin();
      hint.textContent = 'แตะแคปซูลเลย';
      await wait(1700); st = 'cap';
    };
    const open = async e => {
      e.stopPropagation();
      if (st !== 'cap') return; st = 'coupon';
      el.classList.add('open'); g3?.open(); $('#cText').textContent = pool.pop(); $('.cpn', el).classList.remove('torn');
      again.classList.toggle('hide', !left); $('span', again).textContent = 'เหลือ ' + left;
      await wait(400); el.classList.add('coupon'); hint.textContent = '';
    };
    if (!left) { hint.textContent = 'ไปต่อ ›'; hint.classList.add('next'); }   // ไม่มีคูปองให้สุ่ม = ข้ามไปได้เลย
    $('#machine').onclick = e => st === 'cap' ? open(e) : spin();   // หลังหมุน แตะตรงไหนของตู้ก็เปิดแคปซูล
    $('#cap').onclick = open;
    // ฉีกคูปอง: ลากส่วนล่างลง (หรือแตะ) ให้หลุดตามรอยปรุ
    const stub = $('#stub'), cpn = $('.cpn', el); let y0 = null;
    $('#kept').textContent = `ยื่นให้${C.names.from}ได้เลย`;
    const tear = () => { if (!cpn.classList.contains('torn')) { cpn.classList.add('torn'); navigator.vibrate?.(30); } };
    stub.onpointerdown = e => { y0 = e.clientY; stub.setPointerCapture(e.pointerId); };
    stub.onpointermove = e => { if (y0 != null && e.clientY - y0 > 26) { y0 = null; tear(); } };
    stub.onpointerup = () => { if (y0 != null) tear(); y0 = null; };
    again.onclick = () => { st = 'idle'; el.classList.remove('coupon', 'open', 'spin'); g3?.reset(); hint.textContent = 'แตะตู้เพื่อหมุน'; spin(); };
  },

  tree: arrange,
  bouquet,

  photos(el) {
    const P = C.photos, z = $('#zoom'), out = $('#outp');
    let i = 0, ready = false, tz = 0;
    setTimeout(() => ready = true, 1700);   // รอข้อความเกริ่นจบก่อน
    const zoom = () => { photo($('img', z), P[i].src); $('figcaption', z).textContent = P[i].caption; z.classList.remove('hide'); replay(z, 'dev'); tz = Date.now(); };
    let c3 = null; use3D(el).then(x => c3 = x);              // กล้อง 3D มาแทนกล้องวาดเมื่อโหลดเสร็จ
    const snap = async () => { await c3?.shoot(); sfx.shutter(); replay(el, 'flash'); };
    $('#cam').onclick = async () => {
      if (c3?.dragged() || !ready || el.classList.contains('shot')) return;   // เพิ่งลากหมุนกล้อง = ไม่ถ่าย
      el.classList.add('shot'); await snap();
    };
    out.onclick = () => { if (el.classList.contains('shot') && z.classList.contains('hide') && !el.classList.contains('end')) zoom(); };
    z.onclick = () => {
      if (Date.now() - tz < 500) return;
      photo($('img', out), P[i].src); out.classList.add('stack');
      if (++i < P.length) { snap(); zoom(); } else { z.classList.add('hide'); el.classList.add('end'); }
    };
  },

  letter(el) {
    // ข้อความค่อย ๆ ขึ้นทีละบรรทัด แล้วลายเซ็นวาดเอง
    const txt = $('.txt', el), card = $('.card', el);
    txt.replaceChildren(...C.letter.split('\n').map(l => make('span', 'ln', l)));
    $('.sign text', el).textContent = C.names.from;
    const io = new IntersectionObserver(async ([en]) => {
      if (!en.isIntersecting) return; io.disconnect();
      for (const l of $$('.ln', txt)) { l.classList.add('show'); await wait(l.textContent.trim() ? 420 : 120); }
      card.classList.add('signed');
    }, { threshold: .25 });
    io.observe(card);
    // ลากรูปโพลารอยด์เล่นได้
    let z = 3;
    $$('.pics .pol', el).forEach(p => {
      let sx = 0, sy = 0, x = 0, y = 0;
      p.onpointerdown = e => { p.setPointerCapture(e.pointerId); sx = e.clientX - x; sy = e.clientY - y; p.classList.add('drag'); p.style.zIndex = ++z; };
      p.onpointermove = e => { if (!p.classList.contains('drag')) return; x = e.clientX - sx; y = e.clientY - sy; p.style.translate = `${x}px ${y}px`; };
      p.onpointerup = p.onpointercancel = () => p.classList.remove('drag');
    });
    $('#restart').onclick = () => location.reload();
  }
};

// กล่องของขวัญ / ตู้กาชา แบบ 3D (ถ้าโหลดไม่ได้ใน 6 วิ ใช้แบบวาดต่อไป)
async function use3D(el) {
  try { const x = await Promise.race([window.X3Dready, wait(6000)]); return x ? await x.prop(el) : null; } catch { return null; }
}

// ปุ่มในถาด: แตะ = tap() / ลากไปปล่อย = drop(x, y)  (คืนค่า false = วางไม่ได้ ปุ่มจะสั่น)
function trayDrag(b, el, tap, drop) {
  b.onpointerdown = e => {
    if (el.classList.contains('done') || e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY; let g = null;
    const mv = m => {
      if (!g && Math.hypot(m.clientX - x0, m.clientY - y0) > 8) { g = make('img', 'drag'); g.src = b.querySelector('img').src; g.alt = ''; document.body.append(g); }
      if (g) g.style.transform = `translate(${m.clientX}px,${m.clientY}px)`;
    };
    const end = u => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (u.type === 'pointercancel') return g?.remove();
      const ok = g ? drop(u.clientX, u.clientY) : tap(); g?.remove();
      if (ok === false) replay(b, 'no');
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  };
}

// ต้นคริสต์มาส (และช่อดอกไม้แบบ 2D สำรอง): ถาดของ + จุดวาง (3D ถ้าโหลดได้ ไม่งั้นใช้ภาพ 2D)
const icon = (el, k) => el.id === 'bouquet' ? `images/flowers/${k.toLowerCase()}.webp` : ART[k] && `images/stickers/${ART[k]}.webp`;
async function arrange(el, no3D = false) {
  const c = C[el.id], slots = SLOTS[el.id], need = Math.min(c.fill ?? c.min, slots.length);
  const layer = $('.slots', el), fin = $('.finish', el), undo = $('.undo', el), placed = [];
  let v = null; const st = $('.stage', el); st.classList.add('wait');   // ระหว่างรอโมเดล โชว์ภาพ poster
  const upd = () => {
    const n = v ? v.count() : placed.length;
    $('.cnt', el).textContent = n < need ? `${n}/${need}` : '✓';
    fin.classList.toggle('hide', n < need); undo?.classList.toggle('hide', !n);
  };
  if (!no3D) try { const x = await Promise.race([window.X3Dready, wait(5000)]); if (x) v = await x.start(el, { onChange: upd }); } catch { v = null; }
  st.classList.remove('wait');
  const flat = b => {                                       // แบบ 2D: ของบินไปติดจุดถัดไป
    if (placed.length >= slots.length) return false;
    const [x, y] = slots[placed.length], a = b.getBoundingClientRect(), s = layer.getBoundingClientRect();
    const m = make('img', 'item'); m.src = b.firstChild.src; m.alt = '';
    m.style.cssText = `left:${x}%;top:${y}%;--r:${(x - 50) * .7}deg;--dx:${a.x + a.width / 2 - s.x - s.width * x / 100}px;--dy:${a.y + a.height / 2 - s.y - s.height * y / 100}px`;
    layer.append(m); placed.push(m); upd(); return true;
  };
  $('.tray', el).replaceChildren(...(c.items || c.flowers).filter(k => icon(el, k)).map(k => {   // ชื่อที่ไม่รู้จักจะถูกข้าม
    const b = make('button'); b.innerHTML = `<img src="${icon(el, k)}" alt="">`; b.setAttribute('aria-label', k);
    trayDrag(b, el, () => v ? v.add(k) : flat(b), (x, y) => v ? v.drop(k, x, y) : flat(b));
    return b;
  }));
  if (undo) undo.onclick = () => { if (v) return v.undo(); placed.pop()?.remove(); upd(); };
  fin.onclick = async () => { el.classList.add('done'); v?.finish(); sfx.yay(); await wait(1600); el.classList.add('msg'); mark($('.msgcard p', el), 'heart', .3); };
  upd();
}

// ---------- ช่อดอกไม้ 3D: เลือกห่อ -> แตะ/ลากดอกใส่ -> ห่อ ----------
const WRAP = { kraft: 'คราฟต์', korean: 'เกาหลี', dome: 'ช่อกลม', box: 'กล่องกลม' };
const FLOWER = { roseRed: 'กุหลาบแดง', rosePink: 'กุหลาบชมพู', roseWhite: 'กุหลาบขาว', rosePeach: 'กุหลาบพีช', tulip: 'ทิวลิป', gyp: 'ยิปโซ', poinsettia: 'ดอกคริสต์มาส', pine: 'กิ่งสน' };
const TIER = { 10: 'ครบ 10 ดอก ช่อเริ่มแน่น', 20: '20 ดอกแล้ว ช่อหนักมือขึ้น', 30: 'ครบ 30 ดอก เต็มช่อ' };
async function bouquet(el) {
  const c = C.bouquet, max = Math.min(c.max ?? 30, 30), need = Math.min(c.min ?? 5, max);
  const st = $('.stage', el), tray = $('.tray', el), fin = $('.finish', el), undo = $('.undo', el), ht = $('.ht', el);
  st.classList.add('wait'); let v = null;
  try { const x = await Promise.race([window.X3Dready, wait(6000)]); if (x) v = await x.bouquet(el, { max, onTier: n => tier(el, n), onChange: () => upd() }); } catch { v = null; }
  st.classList.remove('wait');
  if (!v) return arrange(el, true);                         // มือถือที่เปิด 3D ไม่ได้ = จัดช่อแบบ 2D แทน
  const wraps = (c.wraps ?? Object.keys(WRAP)).filter(k => WRAP[k]), flowers = c.flowers.filter(k => FLOWER[k]), used = [];
  let cur = null;
  const upd = () => {
    const n = v.count();
    $('.cnt', el).textContent = cur ? `${n}/${max}` : '';
    fin.classList.toggle('hide', n < need); undo.classList.toggle('hide', !n);
    if (cur) ht.textContent = n >= max ? 'เต็มช่อแล้ว ห่อได้เลย' : n ? 'ลากดอกในช่อเพื่อย้าย ลากออกนอกช่อเพื่อเอาออก' : 'แตะหรือลากดอกไม้ใส่ช่อ';
  };
  const btn = (src, label, fn, cls = '') => {
    const b = make('button', cls); b.innerHTML = `<img src="${src}" alt=""><small>${label}</small>`; b.setAttribute('aria-label', label); b.onclick = fn; return b;
  };
  const showWraps = () => {
    tray.classList.add('wr'); ht.textContent = 'เลือกแบบห่อก่อน';
    tray.replaceChildren(...wraps.map(k => btn(`images/wraps/${k}.webp`, WRAP[k], () => { cur = k; v.wrap(k); showFlowers(); }, k === cur ? 'on' : '')));
    upd();
  };
  const added = k => { used.push(k); upd(); };
  const showFlowers = () => {
    tray.classList.remove('wr');
    tray.replaceChildren(btn(`images/wraps/${cur}.webp`, 'เปลี่ยนห่อ', showWraps, 'chg'), ...flowers.map(k => {
      const b = btn(`images/flowers/${k.toLowerCase()}.webp`, FLOWER[k], null), ok = r => (r && added(k), r);
      trayDrag(b, el, () => ok(v.add(k)), (x, y) => ok(v.drop(k, x, y)));
      return b;
    }));
    upd();
  };
  undo.onclick = () => { v.undo(); used.pop(); };
  fin.onclick = async () => {
    el.classList.add('done'); sfx.yay();
    await v.finish(c.card, { to: C.names.to, from: C.names.from });
    petals(el, used); await wait(1800);
    el.classList.add('msg'); mark($('.msgcard p', el), 'heart', .3);
  };
  showWraps();
}

// ทุก 10 ดอก: ข้อความเล็ก + ประกายรอบช่อ (ไม่ระเบิด)
function tier(el, n) {
  const st = $('.stage', el), t = make('p', 'tier', TIER[n] ?? `${n} ดอก`); st.append(t); setTimeout(() => t.remove(), 2200);
  for (let i = 0; i < 12; i++) {
    const s = make('i', 'spark'), a = i / 12 * 6.283 + Math.random() * .4, d = 38 + Math.random() * 18;
    s.style.cssText = `--k:${Math.random() * 6 | 0};--x:${Math.cos(a) * d}%;--y:${Math.sin(a) * d * .8}%;animation-delay:${Math.random() * .25}s`;
    st.append(s); setTimeout(() => s.remove(), 1600);
  }
  sfx.yay();
}

// กลีบกุหลาบปลิวทั่วจอหลังห่อเสร็จ (สีตามกุหลาบที่ใส่)
function petals(el, used) {
  const col = { roseRed: 'red', rosePink: 'pink', rosePeach: 'peach', roseWhite: 'white' };
  const pick = used.map(k => col[k]).filter(Boolean); if (!pick.length) pick.push('pink', 'red');
  const n = matchMedia('(prefers-reduced-motion: reduce)').matches ? 8 : 26;
  for (let i = 0; i < n; i++) {
    const p = make('img', 'petal'); p.alt = ''; p.src = `images/petals/${pick[Math.random() * pick.length | 0]}.webp`;
    p.style.cssText = `left:${Math.random() * 100}%;--x:${(Math.random() - .5) * 140}px;--r:${(Math.random() - .5) * 900 | 0}deg;--s:${.6 + Math.random() * .6};animation-duration:${4 + Math.random() * 3}s;animation-delay:${Math.random() * 1.8}s`;
    p.onanimationend = () => p.remove(); el.append(p);
  }
}

// ---------- สลับฉาก ----------
const order = C.scenes.filter(n => $('#' + n) && (n !== 'photos' || C.photos?.length));
$$('.scene').forEach(s => order.includes(s.id) || s.remove());   // ฉากที่ไม่อยู่ใน scenes = ข้าม
let cur = -1, lockUntil = 0;
// หัวข้อแตกเป็นตัว ๆ ให้เด้ง (ตัดตามคำ + ตามตัวอักษรรวมสระ/วรรณยุกต์ ไม่ให้สระหลุด)
const segW = window.Intl?.Segmenter && new Intl.Segmenter('th', { granularity: 'word' });
const segG = window.Intl?.Segmenter && new Intl.Segmenter('th', { granularity: 'grapheme' });
if (segW) $$('h2.hand').forEach(h => {
  const t = h.textContent; let i = 0; h.setAttribute('aria-label', t);
  h.replaceChildren(...[...segW.segment(t)].map(w => {
    const s = make('span', 'wd'); s.setAttribute('aria-hidden', 'true');
    s.append(...[...segG.segment(w.segment)].map(g => { const c = make('span', 'ch', g.segment); c.style.setProperty('--i', i++); return c; }));
    return s;
  }));
});

function go(i) {
  const prev = $('.scene.on');
  if (prev) {                                               // พลิกหน้าเก่าออกไป หน้าใหม่รออยู่ข้างใต้
    prev.classList.remove('on'); prev.classList.add('flip');
    setTimeout(() => prev.classList.remove('flip'), 600);
  }
  const el = $('#' + order[cur = i]);
  el.classList.toggle('under', !!prev);
  el.classList.add('on'); lockUntil = Date.now() + 450;
  SCENES[el.id](el);
  const nx = order[i + 1] && $('#' + order[i + 1]);   // โหลดรูปของฉากถัดไประหว่างรอ
  if (nx) $$('img[loading=lazy]', nx).forEach(m => m.loading = 'eager');
  window.X3Dready?.then(x => x.preload(order[i + 1])?.catch(() => {}));   // โหลดโมเดลของฉากถัดไปไว้ก่อน
}
function next() { if (cur < order.length - 1) go(cur + 1); }
document.addEventListener('click', e => { if (Date.now() < lockUntil) { e.stopPropagation(); e.preventDefault(); } }, true);  // กันแตะเบิ้ลตอนเปลี่ยนฉาก
document.addEventListener('click', e => { if (e.target.closest('.scene.on .next')) next(); });
go(0);
