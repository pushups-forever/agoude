// 映った体の関節から、曲げた角度・脚を開いた角度・膝の曲がりを出し、数える秒と言うべきことを決める。ストレッチアプリ用。
// 画面にもカメラにも触らないので、これだけで試せる。
const Posture = (() => {
  // MediaPipe の関節の番号。左右は本人から見た向き
  const LEFT = { shoulder: 11, hip: 23, knee: 25, ankle: 27 };
  const RIGHT = { shoulder: 12, hip: 24, knee: 26, ankle: 28 };

  // これより曲がっていたら注意し、STRAIGHT より伸びたら直ったとみなす。
  // まっすぐな脚はどこから映してもまっすぐに見える。写真約130枚で、伸ばした脚は160度以上、軽く曲げた脚（150度）は156度以下に出た
  const KNEE_DEG = 156, STRAIGHT_DEG = 160;
  // 数え始める角度。体が硬い人でも進むように、決まった深さではなく「一番起きていたときから、どれだけ倒れたか」で見る
  const ENTER_DEG = { front: 10, side: 8, guess: 5 }; // guess: 開脚で前に倒れたとき（奥行きの推定）
  const LEAST_DEG = 4;     // これだけでも倒れていれば、粘っている人とみなして数える
  const TRUST_MS = { zenkutsu: 15000, kaikyaku: 7000 }; // 前に倒れる動きがこれだけ読み取れなければ、本人を信じて数える
  const STEP_MS = 25000;   // 開脚で、数えないままこれだけたったら次の方向へ進む
  // 1回の流れ。柔らかくするには1か所30〜120秒を2〜3セット、という国際的な専門家の合意（Warneke ほか 2025、Delphi 法）に合わせた。
  // 前屈は 30秒×3。開脚は 前 → 右 → 左 を30秒ずつ2周（内ももは3方向とも伸びるので、合計3分）。null は休み
  const PLAN = {
    zenkutsu: ['front', null, 'front', null, 'front'],
    kaikyaku: ['front', 'right', 'left', null, 'front', 'right', 'left']
  };
  const HOLD_SEC = 30, REST_SEC = 15;
  // 測るたびにこれくらいはずれる（度）。これより小さい差は「伸びた」と言わない。front: 前屈 / side: 開脚の左右 / guess: 開脚の前（推定）
  const MARGIN = { front: 5, side: 5, guess: 10 };
  const BREATH_AT = [6, 16]; // 伸ばし始めてからこの秒数で、息のことを言う
  const LOST_MS = 3000;    // 深く曲げると体が隠れて一瞬見失う。これより短ければ、動いていないとみなす
  const LAST_SEC = 5;      // 残りがこの秒数になったら知らせる
  const DEG = 180 / Math.PI;

  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const len = v => Math.hypot(v.x, v.y);
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const angle = (u, v) => Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (len(u) * len(v) || 1)))) * DEG;
  const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];

  // 1コマぶんの体の形。lm: 0〜1 の位置と visibility / world: 推定した立体の位置 / vw, vh: 映像の大きさ
  function read(lm, world, vw, vh) {
    const at = i => ({ x: lm[i].x * vw, y: lm[i].y * vh, v: lm[i].visibility });
    const limb = n => {
      const [shoulder, hip, knee, ankle] = [at(n.shoulder), at(n.hip), at(n.knee), at(n.ankle)];
      return { shoulder, hip, knee, ankle, thigh: len(sub(knee, hip)), shin: len(sub(ankle, knee)), bend: angle(sub(hip, knee), sub(ankle, knee)), seen: Math.min(hip.v, knee.v, ankle.v) };
    };
    const l = limb(LEFT), r = limb(RIGHT);
    const shoulder = mid(l.shoulder, r.shoulder), hip = mid(l.hip, r.hip), torso = len(sub(shoulder, hip));
    const inside = p => p.x > vw * 0.01 && p.x < vw * 0.99 && p.y > vh * 0.01 && p.y < vh * 0.99;
    // 目線を入れる場所。横向きだと両目が重なるので、目と耳のうち一番離れた2点を使う
    const face = [2, 5, 7, 8].map(at);
    let eyes = [face[0], face[1]];
    for (const p of face) for (const q of face) if (len(sub(p, q)) > len(sub(...eyes))) eyes = [p, q];
    return {
      l, r, eyes, shoulder, hip, torso, world,
      whole: [l, r].every(s => inside(s.ankle) && inside(s.shoulder)) && inside(at(0)) && Math.max(l.seen, r.seen) > 0.5,
      wide: len(sub(l.shoulder, r.shoulder)) / (torso || 1) // 正面を向いていれば大きく、横を向いていれば小さい
    };
  }

  // 前屈（横から）: 0度 = まっすぐ座っている、90度 = 胸が脚についている
  const foldOf = (b, ankle) => 90 - angle(sub(b.shoulder, b.hip), sub(ankle, b.hip));
  // 開脚（正面から）: 左右への傾き。本人の右に倒れると正（映像では左に動く）
  const leanOf = b => Math.atan2(b.hip.x - b.shoulder.x, b.hip.y - b.shoulder.y) * DEG;

  // 開脚で前に倒れた角度。奥行きの推定なので「約」
  function pitchOf(b) {
    const mean = (k, i, j) => (b.world[i][k] + b.world[j][k]) / 2;
    const d = k => mean(k, LEFT.shoulder, RIGHT.shoulder) - mean(k, LEFT.hip, RIGHT.hip);
    return Math.atan2(-d('z'), -d('y')) * DEG;
  }

  // 脚を開いた角度。正面からの絵では奥行きがわからないので、推定した立体の位置から出す。
  // 写真で試すと20度ほどずれることがあったので、「約」の目安として見せるだけにして、記録には使わない
  function spreadOf(b) {
    const leg = n => ['x', 'y', 'z'].map(k => b.world[n.ankle][k] - b.world[n.hip][k]);
    const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
    const u = leg(LEFT), v = leg(RIGHT);
    return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / Math.sqrt(dot(u, u) * dot(v, v))))) * DEG;
  }

  // 種目に合った向きで座っているか。よければ null、だめなら言うこと
  function setupProblem(b, move) {
    if (!b || !b.whole) return 'FAR';
    const dl = b.l.ankle.x - b.hip.x, dr = b.r.ankle.x - b.hip.x;
    const upright = b.hip.y - b.shoulder.y > b.torso * 0.6;
    const seated = Math.max(b.l.ankle.y, b.r.ankle.y) - b.hip.y < b.torso * 1.1;
    if (move === 'zenkutsu') {
      if (b.wide > 0.55 || dl * dr < 0 || Math.min(Math.abs(dl), Math.abs(dr)) < b.torso * 0.7) return seated ? 'TURN' : 'SIT';
    } else if (b.wide < 0.4 || dl * dr > 0 || Math.min(Math.abs(dl), Math.abs(dr)) < b.torso * 0.45) return seated ? 'TURN' : 'SIT';
    return !seated ? 'SIT' : upright ? null : 'UP';
  }

  // 1回ぶん（PLAN の最初から最後まで）の見張り番。best: 方向ごとのこれまでの最高 { front, right, left }（度。まだなければ undefined）
  // feed が返すもの: { second: 1秒たった, newRecord: その方向でこのセット一番の深さ, say: 言うこと（taunts.js の STRETCH の名前）, urgent: 途中でも切って言う }
  function makeCoach(move, best, startedAt) {
    const side = move === 'kaikyaku';
    let last = startedAt, spokeAt = startedAt, seenAt = startedAt, ready = null, readySince = 0, problem = null, problemAt = startedAt;
    let body = null, spread = 0, spreads = [], pitch = 0;
    const plan = PLAN[move], sets = { front: [], right: [], left: [] }; // sets: 1セットごとの一番深い角度
    let step = 0, stepSec = 0, restEnd = 0, setTop = null, finished = false;
    const record = { front: null, right: null, left: null }, beaten = {}, near = {};
    let bentMs = 0, bounces = 0, run = 0, longest = 0; // 振り返り用
    let recent = [], deg = null, holding = false, held = 0, secLow = Infinity, seenThisSec = false;
    let trusted = null, base = side ? 0 : Infinity, stepAt = startedAt, hinted = 0, legsAt = null, torso = 0;
    let idleAt = startedAt, idleTop = -Infinity, ref = 0, anchor = 0, anchorAt = 0, stuck = 0, restUntil = 0;
    let bentSince = 0, straightAt = 0, bent = false, bentSaid = 0;
    let pivot = 0, dir = 1, turns = [];

    const way = () => plan[step] || plan[step + 1]; // 休みの間は、次の方向
    const kind = () => !side ? 'front' : way() === 'front' ? 'guess' : 'side';
    // 見せる・記録する角度。前屈は、まっすぐ座って0度。後ろに傾いているとマイナスになる
    const real = d => kind() === 'guess' ? Math.max(0, d - base) : kind() === 'side' ? Math.max(0, d) : d;
    // 起きた姿勢（base）からの角度で決める。左右は、まっすぐから。前屈で30度倒れていれば、起きたところを見ていなくても数える
    const start = () => kind() === 'side' ? 0 : base;
    const target = () => kind() === 'front' ? Math.min(start() + ENTER_DEG.front, 30) : start() + ENTER_DEG[kind()];

    // 次へ進み、言うことを返す
    function nextStep(now) {
      if (setTop !== null) sets[way()].push(Math.round(setTop));
      setTop = null;
      longest = Math.max(longest, run);
      run = 0;
      const rested = !plan[step];
      finished = step === plan.length - 1;
      if (finished) return null;
      step++;
      stepSec = held = hinted = 0;
      trusted = null;
      base = side ? 0 : Infinity;
      stepAt = now;
      holding = false;
      recent = [];
      deg = null;
      turns = [];
      idleAt = now;
      idleTop = -Infinity;
      restUntil = now + 6000;
      if (!plan[step]) { restEnd = now + REST_SEC * 1000; return 'PAUSE'; }
      if (rested) return plan.indexOf(null, step) < 0 ? 'FINAL' : 'AGAIN';
      return 'NEXT_' + way().toUpperCase();
    }

    // 座って構えたところを覚える。上半身の長さは、そのあとの脚の見間違いを捨てるのに使う
    function prepare(b, now, say) {
      const p = setupProblem(b, move);
      if (p) {
        readySince = 0;
        spreads = [];
        if (p !== problem) { problem = p; problemAt = now; }
        // スマホを置いて座るまでは待つ。同じことは6秒おきに言う
        if (now - startedAt > 9000 && now - problemAt > 1500 && now - spokeAt > 6000) say(p, true);
        return;
      }
      problem = null;
      if (!readySince) readySince = now;
      if (side) spreads.push(spreadOf(b));
      if (now - readySince < 1500) return;
      ready = b;
      if (side) { spread = median(spreads); pitch = pitchOf(b); }
      torso = b.torso;
      seenAt = idleAt = stepAt = now;
      say('SEEN', true);
    }

    // 脚が見間違いでなければその形を、怪しければ null を返す。座る場所や脚の開きを途中で変えても使えるように、長さだけで見る
    function legOf(b, name) {
      const g = b[name], size = (g.thigh + g.shin) / torso;
      return g.seen > 0.4 && size > (side ? 0.8 : 1.3) && size < 3 && g.thigh < g.shin * 2 && g.shin < g.thigh * 2 ? g : null;
    }

    function degreeOf(b) {
      if (!side) {
        const leg = legOf(b, b.l.seen > b.r.seen ? 'l' : 'r');
        if (leg) legsAt = sub(leg.ankle, leg.hip);
        else if (!legsAt) legsAt = sub(ready.l.seen > ready.r.seen ? ready.l.ankle : ready.r.ankle, ready.hip);
        return 90 - angle(sub(b.shoulder, b.hip), legsAt);
      }
      const lean = leanOf(b) - leanOf(ready);
      if (way() !== 'front') {
        if (Math.abs(lean) > 95 || b.torso < torso * 0.55) return 0; // 前に深く倒れて、肩と腰が重なって見えている。横の角度は出せない
        return way() === 'right' ? lean : -lean;
      }
      const p = pitchOf(b) - pitch;
      return Math.abs(lean) > 35 && Math.abs(lean) < 100 ? 0 : Math.min(90, p < -90 ? 90 : p); // 横に倒れているのは数えない
    }

    function watchKnees(b, now) {
      // 前屈は手前の脚を見る。開脚は両方見るが、倒れた側の脚と、前に深く倒れたときの脚は、体で隠れるので見ない
      const names = !side ? [b.l.seen > b.r.seen ? 'l' : 'r'] : way() === 'right' && deg > 15 ? ['l'] : way() === 'left' && deg > 15 ? ['r']
        : way() === 'front' && deg - base > 40 ? [] : ['l', 'r'];
      const bends = names.map(n => legOf(b, n)).filter(Boolean).map(g => g.bend);
      if (!bends.length) { bentSince = straightAt = 0; if (!names.length) bent = false; return; }
      const worst = Math.min(...bends);
      if (worst < KNEE_DEG) {
        if (!bentSince) bentSince = now;
        straightAt = 0;
        if (now - bentSince > 1000) bent = true;
      } else {
        bentSince = 0;
        if (worst < STRAIGHT_DEG) return;
        if (!straightAt) straightAt = now;
        if (now - straightAt > 500) bent = false;
      }
    }

    // 短い間に行ったり来たりしていたら反動とみなす
    function bouncing(now) {
      if (dir > 0 ? deg > pivot : deg < pivot) pivot = deg;
      if (Math.abs(deg - pivot) >= (kind() === 'guess' ? 12 : 7)) { dir = deg > pivot ? 1 : -1; pivot = deg; turns.push(now); }
      turns = turns.filter(t => now - t < 4000);
      if (turns.length < 4) return false;
      turns = [];
      return true;
    }

    return {
      get ready() { return !!ready; },
      get degree() { return deg === null ? null : real(deg); },
      get spread() { return spread; },
      get target() { return target(); },
      get step() { return way(); },
      get left() { return plan[step] ? Math.max(0, HOLD_SEC - stepSec) : Math.max(0, Math.ceil((restEnd - last) / 1000)); },
      get resting() { return !plan[step]; },
      get finished() { return finished; },
      get round() { const all = plan.filter(w => w === way()).length; return [plan.slice(0, step + 1).filter(w => w === way()).length + (plan[step] ? 0 : 1), all]; },
      get holding() { return holding; },
      get bent() { return bent; },
      get record() { return record[way()]; },
      get body() { return body; },
      // 終わったあとの振り返り。sit: 座って構えたときの体の起き具合（前屈だけ。マイナスは後ろに傾いている）
      get summary() {
        const sit = ready && !side ? Math.round(foldOf(ready, (ready.l.seen > ready.r.seen ? ready.l : ready.r).ankle)) : null;
        const deg = way => record[way] === null ? null : Math.round(record[way]); // null = その方向は数えていない
        return { front: deg('front'), right: deg('right'), left: deg('left'), spread: Math.round(spread / 5) * 5, sit, bent: Math.round(bentMs / 1000), bounces, hold: Math.max(longest, run), sets: Object.fromEntries(Object.entries(sets).map(([w, list]) => [w, w === way() && setTop !== null ? [...list, Math.round(setTop)] : list])), done: finished };
      },
      feed(b, now) {
        const dt = Math.min(now - last, 500), out = {};
        last = now;
        const say = (kind, urgent) => { out.say = kind; out.urgent = !!urgent; spokeAt = now; };
        body = b;
        if (!ready) {
          prepare(b, now, say);
          return out;
        }
        if (finished) return out;
        const quiet = now - spokeAt;
        if (!plan[step]) { // 休み
          if (b) seenAt = now;
          if (now >= restEnd) say(nextStep(now), true);
          else if (restEnd - now < 9000 && restEnd - now > 6000 && quiet > 5000) say('CALM');
          return out;
        }

        if (!b) {
          if (now - seenAt > LOST_MS) {
            if (holding) { holding = false; held = 0; longest = Math.max(longest, run); run = 0; }
            idleAt = now;
            idleTop = -Infinity;
            if (now - seenAt > 5000 && quiet > 6000) say('LOST', true);
            return out;
          }
        } else {
          seenAt = now;
          // 1コマだけの見間違いに引っぱられないように、直前0.4秒（揺れやすい奥行きの推定は1.2秒）の真ん中の値を使う
          recent.push({ now, deg: degreeOf(b) });
          recent = recent.filter(r => now - r.now < (kind() === 'guess' ? 1200 : 400));
          deg = median(recent.map(r => r.deg));
          if (recent.length > 2 || now - recent[0].now > 200) base = Math.min(base, deg);
          const wasBent = bent;
          watchKnees(b, now);
          if (bent) bentMs += dt;
          if (wasBent && !bent && bentSaid) say('KNEE_OK', true);
          if (bouncing(now)) { bounces++; say('BOUNCE', true); }
          if (trusted === 'lean' && deg - start() < 1) trusted = null; // 起き上がった
          if (!holding && (trusted || deg >= target())) {
            holding = true;
            held = stuck = 0;
            secLow = Infinity;
            ref = anchor = deg;
            anchorAt = now;
            restUntil = 0;
            if (!out.say && quiet > 1500) say('ENTER', true);
          } else if (holding && !trusted && deg < target() - (kind() === 'front' ? 5 : 3)) {
            holding = false;
            longest = Math.max(longest, run);
            run = 0;
            idleAt = stepAt = now;
            idleTop = -Infinity;
            if (!out.say && quiet > 1500 && now > restUntil) say('RELEASE', true);
          }
          if (holding) { secLow = Math.min(secLow, deg); seenThisSec = true; }
        }

        // 膝が曲がっていたら言う。体が硬くて伸ばせない人もいるので、秒数は止めず、角度の記録にだけ入れない
        if (bent && b && !out.say && quiet > (bentSaid ? 6000 : 2500)) say(++bentSaid % 3 === 0 ? 'KNEE_EASY' : 'KNEE', true);

        if (holding) {
          if (bent) { secLow = Infinity; seenThisSec = false; }
          held += dt;
          if (held >= 1000) {
            held -= 1000;
            run++;
            stepSec++;
            out.second = true;
            // 一瞬だけ深く曲げたものは記録にしない（1秒の中で一番浅かったところを使う）
            const w = way(), low = real(secLow);
            if (seenThisSec && b) {
              if (setTop === null || low > setTop) setTop = low;
              if (record[w] === null || low > record[w] + 0.5) {
                record[w] = low;
                out.newRecord = true;
                if (best[w] !== undefined && !beaten[w] && low >= best[w] + 2 && !out.say) { beaten[w] = true; say('RECORD', true); }
              }
            }
            secLow = Infinity;
            seenThisSec = false;
            if (stepSec >= HOLD_SEC) {
              out.done = w; // 終わった方向。nextStep のあとは record などが次の方向のものになる
              const next = nextStep(now);
              if (next) say(next, true);
              out.finished = finished;
              return out;
            }
            if (stepSec === HOLD_SEC - LAST_SEC && !out.say) say('LAST', true);
            else if (BREATH_AT.includes(stepSec) && !out.say && !bent) say('BREATH');
          }
          if (out.say || !b) return out;
          const shown = real(deg), top = best[way()];
          if (Math.abs(deg - anchor) > 3) { anchor = deg; anchorAt = now; stuck = 0; }
          const soon = [...BREATH_AT, HOLD_SEC - LAST_SEC].some(s => s > stepSec && s - stepSec <= 3); // 息の案内や「あと5秒」に、かぶせない
          if (quiet < 4000 || now < restUntil || soon) return out;
          if (top !== undefined && !near[way()] && shown < top && top - shown < 4) { near[way()] = true; say('NEAR'); }
          else if (deg >= ref + 3) say('DEEPER');
          else if (deg <= ref - 4) say('BACK');
          else if (now - anchorAt > 6000 && quiet > 5500) { say(++stuck % 2 === 0 ? 'LIMIT' : 'STUCK'); anchorAt = now; }
          else if (quiet > 6500) say('ANY');
          if (out.say) ref = deg;
          return out;
        }

        // なかなか数え始められない人を置いていかない。少しでも倒れて粘っていれば数え、読み取れなければ本人を信じ、それでもだめなら次へ進む
        if (b && !out.say) {
          if (Math.abs(deg - idleTop) > 5) { idleTop = deg; idleAt = now; }
          const waited = now - stepAt, front = kind() !== 'side';
          const leaning = now - idleAt > 4000 && waited > 4000 && deg - start() >= LEAST_DEG;
          if (leaning || (front && waited > TRUST_MS[move] && now > restUntil)) {
            trusted = leaning && kind() !== 'guess' ? 'lean' : 'blind';
            say('EASED', true);
          } else if (side && waited > STEP_MS) {
            const next = nextStep(now);
            if (next) say(next, true);
            out.finished = finished;
          } else if (quiet > 5000 && now > restUntil) say(hinted++ % 2 ? 'REST' : 'HINT_' + way().toUpperCase());
        }
        return out;
      }
    };
  }

  return { read, foldOf, leanOf, pitchOf, spreadOf, setupProblem, makeCoach, MARGIN };
})();
