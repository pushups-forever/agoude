// 煽りを声で言う。日本語版と英語版で共用。スマホに入っている読み上げの声を使う。
// 腹筋は寝ていて画面が読めないので最初からON、腕立てはこれまで通り最初はOFF。
const Voice = (() => {
  const en = document.documentElement.lang === 'en';
  const synth = window.speechSynthesis;
  const btn = document.getElementById('voice');
  const label = btn.querySelector('span');
  const key = () => mode + '-voice';
  let startedAt = 0, current = null; // current: 参照を持っておかないと、途中で消えて終わりが分からなくなる端末がある

  function on() {
    let v = null;
    try { v = localStorage.getItem(key()); } catch (e) {}
    return !!synth && (v === null ? mode === 'situp' : v === '1');
  }
  function render() {
    btn.hidden = !synth;
    btn.setAttribute('aria-pressed', on());
    label.textContent = en ? (on() ? 'Voice roasts: ON' : 'Voice roasts: OFF') : (on() ? '声で煽る：ON' : '声で煽る：OFF');
  }
  function stop() {
    current = null;
    if (synth) synth.cancel();
  }
  // 言っている途中なら新しいセリフは飛ばす（毎回切ると、速い人には何も聞き取れない）。now: 途中でも切って言う
  function say(text, now) {
    if (!on()) return;
    const busy = current && Date.now() - startedAt < 8000; // 終わりの合図が来ない端末でも黙り続けないようにする
    if (busy && !now) return;
    if (current) synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replaceAll('\u200b', ''));
    u.lang = en ? 'en-US' : 'ja-JP';
    u.rate = 1.15;
    u.pitch = 0.7;
    u.onend = u.onerror = () => { if (current === u) current = null; };
    current = u;
    startedAt = Date.now();
    synth.speak(u);
  }
  btn.addEventListener('click', () => {
    const next = !on();
    try { localStorage.setItem(key(), next ? '1' : '0'); } catch (e) {}
    render();
    if (next) say(en ? "Get ready. I'm loud." : '覚悟しろ。うるさいぞ', true);
    else stop();
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') stop(); });
  return { say, stop, render };
})();
