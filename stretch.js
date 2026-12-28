// ストレッチアプリ（前屈と開脚）。日本語版だけ。カメラは bodycam.js、角度の計算と「いつ何を言うか」は posture.js、写真の記録は growth.js。
// スマホは床に立てかけて、2mほど離れて全身を映す。前屈は横から、開脚は正面から。画面が遠いので、指示は声が中心。
const Stretch = (() => {
  const STRICT = {
    note: '痛くなる手前で止めて、反動をつけずにゆっくり。腰や脚を痛めている人はやめておこう。カメラの映像はこのスマホの中だけで使い、送信しません。',
    idle: 'スマホを立てかけて\u200bスタートを押せ',
    loading: 'カメラを起動中…',
    denied: 'カメラが使えないと\u200b見てやれない。\u200bスマホかブラウザの設定で\u200b許可しろ',
    noCamera: 'カメラを開けない。\u200bほかのアプリを閉じて\u200bもう一度押せ',
    failed: '体を見る部品を\u200b読み込めない。\u200b電波を確認して\u200bもう一度押せ'
  };
  const GENTLE = {
    ...STRICT,
    idle: 'スマホを立てかけて\u200bスタートを押してね',
    denied: 'カメラが使えないと\u200b見てあげられないんだ。\u200bスマホかブラウザの設定で\u200b許可してね',
    noCamera: 'カメラを開けないみたい。\u200bほかのアプリを閉じて\u200bもう一度押してね',
    failed: '体を見る部品を\u200b読み込めないみたい。\u200b電波を確認して\u200bもう一度押してね'
  };
  // 種目。記録と写真は種目ごとに分ける。ways: 記録する方向と呼び名。main: ホームに大きく出す方向 / photo: 写真に残す方向
  const MOVES = {
    zenkutsu: {
      name: '前屈', ways: { front: '前' }, main: ['front'], photo: 'front', guide: '▼ 床に立てかけて 2m離れる ▼',
      how: 'スマホを床に立てかけ、2mくらい（畳1枚分）離れて、横向きに座る。脚は伸ばす。',
      strict: { ready: '離れて、\u200b横向きに座れ' }, gentle: { ready: '離れて、\u200b横向きに座ってね' }
    },
    kaikyaku: {
      name: '開脚', ways: { front: '前', right: '右', left: '左' }, main: ['right', 'left'], photo: 'right', guide: '▼ 床に立てかけて 2m離れる ▼',
      how: 'スマホを床に立てかけ、2mくらい（畳1枚分）離れて、スマホに向かって脚を開く。声に合わせて、前、右、左の順に倒れる。',
      strict: { ready: '離れて、\u200bこっちを向いて\u200b脚を開け' }, gentle: { ready: '離れて、\u200bこっちを向いて\u200b脚を開いてね' }
    }
  };
  let move = 'zenkutsu';
  try { if (localStorage.getItem('stretch-move') in MOVES) move = localStorage.getItem('stretch-move'); } catch (e) {}
  const text = key => MOVES[move][Coach.gentle ? 'gentle' : 'strict'][key] || (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const skel = document.getElementById('skel');
  const meter = document.getElementById('meter');

  // 種目ごとに、日ごとの記録: { zenkutsu: { "2026-12-14": { front: 62, …posture.js の summary } }, kaikyaku: {} }
  // 角度はその日の一番深いもの、ほか（膝や反動）はその日最後のセットのもの
  let days = {};
  try { days = JSON.parse(localStorage.getItem('stretch-days')) || {}; } catch (e) {}
  for (const k in MOVES) days[k] = days[k] || {};
  const bestOf = (m, way) => Math.max(0, ...Object.values(days[m]).map(d => d[way] || 0));
  function save(sum) {
    const k = fmt(new Date()), old = days[move][k] || {}, day = { ...sum };
    for (const way in MOVES[move].ways) day[way] = sum[way] === null && !old[way] ? null : Math.max(sum[way] || 0, old[way] || 0); // null = まだ数えていない
    days[move][k] = day;
    try { localStorage.setItem('stretch-days', JSON.stringify(days)); } catch (e) {}
  }

  let coach = null, best = {}, shownAt = 0, improved = false;
  function talk(line, urgent) {
    if (!line) return;
    msgEl.textContent = line;
    Voice.say(line, urgent);
  }

  // 体の線。数えている間は赤、膝が曲がっているときは曲がった脚だけ黄色の点線
  function drawBody(g, body, at, width, colors) {
    const line = (points, color, dash) => {
      g.beginPath();
      points.forEach((p, i) => { const q = at(p); g[i ? 'lineTo' : 'moveTo'](q.x, q.y); });
      g.setLineDash(dash ? [width * 1.6, width * 1.6] : []);
      for (const [w, c] of [[width * 1.9, 'rgba(11,11,16,0.7)'], [width, color]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    };
    g.lineCap = g.lineJoin = 'round';
    for (const s of [body.l, body.r]) line([s.hip, s.knee, s.ankle], colors.leg, colors.bent);
    line([body.shoulder, body.hip], colors.torso);
    g.setLineDash([]);
  }
  function showBody(body, now) {
    const W = skel.clientWidth, H = skel.clientHeight, g = skel.getContext('2d');
    if (skel.width !== W || skel.height !== H) { skel.width = W; skel.height = H; }
    g.clearRect(0, 0, W, H);
    if (body) {
      const vw = cam.video.videoWidth, vh = cam.video.videoHeight, scale = Math.min(W / vw, H / vh); // 映像は切り抜かずに全部見せている
      drawBody(g, body, p => ({ x: W / 2 - (p.x - vw / 2) * scale, y: H / 2 + (p.y - vh / 2) * scale }), 8,
        { torso: coach.holding ? '#ff4b3e' : '#fff', leg: coach.bent ? '#ffd23e' : '#fff', bent: coach.bent });
    }
    if (!coach.ready || now - shownAt < 200) return;
    shownAt = now;
    meter.hidden = false;
    const [label, value, small] = meter.children, side = move === 'kaikyaku', name = MOVES[move].ways[coach.step];
    label.textContent = coach.bent ? '膝が曲がってる' : side ? `${name}に倒れる　あと${coach.left}秒` : '前に倒れる';
    value.textContent = Math.round(coach.degree || 0) + '°';
    small.textContent = best[coach.step] ? `${side ? name + 'の' : ''}自己ベスト ${best[coach.step]}°` : '';
  }

  const cam = BodyCam.create({
    text,
    begin(now) {
      best = {};
      for (const way in MOVES[move].ways) best[way] = bestOf(move, way);
      improved = false;
      coach = Posture.makeCoach(move, best, now);
    },
    frame(body, now) {
      const did = coach.feed(body, now);
      showBody(body, now);
      html.classList.toggle('hold', coach.holding && !coach.bent);
      let line = null, urgent = did.urgent;
      if (did.second) {
        rep();
        line = Taunts.stretch(move, 'AT', count);
        if (goal && sum(log[fmt(new Date())]) === goal) line = Taunts.stretch(move, 'GOAL');
        if (line) urgent = true;
      }
      if (did.newRecord && !did.done) {
        const deg = Math.round(coach.record);
        improved = improved || (!!best[coach.step] && deg > best[coach.step]);
        if (body && coach.step === MOVES[move].photo) Growth.take(cam.video, body, deg, move, drawBody);
      }
      // 膝や順番の指示は、秒数のセリフより先に言う
      if (did.say && !(line && !did.urgent)) line = Taunts.stretch(move, did.say);
      if (did.say === 'ENTER' || /^(SEEN|NEXT_|KNEE_OK)/.test(did.say)) beep(880);
      if (/^(KNEE|KNEE_EASY|BREAK|LOST)$/.test(did.say)) beep(330);
      talk(line, urgent);
    },
    end() {
      skel.width = skel.width; // 消す
      meter.hidden = true;
      html.classList.remove('hold');
    }
  });

  // ===== 振り返り =====
  // 直すところを1つだけ選ぶ。痛みを我慢させることは書かない
  function advice(d, m) {
    if (d.bent >= 4) return `膝が曲がっていた時間が${d.bent}秒。浅くていいから、膝を伸ばせるところで止めよう。`;
    if (m === 'zenkutsu' && d.sit !== null && d.sit < -20) return '座ったとき、体が後ろに傾いていた。お尻の下に座布団かたたんだタオルを敷くと、骨盤が起きて倒れやすい。';
    if (d.bounces >= 2) return `反動が${d.bounces}回。息を吐きながら、ゆっくり倒れよう。`;
    const gap = d.right && d.left ? d.right - d.left : 0;
    if (Math.abs(gap) >= 8) return `${gap > 0 ? '左' : '右'}が${Math.abs(gap)}度浅い。${gap > 0 ? '左' : '右'}に倒れるときは、息を吐きながらゆっくり。`;
    if (d.hold < 15) return `続けて伸ばせたのは最長${d.hold}秒。深さより、楽なところで長く止まるのが先。`;
    return '膝も動きもいい。毎回同じ場所にスマホを置いて、続けよう。';
  }
  const about = (m, way) => m === 'kaikyaku' && way === 'front' ? '約' : ''; // 正面から見た前への角度は推定
  function reviewRows(d, m) {
    const rows = Object.entries(MOVES[m].ways).map(([way, name]) => [`${name}に倒れた角度`, d[way] === null || d[way] === undefined ? 'なし' : d[way] < 3 ? '少しだけ' : `${about(m, way)}${d[way]}°`]);
    if (m === 'kaikyaku' && d.spread) rows.push(['脚の開き（目安）', `約${d.spread}°`]);
    if (m === 'zenkutsu' && d.sit !== null) rows.push(['骨盤の起き方（目安）', d.sit < -20 ? '後ろに傾き気味' : '起きている']);
    rows.push(['膝', d.bent >= 4 ? `${d.bent}秒曲がっていた` : '伸びていた'], ['続けて伸ばせた', `最長${d.hold}秒`]);
    return rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  }
  const reviewEl = document.getElementById('review');
  function review(count) {
    const d = coach.summary;
    reviewEl.hidden = !count;
    if (!count) return;
    save(d);
    reviewEl.innerHTML = `<dl>${reviewRows(d, move)}</dl><p><b>次はここ</b>${advice(d, move)}</p>`;
  }

  // ホーム: 種目ごとの最新の角度と、方向ごとの伸び。押すと、下の写真もその種目に変わる
  const depthEl = document.getElementById('depth'), growEl = document.getElementById('grow');
  // 日ごとの角度の線。右端が一番新しい日。最初の日の高さに点線を引く
  function spark(list) {
    const W = 150, H = 44, top = Math.max(...list, 30) + 5, low = Math.max(0, Math.min(...list) - 10);
    const x = i => list.length < 2 ? W - 6 : 6 + i * (W - 12) / (list.length - 1), y = v => H - 6 - (v - low) / (top - low) * (H - 12);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M6 ${y(list[0])}H${W - 6}" stroke="#6b6b78" stroke-dasharray="3 4"/><polyline points="${list.map((v, i) => x(i) + ',' + y(v)).join(' ')}" fill="none" stroke="#ff4b3e" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(list.length - 1)}" cy="${y(list.at(-1))}" r="4" fill="#ff4b3e"/></svg>`;
  }
  function renderHome() {
    depthEl.querySelectorAll('button').forEach(b => {
      const m = b.dataset.move, day = days[m][Object.keys(days[m]).sort().at(-1)], ways = MOVES[m].main.filter(w => day && day[w] != null);
      b.setAttribute('aria-pressed', m === move);
      b.innerHTML = `<span>${MOVES[m].name}${m === 'kaikyaku' ? '（横）' : ''}</span><b>${ways.length ? Math.max(...ways.map(w => day[w])) + '°' : 'まだ'}</b><small>${ways.length ? 'ベスト ' + Math.max(...ways.map(w => bestOf(m, w))) + '°' : '測ってない'}</small>`;
    });
    const list = Object.keys(days[move]).sort(), latest = days[move][list.at(-1)];
    growEl.hidden = !latest;
    depthEl.querySelector('p').hidden = !!latest;
    depthEl.querySelector('p').textContent = '体を倒せた角度。大きいほど柔らかい';
    if (!latest) return;
    const [, m, d] = list.at(-1).split('-');
    growEl.innerHTML = `<h2>${MOVES[move].name}の伸び</h2>` + Object.entries(MOVES[move].ways).map(([way, name]) => {
      const values = list.map(k => days[move][k][way]).filter(v => v != null).slice(-30), diff = values.at(-1) - values[0];
      if (!values.length) return `<div class="way"><span>${name}</span><small>まだ測ってない</small></div>`;
      return `<div class="way" role="img" aria-label="${name}に${values.at(-1)}度。最初は${values[0]}度"><span>${name}</span>${spark(values)}<b>${about(move, way)}${values.at(-1)}°</b><small>${values.length < 2 ? 'これが最初' : `最初${values[0]}°から<br>${diff > 0 ? '+' + diff : diff}°`}</small></div>`;
    }).join('') + `<h3>${+m}/${+d}の振り返り</h3><dl>${reviewRows(latest, move)}</dl><p><b>次はここ</b>${advice(latest, move)}</p>`;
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
    renderHome, MOVES,
    getMove: () => move,
    review, hideReview: () => { reviewEl.hidden = true; },
    endLine: count => Taunts.stretch(move, !count ? 'END_ZERO' : improved ? 'END_BEST' : 'END', count)
  });
})();
