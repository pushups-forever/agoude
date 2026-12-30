// 横から映った体の関節から、腹筋を数え、何を言うかを決める。腹筋アプリの「横に置く」用。
// 画面にもカメラにも触らないので、これだけで試せる。
// 上半身の角度で見る: 0 = 寝ている、90 = まっすぐ座っている、90より上 = 膝のほうへ倒れている。
// 正しい回数がわかっている実写の腹筋動画では、寝ているとき 0〜10度、起き上がると 50〜85度、肩だけ上げるクランチは 15〜20度だった
const SitupPose = (() => {
  // MediaPipe の関節の番号。左右は本人から見た向き
  const LEFT = { ear: 7, shoulder: 11, hip: 23, knee: 25, ankle: 27 };
  const RIGHT = { ear: 8, shoulder: 12, hip: 24, knee: 26, ankle: 28 };

  const LINE = { strict: 40, gentle: 25 }; // 寝た角度からここまで起きたら1回。優しいコーチは浅めでも数える
  const TRY = 13;                  // ここまで起きて戻ったら、起きようとしたとみなす
  const JUMP = 35;                 // 1コマでこれより大きく変わったら見間違いかもしれないので、次のコマも見て決める
  const SMOOTH_MS = 350;           // 揺れをならす長さ
  const REP_MS = 600;              // 人が起き上がれる速さより短い間隔では数えない
  const GAP_MS = 1000;             // これより長く見えなかった間に起き上がっていたら、数えない
  const LOST_MS = 2000, GONE_MS = 30000; // 見えなくなってから、声をかけるまで / 終わりにするまで
  const REST_MS = 7000, NAP_MS = 14000;  // 寝たままのとき、煽り始めるまで / 寝落ちを疑い始めるまで

  const DEG = 180 / Math.PI;
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const median = list => { const l = [...list].sort((a, b) => a - b); return l[l.length >> 1]; };

  // 1コマぶんの体の形。lm: 0〜1 の位置と visibility / vw, vh: 映像の大きさ
  function read(lm, world, vw, vh) {
    const at = i => ({ x: lm[i].x * vw, y: lm[i].y * vh, v: lm[i].visibility });
    const limb = n => {
      const s = {};
      for (const k in n) s[k] = at(n[k]);
      s.seen = Math.min(s.shoulder.v, s.hip.v, s.knee.v);
      return s;
    };
    const l = limb(LEFT), r = limb(RIGHT), near = l.seen >= r.seen ? l : r; // カメラに近い側
    const S = mid(l.shoulder, r.shoulder), H = mid(l.hip, r.hip), K = mid(l.knee, r.knee), A = mid(l.ankle, r.ankle);
    const torso = Math.hypot(S.x - H.x, S.y - H.y) || 1;
    const inside = p => p.x > vw * 0.005 && p.x < vw * 0.995 && p.y > vh * 0.005 && p.y < vh * 0.995;
    return {
      l, r, near, torso, S, H,
      feet: ((K.x + A.x) / 2 - H.x) / torso,           // 腰から見て足がどちら側か（プラス = 映像の右）
      low: (K.y - H.y) / torso < 0.4,                  // 尻が床についているか。立ったりかがんだりすると、腰が膝よりずっと上に来る
      whole: near.seen > 0.3 && [near.shoulder, near.hip, near.knee].every(inside)
    };
  }

  // 1セットぶんの見張り番。best: これまでの最高の回数（なければ0） / line: 数える角度
  // feed が返すもの: { rep: 1回と数える, shallow: 起き上がりが足りない, half: 寝ないまま起きた, say: 言うこと（taunts.js の SITUP_SIDE の名前）, urgent: 途中でも切って言う, finished }
  function makeCoach(best, startedAt, line = LINE.strict) {
    let started = false, finished = false, seenAt = startedAt, spokeAt = startedAt, asked = 0;
    let side = 0;                       // 足のある向き。1コマの見間違いでひっくり返らないように、ならして使う
    let flat = 0, still = [];           // 寝ているときの角度。カメラの傾きや体つきで人によって違う
    let recent = [], raw = null, angle = null, doubt = 0, floor = false;
    let down = false;                   // 寝たと確かめたか。確かめるまで、次は数えない
    let peak = 0, dip = 0;              // 起きている間の、一番起きた角度と、そのあと一番戻った角度
    let base = 0, top = 0;              // 寝ている間の、一番低い角度と、そこから上がった一番高い角度
    let repAt = -Infinity, movedAt = startedAt, naps = 0;
    let reps = 0, shallow = 0, inRow = 0;
    const tops = [];

    return {
      get started() { return started; },
      get up() { return started && !down; },
      get finished() { return finished; },
      get angle() { return angle; },
      get line() { return line; },
      get flat() { return flat; },
      get side() { return side < 0 ? -1 : 1; },
      get percent() { return angle === null ? 0 : Math.max(0, Math.min(100, Math.round(angle / line * 100))); },
      get summary() {
        return { reps, shallow, top: tops.length ? Math.round(median(tops)) : null };
      },
      feed(b, now) {
        const out = {};
        if (finished) return out;
        const say = (kind, urgent) => { out.say = kind; out.urgent = !!urgent; spokeAt = now; };
        if (!b || !b.whole) {
          const gone = now - seenAt;
          if (!started) {
            if (now - startedAt > 9000 && now - spokeAt > 7000) say(asked++ % 2 ? 'FAR_TILT' : 'FAR', true);
          } else if (gone > GONE_MS) finished = out.finished = true;
          else if (gone > LOST_MS + 1000 && now - spokeAt > 7000) say('LOST', true);
          return out;
        }
        const gap = now - seenAt;
        seenAt = now;
        side = Math.max(-2, Math.min(2, side * 0.85 + b.feet * 0.4));
        const next = Math.atan2(b.H.y - b.S.y, (b.H.x - b.S.x) * (side < 0 ? -1 : 1)) * DEG;
        const deg = next < -90 ? next + 360 : next; // 膝のほうへ深く倒れた角度は、180度をまたいでも続きとして扱う

        // 起き上がりでは届かない角度は、横向きに直ったときなどの見間違い
        if (deg > 150 || deg < -60) { down = false; peak = dip = 0; raw = null; angle = null; return out; }
        // 1コマだけ大きく飛んだ角度は使わない
        if (raw !== null && gap < GAP_MS && Math.abs(deg - raw) > JUMP && !doubt) { doubt = 1; raw = deg; return out; }
        doubt = 0;
        raw = deg;
        // 直前の3コマの真ん中を使って、揺れと一瞬の見間違いを消す。遅いスマホではコマの間があくので、そのまま使う
        recent.push([deg, now]);
        while (recent.length > 3 || now - recent[0][1] > SMOOTH_MS) recent.shift();
        angle = (recent.length < 3 ? deg : median(recent.map(q => q[0]))) - flat;
        floor = b.low;
        if (gap > GAP_MS) { down = false; peak = dip = 0; still = []; recent = recent.slice(-1); }

        // 寝た = 尻が床についたまま、低いところまで戻った
        if (!down) {
          if (angle > peak) peak = dip = angle;
          dip = Math.min(dip, angle);
          // 深く起き上がる人は、肩が床につかなくても数える。線の近くで揺れただけでは「寝た」にしない
          const back = started ? Math.min(Math.max(line * 0.75, Math.min(peak * 0.5, line * 1.1)), peak - 12) : 25;
          if (floor && angle > -40 && angle <= Math.max(back, 5)) {
            down = true;
            base = top = angle;
            still = [];
            if (!started) { started = true; movedAt = now; say('GO', true); return out; }
          } else if (!started) {
            if (now - startedAt > 9000 && now - spokeAt > 7000) say('LIE', true);
            return out;
          } else if (peak - dip > 20 && angle - dip > 15) { // 寝ないまま、また起きた
            peak = dip = angle;
            out.half = true;
            if (now - spokeAt > 2500) say('HALF', true);
          } else if (now - Math.max(repAt, spokeAt) > REST_MS) say('TOP');
          return out;
        }

        // 寝ている間の、動いていない角度を覚える
        still.push(deg);
        if (still.length > 6) still.shift();
        if (still.length === 6 && Math.max(...still) - Math.min(...still) < 5 && Math.abs(median(still)) < 25) flat += (Math.max(-20, Math.min(12, median(still))) - flat) * 0.5;

        if (angle < base) base = top = angle;
        top = Math.max(top, angle);
        if (angle >= line && floor && now - repAt >= REP_MS) {
          down = false;
          peak = dip = angle;
          repAt = movedAt = now;
          reps++;
          inRow = naps = 0;
          tops.push(angle);
          // 寝てもじっとしない人は、下がりきった角度からカメラの傾きを知る
          if (base < -4) flat = Math.max(-20, flat + base * 0.7);
          out.rep = true;
          return out;
        }
        if (top - base >= TRY && angle < base + (top - base) * 0.5) { // 線に届かないまま戻った
          base = top = angle;
          movedAt = now;
          naps = 0;
          shallow++;
          inRow++;
          out.shallow = true;
          say(inRow % 4 === 0 ? 'SHORT_FIX' : 'SHORT', true);
          return out;
        }
        const idle = now - movedAt;
        if (idle > NAP_MS && now - spokeAt > REST_MS) { say(naps++ ? 'SNORE' : 'NAP'); }
        else if (idle > REST_MS && now - spokeAt > REST_MS) say('REST');
        return out;
      }
    };
  }

  return { read, makeCoach, LINE };
})();
if (typeof module !== 'undefined') module.exports = SitupPose;
