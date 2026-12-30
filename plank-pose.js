// 横から映った体の関節から、プランクの姿勢（腰が落ちた・尻が上がった・膝がついた・崩れた）と震えを見て、数える秒と言うべきことを決める。プランクアプリ用。
// 画面にもカメラにも触らないので、これだけで試せる。
const PlankPose = (() => {
  // MediaPipe の関節の番号。左右は本人から見た向き
  const LEFT = { ear: 7, shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27 };
  const RIGHT = { ear: 8, shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28 };

  // どれも、肩から足首までの長さを1とした割合。プランクの写真約380枚で試して決めた。
  // きれいな形の腰は 0〜0.08（肩と足首を結んだ線より少し上）に出た
  // 直すところ。言う順（腰・腕・脚・頭）に並べる。bad: 崩れている / good: 直った（bad より少し厳しくして、境目で行ったり来たりしないようにする）
  // arm: 床についた肘が肩の真下からずれている割合。+ は足の方、- は頭の方
  // neck: 首の向き。0 = 背中の延長、+ は上 / face: 顔の向き。-90 = 真下、0 = 前
  const FAULTS = [
    { name: 'sag', bad: m => m.hip < -0.045, good: m => m.hip > -0.025 },
    { name: 'pike', bad: m => m.hip > 0.11, good: m => m.hip < 0.09 },
    { name: 'arm_back', bad: m => m.arm > 0.12, good: m => m.arm < 0.09 },
    { name: 'arm_front', bad: m => m.arm < -0.06, good: m => m.arm > -0.045 },
    { name: 'legs', bad: m => m.bend < 161, good: m => m.bend > 165 },
    { name: 'head_up', bad: m => m.neck > 23 && m.face > -52 && m.face < 80, good: m => m.neck < 18 || m.face < -58 },
    { name: 'head_down', bad: m => m.neck < -26 && m.face < -105, good: m => m.neck > -20 || m.face > -100 }
  ];
  const KNEE = -0.045, KNEE_DEG = 158;   // 膝が線より下で、しかも曲がっていたら、床についている
  const FLOOR = 0.13;                    // 肩が肘や手よりこれだけ高ければ、体を支えている。うつ伏せだと低い
  // サイドプランク。きれいな形の腰は、写真では 0.03〜0.09（少し上）に出た。twist: 上の肩と下の肩が縦にどれだけ離れて見えるか。胸が床や天井を向くと小さくなる
  const SIDE_FAULTS = [
    { name: 'sag', bad: m => m.hip < -0.015, good: m => m.hip > 0.005 },
    { name: 'pike', bad: m => m.hip > 0.135, good: m => m.hip < 0.11 },
    FAULTS.find(f => f.name === 'arm_back'), FAULTS.find(f => f.name === 'arm_front'),
    { name: 'twist', bad: m => m.twist < 0.17, good: m => m.twist > 0.195 },
    FAULTS.find(f => f.name === 'legs'),
    { name: 'head_down', bad: m => m.neck < -32, good: m => m.neck > -24 }
  ];
  const STACK = 0.17;      // 両肩が縦にこれだけ離れていれば、横向き（サイド）になっている。写真では普通のプランクは 0.15 まで
  const BAD_MS = 1200;     // 腰の崩れは、これだけ続いたら言う
  const PART_MS = 2000;    // 腕・脚・頭は、これだけ続いたら言う
  const NAG_GAP = 5000;    // 指摘と指摘の間
  const GIVE_UP = [3, 20000]; // 腕・脚・頭を3回言っても直らなければ、体のつくりや見間違いかもしれないので、20秒おきにして、ほかのセリフも言う
  const CHECK_SEC = [8, 30]; // 最初に姿勢の点検を声に出す秒と、その後の間隔
  const START_MS = 1200;   // 形ができてからこれだけ待って数え始める
  const DOWN_MS = 700;     // 膝をつく・うつ伏せ・起き上がりが、これだけ続いたら「落ちた」
  const BACK_MS = 6000;    // 落ちてから戻るのを待つ時間。過ぎたら終わり
  const DROPS = 2;         // 1セットで戻ってよい回数
  const LOST_MS = 2000, GONE_MS = 15000; // 見えなくなってから、数えるのを止めるまで / 終わりにするまで
  const BREATH_EVERY = 25; // 秒。長く耐えていると息を止めやすい
  // 震えの段階。始めの落ち着いているときの揺れの何倍か
  const LEVELS = [[1.35, '鉄板'], [1.8, 'かまぼこ'], [2.4, 'こんにゃく'], [3.2, 'ゼリー'], [Infinity, 'プリン']];
  const CALM_SEC = [2, 7]; // この間の揺れを、落ち着いているときの揺れとする
  const SHAKY = 2;         // この段階（こんにゃく）から「震えてる」と言う

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angle = (a, b, c) => {
    const u = { x: a.x - b.x, y: a.y - b.y }, v = { x: c.x - b.x, y: c.y - b.y };
    return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1)))) * 180 / Math.PI;
  };
  const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];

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
    const { shoulder: S, hip: H, knee: K, ankle: A } = near;
    const len = dist(S, A) || 1;
    const nx = (A.y - S.y) / len, ny = -(A.x - S.x) / len, up = ny <= 0 ? 1 : -1; // 肩と足首の線に直角で、上を向く向き
    const above = p => ((p.x - S.x) * nx + (p.y - S.y) * ny) * up / len;
    // 頭の方を +x、上を +y にしたときの向き（度）
    const along = p => -((p.x - S.x) * (A.x - S.x) + (p.y - S.y) * (A.y - S.y)) / len / len;
    const dir = (from, to) => Math.atan2(above(to) - above(from), along(to) - along(from)) * 180 / Math.PI;
    const nose = at(0), ear = near.ear, faceSeen = Math.min(nose.v, ear.v) > 0.5;
    const E = near.elbow, W = near.wrist, forearm = Math.abs(W.y - E.y) < Math.abs(W.x - E.x); // 肘をついているか。腕を伸ばす形なら、腕の位置は見ない
    const inside = p => p.x > vw * 0.01 && p.x < vw * 0.99 && p.y > vh * 0.01 && p.y < vh * 0.99;
    return {
      l, r, near, len,
      tilt: Math.abs(Math.atan2(A.y - S.y, Math.abs(A.x - S.x)) * 180 / Math.PI), // 0 = 横に水平
      hip: above(H), knee: above(K), bend: angle(H, K, A),
      support: (Math.max(l.elbow.y, l.wrist.y, r.elbow.y, r.wrist.y) - S.y) / len,
      arm: forearm && E.v > 0.5 ? (E.x - S.x) * Math.sign(A.x - S.x) / len : null,
      neck: faceSeen ? dir(S, ear) : null, face: faceSeen ? dir(ear, nose) : null,
      wide: dist(l.shoulder, r.shoulder) / len, // 正面を向いているほど大きい
      whole: near.seen > 0.4 && [S, H, K, A].every(inside)
    };
  }

  // サイドプランクの1コマぶん。下になっている側（肘をついている側）の体の線で見る。low: 下になっている側（本人から見て 'l' か 'r'）
  function readSide(lm, world, vw, vh) {
    const b = read(lm, world, vw, vh), at = i => ({ x: lm[i].x * vw, y: lm[i].y * vh, v: lm[i].visibility });
    const low = b.l.shoulder.y > b.r.shoulder.y ? 'l' : 'r', near = b[low], far = b[low === 'l' ? 'r' : 'l'];
    const { shoulder: S, hip: H, knee: K, ankle: A, elbow: E, wrist: W } = near, len = dist(S, A) || 1;
    const nx = (A.y - S.y) / len, ny = -(A.x - S.x) / len, up = ny <= 0 ? 1 : -1;
    const above = p => ((p.x - S.x) * nx + (p.y - S.y) * ny) * up / len, along = p => -((p.x - S.x) * (A.x - S.x) + (p.y - S.y) * (A.y - S.y)) / len / len;
    const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, v: Math.min(p.v, q.v) }), ear = mid(b.l.ear, b.r.ear), neckAt = mid(S, far.shoulder);
    const forearm = Math.abs(W.y - E.y) < Math.abs(E.y - S.y) * 0.6, inside = p => p.x > vw * 0.01 && p.x < vw * 0.99 && p.y > vh * 0.01 && p.y < vh * 0.99;
    return {
      ...b, near: { ...near, ear }, far, low, len,
      tilt: Math.abs(Math.atan2(A.y - S.y, Math.abs(A.x - S.x)) * 180 / Math.PI),
      hip: above(H), knee: above(K), bend: angle(H, K, A),
      support: (Math.max(E.y, W.y) - S.y) / len,
      arm: forearm && E.v > 0.5 ? (E.x - S.x) * Math.sign(A.x - S.x) / len : null,
      twist: above(far.shoulder), stack: Math.abs(b.l.shoulder.y - b.r.shoulder.y) / len,
      neck: ear.v > 0.5 ? Math.atan2(above(ear) - above(neckAt), along(ear) - along(neckAt)) * 180 / Math.PI : null, face: null,
      neckAt, wide: 0,
      whole: near.seen > 0.4 && [S, H, K, A].every(inside)
    };
  }
  // サイドの今の姿勢。turn: 横向きになっていない
  function poseOfSide(b) {
    if (b.tilt > 42 || b.hip > 0.25) return 'off';
    if (b.stack < STACK * 0.7) return 'turn';
    if (b.hip < -0.11) return 'flat'; // 腰が床についた
    if (b.bend < 140 || b.knee < -0.11) return 'knee';
    return b.support < FLOOR ? 'flat' : 'plank';
  }

  // 今の姿勢。plank: 数えてよい / knee: 膝をついている / flat: うつ伏せ / off: プランクではない
  function poseOf(b) {
    if (b.tilt > 38 || b.hip > 0.27 || b.hip < -0.2 || b.bend < 130) return b.tilt <= 38 && b.knee < KNEE ? 'knee' : 'off';
    if (b.support < FLOOR) return 'flat';
    return b.knee < KNEE && b.bend < KNEE_DEG ? 'knee' : 'plank';
  }

  // 1セットぶんの見張り番。best: これまでの最高の秒数（なければ0）
  // feed が返すもの: { second: 1秒たった, say: 言うこと（taunts.js の PLANK の名前）, urgent: 途中でも切って言う, finished: 終わった }
  // side: サイドプランクのとき { want: 'l' か 'r'（2回目は反対側だけ数える。どちらでもよければ null）, wait: 始まるまで待つ時間 }。switched: 落ちたあと、反対側で構えた
  function makeCoach(best, startedAt, side = null) {
    const poseNow = side ? poseOfSide : poseOf, list = side ? SIDE_FAULTS : FAULTS, maxDrops = side ? 1 : DROPS;
    let low = null;
    let last = startedAt, spokeAt = startedAt, seenAt = startedAt, goodSince = 0, started = false, finished = false;
    let holding = false, held = 0, sec = 0, downSince = 0, downAt = 0, drops = 0, asked = 0;
    let recent = [], form = 'ok', nagAt = -Infinity;
    const faults = list.map((f, i) => ({ ...f, hips: i < 2, on: false, since: 0, nags: 0, at: -Infinity }));
    const tired = f => !f.hips && f.nags >= GIVE_UP[0];
    let moves = [], calm = [], base = 0, shake = 0, level = 0, topLevel = 0, levelSince = 0, shakes = 0;
    let pose = null, beaten = false;
    const spent = { ok: 0 };
    for (const f of list) spent[f.name] = 0;

    // 震え: 肩・腰・膝の動きの「がくがく」の大きさ。ゆっくり動いただけでは増えないように、速さの変わり方で見る
    function watchShake(b, now) {
      moves.push({ now, len: b.len, p: [b.near.shoulder, b.near.hip, b.near.knee] });
      moves = moves.filter(m => now - m.now < 2000);
      if (moves.length < 6) return;
      let total = 0, n = 0;
      for (let i = 2; i < moves.length; i++) for (let j = 0; j < 3; j++) {
        const [a, c, d] = [moves[i - 2].p[j], moves[i - 1].p[j], moves[i].p[j]];
        total += Math.min(1e-3, ((a.x - 2 * c.x + d.x) ** 2 + (a.y - 2 * c.y + d.y) ** 2) / b.len ** 2); // 見間違いの1コマに引っぱられないように上限をつける
        n++;
      }
      shake = Math.sqrt(total / n);
      if (sec >= CALM_SEC[0] && sec < CALM_SEC[1]) calm.push(shake);
      else if (sec >= CALM_SEC[1] && !base && calm.length) base = Math.max(median(calm), 0.0012);
      if (!base) return;
      const now_ = LEVELS.findIndex(([max]) => shake / base < max);
      if (now_ === level) { levelSince = now; return; }
      if (now - levelSince < 1000) return; // 一瞬の揺れでは変えない
      level = now_;
      levelSince = now;
      topLevel = Math.max(topLevel, level);
    }

    // 姿勢の崩れを見て、どこがどう崩れているかを言う。直ったら、直ったと言う。直った・崩れた は、続いたときだけ
    function watchForm(now, dt, say) {
      const m = {};
      for (const k of ['hip', 'arm', 'bend', 'neck', 'face', 'twist']) {
        const seen = recent.map(r => r[k]).filter(v => v != null);
        m[k] = seen.length ? median(seen) : NaN; // 見えないところは、崩れたとも直ったともみなさない
      }
      spent[form] += dt;
      let fixed = false;
      faults.forEach(f => {
        if (!(f.on ? f.good(m) : f.bad(m))) { f.since = 0; return; }
        if (!f.since) f.since = now;
        if (now - f.since < (f.on ? 600 : f.hips ? BAD_MS : PART_MS)) return;
        f.on = !f.on;
        f.since = 0;
        if (!f.on) { if (f.said) fixed = true; f.said = false; }
      });
      const bad = faults.filter(f => f.on);
      form = bad.length ? bad[0].name : 'ok';
      if (!bad.length) { if (fixed) say('FIXED', true); return; }
      if (now - nagAt < NAG_GAP || now - spokeAt < 1800) return;
      // 言った回数の少ないものから。1回目は煽りながら場所を、2回目は直し方を言う。腰だけは3回に1回、無理をさせない言葉にする
      const now_ = bad.filter(f => !f.since && !(tired(f) && now - f.at < GIVE_UP[1])); // 直りかけているものは言わない
      if (!now_.length) return;
      const f = now_.reduce((a, b) => b.nags < a.nags ? b : a), turn = f.nags++ % 3;
      nagAt = f.at = now;
      f.said = true;
      say(f.name === 'sag' && turn === 2 ? 'EASY' : f.name.toUpperCase() + (turn ? '_FIX' : ''), true);
    }
    // 腰・腕・頭が見えていて、崩れていないか
    const allGood = () => form === 'ok' && !faults.some(f => f.since) && recent.length > 1 && recent.every(r => r.arm !== null && r.neck !== null);

    return {
      get started() { return started; },
      get low() { return low; },
      get sec() { return sec; },
      get holding() { return holding; },
      get form() { return form; },
      get level() { return base ? level : -1; },
      get shake() { return base ? shake / base : 0; },
      get down() { return started && !holding && downAt ? Math.max(0, Math.ceil((BACK_MS - (last - downAt)) / 1000)) : null; },
      get finished() { return finished; },
      get summary() {
        const all = Object.values(spent).reduce((a, b) => a + b) || 1, bad = {};
        for (const f of list) { const s = Math.round(spent[f.name] / 1000); if (s) bad[f.name] = s; }
        return { hold: sec, good: Math.round(spent.ok / all * 100), bad, drops, shake: base ? topLevel : null };
      },
      feed(b, now) {
        const dt = Math.min(now - last, 500), out = {};
        last = now;
        if (finished) return out;
        const say = (kind, urgent) => { out.say = kind; out.urgent = !!urgent; spokeAt = now; };
        const quiet = now - spokeAt;
        const seen = b && b.whole;
        if (seen) seenAt = now;
        pose = seen ? poseNow(b) : null;

        // 形ができるのを待つ
        if (!started) {
          if (side && side.wait && now - startedAt > side.wait) { finished = out.finished = true; return out; }
          const wrongSide = side && side.want && pose === 'plank' && b.low !== side.want;
          if (pose === 'plank' && b.wide < 0.4 && !wrongSide && !(side && b.stack < STACK)) {
            if (!goodSince) goodSince = now;
            if (now - goodSince < START_MS) return out;
            started = holding = true;
            low = b.low || null;
            levelSince = now;
            say('GO', true);
            return out;
          }
          goodSince = 0;
          if (now - startedAt < 8000 || quiet < 6000) return out; // スマホを置いて構えるまで待つ
          say(!seen ? asked++ % 2 ? 'FAR_WIDE' : 'FAR' : wrongSide ? 'OTHER' : side ? pose === 'knee' ? 'KNEE' : 'FORM' : b.wide > 0.4 && b.tilt <= 38 ? 'TURN' : pose === 'knee' ? 'KNEE' : 'FORM', true);
          return out;
        }

        if (!seen && downAt) { // 落ちたあと、スマホを取りに来たなど
          if (now - downAt > BACK_MS) finished = out.finished = true;
          return out;
        }
        if (!seen) {
          const gone = now - seenAt;
          moves = [];
          if (gone > LOST_MS) holding = false;
          else if (holding) held += dt; // 一瞬見失っただけなら、続いているとみなす
          if (gone > GONE_MS) { finished = out.finished = true; return out; }
          if (gone > LOST_MS + 1000 && quiet > 5000) say('LOST', true);
          if (!holding) return out;
        } else if (downAt && side && !side.want && pose === 'plank' && b.low !== low && b.stack > STACK) {
          finished = out.finished = out.switched = true;
          return out;
        } else if (pose !== 'plank') {
          moves = [];
          if (!downSince) downSince = now;
          if (now - downSince < DOWN_MS) return out; // 数えずに、少し様子を見る
          if (holding || !downAt) {
            holding = false;
            downAt = now;
            goodSince = 0;
            if (++drops > maxDrops) { finished = out.finished = true; return out; }
            say(pose === 'knee' ? 'KNEE_DOWN' : 'DOWN', true);
          }
          goodSince = 0;
          if (now - downAt > BACK_MS) finished = out.finished = true;
          return out;
        } else {
          downSince = 0;
          if (!holding) {
            if (!goodSince) goodSince = now;
            if (now - goodSince < 500) return out;
            holding = true;
            recent = [];
            form = 'ok';
            for (const f of faults) { f.on = f.said = false; f.since = 0; }
            if (downAt) say('BACK', true);
            downAt = 0;
          }
          recent.push({ now, hip: b.hip, arm: b.arm, bend: b.bend, neck: b.neck, face: b.face, twist: b.twist });
          recent = recent.filter(r => now - r.now < 600);
          watchForm(now, dt, say);
          watchShake(b, now);
          held += dt;
        }

        if (held >= 1000) {
          held -= 1000;
          sec++;
          out.second = true;
          if (best >= 10 && !beaten && sec === best + 1) { beaten = true; say('BEST', true); }
          else if (best >= 15 && sec === best - 5) say('NEAR', true);
          else if (sec % BREATH_EVERY === 13 && !out.say && form === 'ok') say('BREATH');
          else if (sec % CHECK_SEC[1] === CHECK_SEC[0] && !out.say && form === 'ok') say(allGood() ? 'CHECK' : 'TIP');
        }
        if (faults.some(f => f.on && !tired(f))) return out; // 直すところがある間は、ほかのことを言わない
        // 震え始めたらすぐ言い、そのあとは震えている間、3回に2回は震えのことを言う
        const shaking = base && level >= SHAKY;
        if (!shaking) shakes = 0;
        if (out.say || quiet < (shaking && !shakes ? 1800 : 4200)) return out;
        say(shaking && ++shakes % 3 ? 'SHAKE' : 'ANY');
        return out;
      }
    };
  }

  return { read, poseOf, readSide, poseOfSide, makeCoach, LEVELS: LEVELS.map(l => l[1]) };
})();
