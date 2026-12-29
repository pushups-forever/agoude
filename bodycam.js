// 前面カメラで全身の関節を追う部分。ストレッチとプランクのアプリが使う。映像はこの端末の中だけで処理し、送信しない。
// text(名前): 画面と声の文 / begin(now): カメラが動き始めたとき / frame(body, now): 体を調べ終わるたび（映っていなければ null）/ read: 関節から体の形を作る関数（なければ posture.js の read） / end(): 止めたとき
const BodyCam = (() => {
  const VENDOR = new URL('vendor/mediapipe/', document.currentScript.src).href;
  const STALL_MS = 2500; // 映像がこれだけ止まったら、カメラを開き直す
  const video = document.getElementById('cam');

  let detector = null;
  function load() {
    if (!detector) {
      detector = import(VENDOR + 'vision_bundle.mjs').then(m => m.PoseLandmarker.createFromOptions(
        { wasmLoaderPath: VENDOR + WASM_NAME + '.js', wasmBinaryPath: VENDOR + WASM_NAME + '.wasm' },
        { baseOptions: { modelAssetPath: VENDOR + 'pose_landmarker_full.task', delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 }
      ));
      detector.catch(() => { detector = null; }); // 次に押したときに読み直す
    }
    return detector;
  }

  function create({ text, read = Posture.read, begin, frame: onFrame, end }) {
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

    function track(mine, det) {
      let frame = -1, frameAt = performance.now(), reviving = false, nextAt = 0;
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
        // 1回に時間がかかるので、続けて動かさずに間をあける（画面が固まり、スマホが熱くなるため）
        if (!det || now < nextAt) return;
        let body;
        try {
          const found = det.detectForVideo(video, now);
          body = found.landmarks[0] ? read(found.landmarks[0], found.worldLandmarks[0], video.videoWidth, video.videoHeight) : null;
        } catch (e) { // 検出は一度失敗すると失敗し続けるので、作り直す
          det = detector = null;
          load().then(d => { det = d; }, () => { if (run === mine) msgEl.textContent = text('failed'); });
          return;
        }
        nextAt = now + Math.max(80, (performance.now() - now) * 1.7);
        onFrame(body, now);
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
      keepAwake(); // 離れて準備している間に画面が消えると、カメラも止まる
      const loading = load();
      loading.catch(() => {}); // カメラ側が先に失敗しても、未処理のエラーにしない
      let failText = text('noCamera');
      try {
        if (!navigator.mediaDevices) throw new Error('no camera');
        await openCamera(mine);
        failText = text('failed');
        const det = await loading;
        if (run !== mine) return;
        mine.preparing = false;
        onGo();
        msgEl.textContent = text('ready');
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
