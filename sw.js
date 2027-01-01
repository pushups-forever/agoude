// 煽り通知を表示する。腕立て・腹筋・ストレッチ・プランク・スクワットのアプリ、日本語版と英語版で共用。
// サーバーからは「時間だ」という合図だけが届く。文面は、この端末にある今日の回数を見て選ぶ。
const TEXT = {
  ja: {
    zero: [
      'まだやらないの？',
      '言い訳は聞いた。で、何回やった？',
      'スマホ見る時間はあるんだ。',
      '床、ずっと待ってるけど。',
      '1回もできないの？1回だよ？',
      '昨日の自分に負けてるよ。',
      'もう通知やめようか？どうせやらないし。'
    ],
    some: [
      '{n}回。もうそれで終わり？',
      '{n}回で満足なんだ。目標、いくつだっけ？',
      'たった{n}回？準備運動の話してる？',
      '{n}回でやめるなら、目標のほう下げとく？'
    ],
    goal: [
      '{n}回やったんだ。で、もうそれで終わり？',
      '目標達成。やって当たり前だけどね。',
      '{n}回か。明日は逃げるんでしょ？'
    ]
  },
  // 優しいコーチを選んでいるとき（日本語版だけ）
  gentle: {
    zero: [
      '今日、1回だけ一緒にやらない？',
      'おつかれさま。気分転換に、1回どうかな。',
      '待ってるよ。無理はしないでね。',
      '1回できたら、今日はもう満点だよ。',
      '布団に入る前に、ちょっとだけやってみる？'
    ],
    some: [
      '{n}回もやったんだね。えらいよ。',
      '今日は{n}回。もう1セットいけたら最高だね。',
      '{n}回、ちゃんと見てたよ。いい調子。'
    ],
    goal: [
      '{n}回。目標達成、おめでとう。',
      '目標達成だよ。今日はゆっくり休んでね。',
      '{n}回もできたね。胸を張って布団に入ろう。'
    ]
  },
  stretch: {
    zero: [
      '体、今日も固まってるよ。',
      '言い訳は聞いた。で、何秒伸ばした？',
      'スマホ見る姿勢だけは柔らかいんだ。',
      'つま先、ずっと待ってるけど。',
      '10秒もできないの？10秒だよ？',
      '昨日より硬くなってるよ。',
      'もう通知やめようか？どうせ曲がらないし。'
    ],
    some: [
      '{n}秒。もうそれで終わり？',
      '{n}秒で満足なんだ。目標、いくつだっけ？',
      'たった{n}秒？あくびの話してる？',
      '{n}秒でやめるなら、目標のほう下げとく？'
    ],
    goal: [
      '{n}秒やったんだ。で、もうそれで終わり？',
      '目標達成。明日にはまた固まるけどね。',
      '{n}秒か。明日は逃げるんでしょ？'
    ]
  },
  stretchGentle: {
    zero: [
      '今日、10秒だけ一緒に伸びない？',
      'おつかれさま。体、ほぐしていこう。',
      '待ってるよ。無理はしないでね。',
      '10秒できたら、今日はもう満点だよ。',
      '寝る前に、ちょっとだけ伸びてみる？'
    ],
    some: [
      '{n}秒も伸びたんだね。えらいよ。',
      '今日は{n}秒。もう1セットいけたら最高だね。',
      '{n}秒、ちゃんと見てたよ。いい調子。'
    ],
    goal: [
      '{n}秒。目標達成、おめでとう。',
      '目標達成だよ。今日はゆっくり休んでね。',
      '{n}秒もできたね。体が喜んでるよ。'
    ]
  },
  plank: {
    zero: [
      '腹、今日もプリンのままだよ。',
      '言い訳は聞いた。で、何秒耐えた？',
      'スマホ見る30秒はすぐなのにね。',
      '床、ずっと待ってるけど。',
      '10秒もできないの？10秒だよ？',
      '昨日の自分に負けてるよ。',
      'もう通知やめようか？どうせ溶けるし。'
    ],
    some: [
      '{n}秒。もうそれで終わり？',
      '{n}秒で満足なんだ。目標、いくつだっけ？',
      'たった{n}秒？プリンのほうがもつよ？',
      '{n}秒でやめるなら、目標のほう下げとく？'
    ],
    goal: [
      '{n}秒やったんだ。で、もうそれで終わり？',
      '目標達成。明日またプリンに戻らないでね。',
      '{n}秒か。明日は逃げるんでしょ？'
    ]
  },
  plankGentle: {
    zero: [
      '今日、10秒だけ一緒にやらない？',
      'おつかれさま。気分転換に、プランクどうかな。',
      '待ってるよ。無理はしないでね。',
      '10秒できたら、今日はもう満点だよ。',
      '布団に入る前に、ちょっとだけ耐えてみる？'
    ],
    some: [
      '{n}秒も耐えたんだね。えらいよ。',
      '今日は{n}秒。もう1セットいけたら最高だね。',
      '{n}秒、ちゃんと見てたよ。いい調子。'
    ],
    goal: [
      '{n}秒。目標達成、おめでとう。',
      '目標達成だよ。今日はゆっくり休んでね。',
      '{n}秒もできたね。胸を張って布団に入ろう。'
    ]
  },
  squat: {
    zero: [
      '今日、椅子に座ってばっかりじゃない？',
      '言い訳は聞いた。で、何回しゃがんだ？',
      'スマホ見る時間はあるんだ。',
      '太もも、もう寝てるけど。',
      '1回もできないの？1回だよ？',
      '昨日の自分に負けてるよ。',
      'もう通知やめようか？どうせ座ってるし。'
    ],
    some: [
      '{n}回。もうそれで終わり？',
      '{n}回で満足なんだ。目標、いくつだっけ？',
      'たった{n}回？会釈の話してる？',
      '{n}回でやめるなら、目標のほう下げとく？'
    ],
    goal: [
      '{n}回やったんだ。で、もうそれで終わり？',
      '目標達成。明日の階段、楽しみだね。',
      '{n}回か。明日は逃げるんでしょ？'
    ]
  },
  en: {
    zero: [
      'Still not doing it?',
      'Nice excuse. So how many reps?',
      'So you do have time for your phone.',
      'The floor is still waiting, you know.',
      "Can't do one? Just ONE?",
      "You're losing to yesterday's you.",
      "Should I stop notifying you? You won't do it anyway."
    ],
    some: [
      'Reps today: {n}. Is that it?',
      "Happy with {n}? Remind me, what's your goal?",
      'Only {n}? Was that the warm-up?',
      'Stopping at {n}? Want to lower your goal too?'
    ],
    goal: [
      'Reps today: {n}. So you\'re done already?',
      "Goal reached. That's the bare minimum.",
      '{n} today. Quitting tomorrow, right?'
    ]
  }
};

// 全員に1回だけ送る通知の文面（notice.json）。届いたときに読みに行くので、直前でも差し替えられる。
// { from, until, text: { ja, gentle, en, done, stretch, squat, ... } }。from 以上 until 未満（現地時刻）に届いた通知だけに使う
async function readNotice() {
  try {
    const res = await fetch(new URL('notice.json', self.location), { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
    return res.ok ? await res.json() : null;
  } catch (e) { return null; }
}
function noticeMessage(notice, state, now) {
  const time = dayKey(now) + 'T' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  if (!notice || !notice.text || time < notice.from || time >= notice.until) return '';
  const text = notice.text;
  if (state.gentle) return text.gentle;
  if (state.lang === 'en') return text.en;
  const n = state.day === dayKey(now) ? state.count : 0;
  if (n && text.done) return text.done.replace('{n}', n + (['stretch', 'plank'].includes(state.mode) ? '秒' : '回'));
  return text[state.mode] || text.ja;
}

const NAMES = { situp: 'Sit-up', stretch: 'Stretch', plank: 'Plank', squat: 'Squat' }; // 場所の名前で、どのアプリの通知か見分ける

function dayKey(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// state: アプリが保存した { day, count, goal, gentle, lang, times, mode, last, at }
function pickMessage(state, now) {
  const text = TEXT[['stretch', 'plank'].includes(state.mode) ? state.mode + (state.gentle ? 'Gentle' : '') : state.mode === 'squat' && !state.gentle ? 'squat' : state.lang === 'en' ? 'en' : state.gentle ? 'gentle' : 'ja'];
  const n = state.day === dayKey(now) ? state.count : 0;
  const list = !n ? text.zero : state.goal && n >= state.goal ? text.goal : text.some;
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  // 1回目の通知と2回目の通知で同じ文にしない
  const second = Math.max(...(state.times || [720, 1200]));
  const isSecond = now.getHours() * 60 + now.getMinutes() >= second;
  return list[(day + (isSecond ? 2 : 0)) % list.length].replace('{n}', n);
}

// 全モードの state から、今回の通知で話題にするモードを1つ選ぶ。返り値は { state, url }
function pickState(list, now) {
  if (!list.length) return null;
  const today = dayKey(now);
  const newest = list.reduce((a, b) => (b.state.at || 0) > (a.state.at || 0) ? b : a);
  const times = newest.state.times; // 時刻は全モード共通。最後に開いた画面のものが正しい
  const count = x => x.state.day === today ? x.state.count : 0;
  const reached = x => x.state.goal && count(x) >= x.state.goal;
  const done = list.filter(count);
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);
  const used = list.filter(x => (x.state.last || (x.state.count ? x.state.day : '')) >= dayKey(since));
  // 今日やったモードがあれば、目標に届いていないものを優先。なければ、最近やったモードを日替わりで
  const from = done.length ? [done.find(x => !reached(x)) || done[0]] : used.length ? used : [newest];
  from.sort((a, b) => a.url < b.url ? -1 : 1);
  const slot = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000) * 2
    + (now.getHours() * 60 + now.getMinutes() >= Math.max(...(times || [720, 1200])) ? 1 : 0);
  const { state, url } = from[slot % from.length];
  return { state: { ...state, times: times || state.times }, url };
}

async function readStates() {
  try {
    const cache = await caches.open('pushup-state');
    const keys = (await cache.keys()).filter(k => k.url.endsWith('/state'));
    return await Promise.all(keys.map(async k => ({ url: new URL('./', k.url).href, state: await (await cache.match(k)).json() })));
  } catch (e) { return []; }
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// 昔の、モードごとの登録がまだ残っていると、同じ時刻に何通も届く。
// 直前に別の登録が受け取っていたら、true を返して自分の登録を消す（次からは1通だけになる）
const isDuplicate = (last, scope, now) => !!last && last.scope !== scope && Math.abs(now - last.at) < 10 * 60000;
async function retireIfDuplicate() {
  try {
    return await navigator.locks.request('pushup-push', async () => {
      const cache = await caches.open('pushup-state');
      const key = new URL('last-push', self.location.href).href;
      const hit = await cache.match(key);
      const scope = self.registration.scope, now = Date.now();
      if (isDuplicate(hit && await hit.json(), scope, now)) {
        const sub = await self.registration.pushManager.getSubscription();
        // 消せなかったときは、ふつうに通知を出す
        return !!sub && await sub.unsubscribe();
      }
      await cache.put(key, new Response(JSON.stringify({ scope, at: now })));
      return false;
    });
  } catch (e) { return false; }
}

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    if (await retireIfDuplicate()) return;
    const [states, notice] = await Promise.all([readStates(), readNotice()]);
    const now = new Date();
    const { state, url } = pickState(states, now) || { state: {}, url: self.registration.scope };
    const en = state.lang === 'en';
    await self.registration.showNotification(NAMES[url.split('/').at(-2)] || 'Push-up', {
      body: noticeMessage(notice, state, now) || pickMessage(state, now),
      lang: en ? 'en' : 'ja',
      icon: new URL('icon-192.png', url).href,
      tag: 'pushup',
      renotify: true,
      data: { url: new URL(en ? 'en/' : './', url).href }
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data.url;
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const hit = open.find(c => c.url.split(/[?#]/)[0] === url);
    return hit ? hit.focus() : self.clients.openWindow(url);
  })());
});
