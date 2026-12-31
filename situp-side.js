// 腹筋アプリの「横に置く」。日本語版だけ。スマホを体の真横に立てかけ、起き上がった角度で数える。
// カメラは bodycam.js、数え方と「いつ何を言うか」は situp-pose.js。
// 「膝に挟む」（situp.js）と切り替えられ、app.js からは、今選ばれている方がこの SitupSide を通して見える。
const SitupSide = (() => {
  const STRICT = {
    idle: 'スマホを横に置いて\u200bスタートを押せ',
    ready: 'スマホを横に置いて、\u200b寝ろ。\u200b膝は立てろ',
    loading: 'カメラを起動中…',
    denied: 'カメラが使えないと\u200b数えられない。\u200bスマホかブラウザの設定で\u200b許可しろ',
    noCamera: 'カメラを開けない。\u200bほかのアプリを閉じて\u200bもう一度押せ',
    failed: '体を見る部品を\u200b読み込めない。\u200b電波を確認して\u200bもう一度押せ'
  };
  const GENTLE = {
    ...STRICT,
    idle: 'スマホを横に置いて\u200bスタートを押してね',
    ready: 'スマホを横に置いて、\u200bゆっくり寝てね。\u200b膝は立ててね',
    denied: 'カメラが使えないと\u200b数えられないんだ。\u200bスマホかブラウザの設定で\u200b許可してね',
    noCamera: 'カメラを開けないみたい。\u200bほかのアプリを閉じて\u200bもう一度押してね',
    failed: '体を見る部品を\u200b読み込めないみたい。\u200b電波を確認して\u200bもう一度押してね'
  };
  const HOW = 'スマホを横向きで、体の真横に立てかける。1.5〜2m離して、頭から膝まで映す。起き上がって「ピッ」で1回。';
  const NOTE = '腰が痛いときはやめよう。カメラの映像は送信しません。';
  const text = key => (Coach.gentle ? GENTLE : STRICT)[key];
  const html = document.documentElement;
  const skel = document.getElementById('skel'), meter = document.getElementById('meter'), reviewEl = document.getElementById('review');
  const howEl = document.querySelector('#situp-how p'), kneeHow = howEl.textContent; // 膝に挟むときの文は situp.js が入れている

  let coach = null, best = 0, high = 0, shownAt = 0, sum_ = null, verdictUntil = 0;
  function talk(line, urgent) {
    if (!line) return;
    msgEl.textContent = line;
    Voice.say(line, urgent);
  }

  // 体の線と、ここまで起きるという目標の線。届いたら赤くなる
  function drawBody(g, b, at, w) {
    const RED = '#ff4b3e', YELLOW = '#ffd23e', up = coach.up;
    const line = (points, color, dash) => {
      g.beginPath();
      points.forEach((p, i) => { const q = at(p); g[i ? 'lineTo' : 'moveTo'](q.x, q.y); });
      g.setLineDash(dash ? [w * 1.6, w * 1.6] : []);
      for (const [ww, c] of [[w * 1.9, 'rgba(11,11,16,0.7)'], [w, color]]) { g.lineWidth = ww; g.strokeStyle = c; g.stroke(); }
    };
    g.lineCap = g.lineJoin = 'round';
    if (coach.started) {
      const a = (coach.line + coach.flat) * Math.PI / 180, r = b.torso * 1.25;
      line([b.H, { x: b.H.x - coach.side * Math.cos(a) * r, y: b.H.y - Math.sin(a) * r }], up ? RED : YELLOW, !up);
    }
    line([b.H, b.near.knee, b.near.ankle], '#fff');
    line([b.S, b.H], up ? RED : '#fff');
    g.setLineDash([]);
    const q = at(b.S);
    g.beginPath(); g.arc(q.x, q.y, w * 1.5, 0, 7); g.fillStyle = '#0b0b10'; g.fill();
    g.beginPath(); g.arc(q.x, q.y, w, 0, 7); g.fillStyle = up ? RED : YELLOW; g.fill();
  }
  function show(body, now) {
    const W = skel.clientWidth, H = skel.clientHeight, g = skel.getContext('2d');
    if (skel.width !== W || skel.height !== H) { skel.width = W; skel.height = H; }
    g.clearRect(0, 0, W, H);
    if (body && body.near.seen > 0.3) {
      const vw = cam.video.videoWidth, vh = cam.video.videoHeight, scale = Math.min(W / vw, H / vh); // 映像は切り抜かずに全部見せている
      drawBody(g, body, p => ({ x: W / 2 - (p.x - vw / 2) * scale, y: H / 2 + (p.y - vh / 2) * scale }), 8);
    }
    html.classList.toggle('hold', coach.up);
    if (now - shownAt < 90) return;
    shownAt = now;
    meter.hidden = !coach.started;
    const [label, value, small] = meter.children, up = coach.up, short = !up && now < verdictUntil, kind = Coach.gentle;
    const p = short ? high : up ? 100 : Math.min(99, coach.percent);
    label.textContent = short ? '足りない' : !body || !body.whole ? '見えない' : up ? kind ? 'できた。寝てね' : '1回。寝ろ' : p > 30 ? 'もっと上' : kind ? '起きてみよう' : '起きろ';
    value.textContent = p + '%';
    small.textContent = best ? `自己ベスト ${best}回` : '100%で1回';
    meter.dataset.state = short ? 'bad' : up ? 'good' : '';
    meter.style.setProperty('--p', p + '%');
  }

  const cam = BodyCam.create({
    text,
    read: SitupPose.read,
    begin(now) {
      best = prevBest; // app.js が、このセットを始める前の一番多い回数を入れている
      sum_ = null;
      high = verdictUntil = 0;
      coach = SitupPose.makeCoach(best, now, SitupPose.LINE[Coach.gentle ? 'gentle' : 'strict']);
    },
    frame(body, now) {
      if (!coach) return;
      const did = coach.feed(body, now);
      if (now >= verdictUntil) high = did.rep ? 0 : Math.min(99, Math.max(high, coach.percent));
      if (did.shallow) verdictUntil = now + 1100;
      if (did.rep) rep(); // 音・記録・いつものセリフ
      else if (did.say) {
        beep(did.say === 'GO' ? 880 : 330);
        const n = ['NAP', 'SNORE'].indexOf(did.say);
        talk(n >= 0 ? Taunts.nap(n) : did.say === 'REST' ? Taunts.rest() : Taunts.situp(did.say), did.urgent);
      }
      show(body, now);
      if (now >= verdictUntil && coach.percent < 15) high = 0;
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
  function advice(d) {
    if (d.shallow > d.reps) return '腕を胸の前で組んで、へそを見ながら、息を吐いて起きよう。足が浮くなら、ソファーの下につま先を入れると起きやすい。';
    if (d.shallow >= 3) return '疲れてくると浅くなる。しっかり起きた回数だけを数えて、2〜3セットに分けるほうが効く。';
    if (d.reps < 10) return 'まずは10回。ゆっくりでいいから、1回ずつ増やそう。';
    return 'いい起き上がりだ。次は、2秒かけて下りてみよう。下りるときも腹に効く。';
  }
  const card = d => '<dl>' + [['数えた回数', `${d.reps}回`], ['足りなくて数えなかった', `${d.shallow}回`]]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('') + `</dl><p><b>次はここ</b>${advice(d)}</p>`;
  const review = {
    offer() {
      if (!sum_ || !(sum_.reps || sum_.shallow)) return;
      reviewEl.hidden = false;
      reviewEl.innerHTML = card(sum_);
      html.classList.add('result');
    },
    clear() { reviewEl.hidden = true; html.classList.remove('result'); }
  };

  // ===== 置き方を選ぶ =====
  const KEY = 'situp-place', buttons = document.querySelectorAll('#place button');
  let side = true;
  try { side = localStorage.getItem(KEY) !== 'knee'; } catch (e) {}
  const now = () => side ? cam : Situp;
  function render() {
    html.classList.toggle('side', side);
    Taunts.side = side;
    howEl.textContent = side ? HOW + NOTE : kneeHow;
    buttons.forEach(b => b.setAttribute('aria-pressed', (b.dataset.place === 'side') === side));
  }
  buttons.forEach(b => b.addEventListener('click', () => {
    side = b.dataset.place === 'side';
    try { localStorage.setItem(KEY, side ? 'side' : 'knee'); } catch (e) {}
    render();
    if (!setDone()) msgEl.textContent = text_('idle'); // セットのあとは、終わりの一言を残す
    preload();
  }));
  render();

  const text_ = key => now().text(key);
  return {
    text: text_,
    load: () => now().load(),
    start: onGo => now().start(onGo),
    stop: () => now().stop(),
    get preparing() { return now().preparing; },
    result: {
      offer() { (side ? review : FaceCard).offer(); },
      clear() { review.clear(); FaceCard.clear(); }
    }
  };
})();
