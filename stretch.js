// ストレッチアプリ（前屈と開脚）。日本語版だけ。カメラは facecam.js、写真の記録は growth.js。
// 前屈はスマホを足に挟み、開脚は両足の間に立てて、前に倒れる。顔が近づくほど大きく映るので、目と目の間の大きさから距離を出し、動きに合わせてその場で声をかける。
const Stretch = (() => {
  const READY_SEC = 8;    // スタートから数え始めるまで。この間にスマホを置いて座る
  const EYES_CM = 6.3;    // 目と目の間の長さ（大人の平均）
  const FOCAL = 0.66;     // 前面カメラの焦点距離 ÷ 映像の長い辺。機種で1割ほど違うので、距離は「約」と出す
  const REACH = 0.8;      // 起きているときの距離のこれだけまで近づいたら数え始める
  const ALWAYS_CM = 55;   // これより近ければ、起きたときの距離がわからなくても数える
  const BREAK_SEC = 30;   // 続けて曲げるのはここまで。超えたら休ませる

  const STRICT = {
    note: '痛くなる手前で止めて、反動をつけずにゆっくり。腰や脚を痛めている人はやめておこう。カメラの映像はこのスマホの中だけで使い、送信しません。',
    loading: 'カメラを起動中…',
    go: '画面を見たまま、\u200bゆっくり前に倒れろ',
    noFace: '顔が映ってないぞ。\u200b画面を少し上に向けろ',
    denied: 'カメラが使えないと\u200b見てやれない。\u200bスマホかブラウザの設定で\u200b許可しろ',
    noCamera: 'カメラを開けない。\u200bほかのアプリを閉じて\u200bもう一度押せ',
    failed: '顔検出を読み込めない。\u200b電波を確認して\u200bもう一度押せ'
  };
  const GENTLE = {
    ...STRICT,
    go: '画面を見たまま、\u200bゆっくり前に倒れてみよう',
    noFace: '顔が見えないよ。\u200b画面を少し上に向けてね',
    denied: 'カメラが使えないと\u200b見てあげられないんだ。\u200bスマホかブラウザの設定で\u200b許可してね',
    noCamera: 'カメラを開けないみたい。\u200bほかのアプリを閉じて\u200bもう一度押してね',
    failed: '顔検出を読み込めないみたい。\u200b電波を確認して\u200bもう一度押してね'
  };
  // 種目。記録と写真は種目ごとに分ける
  const MOVES = {
    zenkutsu: {
      name: '前屈', guide: '▼ スマホを足に挟み 顔に向ける ▼', how: '脚を伸ばして座り、足の間にスマホを挟む。',
      strict: { idle: 'スタートを押したら\u200b8秒で\u200b足に挟んで座れ', ready: '足に挟んで、\u200b座れ' },
      gentle: { idle: 'スタートを押したら\u200b8秒で\u200b足に挟んで座ってね', ready: '足に挟んで、\u200bゆっくり座ってね' }
    },
    kaikyaku: {
      name: '開脚', guide: '▼ スマホを両足の間に立てる ▼', how: '脚を開いて座り、かかととかかとの真ん中にスマホを立てる。ペットボトルや本に立てかけると倒れない。',
      strict: { idle: 'スタートを押したら\u200b8秒でスマホを立てて\u200b脚を開け', ready: '前に立てて、\u200b脚を開け' },
      gentle: { idle: 'スタートを押したら\u200b8秒でスマホを立てて\u200b脚を開いてね', ready: '前に立てて、\u200bゆっくり脚を開いてね' }
    }
  };
  let move = 'zenkutsu';
  try { if (localStorage.getItem('stretch-move') in MOVES) move = localStorage.getItem('stretch-move'); } catch (e) {}
  const text = key => MOVES[move][Coach.gentle ? 'gentle' : 'strict'][key] || (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const dot = document.getElementById('camdot');
  const ring = document.getElementById('camring');
  const meter = document.getElementById('meter');

  // 顔までの距離の変化を見て、数える秒と、言うべきこと（taunts.js の STRETCH の名前）を決める。
  // cm: 顔が映っていないときは null / best: これまでで一番近い距離（なければ 0）
  function makeCoach(best, startedAt) {
    let d = null, far = 0, eased = 0, last = startedAt, seenAt = startedAt, holding = false, held = 0, streak = 0;
    let secFar = 0, record = 0, seenThisSec = false;
    let spokeAt = startedAt, ref = 0, anchor = 0, anchorAt = 0, stuck = 0, near = false, beaten = false, restUntil = 0;
    let idleAt = startedAt, idleNear = Infinity;
    let pivot = 0, dir = 1, turns = [];
    const target = () => eased || Math.max(Math.min(far * REACH, 100), ALWAYS_CM);

    // 短い間に行ったり来たりしていたら反動とみなす
    function bouncing(now) {
      const step = Math.max(4, d * 0.08);
      if (dir > 0 ? d > pivot : d < pivot) pivot = d;
      if (Math.abs(d - pivot) >= step) {
        dir = d > pivot ? 1 : -1;
        pivot = d;
        turns.push(now);
      }
      turns = turns.filter(t => now - t < 4000);
      if (turns.length < 4) return false;
      turns = [];
      return true;
    }
    function moved(now) { anchor = d; anchorAt = now; }

    return {
      get cm() { return d; },
      get target() { return target(); },
      get holding() { return holding; },
      get record() { return record; },
      // { second: 1秒たった, newRecord: このセットで一番近い, say: 言うこと, urgent: 途中でも切って言う }
      feed(cm, now) {
        const dt = Math.min(now - last, 500);
        last = now;
        const out = {};
        const say = (kind, urgent) => { out.say = kind; out.urgent = !!urgent; spokeAt = now; };
        const quiet = now - spokeAt;

        if (cm === null) {
          // 深く曲げると顔が近すぎて映らなくなるので、近かったときは長めに待つ
          if (now - seenAt > (d !== null && d < 35 ? 8000 : 1500)) {
            if (holding) { holding = false; streak = held = 0; }
            idleNear = Infinity;
            if (now - seenAt > 5000 && quiet > 6000) say('LOST');
            if (!holding) { idleAt = now; return out; }
          }
        } else {
          d = d === null || now - seenAt > 1000 ? cm : d + (cm - d) * (1 - Math.exp(-dt / 200));
          seenAt = now;
          far = Math.max(far, Math.min(d, 130));
          if (bouncing(now)) say('BOUNCE', true);
          if (!holding && d <= target()) {
            holding = true;
            held = streak = stuck = 0;
            secFar = 0;
            ref = d;
            moved(now);
            restUntil = 0;
            if (!out.say && quiet > 1500) say('ENTER', true);
          } else if (holding && d > target() * 1.08) {
            holding = false;
            idleAt = now;
            idleNear = Infinity;
            if (!out.say && quiet > 1500 && now > restUntil) say('RELEASE', true);
          }
          if (holding) { secFar = Math.max(secFar, d); seenThisSec = true; }
        }

        if (holding) {
          held += dt;
          if (held >= 1000) {
            held -= 1000;
            streak++;
            out.second = true;
            // 一瞬だけ近づいたものは記録にしない（1秒の中で一番遠かったところを使う）
            if (seenThisSec && cm !== null && (!record || secFar < record - 0.5)) {
              record = secFar;
              out.newRecord = true;
              if (best && !beaten && record <= best - 1 && !out.say) { beaten = true; say('RECORD', true); }
            }
            secFar = 0;
            seenThisSec = false;
            if (streak === BREAK_SEC) { streak = 0; restUntil = now + 15000; say('BREAK', true); }
          }
          if (out.say || cm === null) return out;
          const step = Math.max(3, d * 0.06);
          if (Math.abs(d - anchor) > step * 0.7) { moved(now); stuck = 0; }
          if (quiet < 4000 || now < restUntil) return out;
          if (best && !near && d > best && d - best < 4) { near = true; say('NEAR'); }
          else if (d <= ref - step) say('DEEPER');
          else if (d >= ref + step) say('BACK');
          else if (now - anchorAt > 6000 && quiet > 5500) { say(++stuck % 3 === 0 ? 'LIMIT' : 'STUCK'); anchorAt = now; }
          else if (quiet > 6500) say('ANY');
          if (out.say) ref = d;
          return out;
        }

        // 線まで届かないところで粘っている人には、そこを線にして数える。無理に曲げさせない
        if (d !== null && cm !== null && !out.say) {
          if (d < idleNear - 3) { idleNear = d; idleAt = now; }
          else if (d > idleNear * 1.08) { idleNear = d; idleAt = now; }
          if (!eased && now - idleAt > 6000 && idleNear < far * 0.93) {
            eased = d * 1.03;
            say('EASED', true);
          } else if (quiet > 6000 && now > restUntil) say('REST');
        }
        return out;
      }
    };
  }

  function distance(face) {
    const [a, b] = face.eyes, vw = cam.video.videoWidth, vh = cam.video.videoHeight;
    const px = Math.hypot((a.x - b.x) * vw, (a.y - b.y) * vh);
    return Math.min(EYES_CM * FOCAL * Math.max(vw, vh) / Math.max(px, 1), 200);
  }

  // 種目ごとに、日ごとの一番近い距離: { zenkutsu: { "2026-12-14": 42 }, kaikyaku: {} }
  let depth = {};
  try { depth = JSON.parse(localStorage.getItem('stretch-depth')) || {}; } catch (e) {}
  for (const k in MOVES) depth[k] = depth[k] || {};
  const bestDepth = k => Math.min(...Object.values(depth[k])); // 記録がなければ Infinity
  function saveDepth(cm) {
    const k = fmt(new Date());
    if (depth[move][k] <= cm) return;
    depth[move][k] = cm;
    try { localStorage.setItem('stretch-depth', JSON.stringify(depth)); } catch (e) {}
  }

  let coach = null, best = 0, shownAt = 0, improved = false;
  function talk(line, urgent) {
    if (!line) return;
    msgEl.textContent = line;
    Voice.say(line, urgent);
  }
  function showFace(face, now) {
    dot.hidden = ring.hidden = !face;
    if (face) {
      const size = face.w * 1.35;
      for (const el of [dot, ring]) {
        el.style.left = face.x * 100 + '%';
        el.style.top = face.y * 100 + '%';
      }
      dot.style.width = dot.style.height = size + 'px';
      ring.style.width = ring.style.height = size * Math.max(coach.cm / coach.target, 1) + 'px';
      ring.hidden = coach.holding;
    }
    if (now - shownAt > 250 && coach.cm !== null) {
      shownAt = now;
      meter.hidden = false;
      meter.querySelector('b').textContent = Math.round(coach.cm);
      meter.querySelector('small').textContent = best ? `自己ベスト 約${best}cm` : '';
    }
  }

  const cam = FaceCam.create({
    text,
    readySec: READY_SEC,
    begin(now) {
      best = Number.isFinite(bestDepth(move)) ? bestDepth(move) : 0;
      improved = false;
      coach = makeCoach(best, now);
      Voice.say(text('go'), true);
    },
    frame(face, now) {
      const did = coach.feed(face ? distance(face) : null, now);
      showFace(face, now);
      html.classList.toggle('hold', coach.holding);
      let line = null, urgent = did.urgent;
      if (did.second) {
        rep();
        line = Taunts.stretch(move, 'AT', count);
        if (goal && sum(log[fmt(new Date())]) === goal) line = Taunts.stretch(move, 'GOAL');
        if (line) urgent = true;
      }
      if (did.newRecord) {
        const cm = Math.round(coach.record);
        saveDepth(cm);
        improved = !!best && cm < best;
        if (face) Growth.take(cam.video, face, cm, move);
      }
      if (did.say && !(line && !did.urgent)) line = did.say === 'LOST' ? text('noFace') : Taunts.stretch(move, did.say);
      if (did.say === 'ENTER') beep(880);
      if (did.say === 'BREAK' || did.say === 'LOST') beep(330);
      talk(line, urgent);
    },
    end() {
      dot.hidden = ring.hidden = meter.hidden = true;
      html.classList.remove('hold');
    }
  });

  // ホームに出す、体の硬さの記録。押すと、下の写真もその種目に変わる
  const depthEl = document.getElementById('depth');
  function renderHome() {
    const k = fmt(new Date());
    depthEl.querySelectorAll('button').forEach(b => {
      const m = b.dataset.move, latest = depth[m][k] || depth[m][Object.keys(depth[m]).sort().at(-1)];
      b.setAttribute('aria-pressed', m === move);
      b.innerHTML = `<span>${MOVES[m].name}</span><b>${latest ? '約' + latest + 'cm' : 'まだ'}</b><small>${latest ? 'ベスト 約' + bestDepth(m) + 'cm' : '測ってない'}</small>`;
    });
    const days = Object.keys(depth[move]).sort(), day = days.at(-1);
    const now = depth[move][day], before = depth[move][days.at(-2)], diff = before - now;
    depthEl.querySelector('p').textContent = !day ? '顔とスマホの距離。近いほど柔らかい'
      : Coach.gentle
      ? (!before ? '次はどこまで来られるかな' : diff > 1 ? `前より${diff}cm近いよ。すごい` : diff < -1 ? '硬い日もあるよ。ゆっくりいこう' : '前と同じくらい。いい調子だよ')
      : (!before ? '次は、これより近づいてみろ' : diff > 1 ? `前より${diff}cm近い。やるじゃん` : diff < -1 ? `前より${-diff}cm遠い。また固まったな` : '前とほぼ同じ。伸びしろしかないな');
  }

  // 種目の切り替え（始める前とホーム）
  function renderMove() {
    html.dataset.move = move;
    document.getElementById('guide').textContent = MOVES[move].guide;
    document.querySelector('#situp-how p').textContent = MOVES[move].how + STRICT.note;
    document.querySelectorAll('#move button').forEach(b => b.setAttribute('aria-pressed', b.dataset.move === move));
  }
  document.querySelectorAll('#move button, #depth button').forEach(b => b.addEventListener('click', () => {
    move = b.dataset.move;
    try { localStorage.setItem('stretch-move', move); } catch (e) {}
    renderMove();
    msgEl.textContent = text('idle');
    renderHome();
    Growth.renderHome();
  }));
  renderMove();

  return Object.assign(cam, {
    makeCoach, renderHome, MOVES,
    getMove: () => move,
    endLine: count => Taunts.stretch(move, !count ? 'END_ZERO' : improved ? 'END_BEST' : 'END', count)
  });
})();
