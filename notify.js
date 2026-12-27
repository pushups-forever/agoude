// 毎日の通知のON/OFF。日本語版と英語版で共用。
(() => {
  const SERVER = 'https://uoxlpsekjptygzngjmhn.supabase.co/functions/v1/push';
  const VAPID_PUBLIC_KEY = 'BE9aFzYkxbCN_CV_Sgt6Qs9jjG1Wi5oPedNDTi_7MDgqvsiehtKUOXsAzE1wnkeNj1JHE6Y981irEQKqXs71BEU';
  const ON_KEY = 'pushup-notify';     // '1' = 利用者がONにした
  const en = document.documentElement.lang === 'en';
  const T = en ? {
    on: 'Get roasted daily', onSub: 'Noon & 8 PM',
    active: 'Roasts are on (noon & 8 PM)', stop: 'Turn off',
    denied: 'Notifications are blocked. Allow them for this site in your phone or browser settings.',
    ios: 'On iPhone, open this page in Safari, tap Share, then "Add to Home Screen". Open the app from there to turn this on.',
    unsupported: "This browser can't get notifications. Open this page in Chrome or Safari.",
    failed: "That didn't work. Check your connection and try again."
  } : {
    on: '煽り通知を受け取る', onSub: '昼12時・夜8時',
    active: '煽り通知 ON（昼12時・夜8時）', stop: '止める',
    denied: '通知がブロックされています。スマホかブラウザの設定で、このサイトの通知を許可してください。',
    ios: 'iPhoneはSafariでこのページを開き、共有ボタンから「ホーム画面に追加」。追加したアイコンから開くとONにできます。',
    unsupported: 'このブラウザは通知に対応していません。ChromeかSafariで開いてください。',
    failed: 'うまくいきませんでした。電波を確認して、もう一度押してください。'
  };

  const box = document.getElementById('notify');
  const btn = document.getElementById('notify-on');
  const active = document.getElementById('notify-active');
  const note = document.getElementById('notify-note');
  btn.querySelector('b').textContent = T.on;
  btn.querySelector('small').textContent = T.onSub;
  active.querySelector('span').textContent = T.active;
  active.querySelector('button').textContent = T.stop;
  box.hidden = false;

  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const say = text => { note.textContent = text; note.hidden = !text; };
  const render = on => { btn.hidden = on; active.hidden = !on; };

  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo';
  const root = new URL(en ? '../' : './', location.href);

  function keyBytes(s) {
    const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  }
  async function send(method, body) {
    const res = await fetch(SERVER, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error('server ' + res.status);
  }
  async function subscribe() {
    await navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname });
    const reg = await navigator.serviceWorker.getRegistration(root.href);
    // 登録直後は有効になるまで待つ
    if (!reg.active) await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription()
      || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) });
    await send('POST', { endpoint: sub.endpoint, tz: zone() });
    set(ON_KEY, '1');
  }

  btn.addEventListener('click', async () => {
    say('');
    if (!supported) return say(isIOS ? T.ios : T.unsupported);
    btn.disabled = true;
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'denied') return say(T.denied);
      if (permission !== 'granted') return;
      await subscribe();
      render(true);
    } catch (e) {
      say(T.failed);
    } finally {
      btn.disabled = false;
    }
  });

  active.querySelector('button').addEventListener('click', async () => {
    say('');
    set(ON_KEY, null);
    render(false);
    try {
      const reg = await navigator.serviceWorker.getRegistration(root.href);
      const sub = reg && await reg.pushManager.getSubscription();
      if (!sub) return;
      // 端末側で解除すれば届かなくなる。サーバーの登録は次の送信時にも自動で消える
      await sub.unsubscribe();
      await send('DELETE', { endpoint: sub.endpoint });
    } catch (e) {}
  });

  // 今日の回数と目標を通知側（sw.js）に伝える。端末の中だけで使い、サーバーには送らない
  window.syncPush = async () => {
    try {
      const d = new Date();
      const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const sets = (JSON.parse(get('pushup-log')) || {})[day] || [];
      const state = { day, count: [].concat(sets).reduce((a, b) => a + b, 0), goal: parseInt(get('pushup-goal')) || 0, lang: en ? 'en' : 'ja' };
      await (await caches.open('pushup-state')).put(new URL('state', root), new Response(JSON.stringify(state)));
    } catch (e) {}
  };
  window.syncPush();

  const on = supported && get(ON_KEY) === '1' && Notification.permission === 'granted';
  render(on);
  // 開くたびに登録を更新（時間帯の変更や、登録切れに対応）
  if (on) subscribe().catch(() => {});
})();
