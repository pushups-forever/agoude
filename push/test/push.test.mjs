import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { isPushEndpoint, isTimes, vapidHeader } from '../supabase/functions/push/lib.ts'

const sw = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8')
const { pickMessage, pickState, isDuplicate, noticeMessage, TEXT } = new Function('self', sw + ';return { pickMessage, pickState, isDuplicate, noticeMessage, TEXT }')({ addEventListener() {} })
const at = (d, h) => new Date(2026, 11, d, h)

test('回数に合わせた文面になる', () => {
  for (const lang of ['ja', 'en', 'gentle']) for (let d = 1; d <= 28; d++) for (const h of [12, 20]) {
    const day = `2026-12-${String(d).padStart(2, '0')}`
    const pick = (count, goal, on = day) => pickMessage({ day: on, count, goal, lang: lang === 'en' ? 'en' : 'ja', gentle: lang === 'gentle' }, at(d, h))
    const from = (list, n) => list.map(t => t.replace('{n}', n))
    assert.ok(TEXT[lang].zero.includes(pick(0, 30)))
    assert.ok(TEXT[lang].zero.includes(pick(12, 30, '2026-11-30')), '前日の回数は数えない')
    assert.ok(from(TEXT[lang].some, 12).includes(pick(12, 30)))
    assert.ok(from(TEXT[lang].some, 12).includes(pick(12, 0)))
    assert.ok(from(TEXT[lang].goal, 30).includes(pick(30, 30)))
  }
  assert.equal(typeof pickMessage({}, at(1, 12)), 'string')
})

test('昼と夜、昨日と今日で同じ文にならない', () => {
  for (const gentle of [false, true]) for (const count of [0, 12, 30]) for (let d = 1; d <= 28; d++) {
    const s = x => ({ day: `2026-12-${String(x).padStart(2, '0')}`, count, goal: 30, gentle, lang: 'ja' })
    assert.notEqual(pickMessage(s(d), at(d, 12)), pickMessage(s(d), at(d, 20)))
    assert.notEqual(pickMessage(s(d), at(d, 20)), pickMessage(s(d + 1), at(d + 1, 20)))
  }
})

test('時刻を変えても、1回目と2回目で同じ文にならない', () => {
  for (const times of [[420, 540], [1320, 1080], [720, 1200]]) {
    const s = { day: '2026-12-05', count: 0, goal: 30, lang: 'ja', times }
    const [a, b] = times.map(t => pickMessage(s, new Date(2026, 11, 5, 0, t + 1)))
    assert.notEqual(a, b)
  }
})

test('一斉通知の文面は、決めた時間に届いた分だけに使う', () => {
  const files = readdirSync(new URL('../notices/', import.meta.url)).map(f => new URL('../notices/' + f, import.meta.url))
  for (const file of [...files, new URL('../../notice.json', import.meta.url)]) {
    const notice = JSON.parse(readFileSync(file, 'utf8'))
    const pick = (s, h, d = 1) => noticeMessage(notice, { lang: 'ja', count: 0, ...s }, new Date(2027, 0, d, h, 1))
    const { ja, gentle, en } = notice.text
    assert.ok(ja && gentle && en)
    assert.equal(pick({}, 1), ja)
    assert.equal(pick({ day: '2026-12-31', count: 12 }, 1), ja, '大晦日の回数は数えない')
    assert.equal(pick({ day: '2027-01-01', count: 12 }, 1), notice.text.done.replace('{n}', '12回'))
    assert.equal(pick({ day: '2027-01-01', count: 12, mode: 'plank' }, 1), notice.text.done.replace('{n}', '12秒'))
    assert.equal(pick({ mode: 'squat' }, 1), notice.text.squat || ja)
    assert.equal(pick({ gentle: true }, 1), gentle)
    assert.equal(pick({ lang: 'en' }, 1), en)
    assert.equal(pick({}, 4), '')
    assert.equal(pick({}, 1, 2), '')
  }
  assert.equal(noticeMessage(null, {}, new Date()), '')
})

test('どのモードの話をするか、全モードの記録から1つ選ぶ', () => {
  const x = (mode, s) => ({ url: `https://x/${mode}/`, state: { mode, day: '2026-12-05', count: 0, goal: 30, at: 1, ...s } })
  const pick = (list, h = 20, d = 5) => pickState(list, at(d, h)).state.mode
  assert.equal(pickState([], at(5, 12)), null)
  assert.equal(pick([x('plank', { last: '2026-12-04' }), x('situp', { count: 5 })]), 'situp', '今日やったもの')
  assert.equal(pick([x('plank', { count: 40 }), x('situp', { count: 5 })]), 'situp', '目標に届いていないもの')
  assert.equal(pick([x('plank', { count: 40 }), x('situp', {})]), 'plank')
  const old = [x('plank', { last: '2026-12-04' }), x('situp', { last: '2026-12-01' }), x('squat', { last: '2026-10-01', at: 9 })]
  const seen = new Set([5, 6].flatMap(d => [12, 20].map(h => pick(old, h, d))))
  assert.deepEqual([...seen].sort(), ['plank', 'situp'], '最近やったモードだけを順番に')
  assert.equal(pick([x('plank', {}), x('squat', { at: 9 })]), 'squat', '何もやっていなければ最後に開いたもの')
  assert.deepEqual(pickState([x('plank', { last: '2026-12-04', times: [0, 30] }), x('squat', { at: 9, times: [60, 90] })], at(5, 12)).state.times, [60, 90])
})

test('直前に別の登録が受け取っていたら重複とみなす', () => {
  const now = Date.now(), last = { scope: 'https://x/', at: now - 1000 }
  assert.equal(isDuplicate(last, 'https://x/squat/', now), true)
  assert.equal(isDuplicate(last, 'https://x/', now), false, '自分自身は消さない')
  assert.equal(isDuplicate(null, 'https://x/', now), false)
  assert.equal(isDuplicate(last, 'https://x/squat/', now + 8 * 3600000), false, '前の時刻の記録では消さない')
})

test('時刻は15分きざみで1つか2つだけ受け付ける', () => {
  for (const ok of [[720, 1200], [0], [1425, 15]]) assert.ok(isTimes(ok))
  for (const bad of [[], [721], [1440], [-15], [0, 15, 30], ['720'], '720', [7.5]]) assert.equal(isTimes(bad), false)
})

test('本物の通知サービス以外は拒否する', () => {
  assert.ok(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc'))
  assert.ok(isPushEndpoint('https://web.push.apple.com/abc'))
  for (const bad of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://web.push.apple.com.evil.com/', 'https://localhost/', null])
    assert.equal(isPushEndpoint(bad), false)
})

test('VAPIDの署名が公開鍵で検証できる', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pub = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url')
  const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const header = await vapidHeader('https://fcm.googleapis.com', pub, d)
  const [, h, c, s, k] = header.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/)
  assert.equal(k, pub)
  assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://fcm.googleapis.com')
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${c}`)))
})

test('スクワットは専用の文面になる', () => {
  const s = { day: '2026-12-05', count: 0, goal: 20, lang: 'ja', mode: 'squat' }
  assert.ok(TEXT.squat.zero.includes(pickMessage(s, at(5, 12))))
  assert.ok(TEXT.gentle.zero.includes(pickMessage({ ...s, gentle: true }, at(5, 12))))
})

test('ストレッチとプランクは秒数の文面になる', () => {
  for (const mode of ['stretch', 'plank']) for (const [gentle, key] of [[false, mode], [true, mode + 'Gentle']]) for (const [count, list] of [[0, 'zero'], [20, 'some'], [60, 'goal']]) {
    const s = { day: '2026-12-05', count, goal: 60, lang: 'ja', mode, gentle }
    assert.ok(TEXT[key][list].map(t => t.replace('{n}', count)).includes(pickMessage(s, at(5, 12))))
    assert.notEqual(pickMessage(s, at(5, 12)), pickMessage(s, at(5, 20)))
  }
})
