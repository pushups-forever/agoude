// 腕立て・腹筋の途中と終了時のセリフ。日本語版と英語版で共用。[日本語, 英語] の組で並べる。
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
      ['黙って次', 'Shut up. Next.']
    ],
    EARLY: [
      ['もう疲れた顔するな。|映ってるぞ', "Don't look tired already. I can see you."],
      ['まだ始まってもいない', "We haven't even started."],
      ['一桁でドヤ顔するな', "Don't get cocky in single digits."],
      ['これ、まだ挨拶な', 'This is just hello.'],
      ['まさか二桁|いかないつもりか？', "You're not even going to hit ten?"],
      ['起き上がっただけで|満足するな', 'Sitting up once is called waking up.'],
      ['期待してないから、驚かせてみろ', 'I expect nothing. Surprise me.']
    ],
    MIDDLE: [
      ['お、まだいたのか', "Oh, you're still here?"],
      ['腹が熱い？|やっと始まったな', 'Abs burning? Now it starts.'],
      ['みんなこの辺でやめる。お前もか？', 'Most people quit here. You too?'],
      ['上がる高さ、|減ってきたぞ', "You're not coming up as high anymore."],
      ['ここでやめたら|普通の人', "Stop here and you're average."],
      ['きついのは知ってる。で？', "It's hard. And?"],
      ['さっきより|顔が必死だな', 'Your face got a lot more desperate.']
    ],
    LATE: [
      ['まだ動くのか。しぶといな', 'Still moving? Stubborn.'],
      ['明日、笑うと|腹が痛いぞ。楽しみだな', "Laughing will hurt tomorrow. You're welcome."],
      ['顔がやばいぞ。そのままいけ', 'Your face looks terrible. Keep going.'],
      ['調子に乗るな。まだ途中だ', "Don't celebrate. You're not done."],
      ['認めたくないが、悪くない', 'I hate to admit it. Not bad.'],
      ['煽るネタが|減ってきたじゃないか', "You're running me out of insults."],
      ['俺が止めるまで|止まるな', 'You stop when I say stop.']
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
      ['最高。はい、褒めるの終わり', 'Amazing. OK, compliment over.']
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
    ['膝だけ|頑張ってるな', 'Only your knees are working.']
  ];
  const LINES = { pushup: PUSHUP, situp: SITUP };

  const lang = document.documentElement.lang === 'en' ? 1 : 0;
  const text = (pair, n) => pair[lang].replaceAll('|', '\u200b').replace('{n}', n);

  // 一通り出し切るまで同じセリフは出さない。出し切った直後も、同じものは続けない
  const left = new Map();
  let last = null;
  function draw(list) {
    let rest = left.get(list);
    if (!rest || !rest.length) rest = list.filter(p => p[lang] && (p !== last || list.length === 1));
    last = rest.splice(Math.floor(Math.random() * rest.length), 1)[0];
    left.set(list, rest);
    return last;
  }

  // 1〜5回目、6〜10回目…のそれぞれで1回褒める。5の倍数は専用セリフが多いので避ける。
  // 褒める番が専用セリフと重なったら、次の回に回す
  let praiseAt = 0;
  function praiseTurn(count) {
    const pos = (count - 1) % 5; // 0〜4
    if (pos === 0) praiseAt = count === 1 ? 2 + Math.floor(Math.random() * 3) : count + Math.floor(Math.random() * 4);
    return praiseAt > 0 && count >= praiseAt;
  }

  return {
    // mode: 'pushup' か 'situp' / count: このセットの回数 / today: 今日の合計 / goal: 1日の目標（未設定は0） / best: このセットより前の自己ベスト
    rep({ mode, count, today, goal, best }) {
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
    rest() { return text(draw(REST)); },
    end(mode, count, best) {
      return text(draw(count === 0 ? LINES[mode].END_ZERO : count > best ? END_BEST : END), count);
    }
  };
})();
