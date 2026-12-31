// 「今日やった人数」と「合計回数」を数えるため、増えた分だけをサーバーに足す。全アプリ、日本語版と英語版で共用。app.js のあとに読む。
// 名前やIDは送らない。「今日はじめてか」はこの端末の中で判断する。集計を見る画面は stats/
(() => {
  if (location.hostname !== 'pushups-forever.github.io') return; // 開発中の分は数えない
  const SERVER = 'https://uoxlpsekjptygzngjmhn.supabase.co/rest/v1/rpc/tally_add';
  const KEY = 'sb_publishable__dw9ivlMDianFSQAX4D9fg_sdohK7jU'; // 公開してよい鍵。足すことしかできない
  const SENT_KEY = 'tally-sent'; // { since: 数え始めた日, "2026-12-31": { pushup: 送った回数, ... } }

  // 保存できない端末では、同じ分を何度も送ってしまうので数えない
  const load = () => JSON.parse(localStorage.getItem(SENT_KEY));
  const save = sent => localStorage.setItem(SENT_KEY, JSON.stringify(sent));

  async function flush(day, sent) {
    const done = sent[day] || {}, before = done[mode] || 0;
    const amount = Math.min(5000, sum(log[day]) - before);
    if (!(amount > 0)) return;
    const body = { p_day: day, p_app: mode, p_amount: amount, p_first: !Object.keys(done).length, p_first_app: !before };
    // 先に「送った」と書く。返事を待つ間に画面を閉じられても、二重に数えないように
    sent[day] = { ...done, [mode]: before + amount };
    save(sent);
    try {
      const res = await fetch(SERVER, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('server ' + res.status);
    } catch (e) {
      // 送れなかった分は、次の機会に送り直す
      const now = load() || {}, today = now[day] || {};
      today[mode] = (today[mode] || 0) - amount;
      if (!today[mode]) delete today[mode];
      now[day] = today;
      save(now);
    }
  }
  let busy = false;
  async function sync() {
    if (busy) return;
    busy = true;
    try {
      const d = new Date(), today = fmt(d);
      d.setDate(d.getDate() - 1);
      const yesterday = fmt(d), old = load() || {};
      const sent = { since: old.since || today };
      for (const day of [yesterday, today]) if (old[day]) sent[day] = old[day];
      save(sent);
      // 昨日の送り残し。数え始める前の日の分は送らない
      if (sent.since <= yesterday) await flush(yesterday, sent);
      await flush(today, load() || {});
    } catch (e) {}
    busy = false;
  }

  document.getElementById('finish').addEventListener('click', sync);
  // 「終わり」を押さずに閉じた人の分
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sync(); });
  sync();
})();
