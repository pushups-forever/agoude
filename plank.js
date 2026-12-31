// プランクアプリ。日本語版だけ。カメラは bodycam.js、姿勢と震えの見分け方と「いつ何を言うか」は plank-pose.js。
// スマホは床に立てかけて、2mほど離れて真横から全身を映す。床を向いていて画面は見えないので、指示は声が中心。
const Plank = (() => {
  const HOW = 'スマホを床に立てかけ、2mくらい離れて、真横を映す。形ができたら勝手に数え始め、崩れたら勝手に終わる。部屋が狭ければ、スマホを横向きに。';
  const NOTE = '息は止めない。腰や肩が痛いときは、すぐ降りよう。カメラの映像はこのスマホの中だけで使い、送信しません。';
  const STRICT = {
    idle: 'スマホを立てかけて\u200bスタートを押せ',
    ready: '離れて、\u200b横向きで\u200bプランクだ',
    loading: 'カメラを起動中…',
    denied: 'カメラが使えないと\u200b見てやれない。\u200bスマホかブラウザの設定で\u200b許可しろ',
    noCamera: 'カメラを開けない。\u200bほかのアプリを閉じて\u200bもう一度押せ',
    failed: '体を見る部品を\u200b読み込めない。\u200b電波を確認して\u200bもう一度押せ'
  };
  const GENTLE = {
    ...STRICT,
    idle: 'スマホを立てかけて\u200bスタートを押してね',
    ready: '離れて、\u200b横向きで\u200bプランクしてね',
    denied: 'カメラが使えないと\u200b見てあげられないんだ。\u200bスマホかブラウザの設定で\u200b許可してね',
    noCamera: 'カメラを開けないみたい。\u200bほかのアプリを閉じて\u200bもう一度押してね',
    failed: '体を見る部品を\u200b読み込めないみたい。\u200b電波を確認して\u200bもう一度押してね'
  };
  const FORM = { ok: 'いい姿勢', sag: '腰が落ちてる', pike: '尻が上がってる', arm_back: '肘が足の方にずれてる', arm_front: '肘が前に出すぎ', legs: '膝が曲がってる', head_up: '顔が上がってる', head_down: '頭が下がってる', twist: '胸が床を向いてる' };
  const SIDE_FORM = { ...FORM, pike: '腰が上がりすぎ', head_down: '首が倒れてる' };
  const NAME = { l: '左', r: '右' }; // 下になっている側
  // サイドプランク: 片側ずつ、続けて左右を数える。カメラの置き方は同じで、体の正面をスマホに向ける
  const SIDE_HOW = 'スマホの置き方は同じ。2mくらい離れて、体の正面をスマホに向けて横になり、下の肘をつく。片側が終わったら、頭の向きを逆にして反対側。どちらからでもいい。';
  const SIDE_READY = { strict: '離れて、\u200b体の正面を\u200bスマホに向けろ', gentle: '離れて、\u200b体の正面を\u200bスマホに向けてね' };
  const WAIT_MS = 40000; // 反対側を始めるまで待つ時間。過ぎたら、片側だけで終わりにする
  let kind = 'plank';
  try { if (localStorage.getItem('plank-kind') === 'side') kind = 'side'; } catch (e) {}
  const side = () => kind === 'side';
  let ranSide = false; // 最後にやったセットがサイドだったか。終わったあとに種目を変えても、終わりの一言はやった方のまま
  const speak = (when, n) => Taunts.plank(when, n, side());
  const text = key => key === 'ready' && side() ? SIDE_READY[Coach.gentle ? 'gentle' : 'strict'] : (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const skel = document.getElementById('skel'), meter = document.getElementById('meter'), reviewEl = document.getElementById('review');

  // 日ごとの、一番長く耐えたセットの記録: { "2026-12-14": plank-pose.js の summary }
  let days = {};
  try { days = JSON.parse(localStorage.getItem('plank-days')) || {}; } catch (e) {}

  // サイドの記録: { "2026-12-14": { l: summary, r: summary } }。左右の合計が一番長いセット
  let sideDays = {};
  try { sideDays = JSON.parse(localStorage.getItem('plank-side-days')) || {}; } catch (e) {}
  // どのセットがサイドだったか: { "2026-12-14": [0, 2] }。自己ベストを普通のプランクと分けるため
  let sideSets = {};
  try { sideSets = JSON.parse(localStorage.getItem('plank-side-sets')) || {}; } catch (e) {}
  const total = d => (d.l ? d.l.hold : 0) + (d.r ? d.r.hold : 0);
  const sideBest = low => Math.max(0, ...Object.values(sideDays).map(d => low ? (d[low] ? d[low].hold : 0) : total(d)));

  let coach = null, best = 0, shownAt = 0, sum_ = null, done = null; // done: サイドで先に終わった側 { low, sum }
  function talk(line, urgent) {
    if (!line) return;
    msgEl.textContent = line;
    Voice.say(line, urgent);
  }

  // 体の線。数えている間は赤、直すところは黄色の点線。正しい位置の目安を白い細線で引く
  function drawBody(g, b, at, width) {
    const line = (points, color, w, dash) => {
      g.beginPath();
      points.forEach((p, i) => { const q = at(p); g[i ? 'lineTo' : 'moveTo'](q.x, q.y); });
      g.setLineDash(dash ? [w * 1.6, w * 1.6] : []);
      for (const [ww, c] of [[w * 1.9, 'rgba(11,11,16,0.7)'], [w, color]]) { g.lineWidth = ww; g.strokeStyle = c; g.stroke(); }
    };
    const { ear, shoulder, elbow, wrist, hip, knee, ankle } = b.near, form = coach.form, bad = form !== 'ok';
    const wrong = name => coach.holding && form.startsWith(name), YELLOW = '#ffd23e';
    g.lineCap = g.lineJoin = 'round';
    const hips = wrong('sag') || wrong('pike');
    if (wrong('arm')) line([shoulder, { x: shoulder.x, y: Math.max(elbow.y, wrist.y) }], '#fff', width / 3); // 肩の真下
    line([shoulder, elbow, wrist], wrong('arm') ? YELLOW : '#fff', width, wrong('arm'));
    if (hips) line([shoulder, ankle], '#fff', width / 3);
    if (wrong('head')) line([ear, b.neckAt || shoulder], YELLOW, width, true);
    if (wrong('twist')) line([shoulder, b.far.shoulder], YELLOW, width, true);
    line([shoulder, hip, knee, ankle], !coach.holding ? '#fff' : hips ? YELLOW : bad ? '#fff' : '#ff4b3e', width, hips);
    if (wrong('legs')) line([hip, knee, ankle], YELLOW, width, true);
    g.setLineDash([]);
  }
  function show(body, now) {
    const W = skel.clientWidth, H = skel.clientHeight, g = skel.getContext('2d');
    if (skel.width !== W || skel.height !== H) { skel.width = W; skel.height = H; }
    g.clearRect(0, 0, W, H);
    if (body) {
      const vw = cam.video.videoWidth, vh = cam.video.videoHeight, scale = Math.min(W / vw, H / vh); // 映像は切り抜かずに全部見せている
      drawBody(g, body, p => ({ x: W / 2 - (p.x - vw / 2) * scale, y: H / 2 + (p.y - vh / 2) * scale }), 8);
    }
    html.classList.toggle('hold', coach.holding && coach.form === 'ok');
    if (now - shownAt < 200) return;
    shownAt = now;
    meter.hidden = !coach.started && !done;
    if (!coach.started && done) { // 反対側を待っている
      const [label, value, small] = meter.children;
      label.textContent = '次は';
      value.textContent = NAME[other(done.low)] + '肘で';
      value.className = '';
      small.textContent = `${NAME[done.low]} ${done.sum.hold}秒`;
      meter.dataset.level = 0;
      return;
    }
    const [label, value, small] = meter.children, left = coach.down, level = coach.level;
    label.textContent = left !== null ? '落ちた。戻るまで' : !coach.holding ? '見えない' : (side() ? NAME[coach.low] + '　' : '') + (side() ? SIDE_FORM : FORM)[coach.form];
    value.textContent = left !== null ? left : level < 0 ? '計測中' : PlankPose.LEVELS[level];
    value.className = left !== null ? 'num' : '';
    small.textContent = (left !== null ? '' : 'プルプル度　') + (best ? `自己ベスト ${best}秒` : '');
    meter.dataset.level = level;
  }

  const other = low => low === 'l' ? 'r' : 'l';
  const cam = BodyCam.create({
    text,
    read: (...a) => side() ? PlankPose.readSide(...a) : PlankPose.read(...a),
    begin(now) {
      ranSide = side();
      best = side() ? sideBest() : prevBest; // prevBest は app.js が、このセットを始める前の一番長い記録を入れている
      sum_ = done = null;
      coach = side() ? PlankPose.makeCoach(0, now, {}) : PlankPose.makeCoach(best, now);
    },
    frame(body, now) {
      if (!coach) return;
      const did = coach.feed(body, now);
      show(body, now);
      let line = null, urgent = did.urgent;
      if (did.second) {
        rep();
        if (side()) {
          countEl.textContent = coach.sec; // 今の側の秒数
          markSide();
        }
        line = speak('AT', side() ? coach.sec : count);
        if (done && coach.sec === done.sum.hold && done.sum.hold >= 5) line = speak('EVEN');
        if (goal && sum(log[fmt(new Date())]) === goal) line = speak('GOAL');
        if (line) urgent = true;
      }
      // 姿勢の指摘は、秒数のセリフより先に言う
      if (did.say && !(line && !did.urgent)) line = speak(did.say === 'GO' && done ? 'GO2' : did.say, side() ? coach.sec : count);
      if (/^(GO|BACK|FIXED|BEST)$/.test(did.say)) beep(880);
      if (/^(DOWN|KNEE|KNEE_DOWN|LOST|(SAG|PIKE|ARM_|LEGS|HEAD_|TWIST).*)$/.test(did.say)) beep(330);
      talk(line, urgent);
      if (did.finished && side() && !done && coach.started) { // 反対側へ
        done = { low: coach.low, sum: coach.summary };
        coach = PlankPose.makeCoach(0, now, { want: other(done.low), wait: WAIT_MS });
        countEl.textContent = 0;
        html.classList.remove('hold');
        if (did.switched) return; // もう構えているので、すぐ数え始める
        beep(330);
        talk(speak('SWITCH'), true);
        return;
      }
      if (did.finished) { beep(330); finishBtn.click(); }
    },
    end() {
      if (coach) {
        sum_ = coach.summary;
        if (side()) sum_ = { ...(done && { [done.low]: done.sum }), ...(coach.low && { [coach.low]: coach.summary }) };
        coach = done = null;
      }
      skel.width = skel.width; // 消す
      meter.hidden = true;
      html.classList.remove('hold');
    }
  });

  // ===== 振り返り =====
  // 直すところを1つだけ選ぶ。痛みを我慢させることは書かない
  const FIX = {
    sag: '腰が落ちていた時間が{n}秒。尻を締めて、おへそを背中に近づけるつもりで。腰が反る前に終わるのも正解。',
    pike: '尻が上がっていた時間が{n}秒。尻を少し下げて、頭からかかとまで一直線にすると、腹に効く。',
    arm_back: '肘が足の方にずれていた時間が{n}秒。始める前に、肘を肩の真下に置き直そう。肩が楽になる。',
    arm_front: '肘が前に出すぎていた時間が{n}秒。肘を肩の真下に置くと、腹に力が入りやすい。',
    legs: '膝が曲がっていた時間が{n}秒。かかとを後ろに押し出すと、脚までまっすぐになる。',
    head_up: '顔が上がっていた時間が{n}秒。両手の間の床を見ると、首が楽になる。',
    head_down: '頭が下がっていた時間が{n}秒。頭のてっぺんを前に伸ばして、首を背中の延長にしよう。'
  };
  const badOf = d => d.bad || { ...(d.sag && { sag: d.sag }), ...(d.pike && { pike: d.pike }) }; // 前の版の記録には bad がない
  function advice(d) {
    const [name, sec] = Object.entries(badOf(d)).sort((a, b) => b[1] - a[1])[0] || [];
    if (sec >= 3) return FIX[name].replace('{n}', sec);
    if (d.drops) return `途中で${d.drops}回落ちた。短くても、落ちずに続けられる秒数を2〜3セットのほうが伸びる。`;
    if (d.hold < 20) return 'まずは20秒。尻と腹に力を入れると、腰が落ちにくい。';
    return '姿勢はいい。明日は5秒だけ長く。';
  }
  function rows(d) {
    return [['耐えた時間', `${d.hold}秒`], ['いい姿勢だった割合', `${d.good}%`],
      ...(list => list.length ? list.map(([k, s]) => [FORM[k].replace('てる', 'てた'), `${s}秒`]) : [['姿勢の崩れ', 'なし']])(Object.entries(badOf(d)).sort((a, b) => b[1] - a[1]).slice(0, 3)),
      ['プルプル度（目安）', d.shake === null ? '短くて測れず' : PlankPose.LEVELS[d.shake] + '級']]
      .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  }
  const card = d => `<dl>${rows(d)}</dl><p><b>次はここ</b>${advice(d)}</p>`;

  // サイドの振り返り。左右の差と、直すところを1つ
  const SIDE_FIX = {
    ...FIX,
    sag: '腰が落ちていた時間が{n}秒。下の横っ腹で床を押すつもりで。落ちる前に終わるのも正解。',
    pike: '腰が上がりすぎていた時間が{n}秒。頭から足まで一直線にすると、横っ腹に効く。',
    twist: '胸が床を向いていた時間が{n}秒。上の肩を後ろに引いて、胸を正面に向けよう。',
    head_down: '首が倒れていた時間が{n}秒。頭を起こして、首を背骨の延長にしよう。'
  };
  function sideCard(d) {
    const parts = [['l', d.l], ['r', d.r]].filter(([, s]) => s), bad = {};
    for (const [, s] of parts) for (const k in s.bad) bad[k] = (bad[k] || 0) + s.bad[k];
    const list = Object.entries(bad).sort((a, b) => b[1] - a[1]), shakes = parts.map(([, s]) => s.shake).filter(v => v !== null), gap = d.l && d.r ? d.l.hold - d.r.hold : 0;
    const good = Math.round(parts.reduce((a, [, s]) => a + s.good * s.hold, 0) / (total(d) || 1));
    const tip = parts.length < 2 ? '片側だけで終わった。次は反対側から始めて、左右をそろえよう。'
      : Math.abs(gap) >= 5 && Math.abs(gap) >= Math.max(d.l.hold, d.r.hold) * 0.2 ? `${gap > 0 ? '右' : '左'}が${Math.abs(gap)}秒短い。次は弱い${gap > 0 ? '右' : '左'}から先にやると、そろいやすい。`
      : list[0] && list[0][1] >= 3 ? SIDE_FIX[list[0][0]].replace('{n}', list[0][1]) : '左右そろってる。明日は両方3秒だけ長く。';
    return `<dl>${[['左肘', d.l ? d.l.hold + '秒' : 'まだ'], ['右肘', d.r ? d.r.hold + '秒' : 'まだ'], ['いい姿勢だった割合', good + '%'],
      ...(list.length ? list.slice(0, 2).map(([k, s]) => [SIDE_FORM[k].replace('てる', 'てた'), s + '秒']) : [['姿勢の崩れ', 'なし']]),
      ['プルプル度（目安）', shakes.length ? PlankPose.LEVELS[Math.max(...shakes)] + '級' : '短くて測れず']]
      .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p><b>次はここ</b>${tip}</p>`;
  }
  // 今のセットがサイドだと記録する
  function markSide() {
    const k = fmt(new Date()), n = (log[k] || []).length - 1, list = sideSets[k] = sideSets[k] || [];
    if (list.includes(n)) return;
    list.push(n);
    try { localStorage.setItem('plank-side-sets', JSON.stringify(sideSets)); } catch (e) {}
  }

  const growEl = document.getElementById('grow');
  function renderHome() {
    const latest = (all, name, make) => {
      const day = Object.keys(all).sort().pop();
      if (!day) return '';
      const [, m, d] = day.split('-');
      return `<h2>${name}　${+m}/${+d}の一番長いセット</h2>${make(all[day])}`;
    };
    growEl.innerHTML = latest(days, 'プランク', card) + latest(sideDays, 'サイド', sideCard);
    growEl.hidden = !growEl.innerHTML;
  }

  function renderKind() {
    html.dataset.kind = kind;
    document.querySelector('#situp-how p').textContent = (side() ? SIDE_HOW : HOW) + NOTE;
    document.querySelectorAll('#move button').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
  }
  document.querySelectorAll('#move button').forEach(b => b.addEventListener('click', () => {
    kind = b.dataset.kind;
    try { localStorage.setItem('plank-kind', kind); } catch (e) {}
    renderKind();
    if (!setDone()) msgEl.textContent = text('idle'); // セットのあとは、終わりの一言を残す
  }));
  renderKind();

  return Object.assign(cam, {
    renderHome,
    isSide: (day, n) => (sideSets[day] || []).includes(n), // 自己ベストに数えないセット
    // セットのあとに見せるもの（写真は撮らない）
    result: {
      offer() {
        if (side()) {
          if (!sum_ || !total(sum_)) return;
          const k = fmt(new Date());
          if (!sideDays[k] || total(sum_) >= total(sideDays[k])) {
            sideDays[k] = sum_;
            try { localStorage.setItem('plank-side-days', JSON.stringify(sideDays)); } catch (e) {}
          }
          countEl.textContent = count; // 左右の合計
          reviewEl.hidden = false;
          reviewEl.innerHTML = sideCard(sum_);
          html.classList.add('result');
          return;
        }
        if (!sum_ || !sum_.hold) return;
        sum_.hold = count; // 画面の秒数とそろえる
        const k = fmt(new Date());
        if (!days[k] || sum_.hold >= days[k].hold) {
          days[k] = sum_;
          try { localStorage.setItem('plank-days', JSON.stringify(days)); } catch (e) {}
        }
        reviewEl.hidden = false;
        reviewEl.innerHTML = card(sum_);
        html.classList.add('result');
      },
      clear() { reviewEl.hidden = true; html.classList.remove('result'); }
    },
    endLine: count => Taunts.plank(!count ? 'END_ZERO' : count > best && best ? 'END_BEST' : 'END', count, ranSide && (!count || !!(sum_ && sum_.l && sum_.r))) // 片側だけなら「左右」とは言わない
  });
})();
