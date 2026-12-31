// 腹筋アプリ。日本語版と英語版で共用。
// スマホを膝に挟み、前面カメラに映る顔が上がったら1回と数える。映像はこの端末の中だけで処理し、送信しない。
const Situp = (() => {
  const VENDOR = new URL('vendor/mediapipe/', document.currentScript.src).href;
  const READY_SEC = 5;   // スタートから数え始めるまで。この間に膝に挟んで寝る
  const STALL_MS = 2500; // 映像がこれだけ止まったら、カメラを開き直す
  const REST_MS = 5000;  // 寝たままこの時間たったら煽る
  const NAP_MS = 14000;  // ここまで起きてこなければ、寝落ちを疑う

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

  let detector = null;
  function load() {
    if (!detector) {
      detector = import(VENDOR + 'vision_bundle.mjs').then(m => m.FaceDetector.createFromOptions(
        { wasmLoaderPath: VENDOR + WASM_NAME + '.js', wasmBinaryPath: VENDOR + WASM_NAME + '.wasm' },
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
      eyes: best.keypoints.slice(0, 2)
    };
  }

  function track(mine, det) {
    const startedAt = performance.now();
    const counter = makeCounter(startedAt);
    let frame = -1, frameAt = startedAt, reviving = false, lastRepAt = startedAt, nagAt = startedAt + REST_MS, naps = 0;
    // 着信やほかのアプリなどで映像が止まることがある。セットは続けたまま、カメラを開き直す
    const revive = async () => {
      reviving = true;
      try { await openCamera(mine); } catch (e) { if (run === mine) msgEl.textContent = text('noCamera'); }
      frameAt = performance.now();
      counter.skip(frameAt);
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
      dot.hidden = !face;
      if (face) {
        dot.style.left = face.x * 100 + '%';
        dot.style.top = face.y * 100 + '%';
        if (counter.feed(1 - face.y, now)) {
          rep();
          // 1回目は寝るまでの時間も入るので、きつさ0として扱う
          FaceCard.take(video, face, lastRepAt === startedAt ? 0 : now - lastRepAt);
          lastRepAt = now;
          naps = 0;
          nagAt = now + REST_MS;
          document.documentElement.classList.add('up');
          setTimeout(() => document.documentElement.classList.remove('up'), 350);
        } else {
          FaceCard.follow(video, face);
        }
      } else {
        counter.miss(now);
      }
      line.hidden = counter.line === null;
      if (!line.hidden) line.style.top = (1 - counter.line) * 100 + '%';
      if (now >= nagAt) {
        nagAt = now + REST_MS;
        // 寝ている間は顔が映らないこともあるので、長く見えないときだけ向きを直させる
        const lost = now - counter.seenAt > (lastRepAt === startedAt ? 4000 : 9000);
        // 1回でも数えたあとなら、顔の向きは合っていたはずなので、寝落ちも疑う
        const nap = now - lastRepAt > NAP_MS && (!lost || (lastRepAt !== startedAt && naps % 2 === 0)) ? Taunts.nap(naps) : null;
        if (now - lastRepAt > NAP_MS) naps++;
        msgEl.textContent = counter.fellShort() ? text('short') : nap || (lost ? text('noFace') : Taunts.rest());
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

  return { text, load, start, stop, get preparing() { return !!run && run.preparing; } };
})();
