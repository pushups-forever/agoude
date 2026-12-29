// 腹筋の「今日の一番ひどい顔」カード。日本語版と英語版で共用。
// 顔の画像は画面のメモリの中にだけ置く。端末にもサーバーにも自動では残さず、本人が保存・シェアを押したときだけ外に出る。
// 次のセットを始める、画面を移る、カードを閉じる、のどれかで消す。
const FaceCard = (() => {
  const en = document.documentElement.lang === 'en';
  const T = en ? {
    open: 'See your worst face', title: "TODAY'S WORST FACE", unit: 'SIT-UPS',
    save: 'Save / Share', next: 'Another face', show: 'Show eyes', hide: 'Hide eyes', close: 'Delete and close',
    note: "Not saved anywhere yet. Close this and it's gone.", failed: "Couldn't save it. Try again.", file: 'worst-face.png'
  } : {
    open: '今日の一番ひどい顔を見る', title: '今日の一番ひどい顔', unit: '回',
    save: '保存・シェア', next: '別の顔', show: '目線を外す', hide: '目線を入れる', close: '消して閉じる',
    note: 'まだどこにも保存していません。閉じると消えます。', failed: '保存できませんでした。もう一度押してください。', file: 'hidoi-kao.png'
  };
  const GENTLE = { open: '今日の一番がんばった顔を見る', title: '今日の一番がんばった顔', file: 'ganbatta-kao.png' };
  const words = key => (Coach.gentle && GENTLE[key]) || T[key];
  const URL_TEXT = 'pushups-forever.github.io/agoude/situp' + (en ? '/en' : '');
  const KEEP = 3;    // 候補として残す枚数
  const SIDE = 480;  // 切り抜いた顔の大きさ

  const openBtn = document.getElementById('showface');
  const box = document.getElementById('facecard');
  const canvas = box.querySelector('canvas');
  const [saveBtn, eyesBtn, nextBtn, closeBtn] = box.querySelectorAll('button');
  const note = box.querySelector('p');
  saveBtn.textContent = T.save;
  nextBtn.textContent = T.next;
  closeBtn.textContent = T.close;

  let shots = [], live = null, index = 0, hideEyes = true, blob = null, drawing = 0;

  // 顔のまわりだけを四角く切り抜く。部屋やほかの人をなるべく写さない
  function grab(shot, video, face) {
    const vw = video.videoWidth, vh = video.videoHeight, b = face.box;
    const side = Math.min(b.width * 1.7, vw, vh);
    const clamp = (v, max) => Math.min(Math.max(v, 0), max);
    const x = clamp(b.originX + b.width / 2 - side / 2, vw - side);
    const y = clamp(b.originY + b.height * 0.42 - side / 2, vh - side);
    const g = shot.image.getContext('2d');
    g.setTransform(-1, 0, 0, 1, SIDE, 0); // 画面で見ていたのと同じ左右反転
    g.drawImage(video, x, y, side, side, 0, 0, SIDE, SIDE);
    shot.eyes = face.eyes.map(p => ({ x: 1 - (p.x * vw - x) / side, y: (p.y * vh - y) / side }));
    shot.top = face.y;
  }

  // 1回数えたとき。上がるまでに時間がかかった回ほど「きつい顔」とみなして、上位だけ残す
  function take(video, face, effort) {
    live = null;
    if (shots.length >= KEEP && effort <= shots[shots.length - 1].effort) return;
    const image = document.createElement('canvas');
    image.width = image.height = SIDE;
    live = { effort, image, eyes: [], top: 1, until: performance.now() + 700 };
    grab(live, video, face);
    shots.push(live);
    shots.sort((a, b) => b.effort - a.effort);
    shots.length = Math.min(shots.length, KEEP);
  }
  // 数えた直後も、もっと上がっている間は撮り直す（一番上がった瞬間の顔にする）
  function follow(video, face) {
    if (!live) return;
    if (performance.now() > live.until) live = null;
    else if (face.y < live.top) grab(live, video, face);
  }

  // 幅に収まるように折り返す。日本語は折り返してよい印、英語は空白で切る
  // 正規表現の後読み (?<=) は使わない。iOS 16.4 より前のSafariではこのファイル全体が読めなくなり、アプリが最初の画面で固まる
  function wrap(g, text, width) {
    const lines = [''];
    for (const part of text.replace(en ? / /g : /[。、]/g, '$&\u200b').split('\u200b')) {
      const last = lines[lines.length - 1];
      if (last && part && g.measureText(last + part).width > width) lines.push('');
      lines[lines.length - 1] += part;
    }
    return lines.map(l => l.trim());
  }

  function draw() {
    const W = canvas.width, H = canvas.height, P = 60, g = canvas.getContext('2d'), shot = shots[index];
    const font = (size, weight = 900) => { g.font = `${weight} ${size}px -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`; };
    g.fillStyle = '#0b0b10';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ff4b3e';
    g.fillRect(0, 0, W, 150);
    g.fillStyle = '#0b0b10';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    font(72);
    g.fillText(words('title'), W / 2, 78);

    const S = 760, x = (W - S) / 2, y = 190;
    g.imageSmoothingQuality = 'high';
    g.drawImage(shot.image, x, y, S, S);
    if (hideEyes) {
      const [a, b] = shot.eyes.map(p => ({ x: x + p.x * S, y: y + p.y * S }));
      const d = Math.max(Math.hypot(b.x - a.x, b.y - a.y), S * 0.2);
      g.save();
      g.beginPath();
      g.rect(x, y, S, S);
      g.clip();
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      g.rotate(Math.atan((b.y - a.y) / (b.x - a.x || 1)));
      g.fillStyle = '#0b0b10';
      g.fillRect(-d * 1.25, -d * 0.36, d * 2.5, d * 0.72);
      g.restore();
    }

    // 回数は写真の角に重ねる
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.font = '230px "Anton Num", Impact, sans-serif';
    const nw = g.measureText(count).width;
    font(en ? 56 : 80);
    const uw = g.measureText(T.unit).width;
    g.fillStyle = '#ff4b3e';
    g.fillRect(P, 780, nw + uw + 80, 250);
    g.fillStyle = '#0b0b10';
    g.fillText(T.unit, P + 50 + nw, 995);
    g.font = '230px "Anton Num", Impact, sans-serif';
    g.fillText(count, P + 32, 998);

    g.fillStyle = '#fff';
    g.textAlign = 'center';
    let size = 64, lines;
    do { font(size); lines = wrap(g, msgEl.textContent, W - P * 2); size -= 6; } while (lines.length > 2 && size > 34);
    lines.forEach((l, i) => g.fillText(l, W / 2, 1145 + (i - (lines.length - 1) / 2) * (size + 20)));
    g.fillStyle = '#b9b9c4';
    font(34, 700);
    g.fillText(URL_TEXT, W / 2, 1300);

    eyesBtn.textContent = hideEyes ? T.show : T.hide;
    nextBtn.hidden = shots.length < 2;
    note.textContent = T.note;
    // シェアの画面はタップの直後にしか開けないので、画像は先に作っておく
    blob = null;
    saveBtn.disabled = true;
    const id = ++drawing;
    canvas.toBlob(b => { if (id === drawing) { blob = b; saveBtn.disabled = !b; } }, 'image/png');
  }

  function clear() {
    drawing++;
    shots = [];
    live = blob = null;
    canvas.width = canvas.width; // 描いた絵も消す
    box.hidden = openBtn.hidden = true;
  }

  openBtn.addEventListener('click', () => {
    index = 0;
    hideEyes = true;
    box.hidden = false;
    draw();
  });
  eyesBtn.addEventListener('click', () => { hideEyes = !hideEyes; draw(); });
  nextBtn.addEventListener('click', () => { index = (index + 1) % shots.length; draw(); });
  closeBtn.addEventListener('click', clear);
  saveBtn.addEventListener('click', async () => {
    if (!blob) return;
    const file = new File([blob], words('file'), { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = words('file');
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
    } catch (e) {
      if (e.name !== 'AbortError') note.textContent = T.failed; // AbortError = 本人がシェアをやめた
    }
  });

  return { take, follow, clear, offer() { openBtn.textContent = words('open'); openBtn.hidden = !shots.length; } };
})();
