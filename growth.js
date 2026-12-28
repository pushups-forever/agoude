// ストレッチの写真の記録。種目ごとに、その日いちばん深く倒れた瞬間の写真を1日1枚残し、「最初」と「今」を並べる。
// 写真はこの端末の中（IndexedDB）にだけ置き、サーバーには送らない。残すかどうかは最初に本人に聞き、いつでも消せる。
// 端末の外に出るのは、本人が保存・シェアを押したときだけ。
const Growth = (() => {
  const W = 480, H = 640;
  const KEEP_KEY = 'stretch-photos'; // '1' = 自動で残す / '0' = 残さない / なし = まだ聞いていない
  const URL_TEXT = 'pushups-forever.github.io/agoude/stretch';
  const $ = id => document.getElementById(id);
  const result = $('result'), home = $('growth'), box = $('facecard');
  const get = () => { try { return localStorage.getItem(KEEP_KEY); } catch (e) { return null; } };
  const setKeep = v => { try { localStorage.setItem(KEEP_KEY, v); } catch (e) {} };
  const date = day => { const [, m, d] = day.split('-'); return `${+m}/${+d}`; };

  // ===== 端末の中の保存場所 =====
  let opening = null;
  function store(mode, work) {
    if (!opening) {
      opening = new Promise((ok, ng) => {
        const req = indexedDB.open('stretch', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('photos', { keyPath: 'id' });
        req.onsuccess = () => ok(req.result);
        req.onerror = () => ng(req.error);
      });
      opening.catch(() => { opening = null; });
    }
    return opening.then(db => new Promise((ok, ng) => {
      const tx = db.transaction('photos', mode);
      const req = work(tx.objectStore('photos'));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = tx.onabort = () => ng(tx.error);
    }));
  }
  const all = move => store('readonly', s => s.getAll()).then(list => list.filter(p => p.move === move)).catch(() => []); // id が「種目 日付」なので日付順

  // ===== 撮る =====
  const taken = {}; // 種目ごとの、今回いちばん深い瞬間 { shot: canvas, … }
  // 画角は毎回同じにする
  function take(video, body, deg, move, drawBody) {
    const vw = video.videoWidth, vh = video.videoHeight, scale = Math.max(W / vw, H / vh);
    const x = (W - vw * scale) / 2, y = (H - vh * scale) / 2;
    const shot = taken[move] ? taken[move].shot : document.createElement('canvas');
    shot.width = W;
    shot.height = H;
    const g = shot.getContext('2d');
    g.setTransform(-1, 0, 0, 1, W, 0); // 画面で見ていたのと同じ左右反転
    g.drawImage(video, x, y, vw * scale, vh * scale);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const at = p => ({ x: W - (p.x * scale + x), y: p.y * scale + y });
    drawBody(g, body, at, 6, { torso: '#ff4b3e', leg: '#fff' });
    const day = fmt(new Date());
    taken[move] = { shot, id: move + ' ' + day, move, day, deg, eyes: body.eyes.map(at).map(p => ({ x: p.x / W, y: p.y / H })) };
  }

  // ===== 並べる =====
  const way = move => Stretch.MOVES[move].ways[Stretch.MOVES[move].photo];
  const figure = (p, name) => `<figure><img src="${p.image}" alt=""><figcaption><span>${name} ${date(p.day)}</span><b>${way(p.move)}に${p.deg}°</b></figcaption></figure>`;
  function verdict(first, now) {
    const diff = now.deg - first.deg, E = Posture.MARGIN.side;
    if (Coach.gentle) return diff >= E ? `最初より${diff}度深く倒れてるよ。すごい` : diff <= -E ? '硬い日もあるよ。また少しずつ伸びよう' : '最初と同じくらい。続けると変わってくるよ';
    return diff >= E ? `最初より${diff}度深い。人間に近づいてきたな` : diff <= -E ? `最初より${-diff}度浅い。体が元に戻ってるぞ` : 'まだほぼ同じ。続ければ線が倒れてくる';
  }

  // セットが終わったとき
  async function offer() {
    Stretch.review();
    if (count) html.classList.add('result');
    const shots = Object.values(taken).map(({ shot, ...p }) => ({ ...p, image: shot.toDataURL('image/jpeg', 0.8) }));
    forget();
    if (!shots.length) return;
    picked = null; // ホームでは新しい写真を見せる
    const lists = await Promise.all(shots.map(p => all(p.move)));
    if (!finished) return; // 待っている間に次へ進んだ
    const firsts = shots.map((p, i) => lists[i].find(old => old.day < p.day));
    result.querySelector('.pairs').innerHTML = shots.map((p, i) => `<div class="pair">${firsts[i] ? figure(firsts[i], '最初') : ''}${figure(p, '今日')}</div>`).join('');
    const text = result.querySelector('p'), [yes, no] = result.querySelectorAll('button');
    const save = async () => {
      const news = shots.filter((p, i) => !lists[i].some(old => old.day === p.day && old.deg >= p.deg)); // 1日1枚。深いほうを残す
      try {
        for (const p of news) await store('readwrite', s => s.put(p));
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        return true;
      } catch (e) { return false; }
    };
    const done = ok => {
      html.classList.remove('asking');
      yes.hidden = no.hidden = true;
      text.innerHTML = !ok ? '写真を残せませんでした。スマホの空き容量を確認してください。'
        : firsts.every(p => !p) ? 'これが1枚目。次からここに並ぶ'
          : shots.map((p, i) => firsts[i] ? (shots.length > 1 ? Stretch.MOVES[p.move].name + '：' : '') + verdict(firsts[i], p) : '').filter(Boolean).join('<br>');
    };
    html.classList.add('result');
    result.hidden = false;
    yes.hidden = no.hidden = get() !== null;
    html.classList.toggle('asking', get() === null);
    if (get() === '1') done(await save());
    else if (get() === '0') text.textContent = '写真は残していません。';
    else {
      text.textContent = '写真を残すと、次から「最初」と「今」を見比べられます。写真はこのスマホの中だけ。いつでも消せます。';
      yes.onclick = async () => { setKeep('1'); done(await save()); };
      no.onclick = () => { setKeep('0'); html.classList.remove('asking'); yes.hidden = no.hidden = true; text.textContent = '写真は残しません。ホームからいつでも変えられます。'; };
    }
  }
  const html = document.documentElement;
  // 撮った写真を消す
  function forget() {
    for (const move in taken) { taken[move].shot.width = 0; delete taken[move]; }
  }
  function clear() {
    forget();
    result.hidden = true;
    Stretch.hideReview();
    result.querySelector('.pairs').innerHTML = '';
    html.classList.remove('result', 'asking');
    closeCard();
  }

  // ===== ホーム =====
  let photos = [], picked = null;
  const [shareBtn, dropBtn, keepBtn, wipeBtn] = home.querySelectorAll('button');
  const strip = home.querySelector('.strip');
  async function renderHome() {
    const move = Stretch.getMove();
    photos = await all(move);
    if (move !== Stretch.getMove()) return; // 待っている間に種目が変わった
    home.querySelector('h2').textContent = `${Stretch.MOVES[move].name}の写真、最初と今`;
    const now = photos.find(p => p.day === picked) || photos.at(-1);
    picked = now ? now.day : null;
    const first = photos[0];
    home.querySelector('.pair').innerHTML = !now ? '' : (now === first ? '' : figure(first, '最初')) + figure(now, now === photos.at(-1) && now.day === fmt(new Date()) ? '今日' : '');
    home.querySelector('p').textContent = !now ? (get() === '0' ? '写真は残さない設定です。' : 'トレーニングすると、一番深く倒れた瞬間の写真がここに並びます。')
      : photos.length === 1 ? 'これが1枚目。次の写真から見比べられる' : now === first ? 'これが最初の写真。下から選ぶと見比べられる' : verdict(first, now);
    strip.innerHTML = photos.length < 2 ? '' : photos.map(p => `<button type="button" data-day="${p.day}" aria-pressed="${p === now}"><img src="${p.image}" alt=""><span>${date(p.day)}</span></button>`).join('');
    const on = strip.querySelector('[aria-pressed="true"]');
    if (on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2;
    shareBtn.hidden = photos.length < 2 || now === first;
    dropBtn.hidden = !now;
    if (now) dropBtn.textContent = `${date(now.day)}の写真を消す`;
    wipeBtn.hidden = !now;
    keepBtn.textContent = get() === '0' ? '写真を残す：OFF' : '写真を残す：ON';
    keepBtn.hidden = get() === null;
    disarm();
  }
  strip.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) { picked = b.dataset.day; renderHome(); }
  });
  keepBtn.addEventListener('click', () => { setKeep(get() === '0' ? '1' : '0'); renderHome(); });
  // 消すと戻せないので、2回押させる
  let armed = null;
  function disarm() { armed = null; wipeBtn.textContent = '前屈も開脚も全部消す'; }
  function confirm(btn, work) {
    btn.addEventListener('click', async () => {
      if (armed !== btn) { await renderHome(); armed = btn; btn.textContent = '本当に消す？ もう一度押す'; return; }
      disarm();
      try { await store('readwrite', work); } catch (e) {}
      picked = null;
      renderHome();
    });
  }
  confirm(dropBtn, s => s.delete(Stretch.getMove() + ' ' + picked));
  confirm(wipeBtn, s => s.clear());

  // ===== シェアする1枚 =====
  const canvas = box.querySelector('canvas'), note = box.querySelector('p');
  const [saveBtn, eyesBtn, , closeBtn] = box.querySelectorAll('button');
  let hideEyes = true, blob = null, drawing = 0;
  const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });

  async function draw() {
    const id = ++drawing;
    const first = photos[0], now = photos.find(p => p.day === picked);
    const images = await Promise.all([load(first.image), load(now.image)]);
    if (id !== drawing) return;
    const g = canvas.getContext('2d'), CW = canvas.width, CH = canvas.height;
    const font = size => { g.font = `900 ${size}px -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`; };
    g.fillStyle = '#0b0b10';
    g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#ff4b3e';
    g.fillRect(0, 0, CW, 150);
    g.fillStyle = '#0b0b10';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    font(60);
    g.fillText(`${Stretch.MOVES[Stretch.getMove()].name}、最初と今`, CW / 2, 78);
    [first, now].forEach((p, i) => {
      const w = 492, h = 656, x = i ? 558 : 30, y = 180;
      g.drawImage(images[i], x, y, w, h);
      if (hideEyes) {
        const [a, b] = p.eyes.map(e => ({ x: x + e.x * w, y: y + e.y * h }));
        const d = Math.max(Math.hypot(b.x - a.x, b.y - a.y), 26);
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
        g.rotate(Math.atan((b.y - a.y) / (b.x - a.x || 1)));
        g.fillStyle = '#0b0b10';
        g.fillRect(-d * 1.25, -d * 0.36, d * 2.5, d * 0.72);
        g.restore();
      }
      g.fillStyle = i ? '#ff4b3e' : '#fff';
      font(44);
      g.fillText(`${i ? '' : '最初 '}${date(p.day)}　${way(p.move)}に${p.deg}°`, x + w / 2, 880);
    });
    const diff = now.deg - first.deg;
    g.fillStyle = '#fff';
    font(48);
    g.fillText(diff >= Posture.MARGIN.side ? '倒せる角度が' : 'まだ硬い', CW / 2, 975);
    g.fillStyle = '#ff4b3e';
    g.font = '210px "Anton Num", Impact, sans-serif';
    const text = String(Math.abs(diff)), nw = g.measureText(text).width;
    font(76);
    const unit = diff >= 0 ? '度 深くなった' : '度 浅くなった', uw = g.measureText(unit).width;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillText(unit, (CW - nw - uw - 24) / 2 + nw + 24, 1215);
    g.font = '210px "Anton Num", Impact, sans-serif';
    g.fillText(text, (CW - nw - uw - 24) / 2, 1218);
    g.textAlign = 'center';
    g.fillStyle = '#b9b9c4';
    font(34);
    g.fillText(URL_TEXT, CW / 2, 1300);
    eyesBtn.textContent = hideEyes ? '目線を外す' : '目線を入れる';
    note.textContent = 'まだどこにも送っていません。シェアするかは自分で選べます。';
    // シェアの画面はタップの直後にしか開けないので、画像は先に作っておく
    blob = null;
    saveBtn.disabled = true;
    canvas.toBlob(b => { if (id === drawing) { blob = b; saveBtn.disabled = !b; } }, 'image/png');
  }
  function closeCard() {
    drawing++;
    blob = null;
    canvas.width = canvas.width;
    box.hidden = true;
  }
  shareBtn.addEventListener('click', () => { hideEyes = true; box.hidden = false; draw(); });
  eyesBtn.addEventListener('click', () => { hideEyes = !hideEyes; draw(); });
  closeBtn.addEventListener('click', closeCard);
  saveBtn.addEventListener('click', async () => {
    if (!blob) return;
    const file = new File([blob], 'stretch.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
    } catch (e) {
      if (e.name !== 'AbortError') note.textContent = '保存できませんでした。もう一度押してください。'; // AbortError = 本人がやめた
    }
  });

  return { take, offer, clear, renderHome };
})();
