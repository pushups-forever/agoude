# 声の作り直し方

`taunts.js` のセリフを足したり変えたりしたら、ここで声を作り直す。作り直すまで、新しいセリフは画面に出るだけで声は出ない。

1. 部品を1つのフォルダに入れて展開する（どれも無料で手に入る）
   - [voicevox_core 0.16.4](https://github.com/VOICEVOX/voicevox_core/releases) の Python 用 wheel
   - [voicevox_vvm 0.16.3](https://github.com/VOICEVOX/voicevox_vvm/releases) の `4.vvm` と `10.vvm`
   - [voicevox_onnxruntime 1.17.3](https://github.com/VOICEVOX/onnxruntime-builder/releases)
   - [open_jtalk_dic_utf_8-1.11](https://github.com/r9y9/open_jtalk/releases)
   - [kokoro-v1.0.onnx と voices-v1.0.bin](https://github.com/thewh1teagle/kokoro-onnx/releases) を `en/kokoro.onnx`、`en/voices.bin` として置く
2. `pip install kokoro-onnx voicevox_core-….whl`。ほかに node と ffmpeg を使う
3. `python voices/build/build.py <部品のフォルダ> <作業フォルダ>`
4. `voice.js` の `VERSION` を1つ上げる

日本語の読み間違いは `build.py` の `READ` で直す。

## 使ってよい条件

- 日本語: VOICEVOX の玄野武宏。「VOICEVOX:玄野武宏」と書けば商用でも使える（[規約](https://github.com/VOICEVOX/voicevox_vvm)）。アプリの画面の表示は消さないこと。
- 英語: Kokoro-82M の am_fenrir（Apache License 2.0）。
