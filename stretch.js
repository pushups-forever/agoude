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
  const BOTH_HOW = 'スマホを床に立てかけ、2mくらい（畳1枚分）離れて、横向きに座る。前屈のあと、そのまま正面を向いて開脚。休みも入る。声に合わせるだけ。';
  // 種目。記録と写真は種目ごとに分ける。ways: 記録する方向と呼び名。main: ホームに大きく出す方向 / photo: 写真に残す方向
  const MOVES = {
    zenkutsu: {
      name: '前屈', ways: { front: '前' }, main: ['front'], photo: 'front', guide: '▼ 床に立てかけて 2m離れる ▼',
      how: 'スマホを床に立てかけ、2mくらい（畳1枚分）離れて、横向きに座る。脚は伸ばす。30秒を3回。',
      strict: { ready: '離れて、\u200b横向きに座れ' }, gentle: { ready: '離れて、\u200b横向きに座ってね' }
    },
    kaikyaku: {
      name: '開脚', ways: { front: '前', right: '右', left: '左' }, main: ['right', 'left'], photo: 'right', guide: '▼ 床に立てかけて 2m離れる ▼',
      how: 'スマホを床に立てかけ、2mくらい（畳1枚分）離れて、スマホに向かって脚を開く。声に合わせて、前、右、左に30秒ずつ、2周する。',
      strict: { ready: '離れて、\u200bこっちを向いて\u200b脚を開け' }, gentle: { ready: '離れて、\u200bこっちを向いて\u200b脚を開いてね' }
    }
  };
  // 1回にやる種目。両方なら、スマホを置いたまま前屈から開脚へ続ける
  const COURSES = { both: ['zenkutsu', 'kaikyaku'], zenkutsu: ['zenkutsu'], kaikyaku: ['kaikyaku'] };
  let course = 'both', queue = []; // queue: このあとに続ける種目
  try { if (localStorage.getItem('stretch-course') in COURSES) course = localStorage.getItem('stretch-course'); } catch (e) {}
  let move = COURSES[course][0], view = 'zenkutsu'; // move: 今やっている種目 / view: ホームで見せている種目
  try { if (localStorage.getItem('stretch-move') in MOVES) view = localStorage.getItem('stretch-move'); } catch (e) {}
  const text = key => MOVES[move][Coach.gentle ? 'gentle' : 'strict'][key] || (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const skel = document.getElementById('skel');
  const meter = document.getElementById('meter');

  // 種目ごとに、日ごとの記録: { zenkutsu: { "2026-12-14": { front: 62, …posture.js の summary } }, kaikyaku: {} }
  // 角度はその日の一番深いもの、ほか（膝や反動）はその日最後のセットのもの
  let days = {};
  try { days = JSON.parse(localStorage.getItem('stretch-days')) || {}; } catch (e) {}
  for (const k in MOVES) days[k] = days[k] || {};
  // 開脚の0度は、前の版で「測れなかった」ときにも入っていたので数えない。前屈の角度は、後ろに傾いているとマイナスになる
  const valueOf = (m, d, way) => d[way] == null || (m === 'kaikyaku' && !d[way]) ? null : d[way];
  const bestOf = (m, way) => {
    const list = Object.values(days[m]).map(d => valueOf(m, d, way)).filter(v => v !== null);
    return list.length ? Math.max(...list) : undefined;
  };
  function save(sum) {
    const k = fmt(new Date()), old = days[move][k] || {}, day = { ...sum };
    for (const way in MOVES[move].ways) {
      const list = [sum[way], old[way]].filter(v => v != null);
      day[way] = list.length ? Math.max(...list) : null; // null = まだ数えていない
    }
    days[move][k] = day;
    try { localStorage.setItem('stretch-days', JSON.stringify(days)); } catch (e) {}
  }

  // 最初の日から何度変わったか。開脚は左右の平均で見る（前は推定なので使わない）。測っていなければ null
  function growth(m) {
    const list = Object.keys(days[m]).sort().map(day => {
      const values = MOVES[m].main.map(way => valueOf(m, days[m][day], way));
      return values.includes(null) ? null : { day, deg: Math.round(sum(values) / values.length) };
    }).filter(Boolean);
    if (!list.length) return null;
    const first = list[0], now = list.at(-1), diff = now.deg - first.deg;
    return { first, now, diff, days: list.length, grew: diff >= Posture.MARGIN.side, sank: diff <= -Posture.MARGIN.side };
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
    if (!coach.ready) { meter.hidden = true; return; } // 種目が変わって、座り直しているとき
    if (now - shownAt < 200) return;
    shownAt = now;
    meter.hidden = false;
    const [label, value, small] = meter.children, side = move === 'kaikyaku', name = MOVES[move].ways[coach.step];
    const [round, rounds] = coach.round, top = best[coach.step];
    label.textContent = coach.resting ? '休み' : coach.bent ? `膝が曲がってる　あと${coach.left}秒` : `${name}に倒れる ${round}/${rounds}　あと${coach.left}秒`;
    value.textContent = coach.resting ? coach.left : Math.round(coach.degree || 0) + '°';
    small.textContent = coach.resting ? `次は、${name}に倒れる ${round}/${rounds}` : top !== undefined ? `${side ? name + 'の' : ''}自己ベスト ${top}°` : coach.degree < 0 ? 'まっすぐ座ると0°' : '';
  }

  // parts: 今回やり終えた種目 [{ m, sum }]。種目ごとに、終わったところで記録する
  let parts = [], finished = false, breathAt = 0;
  function openPart(now) {
    best = {};
    for (const way in MOVES[move].ways) best[way] = bestOf(move, way);
    coach = Posture.makeCoach(move, best, now);
  }
  function closePart() {
    const d = coach && coach.summary;
    coach = null;
    if (!d || Object.keys(MOVES[move].ways).every(way => d[way] === null) && !d.hold) return;
    save(d);
    parts.push({ m: move, sum: d });
  }

  const cam = BodyCam.create({
    text,
    begin(now) {
      improved = finished = false;
      breathAt = -Infinity;
      parts = [];
      openPart(now);
    },
    frame(body, now) {
      if (!coach) return;
      const did = coach.feed(body, now);
      showBody(body, now);
      html.classList.toggle('hold', coach.holding && !coach.bent);
      let line = null, urgent = did.urgent;
      if (did.second) {
        rep();
        line = Taunts.stretch(move, 'AT', count);
        if (goal && sum(log[fmt(new Date())]) === goal) line = Taunts.stretch(move, 'GOAL');
        if (now - breathAt < 3500) line = null; // 息の案内は最後まで言わせる
        if (line) urgent = true;
      }
      if (did.say === 'BREATH') breathAt = now;
      if (did.newRecord && !did.done) {
        const deg = Math.round(coach.record);
        improved = improved || deg >= best[coach.step] + 2;
        if (body && coach.step === MOVES[move].photo) Growth.take(cam.video, body, deg, move, drawBody);
      }
      // 膝や順番の指示は、秒数のセリフより先に言う
      if (did.say && !(line && !did.urgent)) line = Taunts.stretch(move, did.say);
      if (did.say === 'ENTER' || /^(SEEN|NEXT_|KNEE_OK|AGAIN|FINAL)/.test(did.say)) beep(880);
      if (/^(KNEE|KNEE_EASY|PAUSE|LOST)$/.test(did.say)) beep(330);
      talk(line, urgent);
      if (!did.finished) return;
      beep(880);
      closePart();
      if (queue.length) {
        move = queue.shift();
        html.dataset.move = move;
        openPart(now);
        talk(Taunts.stretch(move, 'SWITCH'), true);
      } else {
        finished = true;
        finishBtn.click();
      }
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
  const degText = (m, way, v) => m === 'kaikyaku' && v < 3 ? '少しだけ' : `${about(m, way)}${v}°`;
  function reviewRows(d, m) {
    const rows = Object.entries(MOVES[m].ways).map(([way, name]) => {
      const v = valueOf(m, d, way), list = d.sets && d.sets[way] || [];
      return [`${name}に倒れた角度`, v === null ? 'なし' : list.length > 1 ? list.map(x => `${about(m, way)}${x}°`).join(' → ') : degText(m, way, v)];
    });
    if (m === 'kaikyaku' && d.spread) rows.push(['脚の開き（目安）', `約${d.spread}°`]);
    if (m === 'zenkutsu' && d.sit !== null) rows.push(['骨盤の起き方（目安）', d.sit < -20 ? '後ろに傾き気味' : '起きている']);
    rows.push(['膝', d.bent >= 4 ? `${d.bent}秒曲がっていた` : '伸びていた'], ['続けて伸ばせた', `最長${d.hold}秒`]);
    return rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  }
  // 最初の日と今の姿勢を重ねた絵。灰色が最初、赤が今
  function pose(m, first, now) {
    const side = m === 'zenkutsu', x = side ? 34 : 70, y = 92, L = 58, at = (deg, r) => { const a = deg * Math.PI / 180; return [x + r * Math.sin(a), y - r * Math.cos(a)].map(v => v.toFixed(1)); };
    const body = (deg, color) => { const [hx, hy] = at(deg, L + 13); return `<path d="M${x} ${y}L${at(deg, L)}" stroke="${color}" stroke-width="11"/><circle cx="${hx}" cy="${hy}" r="10" fill="${color}"/>`; };
    const arc = Math.abs(now - first) < 3 ? '' : `<path d="M${at(first, 40)}A40 40 0 0 ${now > first ? 1 : 0} ${at(now, 40)}" stroke="#ffd23e" stroke-width="4"/>`;
    return `<svg viewBox="0 0 140 104" fill="none" stroke-linecap="round" aria-hidden="true"><path d="${side ? `M${x} ${y}H130` : `M12 ${y + 4}L${x} ${y}L128 ${y + 4}`}" stroke="#fff" stroke-width="11"/>${first === now ? '' : body(first, '#6b6b78')}${body(now, '#ff4b3e')}${arc}</svg>`;
  }
  const dayText = day => { const [, mm, dd] = day.split('-'); return `${+mm}/${+dd}`; };
  // 「最初より何度柔らかくなったか」。測るたびのずれより小さい差は、伸びたとは書かない
  function hero(m) {
    const g = growth(m);
    if (!g) return '';
    const E = Posture.MARGIN.side, side = m === 'kaikyaku' ? '左右の平均 ' : '';
    const [top, big, tail] = g.days < 2 ? ['ここがスタート', g.now.deg + '°', '']
      : g.grew ? ['最初より', '+' + g.diff + '°', '柔らかくなった'] : g.sank ? ['最初より', '−' + -g.diff + '°', '今日は硬い日'] : ['最初と', 'ほぼ同じ', ''];
    const note = g.days < 2 ? `${E}度以上深くなったら、ここで知らせる` : `${side}${dayText(g.first.day)} ${g.first.deg}° → ${dayText(g.now.day)} ${g.now.deg}°`
      + (g.grew || g.sank ? '' : `<br>測るたびに${E}度くらいずれるので、${E}度を超えたら伸びた証拠`);
    return `<div class="hero${g.grew ? ' grew' : ''}">${pose(m, g.first.deg, g.now.deg)}<div><span>${top}</span><b>${big}</b><span>${tail}</span></div><small>${note}</small></div>`;
  }
  const reviewEl = document.getElementById('review');
  function review() {
    reviewEl.hidden = !parts.length;
    reviewEl.innerHTML = parts.map(({ m, sum }) => `<h2>${MOVES[m].name}</h2>${hero(m)}<dl>${reviewRows(sum, m)}</dl><p><b>次はここ</b>${advice(sum, m)}</p>`).join('');
  }
  // 最後に言う、伸びの一言。最初の日からの伸び → 今日の1セット目からの伸び → 初日 → まだ同じ の順に、言えるものを選ぶ
  function growthLine() {
    const list = parts.map(p => ({ ...p, g: growth(p.m) })).filter(p => p.g);
    if (!list.length) return null;
    const grew = Math.max(...list.map(p => p.g.days > 1 && p.g.grew ? p.g.diff : 0));
    if (grew) return grew > 30 ? Taunts.stretch(move, 'GROW_MAX') : Taunts.stretch(move, 'GROW', grew);
    if (!finished) return null;
    const warmed = Math.max(...list.map(p => Math.min(...MOVES[p.m].main.map(way => { const s = p.sum.sets[way]; return s.length > 1 ? s.at(-1) - s[0] : 0; }))));
    if (warmed >= Posture.MARGIN.side) return Taunts.stretch(move, 'WARMED', Math.min(warmed, 20));
    return Taunts.stretch(move, list.every(p => p.g.days < 2) ? 'FIRST' : 'SAME');
  }

  // ホーム: 種目ごとの最新の角度と、方向ごとの伸び。押すと、下の写真もその種目に変わる
  const depthEl = document.getElementById('depth'), growEl = document.getElementById('grow');
  // 日ごとの角度の線。右端が一番新しい日。最初の日の高さに点線を引く
  function spark(list) {
    const W = 150, H = 44, top = Math.max(...list, 30) + 5, low = Math.min(...list) - 10;
    const x = i => list.length < 2 ? W - 6 : 6 + i * (W - 12) / (list.length - 1), y = v => H - 6 - (v - low) / (top - low) * (H - 12);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M6 ${y(list[0])}H${W - 6}" stroke="#6b6b78" stroke-dasharray="3 4"/><polyline points="${list.map((v, i) => x(i) + ',' + y(v)).join(' ')}" fill="none" stroke="#ff4b3e" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(list.length - 1)}" cy="${y(list.at(-1))}" r="4" fill="#ff4b3e"/></svg>`;
  }
  function renderHome() {
    // 一番伸びた種目を、ホームを開いてすぐ見えるところに出す
    const top = Object.keys(MOVES).map(m => ({ m, g: growth(m) })).filter(x => x.g && x.g.days > 1 && x.g.grew).sort((a, b) => b.g.diff - a.g.diff)[0];
    if (top) taglineEl.innerHTML = `${MOVES[top.m].name}、最初より<b>${top.g.diff}度</b><wbr>柔らかくなった${Coach.gentle ? 'ね' : 'ぞ'}`;
    depthEl.querySelectorAll('button').forEach(b => {
      const m = b.dataset.move, day = days[m][Object.keys(days[m]).sort().at(-1)], ways = MOVES[m].main.filter(w => day && valueOf(m, day, w) !== null), g = growth(m);
      b.setAttribute('aria-pressed', m === view);
      b.innerHTML = `<span>${MOVES[m].name}${m === 'kaikyaku' ? '（横）' : ''}</span><b>${ways.length ? Math.max(...ways.map(w => day[w])) + '°' : 'まだ'}</b><small>${!ways.length ? '測ってない' : g && g.days > 1 && g.grew ? `<em>最初より +${g.diff}°</em>` : 'ベスト ' + Math.max(...ways.map(w => bestOf(m, w))) + '°'}</small>`;
    });
    const list = Object.keys(days[view]).sort(), latest = days[view][list.at(-1)];
    growEl.hidden = !latest;
    depthEl.querySelector('p').hidden = !!latest;
    depthEl.querySelector('p').textContent = '体を倒せた角度。大きいほど柔らかい';
    if (!latest) return;
    const [, m, d] = list.at(-1).split('-');
    growEl.innerHTML = `<h2>${MOVES[view].name}の伸び</h2>${hero(view)}` + Object.entries(MOVES[view].ways).map(([way, name]) => {
      const values = list.map(k => valueOf(view, days[view][k], way)).filter(v => v !== null).slice(-30), diff = values.at(-1) - values[0];
      if (!values.length) return `<div class="way"><span>${name}</span><small>まだ測ってない</small></div>`;
      return `<div class="way" role="img" aria-label="${name}に${values.at(-1)}度。最初は${values[0]}度"><span>${name}</span>${spark(values)}<b>${about(view, way)}${values.at(-1)}°</b><small>${values.length < 2 ? 'これが最初' : `最初${values[0]}°から<br>${Math.abs(diff) < Posture.MARGIN[about(view, way) ? 'guess' : 'side'] ? 'ほぼ同じ' : (diff > 0 ? '+' + diff : diff) + '°'}`}</small></div>`;
    }).join('') + `<h3>${+m}/${+d}の振り返り</h3><dl>${reviewRows(latest, view)}</dl><p><b>次はここ</b>${advice(latest, view)}</p>`;
  }

  // 種目の切り替え。始める前は今回やる種目、ホームは見る種目を選ぶ
  function renderMove() {
    html.dataset.move = move;
    document.getElementById('guide').textContent = MOVES[move].guide;
    document.querySelector('#situp-how p').textContent = (course === 'both' ? BOTH_HOW : MOVES[move].how) + STRICT.note;
    document.querySelectorAll('#move button').forEach(b => b.setAttribute('aria-pressed', b.dataset.course === course));
  }
  function choose() {
    queue = [...COURSES[course]];
    move = queue.shift();
    renderMove();
  }
  document.querySelectorAll('#move button').forEach(b => b.addEventListener('click', () => {
    course = b.dataset.course;
    try { localStorage.setItem('stretch-course', course); } catch (e) {}
    choose();
    if (!setDone()) msgEl.textContent = text('idle'); // セットのあとは、終わりの一言を残す
  }));
  document.querySelectorAll('#depth button').forEach(b => b.addEventListener('click', () => {
    view = b.dataset.move;
    try { localStorage.setItem('stretch-move', view); } catch (e) {}
    renderHome();
    Growth.renderHome();
  }));
  choose();

  // 実機で試すとき（アドレスの最後に ?test を付けたとき）だけ、記録をコピーできるようにする
  if (new URLSearchParams(location.search).has('test')) {
    const s = document.createElement('script');
    s.src = new URL('stretch-test.js?v=1', document.currentScript.src).href;
    document.head.append(s);
  }

  let endTimer = null;
  const start = cam.start;
  return Object.assign(cam, {
    renderHome, MOVES,
    start(onGo) { clearTimeout(endTimer); choose(); return start(onGo); },
    getMove: () => view,
    review,
    hideReview() { clearTimeout(endTimer); reviewEl.hidden = true; },
    // 終わりの一言。少し間をあけて、何度伸びたかを言う
    endLine(count) {
      clearTimeout(endTimer); // コーチを変えると、もう一度呼ばれる
      if (coach) closePart(); // 途中でやめたとき
      const line = count ? growthLine() : null;
      if (line) endTimer = setTimeout(() => talk(line, true), 5000);
      return Taunts.stretch(parts.length ? parts.at(-1).m : move, !count ? 'END_ZERO' : finished ? 'DONE' : improved ? 'END_BEST' : 'END', count);
    }
  });
})();
