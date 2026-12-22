/* structures.js — how longer Chinese sentences are put together, for site/structure.js (#/sentences).
 * Written by hand for HanziHome. Each structure has sentences that grow from their bones:
 *
 *   s(ENGLISH, WRONG, PARTS, END)
 *     ENGLISH  one line a stage, what is new in it in [brackets]; the first is the bones alone
 *     WRONG    two readings of the whole that take its structure wrongly, each [reading, why it isn't that]
 *     PARTS    'STAGE ROLE FLAG / characters / pinyin / gloss', in the order they are said, words
 *              split with |. What joins at one stage stands together. FLAG: < may also stand one
 *              part earlier, > one part later (昨天我… and 我昨天…).
 *     END      。 unless given
 * The roles are named in structure.js (ST_ROLE). Checked by test/structures.js. */
HZ.structures = (() => {
  const s = (en, wrong, parts, end = '。') => ({ en, wrong: wrong.map(w => w[0]), no: wrong.map(w => w[1]), end, parts: parts.map(x => {
    const [head, zh, pin, gloss] = x.split(' / '), [stage, role, flag = ''] = head.split(' ');
    return { s: +stage, r: role, f: flag, zh, pin, en: gloss };
  }) });
  // a long one, that puts several structures together
  const hard = (...a) => ({ ...s(...a), hard: true });
  return [
    { id: 'order', level: 1, title: 'When, where, then the verb', short: 'When + where', pattern: 'who + when + where + verb',
      why: 'English adds the time and place at the end. Chinese sets the scene first: when, then where, then what happens. In a long sentence, what stands between the person and the verb is usually just the scene.',
      mistake: ['我学习中文在家每天。', '我每天在家学习中文。'], own: 'Say what you did yesterday, and where you did it.',
      s: [
        s(['I read a book.', 'I read a book [yesterday].', 'I read a book [at the library] yesterday.'], [
          ['I saw the library’s book yesterday.', '我 is the one doing 看, and what I read is 一本书. The library is only where: 在图书馆.'],
          ['The book I read is at the library.', 'There is no 的 joining the book to the library. 在图书馆 stands before the verb, so it says where I read, not where the book is.']],
          ['0 who / 我 / wǒ / I', '1 when < / 昨天 / zuó tiān / yesterday', '2 where / 在|图书馆 / zài|tú shū guǎn / at the library', '0 verb / 看|了 / kàn|le / read', '0 what / 一|本|书 / yī|běn|shū / a book']),
        s(['She runs.', 'She runs [every morning].', 'She runs [in the park] every morning.'], [
          ['She runs to the park every morning.', '在公园 says where the running happens. “Running to the park” would be 跑到公园.'],
          ['She walks past the park every morning.', '跑步 is “to run”, and 在 puts her inside the park, not going past it.']],
          ['0 who / 她 / tā / she', '1 when < / 每天|早上 / měi tiān|zǎo shang / every morning', '2 where / 在|公园 / zài|gōng yuán / in the park', '0 verb / 跑步 / pǎo bù / runs']),
        s(['We’re meeting.', 'We’re meeting [next Saturday].', 'We’re meeting [at school] next Saturday.'], [
          ['We met at school last Saturday.', '下个星期六 is “next Saturday”. “Last Saturday” would be 上个星期六.'],
          ['We’re going to see the school next Saturday.', '见面 is “to meet someone”. The school is only the place: 在学校.']],
          ['0 who / 我们 / wǒ men / we', '1 when < / 下|个|星期六 / xià|gè|xīng qī liù / next Saturday', '2 where / 在|学校 / zài|xué xiào / at school', '0 verb / 见面 / jiàn miàn / meet']),
        s(['He found a job.', 'He found a job [last year].', 'He found a job [in China] last year.'], [
          ['He left his job in China last year.', '找到 is “to find”. Nothing here says that he left a job.'],
          ['He worked in China until last year.', '找到了工作 is “found a job”: it began last year. Nothing says that it ended then.']],
          ['0 who / 他 / tā / he', '1 when < / 去年 / qù nián / last year', '2 where / 在|中国 / zài|Zhōng guó / in China', '0 verb / 找到|了 / zhǎo dào|le / found', '0 what / 工作 / gōng zuò / a job']),
        s(['The children do their homework.', 'The children do their homework [in the evening].', 'The children do their homework [in their room] in the evening.'], [
          ['The children’s room is tidy in the evening.', '房间 only comes in 在房间里, which says where. What it is about is 孩子们, and what they do is 写作业.'],
          ['In the evening the children write about their room.', 'What they write is 作业, homework. The room is where they do it, not what they write about.']],
          ['0 who / 孩子们 / hái zi men / the children', '1 when < / 晚上 / wǎn shang / in the evening', '2 where / 在|房间|里 / zài|fáng jiān|lǐ / in the room', '0 verb / 写 / xiě / write', '0 what / 作业 / zuò yè / homework']),
        hard(['We made Chinese food.', 'We made Chinese food [at a friend’s house].', 'We made Chinese food [together] at a friend’s house.', 'We made Chinese food together at a friend’s house [last weekend].'], [
          ['We went to a friend’s Chinese restaurant together last weekend.', '朋友家 is “a friend’s home”, and 在 says where. The verb is 做, “make”: we did the cooking.'],
          ['A friend made Chinese food at our house last weekend.', '我们 comes first, so we did the cooking. The house is 朋友家, the friend’s.']],
          ['0 who / 我们 / wǒ men / we', '3 when < / 上|个|周末 / shàng|gè|zhōu mò / last weekend', '1 where / 在|朋友|家 / zài|péng you|jiā / at a friend’s house', '2 how < / 一起 / yī qǐ / together', '0 verb / 做|了 / zuò|le / made', '0 what / 中国菜 / Zhōng guó cài / Chinese food']),
      ] },
    { id: 'which', level: 2, title: 'Long descriptions come before the noun', short: 'Descriptions + 的', pattern: 'description + 的 + noun',
      why: 'English puts “that I met yesterday” after the noun. Chinese puts all of it in front, ending in 的, with no word for who or that. When you meet 的, look just after it for the noun, and treat everything before it as one block that says which one.',
      mistake: ['那个朋友我昨天认识的很高兴。', '我昨天认识的那个朋友很高兴。'], own: 'Say something about one particular person or thing: the friend you met, the food you ate, the book you bought.',
      s: [
        s(['That friend is very happy.', 'That friend [I met] is very happy.', 'That friend I met [yesterday] is very happy.'], [
          ['I was very happy to meet that friend yesterday.', '我昨天认识的 ends in 的, so it only says which friend. The one who is happy is 那个朋友, after 的.'],
          ['That friend was very happy to meet me yesterday.', 'The person before 认识 did the meeting, and that is 我. 很高兴 is about the friend as they are, not about meeting me.']],
          ['1 which / 我 / wǒ / I', '2 which < / 昨天 / zuó tiān / yesterday', '1 which / 认识|的 / rèn shi|de / met', '0 who / 那|个|朋友 / nà|gè|péng you / that friend', '0 verb / 很|高兴 / hěn|gāo xìng / is very happy']),
        s(['That person is my teacher.', 'That person [sitting next to me] is my teacher.'], [
          ['My teacher is sitting next to that person.', 'The noun after 的 is 那个人, so that is who it’s about. The teacher comes after 是: that person is my teacher.'],
          ['I’m sitting next to a friend of my teacher’s.', 'The one sitting is 那个人, not me: 坐在我旁边的 describes that person. And 我的老师 is “my teacher”, not a friend of theirs.']],
          ['1 which / 坐|在 / zuò|zài / sitting', '1 which / 我|旁边|的 / wǒ|páng biān|de / next to me', '0 who / 那|个|人 / nà|gè|rén / that person', '0 verb / 是 / shì / is', '0 what / 我|的|老师 / wǒ|de|lǎo shī / my teacher']),
        s(['The breakfast was delicious.', 'The breakfast [Mum made] was delicious.', 'The breakfast Mum made [this morning] was delicious.'], [
          ['Mum ate a delicious breakfast this morning.', '妈妈 is inside the description before 的. What it’s about is 早饭, and nobody is said to eat it.'],
          ['Mum made this morning’s breakfast late.', '今天早上做的 says when it was made, not that it was late. 很好吃 is about how it tastes.']],
          ['1 which / 妈妈 / mā ma / Mum', '2 which < / 今天|早上 / jīn tiān|zǎo shang / this morning', '1 which / 做|的 / zuò|de / made', '0 who / 早饭 / zǎo fàn / the breakfast', '0 verb / 很|好吃 / hěn|hǎo chī / was delicious']),
        s(['There are more and more people.', 'There are more and more people [who want to learn Chinese].'], [
          ['People want to learn more and more Chinese.', '越来越多 comes after 人, so it is the people who are more and more, not the Chinese they learn.'],
          ['More and more Chinese people want to study.', '中文 is what they want to learn. “Chinese people” would be 中国人.']],
          ['1 which / 想|学 / xiǎng|xué / want to learn', '1 which / 中文|的 / Zhōng wén|de / Chinese', '0 who / 人 / rén / people', '0 verb / 越来越|多 / yuè lái yuè|duō / more and more']),
        s(['That book has gone missing.', 'That book [he bought] has gone missing.', 'That book he bought [in Beijing] has gone missing.', 'That book he bought in Beijing [last year] has gone missing.'], [
          ['He bought that book in Beijing because his had gone missing.', 'Everything before 的 only says which book. Nothing says why he bought it: there is no 因为.'],
          ['He went missing in Beijing last year with that book.', '他 is inside the description before 的. What has gone missing is 那本书, right after it.']],
          ['1 which / 他 / tā / he', '3 which < / 去年 / qù nián / last year', '2 which / 在|北京 / zài|Běi jīng / in Beijing', '1 which / 买|的 / mǎi|de / bought', '0 who / 那|本|书 / nà|běn|shū / that book', '0 verb / 不|见|了 / bù|jiàn|le / has gone missing']),
        hard(['That neighbour is a doctor.', 'That neighbour [who helped me move] is a doctor.', 'That neighbour who helped me move [yesterday] is a doctor.', 'That neighbour who helped me move yesterday is a doctor [from Shanghai].'], [
          ['The doctor from Shanghai helped my neighbour move yesterday.', '帮我搬家 is “helped me move”, so I am the one who moved. The neighbour did the helping, and is the doctor too.'],
          ['That neighbour is moving in with a doctor from Shanghai.', '搬家 is inside the description before 的, and it was me who moved. The main verb is 是.']],
          ['2 which / 昨天 / zuó tiān / yesterday', '1 which / 帮|我|搬家|的 / bāng|wǒ|bān jiā|de / helped me move', '0 who / 那|个|邻居 / nà|gè|lín jū / that neighbour', '0 verb / 是|一|位 / shì|yī|wèi / is a', '3 which / 从|上海|来|的 / cóng|Shàng hǎi|lái|de / from Shanghai', '0 what / 医生 / yī shēng / doctor']),
      ] },
    { id: 'object', level: 3, title: 'A description in the middle', short: '的 after the verb', pattern: 'who + verb + description + 的 + noun',
      why: 'The block before 的 can sit in the middle of a sentence too. The main verb comes first, the noun it belongs to comes last, and the description is squeezed in between. Jump from the verb to the noun after 的, then go back for the rest.',
      mistake: ['我喜欢菜你做的。', '我喜欢你做的菜。'], own: 'Say what you like, want or remember, and which one: the food someone makes, the words someone said.',
      s: [
        s(['I like the food.', 'I like the food [you make].'], [
          ['You like the food I make.', 'The verb before 的 belongs to 你, so you make the food. The one who likes it is 我, at the start.'],
          ['I like making food for you.', '喜欢 takes 菜, the food. 你做的 only says which food, and nothing here means “for you”.']],
          ['0 who / 我 / wǒ / I', '0 verb / 喜欢 / xǐ huan / like', '1 which / 你 / nǐ / you', '1 which / 做|的 / zuò|de / make', '0 what / 菜 / cài / the food']),
        s(['He forgot that sentence.', 'He forgot that sentence [the teacher said].', 'He forgot that sentence the teacher said [yesterday].'], [
          ['The teacher forgot that sentence he said yesterday.', '他 comes first, with 忘了, so he forgot. 老师 is inside the description: the teacher said it.'],
          ['He forgot to say that sentence to the teacher yesterday.', '说 is inside the description before 的, and the teacher does it. He didn’t forget to speak: he forgot 那句话.']],
          ['0 who / 他 / tā / he', '0 verb / 忘|了 / wàng|le / forgot', '1 which / 老师 / lǎo shī / the teacher', '2 which < / 昨天 / zuó tiān / yesterday', '1 which / 说|的 / shuō|de / said', '0 what / 那|句|话 / nà|jù|huà / that sentence']),
        s(['We went to that restaurant.', 'We went to that restaurant [a friend recommended].'], [
          ['A friend went to that restaurant we recommended.', 'The people who went are 我们, at the start. 朋友 stands before 介绍的, so the friend did the recommending.'],
          ['We went to that restaurant with a friend.', '“With a friend” would be 跟朋友, before 去. Here 朋友介绍的 says which restaurant.']],
          ['0 who / 我们 / wǒ men / we', '0 verb / 去|了 / qù|le / went to', '1 which / 朋友 / péng you / a friend', '1 which / 介绍|的 / jiè shào|de / recommended', '0 what / 那|家|饭馆 / nà|jiā|fàn guǎn / that restaurant']),
        s(['I want to buy a bag.', 'I want to buy a bag [that can hold lots of books].'], [
          ['I want to buy a bag and lots of books.', '很多书 is inside the description before 的: it says what the bag can hold. The only thing to buy is 包.'],
          ['I want to put a bag on lots of books.', 'What I want to do is 买, buy. 放 is inside the description: the books go in the bag.']],
          ['0 who / 我 / wǒ / I', '0 verb / 想|买|一|个 / xiǎng|mǎi|yī|gè / want to buy a', '1 which / 可以|放 / kě yǐ|fàng / can hold', '1 which / 很多|书|的 / hěn duō|shū|de / lots of books', '0 what / 包 / bāo / bag']),
        s(['She found the phone.', 'She found the phone [she lost].', 'She found the phone she lost [last month].'], [
          ['She lost the phone she found last month.', 'She found it first in the sentence: 她找到了 is the main part. 上个月丢的 only says which phone, so last month is when she lost it.'],
          ['Someone found her phone and lost it last month.', 'The first 她 did the finding, so it wasn’t someone else. 丢 is inside the description: she lost it before that.']],
          ['0 who / 她 / tā / she', '0 verb / 找到|了 / zhǎo dào|le / found', '1 which / 她 / tā / she', '2 which < / 上|个|月 / shàng|gè|yuè / last month', '1 which / 丢|的 / diū|de / lost', '0 what / 手机 / shǒu jī / the phone']),
        hard(['I remember those stories.', 'I have [always] remembered those stories.', 'I have always remembered those stories [Grandpa told me].', 'I have always remembered those stories Grandpa told me [when I was little].'], [
          ['Grandpa always remembers those stories I told him.', '我 comes first, so I do the remembering. 爷爷 is inside the description: he told the stories.'],
          ['When I was little, I always told Grandpa those stories.', '给我 is “to me”, so Grandpa did the telling. The main verb is 记得, “remember”.']],
          ['0 who / 我 / wǒ / I', '1 how / 一直 / yī zhí / always', '0 verb / 记得 / jì de / remember', '3 which / 小|时候 / xiǎo|shí hou / when little', '2 which / 爷爷 / yé ye / Grandpa', '2 which / 给|我|讲|的 / gěi|wǒ|jiǎng|de / told me', '0 what / 那些|故事 / nà xiē|gù shi / those stories']),
      ] },
    { id: 'with', level: 2, title: 'With, to, for and from come before the verb', short: '跟, 给, 对, 从', pattern: 'who + 跟/给/对/从 + person or place + verb',
      why: 'English puts “with him”, “to her” and “for me” after the verb. In Chinese these phrases come before it. So when you see 跟, 给, 对 or 从, hold on: the verb is still to come.',
      mistake: ['我去看电影跟朋友。', '我跟朋友去看电影。'], own: 'Say what you do with someone, or for someone.',
      s: [
        s(['I’m going to see a film.', 'I’m going to see a film [with a friend].', 'I’m going to see a film with a friend [tomorrow].'], [
          ['I’ll tell a friend about the film tomorrow.', '跟朋友 is “with a friend”, and the verb is 去看. Nobody is told anything.'],
          ['I’m going to see a film about a friend tomorrow.', '跟 before a person is “with”, not “about”. The friend comes along to the film.']],
          ['0 who / 我 / wǒ / I', '2 when < / 明天 / míng tiān / tomorrow', '1 with / 跟|朋友 / gēn|péng you / with a friend', '0 verb / 去|看 / qù|kàn / go to see', '0 what / 电影 / diàn yǐng / a film']),
        s(['Mum makes a phone call.', 'Mum phones [me].', 'Mum phones me [every week].'], [
          ['I phone Mum every week.', '妈妈 comes first, so she makes the call. 给我 is “to me”, so I get it.'],
          ['Mum gives me a new phone every week.', '给 here is “to”, and the verb after it is 打电话, to phone. No phone is given.']],
          ['0 who / 妈妈 / mā ma / Mum', '2 when < / 每|个|星期 / měi|gè|xīng qī / every week', '1 with / 给|我 / gěi|wǒ / to me', '0 verb / 打 / dǎ / make', '0 what / 电话 / diàn huà / a phone call']),
        s(['The teacher said a lot.', 'The teacher said a lot [to the students].', 'The teacher said a lot to the students [just now].'], [
          ['The students said a lot to the teacher just now.', '老师 comes first and does the talking. 对学生 is “to the students”, so they listen.'],
          ['The teacher just said that the students talk a lot.', '对学生 is “to the students”: they are who the teacher spoke to, not what the teacher said.']],
          ['0 who / 老师 / lǎo shī / the teacher', '2 when < / 刚才 / gāng cái / just now', '1 with / 对|学生 / duì|xué sheng / to the students', '0 verb / 说|了 / shuō|le / said', '0 what / 很多|话 / hěn duō|huà / a lot']),
        s(['He walks home.', 'He walks home [from school].', 'He walks home from school [every day].'], [
          ['He walks to school from home every day.', '从 is “from”, so 从学校 is where he starts. 回家 is where he ends up: home.'],
          ['He leaves school early every day.', '从学校 goes with 走回家: it is where he walks from. Nothing says that it’s early.']],
          ['0 who / 他 / tā / he', '2 when < / 每天 / měi tiān / every day', '1 with / 从|学校 / cóng|xué xiào / from school', '0 verb / 走|回|家 / zǒu|huí|jiā / walks home']),
        hard(['He cooks.', 'He cooks [for Grandma].', 'He cooks for Grandma [with his daughter].', 'He [often] cooks for Grandma with his daughter.', 'He often cooks for Grandma with his daughter [at weekends].'], [
          ['Grandma often cooks for him and his daughter at weekends.', '他 comes first, so he does the cooking. 给奶奶 is “for Grandma”, so she gets the food.'],
          ['He often takes his daughter to Grandma’s to eat at weekends.', '做饭 is “to cook”, and 给奶奶 says who it is for. Nobody is said to go anywhere.']],
          ['0 who / 他 / tā / he', '4 when < / 周末 / zhōu mò / at weekends', '3 how / 常常 / cháng cháng / often', '2 with / 跟|女儿|一起 / gēn|nǚ ér|yī qǐ / together with his daughter', '1 with / 给|奶奶 / gěi|nǎi nai / for Grandma', '0 verb / 做饭 / zuò fàn / cooks']),
      ] },
    { id: 'de', level: 2, title: 'How well it’s done comes after the verb', short: 'Verb + 得', pattern: 'who + verb + 得 + how',
      why: '得 after a verb means a comment is coming: how well, how fast, how much. The comment is the news of the sentence. The verb itself is only what is being commented on.',
      mistake: ['她很好说中文。', '她中文说得很好。'], own: 'Say how well, how early or how fast someone does something.',
      hint: { what: 'Nothing comes between the verb and 得, so what it acts on goes in front of the verb.', how: 'It makes the comment stronger, so it goes right in front of the comment, after 得.' },
      s: [
        s(['She speaks very well.', 'She speaks [Chinese] very well.'], [
          ['She says Chinese is very good.', '说得 is about how she speaks: 说得很好 is “speaks very well”. 中文 is what she speaks, not what is good.'],
          ['She has to speak good Chinese.', '得 straight after a verb is read de, and what follows says how well. “Must” would be 得 (děi), before the verb.']],
          ['0 who / 她 / tā / she', '1 what < / 中文 / Zhōng wén / Chinese', '0 verb / 说|得 / shuō|de / speaks', '0 how / 很|好 / hěn|hǎo / very well']),
        s(['He didn’t sleep very well.', 'He didn’t sleep very well [last night].'], [
          ['He didn’t go to sleep last night.', 'He did sleep: 不太好 comes after 睡得, so it is the sleep that wasn’t good.'],
          ['He wasn’t very well last night, so he slept.', '不太好 comes after 睡得, so it is how he slept, not how he was. Nothing here means “so”.']],
          ['0 who / 他 / tā / he', '1 when < / 昨天|晚上 / zuó tiān|wǎn shang / last night', '0 verb / 睡|得 / shuì|de / slept', '0 how / 不|太|好 / bù|tài|hǎo / not very well']),
        s(['I got up very early.', 'I got up very early [this morning].'], [
          ['I have to get up very early in the mornings.', '今天早上 is “this morning” only. And 得 after 起 is read de and leads to how it was done. It isn’t děi, “must”.'],
          ['I didn’t have to get up early this morning.', 'There is no 不 in it. 起得很早 says that I did get up, and how: very early.']],
          ['0 who / 我 / wǒ / I', '1 when < / 今天|早上 / jīn tiān|zǎo shang / this morning', '0 verb / 起|得 / qǐ|de / got up', '0 how / 很|早 / hěn|zǎo / very early']),
        s(['The food is well cooked.', 'The food is [really] well cooked.', 'The food [you make] is really well cooked.'], [
          ['You really like cooking good food.', '真 stands in 做得真好, so it says how well it’s cooked. “Liking to cook” would be 喜欢做菜.'],
          ['You have to cook really good food.', '得 straight after 做 is read de: what follows says how well it is cooked. “Must” would be 得 (děi), before the verb.']],
          ['2 which / 你|的 / nǐ|de / your', '0 who / 菜 / cài / the food', '0 verb / 做|得 / zuò|de / is cooked', '1 how / 真 / zhēn / really', '0 how / 好 / hǎo / well']),
        hard(['He speaks well.', 'He speaks [Chinese] well.', 'He speaks Chinese [as] well [as a Chinese person].', '[Although he’s only studied for two years,] he speaks Chinese as well as a Chinese person.'], [
          ['He’s studied with Chinese people for two years, so he speaks well.', '跟…一样 is “the same as”: it compares him with them. And 虽然 is “although”, not “because”.'],
          ['He has to speak Chinese as well as a Chinese person in two years.', '得 straight after 说 is read de: what follows says how he speaks. And 学了 is over: he has done the two years.']],
          ['3 if > / 虽然|只|学|了|两|年|， / suī rán|zhǐ|xué|le|liǎng|nián| / although he’s only studied for two years', '0 who / 他 / tā / he', '1 what < / 中文 / Zhōng wén / Chinese', '0 verb / 说|得 / shuō|de / speaks', '2 how / 跟|中国人|一样 / gēn|Zhōng guó rén|yī yàng / the same as a Chinese person', '0 how / 好 / hǎo / well']),
      ] },
    { id: 'when', level: 2, title: '“When I…” comes first, and ends with 时候', short: '的时候, 以前, 以后', pattern: '… 的时候 / 以前 / 以后，+ main sentence',
      why: 'English starts with when, before or after. Chinese puts 的时候, 以前 or 以后 at the end of that part, so you only find out what it was when you reach it. The main sentence comes after the comma.',
      mistake: ['我住在北京，我小的时候。', '我小的时候，我住在北京。'], own: 'Say what you did when you were little, or what you do after class or work.',
      s: [
        s(['We lived in Beijing.', '[When I was little,] we lived in Beijing.'], [
          ['I was little when we left Beijing.', '我小的时候 is “when I was little”. 住在北京 is “lived in Beijing”: nobody left.'],
          ['We lived with my little brother in Beijing.', '小 is about me: 我小的时候 is “when I was little”. “Little brother” would be 弟弟.']],
          ['1 when / 我|小|的|时候|， / wǒ|xiǎo|de|shí hou| / when I was little', '0 who / 我们 / wǒ men / we', '0 verb / 住|在 / zhù|zài / lived in', '0 what / 北京 / Běi jīng / Beijing']),
        s(['You need to wash your hands.', '[Before eating,] you need to wash your hands.'], [
          ['You ate before washing your hands.', '以前 comes at the end of its part: 吃饭以前 is “before eating”. So the washing comes first.'],
          ['After washing your hands, you need to eat.', '吃饭以前 is “before eating”. “After” would be 以后, and what you need to do is 洗手, after the comma.']],
          ['1 when > / 吃饭|以前|， / chī fàn|yǐ qián| / before eating', '0 who / 你 / nǐ / you', '0 verb / 要|洗 / yào|xǐ / need to wash', '0 what / 手 / shǒu / hands']),
        s(['The students go to play basketball.', '[After class,] the students go to play basketball.'], [
          ['The students have class after basketball.', '以后 goes with what is in front of it: 下课以后 is “after class”. The basketball comes second.'],
          ['The students go to play basketball before class.', '下课以后 is “after class”. “Before class” would be 上课以前.']],
          ['1 when > / 下课|以后|， / xià kè|yǐ hòu| / after class', '0 who / 学生们 / xué sheng men / the students', '0 verb / 去|打 / qù|dǎ / go to play', '0 what / 篮球 / lán qiú / basketball']),
        s(['I was cooking.', '[When he phoned,] I was cooking.'], [
          ['He was cooking when I phoned.', '他 is in the part that ends in 的时候, so he phoned. 我 comes after the comma, with 正在做饭.'],
          ['I phoned him when I had cooked.', '他 stands before 打电话, so he made the call. 正在 says that the cooking was still going on.']],
          ['1 when / 他|打|电话|的|时候|， / tā|dǎ|diàn huà|de|shí hou| / when he phoned', '0 who / 我 / wǒ / I', '0 verb / 正在|做饭 / zhèng zài|zuò fàn / was cooking']),
        hard(['The children fell asleep.', 'The children had [already] fallen asleep.', 'The children had already fallen asleep [in their room].', '[When I got home,] the children had already fallen asleep in their room.', 'When I got home [yesterday], the children had already fallen asleep in their room.'], [
          ['When the children got home yesterday, I had already fallen asleep.', '我 is in the part that ends in 的时候, so I came home. 孩子们, after the comma, are the ones asleep.'],
          ['When I got home yesterday, the children went to their room to sleep.', '已经…了 is “already”, and 睡着了 is “fell asleep”: it had happened before I came.']],
          ['4 when / 昨天 / zuó tiān / yesterday', '3 when / 我|到|家|的|时候|， / wǒ|dào|jiā|de|shí hou| / when I got home', '0 who / 孩子们 / hái zi men / the children', '1 how / 已经 / yǐ jīng / already', '2 where < / 在|房间|里 / zài|fáng jiān|lǐ / in the room', '0 verb / 睡着|了 / shuì zháo|le / fell asleep']),
      ] },
    { id: 'if', level: 3, title: 'The condition or reason comes first', short: '如果, 因为, 虽然', pattern: '如果 / 因为 / 虽然 / 只要 …，+ main sentence',
      why: 'Chinese sets up the condition, the reason or the “although” first, then gives the main point. Small words like 就 and 还 are signposts: what comes after them is the part that matters.',
      mistake: ['我们就不去了，如果明天下雨。', '如果明天下雨，我们就不去了。'], own: 'Say what you’ll do if something happens, or why something happened.',
      s: [
        s(['Then we won’t go.', '[If it rains tomorrow,] we won’t go.'], [
          ['It won’t rain tomorrow, so we’ll go.', 'The rain is after 如果, if, so it isn’t known yet. 不 is with 去, not with 下雨.'],
          ['We didn’t go because it was raining.', '如果 and 明天 make it about tomorrow. A reason would need 因为, and it would be over already.']],
          ['1 if / 如果|明天|下雨|， / rú guǒ|míng tiān|xià yǔ| / if it rains tomorrow', '0 who / 我们 / wǒ men / we', '0 verb / 就|不|去|了 / jiù|bù|qù|le / then won’t go']),
        s(['He was late.', '[Because there were too many cars on the road,] he was late.'], [
          ['He was late, so he went by car.', 'The cars are what came first: 因为路上车太多 is the reason. Being late is what followed.'],
          ['There were too many cars on the road because he was late.', '因为 stands before 路上车太多, so that is the reason. His being late is the result, after the comma.']],
          ['1 if / 因为|路上|车|太|多|， / yīn wèi|lù shang|chē|tài|duō| / because there were too many cars on the road', '0 who / 他 / tā / he', '0 verb / 迟到|了 / chí dào|le / was late']),
        s(['She is still working.', '[Although she’s tired,] she is still working.'], [
          ['She’s tired because she is still working.', '虽然 is “although”, not “because”: she’s tired, but she goes on working all the same.'],
          ['She’s too tired to go on working.', '还在工作 is “still working”. 很累 is “very tired”, and nothing says that she stopped.']],
          ['1 if > / 虽然|很|累|， / suī rán|hěn|lèi| / although very tired', '0 who / 她 / tā / she', '0 verb / 还|在|工作 / hái|zài|gōng zuò / is still working']),
        s(['Your Chinese will get better and better.', '[As long as you practise every day,] your Chinese will get better and better.'], [
          ['Your Chinese is good because you practised every day.', '只要…就会 is about the future: as long as you practise, it will get better. It hasn’t happened yet.'],
          ['You only practise Chinese when it gets better.', '只要 belongs to 每天练习, so the practice is the condition. Getting better comes after 就.']],
          ['1 if / 只要|每天|练习|， / zhǐ yào|měi tiān|liàn xí| / as long as you practise every day', '0 who / 你|的|中文 / nǐ|de|Zhōng wén / your Chinese', '0 verb / 就|会|越来越|好 / jiù|huì|yuè lái yuè|hǎo / will get better and better']),
        hard(['I wanted to sleep.', 'I wanted to sleep [the whole time].', 'I wanted to sleep the whole time [in class today].', '[Because I didn’t sleep well last night,] I wanted to sleep the whole time in class today.'], [
          ['I didn’t sleep well last night because I had slept in class.', '因为 stands before 昨天晚上没睡好, so the bad night is the reason. Being sleepy in class came after it.'],
          ['I was so tired today that I didn’t go to class.', '上课的时候 is “during class”, so I was there. Nothing says 没去.']],
          ['3 if > / 因为|昨天|晚上|没|睡|好|， / yīn wèi|zuó tiān|wǎn shang|méi|shuì|hǎo| / because I didn’t sleep well last night', '0 who / 我 / wǒ / I', '2 when < / 今天|上课|的|时候 / jīn tiān|shàng kè|de|shí hou / in class today', '1 how / 一直 / yī zhí / the whole time', '0 verb / 想|睡觉 / xiǎng|shuì jiào / wanted to sleep']),
      ] },
    { id: 'bi', level: 2, title: 'Comparing: how much more comes last', short: 'A 比 B', pattern: 'A + 比 + B + describing word + how much',
      why: '比 and what you compare with sit in the middle, before the describing word. How much more comes at the very end: 大三岁, 冷一点, 便宜很多.',
      mistake: ['今天很冷比昨天。', '今天比昨天冷。'], own: 'Compare two people, places or things, and say by how much.', ask: 'Who or what is it about?',
      s: [
        s(['My big brother is older than me.', 'My big brother is [three years] older than me.'], [
          ['I’m three years older than my brother.', 'What it’s about comes before 比: 哥哥. 我 comes after 比, so I’m only who he is compared with.'],
          ['My big brother and I are both three.', '三岁 comes after 大, so it is how much older he is, not anyone’s age.']],
          ['0 who / 哥哥 / gē ge / big brother', '0 bi / 比|我 / bǐ|wǒ / compared with me', '0 verb / 大 / dà / older', '1 more / 三|岁 / sān|suì / three years']),
        s(['Today is colder than yesterday.', 'Today is [a bit] colder than yesterday.'], [
          ['Yesterday was a bit colder than today.', '今天 comes before 比, so today is the colder one. 昨天 is only what it’s compared with.'],
          ['It has been a bit cold since yesterday.', '比 is “compared with”, not “since”. 一点 at the end is how much colder.']],
          ['0 who / 今天 / jīn tiān / today', '0 bi / 比|昨天 / bǐ|zuó tiān / compared with yesterday', '0 verb / 冷 / lěng / colder', '1 more / 一点 / yī diǎn / a bit']),
        s(['The apples taste better than mine.', 'The apples [you bought] taste better than mine.', 'The apples you bought taste [much] better than mine.'], [
          ['The apples I bought taste much better than yours.', '你买的苹果 comes before 比, so yours are the tasty ones. 我的, after 比, is what they beat.'],
          ['You bought many more apples than me.', '多了 comes after 好吃, so it is how much tastier. The number of apples isn’t mentioned.']],
          ['1 which / 你|买|的 / nǐ|mǎi|de / you bought', '0 who / 苹果 / píng guǒ / the apples', '0 bi / 比|我|的 / bǐ|wǒ|de / compared with mine', '0 verb / 好吃 / hǎo chī / tastier', '2 more / 多|了 / duō|le / much']),
        s(['Going by train is cheaper than flying.', 'Going by train is [much] cheaper than flying.'], [
          ['Flying is much cheaper than going by train.', '坐火车 comes before 比, so the train is the cheap one. 坐飞机 is what it’s compared with.'],
          ['Trains are cheap, but a lot of people fly.', '很多 comes after 便宜, so it is how much cheaper, not how many people.']],
          ['0 who / 坐|火车 / zuò|huǒ chē / going by train', '0 bi / 比|坐|飞机 / bǐ|zuò|fēi jī / compared with flying', '0 verb / 便宜 / pián yi / cheaper', '1 more / 很多 / hěn duō / much']),
        hard(['Living in the city is more convenient than living in the countryside.', 'Living in the city is [much] more convenient than living in the countryside.', '[For old people,] living in the city is much more convenient than living in the countryside.'], [
          ['Old people who live in the city want to move to the countryside.', '比 only compares the two. Nothing here is about moving or wanting to.'],
          ['For old people, living in the countryside is much more convenient than living in the city.', '住在城市里 comes before 比, so the city is the convenient one. The countryside is what it’s compared with.']],
          ['2 topic / 对|老人|来说|， / duì|lǎo rén|lái shuō| / for old people', '0 who / 住|在|城市|里 / zhù|zài|chéng shì|lǐ / living in the city', '0 bi / 比|住|在|农村 / bǐ|zhù|zài|nóng cūn / compared with living in the countryside', '0 verb / 方便 / fāng biàn / convenient', '1 more / 多|了 / duō|le / much']),
      ] },
    { id: 'long', level: 3, title: 'How long comes after the verb', short: 'How long', pattern: 'who + verb + 了 + how long',
      why: 'The time when something happens goes before the verb, but how long it lasts goes after. 学了三年 is “studied for three years”; there is no word for “for”.',
      mistake: ['我三年学了中文。', '我学了三年中文。'], own: 'Say how long you did something for.',
      s: [
        s(['I studied Chinese.', 'I studied Chinese [for three years].', 'I studied Chinese for three years [at university].'], [
          ['I studied Chinese at university three years ago.', '三年 straight after 学了 is how long it lasted. “Three years ago” would be 三年前, before the verb.'],
          ['I studied at a Chinese university for three years.', '在大学 is where I studied. What I studied is 中文, at the end, and nothing says where the university is.']],
          ['0 who / 我 / wǒ / I', '2 where / 在|大学 / zài|dà xué / at university', '0 verb / 学|了 / xué|le / studied', '1 long / 三|年 / sān|nián / for three years', '0 what / 中文 / Zhōng wén / Chinese']),
        s(['He slept.', 'He slept [for ten hours].', 'He slept for ten hours [yesterday].'], [
          ['He went to sleep at ten yesterday.', '十个小时 is “ten hours”, how long. “Ten o’clock” would be 十点, and it would stand before the verb.'],
          ['He slept ten hours ago.', '十个小时 comes after 睡了, so it is how long he slept. “Ten hours ago” would be 十个小时前.']],
          ['0 who / 他 / tā / he', '2 when < / 昨天 / zuó tiān / yesterday', '0 verb / 睡|了 / shuì|le / slept', '1 long / 十|个|小时 / shí|gè|xiǎo shí / for ten hours']),
        s(['We waited for you.', 'We waited for you [for half an hour].', 'We waited for you for half an hour [at the station].'], [
          ['You waited for us for half an hour at the station.', '我们 comes first, so we did the waiting. 你 comes after 等, so you are who we waited for.'],
          ['We’ll meet you at the station in half an hour.', '等了 is “waited”, and it’s over. 半个小时 after the verb is how long, not how soon.']],
          ['0 who / 我们 / wǒ men / we', '2 where / 在|车站 / zài|chē zhàn / at the station', '0 verb / 等|了|你 / děng|le|nǐ / waited for you', '1 long / 半|个|小时 / bàn|gè|xiǎo shí / for half an hour']),
        s(['She lived there for five years.', 'She lived [in Beijing] for five years.'], [
          ['She moved to Beijing five years ago.', '五年 after 住了 is how long she lived there. “Five years ago” would be 五年前, before the verb.'],
          ['She’ll be living in Beijing in five years.', '住了 is “lived”: it has happened already. “In five years” would be 五年以后.']],
          ['0 who / 她 / tā / she', '1 where / 在|北京 / zài|Běi jīng / in Beijing', '0 verb / 住|了 / zhù|le / lived', '0 long / 五|年 / wǔ|nián / for five years']),
        hard(['We waited.', 'We waited [for more than three hours].', 'We waited for more than three hours [at the airport].', 'We waited for more than three hours at the airport [yesterday].', '[Because of the rain,] we waited for more than three hours at the airport yesterday.'], [
          ['Because of the rain, we got to the airport more than three hours late yesterday.', '等了 is “waited”, and 三个多小时 after it is how long that took. Nobody is said to be late.'],
          ['We waited at the airport yesterday until the rain stopped.', '因为 gives the rain as the reason, not how long we waited. That is 三个多小时.']],
          ['4 if > / 因为|下雨|， / yīn wèi|xià yǔ| / because of the rain', '0 who / 我们 / wǒ men / we', '3 when < / 昨天 / zuó tiān / yesterday', '2 where / 在|机场 / zài|jī chǎng / at the airport', '0 verb / 等|了 / děng|le / waited', '1 long / 三|个|多|小时 / sān|gè|duō|xiǎo shí / for more than three hours']),
      ] },
    { id: 'can', level: 3, title: 'Can and can’t, inside the verb', short: '看得懂, 看不懂', pattern: 'verb + 得 / 不 + result',
      why: '看懂 is “understand by reading”. Put 得 in the middle for can, and 不 for can’t: 看得懂, 看不懂. It looks like a new word, but it is a verb and its result with one small word between them.',
      mistake: ['我不能看懂这本书。', '我看不懂这本书。'], own: 'Say something you can or can’t read, hear, finish or see.',
      s: [
        s(['I can’t understand this book.', 'I [still] can’t understand this book.'], [
          ['I still haven’t seen this book.', '看不懂 is “can’t understand by reading”. “Haven’t seen” would be 没看过.'],
          ['I don’t want to read this book any more.', '看不懂 is “can’t”, not “don’t want to”. “Not wanting” would be 不想看.']],
          ['0 who / 我 / wǒ / I', '1 how / 还 / hái / still', '0 verb / 看|不|懂 / kàn|bù|dǒng / can’t understand (by reading)', '0 what / 这|本|书 / zhè|běn|shū / this book']),
        s(['Those people can’t hear.', 'Those people [sitting at the back] can’t hear.'], [
          ['Those people can’t hear who is at the back.', '坐在后面的 only says which people. They are the ones who can’t hear: 听不见 is about them.'],
          ['Nobody listens to those people at the back.', '那些人 comes before 听不见, so they do the hearing. With 不 in the middle it is “can’t”, not “don’t”.']],
          ['1 which / 坐|在 / zuò|zài / sitting', '1 which / 后面|的 / hòu mian|de / at the back', '0 who / 那些|人 / nà xiē|rén / those people', '0 verb / 听|不|见 / tīng|bù|jiàn / can’t hear']),
        s(['We can’t finish it.', '[This much food,] we can’t finish it.'], [
          ['We haven’t finished this food yet.', '吃不完 is “can’t finish”. “Haven’t finished” would be 没吃完.'],
          ['We don’t eat this much food.', '吃不完 is “can’t finish”. This much food is what’s in front of us now, not a habit.']],
          ['1 topic > / 这么|多|菜|， / zhè me|duō|cài| / this much food', '0 who / 我们 / wǒ men / we', '0 verb / 吃|不|完 / chī|bù|wán / can’t finish eating']),
        s(['Can you finish the homework?', 'Can you finish the homework [today]?'], [
          ['Did you finish today’s homework?', '得 in the middle of 做完 asks whether you can: “can you finish?” “Did you finish?” would be 做完了吗.'],
          ['Do you have to do any homework today?', '得 in the middle of 做完 is “can”, not “must”: 做得完 is “able to finish”.']],
          ['0 who / 你 / nǐ / you', '1 when < / 今天 / jīn tiān / today', '0 verb / 做|得|完 / zuò|de|wán / can finish', '0 what / 作业|吗 / zuò yè|ma / the homework (a question)'], '？'),
        hard(['The students can’t hear clearly.', 'The students [sitting at the back] can’t hear clearly.', '[None of] the students sitting at the back can hear clearly.', '[Because the teacher speaks too fast,] none of the students sitting at the back can hear clearly.'], [
          ['The students at the back speak so fast that the teacher can’t hear clearly.', '老师 stands before 说得太快, so the teacher speaks fast. 学生 stands before 听不清楚, so they can’t hear.'],
          ['The students are sitting at the back because they don’t want to hear the teacher.', '因为 goes with 老师说得太快: that is the reason. And 听不清楚 is “can’t”, not “don’t want to”.']],
          ['3 if / 因为|老师|说|得|太|快|， / yīn wèi|lǎo shī|shuō|de|tài|kuài| / because the teacher speaks too fast', '1 which / 坐|在 / zuò|zài / sitting', '1 which / 后面|的 / hòu mian|de / at the back', '0 who / 学生 / xué sheng / the students', '2 how / 都 / dōu / all', '0 verb / 听|不|清楚 / tīng|bù|qīng chu / can’t hear clearly']),
      ] },
    { id: 'ba', level: 3, title: '把 brings the thing forward', short: '把', pattern: 'who + 把 + thing + verb + result',
      why: '把 moves the thing in front of the verb, to say what was done to it and how it ended up. Read 把 as “take”: take the door, close it. The verb never stands alone: something after it says the result.',
      mistake: ['他把门关。', '他把门关上了。'], own: 'Say what you did to something, and where or how it ended up.',
      s: [
        s(['He closed the door.', 'He closed the door [just now].'], [
          ['The door closed on him just now.', 'The one before 把 does it, so he closed the door. 门, after 把, is what it was done to.'],
          ['He is at the door that was just closed.', '他 does something to the door here. 刚才 says when he closed it, not which door it is.']],
          ['0 who / 他 / tā / he', '1 when < / 刚才 / gāng cái / just now', '0 ba / 把|门 / bǎ|mén / 把 the door', '0 verb / 关|上|了 / guān|shang|le / closed']),
        s(['I finished the book.', 'I finished the book [you lent me].'], [
          ['You finished the book I lent you.', '我 comes first, so I did the finishing. 你 is inside the description before 的: you lent it.'],
          ['I lent you the book I had finished.', '给我 is “to me”, so I was lent the book. And the main verb is 看完了, finished reading.']],
          ['0 who / 我 / wǒ / I', '0 ba / 把 / bǎ / 把', '1 which / 你 / nǐ / you', '1 which / 借|给|我|的 / jiè|gěi|wǒ|de / lent me', '0 what / 书 / shū / the book', '0 verb / 看|完|了 / kàn|wán|le / finished reading']),
        s(['Mum put the fruit on the table.', 'Mum has [already] put the fruit on the table.'], [
          ['Mum has already taken the fruit off the table.', '放在 is “put on”. “Taken off” would be 拿走, and 桌子上 is where the fruit ended up.'],
          ['The fruit on the table is already Mum’s.', '妈妈 comes before 把, so she does something: 放. Whose the fruit is isn’t said.']],
          ['0 who / 妈妈 / mā ma / Mum', '1 how / 已经 / yǐ jīng / already', '0 ba / 把|水果 / bǎ|shuǐ guǒ / 把 the fruit', '0 verb / 放|在 / fàng|zài / put', '0 where / 桌子|上|了 / zhuō zi|shang|le / on the table']),
        s(['My little brother broke the phone.', 'My little brother broke [my] phone.', 'My little brother broke my phone [yesterday].'], [
          ['I broke my little brother’s phone yesterday.', '弟弟 comes before 把, so he did it. 我的 goes with 手机, so the phone is mine.'],
          ['My little brother’s phone broke yesterday.', 'The phone is 我的手机, mine. And 把 says that he did something to it: it didn’t just break.']],
          ['0 who / 弟弟 / dì di / little brother', '2 when < / 昨天 / zuó tiān / yesterday', '0 ba / 把 / bǎ / 把', '1 which / 我|的 / wǒ|de / my', '0 what / 手机 / shǒu jī / phone', '0 verb / 弄|坏|了 / nòng|huài|le / broke']),
        hard(['I broke the cup.', 'I broke the cup [a friend gave me].', 'I [accidentally] broke the cup a friend gave me.', '[Yesterday] I accidentally broke the cup a friend gave me.'], [
          ['Yesterday a friend accidentally broke the cup I gave them.', '我 comes first, so I broke it. 朋友 is inside the description before 的: they gave it to me.'],
          ['Yesterday I accidentally gave my friend a broken cup.', '送给我 is “gave to me”. And 打破了 is what I did to the cup, not what it was like before.']],
          ['0 who / 我 / wǒ / I', '3 when < / 昨天 / zuó tiān / yesterday', '2 how / 不|小心 / bù|xiǎo xīn / accidentally', '0 ba / 把 / bǎ / 把', '1 which / 朋友 / péng you / a friend', '1 which / 送|给|我|的 / sòng|gěi|wǒ|de / gave me', '0 what / 杯子 / bēi zi / the cup', '0 verb / 打破|了 / dǎ pò|le / broke']),
      ] },
    { id: 'bei', level: 3, title: '被 says who did it', short: '被', pattern: 'thing + 被 + doer + verb + result',
      why: '被 turns the sentence round: the one it happened to comes first, and 被 tells you who did it. The person just after 被 is the doer, not the subject.',
      mistake: ['弟弟被我的手机弄坏了。', '我的手机被弟弟弄坏了。'], own: 'Say something that happened to you or your things, and who did it.', ask: 'Who or what did it happen to?',
      s: [
        s(['The phone was broken by my little brother.', '[My] phone was broken by my little brother.'], [
          ['My little brother’s phone was broken by me.', 'The one after 被 did it: 弟弟. 我的手机, at the start, is what it happened to.'],
          ['My phone broke, so my little brother gave me his.', '被弟弟 is “by little brother”: he broke it. Nothing here means “so” or “gave”.']],
          ['1 which / 我|的 / wǒ|de / my', '0 who / 手机 / shǒu jī / phone', '0 bei / 被|弟弟 / bèi|dì di / by little brother', '0 verb / 弄|坏|了 / nòng|huài|le / broken']),
        s(['That book was borrowed by someone else.', 'That book has [already] been borrowed by someone else.'], [
          ['That book was already lent to me by someone else.', '借走 is “borrowed and taken away”, by the one after 被. 我 isn’t in this sentence.'],
          ['Someone else has already given that book back.', '借走 is “borrowed and taken away”. “Given back” would be 还.']],
          ['0 who / 那|本|书 / nà|běn|shū / that book', '1 how / 已经 / yǐ jīng / already', '0 bei / 被|别人 / bèi|bié rén / by someone else', '0 verb / 借|走|了 / jiè|zǒu|le / borrowed']),
        s(['The cake was all eaten by us.', 'The cake [Mum made] was all eaten by us.'], [
          ['Mum ate all of the cake we made.', '妈妈 is inside the description before 的, so she made it. The ones who ate are after 被: 我们.'],
          ['Mum made a cake after we had all eaten.', '妈妈做的 says which cake. There is no 以后, so nothing says that it was made after eating.']],
          ['1 which / 妈妈 / mā ma / Mum', '1 which / 做|的 / zuò|de / made', '0 who / 蛋糕 / dàn gāo / the cake', '0 bei / 被|我们 / bèi|wǒ men / by us', '0 verb / 吃|完|了 / chī|wán|le / eaten up']),
        s(['He was told off by the teacher.', 'He was told off by the teacher [today].'], [
          ['He told the teacher off today.', '被 turns it round: 他 is who it happened to. The one after 被, 老师, did the telling off.'],
          ['He told the teacher about it today.', '批评 is “to tell off”, not “to tell”. And 被老师 says that the teacher did it, to him.']],
          ['0 who / 他 / tā / he', '1 when < / 今天 / jīn tiān / today', '0 bei / 被|老师 / bèi|lǎo shī / by the teacher', '0 verb / 批评|了 / pī píng|le / told off']),
        hard(['The bike was stolen by someone.', 'The bike [I’d just bought] was stolen by someone.', 'The bike I’d just bought was stolen by someone [outside the school].', 'The bike I’d just bought was stolen by someone outside the school [last night].'], [
          ['Last night someone bought the bike I had just stolen outside the school.', '买 is inside the description, and 我 did it. 偷走 is the main verb, done by whoever comes after 被: 人.'],
          ['I’ve just bought a bike that was stolen from outside the school.', '我刚买的 only says which bike. It was stolen after I bought it, 昨天晚上.']],
          ['1 which / 我|刚 / wǒ|gāng / I just', '1 which / 买|的 / mǎi|de / bought', '0 who / 自行车 / zì xíng chē / the bike', '3 when / 昨天|晚上 / zuó tiān|wǎn shang / last night', '2 where / 在|学校|门口 / zài|xué xiào|mén kǒu / outside the school', '0 bei / 被|人 / bèi|rén / by someone', '0 verb / 偷|走|了 / tōu|zǒu|le / stolen']),
      ] },
    { id: 'rang', level: 3, title: 'Getting someone to do it', short: '让, 请', pattern: 'who + 让 / 叫 / 请 + person + what they do',
      why: '让, 叫 and 请 are the main verb, and the person after them does the next one. One person sits in the middle with two jobs: they are asked, and then they act.',
      mistake: ['妈妈让早点回家我。', '妈妈让我早点回家。'], own: 'Say what someone told you, asked you or let you do.',
      s: [
        s(['Mum told me to come home early.', 'Mum told me to come home early [today].'], [
          ['I told Mum to come home early today.', '妈妈 comes first, so she did the telling. 我 comes after 让, so I am the one who has to come home.'],
          ['Mum came home early to see me today.', '早点回家 comes after 让我, so it is what I should do, not what Mum did.']],
          ['0 who / 妈妈 / mā ma / Mum', '1 when < / 今天 / jīn tiān / today', '0 verb / 让|我 / ràng|wǒ / told me', '0 do / 早点|回家 / zǎo diǎn|huí jiā / to come home early']),
        s(['The film made me very sad.', 'The film [you talked about] made me very sad.'], [
          ['I was very sad when you talked about the film.', '让我很难过 is the main part: the film made me sad. 你说的 only says which film.'],
          ['You were very sad about my film.', '我 comes after 让, so I am the sad one. 你 only talked about the film.']],
          ['1 which / 你 / nǐ / you', '1 which / 说|的 / shuō|de / talked about', '0 who / 电影 / diàn yǐng / the film', '0 verb / 让|我 / ràng|wǒ / made me', '0 do / 很|难过 / hěn|nán guò / very sad']),
        s(['The teacher asked him to answer the question.', 'The teacher asked him to answer the question [in class].'], [
          ['He asked the teacher a question in class.', '老师 comes first, so the teacher does the asking. 他 comes after 请, so he is the one who answers.'],
          ['The teacher answered his question in class.', '回答问题 comes after 请他, so he does the answering. The teacher only asked him to.']],
          ['0 who / 老师 / lǎo shī / the teacher', '1 when < / 上课|的|时候 / shàng kè|de|shí hou / in class', '0 verb / 请|他 / qǐng|tā / asked him', '0 do / 回答|问题 / huí dá|wèn tí / to answer the question']),
        s(['The doctor doesn’t let him drink.', 'The doctor doesn’t let him drink [now].'], [
          ['The doctor doesn’t drink with him now.', '他喝酒 is what the doctor doesn’t let happen. The doctor is the one deciding, not drinking.'],
          ['He doesn’t let the doctor drink now.', '医生 comes before 不让, so the doctor decides. 他, after 让, is the one who can’t drink.']],
          ['0 who / 医生 / yī shēng / the doctor', '1 when < / 现在 / xiàn zài / now', '0 verb / 不|让|他 / bù|ràng|tā / doesn’t let him', '0 do / 喝|酒 / hē|jiǔ / drink alcohol']),
        hard(['The doctor told my dad to run.', 'The doctor told my dad to run [in the park].', 'The doctor told my dad to run in the park [every morning].', '[Last month] the doctor told my dad to run in the park every morning.'], [
          ['Last month my dad told the doctor to run in the park every morning.', '医生 comes before 让, so the doctor does the telling. 我爸爸, after 让, is the one who has to run.'],
          ['Last month the doctor ran in the park with my dad every morning.', '跑步 comes after 让我爸爸, so it is what Dad should do. “With my dad” would be 跟我爸爸.']],
          ['0 who / 医生 / yī shēng / the doctor', '3 when < / 上|个|月 / shàng|gè|yuè / last month', '0 verb / 让|我|爸爸 / ràng|wǒ|bà ba / told my dad', '2 when / 每天|早上 / měi tiān|zǎo shang / every morning', '1 where / 在|公园 / zài|gōng yuán / in the park', '0 do / 跑步 / pǎo bù / to run']),
      ] },
    { id: 'shide', level: 3, title: '是…的 picks out a detail', short: '是…的', pattern: 'who + 是 + when / where / how + verb + 的',
      why: 'What happened is already known. 是…的 picks out one detail of it: when, where, how, or with whom. The detail sits between 是 and the verb, and 是 here isn’t the main verb.',
      mistake: ['我坐火车来的是。', '我是坐火车来的。'], own: 'Say when, where or how you met someone, came here, or bought something.', ask: 'Who or what is it about?',
      s: [
        s(['I came by train.', 'I came by train [yesterday].'], [
          ['I’m the one who came to see the train yesterday.', '坐火车 between 是 and 来的 is how I came. “Coming to see the train” would be 来看火车.'],
          ['I’m coming by train tomorrow.', '是…的 is about something that has already happened. And 昨天 is “yesterday”, not tomorrow.']],
          ['0 who / 我 / wǒ / I', '0 mark / 是 / shì / (picks out the detail)', '1 when < / 昨天 / zuó tiān / yesterday', '0 how / 坐|火车 / zuò|huǒ chē / by train', '0 verb / 来|的 / lái|de / came']),
        s(['They met last year.', 'They met [at university] last year.'], [
          ['They got to know the university last year.', '在大学 is where it happened. They got to know each other: 认识 is about the two of them.'],
          ['They were at university until last year.', '认识 is “to meet”. 去年 between 是 and the verb is when they met, not when something ended.']],
          ['0 who / 他们 / tā men / they', '0 mark / 是 / shì / (picks out the detail)', '0 when / 去年 / qù nián / last year', '1 where / 在|大学 / zài|dà xué / at university', '0 verb / 认识|的 / rèn shi|de / met']),
        s(['This jacket was bought online.', 'This jacket was bought online [last month].'], [
          ['This jacket is sold online every month.', '买 is “buy”; sell is 卖. 上个月 is “last month”: “every month” would be 每个月.'],
          ['I bought this jacket and sold it online last month.', 'The only verb is 买, buy. Nothing here is sold, which would be 卖.']],
          ['0 who / 这|件|衣服 / zhè|jiàn|yī fu / this jacket (piece of clothing)', '0 mark / 是 / shì / (picks out the detail)', '1 when < / 上|个|月 / shàng|gè|yuè / last month', '0 where / 在|网上 / zài|wǎng shang / online', '0 verb / 买|的 / mǎi|de / was bought']),
        s(['How did you find out?', 'How did you find out [about this]?'], [
          ['Do you know how to do this?', '怎么知道的 is “how did you find out”. “How to do it” would be 怎么做.'],
          ['Who told you that I knew about this?', '你 comes before 知道, so it asks how you found out. “Who” would be 谁, and 我 isn’t in it.']],
          ['1 topic > / 这|件|事 / zhè|jiàn|shì / this matter', '0 who / 你 / nǐ / you', '0 mark / 是 / shì / (picks out the detail)', '0 how / 怎么 / zěn me / how', '0 verb / 知道|的 / zhī dào|de / found out'], '？'),
        hard(['I met her two years ago.', 'I met her two years ago [at a birthday party].', 'I met her two years ago at [a friend’s] birthday party.'], [
          ['She’s a friend whose birthday party I went to two years ago.', '朋友的 goes with 生日会: it says whose party. The one I met there is 她, after 认识.'],
          ['I’ve been going to her birthday parties for two years.', '两年前 is “two years ago”, not “for two years”. And the party was a friend’s: 朋友的生日会.']],
          ['0 who / 我 / wǒ / I', '0 mark / 是 / shì / (picks out the detail)', '0 when / 两|年|前 / liǎng|nián|qián / two years ago', '1 where / 在 / zài / at', '2 which / 朋友|的 / péng you|de / a friend’s', '1 where / 生日|会|上 / shēng rì|huì|shang / birthday party', '0 verb / 认识|她|的 / rèn shi|tā|de / met her']),
      ] },
    { id: 'topic', level: 3, title: 'What it’s about can jump to the front', short: 'Topic first', pattern: 'topic + who + verb',
      why: 'Chinese often names what it’s about first, then says something about it. If a sentence opens with two nouns in a row, the first is the topic and the second one does the verb.',
      mistake: ['我已经看过了，这部电影它。', '这部电影我已经看过了。'], own: 'Start with a film, a dish or a problem, then say what you think of it or did with it.',
      s: [
        s(['This film, I’ve seen it.', 'This film, I’ve [already] seen it.'], [
          ['This film has already been about me.', '这部电影 is only the topic at the front. The one doing 看 is 我: I have seen it.'],
          ['I’m already watching this film.', '看过了 is “have seen”, over and done. “Watching it now” would be 在看.']],
          ['0 topic / 这|部|电影 / zhè|bù|diàn yǐng / this film', '0 who / 我 / wǒ / I', '1 how / 已经 / yǐ jīng / already', '0 verb / 看|过|了 / kàn|guo|le / have seen']),
        s(['That matter, I don’t know about it.', 'That matter [you mentioned], I don’t know about it.'], [
          ['You don’t know about that matter I mentioned.', 'The one before 不知道 is 我, so I don’t know. 你 is inside the description before 的: you mentioned it.'],
          ['I don’t know who told you about that matter.', '你说的 says which matter you talked about. Nobody is asked who: there is no 谁.']],
          ['1 which / 你 / nǐ / you', '1 which / 说|的 / shuō|de / mentioned', '0 topic / 那|件|事 / nà|jiàn|shì / that matter', '0 who / 我 / wǒ / I', '0 verb / 不|知道 / bù|zhī dào / don’t know']),
        s(['The homework, I’ve finished it.', 'The homework, I finished it [last night].'], [
          ['I still had homework to do last night.', '做完了 is “finished”, so nothing was left to do.'],
          ['I did last night’s homework again.', '完 is “finish”, not “again”. 昨天晚上 comes before the verb, so it’s when I finished, not which homework.']],
          ['0 topic / 作业 / zuò yè / the homework', '0 who / 我 / wǒ / I', '1 when < / 昨天|晚上 / zuó tiān|wǎn shang / last night', '0 verb / 做|完|了 / zuò|wán|le / finished']),
        s(['This question, the teacher has talked about it.', 'This question, the teacher talked about it [last week].'], [
          ['The teacher asked me this question last week.', '老师 stands before 说过, so the teacher did the talking. 这个问题, at the front, is what they talked about.'],
          ['This question was about the teacher last week.', 'The question is the topic, not the teacher. The second noun, 老师, does the verb 说过.']],
          ['0 topic / 这|个|问题 / zhè|gè|wèn tí / this question', '0 who / 老师 / lǎo shī / the teacher', '1 when < / 上|个|星期 / shàng|gè|xīng qī / last week', '0 verb / 说|过 / shuō|guo / has talked about']),
        hard(['That novel, I haven’t finished it.', 'That novel [you lent me], I haven’t finished it.', 'That novel you lent me [last time], I haven’t finished it.', 'That novel you lent me last time, I [still] haven’t finished it.'], [
          ['I still haven’t lent you that novel you asked for last time.', '你 stands before 借给我, so you did the lending. The main verb is 没看完, “haven’t finished reading”.'],
          ['You still haven’t finished that novel I lent you last time.', '我 stands before 还没看完, so I’m the one who hasn’t finished. And 借给我 is “lent to me”.']],
          ['1 which / 你 / nǐ / you', '2 which < / 上次 / shàng cì / last time', '1 which / 借|给|我|的 / jiè|gěi|wǒ|de / lent me', '0 topic / 那|本|小说 / nà|běn|xiǎo shuō / that novel', '0 who / 我 / wǒ / I', '3 how / 还 / hái / still', '0 verb / 没|看|完 / méi|kàn|wán / haven’t finished']),
      ] },
    { id: 'qilai', level: 4, title: 'Starting up and carrying on', short: '起来, 下去', pattern: 'verb + 起来 / 下去',
      why: '起来 after a verb can mean that it starts (笑起来, start laughing) or how it seems (看起来, looks). 下去 means that it carries on (学下去, go on learning). Neither is about going up or down.',
      mistake: ['他起来看很累。', '他看起来很累。'], own: 'Say how someone or something looks, or something you want to go on doing.',
      s: [
        s(['He looks very tired.', 'He looks very tired [today].'], [
          ['He got up very tired today.', '起来 here isn’t “get up”. After 看 it is how someone seems: 看起来 is “looks”.'],
          ['He is very tired of looking today.', '看起来 together is “looks” or “seems”, so he isn’t tired of looking: he looks tired.']],
          ['0 who / 他 / tā / he', '1 when < / 今天 / jīn tiān / today', '0 verb / 看|起来 / kàn|qǐ lai / looks', '0 how / 很|累 / hěn|lèi / very tired']),
        s(['Everyone started laughing.', '[On hearing this,] everyone started laughing.'], [
          ['Everyone stopped laughing when they heard this.', '起来 after 笑 is “start to”. They began laughing: stopping would be 不笑了.'],
          ['Everyone got up to hear who was laughing.', '起来 after 笑 isn’t “get up”, it is “start to”. And 都 is “all”: everyone laughed.']],
          ['1 when > / 听到|这|句|话|， / tīng dào|zhè|jù|huà| / on hearing this', '0 who / 大家 / dà jiā / everyone', '0 verb / 都|笑|起来|了 / dōu|xiào|qǐ lai|le / started laughing']),
        s(['I still want to go on learning.', '[Although it’s hard,] I still want to go on learning.'], [
          ['I don’t want to go on learning because it’s hard.', '虽然 is “although”, not “because”. And 还想 is “still want to”: there is no 不.'],
          ['It’s hard to want to go on learning.', '很难 is about the learning, and 还想 goes with 我: it says that I still want to.']],
          ['1 if > / 虽然|很|难|， / suī rán|hěn|nán| / although it’s hard', '0 who / 我 / wǒ / I', '0 verb / 还|想|学|下去 / hái|xiǎng|xué|xià qu / still want to go on learning']),
        s(['The weather is getting hot.', 'The weather is getting hot [recently].'], [
          ['It was hot recently, but not any more.', '起来 after 热 is “getting hot”, so it’s starting, not over.'],
          ['The weather is too hot to get up.', '起来 here isn’t “get up”: after 热 it is “start to get”. “Too hot” would be 太热.']],
          ['0 who / 天气 / tiān qì / the weather', '1 when < / 最近 / zuì jìn / recently', '0 verb / 热|起来|了 / rè|qǐ lai|le / is getting hot']),
        hard(['Grandma started laughing.', 'Grandma started laughing [happily].', '[On hearing that we were coming home,] Grandma started laughing happily.', 'On hearing [yesterday] that we were coming home, Grandma started laughing happily.'], [
          ['We started laughing happily when we heard yesterday that Grandma was coming home.', '我们要回家 is what she heard, so we are the ones coming home. The one who laughed is 奶奶.'],
          ['Grandma was happy to get up when we came home yesterday.', '起来 after 笑 is “start to”, not “get up”. And 听到 is “hear”: she had only heard that we were coming.']],
          ['3 when / 昨天 / zuó tiān / yesterday', '2 when > / 听到|我们|要|回家|， / tīng dào|wǒ men|yào|huí jiā| / on hearing that we were coming home', '0 who / 奶奶 / nǎi nai / Grandma', '1 how / 高兴|地 / gāo xìng|de / happily', '0 verb / 笑|起来|了 / xiào|qǐ lai|le / started laughing']),
      ] },
  ];
})();
