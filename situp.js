// 腹筋アプリ。日本語版と英語版で共用。
// スマホを膝に挟み、前面カメラに映る顔が上がったら1回と数える。映像はこの端末の中だけで処理し、送信しない。
const Situp = (() => {
  const VENDOR = new URL('vendor/mediapipe/', document.currentScript.src).href;
  const READY_SEC = 5;   // スタートから数え始めるまで。この間に膝に挟んで寝る
  const RISE = 0.28;     // 顔が画面の高さのこれだけ上がったら1回。大きいほど赤い線が高くなる
  const FALL = 0.18;     // 数えたあと、これだけ下がったら次へ
  const NEARER = 1.15;   // 起き上がると顔はスマホに近づく。寝ているときの、これ倍より大きく映ったら本当に起きた
  const NEAR = 0.27;     // 寝た顔を見ていないときの目安。顔の幅が映像の幅のこれ以上なら、起きた顔とみなす
  const GONE_MS = 1000;  // 顔がこれだけ続けて映らなかったら、寝たのかもしれない（寝ると顔が映らない人が多い）
  const FELL_MS = 600;   // 下がっている途中で消えたなら、これだけでよい
  const STALL_MS = 2500; // 映像がこれだけ止まったら、カメラを開き直す
  const REST_MS = 5000;  // 寝たままこの時間たったら煽る

  const STRICT = document.documentElement.lang === 'en' ? {
    idle: 'Hit Start. You get 5 seconds to lie down.',
    note: 'Your camera tracks your face to count reps. Video never leaves this phone, and nothing is saved unless you save it.',
    loading: 'Starting the camera...',
    ready: 'Phone between your knees. Lie down.',
    go: 'Get your face over the line!',
    short: 'Higher.',
    noFace: "Can't see your face. Tilt the phone toward it.",
    denied: "The camera is blocked. No camera, no counting. Allow it for this site in your phone or browser settings.",
    noCamera: "Can't open the camera. Close other apps using it and try again.",
    failed: "Face tracking didn't load. Check your connection and try again."
  } : {
    idle: 'スタートを押したら\u200b5秒で寝ろ',
    note: 'カメラで顔の動きを見て数えます。映像はこのスマホの中だけで使い、送信しません。画像が残るのは、自分で保存したときだけです。',
    loading: 'カメラを起動中…',
    ready: '膝に挟んで、\u200b寝ろ',
    go: '顔を線の上まで\u200b上げろ',
    short: 'もっと上がれ',
    noFace: '顔が映ってないぞ。\u200bスマホを顔に向けろ',
    denied: 'カメラが使えないと\u200b数えられない。\u200bスマホかブラウザの設定で\u200b許可しろ',
    noCamera: 'カメラを開けない。\u200bほかのアプリを閉じて\u200bもう一度押せ',
    failed: '顔検出を読み込めない。\u200b電波を確認して\u200bもう一度押せ'
  };

  const GENTLE = {
    ...STRICT,
    idle: 'スタートを押したら\u200b5秒で寝てね',
    ready: '膝に挟んで、\u200bゆっくり寝てね',
    go: '顔を線の上まで\u200b上げてみよう',
    short: 'あとちょっとで\u200b線に届くよ',
    noFace: '顔が見えないよ。\u200bスマホを顔に向けてね',
    denied: 'カメラが使えないと\u200b数えられないんだ。\u200bスマホかブラウザの設定で\u200b許可してね',
    noCamera: 'カメラを開けないみたい。\u200bほかのアプリを閉じて\u200bもう一度押してね',
    failed: '顔検出を読み込めないみたい。\u200b電波を確認して\u200bもう一度押してね'
  };
  const text = key => (Coach.gentle ? GENTLE : STRICT)[key];

  document.querySelector('#situp-how p').textContent = STRICT.note;
  const video = document.getElementById('cam');
  const line = document.getElementById('camline');
  const dot = document.getElementById('camdot');

  // 顔の高さ（0 = 画面の下端、1 = 上端）と、顔の大きさ（映像の幅を1とした幅）から回数を数える。
  // 決まった高さではなく「一番下からどれだけ上がったか」で見るので、スマホの傾きが人によって違っても数えられる。
  // 高さだけだと、膝が揺れたり、顔を見失って見つけ直したりしただけで数えてしまうので、顔が近づいたことも確かめる
  function makeCounter(startedAt) {
    let armed = true;            // 次の1回を待っているか
    let low = null, small = 0;   // 待っている間の、一番低い位置と一番小さい顔
    let peak = 1, big = 0;       // 前の回で届いた高さと、そのときの顔の大きさ（big が 0 = まだ1回も数えていない）
    let gone = false, unseen = false; // 今見失っているか / 最後に数えてから、寝たと思えるほど見失ったことがあるか
    let segLow = 0, segHigh = 0, segSmall = 0, segBig = 0; // 続けて見えている間の範囲
    let raws = [], h = 0, size = 0, over = 0, top = 0, seenAt = startedAt;

    // 線の高さ。前の回で届いた高さより上には置かない。寝た顔を見ていないときは、寝た位置を低めに見積もる
    const goal = () => Math.min((unseen ? Math.min(low ?? 1, 0.3) : low) + RISE, peak - 0.06, 0.85);
    // 見えている間に、本当に起き上がったか
    const rose = (up, nearer) => segHigh - segLow >= up && segBig >= segSmall * nearer;
    // 起き上がった顔の大きさか
    const near = () => size >= small * NEARER && h - low >= 0.12 || unseen && (size >= (big ? big * 0.8 : NEAR) || rose(0.07, NEARER));
    return {
      get line() { return armed && (unseen || low !== null) ? goal() : null; },
      get seenAt() { return seenAt; },
      // 前に聞かれてから、上がったのに線まで届かなかったか
      fellShort() { const yes = armed && low !== null && top - low >= 0.15; top = 0; return yes; },
      // カメラが止まっていた間は、顔を見失ったことにしない
      skip(now) { seenAt = now; },
      // 顔が映っていないコマでも毎回呼ぶ
      tick(now) {
        const away = now - seenAt;
        if (gone || away < FELL_MS || (away < GONE_MS && !(low === null || segHigh - h >= 0.05))) return;
        gone = unseen = true;
        over = 0;
        // 起き上がったのに届かないまま寝たなら、次はその高さで届くように線を下げる
        if (armed && low !== null && segHigh >= 0.4 && rose(0.05, 1.06)) peak = Math.min(peak, segHigh);
        // 数えたあとに見失ったら、寝た顔は次に見えたところから測り直す
        if (!armed) { armed = true; low = null; }
      },
      // 1回と数えるときだけ true を返す
      feed(raw, now, width) {
        // 服や壁を一瞬だけ顔と間違えても引っぱられないように、直前0.25秒（少なくとも3コマ）の真ん中を使う
        if (now - seenAt > 500) raws = [];
        raws.push([raw, width, now]);
        while (raws.length > 3 && raws[0][2] < now - 250) raws.shift();
        seenAt = now;
        if (raws.length < 3) return false;
        const mid = i => raws.map(r => r[i]).sort((a, b) => a - b)[raws.length >> 1];
        h = mid(0);
        size = mid(1);
        if (gone || !segBig) { segLow = segHigh = h; segSmall = segBig = size; gone = false; }
        segLow = Math.min(segLow, h);
        segHigh = Math.max(segHigh, h);
        segSmall = Math.min(segSmall, size);
        segBig = Math.max(segBig, size);
        if (!armed) {
          peak = Math.max(peak, h);
          big = Math.max(big, size);
          if (h <= peak - FALL) { armed = true; low = h; small = size; over = 0; }
          return false;
        }
        if (low === null) { low = h; small = size; }
        low = Math.min(low, h);
        small = Math.min(small, size);
        top = Math.max(top, h);
        over = h >= goal() && near() ? over + 1 : 0;
        if (over < 2) return false;
        armed = unseen = false;
        over = top = 0;
        peak = segLow = segHigh = h;
        big = segSmall = segBig = size;
        return true;
      }
    };
  }

  let detector = null;
  function load() {
    if (!detector) {
      detector = import(VENDOR + 'vision_bundle.mjs').then(m => m.FaceDetector.createFromOptions(
        { wasmLoaderPath: VENDOR + 'vision_wasm_internal.js', wasmBinaryPath: VENDOR + 'vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetPath: VENDOR + 'blaze_face_short_range.tflite', delegate: 'CPU' }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 }
      ));
      detector.catch(() => { detector = null; }); // 次に押したときに読み直す
    }
    return detector;
  }

  // run: 今動いている1セット。止めたら null。待っている間に止められた処理は、run が変わったことで気づく
  let run = null, stream = null;

  function closeCamera() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    video.srcObject = null;
  }
  async function openCamera(mine) {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
    if (run !== mine || document.visibilityState !== 'visible') { s.getTracks().forEach(t => t.stop()); return; }
    closeCamera();
    stream = s;
    video.srcObject = s;
    await video.play().catch(() => {});
  }

  // 一番大きく映っている顔の中心を、画面の左上を 0、右下を 1 とした位置で返す（映像は画面いっぱいに切り抜き、左右反転）
  function findFace(det, now) {
    const vw = video.videoWidth, vh = video.videoHeight;
    let best = null;
    for (const d of det.detectForVideo(video, now).detections) if (!best || d.boundingBox.width > best.boundingBox.width) best = d;
    if (!best) return null;
    const box = best.boundingBox;
    const W = video.clientWidth, H = video.clientHeight, scale = Math.max(W / vw, H / vh);
    return {
      x: 0.5 - (box.originX + box.width / 2 - vw / 2) * scale / W,
      y: 0.5 + (box.originY + box.height / 2 - vh / 2) * scale / H,
      box,
      size: box.width / Math.min(vw, vh),
      eyes: best.keypoints.slice(0, 2)
    };
  }

  function track(mine, det) {
    const startedAt = performance.now();
    const counter = makeCounter(startedAt);
    let frame = -1, frameAt = startedAt, reviving = false, lastRepAt = startedAt, nagAt = startedAt + REST_MS;
    // 着信やほかのアプリなどで映像が止まることがある。セットは続けたまま、カメラを開き直す
    const revive = async () => {
      reviving = true;
      try { await openCamera(mine); } catch (e) { if (run === mine) msgEl.textContent = text('noCamera'); }
      frameAt = performance.now();
      reviving = false;
    };
    const step = () => {
      if (run !== mine) return;
      requestAnimationFrame(step);
      const now = performance.now();
      // カメラが切られても currentTime は進むことがあるので、カメラ自体の状態も見る
      const cam = stream && stream.getVideoTracks()[0];
      if (!cam || cam.readyState === 'ended' || cam.muted || !video.videoWidth || video.readyState < 2 || video.currentTime === frame) {
        if (now - frameAt > STALL_MS && !reviving && document.visibilityState === 'visible') revive();
        return;
      }
      frame = video.currentTime;
      if (now - frameAt > 1000) counter.skip(now);
      frameAt = now;
      if (!det) return;
      let face;
      try {
        face = findFace(det, now);
      } catch (e) { // 顔検出は一度失敗すると失敗し続けるので、作り直す
        det = detector = null;
        load().then(d => { det = d; }, () => { if (run === mine) msgEl.textContent = text('failed'); });
        return;
      }
      counter.tick(now);
      dot.hidden = !face;
      if (face) {
        dot.style.left = face.x * 100 + '%';
        dot.style.top = face.y * 100 + '%';
        if (counter.feed(1 - face.y, now, face.size)) {
          rep();
          // 1回目は寝るまでの時間も入るので、きつさ0として扱う
          FaceCard.take(video, face, lastRepAt === startedAt ? 0 : now - lastRepAt);
          lastRepAt = now;
          nagAt = now + REST_MS;
          document.documentElement.classList.add('up');
          setTimeout(() => document.documentElement.classList.remove('up'), 350);
        } else {
          FaceCard.follow(video, face);
        }
      }
      line.hidden = counter.line === null;
      if (!line.hidden) line.style.top = (1 - counter.line) * 100 + '%';
      if (now >= nagAt) {
        nagAt = now + REST_MS;
        // 寝ている間は顔が映らないこともあるので、長く見えないときだけ向きを直させる
        const lost = now - counter.seenAt > (lastRepAt === startedAt ? 4000 : 9000);
        msgEl.textContent = counter.fellShort() ? text('short') : lost ? text('noFace') : Taunts.rest();
        beep(330);
        Voice.say(msgEl.textContent);
      }
    };
    step();
  }

  // スタートのタップの中で呼ぶ（カメラの許可を出すため）。準備ができたら onGo を呼んで数え始める
  async function start(onGo) {
    const mine = run = { preparing: true };
    document.documentElement.classList.add('running', 'camera');
    line.hidden = dot.hidden = true;
    startBtn.style.display = afterEl.style.display = 'none';
    finishBtn.style.display = 'block';
    countEl.textContent = '';
    msgEl.textContent = text('loading');
    Voice.say(text('ready'), true);
    keepAwake(); // 寝て準備している間に画面が消えると、カメラも止まる
    const loading = load();
    loading.catch(() => {}); // カメラ側が先に失敗しても、未処理のエラーにしない
    let failText = text('noCamera');
    try {
      if (!navigator.mediaDevices) throw new Error('no camera');
      await openCamera(mine);
      failText = text('failed');
      const det = await loading;
      if (run !== mine) return;
      msgEl.textContent = text('ready');
      for (let s = READY_SEC; s > 0; s--) {
        countEl.textContent = s;
        beep(440);
        await new Promise(r => setTimeout(r, 1000));
        if (run !== mine) return;
      }
      mine.preparing = false;
      onGo();
      msgEl.textContent = text('go');
      track(mine, det);
    } catch (e) {
      if (run !== mine) return;
      stop();
      resetTrain(e.name === 'NotAllowedError' ? text('denied') : failText);
    }
  }

  function stop() {
    run = null;
    closeCamera();
    line.hidden = dot.hidden = true;
    document.documentElement.classList.remove('running', 'camera', 'up');
  }

  // 画面を離れたらカメラを止め、戻ったら開き直す
  document.addEventListener('visibilitychange', () => {
    if (!run) return;
    if (document.visibilityState !== 'visible') { closeCamera(); return; }
    if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(() => {}); // iPhoneは中断後 'interrupted' になる
    if (!stream) { const mine = run; openCamera(mine).catch(() => { if (run === mine) msgEl.textContent = text('noCamera'); }); }
  });

  return { text, load, start, stop, makeCounter, get preparing() { return !!run && run.preparing; } };
})();
