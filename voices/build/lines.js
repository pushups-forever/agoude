// 声にするセリフを全部集めて JSON で出す: node voices/build/lines.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'taunts.js'), 'utf8')
  .replace('  return {\n    // mode', '  return { LINES, STRETCH, STRETCH_MOVES, REST, END, END_BEST, GOAL, BEST, ALMOST_GOAL,\n    // mode');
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
// ストレッチ（日本語だけ）。やさしく言わせるのは褒め・休憩・記録
const each = (S, f) => Object.entries(S).forEach(([name, list]) => (name === 'AT' ? Object.values(list) : list).forEach(line => f(name, line)));
each(T.STRETCH, (name, p) => add(p, ['PRAISE', 'BREAK', 'RECORD', 'GOAL', 'END_BEST'].includes(name) ? 'praise' : 'taunt', ['stretch']));
Object.values(T.STRETCH_MOVES).forEach(S => each(S, (name, p) => add(p, name === 'PRAISE' ? 'praise' : 'taunt', ['stretch'])));
['足に挟んで、座れ', '前に立てて、脚を開け', '画面を見たまま、ゆっくり前に倒れろ', '顔が映ってないぞ。画面を少し上に向けろ'].forEach(line => add([line], 'taunt', ['stretch']));
add(['覚悟しろ。うるさいぞ', "Get ready. I'm loud."], 'taunt', [...both, 'stretch']);
// 優しいコーチ。セリフは coach.js と、app.js・situp.js の GENTLE にある
const G = vm.runInNewContext(fs.readFileSync(path.join(root, 'coach.js'), 'utf8') + ';Gentle', { document: { documentElement: { lang: 'ja', dataset: {} } }, localStorage: { getItem: () => null } });
const kind = (list, modes) => list.forEach(line => {
  if (out.ja.has(line.replaceAll('|', '')) && out.ja.get(line.replaceAll('|', '')).tone !== 'praise') throw new Error('厳しいコーチと同じセリフ: ' + line);
  add([line], 'praise', modes);
});
for (const mode of ['pushup', 'situp']) {
  const L = G[mode];
  kind([...L.ANY, ...L.EARLY, ...L.MIDDLE, ...L.LATE, ...Object.values(L.AT)], [mode + '-gentle']);
}
kind([...G.END_ZERO, ...G.END, ...G.END_BEST, G.ALMOST_GOAL, G.GOAL, G.BEST, G.HELLO], ['pushup-gentle', 'situp-gentle']);
each(G.stretch, (name, line) => kind([line], ['stretch-gentle']));
Object.values(G.stretchMoves).forEach(S => each(S, (name, line) => kind([line], ['stretch-gentle'])));
kind([G.HELLO, '足に挟んで、ゆっくり座ってね', '前に立てて、ゆっくり脚を開いてね', '画面を見たまま、ゆっくり前に倒れてみよう', '顔が見えないよ。画面を少し上に向けてね'], ['stretch-gentle']);
kind([...G.REST, '膝に挟んで、ゆっくり寝てね', 'あとちょっとで線に届くよ', '顔が見えないよ。スマホを顔に向けてね'], ['situp-gentle']);
kind(['アゴをつけてね'], ['pushup-gentle']);
console.log(JSON.stringify({ ja: [...out.ja.values()], en: [...out.en.values()] }));
