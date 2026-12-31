// 腕立て・腹筋・ストレッチ・プランク・スクワットのアプリ、日本語版と英語版で共用。
// mode: 'pushup'（腕立て）、'situp'（腹筋）、'stretch'（前屈と開脚）、'plank'（プランク）、'squat'（スクワット）。ストレッチとプランクは、回数ではなく秒数を数える。記録や設定はアプリごとに分けて、この名前を頭につけて保存する
const mode = document.documentElement.dataset.app;
const camera = mode !== 'pushup'; // 腕立て以外はカメラで数える
const stretch = mode === 'stretch', plank = mode === 'plank', squat = mode === 'squat';
const timed = stretch || plank; // 秒数を数える
// 腹筋: 日本語版は、スマホを横に置くか膝に挟むかを選べる（situp-side.js）。英語版は膝に挟むだけ
const coach = mode === 'situp' ? (typeof SitupSide === 'undefined' ? Situp : SitupSide) : stretch ? Stretch : plank ? Plank : squat ? Squat : null;
const photos = mode === 'situp' ? (typeof SitupSide === 'undefined' ? FaceCard : SitupSide.result) : stretch ? Growth : plank ? Plank.result : squat ? Squat.result : null; // セットのあとに見せる写真や振り返り
const STRICT = document.documentElement.lang === 'en' ? {
  idle: 'Chin on the screen!',
  today: ' reps', none: '0 reps today. What are you doing?', short: 'Not enough yet. One more set.', done: 'Not bad. Do it again tomorrow.',
  total: (best, all) => `Best ${best} reps · Total ${all} reps`,
  goal: n => n + ' reps/day'
} : {
  idle: 'アゴをつけろ',
  today: '回', none: '今日はまだ0回か。何してんだ', short: 'まだ足りない。もう一セット', done: 'やるじゃん。明日も続けろ',
  total: (best, all) => `ベスト ${best}回 ・ 合計 ${all}回`,
  goal: n => (plan || 'マイ') + '計画　1日 ' + n + '回'
};
if (stretch) Object.assign(STRICT, {
  today: '秒', none: '今日はまだ0秒か。固まってるぞ', short: 'まだ硬い。もう1セット', done: 'ほぐれたな。明日もやらないと戻るぞ',
  total: (best, all) => `ベスト ${best}秒 ・ 合計 ${all}秒`,
  goal: n => (plan || 'マイ') + '計画　1日 ' + n + '秒'
});
if (plank) Object.assign(STRICT, {
  today: '秒', none: '今日はまだ0秒か。床が待ってるぞ', short: 'まだ柔らかい。もう1セット', done: '固まってきたな。明日も板になれ',
  total: (best, all) => `ベスト ${best}秒 ・ 合計 ${all}秒`,
  goal: n => (plan || 'マイ') + '計画　1日 ' + n + '秒'
});
if (squat) Object.assign(STRICT, { none: '今日はまだ0回か。椅子に負けてるぞ', short: 'まだ浅い。もう1セット', done: 'やるじゃん。明日の階段、気をつけろ' });
const GENTLE = {
  ...STRICT,
  idle: 'アゴをつけてね',
  none: '今日はこれからだね。まずは1回、一緒にやろう', short: 'いい調子。もう1セットいけたら最高だね', done: '目標達成。今日のあなた、すごいよ',
  tagline: '来てくれてありがとう。<wbr>今日も一緒にやろう', finish: '今日はここまで（終わり）'
};
if (stretch) GENTLE.none = '今日はこれからだね。10秒だけ、一緒に伸びよう';
if (plank) GENTLE.none = '今日はこれからだね。10秒だけ、一緒にやろう';
// 今のコーチの言葉
const text = key => (Coach.gentle ? GENTLE : STRICT)[key];
const idleText = () => camera ? coach.text('idle') : text('idle');

// 目標の [最初の値, ＋−で動く量, 上限]
const [GOAL_START, GOAL_STEP, GOAL_MAX] = stretch ? [90, 10, 600] : plank ? [60, 10, 600] : [20, 1, 500];

const countEl = document.getElementById('count');
const msgEl = document.getElementById('msg');
const startBtn = document.getElementById('start');
const finishBtn = document.getElementById('finish');
const taglineEl = document.getElementById('tagline');
STRICT.finish = finishBtn.textContent;
STRICT.tagline = taglineEl.innerHTML;
const newSetBtn = document.getElementById('newset');
const afterEl = document.getElementById('after');
const views = { train: document.getElementById('train'), home: document.getElementById('home') };
const COLORS = ['#ff4b3e', '#ff8a75', '#ffb8a6', '#ffe0d6', '#8e8e9c'];

// 記録: { "2026-12-14": [1セット目の回数, 2セット目の回数, ...] }
let log = {};
try { log = JSON.parse(localStorage.getItem(mode + '-log')) || {}; } catch (e) { log = {}; }
for (const k in log) { if (typeof log[k] === 'number') log[k] = [log[k]]; } // 古い形式の変換
function saveLog() { try { localStorage.setItem(mode + '-log', JSON.stringify(log)); } catch (e) {} if (window.syncPush) syncPush(); }
function fmt(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function sum(arr) { return (arr || []).reduce((a, b) => a + b, 0); }
function bestSet() {
  let b = 0;
  for (const k in log) log[k].forEach((n, i) => { if (n > b && !(plank && Plank.isSide(k, i))) b = n; }); // サイドプランクは左右の合計なので、自己ベストは別にする
  return b;
}

let view = 'home';
let count = 0, touching = false, lastRep = 0, started = false, finished = false, audioCtx = null, prevBest = 0;

// 音（iPhoneでも鳴るように、スタート操作の中で準備する）
function ensureAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
}
function beep(freq = 880) {
  try {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.2;
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 0.08);
  } catch (e) {}
}

function rep() {
  if (view !== 'train' || !started || finished) return;
  const now = Date.now();
  if (now - lastRep < 400) return;
  lastRep = now;
  count++;
  countEl.textContent = count;
  const k = fmt(new Date());
  if (!log[k] || !log[k].length) log[k] = [0];
  log[k][log[k].length - 1]++;
  saveLog();
  if (timed) return; // 1秒ごとに鳴らすとうるさい。声かけは stretch.js と plank.js が動きを見てする
  msgEl.textContent = Taunts.rep({ mode, count, today: sum(log[k]), goal, best: prevBest });
  Voice.say(msgEl.textContent);
  if (navigator.vibrate) navigator.vibrate(30); // Androidのみ対応
  beep();
  countEl.classList.remove('flash');
  void countEl.offsetWidth;
  countEl.classList.add('flash');
}

// アゴが画面に触れた瞬間をカウント（ボタンへのタッチは除外）。腹筋はカメラで数えるので、触れても数えない
document.addEventListener('touchstart', e => {
  if (camera) return;
  if (e.target.closest('button')) return;
  if (!touching) rep();
  touching = true;
}, { passive: true });
document.addEventListener('touchend', e => { touching = e.touches.length > 0; }, { passive: true });
document.addEventListener('touchcancel', e => { touching = e.touches.length > 0; }, { passive: true });
if (!('ontouchstart' in window)) {
  document.addEventListener('mousedown', e => {
    if (camera) return;
    if (e.target.closest('button')) return;
    rep();
  });
}

// 画面が消えないようにする（iOS 16.4以降のSafariなど対応端末のみ）
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (started && document.visibilityState === 'visible') keepAwake();
});

function startSet() {
  ensureAudio();
  if (!camera) return beginSet();
  photos.clear();
  coach.start(beginSet);
}
// 1セット開始：今日の記録に新しいセットを追加
function beginSet() {
  prevBest = bestSet();
  count = 0;
  countEl.textContent = 0;
  finished = false;
  started = true;
  document.documentElement.classList.add('running');
  document.documentElement.classList.remove('idle');
  const k = fmt(new Date());
  if (!log[k]) log[k] = [];
  log[k].push(0);
  saveLog();
  startBtn.style.display = 'none';
  finishBtn.style.display = 'block';
  afterEl.style.display = 'none';
  msgEl.textContent = idleText();
  if (!camera) Voice.say(idleText(), true);
  keepAwake();
}

startBtn.addEventListener('click', startSet);
newSetBtn.addEventListener('click', startSet);
finishBtn.addEventListener('click', () => {
  if (camera && coach.preparing) { Voice.stop(); coach.stop(); resetTrain(); return; }
  if (finished) return;
  finished = true;
  if (camera) coach.stop();
  document.documentElement.classList.remove('running');
  finishBtn.style.display = 'none';
  afterEl.style.display = 'flex';
  sayEnd();
  if (camera) photos.offer();
});
const setDone = () => finished; // 1セット終わって、結果を見せているところか
// 終わりの一言
function sayEnd() {
  msgEl.textContent = timed ? coach.endLine(count) : Taunts.end(mode, count, prevBest);
  Voice.say(msgEl.textContent, true);
}

// トレーニング画面をスタート前に戻す
function resetTrain(message) {
  started = finished = false;
  count = 0;
  countEl.textContent = 0;
  startBtn.style.display = '';
  finishBtn.style.display = afterEl.style.display = 'none';
  document.documentElement.classList.add('idle');
  msgEl.textContent = message || idleText();
}

// 押してから待たせないように、顔検出と声を先に読んでおく
function preload() {
  if (camera) coach.load().catch(() => {});
  const voice = Voice.load();
  if (voice) voice.catch(() => {});
}
// コーチを選ぶ（日本語版だけ。英語版には切り替えがない）
const coachBtns = document.querySelectorAll('#coach button');
function renderCoach() {
  coachBtns.forEach(b => b.setAttribute('aria-pressed', (b.dataset.coach === 'gentle') === Coach.gentle));
  finishBtn.textContent = text('finish');
  taglineEl.innerHTML = text('tagline');
  Voice.render();
}
coachBtns.forEach(b => b.addEventListener('click', () => {
  const gentle = b.dataset.coach === 'gentle';
  if (gentle === Coach.gentle) return;
  Coach.gentle = gentle;
  renderCoach();
  ensureAudio();
  preload();
  if (finished) { // セットのあと: 終わりの一言を、新しいコーチが言い直す
    sayEnd();
    if (mode === 'situp') FaceCard.offer(); // 顔カードのボタンの言葉も変える
  } else {
    msgEl.textContent = idleText();
    Voice.hello();
  }
  if (window.syncPush) syncPush();
}));
document.getElementById('gohome').addEventListener('click', () => show('home'));

// タブ切り替え
function show(name) {
  if (camera) photos.clear();
  Voice.stop();
  view = name;
  for (const k in views) views[k].classList.toggle('active', k === name);
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  if (name === 'home') renderHome();
  else preload();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));

function renderHome() {
  const todaySets = log[fmt(new Date())] || [];
  const t = sum(todaySets);
  document.getElementById('today-total').innerHTML = `<b>${t}</b>${goal ? '/ ' + goal : ''}${text('today')}`;
  document.querySelector('#goalbar i').style.width = (goal ? Math.min(100, t / goal * 100) : 0) + '%';
  document.getElementById('today-msg').textContent =
    t === 0 ? text('none') : t < (goal || (timed ? GOAL_START : 30)) ? text('short') : text('done');

  if (timed || squat) coach.renderHome();
  if (stretch) Growth.renderHome();

  const chart = document.getElementById('chart');
  chart.innerHTML = '';
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(fmt(d));
  }
  const max = Math.max(1, ...days.map(d => sum(log[d])));
  days.forEach((d, i) => {
    const sets = log[d] || [];
    const total = sum(sets);
    const segs = sets.map((n, s) => n > 0 ? `<i style="flex:${n} 0 0;background:${COLORS[s % COLORS.length]}"></i>` : '').join('');
    const row = document.createElement('div');
    row.className = 'row' + (total ? '' : ' zero') + (i === days.length - 1 ? ' now' : '');
    row.innerHTML = `<span class="date">${d.slice(8)}</span><span class="bar"><span class="stack" style="height:${total / max * 100}%">${segs}</span></span><span class="val">${total}</span>`;
    chart.appendChild(row);
  });

  const all = Object.values(log).reduce((a, arr) => a + sum(arr), 0);
  document.getElementById('total').textContent = text('total')(bestSet(), all);
}
setTimeout(() => {
  const s = document.getElementById('splash');
  s.classList.add('hide');
  setTimeout(() => {
    s.remove();
    if (!seen) showOnboard(goal ? 'how' : 'goal');
    else if (window.askNotify) askNotify();
  }, 700);
}, 2200);
document.getElementById('gotrain').addEventListener('click', () => show('train'));

// ===== 目標・計画・初回の使い方 =====
const PLAN_KEY = mode + '-plan';
const SEEN_KEY = mode + '-onboarded';
let goal = 0, plan = '', seen = false, draftGoal = GOAL_START;
try { goal = parseInt(localStorage.getItem(mode + '-goal')) || 0; } catch (e) {}
try { plan = localStorage.getItem(PLAN_KEY) || ''; } catch (e) {}
try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}

function renderGoalPill() {
  document.getElementById('goalpill').textContent = goal ? text('goal')(goal) : '';
}
function setDraft(n) {
  draftGoal = Math.min(GOAL_MAX, Math.max(GOAL_STEP, n));
  document.getElementById('goalnum').textContent = draftGoal;
}
function showOnboard(step) {
  document.getElementById('onboard').classList.add('show');
  document.getElementById('ob-goal').style.display = step === 'goal' ? '' : 'none';
  document.getElementById('ob-how').style.display = step === 'how' ? '' : 'none';
}
function finishOnboard() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
  if (window.syncPush) syncPush();
  document.getElementById('onboard').classList.remove('show');
  renderGoalPill();
  renderHome();
  if (window.askNotify) askNotify();
}
document.getElementById('minus').addEventListener('click', () => setDraft(draftGoal - GOAL_STEP));
document.getElementById('plus').addEventListener('click', () => setDraft(draftGoal + GOAL_STEP));
document.getElementById('goalnext').addEventListener('click', () => {
  goal = draftGoal;
  plan = document.getElementById('planname').value.trim();
  try { localStorage.setItem(mode + '-goal', String(goal)); localStorage.setItem(PLAN_KEY, plan); } catch (e) {}
  showOnboard('how');
});
document.getElementById('howdone').addEventListener('click', finishOnboard);
document.getElementById('goalchange').addEventListener('click', () => {
  setDraft(goal || GOAL_START);
  document.getElementById('planname').value = plan;
  showOnboard('goal');
});
setDraft(goal || GOAL_START);
document.getElementById('planname').value = plan;
renderCoach();
resetTrain();
renderGoalPill();
renderHome();
