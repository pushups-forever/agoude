"""セリフの声を作って voices/*.bin にまとめる。手順は README.md。

使い方: python build.py <部品のフォルダ> <作業フォルダ> [ja|en] [pushup|situp|pushup-gentle|situp-gentle|stretch|stretch-gentle|plank|plank-gentle|squat|squat-gentle ...]
"""
import hashlib, io, json, struct, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).parent
PARTS, WORK = Path(sys.argv[1]), Path(sys.argv[2])
LANGS = sys.argv[3:4] or ['ja', 'en']
PACKS = sys.argv[4:] or ['pushup', 'situp', 'pushup-gentle', 'situp-gentle', 'stretch', 'stretch-gentle', 'plank', 'plank-gentle', 'squat', 'squat-gentle']

# 読み間違えるセリフは、声にするときだけ書き方を変える。回数（{n}）は声では言わない
READ = {
    '半分しか下りてないぞ': '半分しか、おりてないぞ',
    'お前にしてはやるじゃん。でもまだ終わらせない': 'お前にしては、やるじゃん。でも、まだ終わらせない',
    'みんなこの辺でやめる。お前もか？': 'みんな、このへんでやめる。お前もか？',
    'やめ時を探してるだろ': 'やめどきを、探してるだろ',
    '今のお前、まだ中の下': '今のお前、まだ、ちゅうのげ',
    '筋トレしてる「風」だな': '筋トレしてる、ふう、だな',
    '腹筋割る前に心が割れてるぞ': '腹筋わる前に、心が割れてるぞ',
    'はい次。感想は聞いてない': 'はい、次。感想は聞いてない',
    '「うっ」じゃない。「次」だ': 'うっ、じゃない。次、だ',
    '{n}回。もう1セットで許してやる': 'もうワンセットで、許してやる',
    '{n}回で終わりか。情けないな、明日はもっとやれ': 'それで終わりか。情けないな、明日はもっとやれ',
    '{n}回で更新。次の敵は今日のお前だ': '記録更新。次の敵は、今日のお前だ',
    "{n} and you're done? Pathetic. Do better tomorrow.": "And you're done? Pathetic. Do better tomorrow.",
}
# 自動で付くアクセントが不自然なセリフは、読みとアクセントを手で決めてある（AquesTalk風記法: ' の前の音が高く、/ で区切る）
ACCENT = json.loads((HERE / 'accent.json').read_text())
def reading(key):
    return READ.get(key) or key.replace('{n}回。', '').replace('{n}秒。', '').replace('{n}回で', 'それで').replace('{n}. ', '')

def vary(key, low, high):  # セリフごとに少しずつ変えて、同じ調子が続かないようにする。作り直しても同じ値になる
    return low + (high - low) * hashlib.sha256(f'{low}{key}'.encode()).digest()[0] / 255

def japanese(lines):
    from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
    ort = Onnxruntime.load_once(filename=str(next(PARTS.glob('voicevox_onnxruntime*/lib/*.so'))))
    synth = Synthesizer(ort, OpenJtalk(str(next(PARTS.glob('open_jtalk_dic*[0-9]')))))
    for vvm in ['10.vvm', '15.vvm']:
        with VoiceModelFile.open(str(PARTS / vvm)) as model:
            synth.load_voice_model(model)
    # 煽りは太く低い声、褒めるときだけやさしい声にして、落差を出す
    GRUMPY, PLAIN = 82, 13  # 青山龍星: 不機嫌 / ノーマル
    KIND = 39               # 玄野武宏: 喜び
    for line in lines:
        key = line['key']
        praise = line['tone'] == 'praise'
        style = KIND if praise else GRUMPY if vary(key, 0, 1) < 0.75 else PLAIN
        q = synth.create_audio_query_from_kana(ACCENT[key], style) if key in ACCENT else synth.create_audio_query(reading(key), style)
        if praise:
            q.speed_scale = vary(key, 0.98, 1.04)
            q.pitch_scale = -0.03  # 喜びのままだと高くはしゃいで聞こえるので、少し落ち着かせる
            q.intonation_scale = 1.0
        else:
            q.speed_scale = vary(key, 1.04, 1.12)
            q.intonation_scale = vary(key, 1.0, 1.1)  # 元から低い声なので、高さはいじらない。抑揚も広げすぎると不自然になる
        q.pause_length_scale = 0.75
        q.pre_phoneme_length = 0.03
        q.post_phoneme_length = 0.08
        yield key, synth.synthesis(q, style), '' if praise else 'bass=g=2:f=180,'

def english(lines):
    from kokoro_onnx import Kokoro
    kokoro = Kokoro(str(PARTS / 'en/kokoro.onnx'), str(PARTS / 'en/voices.bin'))
    for line in lines:
        key = line['key']
        samples, rate = kokoro.create(reading(key), voice='am_fenrir', speed=vary(key, 1.0, 1.15), lang='en-us')
        buf = io.BytesIO()
        with wave.open(buf, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
            w.writeframes((samples.clip(-1, 1) * 32767).astype('<i2').tobytes())
        yield key, buf.getvalue(), ''

def mp3(wav, tone):  # 動きながらでも聞こえるように、小さい音を持ち上げて音量をそろえる
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '-', '-af',
        'highpass=f=60,' + tone + 'acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=7',
        '-ar', '24000', '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'],
        input=wav, stdout=subprocess.PIPE, check=True).stdout

lines = json.loads(subprocess.run(['node', HERE / 'lines.js'], stdout=subprocess.PIPE, check=True).stdout)
for lang in LANGS:
    lines[lang] = [line for line in lines[lang] if set(line['modes']) & set(PACKS)]
    made = {}
    out = WORK / lang
    out.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(2) as pool:
        jobs = [(key, pool.submit(mp3, wav, tone)) for key, wav, tone in {'ja': japanese, 'en': english}[lang](lines[lang])]
    for i, (key, job) in enumerate(jobs):
        made[key] = job.result()
        (out / f'{i:03}.mp3').write_bytes(made[key])
    (out / 'keys.json').write_text(json.dumps([[k, reading(k)] for k, _ in jobs], ensure_ascii=False))
    # 形式: 目次の長さ(4バイト) + 目次のJSON { セリフ: [始まり, 長さ] } + mp3 をつなげたもの
    for mode in PACKS:
        if not any(mode in line['modes'] for line in lines[lang]):
            continue
        index, body = {}, b''
        for line in lines[lang]:
            if mode in line['modes']:
                index[line['key']] = [len(body), len(made[line['key']])]
                body += made[line['key']]
        head = json.dumps(index, ensure_ascii=False, separators=(',', ':')).encode()
        (HERE.parent / f'{lang}-{mode}.bin').write_bytes(struct.pack('<I', len(head)) + head + body)
        print(lang, mode, len(index), 'lines', (len(head) + len(body)) // 1024, 'KB')
