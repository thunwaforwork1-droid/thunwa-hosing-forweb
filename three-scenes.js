// three-scenes.js — ฉาก 3D ทั้งหมด (canvas เดียว renderer ตัวเดียว)
// tree  : จุดวางตอนแตะ = Slot_01.. , ของในถาด = Item_xxx , ดาว = Slot_Top  (ลากวางตรงไหนของต้นก็ได้)
// bouquet : ดูหัวข้อ "ช่อดอกไม้ 3D" ด้านล่าง
// gift  : Box + Lid (ฝาบินออก)      gacha : Knob หมุน, Capsules สั่น, Capsule_Out (Cap_Top/Cap_Bot) กลิ้งออกมา
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const FILES = { tree: 'models/tree.glb', bouquet: 'models/bouquet.glb', gift: 'models/giftbox.glb', gacha: 'models/gachapon.glb', photos: 'models/camera.glb' };
const HOST = { tree: '.stage', bouquet: '.stage', gift: '.giftwrap', gacha: '.machine', photos: '.cam' };
const TARGET = { tree: [0, .5, 0], bouquet: [0, .55, 0] };
const SHADOW = { tree: .75, bouquet: .4, gift: .55, gacha: .7, photos: .55 };
const loader = new GLTFLoader(), cache = {};
loader.setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/'));   // โมเดลบีบอัด Draco
const load = n => FILES[n] ? (cache[n] ??= loader.loadAsync(FILES[n])) : null;
const key = s => s[0].toLowerCase() + s.slice(1);           // RoseRed -> roseRed (ตรงกับชื่อใน config)

const canvas = document.createElement('canvas'); canvas.className = 'gl';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
let pr = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(pr);   // ไม่เกิน 2
const clock = new THREE.Clock();
let slow = 0, last = 0;
function watch() {                                          // มือถือช้า (ต่ำกว่า ~40 fps นาน ๆ) = ลดความละเอียดจอลงทีละขั้น ของในฉากเหมือนเดิม
  const now = performance.now(), dt = now - last; last = now;
  if (dt > 0 && dt < 200) slow = dt > 25 ? slow + 1 : Math.max(0, slow - 2);
  if (slow > 90 && pr > 1) { pr = Math.max(1, pr - .25); renderer.setPixelRatio(pr); size(); slow = 0; }
}
let view = null, ctl = null;                                // ฉาก 3D ที่เปิดอยู่

// เงาแบบวงกลมเบลอ (ไม่ใช้เงาจริง)
const blob = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(90,40,60,.35)'); r.addColorStop(1, 'rgba(90,40,60,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .002; return m;
})();

function size() {
  if (!view) return;
  const w = view.host.clientWidth, h = view.host.clientHeight;
  renderer.setSize(w, h, false); view.cam.aspect = w / h; view.cam.updateProjectionMatrix();
}
addEventListener('resize', size);

// ---------- ตัวขยับชิ้นส่วน (ใช้ร่วมกันทุกฉาก) ----------
const back = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;   // เด้งนิด ๆ ตอนจบ
const smooth = x => x * x * (3 - 2 * x);
// move(ชิ้น, { p: [dx,dy,dz], r: [rx,ry,rz], s: สเกลปลายทาง }, วินาที, หน่วง, เด้งไหม) -> Promise ตอนจบ
function move(o, { p = [0, 0, 0], r = [0, 0, 0], s = null }, dur = .5, delay = 0, bounce = false) {
  return new Promise(done => view.tw.push({
    o, dur, done, e: bounce ? back : smooth, t0: clock.getElapsedTime() + delay,
    p0: o.position.clone(), dp: new THREE.Vector3(...p), r0: o.rotation.clone(), dr: r, s0: o.scale.x, s1: s ?? o.scale.x
  }));
}

function loop() {
  if (!view || !view.el.classList.contains('on')) { view = null; return; }   // ออกจากฉาก = หยุด render
  requestAnimationFrame(loop); watch(); frame();
}
function frame() {
  const t = clock.getElapsedTime(), v = view; if (!v) return;
  v.tw = v.tw.filter(a => {
    const k = Math.min(Math.max((t - a.t0) / a.dur, 0), 1), e = a.e(k);
    a.o.position.copy(a.p0).addScaledVector(a.dp, e);
    a.o.rotation.set(a.r0.x + a.dr[0] * e, a.r0.y + a.dr[1] * e, a.r0.z + a.dr[2] * e);
    a.o.scale.setScalar(Math.max(.001, a.s0 + (a.s1 - a.s0) * e));
    if (k >= 1) a.done(); return k < 1;
  });
  v.tick?.(t);
  v.controls?.update(); renderer.render(v.scene, v.cam);
}

// ---------- โหลดโมเดล + วาง canvas ลงในฉาก ----------
async function mount(el) {
  const name = el.id, host = el.querySelector(HOST[name]);
  const gltf = await load(name), root = gltf.scene, scene = new THREE.Scene();
  blob.scale.setScalar(SHADOW[name]);
  scene.add(root, blob, new THREE.HemisphereLight(0xfff6f2, 0xe6d6ea, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-1.5, 3, 2.5); scene.add(sun);
  root.updateMatrixWorld(true);
  const glcam = gltf.cameras[0], cam = new THREE.PerspectiveCamera(glcam?.fov ?? 35, 1, .05, 50);
  if (glcam) { glcam.getWorldPosition(cam.position); glcam.getWorldQuaternion(cam.quaternion); } else cam.position.set(0, 1, 2.6);
  ctl?.dispose(); ctl = null;
  host.append(canvas); host.classList.add('is3d');
  view = { el, host, root, scene, cam, tw: [], parts: {} };
  root.traverse(o => { if (o.name) view.parts[o.name] ??= o; });
  size(); clock.start(); loop();
  return view;
}

// ต้นคริสต์มาส: แตะของ = ไปติดจุดว่างถัดไป / ลากของ = ติดตรงกิ่งที่ปล่อยนิ้ว (ชิดกิ่งที่ใกล้สุด ไม่ทับชิ้นอื่น)
// ลากของที่ติดแล้ว = ย้ายที่ / ลากออกนอกต้น = เอาออก / แตะ = แกว่ง
async function start(el, { max = 20, onChange } = {}) {
  const name = el.id, v = await mount(el), slots = [], items = {}, branches = [];
  let top = null, bow = null, lights = null;
  const under = (o, re) => { for (; o; o = o.parent) if (re.test(o.name ?? '')) return true; return false; };
  v.root.traverse(o => {
    const m = o.name.match(/^Slot_(\d+|Top)/), it = o.name.match(/^Item_([A-Za-z]+)$/);
    if (m) m[1] === 'Top' ? top = o : slots.push(o);
    else if (it) { items[key(it[1])] = o; o.visible = false; }
    else if (/^Bow/.test(o.name)) { bow = o; o.visible = false; }
    if (o.isMesh && [o.name, o.parent?.name].some(n => /^Lights/.test(n ?? ''))) { o.material = o.material.clone(); (lights ??= []).push(o.material); }   // ไฟ = Emission
    if (o.isMesh && !under(o, /^(Item_|Slot_|Bow|Lights)/)) branches.push(o);   // ไว้หาตำแหน่งกิ่งตอนลากของ
  });
  const W3 = () => new THREE.Vector3(), d = o => o.getWorldPosition(W3()).distanceTo(v.cam.position);
  slots.sort((a, b) => d(a) - d(b));                       // จุดที่หันหาคนดูได้ของก่อน
  const controls = ctl = new OrbitControls(v.cam, canvas); v.controls = controls;
  controls.target.set(...TARGET[name]); controls.enablePan = false; controls.enableDamping = true; controls.zoomSpeed = .6;
  controls.update(); controls.minPolarAngle = controls.maxPolarAngle = controls.getPolarAngle();   // หมุนรอบต้น + ซูม
  const dist = v.cam.position.distanceTo(controls.target); controls.minDistance = dist * .55; controls.maxDistance = dist * 1.2;
  v.placed = []; v.done = false; v.swing = [];
  v.tick = t => {
    if (lights) lights.forEach((m, i) => m.emissiveIntensity = v.done ? 1.2 + Math.sin(t * 5 + i * 2) : .25);
    v.swing = v.swing.filter(w => {                         // ของที่ถูกแตะ แกว่งแล้วค่อย ๆ หยุด
      const k = t - w.t0, end = k > 2.4;
      w.o.rotation.z = end ? w.r0 : w.r0 + .45 * Math.exp(-2.4 * k) * Math.sin(k * 10);
      return !end;
    });
  };
  const MIN = .085;                                         // ของ 2 ชิ้นห่างกันอย่างน้อยเท่านี้ (ไม่ทับกัน)
  const free = (p, skip) => v.placed.every(o => o === skip || o.getWorldPosition(W3()).distanceTo(p) > MIN);
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const inside = (cx, cy) => { const r = canvas.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };
  const cast = (cx, cy, list, deep) => {
    const r = canvas.getBoundingClientRect();
    ptr.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, v.cam);
    return ray.intersectObjects(list, deep)[0];
  };
  // หาจุดบนกิ่งใกล้นิ้วที่สุดที่ยังว่าง: วนหาเป็นก้นหอยรอบจุดที่ปล่อย
  const spot = (cx, cy, skip) => {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4, rr = i * 6, h = cast(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, branches, false);
      if (h && free(h.point, skip)) return h.point.clone().add(ray.ray.direction.clone().multiplyScalar(-.012));
    }
    return null;
  };
  const put = (o, p) => { v.root.add(o); o.position.copy(v.root.worldToLocal(p.clone())); o.quaternion.identity(); };
  const pop = (o, dy) => { o.position.y += dy; o.scale.setScalar(.001); move(o, { p: [0, -dy, 0], s: 1 }, .5, 0, true); };
  const fresh = k => { const o = items[k].clone(); o.visible = true; v.placed.push(o); onChange?.(); return o; };
  const remove = o => { v.placed = v.placed.filter(x => x !== o); move(o, { p: [0, -.1, 0], s: .001 }, .3).then(() => o.removeFromParent()); onChange?.(); };

  let held = null, down = null;
  canvas.addEventListener('pointerdown', e => {
    if (v.done || !v.placed.length) return;
    let o = cast(e.clientX, e.clientY, v.placed, true)?.object;
    while (o && !v.placed.includes(o)) o = o.parent;
    if (!o) return;
    e.stopImmediatePropagation(); canvas.setPointerCapture?.(e.pointerId);   // จับของอยู่ = ต้นไม่หมุน
    held = o; down = [e.clientX, e.clientY, false];
  }, { capture: true });
  canvas.addEventListener('pointermove', e => {
    if (!held) return; e.stopImmediatePropagation();
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) down[2] = true;
    const h = down[2] && cast(e.clientX, e.clientY, branches, false);
    if (h && free(h.point, held)) { held.position.copy(v.root.worldToLocal(h.point.clone())); held.quaternion.identity(); }
  }, { capture: true });
  const up = e => {
    if (!held) return; e.stopImmediatePropagation();
    const o = held; held = null;
    if (!down[2]) { if (!v.swing.some(w => w.o === o)) v.swing.push({ o, t0: clock.getElapsedTime(), r0: o.rotation.z }); }
    else if (!inside(e.clientX, e.clientY) || !cast(e.clientX, e.clientY, branches, false)) remove(o);
  };
  canvas.addEventListener('pointerup', up, { capture: true }); canvas.addEventListener('pointercancel', up, { capture: true });

  return {
    count: () => v.placed.length,
    add(k) {                                                // แตะ = จุดว่างถัดไป
      if (!items[k] || v.done || v.placed.length >= max) return false;
      const slot = slots.find(s => free(s.getWorldPosition(W3())));
      if (!slot) return false;
      const o = fresh(k); put(o, slot.getWorldPosition(W3())); pop(o, .08); return true;
    },
    drop(k, cx, cy) {                                       // ลากมาวาง: null = ปล่อยนอกจอ 3D, false = ไม่มีที่ว่างแถวนั้น
      if (!inside(cx, cy)) return null;
      if (!items[k] || v.done || v.placed.length >= max) return false;
      const p = spot(cx, cy); if (!p) return false;
      const o = fresh(k); put(o, p); pop(o, .06); return true;
    },
    undo() { const o = v.placed.at(-1); if (o) remove(o); },
    finish() {
      v.done = true; controls.autoRotate = true; controls.autoRotateSpeed = .8;
      if (top && items.star) { const s = items.star.clone(); s.visible = true; top.add(s); pop(s, .9); }
      if (bow) { bow.visible = true; bow.scale.setScalar(.001); move(bow, { s: 1 }, .5, 0, true); }
    }
  };
}

// กล่องของขวัญ / ตู้กาชา: ชิ้นส่วนขยับตามจังหวะ (คลิกยังเป็นของหน้าเว็บ)
async function prop(el) {
  const v = await mount(el), P = v.parts;
  if (el.id === 'gift') {
    let idle = true;
    v.tick = t => { if (idle) { v.root.position.y = .02 * Math.sin(t * 2.2); v.root.rotation.y = .25 * Math.sin(t * .8); } };
    return {
      open() {                                              // ฝาเด้งขึ้นแล้วปลิวไปทางขวา กล่องจมลง
        idle = false; move(v.root, { r: [0, -v.root.rotation.y, 0] }, .4);
        move(P.Lid, { p: [.05, .35, 0], r: [0, 0, -.35] }, .35).then(() => move(P.Lid, { p: [.9, .6, .2], r: [.4, 0, -1.2] }, .6));
        return move(v.root, { p: [0, -.12, 0], s: .9 }, .7, .3);
      }
    };
  }
  if (el.id === 'photos') return camera(v);
  const cap = P.Capsule_Out, home = cap.position.clone();   // ตู้กาชา
  const halves = [P.Cap_Top, P.Cap_Bot], hp = halves.map(h => h.position.clone()), hr = halves.map(h => h.rotation.clone());
  cap.visible = false;
  return {
    async spin() {                                          // หมุนปุ่ม -> แคปซูลในโหลสั่น -> แคปซูลกลิ้งออกมา
      halves.forEach((h, i) => { h.position.copy(hp[i]); h.rotation.copy(hr[i]); h.visible = true; });
      move(P.Knob, { r: [0, 0, -Math.PI * 2] }, 1);
      if (P.Capsules) move(P.Capsules, { r: [0, .5, 0] }, .5, .1).then(() => move(P.Capsules, { r: [0, -.5, 0] }, .5));
      cap.position.copy(home).add(new THREE.Vector3(0, .1, -.08)); cap.rotation.set(0, 0, 0);
      await new Promise(r => setTimeout(r, 1000)); cap.visible = true;
      return move(cap, { p: [0, -.1, .08], r: [Math.PI * 1.5, 0, 0] }, .6, 0, true);
    },
    open() {                                                // ฝาแคปซูลแยกออกจากกัน
      move(halves[0], { p: [-.03, .09, .02], r: [-.9, 0, .6] }, .45);
      return move(halves[1], { p: [.03, -.03, .03], r: [.5, 0, -.4] }, .45);
    },
    reset() { cap.visible = false; }
  };
}

// ---------- ช่อดอกไม้ 3D: เลือกห่อ -> แตะ/ลากดอกใส่ -> ดอกเบียดกันเอง ไม่ซ้อน -> ห่อ ----------
// ห่อ = Wrap_<แบบ> (ค่าใน extras: neck จุดรวมก้าน, rim ขอบปาก, r0 รัศมีปาก, dome ความโค้งโดม) ลูก Bow_ = โบว์
// ดอก = Item_<ชื่อ> (extras r = รัศมีหัวดอก) หัวดอกอยู่ที่ 0,0,0 ก้านชี้ลง
async function bouquet(el, { max = 30, onTier, onChange } = {}) {
  const v = await mount(el), P = v.parts, wraps = {}, items = {};
  for (const [n, o] of Object.entries(P)) {
    const w = n.match(/^Wrap_([A-Za-z]+)$/), it = n.match(/^Item_([A-Za-z]+)$/);
    if (w) { wraps[w[1].toLowerCase()] = o; o.visible = false; }
    if (it) { items[key(it[1])] = o; o.visible = false; }
  }
  const bq = new THREE.Group(); v.scene.add(bq);
  const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), q = new THREE.Quaternion();
  let W = null, bow = null, Rs = .2, F = [], held = null, done = false, card = null;
  const tilt = { x: 0, z: 0, vx: 0, vz: 0 }, pulse = { s: 1, v: 0 };
  const FS = 1.25;                                          // ขนาดดอกบนเว็บ (ใหญ่กว่าในไฟล์นิดนึงให้ดูเต็มช่อ)
  const radius = k => FS * (items[k].userData.r ?? .08) * (k === 'gyp' ? .6 : k === 'pine' ? 1.3 : 1);   // ยิปโซโปร่ง เบียดได้มากกว่า
  const target = () => Math.max(W.userData.r0, Math.sqrt(F.reduce((a, f) => a + f.r * f.r, 0) / .78));
  const sy = () => W ? W.userData.cur.y : 1;
  const headY = (d, f) => W.userData.rim * sy() + (W.userData.dome + Rs * .16) * (1 - Math.min(1, (d / Rs) ** 2)) + .06 + Rs * .04 + f.h;   // หัวดอกพ้นปากห่อ ตรงกลางสูงกว่าขอบ

  // กล้อง: หมุนรอบแกนตั้ง + ซูม  ระยะกล้องโตตามขนาดช่อ
  const controls = ctl = new OrbitControls(v.cam, canvas); v.controls = controls;
  controls.enablePan = false; controls.enableDamping = true; controls.zoomSpeed = .6;
  let base = 0;
  const frameCam = () => {
    const nb = 1.25 + 2.5 * Rs, ty = (W ? W.userData.rim * sy() : .4) * .8;
    if (!base) { v.cam.position.set(0, ty + .32 + Rs * .6, nb); controls.target.set(0, ty, 0); controls.update(); controls.minPolarAngle = controls.maxPolarAngle = controls.getPolarAngle(); }
    else { const off = tmp.copy(v.cam.position).sub(controls.target); off.multiplyScalar(nb / base); controls.target.y += (ty - controls.target.y) * .1; v.cam.position.copy(controls.target).add(off); }
    controls.minDistance = nb * .55; controls.maxDistance = nb * 1.35; base = nb;
  };

  function wrap(k) {                                        // เปลี่ยนห่อได้ตลอด ดอกที่ใส่แล้วยังอยู่
    const src = wraps[k] ?? Object.values(wraps)[0]; if (!src) return;
    W?.removeFromParent(); W = src.clone(); W.visible = true; bq.add(W);
    bow = W.children.find(c => /^Bow/.test(c.name)) ?? null; if (bow) bow.visible = done;
    W.userData.cur = new THREE.Vector3(.001, .001, .001); pulse.v = .06; Rs = F.length ? target() : W.userData.r0; frameCam();
  }
  // หาที่ว่างให้ดอกใหม่: ลองหลายจุด เลือกจุดที่ห่างดอกเดิมที่สุด
  function freeSpot(r) {
    const R = Math.sqrt((F.reduce((a, f) => a + f.r * f.r, 0) + r * r) / .78);
    let best = [0, 0], bd = -1;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * Math.max(0, R - r * .6), x = Math.cos(a) * d, z = Math.sin(a) * d;
      const m = F.reduce((a, f) => Math.min(a, Math.hypot(f.x - x, f.z - z) - f.r - r), 9) + (z > 0 ? .004 : 0);   // เอียงไปด้านหน้านิดนึง
      if (m > bd) { bd = m; best = [x, z]; }
    }
    return best;
  }
  function add(k, at) {
    if (!W || done || F.length >= max || !items[k]) return false;
    const r = radius(k), [x, z] = at ?? freeSpot(r);
    const o = items[k].clone(); o.visible = true; o.position.set(0, 0, 0); o.scale.setScalar(.001); bq.add(o);
    const f = { k, o, r, x, z, h: (Math.random() - .5) * .03, spin: Math.random() * 6.283, s: .001, drop: .35 };
    F.push(f); tilt.vx += (Math.random() - .5) * .05; tilt.vz += (Math.random() - .5) * .05;   // ช่อสั่นตอนใส่ดอก
    const n = F.length; if (n % 10 === 0) { pulse.v = .08; onTier?.(n); }
    return true;
  }
  function remove(f) {
    F = F.filter(x => x !== f); onChange?.();
    move(f.o, { p: [0, .15, 0], s: .001 }, .3).then(() => f.o.removeFromParent());
  }

  // ฟิสิกส์ง่าย ๆ บนแผ่นกลม (x,z): ดอกชนกัน = ผลักออกเบา ๆ แล้วนิ่ง
  function physics() {
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
        const a = F[i], b = F[j], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1e-4, m = (a.r + b.r) * .92 - d;
        if (m <= 0) continue;
        const nx = dx / d, nz = dz / d, wa = a === held ? 0 : b === held ? 1 : .5, k = m * .35;
        a.x += nx * k * wa * 2; a.z += nz * k * wa * 2; b.x -= nx * k * (1 - wa) * 2; b.z -= nz * k * (1 - wa) * 2;
      }
      for (const f of F) {
        if (f === held) continue;
        const d = Math.hypot(f.x, f.z), lim = Math.max(0, Rs * .97 - f.r * .55);
        if (d > lim) { f.x *= 1 - (d - lim) / d * .4; f.z *= 1 - (d - lim) / d * .4; }
        f.x *= .9985; f.z *= .9985;                         // ค่อย ๆ รวมเข้ากลาง ไม่ให้มีรู
      }
    }
  }
  v.tick = t => {
    if (!W) return;
    Rs += (target() - Rs) * .06; const s = Rs / W.userData.r0;
    pulse.v += (1 - pulse.s) * .2; pulse.v *= .78; pulse.s += pulse.v;
    W.userData.cur.lerp(tmp.set(s, 1 + (s - 1) * .35, s), .15); W.scale.copy(W.userData.cur).multiplyScalar(1 + (pulse.s - 1) * .5);
    physics();
    const neck = W.userData.neck * sy();
    let cx = 0, cz = 0, m = 0;
    for (const f of F) {
      const d = Math.hypot(f.x, f.z), y = headY(d, f);
      f.drop *= .85; f.s += (1 - f.s) * .18;
      f.o.position.lerp(tmp.set(f.x, y + f.drop, f.z), f === held ? .5 : .25);
      const dir = tmp.set(f.x, y - neck, f.z).normalize();
      f.o.quaternion.setFromUnitVectors(UP, dir).multiply(q.setFromAxisAngle(UP, f.spin));
      f.o.scale.setScalar(f.s * pulse.s * FS);
      if (f.wig) { const k = t - f.wig; if (k > 1.6) f.wig = 0; else f.o.rotateZ(.2 * Math.exp(-3 * k) * Math.sin(k * 14)); }
      cx += f.x * f.r * f.r; cz += f.z * f.r * f.r; m += f.r * f.r;
    }
    // ช่อเอียงตามน้ำหนักฝั่งที่ดอกเยอะ + ยิ่งเยอะยิ่งโน้มมาข้างหน้า (สปริง)
    const tx = m ? cz / m * 1.2 + F.length / max * .07 : 0, tz = m ? -cx / m * 1.2 : 0;
    tilt.vx += (Math.min(.16, tx) - tilt.x) * .04; tilt.vz += (Math.max(-.16, Math.min(.16, tz)) - tilt.z) * .04;
    tilt.vx *= .9; tilt.vz *= .9; tilt.x += tilt.vx; tilt.z += tilt.vz;
    bq.rotation.set(tilt.x, done ? bq.rotation.y : 0, tilt.z);
    blob.scale.setScalar(Rs * 2.4);
    frameCam();
  };

  // ลากดอกที่อยู่ในช่อไปที่ใหม่ / ลากออกนอกช่อ = เอาออก / แตะ = ดุ๊กดิ๊ก
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(UP.clone(), 0), hit = new THREE.Vector3();
  const toPlane = (cx, cy) => {
    const r = canvas.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
    ptr.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, v.cam);
    plane.constant = -(W ? W.userData.rim * sy() + W.userData.dome * .6 + .05 : .5);
    return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null;
  };
  let down = null;
  canvas.addEventListener('pointerdown', e => {
    if (done || !F.length) return;
    const r = canvas.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, v.cam);
    let o = ray.intersectObjects(F.map(f => f.o), true)[0]?.object;
    while (o && !F.some(f => f.o === o)) o = o.parent;
    if (!o) return;
    e.stopImmediatePropagation(); canvas.setPointerCapture?.(e.pointerId);   // ไม่ให้ช่อหมุนตอนจับดอก
    held = F.find(f => f.o === o); down = [e.clientX, e.clientY, false];
  }, { capture: true });
  canvas.addEventListener('pointermove', e => {
    if (!held) return; e.stopImmediatePropagation();
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) down[2] = true;
    const p = down[2] && toPlane(e.clientX, e.clientY); if (p) { held.x = p[0]; held.z = p[1]; held.drop = .04; }
  }, { capture: true });
  const up = e => {
    if (!held) return; e.stopImmediatePropagation();
    const f = held; held = null;
    if (!down[2]) f.wig = clock.getElapsedTime();
    else if (Math.hypot(f.x, f.z) > Rs * 1.25 || !toPlane(e.clientX, e.clientY)) remove(f);
  };
  canvas.addEventListener('pointerup', up, { capture: true }); canvas.addEventListener('pointercancel', up, { capture: true });

  return {
    wrap, add, count: () => F.length,
    drop(k, cx, cy) { const p = toPlane(cx, cy); return p ? add(k, p) : null; },   // null = ปล่อยนอกจอ 3D
    undo() { const f = F.at(-1); if (f) remove(f); },
    async finish(text, names) {                             // ผูกโบว์ + เสียบการ์ด + ช่อหมุนช้า ๆ
      done = true; held = null;
      if (bow) { bow.visible = true; bow.scale.setScalar(.001); move(bow, { s: 1 }, .55, 0, true); }
      card = await makeCard(text, names); bq.add(card);
      const a = .5, d = Rs * .62; card.position.set(Math.sin(a) * d, headY(d, { h: 0 }) + .02, Math.cos(a) * d);
      card.rotation.set(-.15, a * .5, .06); card.scale.setScalar(.001); move(card, { s: Math.max(1, Rs / .22) * 1.5 }, .6, .25, true);
      controls.autoRotate = true; controls.autoRotateSpeed = 1.2;
    }
  };
}

// กล้องอินสแตนท์: ลากหมุนดูรอบ ๆ ได้ / shoot() = บิดเลนส์ + กดชัตเตอร์ + แฟลชวาบ
function camera(v) {
  const P = v.parts, controls = ctl = new OrbitControls(v.cam, canvas); v.controls = controls;
  controls.target.set(0, .16, 0); controls.enablePan = controls.enableZoom = false; controls.enableDamping = true;
  v.cam.position.sub(controls.target).multiplyScalar(.78).add(controls.target);   // เข้าใกล้อีกนิดให้กล้องเต็มกรอบ
  controls.update(); const az = controls.getAzimuthalAngle();
  controls.minAzimuthAngle = az - 1.1; controls.maxAzimuthAngle = az + 1.1; controls.minPolarAngle = .9; controls.maxPolarAngle = 1.55;
  const fm = P.Flash?.material; if (fm) { P.Flash.material = fm.clone(); }
  let flash = 0, moved = 0, x0 = 0, y0 = 0;
  canvas.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; moved = 0; });
  canvas.addEventListener('pointermove', e => { if (e.buttons) moved = Math.max(moved, Math.hypot(e.clientX - x0, e.clientY - y0)); });
  v.tick = t => {
    v.root.position.y = .008 * Math.sin(t * 1.8);
    flash *= .88; if (P.Flash) { P.Flash.material.emissive?.setRGB(1, .97, .9); P.Flash.material.emissiveIntensity = .05 + flash * 6; }
  };
  return {
    dragged: () => moved > 8,                               // เพิ่งลากหมุนกล้อง = ไม่นับเป็นการถ่าย
    async shoot() {
      if (P.Lens) move(P.Lens, { r: [0, 0, .5] }, .18).then(() => move(P.Lens, { r: [0, 0, -.5] }, .3, 0, true));
      if (P.Shutter) await move(P.Shutter, { p: [0, -.01, 0] }, .08).then(() => move(P.Shutter, { p: [0, .01, 0] }, .15, 0, true));
      flash = 1;
    }
  };
}

// การ์ดเล็กเสียบก้าน: วาดตัวหนังสือลง canvas แล้วใช้เป็นภาพบนแผ่นการ์ด
async function makeCard(text = '', { to = '', from = '' } = {}) {
  const font = "'Playpen Sans Thai', 'Itim', sans-serif";
  await document.fonts?.load(`500 40px ${font}`).catch(() => {});
  const c = document.createElement('canvas'); c.width = 512; c.height = 352; const g = c.getContext('2d');
  g.fillStyle = '#fffaf6'; g.fillRect(0, 0, 512, 352);
  g.strokeStyle = '#e9b8c0'; g.lineWidth = 6; g.setLineDash([14, 10]); g.strokeRect(18, 18, 476, 316);
  g.fillStyle = '#a8414f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = [to && `ถึง ${to}`, ...String(text).split('\n').slice(0, 3), from && `— ${from}`].filter(Boolean);
  const h = 352 / (lines.length + 1);
  lines.forEach((l, i) => {
    let sz = i === 0 && to ? 40 : 34; g.font = `500 ${sz}px ${font}`;
    while (g.measureText(l).width > 440 && sz > 18) g.font = `500 ${--sz}px ${font}`;
    g.fillText(l, 256, h * (i + 1));
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const grp = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.16, .11), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .2, 6), new THREE.MeshStandardMaterial({ color: 0x3f6b35 }));
  face.position.y = .1; stick.position.set(0, -.02, -.002); grp.add(face, stick); return grp;
}

window.X3D = { start, prop, bouquet, preload: load, frame, view: () => view };   // frame() / view() ไว้เทส
window.__x3d?.(window.X3D);
