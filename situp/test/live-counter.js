// 比べるための、今の公開版（situp.js）の数え方の写し
const liveCounter = (() => {
  const RISE = 0.28;     // 顔が画面の高さのこれだけ上がったら1回。大きいほど赤い線が高くなる
  const FALL = 0.18;     // 数えたあと、これだけ下がったら次へ
  const LOST_MS = 600;   // 顔がこれだけ続けて映らなかったら、寝たとみなす（寝ると顔が映らない人が多い）
  function makeCounter(startedAt) {
    let low = null, peak = 1, armed = true, over = 0, top = 0, best = 0, h = 0, seenAt = startedAt;
    // 前の回で届いた高さより上には線を置かない（寝ている顔が映らないと low が高めになり、二度と届かなくなるため）
    const goal = () => Math.min(low + RISE, peak - 0.06, 0.85);
    return {
      get line() { return armed && low !== null ? goal() : null; },
      get seenAt() { return seenAt; },
      // 前に聞かれてから、上がったのに線まで届かなかったか
      fellShort() { const yes = armed && low !== null && top - low >= 0.15; top = 0; return yes; },
      // 顔が映っていないコマでも毎回呼ぶ。しばらく映らなければ寝たとみなして、次の1回を待つ
      tick(now) {
        if (now - seenAt < LOST_MS) return;
        // 起き上がったのに届かないまま寝たなら、次はその高さで届くように線を下げる
        if (armed && best >= 0.4) peak = Math.min(peak, best);
        best = 0;
        low = armed && low !== null ? Math.min(low, 0.3) : 0.3;
        armed = true;
        over = 0;
      },
      // 1回と数えるときだけ true を返す
      feed(raw, now) {
        h = low === null || now - seenAt > 500 ? raw : (h + raw) / 2;
        seenAt = now;
        if (!armed) {
          peak = Math.max(peak, h);
          if (h <= peak - FALL) { armed = true; low = h; over = 0; }
          return false;
        }
        low = low === null ? h : Math.min(low, h);
        top = Math.max(top, h);
        best = Math.max(best, h);
        over = h >= goal() ? over + 1 : 0; // 1コマだけの誤検出では数えない
        if (over < 2) return false;
        armed = false;
        top = best = 0;
        peak = h;
        over = 0;
        return true;
      }
    };
  }
  return makeCounter;
})();
