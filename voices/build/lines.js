// 声にするセリフを全部集めて JSON で出す: node voices/build/lines.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'taunts.js'), 'utf8')
  .replace('  return {\n    // mode', '  return { LINES, PLANK, PLANK_SIDE, SITUP_SIDE, NAP, SNORE, STRETCH, STRETCH_MOVES, REST, END, END_BEST, GOAL, BEST, ALMOST_GOAL,\n    // mode');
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
T.REST.concat(T.NAP, T.SNORE, ...Object.values(T.SITUP_SIDE)).forEach(p => add(p, 'taunt', ['situp']));
add(['スマホを横に置いて、寝ろ。膝は立てろ'], 'taunt', ['situp']);
T.END.forEach(p => add(p, 'taunt', both));
T.END_BEST.forEach(p => add(p, 'praise', both));
add(T.GOAL, 'praise', both); add(T.BEST, 'praise', both); add(T.ALMOST_GOAL, 'taunt', both);
// taunts.js の外にあるセリフ（index.html、situp.js、voice.js）
add(['アゴをつけろ', 'Chin on the screen!'], 'taunt', ['pushup']);
add(['膝に挟んで、寝ろ', 'Phone between your knees. Lie down.'], 'taunt', ['situp']);
add(['顔が映ってないぞ。スマホを顔に向けろ', "Can't see your face. Tilt the phone toward it."], 'taunt', ['situp']);
add(['もっと上がれ', 'Higher.'], 'taunt', ['situp']);
// ストレッチ（日本語だけ）。やさしく言わせるのは褒め・休憩・記録
// {n} に角度が入るセリフは、言う範囲の数だけ作る
const DEGREES = { GROW: [5, 30], WARMED: [5, 20] };
const fill = (line, n) => Array.isArray(line) ? line.map(l => l && l.replace('{n}', n)) : line.replace('{n}', n);
const each = (S, f) => Object.entries(S).forEach(([name, list]) => (name === 'AT' ? Object.values(list) : list).forEach(line => {
  if (!DEGREES[name]) return f(name, line);
  for (let n = DEGREES[name][0]; n <= DEGREES[name][1]; n++) f(name, fill(line, n));
}));
each(T.STRETCH, (name, p) => add(p, ['PRAISE', 'DONE', 'GROW', 'GROW_MAX', 'WARMED', 'RECORD', 'GOAL', 'END_BEST'].includes(name) ? 'praise' : 'taunt', ['stretch']));
Object.values(T.STRETCH_MOVES).forEach(S => each(S, (name, p) => add(p, name === 'PRAISE' ? 'praise' : 'taunt', ['stretch'])));
['離れて、横向きに座れ', '離れて、こっちを向いて脚を開け'].forEach(line => add([line], 'taunt', ['stretch']));
// プランク（日本語だけ）
each(T.PLANK, (name, p) => add(p, ['PRAISE', 'BEST', 'GOAL', 'END_BEST'].includes(name) ? 'praise' : 'taunt', ['plank']));
each(T.PLANK_SIDE, (name, p) => add(p, ['PRAISE', 'END_BEST'].includes(name) ? 'praise' : 'taunt', ['plank']));
add(['離れて、横向きでプランクだ'], 'taunt', ['plank']);
add(['離れて、体の正面をスマホに向けろ'], 'taunt', ['plank']);
// スクワット（日本語だけ）
each(T.LINES.squat, (name, p) => add(p, ['PRAISE', 'END_BEST', 'CHECK', 'DEEP'].includes(name) ? 'praise' : 'taunt', ['squat']));
add(T.GOAL, 'praise', ['squat']); add(T.BEST, 'praise', ['squat']); add(T.ALMOST_GOAL, 'taunt', ['squat']);
add(['離れて、横向きに立て。腕は前に伸ばせ'], 'taunt', ['squat']);
add(['覚悟しろ。うるさいぞ', "Get ready. I'm loud."], 'taunt', [...both, 'stretch', 'plank', 'squat']);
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
kind([G.HELLO, '離れて、横向きに座ってね', '離れて、こっちを向いて脚を開いてね'], ['stretch-gentle']);
each(G.plank, (name, line) => kind([line], ['plank-gentle']));
each(G.plankSide, (name, line) => kind([line], ['plank-gentle']));
kind(['離れて、体の正面をスマホに向けてね'], ['plank-gentle']);
kind([G.HELLO, '離れて、横向きでプランクしてね'], ['plank-gentle']);
each(G.squat, (name, line) => kind([line], ['squat-gentle']));
kind([G.HELLO, G.ALMOST_GOAL, G.GOAL, G.BEST, ...G.END_ZERO, ...G.END_BEST, '離れて、横向きに立ってね。腕は前に伸ばしてね'], ['squat-gentle']);
kind([...G.REST, ...G.NAP, ...G.SNORE, ...Object.values(G.situpSide).flat(), 'スマホを横に置いて、ゆっくり寝てね。膝は立ててね', '膝に挟んで、ゆっくり寝てね', 'あとちょっとで線に届くよ', '顔が見えないよ。スマホを顔に向けてね'], ['situp-gentle']);
kind(['アゴをつけてね'], ['pushup-gentle']);
console.log(JSON.stringify({ ja: [...out.ja.values()], en: [...out.en.values()] }));
