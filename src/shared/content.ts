import type { Intensity, Lang } from './types';

export interface Card {
  id: string;
  level: Intensity;
  zh: string;
  en: string;
  /** 无酒精模式下的替代文案（仅饮酒类卡片需要） */
  alt?: { zh: string; en: string };
}

const c = (id: string, level: Intensity, zh: string, en: string, alt?: { zh: string; en: string }): Card => ({
  id,
  level,
  zh,
  en,
  alt,
});

export const TRUTHS: Card[] = [
  c('tr01', 1, '最近一次熬夜是因为什么？', 'What kept you up late the last time?'),
  c('tr02', 1, '你手机里最舍不得删的一张照片是什么？', 'Which photo on your phone could you never delete?'),
  c('tr03', 1, '你人生中做过最冲动的一件事？', "What's the most impulsive thing you've ever done?"),
  c('tr04', 1, '说一个你从没跟别人说过的怪癖。', 'Share a weird habit nobody knows about.'),
  c('tr05', 1, '现场谁最有可能当老板？为什么？', 'Who here is most likely to be a boss? Why?'),
  c('tr06', 1, '你上一次哭是什么时候？', 'When did you last cry?'),
  c('tr07', 1, '如果明天放假一天，你最想干嘛？', 'If you had tomorrow off, what would you do?'),
  c('tr08', 1, '你最近一次撒的谎是什么？', "What's the last lie you told?"),
  c('tr09', 1, '你手机屏幕使用时间最长的是哪个 app？', 'Which app eats most of your screen time?'),
  c('tr10', 1, '你做过最尴尬的一件事，说给大家听。', 'Tell the most embarrassing story you have.'),
  c('tr11', 2, '打开相册最近一张照片，给大家看。', 'Show everyone the latest photo in your camera roll.'),
  c('tr12', 2, '描述一下你的初恋，不用说名字。', 'Describe your first crush without saying a name.'),
  c('tr13', 2, '在场的人里，你第一印象最好的是谁？', 'Who here made the best first impression on you?'),
  c('tr14', 2, '你偷偷搜过谁的社交账号？', "Whose socials have you secretly looked up?"),
  c('tr15', 2, '如果必须删掉一个联系人，你会删谁？', 'If you had to delete one contact, who would it be?'),
  c('tr16', 2, '你为一个人做过最傻的事是什么？', "What's the silliest thing you've done for someone?"),
  c('tr17', 2, '说出你最近一次心动的瞬间。', 'Describe the last time your heart skipped a beat.'),
  c('tr18', 2, '你有没有在聚会中途偷偷溜走过？', 'Have you ever sneaked out of a party?'),
  c('tr19', 2, '你最讨厌别人对你说的一句话是什么？', 'What sentence do you hate hearing from people?'),
  c('tr20', 2, '你最近一次跟人吵架是因为什么？', "What was your last argument about?"),
  c('tr21', 2, '你现在手机电量多少？低于 20% 的喝一口。', 'What is your battery percentage? Below 20% takes a sip.'),
  c('tr22', 2, '你有没有假装喜欢过一个人的爱好？', "Have you ever faked liking someone's hobby?"),
  c('tr23', 3, '说出在场每个人一个缺点。', 'Name one flaw of every person here.'),
  c('tr24', 3, '给大家看你的微信置顶聊天（不用点开）。', 'Show the top chats on your messaging app (no opening).'),
  c('tr25', 3, '给通讯录第 10 个人发一句「在吗」。', 'Text the 10th contact in your phone: "you up?"'),
  c('tr26', 3, '念出你最近搜索记录里最羞耻的一条。', 'Read your most shameful recent search out loud.'),
  c('tr27', 3, '你手机里最不舍得删的聊天记录是谁的？', "Whose chat history would you never delete?"),
  c('tr28', 3, '说出你身上最值钱的东西是谁送的。', 'Who gave you the most expensive thing you own?'),
];

export const DARES: Card[] = [
  c('da01', 1, '模仿在场一个人的说话方式，让大家猜是谁。', "Imitate someone here and let others guess who."),
  c('da02', 1, '用最夸张的语气说一遍「我的钱包在哭」。', 'Say "my wallet is crying" in the most dramatic voice.'),
  c('da03', 1, '表演一个 10 秒才艺。', 'Perform a 10-second talent.'),
  c('da04', 1, '原地转三圈，然后走一条直线。', 'Spin three times, then walk a straight line.'),
  c('da05', 1, '对着镜头微笑 15 秒不眨眼。', 'Smile at the camera for 15 seconds without blinking.'),
  c('da06', 1, '学一种动物叫，要像。', 'Do an animal impression that actually sounds right.'),
  c('da07', 1, '用三种语气说「我是这里最帅的」。', 'Say "I am the best looking here" in three tones.'),
  c('da08', 1, '唱一句你最拿手的歌。', 'Sing one line of your go-to song.'),
  c('da09', 1, '夸右边的人三句，不能重复。', 'Compliment the person on your right three times.'),
  c('da10', 1, '用方言念一遍今天的日期。', 'Say today’s date in a dialect.'),
  c('da11', 2, '跟左边的人对视 10 秒，先笑的人喝。', 'Stare at the person on your left for 10s; first to laugh drinks.'),
  c('da12', 2, '给在场一个人真诚地夸三句。', 'Give someone here three sincere compliments.'),
  c('da13', 2, '用歌声回答下一个问题。', 'Answer the next question by singing.'),
  c('da14', 2, '让所有人给你的自拍打分。', 'Let everyone rate your selfie out loud.'),
  c('da15', 2, '讲一个冷笑话，没人笑就喝。', 'Tell a cold joke; if nobody laughs, you drink.'),
  c('da16', 2, '用新闻主播的语气播报今晚发生的事。', 'Report tonight as a news anchor.'),
  c('da17', 2, '给任意一位朋友打电话唱生日歌。', 'Call a friend and sing them happy birthday.'),
  c('da18', 2, '摆一个你最自信的姿势保持 20 秒。', 'Strike your most confident pose for 20 seconds.'),
  c('da19', 2, '让大家指定你发一条朋友圈，10 分钟内不许删。', 'Post whatever the group writes; no deleting for 10 min.'),
  c('da20', 2, '跟服务员要一份菜单，并朗读最便宜的三道菜。', 'Ask for a menu and read the three cheapest dishes.'),
  c('da21', 3, '给微信第一个人发「我想你了」。', 'Text the first person in your chat list "I miss you".'),
  c('da22', 3, '让大家翻你手机相册最后一张，不许挑。', 'Let the group see the very last photo in your roll.'),
  c('da23', 3, '给在场每个人起一个外号，并说明理由。', 'Give everyone here a nickname and justify it.'),
  c('da24', 3, '用一句话总结在场每个人的感情状态。', "Summarize everyone's relationship status in one line each."),
  c('da25', 3, '发一条公开朋友圈，内容是大家写的。', 'Post a public update written by the group.'),
  c('da26', 3, '让全场投票选出今晚最吵的人，你负责采访他。', 'The group picks the loudest person; interview them.'),
];

export const PUNISH: Card[] = [
  c('pu01', 1, '喝一口', 'Take one sip', { zh: '喝一口水', en: 'Take one sip of water' }),
  c('pu02', 1, '学猫叫三声', 'Meow three times'),
  c('pu03', 1, '说一句土味情话', 'Deliver one cheesy pickup line'),
  c('pu04', 1, '做 5 个深蹲', 'Do 5 squats'),
  c('pu05', 1, '夸自己 30 秒', 'Compliment yourself for 30 seconds'),
  c('pu06', 1, '用一句话解释一个网络流行语', 'Explain an internet slang term in one sentence'),
  c('pu07', 1, '给左边的人捶背 10 秒', 'Massage the shoulders of the person on your left'),
  c('pu08', 1, '喝半杯', 'Drink half a glass', { zh: '喝半杯水', en: 'Drink half a glass of water' }),
  c('pu09', 2, '喝一大口', 'Take a big gulp', { zh: '喝一大口水', en: 'Take a big gulp of water' }),
  c('pu10', 2, '指定一人陪你喝', 'Pick someone to drink with you'),
  c('pu11', 2, '下一个被罚的人加倍', 'The next punished person doubles up'),
  c('pu12', 2, '全场同饮一次', 'Everyone drinks once'),
  c('pu13', 2, '免死金牌：本轮免罚', 'Immunity: skip this round'),
  c('pu14', 2, '反弹：惩罚转给指定的人', 'Bounce: send the punishment to someone else'),
  c('pu15', 2, '唱一句歌，跑调就再喝一口', 'Sing one line; off-key means another sip', {
    zh: '唱一句歌，跑调就再做 5 个深蹲',
    en: 'Sing one line; off-key means 5 squats',
  }),
  c('pu16', 2, '回答一个在场任何人的问题', 'Answer any question from anyone here'),
  c('pu17', 2, '手机交给右边的人 30 秒', 'Hand your phone to the person on your right for 30s'),
  c('pu18', 2, '自罚三杯', 'Three drinks, self-imposed', { zh: '自罚三口', en: 'Three sips, self-imposed' }),
  c('pu19', 3, '一口闷', 'Down it in one go', { zh: '一口气喝完一杯水', en: 'Finish a glass of water in one go' }),
  c('pu20', 3, '全场陪你喝', 'Everyone drinks with you'),
  c('pu21', 3, '喝两杯', 'Two glasses', { zh: '喝两杯水', en: 'Two glasses of water' }),
  c('pu22', 3, '连罚两轮，不许求饶', 'Two punishments in a row, no begging'),
  c('pu23', 3, '指定两人一起喝', 'Pick two people to drink with you'),
  c('pu24', 3, '下一局你负责主持', 'You host the next round'),
];

export const NEVERS: Card[] = [
  c('nv01', 1, '我从未在 KTV 里睡着过。', 'Never have I ever fallen asleep at karaoke.'),
  c('nv02', 1, '我从未假装看过一部电影。', 'Never have I ever pretended to have seen a movie.'),
  c('nv03', 1, '我从未在聚会上假装接电话逃走。', 'Never have I ever faked a phone call to escape a party.'),
  c('nv04', 1, '我从未把闹钟设成 5 个以上。', 'Never have I ever set more than five alarms.'),
  c('nv05', 1, '我从未在电梯里和陌生人尬聊。', 'Never have I ever small-talked a stranger in an elevator.'),
  c('nv06', 1, '我从未为了不迟到而打车狂奔。', 'Never have I ever sprinted from a taxi to avoid being late.'),
  c('nv07', 1, '我从未一个人去吃火锅。', 'Never have I ever eaten hotpot alone.'),
  c('nv08', 1, '我从未在朋友圈发完又删掉。', 'Never have I ever posted then deleted it right away.'),
  c('nv09', 1, '我从未喝醉后给前任发消息。', 'Never have I ever drunk-texted an ex.'),
  c('nv10', 1, '我从未在洗澡时开演唱会。', 'Never have I ever held a concert in the shower.'),
  c('nv11', 2, '我从未偷看过别人的手机。', "Never have I ever peeked at someone else's phone."),
  c('nv12', 2, '我从未在上班时间偷偷睡觉。', 'Never have I ever napped at work.'),
  c('nv13', 2, '我从未对朋友的另一半心动过。', "Never have I ever had a crush on a friend's partner."),
  c('nv14', 2, '我从未在聚会上假装喜欢一个人。', 'Never have I ever pretended to like someone at a party.'),
  c('nv15', 2, '我从未删过一条评论又后悔。', 'Never have I ever deleted a comment and regretted it.'),
  c('nv16', 2, '我从未为了面子买过超出预算的东西。', 'Never have I ever overspent just to look good.'),
  c('nv17', 2, '我从未在朋友面前哭过。', 'Never have I ever cried in front of friends.'),
  c('nv18', 2, '我从未暗恋过同事或同学。', 'Never have I ever crushed on a classmate or coworker.'),
  c('nv19', 2, '我从未因为一首歌想起某个人。', 'Never have I ever thought of someone because of a song.'),
  c('nv20', 2, '我从未在深夜点过外卖。', 'Never have I ever ordered takeout late at night.'),
  c('nv21', 3, '我从未在别人背后说过坏话。', 'Never have I ever talked behind someone’s back.'),
  c('nv22', 3, '我从未同时和两个人暧昧。', 'Never have I ever flirted with two people at once.'),
  c('nv23', 3, '我从未在分手后偷偷关注过对方。', 'Never have I ever quietly stalked an ex after breaking up.'),
  c('nv24', 3, '我从未因为钱和朋友闹翻。', 'Never have I ever fallen out with a friend over money.'),
  c('nv25', 3, '我从未对在场的人撒过谎。', 'Never have I ever lied to anyone here.'),
  c('nv26', 3, '我从未在喝醉后做过后悔的事。', 'Never have I ever done something I regret while drunk.'),
];

export function cardText(card: Card, lang: Lang, noAlcohol: boolean): string {
  if (noAlcohol && card.alt) return lang === 'zh' ? card.alt.zh : card.alt.en;
  return lang === 'zh' ? card.zh : card.en;
}

export function findCard(pool: Card[], id: string | null): Card | null {
  if (!id) return null;
  return pool.find((x) => x.id === id) ?? null;
}

export const DECKS = { truth: TRUTHS, dare: DARES, punish: PUNISH, never: NEVERS } as const;
