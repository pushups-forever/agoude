// 毎日の通知のON/OFF。日本語版と英語版で共用。
(() => {
  const SERVER = 'https://uoxlpsekjptygzngjmhn.supabase.co/functions/v1/push';
  const VAPID_PUBLIC_KEY = 'BE9aFzYkxbCN_CV_Sgt6Qs9jjG1Wi5oPedNDTi_7MDgqvsiehtKUOXsAzE1wnkeNj1JHE6Y981irEQKqXs71BEU';
  const ON_KEY = 'pushup-notify';        // '1' = 利用者がONにした
  const ASKED_KEY = 'pushup-notify-asked'; // '1' = 最初の画面で答えた
  const TIMES_KEY = 'pushup-notify-times';  // '[720,1200]' = 通知の時刻（0時からの分）
  const en = document.documentElement.lang === 'en';
  const T = en ? {
    on: 'Get roasted daily', onSub: 'You pick when',
    active: 'Roasts are on', stop: 'Turn off', times: ['1st', '2nd'], saved: 'Time changed.',
    denied: 'Notifications are blocked. Allow them for this site in your phone or browser settings.',
    ios: 'On iPhone, open this page in Safari, tap Share, then "Add to Home Screen". Open the app from there to turn this on.',
    unsupported: "This browser can't get notifications. Open this page in Chrome or Safari.",
    failed: "That didn't work. Check your connection and try again.",
    askTitle: 'Slack off,<br>get roasted.', askText: 'Two notifications a day, noon and 8 PM. You can change the times later. We know if you skipped.',
    askYes: 'Bring it on', askNo: "I'm scared. Not now.", askClose: 'Got it',
    iosTitle: 'Get roasted<br>when you slack.',
    iosText: '1. Open this page in Safari<br>2. Tap Share, then "Add to Home Screen"<br>3. Open the app from the new icon'
  } : {
    on: '煽り通知を受け取る', onSub: '時間は選べる',
    active: '煽り通知 ON', stop: '止める', times: ['1回目', '2回目'], saved: '時間を変えました。',
    denied: '通知がブロックされています。スマホかブラウザの設定で、このサイトの通知を許可してください。',
    ios: 'iPhoneはSafariでこのページを開き、共有ボタンから「ホーム画面に追加」。追加したアイコンから開くとONにできます。',
    unsupported: 'このブラウザは通知に対応していません。ChromeかSafariで開いてください。',
    failed: 'うまくいきませんでした。電波を確認して、もう一度押してください。',
    askTitle: 'サボったら、<br>煽る。', askText: '昼12時と夜8時に通知を送ります。<wbr>時間はあとから変えられます。<wbr>やってないと、バレます。',
    askYes: '通知を許可する', askNo: '怖いからやめとく', askClose: 'わかった',
    iosTitle: 'サボったら、<br>通知で煽る。',
    iosText: '1. Safariでこのページを開く<br>2. 共有ボタンから「ホーム画面に追加」<br>3. 追加したアイコンから開く'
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
  const render = on => { btn.hidden = on; active.hidden = !on; document.getElementById('notify-times').hidden = !on; };

  let times = [720, 1200];
  try {
    const saved = JSON.parse(get(TIMES_KEY));
    if (Array.isArray(saved) && saved.length === 2 && saved.every(t => Number.isInteger(t) && t >= 0 && t < 1440 && t % 30 === 0)) times = saved;
  } catch (e) {}
  const clock = t => new Date(2000, 0, 1, Math.floor(t / 60), t % 60)
    .toLocaleTimeString(en ? 'en-US' : 'ja-JP', { hour: 'numeric', minute: '2-digit', hour12: en });
  const pickers = T.times.map((name, i) => {
    const label = document.createElement('label');
    const select = document.createElement('select');
    for (let t = 0; t < 1440; t += 30) select.add(new Option(clock(t), t));
    select.value = times[i];
    label.append(name, select);
    document.getElementById('notify-times').append(label);
    return select;
  });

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
    await send('POST', { endpoint: sub.endpoint, tz: zone(), times });
    set(ON_KEY, '1');
  }

  // 許可をもらって登録する。うまくいけば ''、だめなら画面に出す文を返す
  async function turnOn() {
    if (!supported) return isIOS ? T.ios : T.unsupported;
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'denied') return T.denied;
      if (permission !== 'granted') return '';
      await subscribe();
      render(true);
      return '';
    } catch (e) {
      return T.failed;
    }
  }
  btn.addEventListener('click', async () => {
    say('');
    btn.disabled = true;
    say(await turnOn());
    btn.disabled = false;
  });

  for (const select of pickers) select.addEventListener('change', async () => {
    say('');
    const before = times;
    times = pickers.map(p => Number(p.value));
    for (const p of pickers) p.disabled = true;
    try {
      await subscribe();
      set(TIMES_KEY, JSON.stringify(times));
      window.syncPush();
      say(T.saved);
    } catch (e) {
      times = before;
      pickers.forEach((p, i) => { p.value = times[i]; });
      say(T.failed);
    }
    for (const p of pickers) p.disabled = false;
  });

  // アプリを開いたとき、まだ答えていない人に一度だけ聞く。
  // 許可の画面はタップしないと出せない（iPhoneなどの決まり）ので、ボタンを置く
  window.askNotify = () => {
    if (get(ASKED_KEY) === '1' || get(ON_KEY) === '1') return;
    if (supported ? Notification.permission === 'denied' : !isIOS) return;
    const onboard = document.getElementById('onboard');
    const step = document.createElement('div');
    step.innerHTML = '<h1></h1><p role="status"></p><button class="primary next" type="button"></button><button class="quiet" type="button"></button>';
    const [title, text, yes, no] = step.children;
    title.innerHTML = supported ? T.askTitle : T.iosTitle;
    text.innerHTML = supported ? T.askText : T.iosText;
    yes.textContent = supported ? T.askYes : T.askClose;
    no.textContent = T.askNo;
    no.style.marginTop = '8px';
    no.hidden = !supported;
    const close = () => {
      set(ASKED_KEY, '1');
      step.remove();
      onboard.classList.remove('show');
    };
    no.onclick = close;
    yes.onclick = !supported ? close : async () => {
      yes.disabled = true;
      const problem = await turnOn();
      yes.disabled = false;
      if (!problem) return close();
      text.textContent = problem;
      if (problem === T.denied) {
        yes.textContent = T.askClose;
        yes.onclick = close;
        no.hidden = true;
      }
    };
    for (const el of onboard.children) el.style.display = 'none';
    onboard.append(step);
    onboard.classList.add('show');
  };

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
      const total = mode => [].concat((JSON.parse(get(mode + '-log')) || {})[day] || []).reduce((a, b) => a + b, 0);
      // 腕立てをしていない日は、腹筋の回数で見る（腹筋だけの日に「まだやらないの？」と言わない）
      const mode = !total('pushup') && total('situp') ? 'situp' : 'pushup';
      const state = { day, count: total(mode), goal: parseInt(get(mode + '-goal')) || parseInt(get('pushup-goal')) || 0, lang: en ? 'en' : 'ja', times };
      await (await caches.open('pushup-state')).put(new URL('state', root), new Response(JSON.stringify(state)));
    } catch (e) {}
  };
  window.syncPush();

  const on = supported && get(ON_KEY) === '1' && Notification.permission === 'granted';
  render(on);
  // 開くたびに登録を更新（時間帯の変更や、登録切れに対応）
  if (on) subscribe().catch(() => {});
})();
