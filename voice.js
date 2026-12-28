// 煽りを声で言う。日本語版と英語版で共用。
// 声は voices/ にあらかじめ作ってある（作り方は voices/build/README.md）。無いセリフは黙って飛ばす。
// 腹筋とストレッチは画面を読みにくいので最初からON、腕立てはこれまで通り最初はOFF。
const Voice = (() => {
  const en = document.documentElement.lang === 'en';
  const READY = !en; // 英語は声を選び直している間、出さない
  const VERSION = 5; // 声を作り直したら上げる
  const base = document.currentScript.src;
  const btn = document.getElementById('voice');
  const label = btn.querySelector('span');
  const credit = document.getElementById('credit');
  const key = () => mode + '-voice';
  credit.textContent = READY ? '声：VOICEVOX:青山龍星、VOICEVOX:玄野武宏' : '';
  btn.hidden = !READY;

  function on() {
    if (!READY) return false;
    let v = null;
    try { v = localStorage.getItem(key()); } catch (e) {}
    return v === null ? mode !== 'pushup' : v === '1';
  }
  function render() {
    btn.setAttribute('aria-pressed', on());
    label.textContent = (en ? 'Voice roasts: ' : Coach.gentle ? '声で褒める：' : '声で煽る：') + (on() ? 'ON' : 'OFF');
  }

  // 1つのファイルに全部のセリフが入っている: 目次の長さ(4バイト) + 目次 { セリフ: [始まり, 長さ] } + mp3
  const packs = {};
  function load() {
    if (!on()) return null;
    const name = mode + (Coach.gentle ? '-gentle' : '');
    if (!packs[name]) {
      const url = new URL(`voices/${en ? 'en' : 'ja'}-${name}.bin?v=${VERSION}`, base);
      packs[name] = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(buf => {
        const size = new DataView(buf).getUint32(0, true);
        return { buf, start: 4 + size, index: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size))) };
      });
      packs[name].catch(() => { delete packs[name]; }); // 次のときに読み直す
    }
    return packs[name];
  }

  let turn = 0, source = null, busy = false;
  function stop() {
    turn++;
    busy = false;
    if (source) { try { source.stop(); } catch (e) {} source = null; }
  }
  // 言っている途中なら新しいセリフは飛ばす（毎回切ると、速い人には何も聞き取れない）。now: 途中でも切って言う
  async function say(text, now) {
    if (!on() || !audioCtx || (busy && !now)) return;
    stop();
    const mine = turn;
    busy = true;
    try {
      const pack = await load();
      const line = text.replaceAll('\u200b', '');
      const at = pack.index[line] || pack.index[line.replace(/^\d+/, '{n}')];
      if (at && mine === turn) {
        const from = pack.start + at[0];
        const sound = await audioCtx.decodeAudioData(pack.buf.slice(from, from + at[1]));
        if (mine !== turn) return;
        source = audioCtx.createBufferSource();
        source.buffer = sound;
        source.connect(audioCtx.destination);
        source.onended = () => { if (mine === turn) busy = false; };
        source.start();
        return;
      }
    } catch (e) {}
    if (mine === turn) busy = false;
  }
  btn.addEventListener('click', () => {
    const next = !on();
    try { localStorage.setItem(key(), next ? '1' : '0'); } catch (e) {}
    render();
    ensureAudio();
    if (next) hello();
    else stop();
  });
  // どんな声かわかるように、ONにしたときとコーチを変えたときに一言しゃべる
  function hello() { say(en ? "Get ready. I'm loud." : Coach.gentle ? Gentle.HELLO.replaceAll('|', '') : '覚悟しろ。うるさいぞ', true); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') stop(); });
  return { say, stop, render, load, hello };
})();
