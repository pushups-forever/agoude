// 腕立て・腹筋・ストレッチ・プランク・スクワットの途中と終了時のセリフ。日本語版と英語版で共用。[日本語, 英語] の組で並べる。
// 日本語の「|」は、そこで折り返してよい印（画面には出ない）。{n} には回数が入る。
const Taunts = (() => {
  // いつでも出る
  const ANY = [
    ['そんなんで終わり？', 'Is that all?'],
    ['アゴが浮いてるぞ', "That's not a push up, buddy."],
    ['まだいけるだろ、甘えるな', 'Come on, who calls that a push up?'],
    ['それ腕立てじゃなくて|ただの前傾だろ', "That's not a push up."],
    ['その程度で息切れか？', 'Push! Push!'],
    ['もっと沈めろ', "Go lower, you're barely bending your arms."],
    ['床が恋しいのか？', "That's why she left you."],
    ['情けない、もう一回', 'Pathetic. One more.'],
    ['ほら、あと少しだろ', 'Come on, just a little more.'],
    [null, 'Huss! Huss!'],
    ['腕、曲がってないぞ', 'Bend your arms. Both of them.'],
    ['今のは|数えたくなかった', "I didn't want to count that one."],
    ['ケツが上がってるぞ', 'Get your butt down.'],
    ['腰が落ちてる。橋なら崩壊だ', 'Your hips are sagging. Fix it.'],
    ['休んでいいって|誰が言った？', 'Who said you could rest?'],
    ['スマホの方が|まだ根性ある', 'Your phone has more grit than you.'],
    ['プルプルしてるな。生まれたての子鹿か', 'Shaking like a newborn deer.'],
    ['重力に負けるな', 'Gravity is winning.'],
    ['遅い。寝てるのか？', 'Too slow. Are you napping?'],
    ['それが全力か？嘘だろ', "That's your max? No way."],
    ['言い訳は|終わってからにしろ', 'Save the excuses for later.'],
    ['顔だけは|頑張ってるな', 'At least your face is working hard.'],
    ['お前の本気、まだ来ないの？', 'Is your real effort running late?'],
    ['昨日の自分が|笑ってるぞ', "Yesterday's you is laughing."],
    ['画面を舐めるな。アゴをつけろ', 'Chin, not tongue.'],
    ['床と仲良くなるな', 'Stop making friends with the floor.'],
    ['三日坊主の顔してるぞ', 'You look like a quitter. Prove me wrong.'],
    ['筋肉が留守だぞ', 'Your muscles called in sick.'],
    ['準備運動はもういい', 'Enough warming up.'],
    ['口じゃなくて|腕を動かせ', 'Less talking, more pushing.'],
    ['ため息は|回数に入らない', "Sighs don't count as reps."],
    ['その腕、飾りか？', 'Are those arms just for show?'],
    ['楽な方に逃げるな', 'Stop looking for the easy way out.'],
    ['今やめようとしただろ', 'You just thought about quitting.'],
    ['見てるぞ', "I'm watching you."],
    ['ジムの会費より|安い根性だな', 'Your willpower is on clearance.'],
    ['おい、止まるな', "Hey. Don't stop."],
    ['布団に帰りたいか？ダメだ', 'Miss your bed? Too bad.'],
    ['もっと胸を張れ。気持ちもだ', 'Chest up. Ego down.'],
    ['筋トレしてる|「風」だな', 'Nice push-up impression.'],
    ['誰も見てないと|思ってるだろ', 'You think nobody saw that?'],
    ['痛い？じゃあ効いてるな、とはまだ言えない', 'You call that burn? Not yet.'],
    ['気合いを|家に忘れたか？', 'Did you forget your effort at home?'],
    ['スクロールしてる時の|体力はどこいった', 'You scroll for hours. Push for seconds.'],
    ['汗が足りない', "I don't see enough sweat."],
    ['言われなくてもやれ', "I shouldn't have to tell you."],
    ['そのフォーム、誰に習った？', 'Who taught you that form?'],
    ['沈んで、上がれ。それだけだ', "Down. Up. It's not complicated."],
    ['明日やる？それ昨日も聞いた', '"Tomorrow"? You said that yesterday.'],
    ['弱音は|聞こえない設定だ', 'Whining is on mute.'],
    ['もう一回って|言われる前にやれ', 'Do one more before I say it.'],
    ['腕が文句言ってる？無視しろ', 'Arms complaining? Ignore them.'],
    ['カメの方が速い', 'A turtle would lap you.'],
    ['それで強くなれると|思うか？', 'You think that builds muscle?'],
    ['半分しか|下りてないぞ', 'Half reps get half results.'],
    ['元カレ・元カノに|見せられるか、その腕', 'Your ex would not be impressed.'],
    ['やる気スイッチ、壊れてるのか？', 'Is your on switch broken?'],
    ['悔しかったら|上がってこい', 'Mad? Good. Push.'],
    ['根性の在庫切れか？', 'Out of guts already?'],
    ['手を抜いたの、バレてるぞ', 'I saw you cheat that one.'],
    ['その細い声で|気合い入るか', 'Louder. With your arms.'],
    ['座布団の方が|まだ厚みある', "I've seen cushions with more fight."],
    ['ペース落ちてるぞ', "You're slowing down."],
    ['時計を見るな。時間は助けてくれない', "The clock won't save you."],
    ['お前の限界、浅いな', 'Your limit is adorable.'],
    ['やめる理由を探すな', 'Stop shopping for excuses.'],
    ['床の掃除しに|来たのか？', 'Are you here to dust the floor?'],
    ['泣くのは|終わってからだ', 'Cry later. Push now.'],
    ['腕立てに謝れ', 'Apologize to push-ups.'],
    ['黙って次', 'Shut up. Next.']
  ];
  // 序盤（10回目まで）
  const EARLY = [
    ['もう疲れた顔するな', "Don't look tired already."],
    ['まだ始まってもいない', "We haven't even started."],
    ['片手で数えられるうちは|黙ってやれ', 'Still in single digits. Keep quiet.'],
    ['ここで息切れは|恥だぞ', 'Out of breath? Now? Embarrassing.'],
    ['これ、まだ挨拶な', 'This is just hello.'],
    ['一桁でドヤ顔するな', "Don't get cocky in single digits."],
    ['エンジンかかるの|遅いな', "Slow engine you've got there."],
    ['まさか二桁|いかないつもりか？', "You're not even going to hit ten?"],
    ['小学生でも|ここは通過する', 'Kids get past this part.'],
    ['今やめたら|伝説になるぞ。悪い意味で', 'Quit now and be a legend. The bad kind.'],
    ['その回数、人に言えるか？', 'Would you say that number out loud?'],
    ['まだ汗も|かいてないだろ', "You're not even sweating."],
    ['序盤で手を抜くやつは|最後も抜く', 'Lazy start, lazy finish.'],
    ['ウォームアップで|死ぬな', "Don't die in the warm-up."],
    ['期待してないから、驚かせてみろ', 'I expect nothing. Surprise me.']
  ];
  // 中盤（30回目まで）
  const MIDDLE = [
    ['お、まだいたのか', "Oh, you're still here?"],
    ['みんなこの辺でやめる。お前もか？', 'Most people quit here. You too?'],
    ['腕が重い？やっと始まったな', 'Arms heavy? Now it starts.'],
    ['二桁で満足するな', 'Double digits. So what?'],
    ['フォームが|崩れてきたぞ。ごまかすな', "Your form is slipping. Don't fake it."],
    ['ここでやめたら|普通の人', "Stop here and you're average."],
    ['さっきまでの勢いは|どうした', 'Where did all that energy go?'],
    ['心が先に|折れてるぞ', 'Your mind quit before your arms did.'],
    ['きついのは知ってる。で？', "It's hard. And?"],
    ['やめ時を|探してるだろ', "You're looking for a nice number to stop at."],
    ['ちょっとだけ見直した。ちょっとだけな', 'Slightly impressed. Slightly.'],
    ['休憩？そんなボタンはない', "There's no pause button."],
    ['今のお前、まだ中の下', 'Still below average. Move.'],
    ['腕じゃなくて|根性の問題だ', "It's not your arms. It's you."],
    ['止まったら負け。もう負けたいのか？', 'Stop and you lose. Is that the plan?']
  ];
  // 終盤（31回目から）
  const LATE = [
    ['まだ動くのか。しぶといな', 'Still moving? Stubborn.'],
    ['腕がちぎれる？ちぎれてから言え', 'Arms falling off? They look attached.'],
    ['ここからの一回は|重いぞ', 'Every rep counts double from here.'],
    ['調子に乗るな。まだ途中だ', "Don't celebrate. You're not done."],
    ['限界って言葉、もう忘れろ', 'Forget the word "limit".'],
    ['そこまで来て|逃げるのか？', 'You came this far to run away?'],
    ['認めたくないが、悪くない', 'I hate to admit it. Not bad.'],
    ['震えてるな。いい景色だ', "You're shaking. Beautiful."],
    ['明日の筋肉痛、楽しみにしとけ', 'Enjoy being sore tomorrow.'],
    ['煽るネタが|減ってきたじゃないか', "You're running me out of insults."],
    ['今やめたら|一生後悔な', 'Quit now, regret it all week.'],
    ['最初のお前なら、もう寝てる', 'The old you would be in bed by now.'],
    ['顔がやばいぞ。そのままいけ', 'Your face looks terrible. Keep going.'],
    ['やっと人間らしい|腕立てになった', 'Finally, a real push-up.'],
    ['俺が止めるまで|止まるな', 'You stop when I say stop.']
  ];
  // 5回に1回だけ褒める。煽りの合間に急に出すので落差が効く
  const PRAISE = [
    ['おい、今のは|悪くなかったぞ', "OK, that wasn't half bad."],
    ['今の一回、完璧', 'That one was perfect.'],
    ['え、うまくない？', "Wait, you're actually good at this."],
    ['正直、見直した', "Honestly? I'm impressed."],
    ['その調子。…今のは忘れろ', 'Keep it up. ...Forget I said that.'],
    ['フォーム、綺麗だな', 'Beautiful form.'],
    ['かっこいいぞ、今のお前', 'You look strong right now.'],
    ['ちゃんと強くなってる', "You're getting stronger. I can tell."],
    ['やるじゃん', 'Okay, I see you.'],
    ['お前ならできると|思ってた', 'I always knew you could do it.'],
    ['今日来ただけで|えらい', 'Proud of you for showing up.'],
    ['今の、録画したかった', 'I wish I had that one on video.'],
    ['ごめん、言いすぎた', 'Sorry. I was too harsh.'],
    ['その腕、好きだわ', 'Love those arms.'],
    ['いいぞ。誰にも言うなよ', "Nice. Don't tell anyone I said that."],
    ['今のは|お手本にしたい', 'That one belongs in a textbook.'],
    ['努力してるの、ちゃんと見てる', 'I see the work you put in.'],
    ['最高。はい、褒めるの終わり', 'Amazing. OK, compliment over.'],
    ['泣きそう。いい腕立てだ', "I'm tearing up. What a push-up."],
    ['昨日のお前より|確実に強い', 'Stronger than yesterday. No doubt.']
  ];
  // その回数ちょうどで出る
  const AT = {
    1: ['1回で褒めて|もらえると思うな', 'One. Want a medal?'],
    5: ['5回。まだ誰にも|自慢できない', "Five. Don't tell anyone yet."],
    10: ['やっと本気|出てきたな', 'What are you waiting for?'],
    15: ['15回。ここで満足したら|終わりだ', "Fifteen. Don't you dare get comfortable."],
    20: ['悪くない。でも止まるな', 'Not bad. Lock in.'],
    25: ['25回。やめるには|中途半端だな', 'Twenty-five. Awkward place to stop.'],
    30: ['ここからが本番だ', "Now we're talking."],
    40: ['40回。50が見えたな。逃げるなよ', "Forty. You can see fifty. Don't run."],
    50: ['お前にしては|やるじゃん。でもまだ|終わらせない', "Surprisingly good. We're still not done."],
    60: ['60回。どうした、今日は別人か？', 'Sixty. Who are you today?'],
    70: ['70回。ちょっと|怖くなってきた', "Seventy. Okay, you're scaring me."],
    80: ['80回。ここで止まるやつは|いない', 'Eighty. Nobody stops at eighty.'],
    90: ['90回。あと10回。逃げたら一生言う', "Ninety. Ten more. I'll never let it go."],
    100: ['100回。…今日だけは|黙ってやる', "One hundred. Fine. I'll shut up today."],
    150: ['150回。アゴ、大丈夫か？', 'One fifty. Is your chin okay?'],
    200: ['200回。もうお前が|煽る側だ', 'Two hundred. You do the trash talk now.']
  };
  const ALMOST_GOAL = ['あと1回で目標だ。ここで止まったら|笑う', "One away from your goal. Stop now and I'll laugh."];
  const GOAL = ['目標達成。で、それで終わりか？', "Goal hit. So that's it?"];
  const BEST = ['自己ベスト更新。まだ止まるな', "New personal best. Don't stop now."];
  // 終わりボタンを押したとき
  const END_ZERO = [
    ['0回で終わりか。何もしてないだろ', "Zero reps and you're done? You did nothing."],
    ['0回。スタート|押しただけだな', 'Zero. You pressed a button. Congrats.'],
    ['アゴすらつけずに|帰るのか', 'Leaving without a single chin tap?']
  ];
  const END = [
    ['{n}回で終わりか。情けないな、明日はもっとやれ', "{n} and you're done? Pathetic. Do better tomorrow."],
    ['{n}回。床も|がっかりしてるぞ', '{n}. Even the floor is disappointed.'],
    ['{n}回。もう無理？まだ喋れるだろ', "{n}. Can't anymore? You can still talk."],
    ['{n}回。もう1セットで|許してやる', "{n}. One more set and I'll forgive you."],
    ['{n}回。自己ベストの自分に|謝れ', '{n}. Apologize to your personal best.'],
    ['{n}回。明日の自分に|押し付けるな', "{n}. Don't dump the rest on tomorrow."]
  ];
  const END_BEST = [
    ['{n}回。自己ベスト更新だ。次はそれを超えろ', '{n}. New personal best. Beat it next time.'],
    ['{n}回。自己ベスト。まぐれじゃないなら|明日もやれ', "{n}. New best. Prove it wasn't luck."],
    ['{n}回。やるじゃん。今日だけ褒めてやる', '{n}. New best. One compliment, today only.'],
    ['{n}回で更新。次の敵は|今日のお前だ', '{n}. New best. Now you have to beat this.']
  ];

  const PUSHUP = { ANY, EARLY, MIDDLE, LATE, PRAISE, AT, END_ZERO };

  // 腹筋モード。腕やアゴの話が出るものは差し替え、残りは腕立てと共用する
  const SITUP = {
    ANY: [
      ['そんなんで終わり？', 'Is that all?'],
      ['首で引っ張るな。腹で起きろ', 'Stop yanking your neck. Use your abs.'],
      ['勢いで|ごまかしただろ', 'That was momentum, not abs.'],
      ['お、起きた。|二度寝するなよ', "Oh, you're up. Don't go back to bed."],
      ['近くで見ると|余裕ない顔だな', 'You look worse up close.'],
      ['その顔、|誰にも見せるなよ', "Don't let anyone see that face."],
      ['カメラ目線はいい。|腹に集中しろ', 'Stop posing. Start crunching.'],
      ['今の、寝返りか？', 'Was that a sit-up or did you roll over?'],
      ['腹筋が|留守だぞ', 'Your abs called in sick.'],
      ['もっと上がれ', 'Higher.'],
      ['ゆっくり下りろ。|落ちるな', "Lower yourself. Don't just drop."],
      ['毎朝その勢いで|起きろよ', 'Wish you got out of bed like that.'],
      ['腹筋割る前に|心が割れてるぞ', 'The only thing cracking is your spirit.'],
      ['膝の方が|頑張ってるぞ', 'Your knees are doing more work than you.'],
      ['スマホ落とすなよ。|根性も', "Don't drop the phone. Or the effort."],
      ['目が合ったな。|次', 'We made eye contact. Next.'],
      ['また会ったな。|遅かったじゃないか', 'You again. What took you so long?'],
      ['息止めるな。|吐いて上がれ', 'Breathe out on the way up.'],
      ['笑わせるな。|それが全力か', "That's your max? No way."],
      ['言い訳は|終わってからにしろ', 'Save the excuses for later.'],
      ['昨日の自分が|笑ってるぞ', "Yesterday's you is laughing."],
      ['床と仲良くなるな', 'Stop making friends with the floor.'],
      ['手で膝を|引っ張っただろ', 'Did you just pull on your knees?'],
      ['腹筋に謝れ', 'Apologize to your abs.'],
      ['見てるぞ。|カメラだからな', "I'm watching. Literally."],
      ['楽な方に逃げるな', 'Stop looking for the easy way out.'],
      ['今やめようとしただろ', 'You just thought about quitting.'],
      ['お前の限界、浅いな', 'Your limit is adorable.'],
      ['やめる理由を探すな', 'Stop shopping for excuses.'],
      ['黙って次', 'Shut up. Next.'],
      ['布団から出る時も|その勢いでいけ', 'Try that energy when your alarm goes off.'],
      ['今のは腹筋か？|寝起きか？', 'Was that a sit-up or your morning?'],
      ['背中が|布団を探してるぞ', 'Your back is looking for the bed.'],
      ['枕は出ないぞ', "No, you don't get a pillow."],
      ['掛け布団|持ってこようか？', 'Should I get you a blanket?'],
      ['二度寝の才能だけは|あるな', 'You do have a gift for going back to bed.'],
      ['下りる時だけ|速いな', "You're only fast on the way down."],
      ['戻るの早いな。|床に磁石でも入ってるのか？', 'Is there a magnet in that floor?'],
      ['背中、床に|貼り付いてるぞ', 'Your back is glued to the floor.'],
      ['その角度、|会釈か？', 'Was that a sit-up or a polite nod?'],
      ['おじぎなら|他でやれ', 'Bow somewhere else.'],
      ['今のは|うなずいただけだろ', 'You just nodded at me.'],
      ['上がったのは|アゴだけだぞ', 'Only your chin came up.'],
      ['鼻の穴しか|見えなかったぞ', 'All I saw was nostrils.'],
      ['その顔、|証明写真に使えないぞ', 'Do not use that face for your passport.'],
      ['眉毛だけ|筋トレしてるな', 'Your eyebrows are getting a great workout.'],
      ['歯を食いしばる前に|腹を使え', 'Unclench your teeth. Clench your abs.'],
      ['髪型は合格。|腹筋は不合格', 'Hair: pass. Abs: fail.'],
      ['カメラ越しでも|弱さが伝わる', 'I can feel the weakness through the lens.'],
      ['録画してたら|消してやるレベルだ', "If I were recording, I'd delete that."],
      ['俺は膝の間、|お前は言い訳の間', "I'm stuck between your knees. You're stuck between excuses."],
      ['膝、震えてるぞ。|落としたら許さない', 'Your knees are shaking. Do not drop me.'],
      ['こっちは|挟まれて頑張ってんだぞ', "I'm the one being squeezed here."],
      ['スマホに見下ろされる|気分はどうだ？', 'How does it feel to be looked down on by a phone?'],
      ['反動は|回数泥棒だ', 'Swinging is stealing reps.'],
      ['腕を振るな。|飛ぶ気か？', "Stop flapping. You won't take off."],
      ['足が浮いてるぞ。|逃げる気か？', 'Feet down. Going somewhere?'],
      ['丸まれ。|板か、お前は', "Curl up. You're not a plank of wood."],
      ['背中を丸めろ。|人生は丸めるな', 'Round your back. Not your numbers.'],
      ['ヘソを見ろ。|サボり跡が見えるぞ', "Look at your belly button. It's disappointed."],
      ['腹に力入れろ。|顔じゃない', 'Tighten your abs. Not your face.'],
      ['腹筋が|既読スルーしてるぞ', 'Your abs left you on read.'],
      ['腹筋に|連絡ついたか？', 'Have you heard back from your abs yet?'],
      ['腹筋、|今日有給か？', 'Did your abs take the day off?'],
      ['シックスパック？|まだワンパックだろ', "Six-pack? Let's start with one."],
      ['割れる予定、|いつ入れる？', 'When are those abs scheduled to arrive?'],
      ['腹筋が割れる前に|日が暮れる', 'The sun will set before you see abs.'],
      ['起き上がりこぼしの方が|優秀だ', 'A roly-poly toy does this better.'],
      ['赤ちゃんでも|寝返りは打つぞ', 'Babies roll over better than that.'],
      ['ラッコの方が|腹使ってるぞ', 'Sea otters use their abs more than you.'],
      ['ひっくり返った|カメか？', 'Are you a turtle stuck on its back?'],
      ['セミの最期みたいな|動きだな', 'You move like a bug on its back.'],
      ['ゾンビの方が|スッと起きるぞ', 'Zombies get up smoother than that.'],
      ['ドラキュラを見習え。|一発で起きるぞ', 'Dracula sits up in one go. Learn from him.'],
      ['息してるか？|じゃあ次', 'Still breathing? Good. Next.'],
      ['うめき声で|数は増えない', "Groaning doesn't add reps."],
      ['「うっ」じゃない。|「次」だ', 'Not "ugh". "Next".'],
      ['遅い。|スロー再生か？', 'Are you playing in slow motion?'],
      ['通信環境か？|お前が重いだけか？', 'Is it lag, or is it just you?'],
      ['お前の腹筋、|読み込み中だな', 'Your abs are still loading.'],
      ['やる気、|充電切れか？', 'Motivation at 1%?'],
      ['俺のバッテリーの方が|長持ちするぞ', 'My battery will outlast you.'],
      ['通知は無視できても|俺は無視できないぞ', 'You can ignore notifications. Not me.'],
      ['ソファなら|昨日も行っただろ', 'You already saw the couch yesterday.'],
      ['その根性、|薄型だな', 'Ultra-thin willpower. Impressive.'],
      ['今の、|ノーカンにしたかった', 'I wanted to not count that one.'],
      ['おまけで|数えてやったぞ', 'That one was charity.'],
      ['審判が俺で|よかったな', "Lucky for you, I'm the ref."],
      ['今のは|貸しだからな', 'You owe me for that one.'],
      ['線ギリギリだったぞ。|ケチるな', "Barely over the line. Don't be cheap."],
      ['天井と俺、|どっちが好きなんだ', 'Choose. Me or the ceiling.'],
      ['次はもっと|いい顔で来い', 'Come back with a better face.'],
      ['はい次。|感想は聞いてない', "Next. I didn't ask how it felt."],
      ['文句は|腹に言え', 'Complain to your abs.'],
      ['頭だけ来るな。|体も連れてこい', 'You brought your head. Bring the rest.'],
      ['根性、|洗濯で縮んだか？', 'Did your willpower shrink in the wash?']
    ],
    EARLY: [
      ['もう疲れた顔するな。|映ってるぞ', "Don't look tired already. I can see you."],
      ['まだ始まってもいない', "We haven't even started."],
      ['一桁でドヤ顔するな', "Don't get cocky in single digits."],
      ['これ、まだ挨拶な', 'This is just hello.'],
      ['まさか二桁|いかないつもりか？', "You're not even going to hit ten?"],
      ['起き上がっただけで|満足するな', 'Sitting up once is called waking up.'],
      ['期待してないから、驚かせてみろ', 'I expect nothing. Surprise me.'],
      ['布団から出て|まだ数秒だぞ', 'You left the bed seconds ago.'],
      ['まだ目覚ましの|一回目だぞ', 'This is just the first alarm.'],
      ['もうスヌーズか？', 'Hitting snooze already?'],
      ['もう無理って顔、|早すぎるだろ', 'Way too early for that face.'],
      ['腹筋が|自己紹介してる段階だ', 'Your abs are still introducing themselves.'],
      ['今日の腹筋、|体験版か？', 'Is this the free trial?'],
      ['ここで終わったら|ただの起床だ', 'Stop here and all you did was wake up.'],
      ['まだ寝ぐせも|直ってないぞ', 'You still have bed head.']
    ],
    MIDDLE: [
      ['お、まだいたのか', "Oh, you're still here?"],
      ['腹が熱い？|やっと始まったな', 'Abs burning? Now it starts.'],
      ['みんなこの辺でやめる。お前もか？', 'Most people quit here. You too?'],
      ['上がる高さ、|減ってきたぞ', "You're not coming up as high anymore."],
      ['ここでやめたら|普通の人', "Stop here and you're average."],
      ['きついのは知ってる。で？', "It's hard. And?"],
      ['さっきより|顔が必死だな', 'Your face got a lot more desperate.'],
      ['布団が恋しい頃だろ。|まだ会わせない', "Missing your bed? You can't see it yet."],
      ['ここで寝たら|朝まで起きないだろ', "Lie down now and you're gone till morning."],
      ['腹が|会議を始めたな。|議題は「撤退」', 'Your abs called a meeting. Topic: retreat.'],
      ['腹筋から|苦情が来てるぞ', "We're getting complaints from your abs."],
      ['やめ時を|探してるだろ', "You're looking for a nice number to stop at."],
      ['下りたまま|戻らない気だろ', "You're planning to stay down, aren't you?"],
      ['反動が|増えてきたぞ', 'I see more swing and less abs.'],
      ['顔が|別人になってきたぞ', "Face ID wouldn't recognize you now."]
    ],
    LATE: [
      ['まだ動くのか。しぶといな', 'Still moving? Stubborn.'],
      ['明日、笑うと|腹が痛いぞ。楽しみだな', "Laughing will hurt tomorrow. You're welcome."],
      ['顔がやばいぞ。そのままいけ', 'Your face looks terrible. Keep going.'],
      ['調子に乗るな。まだ途中だ', "Don't celebrate. You're not done."],
      ['認めたくないが、悪くない', 'I hate to admit it. Not bad.'],
      ['煽るネタが|減ってきたじゃないか', "You're running me out of insults."],
      ['俺が止めるまで|止まるな', 'You stop when I say stop.'],
      ['今日の布団は|最高に気持ちいいぞ。|まだだけどな', 'Your bed will feel amazing tonight. Not yet.'],
      ['明日、布団から|出られないぞ', "You won't be able to get out of bed tomorrow."],
      ['くしゃみが怖い|体になってきたな', "You'll fear every sneeze tomorrow."],
      ['腹筋、|やっと出勤したな', 'Your abs finally showed up to work.'],
      ['その顔、|待ち受けにしたい', 'I want that face as my wallpaper.'],
      ['まだ起きるのか。|布団が泣いてるぞ', 'Still getting up? Your bed is crying.'],
      ['俺の方が|膝から落ちそうだ', "I'm about to fall off your knees here."],
      ['もう床に|人型ついてるだろ', 'There must be a you-shaped dent in that floor.']
    ],
    PRAISE: [
      ['今の一回、完璧', 'That one was perfect.'],
      ['いい顔してるじゃん', 'Now that is a good face.'],
      ['え、うまくない？', "Wait, you're actually good at this."],
      ['正直、見直した', "Honestly? I'm impressed."],
      ['ちゃんと|腹で上がってる', 'That was all abs. Nice.'],
      ['会うたびに|強くなってるな', 'You look stronger every time you come up.'],
      ['今日来ただけで|えらい', 'Proud of you for showing up.'],
      ['その調子。…今のは忘れろ', 'Keep it up. ...Forget I said that.'],
      ['努力してるの、ちゃんと見てる', 'I see the work you put in.'],
      ['最高。はい、褒めるの終わり', 'Amazing. OK, compliment over.'],
      ['布団に勝ったな。|えらい', 'You beat the bed. Proud of you.'],
      ['その起き方、|惚れる', 'I could fall for a sit-up like that.'],
      ['腹筋、|絶対喜んでる', 'Your abs are loving this.'],
      ['今の角度、|美しい', 'What a beautiful angle.'],
      ['上がってくるの、|待ってた', 'I was looking forward to seeing you up here.'],
      ['今日のお前、|仕上がってる', "You're looking sharp today."],
      ['必死な顔、|かっこいいぞ', 'Effort looks good on you.'],
      ['膝の間、|特等席だわ', 'Best seat in the house, right here.'],
      ['今夜は胸張って|布団に入れるな', "You've earned your bed tonight."],
      ['ごめん、言いすぎた', 'Sorry. I was too harsh.'],
      ['正直、|ファンになりそう', 'Honestly, I might become a fan.'],
      ['天才か？|…取り消す', 'Are you a genius? ...I take it back.']
    ],
    AT: { ...AT, 150: ['150回。|腹、まだあるか？', 'One fifty. Do you still have abs?'] },
    END_ZERO: [
      ['0回で終わりか。何もしてないだろ', "Zero reps and you're done? You did nothing."],
      ['0回。|寝ただけだな', 'Zero. You just lay down.'],
      ['膝に挟んだだけで|帰るのか', 'You held a phone with your knees. Congrats.']
    ]
  };
  // 腹筋で寝たまま上がってこないとき
  const REST = [
    ['寝るな', 'Wake up.'],
    ['おい、|そこは布団じゃない', "Hey. That's not a bed."],
    ['天井に|何か書いてあるか？', 'Something interesting on the ceiling?'],
    ['休んでいいって|誰が言った？', 'Who said you could rest?'],
    ['顔、待ってるんだけど', "I'm waiting for that face."],
    ['おやすみ。|って言うと思ったか？', 'Good night. Just kidding. Up.'],
    ['床に|住むつもりか？', 'Do you live on the floor now?'],
    ['起きろ。朝だぞ', 'Rise and shine.'],
    ['死んだふりは|通じないぞ', "Playing dead won't work."],
    ['膝だけ|頑張ってるな', 'Only your knees are working.'],
    ['布団じゃないって|言ったよな？', "I told you, that's not a bed."],
    ['布団なら|あと100回やってからだ', 'Bed? A hundred more first.'],
    ['床を布団に|するな', 'Stop turning the floor into a bed.'],
    ['敷布団の|つもりか？', "You think that's a mattress?"],
    ['毛布は|かけてやらないぞ', "I'm not tucking you in."],
    ['枕を|探すな', 'Stop looking for a pillow.'],
    ['子守唄でも|歌おうか？', 'Want a lullaby?'],
    ['いびき、|聞こえてるぞ', 'I can hear you snoring.'],
    ['スヌーズは|5秒までだ', "Snooze is five seconds. Time's up."],
    ['二度寝は|別料金だ', 'Going back to sleep costs extra.'],
    ['チェックアウトの|時間だぞ', 'Checkout time.'],
    ['おい、|ここは旅館じゃない', 'This is not a hotel.'],
    ['夢の中では|100回やったのか？', 'Did a hundred in your dreams?'],
    ['羊を数えるな。|腹筋を数えろ', 'Count sit-ups, not sheep.'],
    ['今のは瞬きか？|昼寝か？', 'Was that a blink or a nap?'],
    ['背中、|根が生えたか？', 'Growing roots down there?'],
    ['その床、|家賃払ってるのか？', 'Are you paying rent for that floor?'],
    ['天井は|数を増やしてくれないぞ', "The ceiling won't do your reps."],
    ['俺を挟んだまま|寝るな', "Don't fall asleep with me between your knees."],
    ['もしもし？|腹筋いますか？', 'Hello? Are your abs home?'],
    ['おーい。|顔、忘れそうだぞ', "Hey. I'm forgetting your face."],
    ['目覚まし、|鳴ってるぞ。俺だ', "Your alarm is ringing. It's me."],
    ['起きないなら|パジャマに着替えてこい', 'Might as well put on pajamas.']
  ];
  // ストレッチ（前屈）モード。回数ではなく、カメラで見えた動きに合わせて言う。日本語版だけ。
  // 膝や背中のことを言い切るセリフは、カメラで確かめたとき（KNEE など）だけに入れる
  // 痛みを我慢させる言い方は入れない（無理に伸ばすとけがをするため）
  const ja = (...lines) => lines.map(line => [line, null]);
  const STRETCH = {
    // 構えるまで。スマホは床に立てかけてあり、本人は2mほど離れている
    FAR: ja('全身が映ってないぞ。|もう少し離れろ', '頭から足まで|全部見せろ。|もう少し下がれ'),
    SIT: ja('床に座れ。|脚を伸ばして待ってろ'),
    UP: ja('まだ早い。|一回まっすぐ座れ'),
    HINT_FRONT: ja('手を前に、|少しずつ|歩かせてみろ', 'おへそから|前に出ろ。|少しでいい'),
    LOST: ja('見えなくなったぞ。|全身をカメラに入れろ'),
    // 膝が曲がっているとき。3回に1回は、痛みを我慢させないために KNEE_EASY
    KNEE: ja('膝、|曲がってるぞ', '膝を伸ばせ。|ズルは見えてるぞ', '膝が曲がってる分は|記録に入れないぞ', '今、膝で|ごまかしたな？', '膝を伸ばして、|もう一回だ'),
    KNEE_OK: ja('よし、膝が伸びた。|そのままだ', 'それだ。|膝はそうやって使え'),
    KNEE_EASY: ja('伸ばせないなら、|浅くていい。|痛くなる手前で止めろ'),
    // 曲げはじめて、数え始めたとき
    ENTER: ja('来たな。|見せてみろ', 'よし、数えるぞ。|逃げるなよ', 'お、曲がった。|少しだけな', 'そこから|どこまで来れる？', 'お、倒れてきた。|まだ浅いけどな', 'スタートだ。|息は止めるな', 'やっと|お辞儀が始まったな', 'おかえり。|今度は長くいろよ'),
    // 前より深く倒れたとき
    DEEPER: ja('お、|今ちょっと|深くなったな', '深くなった。|やればできる|じゃないか', 'それだ。|今の、もう一回', '今の動きを|待ってた', '来てる来てる。|まだ来れるだろ', 'お、伸びた。|ゴムくらいにはなったな', '息を吐いたら|伸びただろ', '今の動き、|ちゃんと見てたぞ', 'じわじわ来るな。|嫌いじゃない', 'いいぞ。|ゆっくりでいい'),
    // 倒れたまま動きが止まったとき
    STUCK: ja('そんなもんか？', '止まったな。|そこが終点か？', 'そこから|動く予定はあるか？', '固まってるぞ。|石像か？', '写真かと思った。|動いてるか？', '停止中か？|電車なら遅延だぞ', '一ミリも|動いてないぞ', '画面が固まったのか？|お前が固いのか？', 'おい、|まだ途中だろ', 'そこで満足か？|安いな', '吐いてみろ。|一センチは動くぞ', '肩の力を抜け。|頑張る場所は|そこじゃない', '背中じゃなくて、|腰から倒せ', '頭じゃなくて、|おへそから倒せ'),
    // 止まったままが続いたとき。ここは無理をさせない
    LIMIT: ja('そこが今日の限界か。|じゃあ、そこで息を吐け', '無理に押すな。|そこで待て。体が追いつく', '痛いなら少し戻せ。|それは負けじゃない', '動かなくていい。|そこにいるだけで|伸びてる'),
    // 曲げたまま、少し戻ったとき
    BACK: ja('今、|逃げたな？', '戻ったの、|見えてるぞ', 'おい、|どこへ行く', '角度、|減ってるぞ', '後ろに|何かあるのか？', '起き上がるな。|寂しいだろ', '今の分、|返せ', 'さっきのやる気は|どこいった', 'バレないと|思ったか？', '引っぱられてるのか？|気のせいだろ'),
    // 数える線より戻ったとき
    RELEASE: ja('もう帰るのか？', '早いな。|まだ来たばかりだろ', 'おい、|呼んでないぞ', 'もう終わり？|挨拶かと思った', 'そのスピードで|前にも曲がれ', '一回休んだら|また来い', '戻るなら|ゆっくり戻れ。腰を守れ'),
    // 起きたまま、なかなか曲げないとき
    REST: ja('座ってるだけだぞ', '姿勢いいな。|でも今はいらない', '景色でも|見てるのか？', '休憩か？|まだ何もしてないだろ', 'まっすぐだな。|電柱か？', '体が硬いんじゃない。|来ないだけだ', '座禅なら|よそでやれ', 'そのまま|置物になるつもりか？', '曲がるのは|へそだけか？', 'おーい。|倒れるの、|待ってるぞ'),
    // 反動をつけているとき（けがのもと）
    BOUNCE: ja('反動をつけるな。|ゆっくりだ', '揺れるな。|ブランコか？', '跳ねるな。|じわっと伸ばせ'),
    // 曲げている間、いつでも
    ANY: ja('床が遠いな。|足も遠いな', '本当に|関節ついてるか？', '板か？|まな板か？', '冷凍庫から|出てきたばかりか？', 'その硬さ、|建築に使えるぞ', '割り箸の方が|まだ曲がるぞ', '靴下、|いつもどうやって|履いてるんだ', '落とした小銭、|あきらめるタイプだろ', '靴ひもが|ほどけたら終わりだな', 'ロボットの方が|なめらかだぞ', '油、|差してやろうか？', '体の中、|段ボール入ってるか？', '去年のもちより|硬いな', '賞味期限切れの|グミか？', 'フランスパンと|いい勝負だ', '顔だけは|必死だな', '息してるか？|止めるなよ', '吐け。|ため息でもいい', '吸って、吐いて、|吐いた分だけ来い', 'お前の柔軟剤、|切れてるぞ', '寝起きの猫を|見習え', '猫なら|もう三回伸びてるぞ', 'タコに|弟子入りするか？', '相撲取りの方が|柔らかいぞ。本当にな', '小学生の頃は|できただろ', '椅子に座りすぎだ。|形がついてるぞ', 'スマホを見る姿勢なら|完璧なのにな', '今日一日、|何回伸びをした？', '毎日やれば|曲がる。やればな', '昨日サボった分、|硬くなってるぞ', '体は硬いのに、|意志は柔らかいな', '頭も体も|柔らかくしろ', '逃げ道を|探すな', '見てるぞ。|カメラだからな', '全身、|見えてるからな', '黙って|吐いて、倒れろ', '離れてても|サボりは見えるぞ', 'ドアの方が|よく曲がるぞ', '横になるなよ。|倒れるのと|寝るのは違うぞ', 'さびたロボットが|映ってるぞ'),
    // 5回に1回だけ褒める
    PRAISE: ja('いいぞ。|きれいに伸びてる', 'え、|柔らかくなってない？', '正直、|見直した', 'その呼吸、|完璧だ', '今の顔、|いい顔だな', '今日来ただけで|えらい', '離れて見てても、|頑張ってるのがわかる', 'ゆっくりでいい。|ちゃんと伸びてる', '昨日の体に|見せてやりたいな', '無理しないのも、|うまさだぞ', 'その調子。…今のは忘れろ', '力の抜き方が|上手くなったな', '努力してるの、ちゃんと見てる', '猫かと思った。|褒めてるぞ', '体が喜んでるぞ', 'ごめん、言いすぎた', '最高。はい、褒めるの終わり', '続けてるやつは|伸びる。お前だ', 'いい背中だな'),
    // その秒数ちょうどで言う
    AT: {
      10: ja('10秒。まだ|カップ麺にもならないぞ')[0],
      20: ja('20秒。|やっと筋肉が起きたな')[0],
      45: ja('45秒。|帰りたい顔してるぞ')[0],
      60: ja('1分。|ちょっとだけ見直した')[0],
      90: ja('90秒。|どうした、今日は別人か？')[0],
      120: ja('2分。|体が驚いてるぞ')[0],
      180: ja('3分。カップ麺ができた。|お前もほぐれた')[0]
    },
    // 1セットの終わり → 休み → 次のセット（流れは posture.js の PLAN）
    PAUSE: ja('よし、ゆっくり起きろ。|15秒だけ休め', 'そこまで。ゆっくり起きろ。|少し休んだら、次だ'),
    CALM: ja('肩の力を抜け。|次はもっと深く吐けるぞ', '今のうちに|深呼吸しとけ'),
    AGAIN: ja('休み終わりだ。|もう一回、|前に倒れろ'),
    LAST: ja('あと5秒。|そのまま息を吐け'),
    // 伸ばしている間の、息の案内
    BREATH: ja('鼻から吸え。|口から、|長く吐け', '吐け。|吐くたびに、|少し沈め', '息、止めるな。|吸って、|長く吐け', '吸って。|ゆっくり、|全部吐け'),
    // 全部終わったとき。そのあと、何度伸びたかを言う（{n} は度。声は lines.js の決めた範囲だけ作ってある）
    DONE: ja('そこまでだ。|ゆっくり起きろ。|最後まで、よくやった'),
    GROW: ja('最初より{n}度、|柔らかくなったぞ'), GROW_MAX: ja('最初より30度以上、|柔らかくなったぞ。|別人だな'),
    WARMED: ja('1セット目より{n}度、|深くなったぞ'),
    FIRST: ja('今日の角度が、|お前のスタートだ。|次から、何度伸びたか|教えてやる'),
    SAME: ja('最初と、|まだほぼ同じだ。|続けたやつだけ|柔らかくなるぞ'),
    EASED: ja('今日はそこが限界か。|しょうがない、そこで数えてやる'),
    NEAR: ja('あと少しで|自己ベストだぞ', '前の自分が|すぐそこにいるぞ'),
    RECORD: ja('自己ベスト。|前の自分より深いぞ', '記録更新。|今までで一番深い'),
    GOAL: ja('今日の目標達成。|よく伸びたな'),
    END_ZERO: ja('0秒で終わりか。|座っただけだろ', '0秒。|体、硬いままだぞ'),
    END: ja('{n}秒で終わりか。|明日にはまた固まるぞ', '{n}秒。|体はまだ半分寝てるぞ', '{n}秒。もう1セットで|許してやる', '{n}秒。今日サボった分は、|明日の体に出るぞ'),
    END_BEST: ja('{n}秒。自己ベスト更新だ。|柔らかくなってきたな', '{n}秒。今までで|一番倒れたぞ。|明日も来い')
  };
  // 種目ごとに足すセリフ。zenkutsu: 前屈 / kaikyaku: 開脚
  const STRETCH_MOVES = {
    zenkutsu: {
      SEEN: ja('よし、見えた。|ゆっくり前に倒れろ'),
      TURN: ja('横を向いて座れ。|膝を見てやる'),
      FINAL: ja('これで最後だ。|ゆっくり、|前に倒れろ'),
      DEEPER: ja('つま先が|見えてきたんじゃ|ないか？'),
      RELEASE: ja('起きるの、|速いな。前屈は遅いのに'),
      REST: ja('前屈って|知ってるか？前に曲がるんだ', 'つま先が|待ってるぞ', '足、引っ越したのか？|遠いな', '俺は立てかけられて|待ってるんだぞ'),
      ANY: ja('太ももの裏が|文句言ってるな。ゆっくりほぐせ', '膝の裏と|仲直りしろ', 'つま先に|手紙でも出すか？'),
      END_ZERO: ja('立てかけただけで|帰るのか'),
      END: ja('{n}秒。|つま先が寂しがってるぞ')
    },
    kaikyaku: {
      TURN: ja('こっちを向いて、|脚を開け'),
      // 前 → 右 → 左 の順番に案内する。左右は本人から見た向き
      SEEN: ja('よし、見えた。|じゃあ、|前に倒れてみろ'),
      HINT_RIGHT: ja('右手を、|右足の方に|すべらせてみろ', '右だ。|少し傾くだけでいい'), HINT_LEFT: ja('左手を、|左足の方に|すべらせてみろ', '左だ。|少し傾くだけでいい'),
      NEXT_RIGHT: ja('よし、戻れ。|じゃあ次、|右に倒れてみろ'), NEXT_LEFT: ja('よし、戻れ。|じゃあ次、|左に倒れてみろ'),
      FINAL: ja('最後の一周だ。|ゆっくり、|前に倒れろ'),
      SWITCH: ja('前屈は終わりだ。|次は開脚。|こっちを向いて、脚を開け'),
      STUCK: ja('脚は開いてるのに、|営業してないな'),
      REST: ja('開いただけで|満足するな', '門は開いてるのに、|誰も来ないな', '開脚はそこからだ。|倒れてこい'),
      ANY: ja('脚、|三角定規か？', 'コンパスの方が|まだ開くぞ', '扇子なら|不良品だぞ', '自動ドアの方が|よく開くぞ', 'その角度、|ピザなら一人前だな', '開脚というより、|ただの座り方だな', '脚の間、|広い部屋なのに|もったいないな', '内ももが|びっくりしてるな。ゆっくりいけ'),
      PRAISE: ja('きれいに|開いてるな', 'その角度、|正直うらやましい'),
      END_ZERO: ja('脚を開いただけで|帰るのか'),
      END: ja('{n}秒。|内ももはまだ寝てるぞ')
    }
  };
  // プランク。回数ではなく、カメラで見えた姿勢と震えに合わせて言う。日本語版だけ。
  // 腰・尻・膝のことを言い切るセリフは SAG・PIKE・KNEE_DOWN に、震えのことは SHAKE（見えたときと、30秒を過ぎてから）だけに入れる
  // 痛みを我慢させる言い方は入れない
  const PLANK = {
    // 構えるまで
    FAR: ja('全身が映ってないぞ。|もう少し離れろ'),
    FAR_WIDE: ja('まだ映りきってない。|スマホを横に倒して|置いてみろ'),
    TURN: ja('真横を映せ。|正面の顔は|今いらない'),
    FORM: ja('肘をついて、|体をまっすぐにしろ', 'プランクの形に|なったら数えてやる'),
    KNEE: ja('膝を上げろ。|そこから数えてやる'),
    LOST: ja('見えなくなったぞ。|全身をカメラに入れろ'),
    GO: ja('よし、数えるぞ。|動くなよ', 'スタートだ。|今からお前は板だ', '始まったぞ。|息は止めるな', '見えた。|そこで固まれ'),
    // 震えているとき
    SHAKE: ja(
      'プルプルやん。|プリンか', 'プルプルしてるな。|生まれたての子鹿か', '震えすぎだろ。|マナーモードか？', 'スマホより|お前の方が|震えてるぞ', '着信か？|出なくていいのか？',
      'ゼリーの方が|まだ落ち着いてるぞ', 'カラメルソース、|かけてやろうか？', '洗濯機か？|脱水中か？', 'こんにゃくに|親戚いるか？', '茶碗蒸しでも|もっと静かだぞ',
      'チワワの方が|堂々としてるぞ', 'お皿に出す前から|崩れそうだな', '寒いのか？|毛布はないぞ', '豆腐か？|絹ごしか？', '電動歯ブラシに|転職するか？',
      '緊張してるのか？|相手は床だぞ', 'プルプルを|隠せてないぞ', '杏仁豆腐も|びっくりの揺れだぞ', 'その震え、|マッサージ機として|売れるぞ', 'ダンスか？|曲はかけてないぞ',
      'お、ゼラチンが|足りてないな', 'わらび餅か？|きな粉かけるぞ', '水まんじゅうか？|涼しそうだな', 'プリンの方が|姿勢いいぞ', '震えるな。|まだ怖い話は|してない',
      'その揺れ、|見てるだけで|船酔いするぞ', 'プルプル選手権なら|優勝だぞ', 'ババロアか？|ムースか？|どっちだ', 'もう半分|液体だろ', '冷蔵庫に|戻るか？',
      'スプーン、|用意しとくか？', '賞味期限、|今日までか？', 'おい、プリン。|聞こえてるか？', 'プリンなら|もう皿から|落ちてるぞ', '揺れてるのは|床か？お前か？',
      '風、|吹いてないよな？', 'スライムなら|最初に倒される|やつだぞ', '卵豆腐か？|つゆはいるか？', '充電中か？|そんなに震えて', 'なめらかプリンか？|昔ながらの|固めで頼む',
      'ぷるんぷるんやん。|デザートか', 'めっちゃ震えてるやん。|携帯か'),
    // 腰が落ちているとき。3回に1回は、痛みを我慢させないために EASY
    SAG: ja('腰が落ちてる。橋なら崩壊だ', '腰、|床に吸われてるぞ', 'ハンモックか？|腰を上げろ', '腰が吊り橋だ。|真ん中が|垂れてるぞ', 'へそを|背中に近づけろ', '腰だけ先に|帰ろうとしてるぞ', '腰がバナナだぞ。|反るな', '腹をしまえ。|腰が反ってるぞ', '腰が下校してるぞ。|呼び戻せ', '真ん中が|溶けてるぞ。|プリンか'),
    EASY: ja('腰が痛いなら|すぐ降りろ。|それは負けじゃない'),
    PIKE: ja('ケツが上がってるぞ', 'ケツが高い。|登山客が来るぞ', 'ケツがテントだぞ。|今すぐ畳め', 'ケツを下げろ。|三角形になってるぞ', 'ケツが滑り台だ。|子どもが並ぶぞ', 'ケツだけ|空を飛ぶ気か？', '楽してるの、|ケツでバレてるぞ', 'ケツが富士山だ。|標高を下げろ', 'ケツの山はいらない。|平野になれ'),
    // 直し方。1回言っても直らないとき
    SAG_FIX: ja('尻を締めろ。|へそを背中に|引き上げろ', '腹を固めて、|腰を指三本ぶん|上げろ', '腰を丸めるつもりで、|下腹に力を入れろ'),
    PIKE_FIX: ja('尻を下げて、|肩と腰とかかとを|一直線にしろ', '頭からかかとまで|一本の棒だ。|尻をゆっくり下げろ', '尻を下げろ。|下げすぎたら|また言ってやる'),
    ARM_BACK: ja('肘が後ろに|引けてるぞ。|逃げ腰か？', '肘の位置がずれてる。|肩の真下だ', '肩が前に|出すぎだ。|どこへ行く気だ？'),
    ARM_BACK_FIX: ja('肘を頭の方に|ずらして、|肩の真下に置け', '体を少し|後ろに引け。|肩の真下に肘だ'),
    ARM_FRONT: ja('肘が前に|出すぎだ。|スーパーマンか？', '肘が遠いぞ。|肩の真下に戻せ'),
    ARM_FRONT_FIX: ja('肘を腹の方に|引いて、|肩の真下に置け', '体を少し|前に出せ。|肩の真下に肘だ'),
    LEGS: ja('膝が|曲がってるぞ。|伸ばせ', '脚がサボってるぞ。|膝を伸ばせ', '膝、|くの字だぞ。|まっすぐだ'),
    LEGS_FIX: ja('かかとを後ろに|押し出せ。|膝が伸びる', '太ももに|力を入れて、|膝を伸ばせ'),
    HEAD_UP: ja('顔が上がってるぞ。|テレビでも見てるのか？', '前を見るな。|誰も来ないぞ', 'アザラシか？|顔を下げろ'),
    HEAD_UP_FIX: ja('両手の間の床を見ろ。|首が楽になる', 'あごを軽く引いて、|首を背中の|延長にしろ'),
    HEAD_DOWN: ja('頭が垂れてるぞ。|落とし物か？', '頭が下がってる。|もう反省してるのか？'),
    HEAD_DOWN_FIX: ja('頭のてっぺんを|前に伸ばせ。|首も一直線だ', '足の方を見るな。|両手の間の|床を見ろ'),
    // 決まった秒数での点検。CHECK は腰・腕・脚・頭が全部見えていて、崩れていないときだけ
    CHECK: ja('腰よし、肘よし、|頭よし。|そのまま固まれ', '点検終わり。|姿勢は合格だ。|崩すなよ', '頭からかかとまで|一直線だ。|それを守れ'),
    TIP: ja('肘は肩の真下、|目線は床。|基本だぞ', '尻を締めて、|腹を固めろ。|腰が守れる', 'かかとを後ろに|押し出せ。|体が伸びる'),
    FIXED: ja('それだ。|まっすぐになった', 'よし、|板に戻ったな', 'その形だ。|動くな', 'できるなら|最初からやれ'),
    // 膝をついた・崩れたとき。6秒以内に戻れば続きから数える
    KNEE_DOWN: ja('膝、|ついてるぞ。|早く戻れ', '膝つきは|頼んでないぞ。|上げろ', '膝が床と|くっついたぞ。|はがせ', '今、膝で|休んだな？|戻れ'),
    DOWN: ja('落ちたな。|五秒で戻ってこい', 'おい、溶けたか？|すぐ戻れ', 'プリン、崩れたぞ。|早く戻れ', '床と合体するな。|戻れ', '今戻れば|見なかったことに|してやる'),
    BACK: ja('よし、戻ったな。|続きだ', 'おかえり、プリン', '復活か。|しぶといな', '溶けたのに|固まり直したな'),
    // 耐えている間、いつでも
    ANY: ja(
      'まだ終わらないぞ。|俺も暇なんだ', '時間が遅いだろ。|気のせいじゃない', '一秒って|長いだろ', '時計は|見せないぞ', 'カップ麺を|待ってると思え', '腹に力だ。|顔じゃない',
      '肘に根が生えるまで|そこにいろ', 'まな板の方が|優秀だぞ。|文句を言わない', 'お前が板なら|返品だ', '動いてないのに|疲れるだろ。|不思議だな', '何もしてないのに|汗だくだな', '橋だったら|通行止めだぞ',
      'ベニヤ板でも|もう少し頑張るぞ', '床をそんなに|見つめるな。|照れてるぞ', '床の掃除、|してないのバレたな', '帰りたいか？|家だろ、そこ', '今、あと何秒か|考えただろ', 'やめる理由を|探してる顔だな',
      '腹筋、|起きてるか？', '尻にも|力を入れろ', '肩をすくめるな。|耳から離せ', '重力は休まないぞ。|お前もだ', '机は一日中|それをやってるぞ', '机の気持ちが|わかってきたか？',
      '横からだと|全部見えるぞ', 'ため息は|あとでまとめて|聞いてやる', '俺は立ってるだけだ。|お前も寝てるだけだろ', '床と|にらめっこか？|負けるなよ', 'スマホを見る三十秒は|すぐなのにな', 'おい、|今やめようとしただろ',
      '降りるなよ。|まだ見てるぞ', '昨日の自分が|横で見てるぞ', '黙って|耐えろ', '床は逃げないぞ。|お前も逃げるな', 'その体勢で|寝たら褒めてやる', 'アリが|応援してるぞ。|近いだろ'),
    // 20秒まで / 60秒から
    EARLY: ja('まだ|始まったばかりだぞ', '余裕そうだな。|今のうちだけだ', 'その余裕、|何秒もつかな', 'もうつらい顔か？|早いな', 'プルプルは|まだ来ないのか？', '今日は|プリンになるなよ'),
    LATE: ja('まだいるのか。|しぶといな', 'もう板だな。|ホームセンターで|売れるぞ', '床の方が先に|音を上げそうだ', '人間やめたか？|褒めてるぞ', 'プリンだと|思ってたのに、|鉄板だったか', '煽るネタが|減ってきたじゃないか'),
    // 5回に1回だけ褒める
    PRAISE: ja('いい板だな。|惚れる', 'まっすぐだ。|定規にしたい', '正直、|見直した', '今日来ただけで|えらい', 'その腹、|頼もしいな', 'きれいな一直線だ。|見とれた', '最高。はい、褒めるの終わり', 'その調子。…今のは忘れろ', 'ごめん、言いすぎた', 'プリンとか言って|ごめんな', '努力してるの、ちゃんと見てる', 'その背中、|かっこいいぞ', '耐えてる姿、|ちゃんと強いぞ'),
    BREATH: ja('息、止めるな。|吸って、吐け', '息してるか？|止めるなよ', '鼻から吸え。|口から、|細く吐け'),
    AT: {
      10: ja('10秒。|まだ深呼吸|二回分だぞ')[0],
      20: ja('20秒。そろそろ|来るぞ、プルプルが')[0],
      30: ja('30秒。|やっと腹が|起きたな')[0],
      45: ja('45秒。|プリンが|固まってきたな')[0],
      60: ja('1分。|ちょっとだけ見直した')[0],
      90: ja('90秒。|どうした、今日は別人か？')[0],
      120: ja('2分。|もう家具だな')[0],
      180: ja('3分。|カップ麺が|できたぞ')[0],
      240: ja('4分。|俺の方が先に|疲れてきた')[0],
      300: ja('5分。もう十分だ。|胸を張って降りろ')[0]
    },
    NEAR: ja('あと5秒で|自己ベストだぞ'),
    BEST: ja('自己ベスト更新。|ここから先は|知らない世界だ'),
    GOAL: ja('今日の目標達成。|よく耐えたな'),
    END_ZERO: ja('0秒で終わりか。|立てかけただけだろ', '0秒。|プリンにすら|なれてないぞ'),
    END: ja('{n}秒。|プリンの方が|もつぞ', '{n}秒。|もう溶けたか', '{n}秒。もう1セットで|許してやる', '{n}秒。床の勝ちだ。|明日やり返せ', '{n}秒。|カラメル、|かけとくか？'),
    END_BEST: ja('{n}秒。自己ベスト更新だ。|プリン卒業だな', '{n}秒。今までで|一番長く耐えたぞ。|明日も来い')
  };
  // サイドプランク。ここにあるものは PLANK の代わりに使い、ないものは PLANK のまま
  const PLANK_SIDE = {
    FORM: ja('横を向いて、|下の肘をついて、|腰を上げろ', '体を横に向けろ。|肘は肩の真下だ'),
    KNEE: ja('膝を浮かせて、|脚を伸ばせ。|そこから数えてやる'),
    GO: ja('よし、数えるぞ。|腰を落とすなよ', 'スタートだ。|今からお前は|立てかけた板だ', '始まったぞ。|横っ腹に|力を入れろ'),
    // 片側が終わって、反対側へ
    SWITCH: ja('そこまで。|次は反対側だ。|頭の向きを逆にしろ', '片方だけで帰る気か？|反対側だ。|頭の向きを逆にしろ'),
    OTHER: ja('そっちは|もうやっただろ。|反対側だ', '同じ側だぞ。|楽な方を選ぶな'),
    GO2: ja('よし、反対側だ。|さっきより短かったら|笑うぞ', '始めるぞ。|左右そろえろよ'),
    EVEN: ja('さっきと同じ秒数だ。|ここから先は|おまけだ', '左右そろったぞ。|まだいけるだろ'),
    SAG: ja('腰が落ちてるぞ。|床が恋しいか？', '腰が沈んでるぞ。|座礁か？', '横っ腹がサボってるぞ。|腰を上げろ', '腰が落ちてる。|涅槃像か？'),
    SAG_FIX: ja('下の横っ腹で|床を押して、|腰を持ち上げろ', '腰を天井に|近づけろ。|頭から足まで一直線だ'),
    PIKE: ja('腰が上がりすぎだ。|虹でもかける気か？', '腰が高い。|アーチはいらないぞ'),
    PIKE_FIX: ja('腰を少し下げて、|頭から足まで|一直線にしろ'),
    ARM_BACK: ja('肘の位置がずれてる。|肩の真下だ'),
    ARM_BACK_FIX: ja('肘を頭の方に|ずらして、|肩の真下に置け'),
    ARM_FRONT: ja('肘が遠いぞ。|肩の真下に戻せ'),
    ARM_FRONT_FIX: ja('肘を腹の方に|引いて、|肩の真下に置け'),
    TWIST: ja('胸が床を向いてるぞ。|うつ伏せで寝る気か？', '体がねじれてるぞ。|雑巾か？'),
    TWIST_FIX: ja('上の肩を後ろに引いて、|胸を正面に向けろ', '上の肩を、|下の肩の真上に|積め'),
    HEAD_DOWN: ja('首が横に|倒れてるぞ。|枕はないぞ'),
    HEAD_DOWN_FIX: ja('頭を起こして、|首を背骨と|一直線にしろ'),
    CHECK: ja('腰よし、肘よし、|胸の向きよし。|そのまま固まれ', '頭から足まで|一直線だ。|それを守れ'),
    TIP: ja('肘は肩の真下、|腰は高く。|基本だぞ', '上の肩を|後ろに引け。|胸は正面だ', '下の横っ腹に|力を入れろ。|腰が守れる'),
    // PLANK の ANY から、床を見ている前提のものを除いて足す
    ANY: ja('横向きで寝てるように|見えるぞ。|起きてるか？', '雑誌の表紙か？|腰を上げろよ', 'テレビ見てる|親父の格好だな', '横っ腹、|今日初めて|使っただろ', '片腕で支えるのは|きついだろ。|知ってる', 'マーメイドか？|砂浜はないぞ', 'つっかえ棒の方が|根性あるぞ', '傾いてるのは|お前か？家か？',
      'その角度、|はしごなら|怒られるぞ', '上の手、|暇そうだな。|手でも振っとけ', '反対側もあるからな。|忘れるなよ', 'カッコつけるな。|腹に力だ').concat(PLANK.ANY.filter(([line]) => !/床|肘に根|寝てるだけ|アリ/.test(line))),
    PRAISE: PLANK.PRAISE.filter(([line]) => !/背中/.test(line)).concat(ja('その一直線、|絵になるな', '片腕でそれか。|正直、尊敬する')),
    END_ZERO: ja('0秒で終わりか。|横になっただけだろ'),
    END: ja('{n}秒。|左右合わせてだぞ。|水増しするな', '{n}秒。|横っ腹、|明日笑うと痛いぞ', '{n}秒。|左右でけんか|するなよ'),
    END_BEST: ja('{n}秒。左右の合計で|自己ベストだ。|やるじゃん')
  };
  // スクワット。横から見た深さと姿勢に合わせて言う。日本語版だけ。
  // 深さや姿勢を言い切るセリフは、カメラで確かめたとき（BOW・LEAN など）だけに入れる。痛みを我慢させる言い方は入れない
  const SQUAT = {
    // 構えるまで
    FAR: ja('全身が映ってないぞ。|もう少し離れろ'),
    FAR_TALL: ja('頭か足が切れてるぞ。|もっと下がれ。|スマホも少し立てろ'),
    TURN: ja('横を向け。|正面だと|深さがごまかせるからな'),
    STAND: ja('まずは|まっすぐ立て。|話はそれからだ'),
    LOST: ja('見えなくなったぞ。|全身をカメラに入れろ'),
    GO: ja('よし、見えた。|腕を前に伸ばして、|しゃがめ', 'スタートだ。|腕は前だ。|浅いのは|数えないからな', '始めるぞ。|腕を前に伸ばせ。|椅子はないからな'),
    // しゃがむ途中で、腕が前に出ていないとき。その場で言うので短く
    ARMS_NOW: ja('腕が|下がってるぞ。|前に出せ', '腕は前だ', '腕を下ろすな。|前に|伸ばしたままだ', '手を前に出せ。|その方が|深く下りられるぞ', '腕がサボってるぞ。|前だ', '前ならえだ。|腕を|前に伸ばせ'),
    // 腕が太ももに重なって、深さが見えにくいとき
    ARMS: ja('腕を前に伸ばせ。|太ももが|見えないぞ', '腕が邪魔だ。|前に伸ばせ。|キョンシーみたいにな', '手を下ろすな。|腕は前だ。|それで数えられる'),
    // 浅くて数えないとき。BOW: ほとんど曲げていない / HALF: 中腰 / CLOSE: あと少し
    BOW: ja(
      '浅すぎて|会釈かと思ったぞ', '浅すぎて、|あいさつされたのかと思った', '今の、|くしゃみか？', '浅い。|水たまりの方が|深いぞ', '浅すぎて|見逃すところだった',
      '膝を曲げただけだろ。|数えないぞ', '今のは|スクワットの|予告編か？', '浅すぎる。|会社の飲み会の|会話くらい浅い', '浅い。|足湯か？', 'それ、|信号待ちの|貧乏ゆすりだろ',
      '落とし物でも|見つけたか？', '浅すぎて、|膝も気づいてないぞ', 'エレベーターなら|まだ一階も|動いてないぞ', '今のは|リズムに乗っただけだろ', '浅い。|お前の反省と|同じくらい浅い'),
    HALF: ja(
      '半分だ。|半額なら|いらないぞ', '中腰か。|トイレを|我慢してるのか？', '浅い。|カニ歩きの|途中か？', 'もっと深く。|太ももが床と|平行になるまでだ', 'そこで引き返すな。|まだ半分だ',
      '中途半端だな。|ノーカウントだ', '浅い。|子ども用の|プールか？', 'その高さの椅子、|どこにも|売ってないぞ', '腰が高い。|高級マンションか？', '便座にも|届いてないぞ',
      'もっと下だ。|怖がるな、|床は逃げない', '半分しか|しゃがんでないのに、|顔は全力だな', 'バーのカウンターなら|その高さで|合ってるぞ', '浅い。|スマホの画面くらい|薄いぞ', 'ダメだ。|今のは|中腰の人だ'),
    CLOSE: ja(
      '惜しい。|あと指三本ぶん|下だ', 'あとちょっとだ。|そこでケチるな', '惜しいな。|でも数えない。|もっと深く', 'おい、|一番きつい所の|手前で逃げたな？', 'あと少しで|平行だったのにな',
      '九割できてる。|残りの一割が|筋肉だ', '惜しい。|終電なら|目の前で|閉まってるぞ', 'もう一段だけ下だ。|見えてるぞ', 'そこまで行って|戻るのか？|もったいない'),
    // 浅いのが続いたときの、直し方
    SHALLOW_FIX: ja('後ろの椅子に|座るつもりで、|尻を引け', '足を肩幅より|少し広げろ。|もっと沈める', 'つま先を|少し外に向けろ。|膝も同じ向きだ', '息を吸いながら、|ゆっくり|三秒で下りろ'),
    EASY: ja('膝が痛いなら|そこで止めろ。|優しいコーチなら、|浅めでも数えるぞ'),
    // 立ち上がりきらずに、また下りたとき
    HALF_UP: ja('最後まで立て。|膝を伸ばすまでが|一回だ', '途中で折り返すな。|ちゃんと立て', 'サボりのエレベーターか？|上まで来い'),
    // しゃがんだまま止まっているとき
    STUCK: ja('おい、|座るな。立て', 'そこに|住むのか？', '和式か？', '休憩するな。|それは|ヤンキー座りだ', '根が生えたか？|立ち上がれ', 'キャンプファイヤーか？|早く立て', '草むしりじゃないぞ。|立て'),
    // 立ったまま、なかなか始めないとき
    REST: ja('立ってるだけだぞ', 'バス停か？|バスは来ないぞ', '電柱か？|早くしゃがめ', '休憩が長い。|脚に聞いてみろ、|まだいけるぞ', '膝に手をついてるのか？|見えてるぞ', 'しゃがみ方を|忘れたか？', 'おーい。|床が|寂しがってるぞ', '並んでるのか？|前には|誰もいないぞ', '立ち見なら|別料金だ', '考えるな。|しゃがめ'),
    // 姿勢。名前だけのものは場所を、_FIX は直し方を言う
    LEAN: ja('体が倒れすぎだ。|おじぎか？', '前に倒れてるぞ。|謝ってるのか？', '上半身が|先に帰ろうとしてるぞ。|胸を起こせ', '倒れすぎだ。|落とし穴でも|のぞいてるのか？'),
    LEAN_FIX: ja('胸を張れ。|正面の壁に|胸を見せろ', '腕を前に伸ばせ。|体が起きるぞ', '腹に力を入れて、|背中をまっすぐにしろ'),
    HEEL: ja('かかとが|浮いてるぞ。|バレリーナか？', 'かかとを下ろせ。|背伸びは|頼んでないぞ', 'かかとが上がってる。|ヒールでも|履いてるのか？'),
    HEEL_FIX: ja('かかとで|床を押せ。|つま先じゃない', '重心は足の真ん中だ。|尻をもっと|後ろに引け'),
    HEAD: ja('下を向くな。|小銭は|落ちてないぞ', '顔が下だ。|もう反省してるのか？', '床を見るな。|答えは|書いてないぞ'),
    HEAD_FIX: ja('目線は前だ。|少し遠くの床を見ろ', 'あごを引いて、|前の壁を見ろ'),
    FAST: ja('落ちるな。|下りろ', '速すぎる。|床が抜けたのか？', '重力に|任せるな。|筋肉を使え'),
    FAST_FIX: ja('二秒かけて下りろ。|ゆっくりの方が効く', '下りる時は|ゆっくり、|立つ時は強くだ'),
    FIXED: ja('それだ。|その形で続けろ', 'よし、直ったな。|今のを覚えとけ', 'できるなら|最初からやれ'),
    // 深さも姿勢も、見えたところは全部よかったとき
    CHECK: ja('深さよし、|姿勢よし。|その調子だ', '点検終わり。|フォームは合格だ。|崩すなよ', '深いし、|まっすぐだ。|文句が言えない'),
    DEEP: ja('深いな。|床に着くかと思った', 'その深さ、|文句なしだ', '深い。|温泉なら|肩まで入ってるぞ'),
    // 数えたとき、いつでも
    ANY: ja(
      'はい次。|感想は聞いてない', '脚はまだ|文句言ってないぞ。|口だけだ', '太ももが|燃えてるか？|消すなよ', '椅子を|探すな', '立つだけで|褒めてもらえるのは|赤ちゃんだけだ', 'もう一回。|床が待ってる',
      '膝が笑ってるぞ。|お前も笑え', '明日の階段、|楽しみだな', '明日、|トイレに座るとき|思い出せ', 'エレベーターばかり|使ってるからだ', '尻、|起きてるか？', '尻がやっと|仕事を始めたな',
      'その脚、|飾りじゃないなら|使え', '太ももは|体で一番でかい筋肉だ。|甘えるな', 'ジーパンが|きつくなるまで|やれ', '顔じゃなくて|脚で頑張れ', '息を止めるな。|立つ時に吐け', '横から|全部見えてるぞ',
      '今、椅子のこと|考えただろ', 'ソファーが|呼んでる？|気のせいだ', 'お前の体重だけだぞ。|軽いもんだろ', 'まだまだ。|脚は二本あるんだ', 'しゃがめるなら|まだ元気だ', '膝の音、|聞こえたぞ。|ポップコーンか？',
      '帰りの階段で|後悔しろ', '立ち上がり方が|おじいちゃんだぞ', 'どっこいしょって|言っただろ', 'よっこいしょは|回数に入らないぞ', '重力は|休まないぞ。|お前もだ', 'カエルを|見習え。|一日中その姿勢だ',
      'カエルなら|もう跳んでるぞ', '相撲取りは|毎日これを|百回以上だぞ', '今やめたら、|明日の自分に|怒られるぞ', '筋肉痛は|予約済みだ', 'その汗、|椅子に座ってたら|出なかったぞ', '脚を鍛えないやつは|鳥って|呼ばれるぞ',
      'フラミンゴから|卒業しろ', 'もう一回。|今のは|準備運動だ', '黙って|しゃがめ', '止まるな。|止まると|座りたくなるぞ'),
    // 1〜10回 / 11〜30回 / 31回から
    EARLY: ja('まだ|準備運動だぞ', '余裕そうだな。|今のうちだけだ', '出だしは|誰でも強い', 'もう息が|上がってるのか？|早いな', 'まだ脚が|自分のものだと|思ってるだろ', '始まったばかりだ。|椅子を見るな'),
    MIDDLE: ja('そろそろ|膝が笑う頃だな', '太ももが|文句を言い始めたな。|無視しろ', 'ここでやめるのが|普通だ。|お前は普通か？', '脚が重いか？|気のせいじゃない', 'プルプル|してきたか？|生まれたての子鹿だな', 'ここから先が|本番だ'),
    LATE: ja('まだやるのか。|脚、何本あるんだ', '明日は|階段禁止だな', '椅子が|お前を|怖がってるぞ', 'もう脚じゃない。|柱だ', '煽るネタが|減ってきたじゃないか', '人間やめたか？|褒めてるぞ'),
    PRAISE: ja('いい深さだ。|惚れる', '正直、|見直した', 'その脚、|頼もしいな', '今日来ただけで|えらい', 'きれいな|スクワットだな。|見とれた', '最高。はい、褒めるの終わり', 'その調子。…今のは忘れろ', 'ごめん、言いすぎた', '努力してるの、ちゃんと見てる', '一回ずつ、|ちゃんと強くなってる', '会釈とか言って|ごめんな', '立ち上がる姿、|かっこいいぞ'),
    AT: {
      5: ja('5回。|まだ脚も|温まってないぞ')[0], 10: ja('10回。|やっと太ももが|起きたな')[0], 15: ja('15回。|そろそろ|椅子が恋しいか？')[0], 20: ja('20回。|膝が笑い始めたぞ')[0],
      25: ja('25回。|明日の階段が|怖くなってきたな')[0], 30: ja('30回。|ちょっとだけ見直した')[0], 40: ja('40回。|その脚、|どこで買った？')[0], 50: ja('50回。|どうした、今日は別人か？')[0],
      60: ja('60回。|椅子の存在を|忘れたか？')[0], 70: ja('70回。|明日は|這って歩け')[0], 80: ja('80回。|太ももが|別の生き物だぞ')[0], 90: ja('90回。|ここでやめたら|一生言うぞ')[0], 100: ja('100回。|認める。|お前は強い')[0]
    },
    END_ZERO: ja('0回か。|立ってただけだろ', '0回。|会釈だけして|帰るのか'),
    END: ja('{n}回。|椅子に座る前に|もう1セットだ', '{n}回で終わりか。|明日の階段は|まだ余裕だな', '{n}回。|脚はまだ|元気そうだぞ', '{n}回。もう1セットで許してやる'),
    END_BEST: ja('{n}回。自己ベスト更新だ。|明日の階段、|気をつけろよ', '{n}回。今までで|一番しゃがんだな。|明日も来い')
  };
  // 腹筋でスマホを横に置いたとき。数えたときのセリフは SITUP、寝たまま少したったときは REST
  const SITUP_SIDE = {
    // 構えるまで
    FAR: ja('体が映ってないぞ。|頭から膝まで|カメラに入れろ'),
    FAR_TILT: ja('まだ見えないぞ。|スマホをもう少し|離して置け'),
    LIE: ja('まずは寝ろ。|スマホには|体の横を見せろ'),
    LOST: ja('見えなくなったぞ。|頭から膝まで映せ'),
    GO: ja('よし、見えた。|起き上がれ', '寝たな。|じゃあ、起きろ', '始めるぞ。|そこは布団じゃない。|起き上がれ'),
    // 起き上がったまま、寝ないとき
    TOP: ja('いつまで|座ってるんだ。|寝て、もう一回だ', '座ってるだけだぞ。|倒れろ', '景色を見るな。|次がある', '座ったまま|寝るなよ', '膝を抱えるな。|慰めてやらないぞ'),
    // 寝ないで、途中からまた起きたとき
    HALF: ja('ちゃんと寝てから|起きろ。|数えないぞ', '背中を|床につけろ。|途中で折り返すな', 'サボりの|ゆりかごだな。|下まで倒れろ'),
    // 起き上がりが足りなくて、数えないとき
    SHORT: ja(
      'もっと起きろ。|今のは数えないぞ', '枕の高さを|直しただけだろ', 'それ、|目覚ましを|止めただけだろ', '起きかけて|二度寝するな', '首だけ起こしても|ダメだぞ', '今のは|寝返りか？',
      '肩が|浮いただけだ。|ノーカウント', '途中で諦めるな。|布団は|逃げないぞ', '半分しか|起きてないぞ。|頭も体もだ', 'スマホを|覗いただけだろ。|数えないぞ', '起きるふりだけ|うまいな', '惜しくもない。|もっと上だ'),
    // 足りないのが続いたときの、直し方
    SHORT_FIX: ja('腕を胸の前で組め。|へそを見ながら|起きろ', '息を吐きながら|起きろ。|腹に力が入るぞ', '足が浮くなら、|ソファーの下に|つま先を入れろ')
  };
  // 腹筋で、ずっと起き上がってこないとき（置き方によらない）。NAP: 寝落ちを疑う / SNORE: それでも起きない
  const NAP = ja(
    '寝ちゃったのかーー？', 'おーい、|寝ちゃったのかーー？', 'うそだろ。|寝ちゃったのか？', '寝たな？|絶対、寝ただろ', 'それは腹筋じゃない。|就寝だ', '寝落ちか？|早すぎるだろ', '腹筋アプリだぞ。|睡眠アプリじゃない',
    '布団もないのに|よく寝られるな', '起き上がり方、|忘れちゃったのか？', 'ちょっと|目をつぶるだけ、って|思っただろ', '夢の中で|腹筋、割れてたか？', 'そのまま寝たら|風邪ひくぞ。起きろ');
  const SNORE = ja(
    'まだ寝てるのかーー？', '完全に寝たな。|電気、消すぞ', 'おはよう。|って、|早く言わせろ', '枕、|持ってこようか？|冗談だ。起きろ', '寝顔、|丸見えだぞ', 'すやすやするな。|起きろ', '床で寝るな。|布団が泣いてるぞ', '冬眠か？|春まで待てないぞ',
    '寝言でもいいから|返事しろ', '起きろーー。|遅刻だぞ', '布団をかけて|ほしいのか？|あと10回やってからだ', '床と|一体化したな', '俺の画面より先に|スリープするな', '朝まで|待たせる気か？');
  const LINES = { pushup: PUSHUP, situp: SITUP, squat: SQUAT };

  const lang = document.documentElement.lang === 'en' ? 1 : 0;
  const text = (pair, n) => pair[lang].replaceAll('|', '\u200b').replace('{n}', n);

  // 一通り出し切るまで同じセリフは出さない。出し切った直後も、同じものは続けない
  const left = new Map();
  let last = null;
  // 腹筋でスマホを横に置いているときは、膝に挟んでいる前提のセリフを抜く
  const KNEE = /挟|膝の間|膝の方|膝、震|膝から|膝だけ|膝、がんばって|線ギリ|近くで見|顔、待って|顔、見たい|また会|会うたび/;
  const fits = new Map();
  let side = false;
  function fit(list) {
    if (!side) return list;
    if (!fits.has(list)) fits.set(list, list.filter(p => !KNEE.test((Array.isArray(p) ? p[0] : p).replaceAll('|', ''))));
    return fits.get(list);
  }
  function draw(list, usable = p => p[lang]) {
    list = fit(list);
    let rest = left.get(list);
    if (!rest || !rest.length) rest = list.filter(p => usable(p) && (p !== last || list.length === 1));
    last = rest.splice(Math.floor(Math.random() * rest.length), 1)[0];
    left.set(list, rest);
    return last;
  }

  // 1〜5回目、6〜10回目…のそれぞれで1回褒める。5の倍数は専用セリフが多いので避ける。
  // 褒める番が専用セリフと重なったら、次の回に回す
  let praiseAt = 0, stretchTurn = 0, stretchPraise = 0, plankTurn = 0, plankPraise = 0;
  function praiseTurn(count) {
    const pos = (count - 1) % 5; // 0〜4
    if (pos === 0) praiseAt = count === 1 ? 2 + Math.floor(Math.random() * 3) : count + Math.floor(Math.random() * 4);
    return praiseAt > 0 && count >= praiseAt;
  }

  // 優しいコーチ（セリフは coach.js）
  const kind = (line, n) => line.replaceAll('|', '\u200b').replace('{n}', n);
  const drawKind = list => draw(list, () => true);
  function gentleRep({ mode, count, today, goal, best }) {
    const lines = Gentle[mode];
    if (goal && today === goal) return kind(Gentle.GOAL);
    if (best && count === best + 1) return kind(Gentle.BEST);
    if (goal && today === goal - 1) return kind(Gentle.ALMOST_GOAL);
    if (lines.AT[count]) return kind(lines.AT[count]);
    return kind(drawKind(Math.random() < 0.3 ? count <= 10 ? lines.EARLY : count <= 30 ? lines.MIDDLE : lines.LATE : lines.ANY));
  }

  // 共通のセリフと種目ごとのセリフを合わせる。draw は同じ配列でないと出し切りを覚えられないので、作ったものを使い回す
  const joined = {};
  function stretchLines(move, gentle) {
    const key = move + gentle;
    if (!joined[key]) {
      const [base, more] = gentle ? [Gentle.stretch, Gentle.stretchMoves[move]] : [STRETCH, STRETCH_MOVES[move]];
      joined[key] = { ...base };
      for (const when in more) joined[key][when] = (base[when] || []).concat(more[when]);
    }
    return joined[key];
  }

  return {
    // mode: 'pushup' か 'situp' か 'squat' / count: このセットの回数 / today: 今日の合計 / goal: 1日の目標（未設定は0） / best: このセットより前の自己ベスト
    rep({ mode, count, today, goal, best }) {
      if (Coach.gentle) return gentleRep({ mode, count, today, goal, best });
      const lines = LINES[mode];
      const praise = praiseTurn(count);
      if (goal && today === goal) return text(GOAL);
      if (best && count === best + 1) return text(BEST);
      if (goal && today === goal - 1) return text(ALMOST_GOAL);
      if (lines.AT[count]) return text(lines.AT[count]);
      if (praise) { praiseAt = 0; return text(draw(lines.PRAISE)); }
      const stage = count <= 10 ? lines.EARLY : count <= 30 ? lines.MIDDLE : lines.LATE;
      return text(draw(Math.random() < 0.4 ? stage : lines.ANY));
    },
    rest() { return Coach.gentle ? kind(drawKind(Gentle.REST)) : text(draw(REST)); },
    // ストレッチ用。move: 'zenkutsu' か 'kaikyaku' / when: STRETCH の名前。褒めは曲げている間の5回に1回
    stretch(move, when, n) {
      const lines = stretchLines(move, Coach.gentle);
      if (when === 'AT' && !lines.AT[n]) return null;
      const list = when === 'AT' ? [lines.AT[n]] : lines[when];
      if (Coach.gentle) return kind(drawKind(list), n);
      if (when === 'ANY' || when === 'STUCK') {
        if (stretchTurn++ % 5 === 0) stretchPraise = stretchTurn + 1 + Math.floor(Math.random() * 4);
        if (stretchTurn === stretchPraise) return text(draw(lines.PRAISE));
      }
      return text(when === 'AT' ? list[0] : draw(list), n);
    },
    // プランク用。when: PLANK の名前 / n: 今の秒数。ANY のときは、秒数に合わせて混ぜ、5回に1回褒める。
    // 30秒を過ぎたら、たいてい誰でも震えてくるので、カメラで見えなくても SHAKE を混ぜる
    // side: サイドプランクのとき
    plank(when, n, side) {
      const base = Coach.gentle ? Gentle.plank : PLANK, more = Coach.gentle ? Gentle.plankSide : PLANK_SIDE;
      const lines = side ? { ...base, ...more } : base;
      if (when === 'AT' && !lines.AT[n]) return null;
      let list = when === 'AT' ? [lines.AT[n]] : lines[when];
      if (when === 'ANY') {
        const dice = Math.random();
        list = n > 30 && dice < 0.45 ? lines.SHAKE : n <= 20 && dice < 0.5 ? lines.EARLY : n > 60 && dice > 0.75 ? lines.LATE : lines.ANY;
      }
      if (Coach.gentle) return kind(drawKind(list), n);
      if (when === 'ANY' || when === 'SHAKE') {
        if (plankTurn++ % 5 === 0) plankPraise = plankTurn + 1 + Math.floor(Math.random() * 4);
        if (plankTurn === plankPraise) list = lines.PRAISE;
      }
      return text(draw(list), n);
    },
    // 腹筋用。side: スマホを横に置いているか / situp の when: SITUP_SIDE の名前 / nap の n: 寝たままのとき、何度目の声かけか
    set side(on) { side = on; },
    situp(when) { return Coach.gentle ? kind(drawKind(Gentle.situpSide[when])) : text(draw(SITUP_SIDE[when])); },
    nap(n) { return lang ? null : Coach.gentle ? kind(drawKind(n ? Gentle.SNORE : Gentle.NAP)) : text(draw(n ? SNORE : NAP)); },
    // スクワット用。when: SQUAT の名前。数えたときのセリフは rep
    squat(when) { return Coach.gentle ? kind(drawKind(Gentle.squat[when])) : text(draw(SQUAT[when])); },
    end(mode, count, best) {
      const when = count === 0 ? 'END_ZERO' : count > best ? 'END_BEST' : 'END';
      if (Coach.gentle) return kind(drawKind(Gentle[mode][when] || Gentle[when]), count);
      return text(draw(LINES[mode][when] || { END, END_BEST }[when]), count);
    }
  };
})();
