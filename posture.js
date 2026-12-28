// 映った体の関節から、曲げた角度・脚を開いた角度・膝の曲がりを出し、数える秒と言うべきことを決める。ストレッチアプリ用。
// 画面にもカメラにも触らないので、これだけで試せる。
const Posture = (() => {
  // MediaPipe の関節の番号。左右は本人から見た向き
  const LEFT = { shoulder: 11, hip: 23, knee: 25, ankle: 27 };
  const RIGHT = { shoulder: 12, hip: 24, knee: 26, ankle: 28 };

  const KNEE_DEG = { zenkutsu: 148, kaikyaku: 142 }; // これより曲がっていたら注意する。少しの曲がりは体のためにもよいので見逃す
  const ENTER_DEG = { front: 30, side: 22 };         // ここまで倒れたら数え始める
  const MIN_DEG = { front: 8, side: 8 };             // 体が硬い人でも、ここまでは倒れてもらう
  const BREAK_SEC = 30;    // 続けて曲げるのはここまで。超えたら休ませる
  const SIDE_SEC = 20;     // 開脚で、右・左・前それぞれを伸ばす秒数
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

  // 1セットぶんの見張り番。best: 方向ごとのこれまでの最高 { front, right, left }（度。なければ 0）
  // feed が返すもの: { second: 1秒たった, newRecord: その方向でこのセット一番の深さ, say: 言うこと（taunts.js の STRETCH の名前）, urgent: 途中でも切って言う }
  function makeCoach(move, best, startedAt) {
    const side = move === 'kaikyaku';
    let last = startedAt, spokeAt = startedAt, seenAt = startedAt, ready = null, readySince = 0, problem = null, problemAt = startedAt;
    let body = null, spread = 0, spreads = [], pitch = 0;
    // 開脚は 前 → 右 → 左 の順に回す。前屈はずっと前
    const STEPS = side ? ['front', 'right', 'left'] : ['front'];
    let step = 0, stepSec = 0;
    const record = { front: 0, right: 0, left: 0 }, beaten = {}, near = {};
    let bentMs = 0, bounces = 0, run = 0, longest = 0; // 振り返り用
    let recent = [], deg = null, holding = false, held = 0, streak = 0, secLow = Infinity, seenThisSec = false;
    let eased = 0, idleAt = startedAt, idleTop = -Infinity, ref = 0, anchor = 0, anchorAt = 0, stuck = 0, restUntil = 0;
    let bentSince = 0, straightAt = 0, bent = false, bentSaid = 0;
    let pivot = 0, dir = 1, turns = [];

    const kind = () => side && STEPS[step] !== 'front' ? 'side' : 'front';
    const target = () => eased || ENTER_DEG[kind()];

    function nextStep(now) {
      step = (step + 1) % STEPS.length;
      stepSec = streak = held = eased = 0;
      holding = false;
      recent = [];
      deg = null;
      turns = [];
      idleAt = now;
      idleTop = -Infinity;
      bent = false;
      bentSince = 0;
    }

    // 座って構えたところを覚える。脚の長さと足の位置は、そのあとの見間違いを捨てるのに使う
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
      seenAt = idleAt = now;
      say('SEEN', true);
    }

    // 脚が見間違いでなければその形を、怪しければ null を返す
    function legOf(b, name) {
      const now = b[name], was = ready[name], size = was.thigh + was.shin;
      const same = now.seen > 0.4 && now.thigh > was.thigh * 0.6 && now.shin > was.shin * 0.6 && now.thigh + now.shin < size * 1.35
        && len(sub(now.ankle, was.ankle)) < size * 0.45;
      return same ? now : null;
    }

    function degreeOf(b) {
      if (!side) {
        const better = b.l.seen > b.r.seen ? 'l' : 'r', leg = legOf(b, better);
        return foldOf(b, leg ? leg.ankle : ready[better].ankle);
      }
      const lean = leanOf(b) - leanOf(ready);
      if (STEPS[step] === 'right') return lean;
      if (STEPS[step] === 'left') return -lean;
      const p = pitchOf(b) - pitch;
      return Math.abs(lean) > 35 && Math.abs(lean) < 100 ? 0 : Math.max(0, Math.min(90, p < -90 ? 90 : p)); // 横に倒れているのは数えない
    }

    function watchKnees(b, now) {
      // 右に倒れているときは右の脚が隠れるので、反対の脚だけを見る。前に倒れているときは頭で隠れるので見ない
      const names = !side ? ['l', 'r'] : STEPS[step] === 'right' ? ['l'] : STEPS[step] === 'left' ? ['r'] : [];
      const bends = names.map(n => legOf(b, n)).filter(Boolean).map(g => g.bend);
      if (!bends.length) { if (!names.length) bent = false; bentSince = 0; return; }
      if (Math.max(...bends) < KNEE_DEG[move]) { // 前屈は両方曲がっているときだけ。片方だけなら、重なった脚の見間違いのことがある
        if (!bentSince) bentSince = now;
        straightAt = 0;
        if (now - bentSince > 1200) bent = true;
      } else {
        bentSince = 0;
        if (!straightAt) straightAt = now;
        if (now - straightAt > 500) bent = false;
      }
    }

    // 短い間に行ったり来たりしていたら反動とみなす
    function bouncing(now) {
      if (dir > 0 ? deg > pivot : deg < pivot) pivot = deg;
      if (Math.abs(deg - pivot) >= 7) { dir = deg > pivot ? 1 : -1; pivot = deg; turns.push(now); }
      turns = turns.filter(t => now - t < 4000);
      if (turns.length < 4) return false;
      turns = [];
      return true;
    }

    return {
      get ready() { return !!ready; },
      get degree() { return deg === null ? null : Math.max(0, deg); },
      get spread() { return spread; },
      get target() { return target(); },
      get step() { return STEPS[step]; },
      get left() { return Math.max(0, SIDE_SEC - stepSec); },
      get holding() { return holding; },
      get bent() { return bent; },
      get record() { return record[STEPS[step]]; },
      get body() { return body; },
      // 終わったあとの振り返り。sit: 座って構えたときの体の起き具合（前屈だけ。マイナスは後ろに傾いている）
      get summary() {
        const sit = ready && !side ? Math.round(foldOf(ready, (ready.l.seen > ready.r.seen ? ready.l : ready.r).ankle)) : null;
        return { front: Math.round(record.front), right: Math.round(record.right), left: Math.round(record.left), spread: Math.round(spread / 5) * 5, sit, bent: Math.round(bentMs / 1000), bounces, hold: Math.max(longest, run) };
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
        const quiet = now - spokeAt;

        if (!b) {
          if (now - seenAt > LOST_MS) {
            if (holding) { holding = false; streak = held = 0; longest = Math.max(longest, run); run = 0; }
            idleAt = now;
            idleTop = -Infinity;
            if (now - seenAt > 5000 && quiet > 6000) say('LOST', true);
            return out;
          }
        } else {
          seenAt = now;
          // 1コマだけの見間違いに引っぱられないように、直前0.4秒の真ん中の値を使う
          recent.push({ now, deg: degreeOf(b) });
          recent = recent.filter(r => now - r.now < 400);
          deg = median(recent.map(r => r.deg));
          watchKnees(b, now);
          if (bent && (holding || deg > 12)) bentMs += dt;
          if (bouncing(now)) { bounces++; say('BOUNCE', true); }
          if (!holding && deg >= target()) {
            holding = true;
            held = streak = stuck = 0;
            secLow = Infinity;
            ref = anchor = deg;
            anchorAt = now;
            restUntil = 0;
            if (!out.say && quiet > 1500) say('ENTER', true);
          } else if (holding && deg < target() - 5) {
            holding = false;
            longest = Math.max(longest, run);
            run = 0;
            idleAt = now;
            idleTop = -Infinity;
            if (!out.say && quiet > 1500 && now > restUntil) say('RELEASE', true);
          }
          if (holding) { secLow = Math.min(secLow, deg); seenThisSec = true; }
        }

        // 膝が曲がっている間は数えない。直らなければ、浅くていいと伝える
        if (bent && b && !out.say && (holding || deg > 12) && quiet > (bentSaid ? 5000 : 1200)) say(++bentSaid % 3 === 0 ? 'KNEE_EASY' : 'KNEE', true);

        if (holding) {
          if (bent) { secLow = Infinity; seenThisSec = false; return out; }
          held += dt;
          if (held >= 1000) {
            held -= 1000;
            streak++;
            run++;
            stepSec++;
            out.second = true;
            // 一瞬だけ深く曲げたものは記録にしない（1秒の中で一番浅かったところを使う）
            const way = STEPS[step];
            if (seenThisSec && b && secLow > record[way] + 0.5) {
              record[way] = secLow;
              out.newRecord = true;
              if (best[way] && !beaten[way] && secLow >= best[way] + 1 && !out.say) { beaten[way] = true; say('RECORD', true); }
            }
            secLow = Infinity;
            seenThisSec = false;
            if (side && stepSec >= SIDE_SEC) {
              out.done = way; // 終わった方向。nextStep のあとは record などが次の方向のものになる
              longest = Math.max(longest, run);
              run = 0;
              nextStep(now);
              restUntil = now + 6000;
              say('NEXT_' + STEPS[step].toUpperCase(), true);
              return out;
            }
            if (side && stepSec === SIDE_SEC - LAST_SEC && !out.say) say('LAST', true);
            if (!side && streak === BREAK_SEC) { streak = 0; restUntil = now + 15000; say('BREAK', true); }
          }
          if (out.say || !b) return out;
          if (Math.abs(deg - anchor) > 3) { anchor = deg; anchorAt = now; stuck = 0; }
          if (quiet < 4000 || now < restUntil) return out;
          if (best[STEPS[step]] && !near[STEPS[step]] && deg < best[STEPS[step]] && best[STEPS[step]] - deg < 4) { near[STEPS[step]] = true; say('NEAR'); }
          else if (deg >= ref + 4) say('DEEPER');
          else if (deg <= ref - 4) say('BACK');
          else if (now - anchorAt > 6000 && quiet > 5500) { say(++stuck % 3 === 0 ? 'LIMIT' : 'STUCK'); anchorAt = now; }
          else if (quiet > 6500) say('ANY');
          if (out.say) ref = deg;
          return out;
        }

        // 線まで届かないところで粘っている人には、そこを線にして数える。無理に曲げさせない
        if (b && !out.say) {
          if (Math.abs(deg - idleTop) > 5) { idleTop = deg; idleAt = now; }
          if (!eased && !bent && now - idleAt > 6000 && deg > MIN_DEG[kind()]) { eased = Math.max(deg - 2, MIN_DEG[kind()]); say('EASED', true); }
          else if (quiet > 6000 && now > restUntil) say(side && Math.random() < 0.6 ? STEPS[step].toUpperCase() : 'REST');
        }
        return out;
      }
    };
  }

  return { read, foldOf, leanOf, pitchOf, spreadOf, setupProblem, makeCoach, SIDE_SEC };
})();
