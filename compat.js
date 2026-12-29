// 古いスマホ（iOS 16.3 以前など）でも動くようにするための部分。どのページでも最初に読み込む。
// 注意: 正規表現の後読み (?<= ) は iOS 16.3 以前では文法エラーになり、そのファイル全体が動かなくなるので使わない。
for (const type of [Array, String]) {
  if (!type.prototype.at) Object.defineProperty(type.prototype, 'at', { value(i) { return this[i < 0 ? this.length + i : i]; }, configurable: true, writable: true }); // iOS 15.4 から
}
// MediaPipe の本体の名前。SIMD が使えない端末（iOS は 16.4 から使える）では、使わない版を読み込む
const WASM_NAME = (() => {
  let simd = false;
  try { simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) {}
  return simd ? 'vision_wasm_internal' : 'vision_wasm_nosimd_internal';
})();
