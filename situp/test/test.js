// 数え方テスト。同じ映像を新しい数え方と今の公開版の両方で数え、理由と検出の様子を画面に出す
const $ = id => document.getElementById(id);
const VENDOR = new URL('../../vendor/mediapipe/', location.href).href;
const SLOT = 100; // 結果に入れる記録の間隔（ミリ秒）

let run = null, stream = null, audio = null, truth = 5;

function beep(freq) {
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.25;
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.12);
  } catch (e) {}
}
const show = id => { for (const s of ['intro', 'run', 'done']) $(s).hidden = s !== id; };

let detector = null;
const load = () => detector ||= import(VENDOR + 'vision_bundle.mjs').then(m => m.FaceDetector.createFromOptions(
  { wasmLoaderPath: VENDOR + 'vision_wasm_internal.js', wasmBinaryPath: VENDOR + 'vision_wasm_internal.wasm' },
  { baseOptions: { modelAssetPath: VENDOR + 'blaze_face_short_range.tflite', delegate: 'CPU' }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 }
));

function findFace(det, now) {
  const video = $('cam'), vw = video.videoWidth, vh = video.videoHeight;
  let best = null;
  const all = det.detectForVideo(video, now).detections;
  for (const d of all) if (!best || d.boundingBox.width > best.boundingBox.width) best = d;
  if (!best) return null;
  const b = best.boundingBox, W = video.clientWidth, H = video.clientHeight, k = Math.max(W / vw, H / vh);
  return {
    x: 0.5 - (b.originX + b.width / 2 - vw / 2) * k / W, y: 0.5 + (b.originY + b.height / 2 - vh / 2) * k / H,
    w: b.width * k, h: b.height * k, size: b.width / Math.min(vw, vh), score: best.categories[0].score, faces: all.length
  };
}

async function start() {
  const mine = run = { log: [], slots: [], marks: [], news: 0, lives: 0, frames: 0, slow: 0 };
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  navigator.wakeLock?.request('screen').catch(() => {});
  $('error').textContent = '';
  $('events').textContent = '';
  $('n-new').textContent = $('n-live').textContent = 0;
  $('line').hidden = $('box').hidden = true;
  $('info').textContent = '';
  $('state').textContent = 'カメラを起動中…';
  show('run');
  try {
    const loading = load();
    loading.catch(() => { detector = null; });
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
    if (run !== mine) return close();
    $('cam').srcObject = stream;
    await $('cam').play().catch(() => {});
    const det = await loading;
    for (let s = 5; s > 0; s--) {
      if (run !== mine) return;
      $('state').textContent = `膝に挟んで寝る… ${s}`;
      beep(440);
      await new Promise(r => setTimeout(r, 1000));
    }
    if (run !== mine) return;
    beep(880);
    track(mine, det);
  } catch (e) {
    close();
    run = null;
    show('intro');
    $('error').textContent = e.name === 'NotAllowedError' ? 'カメラが許可されていません。ブラウザの設定で、このサイトのカメラを許可してください。' : 'うまく始められませんでした: ' + e.message;
  }
}

function track(mine, det) {
  const t0 = mine.t0 = performance.now(), video = $('cam');
  const note = (now, what, why = '') => {
    mine.log.push(`${((now - t0) / 1000).toFixed(1)} ${what} ${why}`);
    $('events').innerHTML = '';
    for (const l of mine.log.slice(-3)) $('events').append(l, document.createElement('br'));
  };
  const fresh = makeCounter(t0, note), live = liveCounter(t0);
  let frame = -1, frameAt = t0, liveAt = -1e9;
  const step = () => {
    if (run !== mine) return;
    requestAnimationFrame(step);
    if (video.readyState < 2 || !video.videoWidth || video.currentTime === frame) return;
    frame = video.currentTime;
    const now = performance.now();
    if (now - frameAt > 1000) { fresh.skip(now); note(now, '映像が止まっていた', ((now - frameAt) / 1000).toFixed(1) + '秒'); }
    mine.slow = Math.max(mine.slow, now - frameAt);
    frameAt = now;
    mine.frames++;
    let face;
    try { face = findFace(det, now); } catch (e) { note(now, '検出エラー', e.message); return; }
    live.tick(now);
    if (face) {
      const h = 1 - face.y;
      if (fresh.feed(h, now)) { $('n-new').textContent = ++mine.news; mine.marks.push([now, '#7dffb0']); beep(1200); }
      if (live.feed(h, now) && now - liveAt >= 400) { liveAt = now; $('n-live').textContent = ++mine.lives; mine.marks.push([now, '#ff4b3e']); note(now, '公開版が1回'); }
      Object.assign($('box').style, { left: `calc(${face.x * 100}% - ${face.w / 2}px)`, top: `calc(${face.y * 100}% - ${face.h / 2}px)`, width: face.w + 'px', height: face.h + 'px' });
    } else {
      fresh.miss(now);
    }
    mine.slots[Math.floor((now - t0) / SLOT)] = face ? [1 - face.y, face.size] : null;
    $('box').hidden = !face;
    const line = fresh.line;
    $('line').hidden = line === null;
    if (line !== null) $('line').style.top = (1 - line) * 100 + '%';
    $('state').textContent = fresh.state;
    $('info').textContent = `1秒に${(mine.frames / Math.max(1, (now - t0) / 1000)).toFixed(0)}コマ ・ ` + (face ? `高さ${(1 - face.y).toFixed(2)} 大きさ${face.size.toFixed(2)} 確かさ${face.score.toFixed(2)} 顔${face.faces}つ` : '顔が見つからない');
    graph(mine, now, line);
  };
  step();
}

// 直近12秒の顔の高さ。縦線は1回と数えたところ（緑 = 新しい数え方、赤 = 公開版）
function graph(mine, now, line) {
  const c = $('graph'), g = c.getContext('2d'), W = c.width, H = c.height, SPAN = 12000;
  const X = t => W - (now - t) / SPAN * W;
  g.clearRect(0, 0, W, H);
  for (const [t, color] of mine.marks) if (now - t < SPAN) { g.fillStyle = color; g.fillRect(X(t), color === '#ff4b3e' ? H / 2 : 0, 4, H / 2); }
  if (line !== null) { g.fillStyle = '#ff4b3e'; g.fillRect(0, H - line * H, W, 2); }
  g.fillStyle = '#fff';
  const last = mine.slots.length - 1;
  for (let i = Math.max(0, last - SPAN / SLOT); i <= last; i++) if (mine.slots[i]) g.fillRect(X(mine.t0 + i * SLOT), H - mine.slots[i][0] * H - 2, 5, 5);
}

function close() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
  $('cam').srcObject = null;
}

let result = null;
function stop() {
  const mine = run;
  run = null;
  close();
  if (!mine || !mine.t0) return show('intro');
  result = mine;
  result.sec = (performance.now() - mine.t0) / 1000;
  $('sum').textContent = `新しい数え方は${mine.news}回、今の公開版は${mine.lives}回と数えました。`;
  show('done');
  write();
}
function write() {
  const r = result, two = v => String(Math.min(99, Math.max(0, Math.round(v * 100)))).padStart(2, '0');
  $('truth').textContent = truth;
  // 記録は0.1秒ごとに4文字: 顔の高さ2けた + 大きさ2けた。.... = 顔なし、____ = その間にコマなし
  const data = Array.from(r.slots, s => s === undefined ? '____' : s ? two(s[0]) + two(s[1]) : '....').join('');
  $('out').value = [`【Sit-upテスト】本当${truth}回 新${r.news}回 公開版${r.lives}回`,
    `${r.sec.toFixed(0)}秒 1秒に${(r.frames / r.sec).toFixed(1)}コマ 最長の間${Math.round(r.slow)}ミリ秒 画面${innerWidth}x${innerHeight}`, navigator.userAgent, ...r.log, data].join('\n');
}

$('start').addEventListener('click', start);
$('stop').addEventListener('click', stop);
$('again').addEventListener('click', () => { $('copy').textContent = '結果をコピー'; show('intro'); });
$('less').addEventListener('click', () => { truth = Math.max(0, truth - 1); write(); });
$('more').addEventListener('click', () => { truth++; write(); });
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('out').value); } catch (e) { $('out').select(); document.execCommand('copy'); }
  $('copy').textContent = 'コピーしました';
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' && run) stop(); });
load().catch(() => { detector = null; });
