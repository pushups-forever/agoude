// 試すためのページ（stretch/?test）でだけ読み込む。角度と、言ったことを1秒ごとに書きとめて、終わったら結果をコピーできるようにする。
// 残すのは数字だけ。映像・写真・体の点は入れず、どこにも送信しない。
(() => {
  const LOG_MS = 1000;
  let log = [];
  const make = Posture.makeCoach;
  Posture.makeCoach = (move, best, startedAt) => {
    const coach = make(move, best, startedAt), feed = coach.feed;
    let shownAt = -Infinity, frames = 0;
    const number = v => v === null || v === undefined || !isFinite(v) ? '-' : Math.round(v);
    log.push(`== ${move} ベスト ${JSON.stringify(best)}`, '秒 フレーム 方向 セット 残り 角度 数え中 左膝 右膝 見え具合 言ったこと');
    coach.feed = (body, now) => {
      const did = feed(body, now);
      frames++;
      if (!did.say && !did.finished && now - shownAt < LOG_MS) return did;
      log.push([((now - startedAt) / 1000).toFixed(1), frames, coach.ready ? coach.resting ? '休み' : coach.step : '準備', coach.round[0], coach.left, number(coach.degree), coach.holding ? 1 : 0,
        body ? number(body.l.bend) : '-', body ? number(body.r.bend) : '-', body ? body.l.seen.toFixed(1) + '/' + body.r.seen.toFixed(1) : '-', did.say || ''].join(' '));
      if (did.finished) log.push('結果 ' + JSON.stringify(coach.summary));
      shownAt = now;
      frames = 0;
      return did;
    };
    return coach;
  };

  const box = document.createElement('div');
  box.id = 'testlog';
  box.innerHTML = '<button class="quiet" type="button">テストの結果をコピー</button><textarea readonly hidden aria-label="テストの結果"></textarea>';
  document.getElementById('after').append(box);
  const [btn, out] = box.children;
  const { start } = Stretch;
  Stretch.start = onGo => { log = []; btn.textContent = 'テストの結果をコピー'; out.hidden = true; return start(onGo); };
  btn.addEventListener('click', async () => {
    const os = (navigator.userAgent.match(/iPhone OS \d+|Android \d+/) || ['その他'])[0];
    out.value = [`Stretch テスト結果 ${os} カメラ ${Stretch.video.videoWidth}x${Stretch.video.videoHeight}`, ...log].join('\n');
    try {
      await navigator.clipboard.writeText(out.value);
      btn.textContent = 'コピーした。チャットに貼ってください';
    } catch (e) { // コピーできないときは、自分で選んでもらう
      out.hidden = false;
      out.select();
      btn.textContent = '下の文字を全部選んでコピーしてください';
    }
  });
})();
