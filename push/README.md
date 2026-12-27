# 通知サーバー

アプリ（GitHub Pages）の煽り通知を、各利用者の現地時間で毎日12時と20時に送る。Supabase で動く。

- サーバーが持つのは通知の宛先と時間帯だけ。通知には中身を載せず、文面は端末側の `sw.js` がその日の回数を見て選ぶ。
- 文面を変えるときは `sw.js`、時刻を変えるときは `due_endpoints`（SQL）と `sw.js` の `isNight` を直す。
- 秘密の値（VAPIDの秘密鍵、cronの合言葉）は `push_config` テーブルに入れる。このリポジトリには置かない。
- テスト: `node --experimental-strip-types --test push/test/*.test.mjs`
