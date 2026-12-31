# 通知サーバー

アプリ（GitHub Pages）の煽り通知を、各利用者の現地時間で毎日2回（はじめは12時と20時。利用者が変えられる）送る。Supabase で動く。

- サーバーが持つのは通知の宛先・時間帯・時刻だけ。通知には中身を載せず、文面は端末側の `sw.js` がその日の回数を見て選ぶ。
- 文面を変えるときは `sw.js` を直す。時刻は `push_subscribers.times`（0時からの分）に入り、15分ごとに該当する人へ送る。
- 全員に1回だけ送るときは `push_broadcasts` に現地時刻を1行入れる。文面は `notice.json` に書いて公開しておく（案は `notices/`）。公開から行き渡るまで10分ほどかかる。
- 秘密の値（VAPIDの秘密鍵、cronの合言葉）は `push_config` テーブルに入れる。このリポジトリには置かない。
- テスト: `node --experimental-strip-types --test push/test/*.test.mjs`
