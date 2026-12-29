'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const clip = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), pad = n => String(n).padStart(2, '0');
let cn = new URLSearchParams(location.search).get('lang') === 'zh';
const tx = (en, zh) => cn ? zh : en;
const motionPref = matchMedia('(prefers-reduced-motion: reduce)');
const setIcon = (button, icon, label) => { $('use', button).setAttribute('href', '#' + icon); button.setAttribute('aria-label', label); button.title = label; };

const nav = $('#nav'), hamb = $('.hamburger');
function menu(show) { hamb.setAttribute('aria-expanded', String(show)); nav.classList.toggle('open', show); }
hamb.addEventListener('click', () => menu(hamb.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (nav.classList.contains('open')) hamb.focus(); menu(false); } });
document.addEventListener('click', e => { if (!hamb.contains(e.target)) menu(false); });

const S = (n, a = {}, body = '') => '<' + n + ' ' + Object.entries(a).map(([k, v]) => k + '="' + v + '"').join(' ') + '>' + body + '</' + n + '>';
const seg = (x1, y1, x2, y2, attrs = {}) => S('line', { x1, y1, x2, y2, ...attrs });
const line = (d, a = {}) => S('path', { d, ...a });
const dot = (cx, cy, r, a = {}) => S('circle', { cx, cy, r, ...a });
const rect = (x, y, width, height, fill, attrs = {}) => S('rect', { x, y, width, height, fill, ...attrs });
const group = (transform, content, attrs = {}) => S('g', { transform, ...attrs }, content);
const seq = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('');
const accent = '#f34f23', ink = '#171c19';

let seed = 4519;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

$('#ticks').innerHTML = seq(180, i => i % 45 === 0 ? '' : group('rotate(' + 2 * i + ' 367 303)', seg(367, 43, 367, i % 5 === 0 ? 57 : 48, { opacity: i % 5 === 0 ? .56 : .35 })));

let actor = $('#actor'), btn = $('#actorBtn'), bar = $('#film'), frame = 66, anim = null;
let stills = [...Array(72)].map((_, i) => 'sequence/' + pad(i) + '.webp'), preload = [], ready;
function preloadSequence() {
  if (!ready) ready = Promise.all(stills.map((s, j) => new Promise(resolve => {
    const im = new Image(); preload[j] = im; im.onload = () => resolve(true); im.onerror = () => resolve(false); im.src = s;
  })));
  return ready;
}
const ridges = $$('.dojo-art .ridge');
function showFrame(j) {
  frame = clip(Math.round(j), 0, 71);
  const fold = motionPref.matches ? 0 : Math.pow(Math.sin(Math.PI * frame / 71), 2);
  ridges.forEach((ring, k) => ring.setAttribute('transform', 'rotate(' + (+ring.dataset.rest + fold * [90, -68, 32, -25][k]) + ' 239 62)'));
  actor.src = stills[frame];
  bar.setAttribute('aria-valuetext', tx('Frame ' + (frame + 1) + ' of 72', '第 ' + (frame + 1) + ' 帧，共 72 帧'));
  $('#frameNo').textContent = pad(frame + 1) + ' / 72';
  bar.value = frame;
  bar.style.setProperty('--x', 100 * frame / 71 + '%');
  const t = clip((frame - 8) / 16, 0, 1), u = clip((frame - 24) / 13, 0, 1);
  const x = 194 + 163 * t, y = 182 - 28 * Math.sin(t * Math.PI) + 12 * u;
  $('#motionLines').innerHTML = seq(5, i => line('M' + (x - 22 + i * 3) + ' ' + (y - 37 + i * 8) + 'q-23 -2 -54 ' + (-4 + i * 2), { opacity: (.32 + i * .1) * Math.max(0, 1 - Math.abs(frame - 18) / 14) }));
}
function actorLabel() {
  if (anim !== null) setIcon(btn, 'pause', tx('Pause motion', '暂停动作'));
  else if (frame === 71 || frame === 66) setIcon(btn, 'repeat', tx('Replay motion', '重播动作'));
  else setIcon(btn, 'play', tx('Play motion', '播放动作'));
  bar.setAttribute('aria-label', tx('Animation frame', '动画帧'));
  bar.setAttribute('aria-valuetext', tx('Frame ' + (frame + 1) + ' of 72', '第 ' + (frame + 1) + ' 帧，共 72 帧'));
}
let filmRequest = 0;
function stopActor() { filmRequest++; if (anim !== null) cancelAnimationFrame(anim); anim = null; actorLabel(); }
async function runActor(autoplay = false) {
  const request = ++filmRequest, valid = await preloadSequence();
  if (request !== filmRequest || valid.some(x => !x) || document.hidden || (autoplay && motionPref.matches)) return;
  const start = performance.now(), first = (frame >= 66 || autoplay) ? 0 : frame;
  const step = now => {
    if (request !== filmRequest) return;
    let f = Math.min(71, first + Math.floor((now - start) / 50));
    if (f !== frame) showFrame(f);
    if (f >= 71) { stopActor(); return; }
    anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step); actorLabel();
}
btn.onclick = () => anim === null ? runActor() : stopActor();
bar.oninput = () => { stopActor(); showFrame(+bar.value); actorLabel(); };
if (!motionPref.matches && !navigator.connection?.saveData && !document.hidden) {
  showFrame(0); actorLabel(); runActor(true);
}
motionPref.addEventListener?.('change', e => { if (e.matches) stopActor(); });

// An original, unscored audiovisual exercise. Distance is measured from the listener.
const towers = [{ id: 'A', x: 149, y: 101, d: 510, flash: .2 }, { id: 'B', x: 437, y: 147, d: 68, flash: .84 }, { id: 'C', x: 722, y: 115, d: 272, flash: .44 }];
towers.forEach(o => o.arrival = o.flash + o.d / 340);
const harbour = $('#harbour');
$('#stars').innerHTML = seq(158, () => dot(rnd() * 880, rnd() * 186, rnd() * .9 + .2, { fill: '#e7f4ec', opacity: .15 + rnd() * .6 }));
$('#horizon').innerHTML = seq(3, k => seq(60, i => {
  const x = i * 15 - 7 + rnd() * 6, h = 12 + rnd() * 66 * (1.4 - k * .34), w = 10 + rnd() * 32;
  const windows = seq(3, j => seq(6, z => rnd() > .6 || z * 10 + 7 > h ? '' : rect(x + j * 5 + 2, 302 - h + z * 10, 2, 3, (rnd() > .5 ? '#e0be85' : '#92b3b3'), { opacity: .12 + .5 * rnd() })));
  return rect(x, 300 - h, w, h, ['#3c525a', '#2b3f47', '#172831'][k]) + windows;
}));
$('#ships').innerHTML = [63, 298, 582, 799].map((x, i) => group('translate(' + x + ' ' + (310 + i % 2 * 14) + ')', line('M-37 -7h71l-10 8h-54zM-20-7v-6h17v6', { fill: '#111d24' }) + seg(-11, -7, -11, -22, { stroke: '#14242c', 'stroke-width': 1.9 }) + rect(-18, -12, 6, 3, '#eda871'))).join('');
$('#ripples').innerHTML = seq(330, () => { let x = rnd() * 880, y = 301 + rnd() * 95; return seg(x, y, x + rnd() * 40 + 2, y, { stroke: '#bfdfdf', 'stroke-width': .45 + rnd(), opacity: .04 + rnd() * .2 }); });
$('#towers').innerHTML = towers.map((t, j) => {
  const x = t.x, y = t.y, h = 307 - y, steps = 8, lattice = seq(steps, i => {
    const y1 = i * h / steps, y2 = y1 + h / steps, w1 = 3 + i * 1.3, w2 = w1 + 1.3;
    return line('M' + (-w1) + ' ' + y1 + 'L' + w2 + ' ' + y2 + 'H' + (-w2) + 'L' + w1 + ' ' + y1, { fill: 'none', stroke: '#0e1b24', 'stroke-width': 2.2 });
  });
  const reflection = seq(16, i => seg(-rnd() * 18, h + i * 4, 7 + rnd() * 14, h + i * 4, { stroke: '#f78b4a', 'stroke-width': 2, opacity: rnd() * .6 }));
  return group('translate(' + x + ' ' + y + ')',
    line('M-3 0L-14 ' + h + 'M3 0L14 ' + h + 'M-34 ' + h + 'L0 31L34 ' + h, { stroke: '#111e25', fill: 'none', 'stroke-width': 2 }) +
    lattice + rect(-26, h - 10, 52, 12, '#0a171f') + rect(-14, 18, 28, 5, '#15212a') + rect(-11, 33, 22, 4, '#0a171f') +
    dot(0, 0, 16, { stroke: '#ff9059', fill: 'none', opacity: .6, 'stroke-dasharray': '2 4' }) + dot(0, 0, 5, { fill: '#ff8650' }) +
    S('g', { id: 'light' + j, opacity: 0 }, dot(0, 0, 105, { fill: 'url(#glare)' }) + dot(0, 0, 7, { fill: '#fffced' }) + reflection) +
    S('text', { x: -13, y: -29, fill: '#faf8ea', 'font-family': 'Plex,monospace', 'font-size': 32 }, t.id));
}).join('');
$('#wave').innerHTML = seq(330, j => { const t = j * 2.2 / 330; const level = towers.reduce((a, v) => a + (t >= v.arrival ? Math.exp(-(t - v.arrival) * 39) : 0), 0); const h = 1 + rnd() * 2 + 22 * level * (.47 + rnd()); return seg(j * 2, 22 - h, j * 2, 22 + h, { stroke: level > .053 ? '#f88757' : '#84959a', 'stroke-width': 1.2 }); });

const seek = $('#seek'), play = $('#playHarbour'), mute = $('#mute');
let time = 0, playing = false, origin = 0, raf = null, muted = false, ctx, nodes = [], picked = null;
function stopSound() { nodes.forEach(x => { try { x.stop(); } catch { } }); nodes = []; }
function schedule() {
  stopSound(); if (muted || !playing || !ctx || ctx.state !== 'running') return;
  for (const t of towers) {
    const dt = t.arrival - time; if (dt < -.003) continue;
    const sr = ctx.sampleRate, len = Math.floor(sr * .1), buf = ctx.createBuffer(1, len, sr), data = buf.getChannelData(0);
    let r = 1234;
    for (let i = 0; i < len; i++) { r = (Math.imul(1103515245, r) + 12345) >>> 0; const s = i / sr; data[i] = .59 * (2 * r / 4294967296 - 1) * Math.exp(-s * 88) * Math.min(s / .0007, 1); }
    const node = ctx.createBufferSource(); node.buffer = buf; node.connect(ctx.destination); node.start(ctx.currentTime + Math.max(0, dt)); nodes.push(node);
  }
}
function timeUI() {
  $('#timer').textContent = time.toFixed(2) + ' s';
  seek.setAttribute('aria-valuetext', time.toFixed(3) + tx(' seconds', ' 秒'));
  seek.value = Math.round(1000 * time);
  seek.style.setProperty('--x', time / 2.2 * 100 + '%');
  towers.forEach((t, i) => { $('#light' + i).setAttribute('opacity', time < t.flash ? 0 : Math.exp(-(time - t.flash) * 8.3)); });
}
function soundButtons() {
  setIcon(play, playing ? 'pause' : time >= 2.2 ? 'repeat' : 'play', playing ? tx('Pause', '暂停') : time >= 2.2 ? tx('Replay', '重播') : tx('Play the observation', '播放港口记录'));
  mute.setAttribute('aria-label', muted ? tx('Unmute', '开启声音') : tx('Mute', '静音'));
  mute.setAttribute('aria-pressed', String(muted));
  $('#speaker').setAttribute('d', muted ? 'M16 8l6 8m0-8-6 8' : 'M15 8q5 4 0 8m3-11q8 7 0 14');
  seek.setAttribute('aria-label', tx('Time in milliseconds', '时间（毫秒）'));
  harbour.setAttribute('aria-label', tx('Three towers by the harbour at night', '夜晚港口的三座塔'));
}
let waitingForAudio = 0;
function halt() { waitingForAudio++; if (raf !== null) cancelAnimationFrame(raf); raf = null; playing = false; stopSound(); soundButtons(); }
function moveClock(now) {
  time = clip((now - origin) / 1000, 0, 2.2); timeUI();
  if (time >= 2.2) { halt(); return; }
  raf = requestAnimationFrame(moveClock);
}
async function enableSound() {
  if (muted) return;
  try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') await ctx.resume(); } catch { muted = true; soundButtons(); }
}
play.onclick = async () => {
  if (playing) { halt(); return; }
  if (time >= 2.2) time = 0;
  const key = ++waitingForAudio; await enableSound(); if (key !== waitingForAudio || document.hidden) return;
  playing = true; origin = performance.now() - time * 1000; schedule(); soundButtons(); raf = requestAnimationFrame(moveClock);
};
mute.onclick = async () => { muted = !muted; await enableSound(); soundButtons(); schedule(); };
seek.oninput = () => { halt(); time = +seek.value / 1000; timeUI(); soundButtons(); };
function feedback() {
  const msg = $('#message'); const retry = $('#retry');
  $$('.picks button').forEach(b => { let yes = b.textContent === 'B'; b.className = b.textContent === picked ? (yes ? 'yes' : 'no') : ''; b.setAttribute('aria-pressed', String(b.textContent === picked)); });
  $('.picks').setAttribute('aria-label', tx('Choose a tower', '选一座塔'));
  msg.className = picked ? (picked === 'B' ? 'yes' : 'no') : ''; retry.hidden = !picked;
  if (!picked) { msg.textContent = tx('Play or scrub the recording, or use the measurements in the table.', '播放或拖动波形，也可以直接用表中数值推断。'); return; }
  const t = towers.find(o => o.id === picked);
  msg.textContent = picked === 'B' ? tx('Correct. B flashes last but reaches you first. 0.84 + 68/340 = 1.04 s. C arrives at 1.24 s and A at 1.70 s.', '答对了。B 最后闪光，声音最早到达，0.84 + 68/340 = 1.04 秒。C 在 1.24 秒到达，A 在 1.70 秒到达。') :
    tx('The click from ' + t.id + ' arrives at ' + t.arrival.toFixed(2) + ' s. Another click arrives earlier. Add the travel time to each flash time.', t.id + ' 的声音在 ' + t.arrival.toFixed(2) + ' 秒到达。还有一声更早。试试把各自的闪光时刻加上声音的传播时间。');
}
$$('.picks button').forEach(b => b.onclick = () => { picked = b.textContent; feedback(); });
$('#retry').onclick = () => { halt(); time = 0; timeUI(); picked = null; feedback(); soundButtons(); play.focus(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopActor(); halt(); } });

// Six benchmark tracks
const tracks = [
  [['Language & transcription', '文字与转写'], 16, ['Video + audio', '视频与音频'], ['What did the writer put on paper?', '纸上写了什么？'], ['The pen tip is hidden. Its other end traces the strokes, while changes in sound mark the pauses.', '笔尖藏在画面外。笔尾随笔画移动，书写声的间断透露停笔的时机。']],
  [['Sequences & events', '动作与时序'], 16, ['Video', '视频'], ['Where did the card go?', '那张牌去了哪里？'], ['Follow a moving card through a shuffle, even when it slips behind a hand. Give its position at the specified instant.', '跟踪洗牌过程中的一张牌，即使它一度被手掌遮住，也要给出指定时刻的位置。']],
  [['Spatial inference', '空间推理'], 13, ['3D geometry', '三维几何'], ['Which ends belong together?', '哪两个端点属于同一条线？'], ['In a noisy point cloud, cables can appear to cross. Trace each cable in three dimensions and measure the smallest gaps.', '点云里彼此交叉的线缆，实际可能隔着一段距离。跟踪三维走向，再测量最小间隙。']],
  [['Reconstruction', '视觉复原'], 13, ['Image or video', '图片或视频'], ['What was on the flat sheet?', '纸张展开后是什么画面？'], ['Use glimpses from different angles to flatten a crumpled print. The arrangement of the recovered details matters.', '从多个视角提取线索，把纸团还原成平面图。复原的细节也要放在正确的位置。']],
  [['Measurement', '物理测量'], 11, ['Audio', '音频'], ['How fast is the watch running?', '这只表走得有多快？'], ['Timing differences between ticks can reveal small changes in rate. Report the size and direction of the error.', '测量相邻滴答之间细微的时间差，估算走时误差的大小和方向。']],
  [['Identification', '目标识别'], 9, ['Silent video', '无声视频'], ['Which piece is being played?', '演奏的是哪首曲子？'], ['The recording has no sound. Follow the shifts along the neck of the guitar and the rhythm of the picking hand.', '音乐被消去。观察左手在指板上的移动，结合右手的拨弦节奏辨认曲名。']]
];
const labels = (x, y, s, col = ink, sz = 13) => S('text', { x, y, stroke: 'none', fill: col, 'font-size': sz, 'font-family': 'Plex, monospace' }, s);
const plots = [
  () => seq(5, i => seg(76, 70 + 28 * i, 394, 70 + 28 * i, { opacity: .18, 'stroke-width': 1 })) + seq(4, i => line('M78 ' + (78 + i * 30) + 'q30 -15 52 2t45 -2t43 -3', { opacity: .4, stroke: accent, 'stroke-dasharray': '2 6' })) + group('translate(215 175)rotate(-48)', line('M0 0l20 -10h175v20H20z', { fill: '#f7f5ee' }) + rect(170, -10, 25, 20, accent) + rect(26, -10, 8, 20, ink) + seg(155, -10, 155, 10) + seg(38, 5, 148, 5, { opacity: .45 }) + line('M105 -14h57v-5h-49q-8 0-8 5Z', { fill: ink })) + seg(346, 32, 424, 32, { stroke: accent, 'stroke-dasharray': '3 5' }) + dot(346, 32, 22, { stroke: accent }) + seq(65, i => { let h = 5 + 9 * rnd() + Math.sin(i / 4) ** 2 * 12; return seg(i * 2 + 341, 167 - h, i * 2 + 341, 167 + h, { stroke: accent, 'stroke-width': 1 }); }),
  () => seq(5, i => group('translate(260 249) rotate(' + ((i - 2) * 21) + ')', rect(-51, -218, 102, 159, i === 2 ? accent : '#f7f5ee', { rx: 6 }) + rect(-43, -210, 86, 142, 'none', { rx: 4, stroke: i === 2 ? 'white' : ink, 'stroke-width': 1 }) + line('M-36 -192l6 -8 6 8-6 8z', { fill: i === 2 ? 'white' : ink, stroke: 'none' }) + dot(0, -139, 17, { stroke: i === 2 ? 'white' : ink }) + dot(0, -139, 11, { stroke: i === 2 ? 'white' : ink }))) + line('M113 66Q250 -34 414 72m-4 -16 4 16-16-2', { stroke: accent, 'stroke-dasharray': '3 5' }),
  () => seq(5, i => { let a = 50 + i * 36, b = [194, 86, 158, 50, 122][i], c = i === 2 ? accent : ink; return line('M85 ' + a + 'C200 ' + a + ' 316 ' + b + ' 435 ' + b, { stroke: '#eae6d9', 'stroke-width': 13 }) + line('M85 ' + a + 'C200 ' + a + ' 316 ' + b + ' 435 ' + b, { stroke: c, 'stroke-width': 3 }) + dot(85, a, 5, { fill: c }) + dot(435, b, 5, { fill: c }) + labels(52, a + 4, 'L' + (i + 1)) + labels(449, b + 4, 'R' + [5, 2, 4, 1, 3][i]); }) + dot(302, 138, 32, { stroke: accent, 'stroke-width': 1.4, 'stroke-dasharray': '3 6' }),
  () => group('translate(94 18) rotate(-6 70 90)', line('M0 0h61l10 31 -7 27 21 23 -19 22 6 68H0z', { fill: '#faf9ee' }) + line('M88 0h62v87l-18 13-26 -12-12 -19-10 -33z', { fill: accent }) + line('M101 103l19 17 30-8v59H86z', { fill: '#faf9ee' }) + line('M5 132l22 -46 20 31 22 -33m-14 -18a16 16 0 1 1 0-26', { stroke: ink })) + line('M257 113h42l-8-9m8 9-8 9') + rect(327, 37, 115, 164, '#f8f6f0') + dot(402, 83, 20, { fill: accent }) + line('M328 172l23-49 18 27 35-41 37 61v30H328z', { fill: ink }) + line('M363 37l11 39-12 25 12 27 -8 20M374 128l29 4 38-25', { stroke: accent, 'stroke-width': 1, 'stroke-dasharray': '3 6' }),
  () => seq(60, i => group('rotate(' + i * 6 + ' 178 122)', seg(178, 28, 178, i % 5 === 0 ? 40 : 33, { 'stroke-width': i % 5 === 0 ? 2.4 : 1 }))) + dot(178, 122, 103) + dot(178, 122, 79, { stroke: '#8f8d82', 'stroke-width': 1 }) + line('M145 84l33 38 52-35', { 'stroke-width': 5 }) + dot(178, 122, 6, { fill: accent }) + line('M178 122l-20 88', { stroke: accent }) + seq(3, i => line('M293 ' + (67 + i * 51) + 'h18l4 -18 7 27 4 -37 9 45 6-17h35l3-18 5 31 6 -26 5 13h49', { stroke: i === 1 ? accent : ink, 'stroke-width': 1.4 })),
  () => group('rotate(-15 260 122)', rect(60, 77, 400, 90, '#f8f5e9') + seq(11, i => seg(72 + i * 36, 78, 72 + i * 36, 166, { 'stroke-width': 3 })) + seq(6, i => seg(56, 85 + i * 15, 464, 85 + i * 15, { 'stroke-width': i * .3 + .65 })) + seq(4, i => dot(120 + i * 76, [115, 130, 100, 145][i], 11, { fill: accent, stroke: accent }))) + line('M95 54q20 -21 43-4t50-8M331 200q20 -22 53-11t41 -7', { stroke: accent, 'stroke-width': 1.8 })
];
const tr = x => x[Number(cn)];
let current = 0;

// Unified All-78 Visual Explorer + Interactive Benchmark Distribution Panel
let rosterData = null, rosterExpanded = false, rosterQuery = '', rosterPolicy = 'all', rosterModality = 'all', rosterPillar = 'all';
let activeFilter = 'all';
let currentFiltered = [];
let activeCaseIdx = 0;
let activeFileIdx = 0;

const escHtml = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const modLabel = k => ({
  image: tx('Image', '图像'),
  video: tx('Video', '视频'),
  audio: tx('Audio', '音频'),
  model: tx('3D Model', '三维模型'),
  table: tx('Table', '表格'),
  toolpath: tx('Toolpath', '轨迹数据')
}[k] || k);
const delivLabel = d => ({
  text: tx('Exact text/value', '精确文本/数值'),
  'one-image': tx('1 Reconstructed image', '必交 1 张复原图'),
  'one-image-and-text': tx('Image + text', '图 + 文本'),
  'evidence-alternatives': tx('Verified evidence', '多证据核验')
}[d] || d);
const pillarMeta = {
  inversion: {
    en: 'Hidden-State Inversion',
    zh: '隐状态反演',
    shortEn: 'Inversion',
    shortZh: '隐状态反演',
    descEn: 'Recover obscured text, out-of-frame strokes, dial pads, or occluded symbols from partial indirect traces.',
    descZh: '从马赛克、画外笔尾、遮挡键盘与局部残影中反演不可见的原始状态或字符。'
  },
  forensics: {
    en: 'Cross-Modal Forensics',
    zh: '跨模态物理取证',
    shortEn: 'Forensics',
    shortZh: '物理取证',
    descEn: 'Extract fine-grained acoustic, timing, material, or micro-motion cues across audio and video.',
    descZh: '结合音频频谱、微妙时差、材质敲击声与连续动作轨迹完成跨模态取证推理。'
  },
  spatial: {
    en: 'Spatial & Physical Reconstruction',
    zh: '空间与物理重建',
    shortEn: 'Spatial / Recon',
    shortZh: '空间重建',
    descEn: 'Reconstruct 3D geometry, flattened surfaces, refractive layouts, or multi-sensor kinematics.',
    descZh: '对三维点云、揉皱图像、光学折射、多视角几何与传感器路径执行空间物理重建。'
  }
};
const pillarShort = p => pillarMeta[p] ? tx(pillarMeta[p].shortEn, pillarMeta[p].shortZh) : '';
const caseTitle = r => cn ? (r.title_zh || r.title) : r.title;
const caseQuestion = r => cn ? (r.question_zh || r.question_en || '') : (r.question_en || '');
function caseBucket(r) {
  const m = r.modalities || [];
  if (m.includes('audio') && m.includes('image')) return 'hybrid';
  if (m.includes('model') || m.includes('toolpath')) return '3d';
  if (m.includes('video')) return 'video';
  if (m.includes('image')) return 'image';
  if (m.includes('audio')) return 'audio';
  return 'image';
}
function fmtDur(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const s = Math.round(sec);
  return Math.floor(s / 60) + ':' + pad(s % 60);
}
function syncSelectControls() {
  if ($('#rosterModality')) $('#rosterModality').value = rosterModality;
  if ($('#rosterPillar')) $('#rosterPillar').value = rosterPillar;
  if ($('#rosterPolicy')) $('#rosterPolicy').value = rosterPolicy;
  if ($('#rosterSearch')) $('#rosterSearch').value = rosterQuery;
}
function resetAllFilters() {
  activeFilter = 'all';
  rosterModality = 'all';
  rosterPillar = 'all';
  rosterPolicy = 'all';
  rosterQuery = '';
  syncSelectControls();
  renderDistribution();
  renderCaseGallery();
}

function scrollToExplorer() {
  const el = $('#allCases');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderDistribution() {
  const legEl = $('#distLegend'), barsEl = $('#distBars'), splitsEl = $('#distSplits'), pillarsEl = $('#distPillars'), resetBtn = $('#distReset');
  if (!barsEl || !rosterData || !Array.isArray(rosterData.cases)) return;
  const cases = rosterData.cases;
  const hasFilter = activeFilter !== 'all' || rosterModality !== 'all' || rosterPillar !== 'all' || rosterPolicy !== 'all' || rosterQuery.trim() !== '';
  if (resetBtn) resetBtn.hidden = !hasFilter;
  const hintEl = $('#distActiveHint');
  if (hintEl) {
    hintEl.textContent = hasFilter
      ? tx('Filter active — click Reset to show all 78 cases', '筛选已生效 — 点击「清除筛选」恢复全部 78 题')
      : tx('Click any track, modality, or pillar to filter the explorer above', '点击任意题型、模态或支柱可即时筛选上方题库');
  }

  const bucketDefs = [
    { key: 'video', filterVal: 'video', color: '#f15225', en: 'Video', zh: '视频' },
    { key: 'image', filterVal: 'image', color: '#1f2421', en: 'Image', zh: '图像' },
    { key: 'audio', filterVal: 'audio', color: '#3d6870', en: 'Audio', zh: '音频' },
    { key: '3d', filterVal: '3d', color: '#b68432', en: '3D & Toolpath', zh: '3D / 轨迹' },
    { key: 'hybrid', filterVal: 'audio', color: '#78496c', en: 'Hybrid Img+Aud', zh: '图+音混合' }
  ];
  const bucketTotals = Object.fromEntries(bucketDefs.map(b => [b.key, 0]));
  const matrix = tracks.map(() => Object.fromEntries(bucketDefs.map(b => [b.key, 0])));
  for (const r of cases) {
    const b = caseBucket(r);
    bucketTotals[b] = (bucketTotals[b] || 0) + 1;
    if (matrix[r.track_idx]) matrix[r.track_idx][b] = (matrix[r.track_idx][b] || 0) + 1;
  }

  if (legEl) {
    legEl.innerHTML = bucketDefs.map(b => {
      const pressed = rosterModality === b.filterVal && b.key !== 'hybrid';
      return '<button type="button" class="dist-leg-btn" data-mod="' + b.filterVal + '" aria-pressed="' + String(pressed) + '">' +
        '<i style="background:' + b.color + '"></i><span>' + tx(b.en, b.zh) + ' (' + bucketTotals[b.key] + ')</span></button>';
    }).join('');
    $$('.dist-leg-btn', legEl).forEach(btn => btn.addEventListener('click', () => {
      const v = btn.dataset.mod;
      rosterModality = rosterModality === v ? 'all' : v;
      syncSelectControls();
      renderDistribution();
      renderCaseGallery();
      scrollToExplorer();
    }));
  }

  const maxTrack = Math.max(...tracks.map(t => t[1]), 16);
  barsEl.innerHTML = tracks.map((t, i) => {
    const rowCounts = matrix[i];
    const segs = bucketDefs.filter(b => rowCounts[b.key] > 0).map(b => {
      const n = rowCounts[b.key];
      const wPct = (n / maxTrack) * 100;
      const isAct = activeFilter === String(i) && rosterModality === b.filterVal;
      const tip = `${tr(t[0])} · ${tx(b.en, b.zh)}: ${n}`;
      return '<button type="button" class="dist-seg' + (isAct ? ' active' : '') + '" data-ti="' + i + '" data-mod="' + b.filterVal + '" style="width:' + wPct.toFixed(2) + '%;background:' + b.color + '" title="' + escHtml(tip) + '" aria-label="' + escHtml(tip) + '">' + (n >= 2 ? n : '') + '</button>';
    }).join('');
    return '<div class="dist-row">' +
      '<button type="button" class="dist-row-lbl" data-ti="' + i + '" aria-pressed="' + String(activeFilter === String(i)) + '"><span class="no">' + pad(i + 1) + '</span><span>' + tr(t[0]) + '</span></button>' +
      '<div class="dist-bar-rail">' + segs + '</div>' +
      '<span class="dist-row-cnt">' + t[1] + '</span></div>';
  }).join('');

  $$('.dist-row-lbl', barsEl).forEach(btn => btn.addEventListener('click', () => {
    const ti = btn.dataset.ti;
    activeFilter = activeFilter === ti ? 'all' : ti;
    renderTrackBrief();
    renderDistribution();
    renderCaseGallery();
    scrollToExplorer();
  }));
  $$('.dist-seg', barsEl).forEach(btn => btn.addEventListener('click', () => {
    const ti = btn.dataset.ti, mod = btn.dataset.mod;
    if (activeFilter === ti && rosterModality === mod) {
      activeFilter = 'all'; rosterModality = 'all';
    } else {
      activeFilter = ti; rosterModality = mod;
    }
    syncSelectControls();
    renderTrackBrief();
    renderDistribution();
    renderCaseGallery();
    scrollToExplorer();
  }));

  if (splitsEl) {
    const offlineCnt = cases.filter(r => r.network === 'offline').length;
    const webCnt = cases.length - offlineCnt;
    const textCnt = cases.filter(r => r.deliverable === 'text').length;
    const imgCnt = cases.filter(r => r.deliverable === 'one-image' || r.deliverable === 'one-image-and-text').length;
    const evCnt = cases.length - textCnt - imgCnt;
    const multiCnt = cases.filter(r => r.file_count > 1).length;
    const singleCnt = cases.length - multiCnt;
    splitsEl.innerHTML =
      '<div class="dist-split-card"><div class="dist-split-k">' + tx('Network Policy', '联网策略') + '</div>' +
      '<div class="dist-split-bar"><span style="width:' + (offlineCnt / cases.length * 100).toFixed(1) + '%;background:#1f2421"></span><span style="width:' + (webCnt / cases.length * 100).toFixed(1) + '%;background:#f15225"></span></div>' +
      '<div class="dist-split-vals"><button type="button" data-pol="offline" aria-pressed="' + String(rosterPolicy === 'offline') + '">' + tx('Offline', '离线') + ' ' + offlineCnt + '</button>' +
      '<button type="button" data-pol="web" aria-pressed="' + String(rosterPolicy === 'web') + '">' + tx('Web', '联网') + ' ' + webCnt + '</button></div></div>' +

      '<div class="dist-split-card"><div class="dist-split-k">' + tx('Deliverable', '交付形式') + '</div>' +
      '<div class="dist-split-bar"><span style="width:' + (textCnt / cases.length * 100).toFixed(1) + '%;background:#3d6870"></span><span style="width:' + (imgCnt / cases.length * 100).toFixed(1) + '%;background:#f15225"></span><span style="width:' + (evCnt / cases.length * 100).toFixed(1) + '%;background:#b68432"></span></div>' +
      '<div class="dist-split-vals"><span>' + tx('Text', '文本') + ' ' + textCnt + '</span><span>' + tx('Image', '复原图') + ' ' + imgCnt + '</span><span>' + tx('Evid.', '证据') + ' ' + evCnt + '</span></div></div>' +

      '<div class="dist-split-card"><div class="dist-split-k">' + tx('Clue Structure', '线索文件数') + '</div>' +
      '<div class="dist-split-bar"><span style="width:' + (singleCnt / cases.length * 100).toFixed(1) + '%;background:#5c5f56"></span><span style="width:' + (multiCnt / cases.length * 100).toFixed(1) + '%;background:#f15225"></span></div>' +
      '<div class="dist-split-vals"><span>' + tx('Single', '单文件') + ' ' + singleCnt + '</span>' +
      '<button type="button" data-multi="1" aria-pressed="' + String(rosterModality === 'multifile') + '">' + tx('Multi-file', '多文件') + ' ' + multiCnt + '</button></div></div>';

    $$('[data-pol]', splitsEl).forEach(b => b.addEventListener('click', () => {
      rosterPolicy = rosterPolicy === b.dataset.pol ? 'all' : b.dataset.pol;
      syncSelectControls();
      renderDistribution();
      renderCaseGallery();
      scrollToExplorer();
    }));
    $('[data-multi]', splitsEl)?.addEventListener('click', () => {
      rosterModality = rosterModality === 'multifile' ? 'all' : 'multifile';
      syncSelectControls();
      renderDistribution();
      renderCaseGallery();
      scrollToExplorer();
    });
  }

  if (pillarsEl) {
    const order = ['inversion', 'forensics', 'spatial'];
    pillarsEl.innerHTML = order.map(k => {
      const cnt = cases.filter(r => r.pillar === k).length;
      const pm = pillarMeta[k];
      const active = rosterPillar === k;
      return '<button type="button" class="dist-pillar-btn" data-pillar="' + k + '" aria-pressed="' + String(active) + '">' +
        '<div class="dist-pillar-top"><strong>' + tx(pm.en, pm.zh) + '</strong><span>' + cnt + tx(' cases', ' 题') + '</span></div>' +
        '<p>' + tx(pm.descEn, pm.descZh) + '</p></button>';
    }).join('');
    $$('.dist-pillar-btn', pillarsEl).forEach(btn => btn.addEventListener('click', () => {
      const p = btn.dataset.pillar;
      rosterPillar = rosterPillar === p ? 'all' : p;
      syncSelectControls();
      renderDistribution();
      renderCaseGallery();
      scrollToExplorer();
    }));
  }

  $$('#distWantedTags a').forEach(a => {
    const u = new URL(a.getAttribute('href'), location.href);
    if (cn) u.searchParams.set('lang', 'zh'); else u.searchParams.delete('lang');
    a.setAttribute('href', './submit/' + u.search);
  });
}

function renderTrackBrief() {
  const ovEl = $('#railOverview'), tcEl = $('#railTrackCard');
  if (!ovEl || !tcEl) return;

  // Populate compact dossier overview inside left sticky rail when ALL (78) is selected
  const modStrip = $('#railModStrip'), pilChips = $('#railPillarChips');
  if (rosterData && Array.isArray(rosterData.cases)) {
    const cases = rosterData.cases;
    if (modStrip) {
      const counts = { video: 0, image: 0, audio: 0, '3d': 0, hybrid: 0 };
      for (const r of cases) counts[caseBucket(r)] = (counts[caseBucket(r)] || 0) + 1;
      const palette = [['video', '#f15225'], ['image', '#1f2421'], ['audio', '#3d6870'], ['3d', '#b68432'], ['hybrid', '#78496c']];
      modStrip.innerHTML = palette.filter(([k]) => counts[k] > 0)
        .map(([k, col]) => '<span style="width:' + (counts[k] / cases.length * 100).toFixed(1) + '%;background:' + col + '"></span>').join('');
    }
    if (pilChips) {
      pilChips.innerHTML = ['inversion', 'forensics', 'spatial'].map(k => {
        const cnt = cases.filter(r => r.pillar === k).length;
        return '<button type="button" data-rp="' + k + '" aria-pressed="' + String(rosterPillar === k) + '">' +
          escHtml(pillarShort(k)) + ' · ' + cnt + '</button>';
      }).join('');
      $$('button', pilChips).forEach(b => b.addEventListener('click', () => {
        const p = b.dataset.rp;
        rosterPillar = rosterPillar === p ? 'all' : p;
        syncSelectControls();
        renderDistribution();
        renderCaseGallery();
      }));
    }
  }

  if (activeFilter === 'all') {
    ovEl.hidden = false;
    tcEl.hidden = true;
    return;
  }
  const i = Number(activeFilter);
  if (!Number.isInteger(i) || !tracks[i]) {
    ovEl.hidden = false;
    tcEl.hidden = true;
    return;
  }
  current = i;
  ovEl.hidden = true;
  tcEl.hidden = false;
  const r = tracks[i];
  $('#modality').textContent = tr(r[2]) + ' · ' + r[1] + tx(' cases', ' 题');
  $('#question').textContent = tr(r[3]);
  $('#description').textContent = tr(r[4]);
  $('#plate').textContent = tx('FIG. ', '图 ') + pad(i + 1);
  seed = 900 + i;
  $('#drawing').innerHTML = seq(12, x => seq(5, y => { let u = 39 + 40 * x, v = 42 + y * 40; return line('M' + u + ' ' + v + 'h4m-2-2v4', { 'stroke-width': 1, opacity: .21 }); })) + plots[i]();
}

function renderTrackDeck() {
  const deckEl = $('#trackDeck');
  if (!deckEl) return;
  const deckItems = [
    { val: 'all', no: 'ALL', name: tx('All cases', '全部题目'), count: 78 },
    ...tracks.map((t, i) => ({ val: String(i), no: pad(i + 1), name: tr(t[0]), count: t[1] }))
  ];
  deckEl.innerHTML = deckItems.map(it =>
    '<button type="button" class="rail-track" role="tab" data-tf="' + it.val + '" aria-selected="' + String(activeFilter === it.val) + '">' +
    '<span class="rail-track-no">' + it.no + '</span>' +
    '<span class="rail-track-name">' + escHtml(it.name) + '</span>' +
    '<span class="rail-track-cnt">' + it.count + '</span>' +
    '<svg class="ico" aria-hidden="true"><use href="#go"/></svg></button>'
  ).join('');
  $$('.rail-track', deckEl).forEach(b => b.addEventListener('click', () => {
    activeFilter = b.dataset.tf;
    renderTrackBrief();
    renderDistribution();
    renderCaseGallery();
  }));
}

function renderCaseGallery() {
  renderTrackDeck();
  renderTrackBrief();
  const gridEl = $('#caseGrid'), toggleBtn = $('#rosterToggle'), toggleTop = $('#rosterToggleTop'), cntEl = $('#rosterCount'), cntTop = $('#rosterCountTop'), expReset = $('#explorerReset');
  if (!gridEl) return;

  if (!rosterData || !Array.isArray(rosterData.cases)) return;
  const q = rosterQuery.trim().toLowerCase();
  const hasFilter = activeFilter !== 'all' || rosterPolicy !== 'all' || rosterModality !== 'all' || rosterPillar !== 'all' || q !== '';
  if (expReset) expReset.hidden = !hasFilter;

  currentFiltered = rosterData.cases.filter(r => {
    const mods = r.modalities || [];
    if (activeFilter !== 'all' && String(r.track_idx) !== activeFilter) return false;
    if (rosterPolicy === 'offline' && r.network !== 'offline') return false;
    if (rosterPolicy === 'web' && r.network === 'offline') return false;
    if (rosterPillar !== 'all' && r.pillar !== rosterPillar) return false;
    if (rosterModality === 'video' && !mods.includes('video')) return false;
    if (rosterModality === 'image' && !mods.includes('image')) return false;
    if (rosterModality === 'audio' && !mods.includes('audio')) return false;
    if (rosterModality === '3d' && !mods.includes('model') && !mods.includes('toolpath')) return false;
    if (rosterModality === 'multifile' && !(r.file_count > 1)) return false;
    if (q) {
      const hay = `${r.slot} ${r.id} ${r.title} ${r.title_zh || ''} ${r.question_en || ''} ${r.question_zh || ''} ${r.track} ${r.pillar || ''} ${r.network} ${r.deliverable} ${mods.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const showAll = rosterExpanded || hasFilter;
  const shown = showAll ? currentFiltered : currentFiltered.slice(0, 12);

  gridEl.innerHTML = shown.map((r, idx) => {
    const isWeb = r.network !== 'offline';
    const polTxt = r.network === 'offline' ? tx('Offline', '离线') : (r.network === 'independent-web-audited' ? tx('Web · Audited', '联网 · 源审查') : tx('Web', '联网'));
    const modTxt = (r.file_count > 1 ? r.file_count + '× ' : '') + (r.modalities || []).map(modLabel).join(' + ');
    const title = caseTitle(r);
    const question = caseQuestion(r);
    const multiBadge = r.file_count > 1 ? '<span class="case-multi-pill">' + r.file_count + tx(' FILES', ' 文件') + '</span>' : '';
    let pill = '';
    if (r.preview_type === 'updating') pill = '<span class="case-play-pill updating">' + tx('UPDATING', '脱敏更新中') + '</span>';
    else if (r.preview_type === 'video') pill = '<span class="case-play-pill"><svg viewBox="0 0 24 24"><use href="#play"/></svg>' + fmtDur(r.duration_s) + '</span>';
    else if (r.preview_type === 'audio' || r.preview_type === 'image_audio') pill = '<span class="case-play-pill">♪ ' + fmtDur(r.duration_s) + '</span>';
    else if (r.preview_type === '3d') pill = '<span class="case-play-pill">3D</span>';
    else if (r.preview_type === 'toolpath') pill = '<span class="case-play-pill">GCODE</span>';
    else pill = '<span class="case-play-pill">IMG</span>';

    return '<button type="button" class="case-card" data-case-idx="' + idx + '">' +
      '<div class="case-thumb">' +
      '<img src="' + escHtml(r.thumb) + '" width="640" height="360" loading="lazy" alt="' + escHtml(title) + '">' +
      '<span class="case-badge ' + (isWeb ? 'web' : '') + '">#' + pad(r.slot) + ' · ' + polTxt + '</span>' +
      multiBadge + pill +
      '</div>' +
      '<div class="case-card-body">' +
      '<div class="case-card-meta"><span>' + tr(tracks[r.track_idx][0]) + '</span><span>ID ' + escHtml(r.id) + '</span></div>' +
      '<h4>' + escHtml(title) + '</h4>' +
      (question ? '<p class="case-q">' + escHtml(question) + '</p>' : '') +
      '<div class="case-card-sub"><span>' + escHtml(modTxt) + '</span><span class="case-pillar-chip">' + escHtml(pillarShort(r.pillar)) + '</span></div>' +
      '</div></button>';
  }).join('') || '<p class="roster-count">' + tx('No matching cases.', '没有匹配的题目。') + '</p>';

  $$('.case-card', gridEl).forEach(card => card.addEventListener('click', () => openCasePreview(Number(card.dataset.caseIdx))));
  const countStr = tx(`Showing ${shown.length} / ${currentFiltered.length} cases`, `当前展示 ${shown.length} / ${currentFiltered.length} 题`);
  if (cntEl) cntEl.textContent = countStr + tx(' (78 total)', '（共 78 题）');
  if (cntTop) cntTop.textContent = countStr;
  const canToggle = !hasFilter && currentFiltered.length > 12;
  if (toggleBtn) {
    toggleBtn.hidden = !canToggle;
    if (canToggle) {
      toggleBtn.textContent = rosterExpanded
        ? tx('Collapse to 12 cases ↑', '收起为 12 题 ↑')
        : tx(`Show all ${currentFiltered.length} visual cases (${currentFiltered.length - 12} more) ↓`, `展开全部 ${currentFiltered.length} 道可视化实题（还有 ${currentFiltered.length - 12} 题）↓`);
    }
  }
  if (toggleTop) {
    toggleTop.hidden = !canToggle;
    if (canToggle) {
      toggleTop.textContent = rosterExpanded ? tx('Collapse to 12', '收起为 12 题') : tx('Show all 78', '展开全部 78 题');
    }
  }
}

// Unified Case Preview Lightbox (handles video, audio, image, image+audio, 3D, toolpath, updating placeholder, and multi-file switching)
const cpModal = $('#casePreviewModal'), cpVideo = $('#cpVideo'), cpImg = $('#cpImg'), cpAudioWrap = $('#cpAudioWrap'), cpAudio = $('#cpAudio'), cpReplay = $('#cpReplay'), cpFiles = $('#cpFiles'), cpFilesBtns = $('#cpFilesBtns'), cpFilesLabel = $('#cpFilesLabel');
function stopCaseMedia() {
  if (cpVideo) { cpVideo.pause(); }
  if (cpAudio) { cpAudio.pause(); }
}
function renderModalMedia(r, itemIdx = 0, autoplay = true) {
  stopCaseMedia();
  if (cpVideo) cpVideo.hidden = true;
  if (cpImg) cpImg.hidden = true;
  if (cpAudioWrap) cpAudioWrap.hidden = true;
  if (cpReplay) cpReplay.hidden = true;

  const hasItems = Array.isArray(r.items) && r.items.length > 1 && r.preview_type !== 'updating';
  activeFileIdx = hasItems ? clip(itemIdx, 0, r.items.length - 1) : 0;
  const item = hasItems ? r.items[activeFileIdx] : null;
  const kind = item ? item.kind : r.preview_type;
  const thumb = item ? item.thumb : r.thumb;
  const videoSrc = item ? (item.kind === 'video' ? item.src : '') : (r.clip_mp4 || '');
  const audioSrc = item ? ((item.kind === 'audio' || item.kind === 'image_audio') ? item.src : '') : (r.audio_mp3 || '');
  const dur = item?.duration_s ?? r.duration_s;

  const durTxt = (r.preview_type !== 'updating' && dur) ? '  ·  ' + fmtDur(dur) : '';
  const itemTxt = item ? '  ·  ' + item.label : '';
  $('#cpMeta').textContent = '#' + pad(r.slot) + ' / 78  ·  ID ' + r.id + itemTxt + durTxt;

  if (cpFiles && cpFilesBtns) {
    cpFiles.hidden = !hasItems;
    if (hasItems) {
      if (cpFilesLabel) cpFilesLabel.textContent = tx(`FILE ${activeFileIdx + 1} / ${r.items.length}`, `线索文件 ${activeFileIdx + 1} / ${r.items.length}`);
      cpFilesBtns.innerHTML = r.items.map((it, k) => {
        const dStr = it.duration_s ? ' · ' + fmtDur(it.duration_s) : '';
        return '<button type="button" class="cp-file-btn" role="tab" data-fidx="' + k + '" aria-selected="' + String(k === activeFileIdx) + '">' + escHtml(it.label + dStr) + '</button>';
      }).join('');
      $$('.cp-file-btn', cpFilesBtns).forEach(b => b.addEventListener('click', () => renderModalMedia(r, Number(b.dataset.fidx), true)));
    }
  }

  if (kind === 'updating') {
    if (cpImg) {
      cpImg.hidden = false;
      cpImg.src = thumb;
      cpImg.alt = caseTitle(r);
    }
    return;
  }

  if (kind === 'video' && cpVideo && videoSrc) {
    cpVideo.hidden = false;
    if (cpReplay) cpReplay.hidden = false;
    cpVideo.poster = thumb;
    if (cpVideo.getAttribute('src') !== videoSrc) {
      cpVideo.setAttribute('src', videoSrc);
      cpVideo.load();
    } else {
      try { cpVideo.currentTime = 0; } catch { }
    }
    if (autoplay) cpVideo.play().catch(() => { });
  } else {
    if (cpImg) {
      cpImg.hidden = false;
      cpImg.src = thumb;
      cpImg.alt = caseTitle(r) + (item ? ' — ' + item.label : '');
    }
    if ((kind === 'audio' || kind === 'image_audio') && cpAudioWrap && cpAudio && audioSrc) {
      cpAudioWrap.hidden = false;
      if (cpReplay) cpReplay.hidden = false;
      if (cpAudio.getAttribute('src') !== audioSrc) {
        cpAudio.setAttribute('src', audioSrc);
        cpAudio.load();
      } else {
        try { cpAudio.currentTime = 0; } catch { }
      }
      if (autoplay) cpAudio.play().catch(() => { });
    }
  }
}

function loadCaseIntoModal(idx, autoplay = true, preserveFileIdx = false) {
  if (!currentFiltered.length) return;
  activeCaseIdx = (idx + currentFiltered.length) % currentFiltered.length;
  const r = currentFiltered[activeCaseIdx];
  const polTxt = r.network === 'offline' ? tx('Offline', '离线') : (r.network === 'independent-web-audited' ? tx('Web · Source Audited', '联网 · 源审查') : tx('Web-enabled', '允许独立检索'));
  const modTxt = (r.file_count > 1 ? r.file_count + '× ' : '') + (r.modalities || []).map(modLabel).join(' + ');

  $('#cpTitle').textContent = caseTitle(r);
  $('#cpTags').innerHTML =
    '<span class="accent">' + tr(tracks[r.track_idx][0]) + '</span>' +
    (r.pillar ? '<span>' + escHtml(pillarShort(r.pillar)) + '</span>' : '') +
    '<span>' + escHtml(modTxt) + '</span>' +
    '<span>' + escHtml(polTxt) + '</span>' +
    '<span>' + escHtml(delivLabel(r.deliverable)) + '</span>';
  $('#cpQuestion').textContent = caseQuestion(r) || tx(`Case ${r.id} — ${r.title}`, `题号 ${r.id} — ${r.title}`);
  const descMap = {
    updating: tx('Preview media for Case #007 is temporarily paused while the privacy-redacted video replaces the original clip. No unmasked frames are hosted on this site.', '题号 #007 的公开预览已因隐私打码替换暂时下线，待官方脱敏版视频同步后恢复；本站不保留未打码画面。'),
    video: tx(`Full-duration compressed video preview (${fmtDur(r.duration_s)})${r.items?.length > 1 ? ` · switch across all ${r.items.length} clips above` : ''}. Verbatim prompt and answer key omitted here.`, `保留完整时长的压缩视频预览（${fmtDur(r.duration_s)}）${r.items?.length > 1 ? ` · 可在上方切换查看全部 ${r.items.length} 段视频` : ''}；完整题面与答案此处省略。`),
    audio: tx(`Real spectrogram & waveform render with full-duration audio playback (${fmtDur(r.duration_s)})${r.items?.length > 1 ? ` · switch across all ${r.items.length} audio files above` : ''}.`, `由真实音频渲染的声谱图与波形，附完整时长试听（${fmtDur(r.duration_s)}）${r.items?.length > 1 ? ` · 可在上方切换全部 ${r.items.length} 段音频` : ''}。`),
    image_audio: tx(`Real visual evidence paired with full-duration audio playback (${fmtDur(r.duration_s)}). Toggle between the exposure plate and spectrogram above.`, `真实图像线索配完整时长音频试听（${fmtDur(r.duration_s)}），可在上方切换长曝光图与声谱图。`),
    image: tx(`Source image preview (${r.file_count} file${r.file_count > 1 ? 's' : ''})${r.items?.length > 1 ? ' · switch all input images above' : ''}. Verbatim prompt and reference answer omitted here.`, `真实原图预览（共 ${r.file_count} 个文件）${r.items?.length > 1 ? ' · 可在上方切换查看全部原图' : ''}；完整题面与参考答案此处省略。`),
    '3d': tx(`Dual-view 3D geometry render from source glTF (${r.meshes || 1} mesh${(r.meshes || 1) > 1 ? 'es' : ''}, ${(r.vertices || 0).toLocaleString()} vertices).`, `由真实 3D 模型渲染的双视角几何图（${r.meshes || 1} 网格 · ${(r.vertices || 0).toLocaleString()} 顶点）。`),
    toolpath: tx(`Rendered from ${r.gcodes || 4} G-code toolpaths and ${r.csvs || 4} IMU motion trace CSV files. Switch plates above to inspect toolpaths and IMU logs.`, `由 ${r.gcodes || 4} 份 G-code 路径与 ${r.csvs || 4} 份 IMU 运动轨迹 CSV 渲染，可在上方切换分图。`)
  };
  $('#cpDesc').textContent = descMap[r.preview_type] || '';
  renderModalMedia(r, preserveFileIdx ? activeFileIdx : 0, autoplay);
}
function openCasePreview(idx) {
  if (!cpModal || typeof cpModal.showModal !== 'function') return;
  halt();
  if (!cpModal.open) cpModal.showModal();
  loadCaseIntoModal(idx, true);
}
function openCaseById(caseId) {
  if (!rosterData || !Array.isArray(rosterData.cases)) return;
  let idx = currentFiltered.findIndex(r => r.id === caseId);
  if (idx === -1) {
    resetAllFilters();
    idx = currentFiltered.findIndex(r => r.id === caseId);
  }
  if (idx !== -1) openCasePreview(idx);
}
$('#distReset')?.addEventListener('click', resetAllFilters);
$('#explorerReset')?.addEventListener('click', resetAllFilters);
$('#cpClose')?.addEventListener('click', () => cpModal?.close());
$('#cpPrev')?.addEventListener('click', () => loadCaseIntoModal(activeCaseIdx - 1, true));
$('#cpNext')?.addEventListener('click', () => loadCaseIntoModal(activeCaseIdx + 1, true));
$('#cpReplay')?.addEventListener('click', () => {
  if (cpVideo && !cpVideo.hidden) { cpVideo.currentTime = 0; cpVideo.play().catch(() => { }); }
  else if (cpAudio && !cpAudioWrap?.hidden) { cpAudio.currentTime = 0; cpAudio.play().catch(() => { }); }
});
if (cpModal) {
  cpModal.addEventListener('click', e => { if (e.target === cpModal) cpModal.close(); });
  cpModal.addEventListener('close', stopCaseMedia);
  cpModal.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); loadCaseIntoModal(activeCaseIdx - 1, true); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); loadCaseIntoModal(activeCaseIdx + 1, true); }
  });
}
$('#rosterSearch')?.addEventListener('input', e => { rosterQuery = e.target.value; renderDistribution(); renderCaseGallery(); });
$('#rosterPolicy')?.addEventListener('change', e => { rosterPolicy = e.target.value; renderDistribution(); renderCaseGallery(); });
$('#rosterModality')?.addEventListener('change', e => { rosterModality = e.target.value; renderDistribution(); renderCaseGallery(); });
$('#rosterPillar')?.addEventListener('change', e => { rosterPillar = e.target.value; renderDistribution(); renderCaseGallery(); });
$('#rosterToggle')?.addEventListener('click', () => { rosterExpanded = !rosterExpanded; renderCaseGallery(); });
$('#rosterToggleTop')?.addEventListener('click', () => { rosterExpanded = !rosterExpanded; renderCaseGallery(); });
fetch('./data/cases_index.json', { cache: 'no-cache' })
  .then(r => r.ok ? r.json() : null)
  .then(d => { rosterData = d; renderDistribution(); renderCaseGallery(); })
  .catch(() => { });

const P = (x, y) => [32 + x * 22.2 + 3.8 * y, 56 + Math.cos((x + 2) / 2.9) * 22 + Math.sin(x / 6 + y / 8) * 9 + y * (13 + .35 * Math.sin(x))];
$('#flag').innerHTML = seq(10, y => seq(15, x => S('polygon', { points: [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)].map(a => a.join(',')).join(' '), fill: (x + y) % 2 === 0 ? (x > 10 && y < 4 ? accent : ink) : 'none' }))) + line('M32 44l41 151', { stroke: ink, 'stroke-width': 3 }) + dot(31, 43, 4, { fill: accent });

// In-page V8 English Trailer modal
const trailerChaptersData = [
  [7, 'Thumb Typing', '手机盲打'],
  [15.5, 'A Rainy Bus Ride', '雨夜定位'],
  [21.5, 'The Other End of the Pen', '笔尾复刻'],
  [27.5, 'Behind the Pixels', '马赛克复原'],
  [33.5, 'Inside the ATM', 'ATM 机械透视'],
  [41.5, 'Three Hidden Dice', '盲猜三骰'],
  [45.5, 'Name That Song', '静音识曲'],
  [49.5, 'True & False Shuffle', '真假洗牌'],
  [54, 'Jigsaw Puzzle', '异形拼图']
];
const trailerModal = $('#trailerModal'), trailerVideo = $('#trailerVideo'), trailerChEl = $('#trailerChapters');
function fmtSec(s) {
  return '00:' + String(Math.floor(s)).padStart(2, '0') + (s % 1 ? '.5' : '');
}
function renderTrailerChapters() {
  if (!trailerChEl) return;
  trailerChEl.innerHTML = trailerChaptersData.map((c, i) =>
    '<button type="button" data-sec="' + c[0] + '" data-idx="' + i + '"><time>' + fmtSec(c[0]) + '</time><span>' + tx(c[1], c[2]) + '</span></button>'
  ).join('');
  $$('button', trailerChEl).forEach(b => b.addEventListener('click', () => {
    const sec = Number(b.dataset.sec);
    if (Number.isFinite(sec)) {
      trailerVideo.currentTime = sec;
      trailerVideo.play().catch(() => { });
    }
  }));
}
function syncTrailerChapter() {
  if (!trailerChEl || !trailerVideo) return;
  const cur = trailerVideo.currentTime;
  $$('button', trailerChEl).forEach((b, i) => {
    const start = trailerChaptersData[i][0];
    const end = trailerChaptersData[i + 1]?.[0] ?? 59.5;
    b.setAttribute('aria-current', String(cur >= start && cur < end));
  });
}
function openTrailerModal(e) {
  if (!trailerModal || typeof trailerModal.showModal !== 'function') return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  halt();
  trailerModal.showModal();
  trailerVideo.play().catch(() => { });
}
['#openTrailer', '#heroTrailer'].forEach(sel => {
  const el = $(sel);
  if (el) el.addEventListener('click', openTrailerModal);
});
if (trailerModal) {
  $('#closeTrailer')?.addEventListener('click', () => trailerModal.close());
  trailerModal.addEventListener('click', e => {
    if (e.target === trailerModal) trailerModal.close();
  });
  trailerModal.addEventListener('close', () => {
    trailerVideo.pause();
  });
  trailerVideo?.addEventListener('timeupdate', syncTrailerChapter);
}

// Data-driven Leaderboard loader (remains in Coming soon state while data/leaderboard.json has published: false)
let lbData = null, lbFilter = 'overall';
function renderLeaderboard() {
  const pendingEl = $('#boardPending'), liveEl = $('#boardLive');
  if (!lbData || !lbData.published || !Array.isArray(lbData.entries) || lbData.entries.length === 0) {
    if (pendingEl) pendingEl.hidden = false;
    if (liveEl) liveEl.hidden = true;
    return;
  }
  if (pendingEl) pendingEl.hidden = true;
  if (liveEl) liveEl.hidden = false;
  const filters = [
    ['overall', tx('Overall (78)', '总榜 (78)')],
    ['offline', tx('Offline (56)', '离线 (56)')],
    ['web', tx('Web-enabled (22)', '联网 (22)')]
  ];
  const scoreKey = lbFilter === 'overall' ? 'overall_pct' : lbFilter === 'offline' ? 'offline_pct' : 'web_pct';
  const rows = [...lbData.entries].sort((a, b) => (b[scoreKey] ?? -1) - (a[scoreKey] ?? -1));
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  liveEl.innerHTML =
    '<div class="lb-controls"><div class="lb-tabs" role="group">' +
    filters.map(([k, lbl]) => '<button type="button" data-f="' + k + '" aria-pressed="' + String(lbFilter === k) + '">' + lbl + '</button>').join('') +
    '</div><span class="pipe-spec">' + esc(lbData.edition || 'DD78-EN02') + ' · ' + esc(lbData.updated_at || '') + '</span></div>' +
    '<div class="lb-wrap"><table class="lb-table"><thead><tr>' +
    '<th>#</th><th>' + tx('Model', '模型') + '</th><th>' + tx('Pass Rate', '通过率') + '</th>' +
    '<th>' + tx('Solved', '通过题数') + '</th><th>' + tx('Offline', '离线') + '</th><th>' + tx('Web', '联网') + '</th>' +
    '</tr></thead><tbody>' +
    rows.map((r, i) => {
      const val = Number(r[scoreKey] ?? 0);
      return '<tr><td>' + pad(i + 1) + '</td><td>' + esc(r.model) + '</td><td><span class="lb-bar"><span class="lb-track"><span class="lb-fill" style="width:' + clip(val, 0, 100) + '%"></span></span><strong>' + val.toFixed(1) + '%</strong></span></td>' +
        '<td>' + esc(r.solved ?? '—') + ' / ' + esc(lbData.denominator || 78) + '</td>' +
        '<td>' + (r.offline_pct != null ? Number(r.offline_pct).toFixed(1) + '%' : '—') + '</td>' +
        '<td>' + (r.web_pct != null ? Number(r.web_pct).toFixed(1) + '%' : '—') + '</td></tr>';
    }).join('') +
    '</tbody></table></div>' +
    '<p class="lb-note">' + tx('Strict binary scoring (CLEAN PASS = 1; fixed denominator 78).', '严格二值计分（仅 CLEAN PASS 记 1；固定分母 78）。') + '</p>';
  $$('.lb-tabs button', liveEl).forEach(b => b.addEventListener('click', () => { lbFilter = b.dataset.f; renderLeaderboard(); }));
}
fetch('./data/leaderboard.json', { cache: 'no-cache' })
  .then(r => r.ok ? r.json() : null)
  .then(d => { lbData = d; renderLeaderboard(); })
  .catch(() => { });

// Copy BibTeX & Harbor CLI Quickstart
function wireCopy(btnSel, srcSel, enLabel, zhLabel) {
  const b = $(btnSel);
  if (!b) return;
  b.addEventListener('click', async () => {
    const text = $(srcSel)?.textContent?.trim() || '';
    try { await navigator.clipboard.writeText(text); } catch { }
    b.classList.add('copied');
    const sp = $('span', b);
    if (sp) sp.textContent = tx('Copied', '已复制');
    setTimeout(() => {
      b.classList.remove('copied');
      if (sp) sp.textContent = tx(enLabel, zhLabel);
    }, 1800);
  });
}
wireCopy('#copyBibtex', '#bibtexText', 'Copy BibTeX', '复制 BibTeX');
wireCopy('#copyHarborCmd', '#harborCmdText', 'Copy CLI', '复制命令');
wireCopy('#copyHomeSkillCmd', '#homeSkillCmd', 'Copy Skill', '复制命令');

$$('[data-zh]').forEach(n => n.dataset.en = n.textContent);
function localize() {
  document.documentElement.lang = cn ? 'zh' : 'en';
  document.title = tx('Detective Dojo — A multimodal reasoning benchmark', 'Detective Dojo · 多模态推理评测');
  $$('[data-zh]').forEach(n => n.textContent = n.dataset[cn ? 'zh' : 'en']);
  $('#lang').textContent = tx('中文', 'EN');
  $('#lang').setAttribute('aria-label', tx('切换到中文', 'Switch to English'));
  const watchHref = './watch/' + (cn ? '?lang=zh' : '?lang=en');
  ['#openTrailer', '#heroTrailer', '#fullWatchLink', '#cpWatchFull'].forEach(sel => {
    const el = $(sel);
    if (el) el.href = watchHref;
  });
  const submitHref = './submit/' + (cn ? '?lang=zh' : '');
  ['#navSubmit', '#ctaSubmit', '#footSubmit', '#heroSubmit'].forEach(sel => {
    const el = $(sel);
    if (el) el.href = submitHref;
  });
  const rs = $('#rosterSearch');
  if (rs) rs.placeholder = tx('Search title, question, ID, modality…', '搜索题名、问题、编号或模态…');
  nav.setAttribute('aria-label', tx('Main', '主菜单'));
  hamb.setAttribute('aria-label', tx('Menu', '菜单'));
  actor.alt = tx('A detective slumps into a chair and holds his forehead.', '一名侦探瘫坐在椅子上，抬手扶额。');
  $('#trackDeck')?.setAttribute('aria-label', tx('Filter by reasoning track', '按推理题型筛选'));
  $$('.sectionhead h2').forEach(h => h.setAttribute('aria-label', $$('[data-zh]', h).map(s => s.textContent).join(cn ? '' : ' ')));
  actorLabel(); timeUI(); soundButtons(); feedback(); renderDistribution(); renderCaseGallery(); renderTrailerChapters(); renderLeaderboard();
  if (cpModal?.open) loadCaseIntoModal(activeCaseIdx, false, true);
}
$('#lang').onclick = () => {
  cn = !cn; localize();
  let link = new URL(location.href);
  link.searchParams.set('lang', cn ? 'zh' : 'en');
  try { history.replaceState({}, '', link.href); } catch { }
};
localize();
