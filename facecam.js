// 前面カメラで顔を追う部分。今はストレッチアプリだけが使う（腹筋アプリは situp.js の中に同じ仕組みを持っている）。映像はこの端末の中だけで処理し、送信しない。
// text(名前): 画面と声の文 / readySec: スタートから数え始めるまでの秒数
// begin(now): 数え始めるとき / frame(face, now): 新しい映像が来るたび（顔が映っていなければ null） / end(): 止めたとき
const FaceCam = (() => {
  const VENDOR = new URL('vendor/mediapipe/', document.currentScript.src).href;
  const STALL_MS = 2500; // 映像がこれだけ止まったら、カメラを開き直す
  const video = document.getElementById('cam');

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

  function create({ text, readySec, begin, frame: onFrame, end }) {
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
        w: box.width * scale,
        x: 0.5 - (box.originX + box.width / 2 - vw / 2) * scale / W,
        y: 0.5 + (box.originY + box.height / 2 - vh / 2) * scale / H,
        box,
        eyes: best.keypoints.slice(0, 2)
      };
    }

    function track(mine, det) {
      let frame = -1, frameAt = performance.now(), reviving = false;
      begin(frameAt);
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
        onFrame(face, now);
      };
      step();
    }

    // スタートのタップの中で呼ぶ（カメラの許可を出すため）。準備ができたら onGo を呼んで数え始める
    async function start(onGo) {
      const mine = run = { preparing: true };
      document.documentElement.classList.add('running', 'camera');
      end();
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
        for (let s = readySec; s > 0; s--) {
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
      end();
      document.documentElement.classList.remove('running', 'camera');
    }

    // 画面を離れたらカメラを止め、戻ったら開き直す
    document.addEventListener('visibilitychange', () => {
      if (!run) return;
      if (document.visibilityState !== 'visible') { closeCamera(); return; }
      if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(() => {}); // iPhoneは中断後 'interrupted' になる
      if (!stream) { const mine = run; openCamera(mine).catch(() => { if (run === mine) msgEl.textContent = text('noCamera'); }); }
    });

    return { text, load, start, stop, video, get preparing() { return !!run && run.preparing; } };
  }
  return { create };
})();
