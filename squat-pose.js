// 横から映った体の関節から、スクワットの深さと姿勢を見て、数えるか・何を言うかを決める。スクワットアプリ用。
// 画面にもカメラにも触らないので、これだけで試せる。
const SquatPose = (() => {
  // MediaPipe の関節の番号。左右は本人から見た向き
  const LEFT = { ear: 7, shoulder: 11, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 };
  const RIGHT = { ear: 8, shoulder: 12, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 };

  // 深さは「太ももの角度」で見る。90 = まっすぐ立っている、0 = 太ももが床と水平、マイナス = 腰が膝より下。
  // 本物のスクワットの動画と写真で試すと、見た目で太ももが床と平行なとき 11〜17度に出た。だから 20度までを合格にする。
  // 38度までゆるめたこともあるが、数えにくかったのは腕が太ももを隠していたせいで、深さの基準は元のままがいいと言われた
  const LINE = { strict: 20, gentle: 38 }; // 優しいコーチは、浅めでも数える
  const UP = 64, UP_KNEE = 135;    // 太ももと膝がここまで伸びたら、立ち上がったとみなす
  const SURE = 72;                 // ここまで伸びたら1コマで決める。それより手前は、2コマ続いたら立ち上がったとみなす
  const WIDE = 0.7;                // 肩の幅がこれより広く見えたら、正面を向きすぎ
  const DIP = 58;                  // これより曲げたら、1回やろうとしたとみなす
  const TIERS = [50, 36];          // 浅かったとき: 50度より上は「会釈」、36度より上は「中腰」、それより下は「惜しい」
  const DROP = 0.18;               // 腰が脚の長さのこれだけ下がっていなければ、足を上げただけなどとみなす
  const REACH = 0.35;              // 手が肩より、脚の長さのこれだけ前にあれば、腕を前に伸ばしているとみなす。実写では、伸ばした人は0.67以上、ほかは0.26くらいまで
  const ARMS_MS = 250;             // しゃがむ途中で、腕がこれだけ前に出ていなければ、その場で言う
  const START_MS = 500;            // 横を向いて立ってからこれだけ待って始める
  const FAST_MS = 7;               // 立ってから合格の深さまで、1度あたりこれより短ければ、落ちるように下りている
  const STUCK_MS = 4500, REST_MS = 7000;
  const LOST_MS = 2000, GONE_MS = 20000; // 見えなくなってから、声をかけるまで / 終わりにするまで
  // 深く曲げたときの姿勢の崩れ。良い見本の動画8本では、体の倒れは45度以下、かかとの浮きは0.09以下、顔の向きは-58度以上だった
  // lean: 体の倒れ / over: すねより何度多く倒れているか / heel: 立っているときよりかかとが上がった割合 / face: 顔の向き（0 = 前、-90 = 真下）
  const FAULTS = [
    { name: 'lean', bad: m => m.lean > 50 && m.over > 18 },
    { name: 'heel', bad: m => m.heel > 0.13 },
    { name: 'head', bad: m => m.face < -65 && m.face > -130 },
    { name: 'fast', bad: m => m.fast }
  ];
  const RANKS = [[-Infinity, 'フルしゃがみ'], [5, '平行'], [20.01, '空気イス'], [36, '中腰'], [50, '会釈']];
  const rankOf = deg => RANKS.filter(([min]) => deg >= min).pop()[1];

  const DEG = 180 / Math.PI;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angle = (a, b, c) => {
    const u = { x: a.x - b.x, y: a.y - b.y }, v = { x: c.x - b.x, y: c.y - b.y };
    return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1)))) * DEG;
  };
  const median = list => { const l = list.filter(v => v !== null).sort((a, b) => a - b); return l.length ? l[l.length >> 1] : NaN; };

  // 1コマぶんの体の形。lm: 0〜1 の位置と visibility / vw, vh: 映像の大きさ
  function read(lm, world, vw, vh) {
    const at = i => ({ x: lm[i].x * vw, y: lm[i].y * vh, v: lm[i].visibility });
    const limb = n => {
      const s = {};
      for (const k in n) s[k] = at(n[k]);
      s.seen = Math.min(s.shoulder.v, s.hip.v, s.knee.v, s.ankle.v);
      return s;
    };
    const l = limb(LEFT), r = limb(RIGHT), near = l.seen >= r.seen ? l : r; // カメラに近い側
    const { shoulder: S, hip: H, knee: K, ankle: A, heel: E, toe: T, ear } = near, nose = at(0);
    const facing = l.toe.x + r.toe.x >= l.heel.x + r.heel.x ? 1 : -1; // 映像の中で、つま先が右を向いていれば 1
    const leg = dist(H, K) + dist(K, A) || 1;
    const inside = p => p.x > vw * 0.005 && p.x < vw * 0.995 && p.y > vh * 0.005 && p.y < vh * 0.995;
    return {
      l, r, near, leg, facing,
      thigh: Math.atan2(K.y - H.y, Math.abs(K.x - H.x)) * DEG,
      knee: angle(H, K, A),
      lean: Math.atan2((S.x - H.x) * facing, H.y - S.y) * DEG,
      shin: Math.atan2((K.x - A.x) * facing, A.y - K.y) * DEG,
      heel: Math.min(E.v, T.v) > 0.4 ? (T.y - E.y) / leg : null,
      face: Math.min(nose.v, ear.v) > 0.5 ? Math.atan2(ear.y - nose.y, (nose.x - ear.x) * facing) * DEG : null,
      front: near.wrist.v > 0.4 ? (near.wrist.x - S.x) * facing > leg * REACH : null, // 腕を前に伸ばしているか。手が見えなければ null
      wide: dist(l.shoulder, r.shoulder) / (dist(S, H) || 1), // 正面を向いているほど大きい
      whole: near.seen > 0.4 && [S, H, K, A].every(inside)
    };
  }

  // 1セットぶんの見張り番。best: これまでの最高の回数（なければ0） / line: 数える深さ（太ももの角度）
  // feed が返すもの: { deep: 今、合格の深さに届いた, rep: 1回と数える, shallow: 浅くて数えない, say: 言うこと（taunts.js の SQUAT の名前）, urgent: 途中でも切って言う, finished }
  function makeCoach(best, startedAt, line = LINE.strict) {
    let last = startedAt, spokeAt = startedAt, seenAt = startedAt, readySince = 0, started = false, finished = false, asked = 0;
    let phase = 'up', samples = [], upAt = 0, downAt = 0, deepAt = 0, turnedUp = -Infinity, stuck = false, restAt = startedAt;
    let stand = null, standing = [];           // 立っているときの腰と足首の高さ、かかとの傾き
    let reps = 0, shallow = 0, inRow = 0, thigh = null, prev = null, lastDepth = null, form = 'ok', saidUp = false, wasUp = false;
    let armsOff = 0, armsAt = -Infinity, armsRow = 0, armsNext = 0, armsReps = 0, tried = 0; // 腕を下ろし始めたとき / 最後に言ったとき / 続けて言った回数 / 次に言うのは何回目からか / 腕を下ろしたまま数えた回数 / しゃがんだ回数
    const depths = [], faults = FAULTS.map(f => ({ ...f, row: 0, clean: 0, nags: 0, at: -Infinity, said: false, count: 0 }));

    const lows = () => { const l = samples.map(s => s.thigh).sort((a, b) => a - b); return l[Math.min(1, l.length - 1)]; }; // 見間違いの1コマに引っぱられないように、2番目に深いコマを使う
    const percent = deg => Math.max(0, Math.min(100, Math.round((88 - deg) / (88 - line) * 100)));

    // 1回の一番深いあたりの姿勢を見る
    function judge() {
      const low = lows(), bottom = samples.filter(s => s.thigh <= low + 12), m = {
        lean: median(bottom.map(s => s.lean)), over: median(bottom.map(s => s.lean - s.shin)), face: median(bottom.map(s => s.face)),
        heel: stand && stand.heel !== null ? median(bottom.map(s => s.heel === null ? null : s.heel - stand.heel)) : NaN,
        fast: deepAt - downAt < FAST_MS * (UP - line) && samples.length > 2
      };
      let fixed = false;
      for (const f of faults) {
        if (f.bad(m)) { f.row++; f.count++; f.clean = 0; } else { f.row = 0; if (++f.clean === 1 && f.said) { fixed = true; f.said = false; f.nags = 0; } }
      }
      const bad = faults.filter(f => f.row);
      form = bad.length ? bad[0].name : 'ok';
      // 2回続いたら言う。3回言っても直らなければ、体のつくりや見間違いかもしれないので、間をあける
      const now_ = bad.filter(f => f.row >= 2 && reps - f.at >= (f.nags >= 3 ? 8 : 2)).sort((a, b) => a.nags - b.nags)[0];
      if (!now_) return fixed ? 'FIXED' : null;
      now_.at = reps;
      now_.said = true;
      return now_.name.toUpperCase() + (now_.nags++ % 2 ? '_FIX' : '');
    }

    // 立ち上がったとき。数えるか、浅いと言うか
    function finish(now, out, say) {
      // 「ピッ」と鳴らした回は、必ず数える
      const low = deepAt ? Math.min(lows(), line) : lows(), hips = samples.map(s => s.hipY).sort((a, b) => b - a)[Math.min(1, samples.length - 1)];
      const dropped = stand ? (hips - stand.hipY) / stand.leg : 1;
      phase = 'up';
      restAt = now;
      if (dropped < DROP * (low <= line ? 1 : 0.4)) return; // 腰が下がっていない
      if (low > DIP) return;
      const armsDown = samples.filter(s => s.front === false).length > samples.length / 2;
      if (!armsDown) armsRow = armsNext = 0;
      lastDepth = low;
      if (low > line) {
        shallow++;
        inRow++;
        out.shallow = true;
        const tier = low > TIERS[0] ? 'BOW' : low > TIERS[1] ? 'HALF' : 'CLOSE';
        // 腕が太ももを隠していると浅く見えることがあるので、先に腕を前に出させる。途中で言ったばかりなら、それを最後まで聞かせる
        if (now - armsAt < 1500) return;
        say(armsDown && inRow % 3 === 1 ? 'ARMS' : inRow % 6 === 5 ? 'EASY' : inRow % 3 === 0 ? 'SHALLOW_FIX' : tier, true);
        return;
      }
      reps++;
      inRow = 0;
      depths.push(low);
      out.rep = true;
      if (armsDown) armsReps++;
      const word = judge();
      if (now - armsAt < 1500) return;
      if (word) say(word, true);
      else if (reps % 10 === 8 && form === 'ok') say('CHECK', true);
      else if (low < -5 && reps % 7 === 3) say('DEEP', true);
    }

    return {
      get started() { return started; },
      get phase() { return phase; },
      get deep() { return phase === 'down' && !!deepAt; },
      get percent() { return thigh === null ? 0 : percent(thigh); },
      get lastPercent() { return lastDepth === null ? null : percent(lastDepth); },
      get form() { return form; },
      get line() { return line; },
      get finished() { return finished; },
      get summary() {
        const bad = {};
        for (const f of faults) if (f.count) bad[f.name] = f.count;
        if (armsReps) bad.arms = armsReps;
        const mean = depths.length ? depths.reduce((a, b) => a + b) / depths.length : null;
        return { reps, shallow, mean: mean === null ? null : Math.round(mean), deepest: depths.length ? Math.round(Math.min(...depths)) : null, bad };
      },
      feed(b, now) {
        const out = {};
        last = now;
        if (finished) return out;
        const say = (kind, urgent) => { out.say = kind; out.urgent = !!urgent; spokeAt = now; };
        const seen = b && b.whole;
        if (!seen) {
          readySince = 0;
          prev = null;
          const gone = now - seenAt;
          if (gone > LOST_MS) { phase = 'up'; thigh = null; standing = []; restAt = now; }
          if (!started) {
            if (now - startedAt > 8000 && now - spokeAt > 6000) say(asked++ % 2 ? 'FAR_TALL' : 'FAR', true);
          } else if (gone > GONE_MS) finished = out.finished = true;
          else if (gone > LOST_MS + 1000 && now - spokeAt > 6000) say('LOST', true);
          return out;
        }
        seenAt = now;
        const upright = b.thigh >= UP && b.knee >= UP_KNEE;
        thigh = b.thigh;

        // 横を向いて立つのを待つ
        if (!started) {
          if (upright && b.wide < WIDE && Math.abs(b.lean) < 35) {
            if (!readySince) readySince = now;
            if (now - readySince < START_MS) return out;
            started = true;
            restAt = now;
            say('GO', true);
          } else {
            readySince = 0;
            if (now - startedAt > 8000 && now - spokeAt > 6000) say(upright && b.wide >= WIDE ? 'TURN' : b.front === false && asked++ % 2 ? 'ARMS' : 'STAND', true);
            return out;
          }
        }

        if (upright) {
          standing.push({ hipY: b.near.hip.y, heel: b.heel, leg: b.leg });
          if (standing.length > 12) standing.shift();
          stand = { hipY: median(standing.map(s => s.hipY)), heel: standing.some(s => s.heel !== null) ? median(standing.map(s => s.heel)) : null, leg: median(standing.map(s => s.leg)) };
        }
        const sample = { now, thigh: b.thigh, lean: b.lean, shin: b.shin, heel: b.heel, face: b.face, front: b.front, hipY: b.near.hip.y };

        if (phase === 'up') {
          if (upright) upAt = now;
          if (b.thigh < DIP + 4) {
            phase = 'down';
            tried++;
            armsOff = 0;
            samples = [sample];
            downAt = upAt || now;
            deepAt = 0;
            turnedUp = -Infinity;
            stuck = saidUp = false;
          } else if (now - restAt > REST_MS && now - spokeAt > REST_MS) say('REST');
        } else {
          samples.push(sample);
          if (upright && (b.thigh >= SURE || wasUp)) finish(now, out, say);
          else {
            // しゃがむ途中で腕が前に出ていない。3回続けて言っても出さなければ、重りを持っているなどの訳があるかもしれないので、間をあける
            if (b.front !== false || b.thigh > DIP) armsOff = 0;
            else if (!armsOff) armsOff = now;
            else if (now - armsOff >= ARMS_MS && tried >= armsNext && now - armsAt > 2500) {
              armsAt = now;
              armsNext = tried + (++armsRow >= 3 ? 5 : 1);
              say('ARMS_NOW', true);
            }
            // 立ち上がりきらずに、また下りた
            if (deepAt) {
              turnedUp = Math.max(turnedUp, b.thigh);
              if (!saidUp && turnedUp > 42 && turnedUp - b.thigh > 14) { saidUp = true; say('HALF_UP', true); }
              if (b.thigh <= line) turnedUp = -Infinity;
            }
            if (!stuck && now - downAt > STUCK_MS && now - spokeAt > 2500) { stuck = true; say('STUCK', true); }
          }
        }
        // 合格の深さ。1コマだけの見間違いでは鳴らさない
        if (phase === 'down' && !deepAt && b.thigh <= line && prev !== null && prev <= line + 14 && stand && (b.near.hip.y - stand.hipY) / stand.leg > DROP) { deepAt = now; out.deep = true; }
        prev = b.thigh;
        wasUp = upright;
        return out;
      }
    };
  }

  return { read, makeCoach, rankOf, LINE };
})();
if (typeof module !== 'undefined') module.exports = SquatPose;
