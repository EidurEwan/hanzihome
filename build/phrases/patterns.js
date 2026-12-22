/* The patterns: phrases with a gap to fill, six for each topic of phrases.json (build.js puts
 * them in site/data/phrases.js).
 *
 * p(topic, key, level, name, en, pattern, use, words, also, sentences, more)
 *   key        its name in the address and in your progress: don't change one once it is out
 *   level      HSK level, roughly
 *   pattern    the Chinese, with what goes in each gap in {braces}
 *   use        when you would say it
 *   words      {part of the pattern: what it means}
 *   also       {word of the pattern: [others that do as well]}, '' to leave it out
 *   sentences  five of [what fills the gaps, split by |, the English, ...other fillers that mean it].
 *              A lesson shows the first two, asks for the rest from tiles, then has you type three
 *   more       other ways to put the whole pattern, with {0} {1} for the gaps */
'use strict';
const P = [];
const p = (cat, key, level, name, en, pat, use, words, also, s, more = []) => P.push({ cat, key, level, name, en, pat, use, words, also, s, more });

// ---- greetings and basics
p('greetings', '麻烦你', 3, 'A polite favour', 'Could you …, please?', '麻烦你{the favour}一下。', 'A polite way to ask anyone for something small, stranger or friend.',
  { 麻烦你: 'to trouble you', 一下: 'for a moment, makes it sound small' }, { 麻烦你: ['麻烦您', '请你', '请您', '请'] },
  [['等', 'Could you wait a moment, please?'], ['帮我看', 'Could you take a look for me, please?'], ['过来', 'Could you come over for a moment, please?'], ['帮我拿', 'Could you hold it for me, please?'], ['再检查', 'Could you check it again, please?']]);
p('greetings', '叫我', 2, 'What to call you', 'You can call me …', '你可以叫我{your name}。', 'Right after meeting someone, to tell them the name you go by.',
  { 可以: 'can', 叫我: 'call me' }, { 可以: [''], 你: ['您'] },
  [['小王', 'You can call me Xiao Wang.'], ['大卫', 'You can call me David.'], ['李老师', 'You can call me Teacher Li.'], ['小美', 'You can call me Xiaomei.'], ['老张', 'You can call me Lao Zhang.']]);
p('greetings', '是来的', 3, 'Why you are here', "I'm here to …", '我是来{the reason}的。', 'To say what brought you here. 是…的 puts the weight on the reason.',
  { 是: 'it is', 来: 'come', 的: 'closes the 是…的 pair' }, {},
  [['学中文', "I'm here to learn Chinese."], ['工作', "I'm here to work."], ['旅游', "I'm here to travel.", '旅行'], ['找人', "I'm here to look for someone."], ['看朋友', "I'm here to see a friend."]]);
p('greetings', '不好意思', 2, 'A small apology', 'Sorry, I …', '不好意思，我{what went wrong}。', 'For small things. It is lighter than 对不起.',
  { 不好意思: 'sorry, excuse me' }, { 不好意思: ['对不起', '抱歉'] },
  [['来晚了', "Sorry, I'm late.", '迟到了'], ['没听懂', "Sorry, I didn't understand.", '听不懂'], ['打错了', 'Sorry, I dialled the wrong number.'], ['忘了', 'Sorry, I forgot.', '忘记了'], ['说错了', 'Sorry, I said it wrong.']]);
p('greetings', '什么时候的', 3, 'When it happened', 'When did you …?', '你是什么时候{what they did}的？', 'For something you know has happened, when you want to know when.',
  { 是: 'it is', 什么时候: 'when', 的: 'closes the 是…的 pair' }, { 是: [''] },
  [['来中国', 'When did you come to China?'], ['开始学中文', 'When did you start learning Chinese?'], ['认识她', 'When did you meet her?'], ['到', 'When did you arrive?'], ['回来', 'When did you get back?']]);
p('greetings', '介绍一下', 3, 'Introducing someone', 'Let me introduce you: this is …', '我来介绍一下，这是{who it is}。', 'When two people you know meet for the first time.',
  { 我来: 'let me', 介绍一下: 'introduce', 这是: 'this is' }, { 我来: ['我', '让我'], 这是: ['这位是'] },
  [['我朋友', 'Let me introduce you: this is my friend.', '我的朋友'], ['我妈妈', 'Let me introduce you: this is my mum.', '我的妈妈'], ['我同事', 'Let me introduce you: this is my colleague.', '我的同事'], ['我们老师', 'Let me introduce you: this is our teacher.', '我们的老师'], ['我哥哥', 'Let me introduce you: this is my older brother.', '我的哥哥']]);

// ---- small talk
p('smalltalk', '本来想', 3, 'A plan that changed', 'I was going to …, but …', '我本来想{your plan}，可是{what got in the way}。', 'When a plan didn’t happen. It is a soft way to explain why you didn’t do something.',
  { 本来: 'originally', 想: 'to want to', 可是: 'but' }, { 可是: ['但是', '不过'] },
  [['去|太累了', 'I was going to go, but I was too tired.'], ['买|太贵了', 'I was going to buy it, but it was too expensive.'], ['做饭|没时间', 'I was going to cook, but I had no time.', '做饭|没有时间'], ['出去|下雨了', 'I was going to go out, but it rained.'], ['早点儿睡|睡不着', "I was going to go to bed early, but I couldn't sleep.", '早点儿睡觉|睡不着', '早睡|睡不着']]);
p('smalltalk', '听说', 3, 'Checking some news', 'I heard …. Is it true?', '听说{the news}，是真的吗？', 'To bring up something you heard and let the other person tell you more.',
  { 听说: 'I heard', 是真的吗: 'is it true?' }, { 是真的吗: ['真的吗', '这是真的吗'] },
  [['你要结婚了', "I heard you're getting married. Is it true?"], ['他搬家了', 'I heard he moved house. Is it true?'], ['你找到工作了', 'I heard you found a job. Is it true?'], ['那家店关门了', 'I heard that shop closed down. Is it true?'], ['你会说中文', 'I heard you can speak Chinese. Is it true?', '你会讲中文']]);
p('smalltalk', '觉得怎么样', 2, 'Asking for an opinion', 'What do you think of …?', '你觉得{what you ask about}怎么样？', 'The easiest way to keep a conversation going.',
  { 觉得: 'to think, to feel', 怎么样: 'how is it?' }, { 怎么样: ['如何'] },
  [['这个地方', 'What do you think of this place?', '这里', '这儿'], ['这本书', 'What do you think of this book?'], ['我的新手机', 'What do you think of my new phone?', '我新手机'], ['昨天的电影', "What did you think of yesterday's film?"], ['我们老师', 'What do you think of our teacher?', '我们的老师']]);
p('smalltalk', '一般做什么', 3, 'Someone’s habits', 'What do you usually do …?', '{when}你一般做什么？', 'To ask how someone spends their time. The time comes first.',
  { 一般: 'usually', 做什么: 'do what' }, { 一般: ['平时', '通常', '一般都'], 做什么: ['干什么', '做些什么'] },
  [['周末', 'What do you usually do at weekends?'], ['晚上', 'What do you usually do in the evening?'], ['下班以后', 'What do you usually do after work?', '下班后'], ['放假的时候', "What do you usually do when you're on holiday?", '放假时'], ['早上', 'What do you usually do in the morning?']], ['你{0}一般做什么？']);
p('smalltalk', '感兴趣', 3, 'What interests you', "I'm very interested in …", '我对{the subject}很感兴趣。', 'To talk about what you like and are curious about. 对 comes before the subject.',
  { 对: 'towards, in', 很: 'very', 感兴趣: 'to be interested' }, { 感兴趣: ['有兴趣'], 很: ['非常'] },
  [['中国历史', "I'm very interested in Chinese history.", '中国的历史'], ['音乐', "I'm very interested in music."], ['画画', "I'm very interested in drawing.", '画画儿'], ['做菜', "I'm very interested in cooking.", '做饭'], ['你的工作', "I'm very interested in your work."]]);
p('smalltalk', '没想到', 3, 'A surprise', "I didn't expect …", '没想到{the surprise}。', 'When something turns out differently from what you thought, good or bad.',
  { 没想到: "didn't think of it, didn't expect" }, { 没想到: ['真没想到'] },
  [['你也在这儿', "I didn't expect you to be here too.", '你也在这里'], ['这么冷', "I didn't expect it to be so cold.", '会这么冷'], ['他会来', "I didn't expect him to come."], ['有这么多人', "I didn't expect so many people.", '会有这么多人'], ['你中文这么好', "I didn't expect your Chinese to be so good.", '你的中文这么好', '你中文说得这么好']]);

// ---- food and drink
p('food', '来一份', 3, 'Ordering', "I'll have …", '来{how much}{what}。', 'How people really order. 来 works like “bring us”.',
  { 来: "here: I'll have" }, { 来: ['我要', '要', '给我来', '请来', '请给我', '再来'] },
  [['一份|饺子', "I'll have a portion of dumplings."], ['两碗|米饭', "I'll have two bowls of rice."], ['一瓶|啤酒', "I'll have a bottle of beer."], ['三杯|咖啡', "I'll have three cups of coffee."], ['一碗|面条', "I'll have a bowl of noodles.", '一碗|面']]);
p('food', '里有没有', 3, 'What is in it', 'Is there any … in this …?', '这个{the food}里有没有{what’s in it}？', 'For allergies, for vegetarians, or just to know.',
  { 里: 'in', 有没有: 'is there or not' }, { 里: ['里面'], 有没有: ['有'] },
  [['菜|肉', 'Is there any meat in this dish?'], ['汤|鸡蛋', 'Is there any egg in this soup?'], ['蛋糕|牛奶', 'Is there any milk in this cake?'], ['饮料|糖', 'Is there any sugar in this drink?'], ['面|牛肉', 'Is there any beef in these noodles?', '面条|牛肉']], ['这个{0}里有{1}吗？', '这个{0}里面有{1}吗？']);
p('food', '不太能吃', 3, 'What you can’t eat', "I can't really eat …", '我不太能吃{the food}。', 'A gentle way to say no to a food, without a flat 我不吃.',
  { 不太: 'not very', 能吃: 'able to eat' }, {},
  [['辣的', "I can't really eat spicy food.", '辣', '辣的东西', '辣的菜'], ['海鲜', "I can't really eat seafood."], ['甜的', "I can't really eat sweet things.", '甜的东西', '甜'], ['牛肉', "I can't really eat beef."], ['生的', "I can't really eat raw food.", '生的东西', '生']]);
p('food', '有什么', 3, 'What they have', 'What … do you have here?', '你们这儿有什么{the kind}？', 'To let the waiter suggest something.',
  { 你们这儿: 'your place here', 有什么: 'have what' }, { 你们这儿: ['你们这里', '这儿', '这里', '你们'] },
  [['好吃的', 'What good food do you have here?', '好吃的菜'], ['喝的', 'What drinks do you have here?', '饮料'], ['素菜', 'What vegetarian dishes do you have here?'], ['不辣的菜', 'What dishes do you have here that aren’t spicy?', '不辣的'], ['特色菜', 'What special dishes do you have here?', '特色']]);
p('food', '要一点儿', 3, 'How you want it', 'Make the … a bit …, please.', '{the food}要{how}一点儿。', 'When you order, to have it done the way you like.',
  { 要: 'to want', 一点儿: 'a bit more' }, { 要: ['请做'] },
  [['菜|辣', 'Make the food a bit spicy, please.'], ['咖啡|甜', 'Make the coffee a bit sweeter, please.'], ['茶|热', 'Make the tea a bit hotter, please.'], ['面|软', 'Make the noodles a bit softer, please.', '面条|软'], ['汤|咸', 'Make the soup a bit saltier, please.']]);
p('food', '还是吧', 3, 'Settling on something', "Let's … after all.", '还是{what you settle on}吧。', 'When you’ve thought about it and decide. 还是 says this is the better choice.',
  { 还是: 'after all, better', 吧: "let's" }, { 还是: ['我们还是'] },
  [['喝茶', "Let's have tea after all."], ['在家吃', "Let's eat at home after all.", '在家吃饭', '在家里吃'], ['点外卖', "Let's order a takeaway after all.", '叫外卖'], ['吃面条', "Let's have noodles after all.", '吃面'], ['下次再来', "Let's come back next time after all."]]);

// ---- work
p('work', '得先再', 3, 'One thing first', 'I have to … first, then …', '我得先{what comes first}，再{what comes next}。', 'To say what is in the way before you can do the next thing. Here 得 is said děi.',
  { 得: 'děi: have to', 先: 'first', 再: 'then' }, { 得: ['要', '必须', '需要'], 再: ['然后', '然后再'] },
  [['开会|吃饭', 'I have to go to a meeting first, then eat.'], ['写完报告|回家', 'I have to finish writing the report first, then go home.', '把报告写完|回家'], ['打个电话|过去', 'I have to make a phone call first, then go over.', '打电话|过去'], ['问老板|回答你', 'I have to ask the boss first, then answer you.', '问问老板|回答你', '问一下老板|回答你'], ['发邮件|下班', 'I have to send an email first, then finish work.', '发个邮件|下班', '发一个邮件|下班']]);
p('work', '能不能帮我', 3, 'Asking for help', 'Could you help me …?', '能不能帮我{the favour}？', 'To ask a colleague or a friend for a hand. 能不能 is softer than an order.',
  { 能不能: 'can or can’t', 帮我: 'help me' }, { 能不能: ['你能不能', '可不可以', '你可不可以'] },
  [['看看这个', 'Could you help me take a look at this?', '看一下这个', '看一看这个'], ['打印一下', 'Could you help me print it?', '打印'], ['翻译一下', 'Could you help me translate it?', '翻译'], ['拿一下包', 'Could you help me hold my bag?', '拿包', '拿一下我的包'], ['订一张票', 'Could you help me book a ticket?', '订票', '订张票']], ['能帮我{0}吗？', '你能帮我{0}吗？', '可以帮我{0}吗？', '你可以帮我{0}吗？']);
p('work', '正忙着', 4, 'Busy right now', "I'm busy … right now.", '我正忙着{what you’re doing}呢。', 'To say you can’t talk now, and why. 呢 says it is still going on.',
  { 正: 'just now', 忙着: 'busy with', 呢: 'still going on' }, { 正: ['', '现在正', '现在'], 呢: [''] },
  [['写报告', "I'm busy writing a report right now."], ['准备考试', "I'm busy preparing for an exam right now."], ['做饭', "I'm busy cooking right now."], ['收拾东西', "I'm busy packing my things right now."], ['找资料', "I'm busy looking for information right now."]]);
p('work', '交给', 4, 'Who will do it', 'Leave this to …', '这件事交给{who}吧。', 'To offer to do something, or to say who should.',
  { 这件事: 'this matter', 交给: 'hand over to', 吧: 'makes it a suggestion' }, { 吧: [''], 这件事: ['这事', '这个'] },
  [['我', 'Leave this to me.'], ['他', 'Leave this to him.'], ['我们', 'Leave this to us.'], ['小李', 'Leave this to Xiao Li.'], ['我同事', 'Leave this to my colleague.', '我的同事']]);
p('work', '什么时候要', 3, 'Asking for a deadline', 'When do you need … by?', '{what they need}什么时候要？', 'To find out how urgent something is. What it’s about goes first.',
  { 什么时候: 'when', 要: 'to need' }, { 什么时候要: ['你什么时候要', '您什么时候要', '什么时候需要'] },
  [['报告', 'When do you need the report by?'], ['这些材料', 'When do you need these materials by?'], ['翻译', 'When do you need the translation by?'], ['照片', 'When do you need the photos by?'], ['答案', 'When do you need the answer by?']], ['你什么时候要{0}？', '你什么时候需要{0}？']);
p('work', '再吧', 3, 'Putting it off', "Let's … then.", '我们{when}再{what}吧。', 'To leave something for later. 再 here means “not until then”.',
  { 我们: 'we', 再: 'then, not before', 吧: "let's" }, { 我们: [''] },
  [['明天|说', "Let's talk about it tomorrow."], ['下午|讨论', "Let's discuss it this afternoon."], ['吃完饭|开会', "Let's have the meeting after we've eaten."], ['周一|决定', "Let's decide on Monday.", '星期一|决定'], ['下班以后|聊', "Let's chat after work.", '下班后|聊']]);

// ---- shopping and money
p('shopping', '能不能一点儿', 2, 'Asking for a bit more', 'Could it be a bit …?', '能不能{what you’d like}一点儿？', 'For bargaining, and for asking politely for anything to change a little.',
  { 能不能: 'can or can’t', 一点儿: 'a bit' }, { 能不能: ['可不可以', '你能不能', '可以不可以'] },
  [['便宜', 'Could it be a bit cheaper?'], ['快', 'Could it be a bit faster?'], ['早', 'Could it be a bit earlier?'], ['大', 'Could it be a bit bigger?'], ['简单', 'Could it be a bit simpler?']], ['能{0}一点儿吗？', '可以{0}一点儿吗？']);
p('shopping', '有没有的', 3, 'Another one, please', 'Do you have a … one?', '有没有{how it should differ}一点儿的？', 'When what they show you isn’t quite right.',
  { 有没有: 'do you have', 一点儿: 'a bit', 的: 'one' }, { 有没有: ['你们有没有'] },
  [['大', 'Do you have a slightly bigger one?'], ['便宜', 'Do you have a slightly cheaper one?'], ['小', 'Do you have a slightly smaller one?'], ['新', 'Do you have a slightly newer one?'], ['薄', 'Do you have a slightly thinner one?']], ['有{0}一点儿的吗？', '你们有{0}一点儿的吗？']);
p('shopping', '多少钱一', 3, 'The price of one', 'How much is a … of …?', '{the thing}多少钱一{the measure word}？', 'For anything sold by weight or by the piece. The measure word goes at the end.',
  { 多少钱: 'how much money', 一: 'one' }, {},
  [['苹果|斤', 'How much is a jin of apples?'], ['啤酒|瓶', 'How much is a bottle of beer?'], ['票|张', 'How much is a ticket?'], ['咖啡|杯', 'How much is a cup of coffee?'], ['这种茶|盒', 'How much is a box of this tea?']], ['一{1}{0}多少钱？']);
p('shopping', '我能不能一下', 3, 'Trying before buying', 'Could I …?', '我能不能{what you’d like to do}一下？', 'To ask if you may, briefly. 一下 keeps it small.',
  { 能不能: 'can or can’t', 一下: 'for a moment' }, { 能不能: ['可不可以'] },
  [['试', 'Could I try it?'], ['看', 'Could I have a look?'], ['用', 'Could I use it?'], ['考虑', 'Could I think about it?'], ['尝', 'Could I have a taste?']], ['我能{0}一下吗？', '我可以{0}一下吗？']);
p('shopping', '除了还有别的', 4, 'Anything else', 'Besides …, are there any other …?', '除了{what you’ve seen}，还有别的{the kind}吗？', 'When you want to see more than what’s in front of you.',
  { 除了: 'besides', 还有: 'still have', 别的: 'other' }, { 别的: ['其他', '其他的'], 还有: ['有'] },
  [['黑色|颜色', 'Besides black, are there any other colours?', '黑色的|颜色'], ['这本|书', 'Besides this one, are there any other books?', '这本书|书'], ['这家|饭馆', 'Besides this one, are there any other restaurants?', '这家|餐厅', '这家|饭店'], ['今天|时间', 'Besides today, are there any other times?'], ['这个|办法', 'Besides this one, are there any other ways?', '这个|方法']], ['除了{0}，还有没有别的{1}？', '除了{0}以外，还有别的{1}吗？']);
p('shopping', '坏了可以吗', 3, 'Something is broken', 'The … is broken. Can …?', '{the thing}坏了，可以{what you’d like}吗？', 'To take something back, or get it put right.',
  { 坏了: 'is broken', 可以: 'can' }, { 可以: ['能', '能不能'] },
  [['手机|修', 'The phone is broken. Can it be repaired?', '手机|修一下', '手机|修好'], ['耳机|退', 'The headphones are broken. Can I return them?', '耳机|退货'], ['杯子|换一个', 'The cup is broken. Can I change it for another?', '杯子|换'], ['空调|换个房间', 'The air conditioning is broken. Can I change rooms?', '空调|换一个房间', '空调|换房间'], ['电脑|借你的', 'The computer is broken. Can I borrow yours?', '电脑|用你的']], ['{0}坏了，可不可以{1}？', '{0}坏了，能不能{1}？']);

// ---- travel and directions
p('travel', '离有多远', 3, 'How far it is', 'How far is it from … to …?', '{from}离{to}有多远？', 'To know if you can walk. 离 stands between the two places.',
  { 离: 'away from', 有多远: 'how far' }, { 有多远: ['多远', '远不远'] },
  [['这儿|机场', 'How far is it from here to the airport?', '这里|机场'], ['你家|学校', 'How far is it from your home to the school?'], ['酒店|火车站', 'How far is it from the hotel to the railway station?', '宾馆|火车站'], ['北京|上海', 'How far is it from Beijing to Shanghai?'], ['公司|地铁站', 'How far is it from the office to the metro station?', '办公室|地铁站']], ['从{0}到{1}有多远？', '从{0}到{1}多远？']);
p('travel', '去怎么走', 2, 'Asking the way', 'How do I get to …?', '去{the place}怎么走？', 'To ask someone in the street. Start with 请问 to be polite.',
  { 去: 'to go to', 怎么走: 'how to walk, which way' }, { 去: ['请问去', '请问，去', '到'] },
  [['火车站', 'How do I get to the railway station?'], ['地铁站', 'How do I get to the metro station?'], ['洗手间', 'How do I get to the toilet?', '厕所', '卫生间'], ['最近的银行', 'How do I get to the nearest bank?'], ['这个地方', 'How do I get to this place?']], ['{0}怎么走？', '怎么去{0}？', '请问，{0}怎么走？']);
p('travel', '坐去要多长时间', 3, 'How long it takes', 'How long does it take to get to … by …?', '坐{the transport}去{the place}要多长时间？', 'To choose how to travel. How you go comes before where.',
  { 坐: 'to sit, to go by', 去: 'to go to', 要: 'to take', 多长时间: 'how long' }, { 要: ['需要', '得'], 去: ['到'], 多长时间: ['多久'] },
  [['地铁|机场', 'How long does it take to get to the airport by metro?'], ['火车|北京', 'How long does it take to get to Beijing by train?'], ['公交车|市中心', 'How long does it take to get to the city centre by bus?', '公共汽车|市中心'], ['出租车|酒店', 'How long does it take to get to the hotel by taxi?', '出租车|宾馆'], ['飞机|上海', 'How long does it take to get to Shanghai by plane?']]);
p('travel', '请在停一下', 3, 'Where to stop', 'Please stop …', '请在{where}停一下。', 'In a taxi, to say where you want to get out.',
  { 请: 'please', 在: 'at', 停一下: 'stop for a moment' }, { 停一下: ['停车', '停', '停一下车'], 请: ['麻烦', ''] },
  [['前面', 'Please stop up ahead.', '前边'], ['这儿', 'Please stop here.', '这里'], ['路边', 'Please stop at the side of the road.'], ['学校门口', 'Please stop at the school gate.', '学校的门口'], ['红绿灯那儿', 'Please stop at the traffic lights.', '红绿灯', '红绿灯那里']]);
p('travel', '想把改成', 4, 'Changing a booking', "I'd like to change … to …", '我想把{what you have}改成{what you want}。', 'For tickets, rooms and times. 把 puts what you change in front.',
  { 想: 'would like to', 把: 'takes what you change', 改成: 'change into' }, { 改成: ['换成', '改为'] },
  [['上午|下午', "I'd like to change the morning to the afternoon."], ['单人间|双人间', "I'd like to change the single room to a double room."], ['星期一|星期三', "I'd like to change Monday to Wednesday.", '周一|周三'], ['两个人|三个人', "I'd like to change two people to three people."], ['今天的票|明天的', "I'd like to change today's ticket to tomorrow's.", '今天的票|明天的票']]);
p('travel', '还有吗', 3, 'What is still free', 'Are there any … left for …?', '{when}还有{what}吗？', 'For tickets, rooms and seats. 还 means “still”.',
  { 还有: 'still have', 吗: 'makes it a question' }, {},
  [['今天|票', 'Are there any tickets left for today?'], ['明天|房间', 'Are there any rooms left for tomorrow?'], ['周末|座位', 'Are there any seats left for the weekend?', '周末|位子', '周末|位置'], ['晚上|车票', 'Are there any train tickets left for the evening?', '晚上|火车票'], ['下星期|名额', 'Are there any places left for next week?', '下周|名额']], ['{0}还有没有{1}？', '还有{0}的{1}吗？', '还有没有{0}的{1}？']);

// ---- entertainment
p('entertainment', '要不要一起去', 3, 'Inviting someone', 'Do you want to go … together?', '要不要一起去{what you’ll do}？', 'A relaxed way to invite a friend along.',
  { 要不要: 'want to or not', 一起: 'together', 去: 'to go' }, { 要不要: ['你要不要', '想不想', '你想不想', '我们要不要'] },
  [['看电影', 'Do you want to go and see a film together?', '看个电影'], ['唱歌', 'Do you want to go singing together?'], ['爬山', 'Do you want to go hiking together?'], ['喝咖啡', 'Do you want to go for a coffee together?', '喝杯咖啡'], ['游泳', 'Do you want to go swimming together?']], ['要一起去{0}吗？', '你要一起去{0}吗？', '你想一起去{0}吗？', '想一起去{0}吗？']);
p('entertainment', '有空吗去吧', 3, 'Making a plan', "Are you free …? Let's go …", '你{when}有空吗？我们去{what}吧。', 'Ask first, then suggest. 吧 turns it into “let’s”.',
  { 有空: 'to be free', 我们去: "let's go", 吧: 'makes it a suggestion' }, { 有空: ['有时间'], 我们: ['咱们', '我们一起'] },
  [['周末|爬山', "Are you free at the weekend? Let's go hiking."], ['明天|打球', "Are you free tomorrow? Let's go and play ball.", '明天|打打球'], ['晚上|吃饭', "Are you free this evening? Let's go and eat.", '今天晚上|吃饭', '今晚|吃饭'], ['星期五|唱歌', "Are you free on Friday? Let's go singing.", '周五|唱歌'], ['下午|喝茶', "Are you free this afternoon? Let's go and drink tea.", '今天下午|喝茶']], ['{0}你有空吗？我们去{1}吧。']);
p('entertainment', '最喜欢的是', 2, 'Your favourite', 'My favourite … is …', '我最喜欢的{the kind}是{your favourite}。', 'For films, food, sport, anything. 最 means “most”.',
  { 最: 'most', 喜欢的: 'that I like', 是: 'is' }, { 喜欢: ['爱'] },
  [['运动|游泳', 'My favourite sport is swimming.'], ['颜色|蓝色', 'My favourite colour is blue.'], ['季节|秋天', 'My favourite season is autumn.'], ['水果|西瓜', 'My favourite fruit is watermelon.'], ['电影|这部', 'My favourite film is this one.', '电影|这个']]);
p('entertainment', '比我想的', 3, 'Not as expected', '… is … than I thought.', '{the thing}比我想的{how}。', 'To say how something really was. No 很 after 比.',
  { 比: 'compared with', 我想的: 'what I thought' }, { 我想的: ['我想象的', '我想的还', '我想的要'] },
  [['电影|好看', 'The film is better than I thought.', '这部电影|好看'], ['考试|难', 'The exam is harder than I thought.'], ['这本书|有意思', 'This book is more interesting than I thought.', '这本书|有趣'], ['票|贵', 'The tickets are more expensive than I thought.'], ['路|远', 'The way is further than I thought.']]);
p('entertainment', '从来没', 3, 'Something you’ve never done', "I've never …", '我从来没{what you’ve never done}。', 'For something new to you. The verb takes 过.',
  { 从来: 'ever, always', 没: 'have not' }, { 没: ['没有'], 从来: ['从', '还从来', '以前从来'] },
  [['看过这部电影', "I've never seen this film.", '看过这个电影'], ['去过北京', "I've never been to Beijing."], ['吃过这个菜', "I've never eaten this dish.", '吃过这道菜', '尝过这个菜'], ['学过音乐', "I've never studied music."], ['坐过船', "I've never been on a boat."]]);
p('entertainment', '最近在什么', 3, 'These days', 'What are you … these days?', '你最近在{doing}什么？', 'To swap tips on shows, books and music, or just catch up.',
  { 最近: 'lately', 在: 'doing now', 什么: 'what' }, { 什么: ['什么呢', '些什么', '啥'] },
  [['看', 'What are you watching these days?'], ['听', 'What are you listening to these days?'], ['学', 'What are you studying these days?', '学习'], ['忙', 'What are you busy with these days?'], ['玩', 'What are you playing these days?']], ['最近你在{0}什么？']);

// ---- humour
p('humour', '别我了', 4, 'Stop it!', 'Stop … me!', '别{what they do}我了！', 'With friends, half serious. 别…了 means “stop doing it”.',
  { 别: "don't", 我: 'me', 了: 'any more' }, { 别: ['不要', '你别', '别再'] },
  [['笑', 'Stop laughing at me!'], ['骗', 'Stop tricking me!'], ['逗', 'Stop teasing me!'], ['催', 'Stop rushing me!'], ['夸', 'Stop praising me!']]);
p('humour', '不会是吧', 4, 'A playful suspicion', "Don't tell me …?", '你不会是{what you suspect}吧？', 'When you guess the truth and can’t quite believe it.',
  { 不会是: "it couldn't be that", 吧: 'I suspect' }, { 是: [''], 你: ['你该'] },
  [['忘了', "Don't tell me you forgot?", '忘记了'], ['迷路了', "Don't tell me you're lost?"], ['又迟到了', "Don't tell me you're late again?"], ['生气了', "Don't tell me you're angry?"], ['还没起床', "Don't tell me you're still not up?"]]);
p('humour', '真会', 3, 'A knack for it', '… really know how to …', '{who}真会{the knack}！', 'Praise or a tease: your tone decides.',
  { 真: 'really', 会: 'know how to' }, { 真会: ['真的很会', '真的会', '太会'] },
  [['你|开玩笑', 'You really know how to joke!'], ['他|说话', 'He really knows how to talk!', '他|讲话'], ['她|做菜', 'She really knows how to cook!', '她|做饭'], ['你|花钱', 'You really know how to spend money!'], ['他们|玩', 'They really know how to have fun!']]);
p('humour', '差点儿', 4, 'A near miss', 'I nearly …', '我差点儿{what nearly happened}！', 'For stories. It didn’t happen, but it was close.',
  { 差点儿: 'nearly' }, { 差点儿: ['差一点儿', '差点儿就'] },
  [['忘了', 'I nearly forgot!', '忘记了'], ['迟到了', 'I was nearly late!', '迟到'], ['睡着了', 'I nearly fell asleep!'], ['摔倒了', 'I nearly fell over!', '摔倒'], ['笑出来', 'I nearly burst out laughing!', '笑出来了']]);
p('humour', '把我了', 4, 'What it did to you', '… did … to me', '{who or what}把我{what it did}了！', 'Big feelings, told with a smile. 把 shows what was done to you.',
  { 把我: 'takes me and', 了: 'done' }, { 把: ['可把'] },
  [['你|吓死', 'You scared me to death!'], ['他|笑死', 'He made me die laughing!'], ['这个问题|难住', 'This question has me stumped!', '这道题|难住'], ['孩子|累坏', 'The kids wore me out!', '孩子们|累坏'], ['这件事|气死', 'This made me furious!', '这事|气死']]);
p('humour', '都怪', 4, 'Whose fault it is', "It's all …'s fault.", '都怪{who or what}。', 'To blame someone, yourself, or just the weather.',
  { 都: 'all', 怪: 'to blame' }, { 都怪: ['都是因为', '全怪', '这都怪', '都要怪'] },
  [['我', "It's all my fault."], ['天气', "It's all the weather's fault."], ['你', "It's all your fault."], ['闹钟', "It's all the alarm clock's fault."], ['堵车', "It's all the traffic jam's fault."]]);

// ---- feelings and friends
p('feelings', '有点儿', 2, 'A bit of a feeling', "I'm a bit …", '我有点儿{the feeling}。', 'For feelings that aren’t so good. It sounds softer than 很.',
  { 有点儿: 'a bit' }, { 有点儿: ['有一点儿'] },
  [['累', "I'm a bit tired."], ['紧张', "I'm a bit nervous."], ['担心', "I'm a bit worried."], ['想家', "I'm a bit homesick."], ['不高兴', "I'm a bit unhappy.", '不开心']]);
p('feelings', '让我很', 3, 'What made you feel it', '… made me very …', '{what it was}让我很{the feeling}。', 'To say where a feeling comes from.',
  { 让我: 'makes me', 很: 'very' }, { 让: ['使'], 很: ['非常', '特别', '真'] },
  [['这个消息|高兴', 'This news made me very happy.', '这个消息|开心'], ['这件事|难过', 'This matter made me very sad.', '这件事|伤心'], ['考试|紧张', 'The exam made me very nervous.'], ['你的话|感动', 'Your words touched me very much.'], ['那部电影|失望', 'That film made me very disappointed.', '那个电影|失望']]);
p('feelings', '别担心', 3, 'Comforting someone', "Don't be …, …", '别{the feeling}，{the comfort}。', 'First the feeling, then a reason to let it go.',
  { 别: "don't" }, { 别: ['不要', '你别', '你不要'] },
  [['担心|有我呢', "Don't worry, I'm here."], ['着急|还有时间', "Don't be in a hurry, there's still time.", '急|还有时间'], ['难过|会好的', "Don't be sad, it'll be all right.", '伤心|会好的', '难过|一切都会好的'], ['生气|他不是故意的', "Don't be angry, he didn't do it on purpose."], ['害怕|没事的', "Don't be afraid, it's fine.", '怕|没事的', '害怕|没事']]);
p('feelings', '要是就好了', 4, 'If only', 'If only …', '要是{your wish}就好了。', 'For something you wish were true.',
  { 要是: 'if', 就好了: 'then it would be good' }, { 要是: ['如果'] },
  [['你在这儿', 'If only you were here.', '你在这里', '你也在这儿'], ['明天不用上班', "If only I didn't have to work tomorrow.", '我明天不用上班', '明天不上班'], ['早点儿认识你', "If only I'd met you sooner.", '我早点儿认识你', '早认识你', '能早点儿认识你'], ['每天都是周末', 'If only every day were a weekend.', '天天都是周末'], ['我会说中文', 'If only I could speak Chinese.', '会说中文', '我会讲中文']]);
p('feelings', '谢谢你', 2, 'Thanks for something', 'Thank you for …', '谢谢你{what they did}。', 'What you’re thankful for goes straight after 谢谢你.',
  { 谢谢你: 'thank you' }, { 谢谢你: ['谢谢您', '谢谢', '感谢你'] },
  [['帮我', 'Thank you for helping me.', '帮助我', '帮我的忙'], ['来看我', 'Thank you for coming to see me.'], ['告诉我', 'Thank you for telling me.'], ['陪我', 'Thank you for keeping me company.'], ['等我这么久', 'Thank you for waiting so long for me.', '等了我这么久', '等我那么久']]);
p('feelings', '不是故意的', 4, 'Not on purpose', "I didn't mean to …", '我不是故意{what you did}的。', 'To say sorry properly: it happened, but you didn’t mean it.',
  { 不是: 'it is not', 故意: 'on purpose', 的: 'closes the 是…的 pair' }, {},
  [['迟到', "I didn't mean to be late.", '来晚'], ['骗你', "I didn't mean to deceive you."], ['让你生气', "I didn't mean to make you angry.", '惹你生气'], ['不接电话', "I didn't mean not to answer the phone.", '不接你电话', '不接你的电话'], ['说这些话', "I didn't mean to say those things.", '说那些话', '那么说']]);

// ---- health
p('health', '有点儿疼', 3, 'Where it hurts', 'My … hurts a bit.', '我{where}有点儿疼。', 'At the doctor’s, or to a friend. No 的 is needed.',
  { 有点儿: 'a bit', 疼: 'to hurt' }, { 疼: ['痛'], 有点儿: ['有一点儿'] },
  [['头', 'My head hurts a bit.'], ['肚子', 'My stomach hurts a bit.'], ['牙', 'My tooth hurts a bit.', '牙齿'], ['嗓子', 'My throat hurts a bit.'], ['腿', 'My leg hurts a bit.']], ['我的{0}有点儿疼。']);
p('health', '好几天了', 3, 'How long you’ve had it', "I've … for several days.", '我{what’s wrong}好几天了。', 'The first thing a doctor asks. How long goes after what’s wrong.',
  { 好几天: 'quite a few days', 了: 'up to now' }, { 好几天: ['几天', '很多天'] },
  [['咳嗽', "I've been coughing for several days.", '咳嗽了'], ['发烧', "I've had a fever for several days.", '发烧了'], ['头疼', "I've had a headache for several days.", '头疼了', '头痛'], ['没睡好', "I haven't slept well for several days."], ['不舒服', "I've been unwell for several days.", '不舒服了']]);
p('health', '医生说我', 3, 'Doctor’s orders', 'The doctor says I …', '医生说我{the advice}。', 'To pass on what the doctor told you.',
  { 医生: 'doctor', 说: 'to say' }, { 医生: ['大夫'] },
  [['要多喝水', 'The doctor says I need to drink more water.', '需要多喝水', '应该多喝水'], ['需要休息', 'The doctor says I need to rest.', '要休息', '应该休息'], ['不能喝酒', "The doctor says I can't drink alcohol."], ['应该早点儿睡', 'The doctor says I should go to bed earlier.', '应该早点儿睡觉', '应该早睡', '要早点儿睡'], ['应该多运动', 'The doctor says I should exercise more.', '要多运动']]);
p('health', '这个药一天', 3, 'Taking medicine', 'Take this medicine … a day, …', '这个药一天{how often}，{when}吃。', 'What the chemist tells you, so it’s worth knowing by heart.',
  { 这个药: 'this medicine', 一天: 'a day', 吃: 'to eat, to take' }, { 这个药: ['这种药', '这药'], 一天: ['每天'] },
  [['三次|饭后', 'Take this medicine three times a day, after meals.'], ['两次|饭前', 'Take this medicine twice a day, before meals.'], ['一次|睡觉前', 'Take this medicine once a day, before bed.', '一次|睡前'], ['四次|吃饭时', 'Take this medicine four times a day, with meals.', '四次|吃饭的时候'], ['一次|早上', 'Take this medicine once a day, in the morning.', '一次|早晨']], ['这个药一天吃{0}，{1}吃。']);
p('health', '你最好', 3, 'Good advice', "You'd better …", '你最好{the advice}。', 'Friendly but firm. Too strong for your boss.',
  { 最好: 'had better' }, { 最好: ['最好还是'] },
  [['去看医生', "You'd better go and see a doctor.", '去看大夫', '去看看医生', '看医生'], ['多休息', "You'd better rest more."], ['在家休息', "You'd better rest at home.", '在家里休息'], ['别喝酒', "You'd better not drink alcohol.", '不要喝酒', '不喝酒'], ['多穿点儿衣服', "You'd better put on more clothes.", '多穿一点儿衣服', '多穿衣服']]);
p('health', '的时候会', 4, 'When it happens', '… when I …', '我{what you’re doing}的时候会{what happens}。', 'To describe a problem that comes and goes.',
  { 的时候: 'when', 会: 'tends to' }, { 会: ['就会', '总会'], 的时候: ['时'] },
  [['跑步|头晕', 'I get dizzy when I run.'], ['吃饭|牙疼', 'I get toothache when I eat.', '吃东西|牙疼'], ['走路|腿疼', 'My leg hurts when I walk.'], ['睡觉|咳嗽', 'I cough when I sleep.'], ['紧张|肚子疼', 'I get stomach ache when I’m nervous.']]);

module.exports = P;
