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
  const FORM = { ok: 'いい姿勢', sag: '腰が落ちてる', pike: '尻が上がってる', arm_back: '肘が足の方にずれてる', arm_front: '肘が前に出すぎ', legs: '膝が曲がってる', head_up: '顔が上がってる', head_down: '頭が下がってる' };
  const text = key => (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const skel = document.getElementById('skel'), meter = document.getElementById('meter'), reviewEl = document.getElementById('review');
  document.querySelector('#situp-how p').textContent = HOW + NOTE;

  // 日ごとの、一番長く耐えたセットの記録: { "2026-12-14": plank-pose.js の summary }
  let days = {};
  try { days = JSON.parse(localStorage.getItem('plank-days')) || {}; } catch (e) {}

  let coach = null, best = 0, shownAt = 0, sum_ = null;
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
    if (wrong('head')) line([ear, shoulder], YELLOW, width, true);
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
    meter.hidden = !coach.started;
    const [label, value, small] = meter.children, left = coach.down, level = coach.level;
    label.textContent = left !== null ? '落ちた。戻るまで' : !coach.holding ? '見えない' : FORM[coach.form];
    value.textContent = left !== null ? left : level < 0 ? '計測中' : PlankPose.LEVELS[level];
    value.className = left !== null ? 'num' : '';
    small.textContent = (left !== null ? '' : 'プルプル度　') + (best ? `自己ベスト ${best}秒` : '');
    meter.dataset.level = level;
  }

  const cam = BodyCam.create({
    text,
    read: PlankPose.read,
    begin(now) {
      best = prevBest; // app.js が、このセットを始める前の一番長い記録を入れている
      sum_ = null;
      coach = PlankPose.makeCoach(best, now);
    },
    frame(body, now) {
      if (!coach) return;
      const did = coach.feed(body, now);
      show(body, now);
      let line = null, urgent = did.urgent;
      if (did.second) {
        rep();
        line = Taunts.plank('AT', count);
        if (goal && sum(log[fmt(new Date())]) === goal) line = Taunts.plank('GOAL');
        if (line) urgent = true;
      }
      // 姿勢の指摘は、秒数のセリフより先に言う
      if (did.say && !(line && !did.urgent)) line = Taunts.plank(did.say, count);
      if (/^(GO|BACK|FIXED|BEST)$/.test(did.say)) beep(880);
      if (/^(DOWN|KNEE|KNEE_DOWN|LOST|(SAG|PIKE|ARM_|LEGS|HEAD_).*)$/.test(did.say)) beep(330);
      talk(line, urgent);
      if (did.finished) { beep(330); finishBtn.click(); }
    },
    end() {
      if (coach) { sum_ = coach.summary; coach = null; }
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

  const growEl = document.getElementById('grow');
  function renderHome() {
    const day = Object.keys(days).sort().pop();
    growEl.hidden = !day;
    if (!day) return;
    const [, m, d] = day.split('-');
    growEl.innerHTML = `<h2>${+m}/${+d}の一番長いセット</h2>${card(days[day])}`;
  }

  return Object.assign(cam, {
    renderHome,
    // セットのあとに見せるもの（写真は撮らない）
    result: {
      offer() {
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
    endLine: count => Taunts.plank(!count ? 'END_ZERO' : count > best && best ? 'END_BEST' : 'END', count)
  });
})();
