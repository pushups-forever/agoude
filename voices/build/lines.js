// 声にするセリフを全部集めて JSON で出す: node voices/build/lines.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'taunts.js'), 'utf8')
  .replace('  return {\n    // mode', '  return { LINES, REST, END, END_BEST, GOAL, BEST, ALMOST_GOAL,\n    // mode');
const T = vm.runInNewContext(src + ';Taunts', { document: { documentElement: { lang: 'ja' } } });
const out = { ja: new Map(), en: new Map() };
const add = (pair, tone, modes) => ['ja', 'en'].forEach((lang, i) => {
  if (!pair[i]) return;
  const key = pair[i].replaceAll('|', '');
  const old = out[lang].get(key);
  out[lang].set(key, { key, tone: old ? old.tone : tone, modes: [...new Set([...(old ? old.modes : []), ...modes])] });
});
for (const mode of ['pushup', 'situp']) {
  const L = T.LINES[mode];
  for (const k of ['ANY', 'EARLY', 'MIDDLE', 'LATE', 'END_ZERO']) L[k].forEach(p => add(p, 'taunt', [mode]));
  Object.values(L.AT).forEach(p => add(p, 'taunt', [mode]));
  L.PRAISE.forEach(p => add(p, 'praise', [mode]));
}
const both = ['pushup', 'situp'];
T.REST.forEach(p => add(p, 'taunt', ['situp']));
T.END.forEach(p => add(p, 'taunt', both));
T.END_BEST.forEach(p => add(p, 'praise', both));
add(T.GOAL, 'praise', both); add(T.BEST, 'praise', both); add(T.ALMOST_GOAL, 'taunt', both);
// taunts.js の外にあるセリフ（index.html、situp.js、voice.js）
add(['アゴをつけろ', 'Chin on the screen!'], 'taunt', ['pushup']);
add(['膝に挟んで、寝ろ', 'Phone between your knees. Lie down.'], 'taunt', ['situp']);
add(['顔が映ってないぞ。スマホを顔に向けろ', "Can't see your face. Tilt the phone toward it."], 'taunt', ['situp']);
add(['もっと上がれ', 'Higher.'], 'taunt', ['situp']);
add(['覚悟しろ。うるさいぞ', "Get ready. I'm loud."], 'taunt', both);
console.log(JSON.stringify({ ja: [...out.ja.values()], en: [...out.en.values()] }));
