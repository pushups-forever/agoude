// スクワットアプリ。日本語版だけ。カメラは bodycam.js、深さと姿勢の見分け方と「いつ何を言うか」は squat-pose.js。
// スマホは床に立てかけて、2mほど離れて真横から全身を映す。画面は見にくいので、合図の音と声が中心。
const Squat = (() => {
  const HOW = 'スマホを床に立てかけ、2mくらい離れて、真横を映す。腕を前に伸ばして、太ももが床と平行になるまで下りて、立ち上がったら1回。深さが足りると「ピッ」と鳴る。';
  const NOTE = '膝や腰が痛いときは、すぐやめよう。カメラの映像はこのスマホの中だけで使い、送信しません。';
  const STRICT = {
    idle: 'スマホを立てかけて\u200bスタートを押せ',
    ready: '離れて、\u200b横向きに\u200b立て。\u200b腕は前に\u200b伸ばせ',
    loading: 'カメラを起動中…',
    denied: 'カメラが使えないと\u200b見てやれない。\u200bスマホかブラウザの設定で\u200b許可しろ',
    noCamera: 'カメラを開けない。\u200bほかのアプリを閉じて\u200bもう一度押せ',
    failed: '体を見る部品を\u200b読み込めない。\u200b電波を確認して\u200bもう一度押せ'
  };
  const GENTLE = {
    ...STRICT,
    idle: 'スマホを立てかけて\u200bスタートを押してね',
    ready: '離れて、\u200b横向きに\u200b立ってね。\u200b腕は前に\u200b伸ばしてね',
    denied: 'カメラが使えないと\u200b見てあげられないんだ。\u200bスマホかブラウザの設定で\u200b許可してね',
    noCamera: 'カメラを開けないみたい。\u200bほかのアプリを閉じて\u200bもう一度押してね',
    failed: '体を見る部品を\u200b読み込めないみたい。\u200b電波を確認して\u200bもう一度押してね'
  };
  const FORM = { arms: '腕が下がってる', lean: '体が倒れすぎ', heel: 'かかとが浮いてる', head: '下を向いてる', fast: '下りるのが速い' };
  const text = key => (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const skel = document.getElementById('skel'), meter = document.getElementById('meter'), reviewEl = document.getElementById('review');
  document.querySelector('#situp-how p').textContent = HOW + NOTE;

  // 日ごとの、一番回数の多かったセットの記録: { "2026-12-14": squat-pose.js の summary }
  let days = {};
  try { days = JSON.parse(localStorage.getItem('squat-days')) || {}; } catch (e) {}

  let coach = null, best = 0, shownAt = 0, sum_ = null, verdictUntil = 0, verdict = '';
  function talk(line, urgent) {
    if (!line) return;
    msgEl.textContent = line;
    Voice.say(line, urgent);
  }

  // 体の線と、腰をここまで下ろすという目標の線。届いたら赤くなる
  function drawBody(g, b, at, width) {
    const line = (points, color, w, dash) => {
      g.beginPath();
      points.forEach((p, i) => { const q = at(p); g[i ? 'lineTo' : 'moveTo'](q.x, q.y); });
      g.setLineDash(dash ? [w * 1.6, w * 1.6] : []);
      for (const [ww, c] of [[w * 1.9, 'rgba(11,11,16,0.7)'], [w, color]]) { g.lineWidth = ww; g.strokeStyle = c; g.stroke(); }
    };
    const { shoulder, wrist, hip, knee, ankle, heel, toe, ear } = b.near, YELLOW = '#ffd23e', down = coach.phase === 'down', deep = coach.deep;
    const wrong = name => down && coach.form === name, main = deep ? '#ff4b3e' : '#fff';
    g.lineCap = g.lineJoin = 'round';
    if (coach.started) {
      const y = knee.y - Math.hypot(hip.x - knee.x, hip.y - knee.y) * Math.sin(coach.line * Math.PI / 180), w = b.leg * 0.55;
      line([{ x: knee.x - b.facing * w * 1.5, y }, { x: knee.x + b.facing * w * 0.3, y }], deep ? '#ff4b3e' : YELLOW, width * 0.6, !deep);
    }
    line([shoulder, hip], wrong('lean') ? YELLOW : main, width, wrong('lean'));
    line([hip, knee, ankle], main, width);
    const off = down && b.front === false;
    line([shoulder, wrist], off ? YELLOW : main, width * 0.8, off);
    line([heel, toe], wrong('heel') ? YELLOW : main, width * 0.8, wrong('heel'));
    if (wrong('head')) line([ear, shoulder], YELLOW, width * 0.8, true);
    g.setLineDash([]);
    const q = at(hip);
    g.beginPath(); g.arc(q.x, q.y, width * 1.5, 0, 7); g.fillStyle = '#0b0b10'; g.fill();
    g.beginPath(); g.arc(q.x, q.y, width, 0, 7); g.fillStyle = deep ? '#ff4b3e' : YELLOW; g.fill();
  }
  function show(body, now) {
    const W = skel.clientWidth, H = skel.clientHeight, g = skel.getContext('2d');
    if (skel.width !== W || skel.height !== H) { skel.width = W; skel.height = H; }
    g.clearRect(0, 0, W, H);
    if (body) {
      const vw = cam.video.videoWidth, vh = cam.video.videoHeight, scale = Math.min(W / vw, H / vh); // 映像は切り抜かずに全部見せている
      drawBody(g, body, p => ({ x: W / 2 - (p.x - vw / 2) * scale, y: H / 2 + (p.y - vh / 2) * scale }), 8);
    }
    html.classList.toggle('hold', coach.deep);
    if (now - shownAt < 90) return;
    shownAt = now;
    meter.hidden = !coach.started;
    const [label, value, small] = meter.children, down = coach.phase === 'down', deep = coach.deep, said = !down && now < verdictUntil;
    // 立ち上がった直後は、今の1回の深さを残して見せる
    const p = said ? coach.lastPercent : deep ? 100 : Math.min(99, coach.percent);
    label.textContent = said ? verdict : !body ? '見えない' : deep ? 'そこだ。立て' : down ? body.front === false ? '腕を前に' : 'もっと深く' : '深さ';
    if (Coach.gentle && deep) label.textContent = 'そこ。立ってね';
    value.textContent = p + '%';
    small.textContent = best ? `自己ベスト ${best}回` : '100%で合格';
    meter.dataset.state = said ? (verdict === '合格' ? 'good' : 'bad') : deep ? 'good' : '';
    meter.style.setProperty('--p', p + '%');
  }

  const cam = BodyCam.create({
    text,
    read: SquatPose.read,
    begin(now) {
      best = prevBest; // app.js が、このセットを始める前の一番多い回数を入れている
      sum_ = null;
      verdictUntil = 0;
      coach = SquatPose.makeCoach(best, now, SquatPose.LINE[Coach.gentle ? 'gentle' : 'strict']);
    },
    frame(body, now) {
      if (!coach) return;
      const did = coach.feed(body, now);
      if (did.deep) { beep(1320); if (navigator.vibrate) navigator.vibrate(30); }
      if (did.rep || did.shallow) { verdictUntil = now + 1100; verdict = did.rep ? '合格' : '浅い'; }
      if (did.rep) {
        const before = count;
        rep(); // 音・記録・いつものセリフ
        // 目標や自己ベスト、区切りの回数のセリフは、姿勢の指摘より先に言う
        if (count > before && did.say && !special(count)) talk(Taunts.squat(did.say), true);
      } else if (did.say) {
        if (did.shallow || did.say === 'LOST') beep(330);
        else if (did.say === 'GO') beep(880);
        talk(Taunts.squat(did.say), did.urgent);
      }
      show(body, now);
      if (did.finished) { beep(330); finishBtn.click(); }
    },
    end() {
      if (coach) { sum_ = coach.summary; coach = null; }
      skel.width = skel.width; // 消す
      meter.hidden = true;
      html.classList.remove('hold');
    }
  });
  function special(n) {
    const today = sum(log[fmt(new Date())]);
    return (goal && (today === goal || today === goal - 1)) || (best && n === best + 1) || n % 10 === 0;
  }

  // ===== 振り返り =====
  // 直すところを1つだけ選ぶ。痛みを我慢させることは書かない
  const FIX = {
    arms: '腕が下がった回が{n}回。最初から最後まで、手を肩の高さで前に伸ばしたままにしよう。体が起きて、深く下りやすい。',
    lean: '体が前に倒れすぎた回が{n}回。腕を前に伸ばして、胸を正面の壁に見せるつもりで。',
    heel: 'かかとが浮いた回が{n}回。重心を足の真ん中に置いて、尻をもう少し後ろへ引こう。',
    head: '下を向いた回が{n}回。少し遠くの床を見ると、背中がまっすぐになりやすい。',
    fast: '落ちるように下りた回が{n}回。2秒かけて下りると、太ももに効いて、膝にもやさしい。'
  };
  function advice(d) {
    const [name, n] = Object.entries(d.bad).sort((a, b) => b[1] - a[1])[0] || [];
    if (d.shallow > d.reps) return '足を肩幅より少し広げて、つま先を少し外へ。後ろの椅子に座るつもりで尻を引くと、深くなる。';
    if (n >= 2) return FIX[name].replace('{n}', n);
    if (d.shallow >= 3) return '疲れてくると浅くなる。深い回数だけを数えて、2〜3セットに分けるほうが効く。';
    if (d.reps < 10) return 'まずは10回。深さを守ったまま、1回ずつ増やそう。';
    return '深さも姿勢もいい。次は、2秒かけて下りてみよう。';
  }
  function rows(d) {
    const bad = Object.entries(d.bad).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return [['数えた回数', `${d.reps}回`], ['浅くて数えなかった', `${d.shallow}回`],
      ...(d.mean === null ? [] : [['いつもの深さ（目安）', SquatPose.rankOf(d.mean) + '級'], ['一番深い1回', SquatPose.rankOf(d.deepest) + '級']]),
      ...(bad.length ? bad.map(([k, n]) => [FORM[k], `${n}回`]) : d.reps ? [['姿勢の崩れ', 'なし']] : [])]
      .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  }
  const card = d => `<dl>${rows(d)}</dl><p><b>次はここ</b>${advice(d)}</p>`;

  const growEl = document.getElementById('grow');
  function renderHome() {
    const day = Object.keys(days).sort().pop();
    growEl.hidden = !day;
    if (!day) return;
    const [, m, d] = day.split('-');
    growEl.innerHTML = `<h2>${+m}/${+d}の一番いいセット</h2>${card(days[day])}`;
  }

  return Object.assign(cam, {
    renderHome,
    // セットのあとに見せるもの（写真は撮らない）
    result: {
      offer() {
        if (!sum_ || !(sum_.reps || sum_.shallow)) return;
        const k = fmt(new Date());
        if (sum_.reps && (!days[k] || sum_.reps >= days[k].reps)) {
          days[k] = sum_;
          try { localStorage.setItem('squat-days', JSON.stringify(days)); } catch (e) {}
        }
        reviewEl.hidden = false;
        reviewEl.innerHTML = card(sum_);
        html.classList.add('result');
      },
      clear() { reviewEl.hidden = true; html.classList.remove('result'); }
    }
  });
})();
