// 腹筋の数え方。腹筋アプリ（situp.js）とテスト用ページ（situp/test/）で共用。顔の高さ（0 = 画面の下端、1 = 上端）だけを見る。
// 考え方: 「寝た」を確かめてから「起きた」で1回。寝たと確かめられるまで、次は数えない。
//   寝た = 起きた高さからはっきり下がって、少しの間そこにいた。または、下がっている途中で顔が見えなくなった
//   起きた = 顔が実際に上へ動いて、線を越えた。見失った顔がまた見つかっただけでは数えない
function makeCounter(startedAt, log = () => {}) {
  const RISE = 0.25;      // 寝た高さから線まで
  const MIN = 0.17;       // 線は寝た高さから、少なくともこれだけ上
  const FALL = 0.16;      // 起きた高さからこれだけ下がったら、寝たかもしれない
  const MOVED = 0.08;     // 見えている間にこれだけ上へ動いたら、本当に起き上がっている
  const DOWN_MS = 200;    // 下がった高さにこれだけいたら、寝たと決める
  const LOST_MS = 500;    // これだけ映らなければ、見失ったとみなす
  const AWAY_MS = 1800;   // 起きた高さで見失ったままこれだけたったら、寝たとみなす
  const REP_MS = 1200;    // 人が起き上がれる速さより短い間隔では数えない

  let down = true;        // 寝たと確かめたか
  let low = null;         // 寝ている間に見えた、一番低い高さ。null = 寝た顔をまだ見ていない
  let peak = null;        // 前の回で起きた高さ
  let base = 0;           // 前の回で上がり始めた高さ
  let from = null;        // 続けて見えている間の、一番低い高さ
  let fellAt = 0, lost = false;
  let raws = [], h = null, seenAt = startedAt, repAt = -Infinity, foundAt = 0, last = null, over = 0, top = 0, best = 0;

  // 線は、前の回で届いた高さより少し下まで。ただし寝た高さからは必ず MIN だけ離す。
  // 寝た顔を見ていない人は、寝た高さを低めに見積もる
  function goal() {
    const reach = peak === null ? 1 : peak - 0.05;
    return low === null ? Math.min(0.3 + RISE, reach) : Math.min(low + RISE, Math.max(reach, low + MIN), 0.9);
  }
  // 起き上がったのに線に届かないまま見えなくなった。その人には線が高すぎるので、届いた高さまで下げる
  function missed(now) {
    if (down && from !== null && best - from >= 0.17) {
      peak = Math.min(peak === null ? 1 : peak, best);
      log(now, '届かず', '高さ' + best.toFixed(2) + 'まで。線を下げる');
    }
    best = 0;
  }
  // 上で顔が揺れただけで「寝た」としないように、大きく上がった人ほど大きく下がるまで待つ
  const fall = share => (peak - base) * share;
  function lie(now, why) { down = true; fellAt = 0; over = 0; top = 0; log(now, '寝た', why); }

  return {
    get line() { return down ? goal() : null; },
    get state() { return lost ? '見失い中' : down ? '寝た（次を待つ）' : '起きた'; },
    get seenAt() { return seenAt; },
    get height() { return h; },
    // カメラが止まっていた間は、顔を見失ったことにしない
    skip(now) { seenAt = now; raws = []; },
    fellShort() { const yes = down && low !== null && top - low >= 0.12; top = 0; return yes; },
    // 顔が映っていないコマで呼ぶ
    miss(now) {
      const away = now - seenAt;
      if (away < LOST_MS) return;
      if (!lost) {
        lost = true;
        fellAt = 0;
        missed(now);
        log(now, '見失った', '高さ' + (h === null ? '-' : h.toFixed(2)));
        if (!down && Math.min(h, last) <= peak - Math.max(0.04, fall(0.25))) { low = null; lie(now, '下がる途中で見えなくなった'); }
      }
      if (!down && away >= AWAY_MS) { low = null; lie(now, '長く見えなかった'); }
    },
    // 顔が映ったコマで呼ぶ。1回と数えるときだけ理由を返す
    feed(raw, now) {
      if (now - seenAt >= LOST_MS || h === null) {
        raws = [];
        from = null;
        foundAt = now;
      }
      if (lost) log(now, '見つけた', '高さ' + raw.toFixed(2));
      lost = false;
      seenAt = now;
      last = raw;
      // 一瞬だけの誤検出に引っぱられないように、直前0.2秒の真ん中を使う。遅いスマホではコマが少ないので、そのまま使う
      raws.push([raw, now]);
      while (raws[0][1] < now - 200) raws.shift();
      h = raws.length < 3 ? raw : raws.map(r => r[0]).sort((a, b) => a - b)[raws.length >> 1];
      from = from === null ? h : Math.min(from, h);

      if (!down) {
        peak = Math.max(peak, h);
        if (h > peak - Math.max(FALL, fall(0.5))) { fellAt = 0; return null; }
        if (!fellAt) fellAt = now;
        if (now - fellAt < DOWN_MS) return null;
        low = h;
        from = h;
        lie(now, '下がった');
      }
      top = Math.max(top, h);
      best = Math.max(best, h);
      const line = goal();
      const moved = h - from >= MOVED;
      // 寝た高さは、線より下でじっくり見えたときだけ覚える
      if (h < line - 0.03 && (low === null ? now - foundAt >= 400 && !moved : true)) low = low === null ? h : Math.min(low, h);
      over = h >= goal() ? over + 1 : 0;
      if (!over) return null;
      if (now - repAt < REP_MS) return null;
      if (!moved) return null;
      down = false;
      repAt = now;
      peak = h;
      base = low === null ? from : Math.min(low, from);
      over = best = 0;
      const why = `高さ${from.toFixed(2)}から${h.toFixed(2)}へ動いた`;
      log(now, '1回', why);
      return why;
    }
  };
}
if (typeof module !== 'undefined') module.exports = makeCounter;
