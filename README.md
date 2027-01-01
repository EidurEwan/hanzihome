# HanziHome

A daily course in Chinese characters and words, with a reader: lessons that teach each
character from its parts, reviews scheduled by FSRS, graded stories and any text of your own to
read, a translator, and a character and word dictionary behind it all. It runs in the browser,
offline, with your progress kept on your own device.

It began as a personal, offline rebuild of [hanzicraft.com](https://hanzicraft.com) — the
character dictionary *and* the logged-in dashboard: decomposition, phonetic clues, frequency
data, example words, and progress tracking over the characters you have learned. All of that is
still here, as the pages you look things up on.

Nothing was copied from the original site. Every fact is derived at build time from open
datasets, so this is a reimplementation of the idea with its own data pipeline.

## Running it

**Live:** <https://eidurewan.github.io/hanzihome/> — deployed from `site/` by
`.github/workflows/pages.yml` on every push to `main`.

**Just open [`site/index.html`](site/index.html) in a browser.** No server, no install,
no build step, no network. Data files load through `<script>` tags rather than `fetch()`,
which is what lets it work from a plain `file://` URL.

**On a phone, or offline:** opened from the live address, the site keeps every file it has
used ([`site/sw.js`](site/sw.js), a service worker), so pages you have opened open again without
a connection; the rest load the first time you need them.
Add it to the home screen from the browser's menu and it opens like an app
([`site/manifest.webmanifest`](site/manifest.webmanifest)). A new version shows as soon as the
page is loaded with a connection.

Everything you mark is kept in that browser's `localStorage`. Settings → Export JSON gives
you a copy to back up or move to another machine, or turn on sync (below).

## Syncing between devices

Optional. [`sync/Code.gs`](sync/Code.gs) is a Google Apps Script web app that keeps one copy of
your progress (statuses, known components, lists, notes, history, study schedule, goal) in a
Google Sheet you own. Every browser connected to it stays in step.

1. Create a Google Sheet, then **Extensions → Apps Script**. Paste in `sync/Code.gs` and save.
2. **Deploy → New deployment → Web app**. Execute as *Me*, access *Anyone*. Copy the `/exec` URL.
3. In HanziHome, **Settings → Sync with Google Sheets**: paste the URL. Repeat in each browser.

The script is marked `@OnlyCurrentDoc`, so it can only open the Sheet it is attached to.
"Anyone" means browsers can reach it without a Google sign-in, so anyone who has the `/exec` URL
can read and replace your synced progress: keep the URL private, and lock it with a passphrase
(**Settings → Sync**, once connected). A locked script refuses every request without the
passphrase, and stops answering for a quarter of an hour after 10 wrong ones. Each device asks
for it once and keeps it beside the URL; the script keeps only a salted hash, in its script
properties. Forgotten it? In the Apps Script editor, **Project Settings → Script properties**,
delete `lockHash`. After changing the script, use **Manage deployments → Edit → New version**
so the URL stays the same.

To check a deployment, open the `/exec` URL in a **private window** (the site is not signed in to
Google, so that is what it sees). A working one shows `"version":6` and `"sheet":"ok"`. A
sign-in page means *Execute as* is not *Me* or access is not *Anyone*. A `"problem"` names what
stops the script opening its Sheet.

How it behaves:

* Changes are sent about 5 seconds after you stop making them, in one request. The site also
  checks when it opens, when you return to the tab, and every 5 minutes while it is open: a
  request for the version number only, with the whole copy fetched just when it has changed.
  Changes made offline wait and go out on the next sync.
* Reads and saves take turns in the script, and the Sheet keeps the saved copy's length, so a
  copy is never read half-way through a save. The site also never takes a copy that doesn't
  arrive whole for an empty one: it keeps what it has and tries again a few seconds later.
  (Before version 4 of the script, a sync that caught another device's save half-way could
  empty the store until the next sync.) The Settings page says when a deployment runs an older
  script; update it as in step 2 above, with **Manage deployments → Edit → New version**.
* No sync may remove most of a device's data unasked. If the synced copy holds far less than a
  device (under half), that device pauses syncing and asks which copy to keep: its own (with
  anything new from the synced copy) or the synced one. The script (version 5) refuses such an
  upload from any device, so an emptied device can't empty the others; only **Reset
  everything** gets through, on purpose.
* The script keeps earlier copies in a second sheet, "HanziHome backups": the last 30, one at
  most every half hour, and always before a big drop or a restore. **Earlier copies…** in
  Settings lists them and puts one back on every device. **Import a file…** loads an export.
* The script keeps a version number and refuses a save based on an out-of-date copy. The
  browser then merges and tries again, so two devices can't silently overwrite each other.
* The merge compares both copies with the last synced one. Edits to different items on different
  devices all survive, and deleting something on one device (a status, a note, a list entry)
  stays deleted. If both devices changed *the same* item, the device that syncs second wins.
* On a browser's first connection its data is combined with the Sheet's. Characters and lists
  from both are kept, and the Sheet's goal setting wins over the new browser's.
* **Reset everything** empties the synced copy too. **Disconnect** stops syncing but leaves
  your data in the browser and in the Sheet.

To try sync without a Google account, `node sync/mock-server.js` runs the same `Code.gs` against
an in-memory sheet on `http://localhost:8787/exec`.

## What's in it

**The tutorial** — a newcomer's first visit opens a few slides on how Mandarin works
(components, tones), how HanziHome teaches it (lessons, then FSRS reviews) and why 20–30
minutes every day is the way to do it (`site/tour.js`). Its last slide asks which **learning
path** to follow (balanced, most common first, or HSK 1 to 9), so it ends on Today with the first
lessons ready; "Decide later", or skipping the tutorial, leaves the same choice as the first card
on Today, and on the Lessons page while it is empty (`pathPick` in `site/study.js`). The very
first lesson opens on three more slides, **how the mnemonic pictures work**: a component's
picture name, and a sound's figure, place and spot at that place (`picturesFirst`), since the
first page of that lesson is a list of them.

**Motion** (`site/motion.js`, and the Motion section of `style.css`) — a new page's cards rise in
one after another and its numbers count up; bars, rings, the coverage donut and the items-learned
chart fill; popups grow out of what they point at; the drawer's cards follow it in. In lessons and
reviews each new item is dealt in like a card, a lesson's tabs slide, a right answer pops and a
wrong one shakes, and finishing a session throws confetti. Cards below the fold wait and rise in as you scroll to
them; marking a character makes its tile or glyph spring; drawer numbers bump when they change;
lessons removed from the queue shrink away and starred ones spin to the front; the most common
characters cascade in; loading shows bouncing dots, and a translation in progress its shape,
shimmering; the theme changes as a cross-fade. With the system's "reduce motion" setting on,
nothing moves.

**The menu** — by what you came to do. **Learn**: Today and Practice. **Read**: Reader and
Translate (and, in the desktop app, On screen now). **Look up**: Words, and Characters & lists.
**Yours**: Lists & Notes, Statistics and Settings. **Practice** (`#/practice`) holds Recall,
Sentences, Grammar, Phrases, Writing, Tones, Listening, Look-alikes and Weak spots as tabs; **Characters & lists** holds
HSK, Most Common, Radicals, Top Components, Word Builders, Phonetic Sets and Sounds; and **Lists &
Notes** holds Lists, Notes and History (`HUBS` in `site/app.js`); each page keeps its own address.
Beside a wide page the menu is a rail. On phones and tablets (900px and under) it is a drawer behind the
menu button at the top left: a card with your day streak and the characters and words you have learned, the groups (Learn and
Read as cards, the rest as rows), and where your data is kept. The search box at the top finds
characters and words, by character, pinyin or English.

**Today** (`#/study`, the home page; the old `#/dashboard` opens it too) — what to do now, first, as a
grid of cards (`drawStudy` in `site/study.js`; its pictures are `site/todayart.js`). For a newcomer it
starts with the choice of a learning path, with nothing else to start until it is made.

* **Lessons** and **Reviews** — two equal tiles: how many, and about how long. The characters and words
  are counted, and the components and short sounds that come with them said beside (*16 new + 51 parts*).
  Each turns green once it is done for the day. When both are, **something to read** follows: the
  hardest story you can mostly read (four of its characters in five learned) among those you haven't
  opened, or else the one you know most of (`storyForYou` in `site/app.js`); the review summary and the
  end of the day's lessons offer the same.
* **Next up** and **Upcoming reviews** — the coming lessons, and how many reviews you'll have on each of the
  next seven days: with a daily limit, no more than that, and what is over it moves on to the next day.
* **Practice** (today's session) and **Sort characters** (those you marked Known but haven't been tested on).
* **Reading coverage** — what share of ordinary running text your known characters account for, using
  real corpus frequencies, and how far you are towards your character goal (Settings).
* **Weak spots** — what keeps slipping, if anything does, and a short round on it (`weakCard` in `site/weak.js`).
* An **HSK level** close to complete — the characters left, and a button to learn them next.
* **Add extras** (or *Study next*) — suggestions picked because *you already know both parts* of a
  character, or because it buys the most reading coverage.

How it has gone so far is on **Statistics**: the days ahead, the calendar (its *Your year* has all 53
weeks) and the items learned.

The most common characters as a tile grid, filtered by All / Unknown / Known, are
Characters & lists → Most Common.

**Feel** (`site/motion.js`, the end of `site/style.css`) — one page dissolves into the next (View Transitions): the old page stays until the new one is drawn, for 180 ms at most, under a top bar that doesn't move. What you press goes down at once and comes back softly. The picture cards on Practice lean towards the mouse, their picture moving further than the card, a glint sliding over it and their outline catching the light (`lean` in `motion.js`, `.m-tilt`). Back returns you to where you were on the page. Everything stands still with the system's reduce-motion setting.

**Practice pages** — each opens with one card in its own colour, its picture beside Start, and under it what there is to practise, as tiles coloured as on the Characters page: green for what you can do, blue for what is in progress, white for new. The card, pictures, pills and question cards they share are in `site/practiceart.js` (`ppHero`, `ppScene`, `ppPills`, `ppAsk`), their look at the end of `site/style.css` (`.pp`, `.pq`).

**Weak spots** (`#/weak`, `site/weak.js`) — one short round on what you keep missing: the characters, words, components and sounds that keep slipping (`Learn.weakItems`), the look-alikes you mix up, and the tone your ear is worst at with the one it hears it as. Extra study: it doesn't change when reviews come back. Today has a card for it whenever there is something to mend.

**Learned today** (`#/learned`, also the end of a lesson quiz) shows every character, word, component and sound that had its lesson today, just as it looks; each opens its page in a new tab. Today links to it.

**Character and word pages** run in the same order, with a bar of their sections that stays on screen: the character or word with its pinyin, meaning, actions and facts; meaning; mnemonic, sound and your note; examples; (for characters) stroke order; parts, or a word's characters; related.

**Character pages** — stroke order (played stroke by stroke, the radical's strokes in red,
with practice tracing over it or writing it from memory, checked stroke by stroke), breakdown
tree, glossed components, full stroke expansion, every CC-CEDICT reading, phonetic-component clues, "appears in", example words split into
common / uncommon / rare, frequency facts, stroke count, radical, and a private note field.
Components are clickable: mark one as known and it lights up green everywhere it occurs.

**Study** — lessons and reviews in the style of [HanziHero](https://hanzihero.com). **Add to
lessons** (on a character's page, or in the reader's word popup, here or on the desktop) puts a
character or word in a queue, with the sentence you found it in. A lesson, five at a time, goes
through its parts (a character's components, by their picture names, and sound component, a
word's characters), a mnemonic (HanziHome's own, or one you write on a scaffold of those parts),
its meanings and pronunciation, and examples, then asks you to type its pinyin (tone numbers:
`ren4shi`), then its meaning. It has the screen to itself (`lnScreen` in `site/study.js`): your progress and the way out
along the top, the card on the left, and its steps on the right (Parts, Story, In use, Check), one under the other on a phone.
**Add** under Study next does the same for a suggested character.

**A learning path** (the tutorial's last slide, Today when nothing is queued, or Settings) keeps the lesson queue
full with the next characters of the most common or of HSK 1 to 9, or **balanced**, each with its new
components and sounds, and their words. Change the path or the numbers and what the path queued changes at
once, while what you added yourself or starred stays (`Learn.pathSync`). **A day's lessons are two numbers**
(`Learn.dailySplit`): how many new items a day, and how many of those are words (65% by default and
recommended, following the total until you choose a number yourself); characters and the new
components they bring fill the rest (sounds are free), and take the words' share when fewer words are ready.
A word can be learned the day after all its characters have had their lessons. (The old path "new characters
a day" and words switch became these: `Learn.migrateLessonCfg`.) The lessons themselves come in this order: what you prioritised, then words, then
characters. Settings has a side panel of its sections (a menu on a phone), built from the page's own headings. Today's queue shows the next ten characters and words; **Upcoming** (`#/queue`,
`site/order.js`) shows the character order and the word order on two tabs (each word comes just after the
last of its characters: `Learn.wordOrder`, from `site/data/wordorder.js`, written by
`build/export_wordorder.js`). Tap one to prioritise it, so it is learnt before the rest of the queue, or
skip it, so it is never taught. Balanced scores each character on how common
it is (weight 45), how early in the HSK (60), how few its strokes (5) and how many of its components you
know (5): that finishes HSK 1 by the 339th character and HSK 2 by the 544th, scoring again after each choice, so that learning 女 and 子 lifts 好 (`Learn.pickChars`,
from `site/data/charorder.js`, written by `build/export_charorder.js`). HSK 1 to 9 teaches one level at a time, and in each the
characters with the largest share of their components known first (a tie goes to the commoner). Settings compares the paths:
when each finishes each HSK level, how much text each lets you read, and what each is good and bad at
(`Learn.PATH_FACTS`, which `test/learn.js` checks against the real orders). **An HSK level nearly done**
(75% learned and at most 50 left) gets a button, on Today and its own page, that puts the rest at the
front of the lessons; the path waits until they're done, and it can be taken back. **When today's lessons are done comes a quiz** over all of
them, mixed, in the reviews' page (the day's characters and words, as many as new items a day, with the components and sounds
they need); its first answers (with each lesson's own check)
rate the first review. "Stop here and take the quiz" ends early and leaves the rest queued. **A missed review opens the mnemonic**, unless it would give away a question still to come,
and an answer that is another item's meaning is pointed out and remembered. **Leeches** (four
lapses, or four misses in the last eight reviews) are listed on Today, side by side with
what you mix them up with, to learn again from a lesson (which starts its count of misses afresh), give a mnemonic of your own, or rest for
two weeks. **Look-alikes** (Practice, `#/lookalikes`, `site/lookalike.js`): rounds of
twelve on telling apart characters that look alike (未 末, 请 情 清 晴 睛, 己 已 巳), from the ones
you are learning or know: pick the character for a pinyin and meaning, or the meaning for a
character, then see the set side by side with the parts that differ marked. The ones you mix up
come up more (kept on this device), and the page lists every set with how you do on it, to practise one set alone (`#/lookalikes/go` is a round of all); practice doesn't touch the review schedule, and uses only characters
you have learned (`Learn.knownChars`: a finished lesson, or marked Known, or in such a word). Each character
page lists its look-alikes ("Looks like") with a link to practise them. The look-alikes are
precomputed by `build/export_lookalikes.js` into `site/data/lookalike.js` (21 KB), from stroke
counts and breakdowns, with a short list of classic pairs by hand. **Items learned**, a chart on Today: how many sounds, components, characters
and words you had learned on each day since your first lesson, stacked, with the characters you
marked known on top (click a key to hide its series; point at or tap a day for its totals). **Statistics** (`#/stats`): the last 30 days, accuracy and what you would recall now by
type, how well FSRS predicts you (the chance of recall it gave at each review against how often you
were right), the next two weeks, stages, and the items hardest for you. Enter steps through a lesson and
on to the next review.

**Pronunciation** is a person's recording where there is one: about 8,500 words and characters
(most of the older HSK 2.0 lists, so not every HSK 3.0 word: 中国 and 北京 have none), and every
other word read syllable by syllable (`site/audio/`, from audio-cmn by
Chen Wang and Yue Tan, CC BY-SA: see `site/audio/LICENSE.md`); the browser's Chinese voice reads
the rest, or everything if Settings says so. The HSK characters and words, and the 3,000 most common
characters and 3,000 most common words, that no speaker recorded (about 1,900 characters, 么 and 什
among them, and 3,750 words: 中国, 手机, 北京…) are said by a computer
voice, Kokoro v1.1-zh's `zf_017` (Apache 2.0), from the site's own pinyin with the tone changes
applied (`site/audio/g/`, listed as `g` in `site/data/audio.js` by `build/export_genaudio.js`),
rather than syllable by syllable (a character asked for in another reading, 行 háng, still is).
Settings › Pronunciation can also pick that voice throughout ("Generated voice"): it has the 3,500
most common characters, the tone trainer's words and every syllable (`site/audio/gs/`, `gs` in
`site/data/audio.js`), and `Sound.playFiles` swaps them in for the speakers' wherever it has them,
the tone trainer included; "Speakers only" leaves it out. Phones only start sound from a tap, so the first tap
opens the audio, and a sound refused just before it plays then (`Sound.unlock` in `site/study.js`).
About 4% of the recordings sound cut off: they stop dead, the voice falls away in 25 ms or less, or the
sound starts with no silence before it (`build/tones/cutoffs.js` measures them). Characters and words
whose syllable recordings are whole say those instead (`c` in `site/data/audio.js`); a word with a tone
change or a neutral tone keeps its own, as syllables would say it wrongly. The tone trainer leaves out
all of them. `ju4` and `yo1` aren't in the collection: the browser's voice says what is left of the word.

Run from your computer, `start-hanzihome.bat` serves the site at `http://127.0.0.1:8765`. Leave its
window open: the recordings are fetched as they're first played, so they stop when it closes.

**Words** — a word has a status of its own (Unknown or Known), which its lesson sets as it does a
character's, and a card (`#/word/电脑`): its readings and meanings, part
of speech, measure word, HSK level and frequency, a mnemonic, example sentences with pinyin and
English, the sentences of the stories it is in, its characters with their mnemonics, and related
words. The Words page lists the commonest 10,000, each HSK level, or yours, to mark them or add
them to your lessons; the reader colours a word by its own status once it has one.

**Prerequisites first** — a character is learnt from its parts: its components (the first level
of its breakdown: 伴 is 亻 standing person + 半 half) and its sound, an initial, a final and a tone,
which HanziHome pictures as a person, a building, and where at that building (`site/data/sounds.js`:
b- Batman, -an the Mansion; tone 1 in Front of it, 2 Inside it, 3 its Basement, 4 its Bathroom,
5 on its Roof). A character's lesson opens on its Parts step, which lists them,
known and new, with Learn or Skip; each new part then gets a short lesson of its own (asked its
name), and then the character's own lesson goes on from its Story. Components
count towards the daily limit and sounds don't; Settings → Lessons and reviews can turn this off.

**Mnemonics** — 1,066 components have picture names (氵 water drops, 勺 ladle, 丷 horns), 897 of them
a mnemonic from their own parts, and each of the 3,000 commonest characters a scene of 40 to 80
words (commonest by the earlier ranking: 194 of today's top 3,000 have none yet): the pop-culture figure at the tone's place in the building, doing something absurd with its components, so the
sound and the meaning come together ("{Batman} tumbles into the {Bathroom} of the {Mansion}
and finds a *standing person* sawn in *half*…"), components and sounds shown as chips (-an Mansion, 4 Bathroom).
A mnemonic with no sounds in its story (a word's, your own, or a rarer character with no scene) has its
syllables' sounds shown as chips beside it. The 7,000 commonest words (and every HSK
word) have a mnemonic, two example sentences and a usage note, and the 3,000 commonest characters
up to three example sentences of their own (`site/data/charex.js`), on their page and in their lesson: picked
from the words' sentences where the character stands alone, then in its common words, with the reading
taught, and written for it (`out/charex.json`) where those don't reach. They were written for HanziHome
by Claude agents, commonest first, to the brief in `build/mnemonics/BRIEF.md`:
`build/mnemonics/make_inputs.js [chars] [words]` and `make_scenes.js` write the batches, `check.js` checks an
agent's output, and `merge.js` makes `site/data/cnames.js`, `cmnem.js` and `winfo.js` (giving the
example sentences their pinyin with the reader's own segmenter). `retone.js` moved the scenes to
the present tone places, with `retone-fixes.json` for what its rules couldn't word, and `recast.js` moved them from jobs to the present cast of figures, each scene then rewritten around its figure (BRIEF.md section 7).

**Grammar** (`#/grammar`, `site/grammarstudy.js`) — 68 points from around HSK 1 to 5 (是 and 吗 up to 不管…都, 即使…也, 与其…不如, 之所以…是因为), each a short explanation with
examples and the common mistake, and practice at filling gaps, ordering word tiles and spotting the correct sentence, using only characters you
have learned (`Learn.knownChars`). Sixteen of the commonest points (是, 不/没, 吗, 很, 在, time words, 了, 有, question words,
想, 比, 过, 得, 因为…所以, 还是/或者, 把) also have drills, where you make the sentence rather than recognise it, in the
order classroom pattern practice runs: *swap a word* in a model sentence for the cue, *add a word* where it belongs,
*change it* (negative, a question, turned round), then *say it* from the English. A drill is answered with word tiles,
a few of them words that don't belong (很 among a 比 sentence's), or typed in characters or pinyin, checked without
tones. A round goes from recognising the pattern to making sentences with it, drills taking half of it. It is extra study for whenever you like: nothing is scheduled, and it doesn't count towards lessons, reviews
or limits. The page opens on one card, the point the daily lesson will teach (or, until you know enough characters for its
questions, the next to read, with the characters to learn first), then the points of one HSK level at a time, filtered by
what is to read, ready to practise or read, with a search across every level. **Daily grammar practice** on Today is one button for a short mixed round: at most one new point a
day, taught first if you haven't read it, then the points you have left longest. The points are in `build/grammar/points.json`; `build/grammar/build.js` makes `site/data/gpoints.js`.

**Phrases** (`#/phrases`, `site/phrases.js`, `site/pattern.js`) — ten topics: greetings, small talk, food, work,
shopping, travel, entertainment, humour, feelings and health. Each has six *patterns*, phrases with a gap to fill
(我本来想…，可是…), and fifteen *set phrases*, questions and answers. A pattern's lesson has three steps: meet it, swap the
words in its gaps, then type sentences with it. Set phrases are met one at a time, then typed. Either is learned only
once you have typed it right from the English, and "I know this one" goes straight to that. Answers are taken in
characters or in pinyin without tones, and in the other usual ways to say them. Practice, on what you have learned,
asks what is due first. Extra study, like Grammar: it never adds to reviews. The set phrases are in
`build/phrases/phrases.json` and the patterns in `build/phrases/patterns.js`; `build/phrases/build.js` makes
`site/data/phrases.js`.

**Listening** (`#/listen`, `site/listen.js`) — whole sentences by ear: the phrases you have learned, and the grammar
sentences whose characters you all know. First you say what it means; once you've had it right, you put it together
from its words, with two among them that weren't said. The browser's Chinese voice reads it, or without one the
recordings of its words.

**Recall** (`#/recall`, `site/recall.js`) — reviews the other way round: the English of a character or word you have
learned, and you type the Chinese, in characters or pinyin. It keeps going until you stop: what is due first,
and one you miss comes round again a few questions later. Another word that means the same gets you a second go.
Tones count. It asks in a Chinese sentence with the word's English where the word goes (我很[to like]你), or, if
you choose, the word by itself. The sentences (`site/recallex.js`) are those written for words, characters, grammar and phrases, used
only where the word stands by itself and the translation says the sense shown; words without one are left to the other way
of asking. A wrong answer shows the word you did say, and Wrap up ends with what you missed and what you can say.

**Sentences** (`#/sentences`, `site/structure.js`) — for knowing the words but not how they fit together. 16 ways Chinese
builds a sentence differently from English, from time and place before the verb to 把 and 被. Reading takes a sentence
apart: tap the main verb, tap who it's about, choose what it means, then see it grow from its bones. Making goes the
other way: put each new part where it goes, type the whole (or type it at once, if you turn the building off, and choose
how hard the sentences are), then write your own, which Gemini marks if you have a key.
Each structure comes back on its own schedule, reading apart from making. A story lists up to four of them to look out
for. The sentences are written by hand in `site/data/structures.js`; `test/structures.js` checks them.

**Tones** (`#/tones`, `site/tones.js`) — ear training on the people's recordings: hear one syllable and pick its tone,
hear a two-syllable word and pick both, or hear a word with a tone change (你好, 不是, 一起) and pick what is actually
said. After a wrong answer you can hear yours beside the right one, and the page keeps how your ear does with each tone
and, once you mix two up, has a round of only those (`#/tones/two`).
Extra study, like Grammar; it asks about sounds, not characters, so it doesn't wait for what you have learned.
`build/tones/` makes `site/data/tones.js`, and only lets in recordings whose measured pitch agrees with the answer
(`pitch.js` measures in a browser, `classify.js` writes `checked.json`, `build.js` builds).

**Sound library** (`#/sounds`, `site/library.js`) — the five tones, the 24 beginnings of a syllable
(m-, zh-) and the 36 endings (-ang, -ao), and the syllables they make. Each can be played and shows
its picture, and the syllables and characters that use it.

Reviews are scheduled by [FSRS](https://github.com/open-spaced-repetition) (version 5, its
default weights), checked against the reference implementation in `test/learn.js`. Each item
has a difficulty (1–10) and a stability (days until the chance of recalling it falls to 90%),
and so a retrievability, the chance of recalling it now; it comes back when that falls to the
retention you want (90% unless set otherwise in Settings), at the midnight that starts that
day, so each day's reviews are all there from the morning. The rating each review gives FSRS
isn't asked for: it comes from the answers, not from how fast you give them. A wrong answer (or
the answer shown) is *again*, a slip of tone *hard*, right *good*. Only a calibration test times
you: there a long think (over 15 seconds before typing starts) is *hard* too, and right and typing
within 3 seconds on both questions *easy* — but only on an item remembered a month or more
(Adept), or one marked Known and not yet checked, that wasn't missed or hard last time, since a quick answer on a young item says more
about having just seen it; the lesson's quiz gives the first rating, *good* at best.
A lapse is relearned in the session, which FSRS counts as a same-day review. The stages are
bands of stability (Novice under 4 days, Apprentice from a week,
Adept from a month, Expert from 4 months, Master from 2 years), and the item info panel
shows each item's numbers. **Every rating is logged** on its item (the time, the rating and
the chance of recall FSRS gave it; about 400 KB a year at 100 reviews a day, synced with the
rest), and Statistics → Download the review log gives it as the `revlog.csv` the
[FSRS optimizer](https://github.com/open-spaced-repetition/fsrs-optimizer) fits weights from. A review asks both questions, the
meaning only once the pronunciation is right (in pairs or shuffled); anything missed comes
back again before the session ends. A neutral tone may be
typed with any tone or none, meanings allow a typo (unless what you typed is a meaning of its
own: *tell* is no typo of *sell*) and British spellings, ignore "to" and brackets, and **My
answer was right** keeps your wording as a synonym. Under the answer is HanziHero's toolbar,
with its keys: item info once answered (I: parts, pronunciation, meaning and your synonyms (+
to add one), your mnemonic and notes to edit, usage; a section that would give away the item's
other question starts closed), play the pronunciation (P), quiz settings (Q), reveal the answer
(Ctrl+Enter, counted as missed), open the item in a new tab (O; a second window in the desktop
app), wrap up (W: finish the items already started, leave the rest for next time) and undo
(Ctrl+Z: the answer doesn't count and the question comes again later). One more question can be
turned on in Settings: **Listening** asks an item's meaning from its sound alone, before you see
it, and counts like the others. Tabs and windows open on
the site follow each other's changes. The summary after a session shows the share right first
time, what was reviewed, right and missed and how long it took, a tile per item with the stage
it moved to (and from), the rating the app gave it, its stability and difficulty, and what you
answered when you missed it, which characters became
learned, mastered or slipped back to learning, and when the next reviews come. **Practice the
missed** runs them again without changing their schedule, as does **Weak spots**
(misses from the last three days among them). A character or word is **Known** once its lesson is done, or
when you mark it Known (Unknown otherwise). Every character marked Known is in the reviews too,
from Novice I: ones marked before this have their first reviews spread over a few days, most
common first (20 a day at most), and one marked later comes up 3 days after. The
**calibration test** (Today → Sort your learned characters) sorts them by how well you really know them: a
review session over the ones not yet checked, rated from your answers like any other and taken
as if each came right when due, so FSRS puts each where it fits (from Novice I, a stability of 3 days:
wrong stays at Novice I, a slip goes to Novice II, right up to Apprentice I, right at once
to Apprentice II). The ones you didn't know can go back to the lessons. Today
shows what you can start now (and why not, when nothing), the week ahead, the lesson queue
(☆ to prioritize, 🔒 for what waits to unlock) and how many items are at each stage.

HanziHero's settings are in **Settings → Lessons and reviews**, saved as you change them and
synced: the desired retention for FSRS (80–97%; changing it moves every review); new items a day (Casual 5 to Jump start 50) and how many
of those are words (65% recommended); a soft daily review limit; when a character unlocks (right away, or once
its components are learned or familiar) and when a word does (once its characters are learned
or familiar; adding a word always puts its unknown characters at the front of the queue);
question order and review order (random, by type, oldest,
newest, easiest, lowest stage); the progress counters; the voice and muting it
and the sound effects (reading aloud uses the device's Chinese voice); and vacation mode, which
pauses everything and moves reviews on by the time away. HanziHero's daily dictionary limit and
word skipping have no counterpart here: every item is one you added, and nothing is skipped.

The rules are in [`site/learn.js`](site/learn.js), checked by `node test/learn.js`; characters
that were being learned with the old flashcards start at Novice I.

**Reader** — 35 original graded stories, five per HSK level (HSK 1 to 6, and 7–9), each at least 250 characters
long, written with grammar kept to what that level teaches (HSK 1 sticks to 是 / 有 / 在 and
simple 了; 把, 被 and complements arrive at HSK 3; HSK 6 uses the written register, and HSK 7–9 adds
full literary style and chengyu). Hovering
a word shows the reading and meaning it has *in that sentence* — 还 is "to give back" in one
line and "also" in the next — plus what each of its characters contributes, with buttons to
mark them and to add the word to your lessons. The popup also says the word, and reads its
sentence aloud or translates it under the paragraph (with Gemini when there is a key, else word
by word with the grammar patterns), or explains its grammar: **Explain grammar** opens a card under the
paragraph with the sentence word by word (pinyin, and each word's meaning in that sentence) and the
grammar points it uses, numbered and coloured to match the words that carry them; pointing at a point
lights up its words in the text too. The patterns come from `site/grammar.js`, checked against the
meanings the story gives (要 "to ask for" is not a modal), and points the Grammar page teaches link
to it to practise; the grammar words the patterns don't cover (之, 于, 加以, 而 …) bring the story's own
note on them, so the literary grammar of HSK 5 to 7–9 is explained too. Above the text, A−/A+ set its size and **Focus** hides the
side panel; below it, **I've finished reading** offers the words you looked up for your lessons
and the ones you didn't for marking known, then the next story. Each story card says how much
of it you can read: the share of its running words you know (Easy, Comfortable, A stretch, Hard). Text you paste in opens in the same reader, glossed automatically (see "Reading
any text" below), and so do books: open an EPUB or a text file (UTF-8 or GB18030) and it is read a
page at a time, remembering your place (`site/books.js`, kept in the browser's IndexedDB). On the
live site, the **Read in HanziHome** button (drag it to the bookmarks bar from the Reader page)
sends any web page you are on, or the part you selected, to the reader; when context can't settle a meaning, the popup names the other one too.

**Translate** (`#/translate`, in the menu) — English to Chinese, Chinese to English, or
pinyin to English (with tone numbers `ni3 hao3`, tone marks `nǐ hǎo`, or no tones), the
direction found by itself or chosen. Type on the left and read on the right (on a phone, one
under the other). The Chinese side, whichever it is, is a sentence of words, each with its
pinyin over it and a line under it that says how well you know it: green Known, blue in your
lessons, grey new. Under each word is the meaning it has here, or, with **Order**, its job in the
sentence. Tap a word and the word card explains it: the characters it is made of, **Add to
lessons** (with the sentence) and **Mark as Known**; for pinyin read offline, the other characters
it could be. In a text longer than the screen the card comes up under the line you tapped. Beside
it, the grammar: open a point for why the Chinese is built that way (time and place before the
verb, 了 after the verb or at the end, measure words, 把, 是…的, 因为…所以 …), and its words stand out
in the sentence. **Add all new words** puts every word you don't know in your lessons; **Reader**
opens the text there.

With a [Google AI Studio key](https://aistudio.google.com/app/apikey) (Settings → Translator;
a free one works, and the "show me how" guide walks through getting one), Google's Gemini
translates the whole text, works out the characters for pinyin, and explains the grammar: the
browser sends the text straight to the Gemini API, asking for JSON held to a schema, with little
thinking (about 3 s a sentence). The key is kept in that browser only: not in the store, so never
synced or exported. There is no key built in: a key in a public site's code is readable by
anyone, and Google disables keys it finds published. The free tier limits requests per minute and per day, model by model, so the
translator asks the key once a day which models it may use (four Flash, newest first, then two
Flash-Lite), gives each 12 s, tries the one that last worked first and those that were slow or
gone last, and when one model's limit is reached it tries the next. Only when every model has reached its
limit, or there is no connection, does it read the text offline, and it says so; a model whose
day is used up is skipped until the quota resets at midnight Pacific time. Any other problem (a
key not accepted, Gemini busy) is shown with a button to read the text offline anyway. On the
free tier Google may use what you send to improve its products. Without a key, or past the
limit, Chinese is still read word by word (the reader's segmenter, `site/textstory.js`)
and its grammar explained by pattern (`site/grammar.js`, checked by `node test/grammar.js`);
pinyin is turned into characters first, as a simple input method does (`site/pinyin.js`,
checked by `node test/pinyin.js`): every way of grouping the syllables into words is scored by
how often each word is used on its own in jieba's corpus, a tone you typed has to match, and a
little context from the word before helps (吧 at the end of a sentence, 贵 after 很, 书 after a
measure word, a verb after 我). Without tones it is a guess, so each word that could likely be
another becomes a picker: choose 借 for 接 and the cards and grammar follow;
English gets the likeliest Chinese words for each word from the dictionary, which is not a
translation, and the page says so.

**Lists** — HSK 3.0, levels 1–6 and 7–9 (characters *and* vocabulary), the 214 Kangxi radicals, phonetic sets,
top components, word builders, every character by frequency, plus your own
custom lists, notes and search history.

**Search** — a character, pinyin (`hao3` or `hao`), or an English word, with type-ahead.

**Simplified or traditional** — Settings → Appearance → Characters shows every page, story and
review in traditional characters, or simplified with traditional beside it. The data stays
simplified; [`build/export_s2t.js`](build/export_s2t.js) writes the table it is shown through:
each character as CC-CEDICT's traditional spellings of words write it most often (发 發, 后 後),
and the 1,885 words that convert otherwise (头发 頭髮, 皇后 皇后, 干净 乾淨). Dark mode is under
Appearance too, or follows the device.

## How the data is put together

| Source | Used for | Licence |
| --- | --- | --- |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | readings, meanings, words, simplified/traditional pairs | CC BY-SA 4.0 |
| [cjk-decomp](https://github.com/amake/cjk-decomp) | character decomposition | public domain |
| [jieba](https://github.com/fxsjy/jieba) dictionary | word frequency, common/uncommon/rare tiers | MIT |
| [wordfreq](https://github.com/rspeer/wordfreq) (`pip install wordfreq`) | character frequency ranks and reading coverage, summed from its Chinese word frequencies (`char_freq` in `build/build.py`, leaving out Japanese and Cantonese words and characters that are only a variant of another) | CC BY-SA 4.0 |
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | stroke counts, radicals | LGPL / Arphic |
| [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | HSK 3.0 levels (2026 syllabus: its `newest-` tags) | MIT |
| [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) (Make Me a Hanzi's graphics) | stroke order, writing practice | Arphic Public License |
| [Hanzi Writer](https://github.com/chanind/hanzi-writer) (`site/vendor/`) | drawing strokes and checking written ones | MIT |

```
build/build.py          data/raw/*  ->  data/hanzicraft.db   (SQLite, ~28 MB)
build/export_static.py  the database ->  site/data/*.js       (~29 MB)
build/radicaldata.py    the 214 Kangxi radicals and their glosses
build/readingorder.py   orders each character's readings and meanings most-used first
build/build_stories.py  build/stories/*.txt -> site/data/stories.js (the graded reader)
build/export_reader.py  site/data/c/*.js + build/stories/{lexicon,chars}.txt -> site/data/readings.js
                        data/raw/{cedict,jieba_dict}.txt -> site/data/readerwords.js
build/word_readings.py  everyday readings (build/everyday_readings.txt) into words.js, hsk.js, c/*.js
build/refreq.py         character frequencies (wordfreq) -> the ranks in site/data/, in place, leaving the rest
build/export_hsk3.py    data/raw/hsk_complete.json -> site/data/hsk.js, hskchars.js and c/*.js's HSK levels (HSK 3.0), in place
build/export_strokes.js hanzi-writer-data -> site/data/s/*.js (strokes, by the same 64 buckets)
build/export_s2t.js     site/data/words.js + c/*.js -> site/data/s2t.js (simplified to traditional)
site/                   index.html, app.js, style.css — the app itself
site/textstory.js       turns any text into what the story reader draws (see "Reading any text")
extension/              the browser extension: colours and looks up Chinese on any page (see "Browser extension")
site/translate.js       the translator: Gemini with your Google AI Studio key, or offline (see "Translate")
site/grammar.js         explains the grammar patterns in a Chinese sentence, offline
site/pinyin.js          turns pinyin into characters, offline, for the translator
site/tour.js            the first-visit tutorial
site/lookalike.js       look-alike practice
site/listen.js          listening to whole sentences
site/recall.js          English to Chinese
site/recallex.js        the sentences Recall can ask in
site/structure.js       long sentences: reading and making them
site/pattern.js         phrases with a gap to fill: their lesson and questions
site/icons.js           every icon the pages draw (the menu's are in index.html)
site/motion.js          animations: page entry, count-ups, confetti
test/pinyin.js          checks pinyin.js
test/grammar.js         checks grammar.js
test/gpoints.js         checks the Grammar page's points, exercises and drills, and how a typed answer is checked
test/phrases.js         checks the phrases
test/recallex.js        checks Recall's sentences: none gives its word away, each has the sense shown
test/structures.js      checks the Sentences page's structures, and where each part may go
test/tones.js           checks the tone trainer's words, recordings and rounds, and which tones are weak
test/charex.js          checks the characters' example sentences
test/accuracy.js        scores textstory.js against the hand-glossed stories
sync/Code.gs            optional Google Apps Script that syncs progress through a Sheet
sync/mock-server.js     runs Code.gs locally for testing, no Google account needed
server.py               optional: serves the same database over HTTP instead
```

Rebuild with `python build/build.py && python build/export_static.py && python
build/export_reader.py && python build/word_readings.py` (stop `server.py` first if it is
running — it holds the database file open), then the steps after it, in order:
`python build/export_hsk3.py` (HSK 3.0 levels), `python build/refreq.py` (ranks from wordfreq),
`node build/export_charorder.js`, `node build/export_wordorder.js`, `node build/export_lookalikes.js`
and `node build/export_s2t.js`. Each of those also runs alone on the site's data as it is, without
`data/raw/` (`build/export_hsk3.py` needs `data/raw/hsk_complete.json`).

Character detail is split into 64 buckets by codepoint, so opening a character pulls in
about 300 KB rather than the whole corpus. The word index (6.7 MB) only loads when you
search for something that is not a single character.

### Decomposition

`cjk-decomp` stores each character as `char:type(parts…)`. Three passes give the three views:

* **Graphical** expands to atomic strokes. A shape that is only a *modified* form of
  another (`月` → `⺆`, `一` → `㇐`) is a leaf, shown with its familiar glyph rather than the
  stroke-block codepoint.
* **Breakdown** stops when a part is a Kangxi radical, is atomic, or *has a bare stroke
  among its own parts* — that last rule is why 勺 and 白 stay whole instead of splitting
  into 勹 + 丶 and 丿 + 日.
* **Components** are the leaves of the breakdown tree, glossed from the radical table.

Checked against the original for 的, 好, 请, 河, 江, 雪 and 想.

### Pronunciation and meaning order

CC-CEDICT files readings alphabetically, one line per traditional form, so 行 used to open
with háng and 和 listed hé three times. [`build/readingorder.py`](build/readingorder.py)
merges lines that share a pronunciation and orders them by use:

* **Pronunciations** are ranked by how much text uses them. Every corpus word containing
  the character adds its jieba frequency to the syllable the character has in that word
  (进行 → xíng, 银行 → háng); names like 柏林 count for less. The character's frequency as a
  word on its own goes to its particle reading when jieba tags it as one (的 de, 得 de),
  to the surname when tagged as a name (沈 Shěn), and otherwise to Make Me a Hanzi's
  customary reading, unless words show that reading is barely used (只 zhǐ, not zhī).
* **Meanings** within a pronunciation come from the most-used traditional form first
  (里 "inside" from 裡 before "li, a unit of length" from 里), then register-tagged senses
  like *(literary)*, then surnames, then cross-references ("variant of…", "used in…").
  A cross-reference that points back at the character itself is dropped.

The corpus is news-heavy and a few characters are close calls: 长 lists zhǎng (增长, 市长)
before cháng, and 为 lists wèi before wéi.

### Graded stories

Stories live in `build/stories/hsk1.txt` … `hsk7.txt` (level 7 is HSK 7–9) as words separated by spaces, each
followed by a hand-written glossary: `word | pinyin | meaning in this story`. A word with two
senses in one story is tagged in the text (`还@huan`) and glossed under both keys. Words that
never change meaning (我, 学校) sit in `lexicon.txt`; context-dependent ones (了, 还, 要, 会 …)
are refused there. `chars.txt` says what a character means inside a word (面 in 面包 is
"flour", not "face").

`python build/build_stories.py --report report.txt` (it works without `data/raw/` too, taking
the dictionary and HSK lists from `site/data/`, when its level report is rougher) checks every story has at least 250
characters and a meaning for every word, that pinyin has one syllable per character, lists
vocabulary above the story's HSK 3.0 level, flags words missing from
CC-CEDICT as likely typos, and reports character meanings that fell back to the dictionary.

### Reading any text

[`site/textstory.js`](site/textstory.js) does automatically what the story glossaries do by
hand, so any text can get the full reader. It splits the text into words the way jieba does
(every way of cutting a run of characters into dictionary words is scored by jieba's word
frequencies, and the most probable wins), regroups them the way the stories do (一 个, 每 天,
不 是; 二十八 as one number), and gives each word its reading and meaning. A word of two or more
characters brings its own pinyin, which settles polyphones (银行 háng, 进行 xíng), with place and
direction endings unstressed as the stories write them (家里 jiā li, 回来 huí lai). A character
standing alone goes through context rules (了 after a verb or at the end of a clause, 还 hái or
huán, 得 de or děi, 只 after a number, 的 after a person), then `lexicon.txt`, then CC-CEDICT,
where jieba's part-of-speech tag picks the kind of sense (累 is an adjective: lèi "tired", not
lěi "to accumulate"). Everything runs offline.

Its word data is `site/data/readerwords.js` (~9 MB, loaded only by the reader), written by
`build/export_reader.py` from `data/raw/cedict.txt` and `data/raw/jieba_dict.txt`. Unlike
`words.js` it keeps every reading of a word, everyday ones first: 告诉 gào su "to tell" before
gào sù "to press charges", 东西 dōng xi "thing" before dōng xī "east and west".

`node test/accuracy.js` puts each story's text back together without the spaces, runs it
through the engine and compares the result with the hand-made glossary. The last story of each
level is held out while rules are written, and the six written later (s25–s30) were written
after the rules, so they test them afresh. On 2026-10-02:

| | dev (18 stories) | held out (6) | written later (6) |
| --- | --- | --- | --- |
| words split as by hand | 93.5% | 93.9% | 92.2% |
| words cut through the middle | 0.2% | 0.0% | 0.1% |
| pinyin per character | 99.4% | 99.5% | 99.3% |
| meaning shares a content word with the hand gloss | 87.3% | 85.9% | 87.0% |
| … for words not in `lexicon.txt` | 78.2% | 76.1% | 79.3% |
| … for context-dependent characters (了, 还, 得 …) | 83.4% | 80.2% | 81.0% |

`--errors` lists the mistakes, `--show 上` prints every sentence a word appears in, and
`--tune` searches the segmentation parameters. Most remaining meaning "errors" are wording
(mama vs mum, frequently vs often).

`words.js` keeps one reading per word, which for some words was the rarer one (告诉 gào sù "to
press charges"). [`build/word_readings.py`](build/word_readings.py) gives the words listed in
`build/everyday_readings.txt`, checked by hand, their everyday reading and its meanings first,
in search, the HSK lists and the character pages' example words: 告诉 gào su "to tell", 东西
dōng xi "thing", 便宜 pián yi "cheap". The list is by hand because "a neutral tone first" is
right for those and wrong for others (女人 nǚ rén, 土地 tǔ dì).

### Phonetic relationships

Each reading is split into initial and final, then each component is compared with the
character containing it: (1) same syllable and tone, (2) same syllable different tone,
(3) same final — it rhymes, (4) same initial. Character pages show 1–3; the phonetic-set
lists cover 1–2.

### Productive lists

*Components* score `1 / character-frequency-rank` summed over the characters they appear
in. *Characters* score `1 / word-frequency-rank` summed over the multi-character words
they form — which is why the two lists rank very differently.

## Desktop app

[`desktop/`](desktop/) is HanziHome for Windows, reading Chinese anywhere on screen with the
OCR built into Windows. It runs the whole site in a window, with the same progress and sync,
and from the tray it:

* puts a coloured bar under every Chinese word on screen: green known, blue partly known
  (some of its characters), red unknown;
* shows the reader's word popup for the word under the pointer while you hold Ctrl, with
  the buttons to mark its characters and to add the word to your lessons (with the line
  it was on as the example); on the way from the word to the popup, a safe triangle (from
  where the pointer left the word to the popup's near edge) keeps the popup from jumping to
  the words the pointer crosses;
* opens whatever is on screen in the reader ("On screen now"), or the text you copied
  ("Read copied text").

Where a program hands over its text (browsers, Word, Notepad, Electron apps: anything with
UI Automation's text pattern), the app takes it from the program instead of reading the
screen: the exact characters and where they are, with each paragraph as the program has it.
The screen is read (OCR) only for the rest: other windows, pictures, video, games. On a page
in Chrome, looking a word up takes about 10 ms; checking an unchanged screen, about 40 ms. A
switch in Settings → Desktop app turns this off. `npx electron test/text.js` (in `desktop/`)
compares both ways with where the characters really are.

Windows' OCR sees only brightness, so coloured text close in brightness to its background,
and white text in dark boxes, is read a second time from a copy redrawn by colour, and each
line keeps the reading that looks more like Chinese: dark highlights went from 38% to 62% of
characters read right, colour on colour from 83% to 91%; plain text is read once, as before.
Calligraphy, handwriting and display fonts are still read poorly (about a quarter right),
as is text with a shadow. `desktop/test/ocr.js` measures all of these on Windows in CI.

Everything is offline apart from sync. `cd desktop && npm install && npm start` runs it from
here; `npm run dist` builds the installer. Ready-built installers are on the repo's
[Releases](https://github.com/EidurEwan/hanzihome/releases) page, built on Windows by
`.github/workflows/desktop-installer.yml` for each pushed `v*` tag (it must match `version` in
`desktop/package.json`), and every run of the "Desktop tests" workflow (on a push that changes
`desktop/`) keeps one under its Artifacts. The installed
app updates itself from Releases: it downloads a new version in the background and installs it
when you quit (or at once, from the tray). How it works, what was measured and what each
part is for: [`desktop/PLAN.md`](desktop/PLAN.md).

## Browser extension

[`extension/`](extension/) is the desktop app's screen reader for Chrome, Edge and Firefox
(140+). On any web page it:

* puts a coloured underline under every Chinese word: green known, blue partly known (you
  know some or all of its characters, but haven't marked the word itself), red unknown, and
  keeps up as the page changes. Marking something Known puts it in your reviews at Novice I;
* shows the reader's word popup for the word under the pointer while you hold Ctrl (on its
  own, so Ctrl+C never opens it; Alt or Shift in the toolbar menu), glossed in the context of
  its sentence, with its three choices (Add to lessons, with its sentence as the example;
  Unknown; Known), then Unknown / Known for each character of a longer word. As on the desktop, it stays while the pointer is
  on the word or the popup, and a safe triangle keeps it on the way from one to the other;
* sends the page, or the text you selected, to the site's reader (toolbar menu, or right-click
  → Read in HanziHome).

A page is already text, so there is no OCR: words come straight from the page. Each block (a
paragraph, a list item, a cell) is split into words by `site/textstory.js`, and the underlines
are CSS Custom Highlights, so the page's own elements are never changed. The dictionary
(~11 MB) lives once, in the extension's background script, not in every tab.

**Progress** is the site's own. The extension keeps a copy of your statuses, taken from
HanziHome whenever it is open in the same browser (`extension/bridge.js` on the site's pages
reads the store when the site saves it, and `extension/page.js`, running in the page itself,
makes the popup's changes with the site's own code, so nothing in `site/` has to change). Marking something in the popup recolours every open
page at once and is handed to the next HanziHome tab, which makes the change itself, as its
own buttons would, and syncs it as usual. Until HanziHome has been opened once in that
browser, every word counts as new.

**Installing it** from the repo:

```bash
node extension/build.js
```

then in Chrome or Edge open `chrome://extensions`, turn on Developer mode, **Load unpacked**
and pick the `extension/` folder. Firefox runs an extension's background differently, so
it gets its own copy, which the same command makes: `about:debugging` → This Firefox →
**Load Temporary Add-on** → `extension/dist/firefox/manifest.json`.
`node extension/build.js --zip` packs `extension/dist/hanzihome-extension-<version>-chrome.zip`
and `-firefox.zip` for the Chrome Web Store and Firefox Add-ons; the "Browser extension"
workflow builds both on every push that changes the extension (under the run's Artifacts) and runs `test/extension.js`, which checks colouring, the
popup, marking and the link to the site in Chromium (`node test/extension.js`, with
Playwright installed).

## Known differences from the original

* **Word counts are lower.** Only words attested in a corpus are kept, which drops
  CC-CEDICT's most obscure entries (的: 44 words here against their 151). The
  common/uncommon/rare cutoffs are corpus-rank thresholds tuned to land near their
  proportions, not their exact numbers.
* **青 is not broken up.** They expand it to 龶 + 月; here it stops, because it is a Kangxi
  radical and, more usefully, the phonetic component of 请. It is the only character
  checked that still decomposes differently.
* **HSK is HSK 3.0 as in the 2026 syllabus** (not the earlier HSK 3.0 lists, nor HSK 2.0): levels 1
  to 6, and the advanced levels 7–9 as one band, as the exam takes them, 10,057 words in all.
  Its character lists are derived, not the official ones: each level lists the characters first
  introduced by that level's vocabulary (248, 123, 282, 439, 432 and 404, then 1,038 for 7–9;
  the syllabus's own character table gives 246 for level 1, and isn't in the source data),
  and a character's page gives that same level ("First in HSK 3"). The graded stories are
  checked against these levels; the grammar points keep their HSK 2.0 levels.
* **More characters** — 15,450 indexed against their ~6,800, so "component in N characters"
  runs slightly higher.
* **No limits and no account.** The original caps tracked characters and full history on
  the free tier; there is nothing to upgrade here. Progress lives in the browser, and moves
  between devices through your own Google Sheet (see "Syncing between devices") or an
  exported JSON file instead of an account.

## Typography and colour

**Colour themes** (Settings → Appearance): Sunshine, Boxes' yellow, is the default; Mint,
Ocean, Blossom, Lavender and Tangerine change the button faces and their edges, the accent
colour, highlights, the logo (in the top bar, the browser tab's icon and, in the desktop app,
the window, taskbar and tray icons) and a faint tint of the page, each in a light and a dark
version. The desktop app gets the logo drawn by the page at each icon size and keeps it for its
next start; its built-in icons (`desktop/assets/`, drawn from `site/logo.svg` by
`desktop/tools/make-icons.js`) are the yellow one, which the installer and the program file use.
Light or dark is a separate setting (or follows the device). Both are kept on the device
(localStorage) and applied by `index.html` before the page draws; the themes are the
"Colour themes" section of `style.css`, generated from one table so every theme sets the same
variables in light and dark.

After the game look of the Boxes app (`andrewtmitchell/boxes`, its `light-mode-and-game-ui`
branch): warm paper (`#F6F4EF`) with charcoal text (`#222`), or in the dark charcoal with
white text; yellow (`#FDE24D`) pill buttons that stand on a darker edge (`#D4B21F`) and sink
onto it when pressed, as do the chips, tabs and the study tiles; Boxes' pink, green and blue
for the lessons, reviews and stages; and the menu, after Boxes' drawer, with the current page as a
yellow pill. Three of Boxes' buddies (`site/img/`: the flame by the streak, the gift and the
hourglass on the study tiles) come from its artwork. Boxes, its look and its artwork are
HanziHome's author's own work.

The character cards keep HanziHome's own 3D: each stands on an edge in the colour of its
state (green learned, blue learning) and presses flat under the pointer.

English text is **Poppins**, Boxes' font, bundled in `site/fonts/` (SIL Open Font License,
3 weights, 33 KB) so nothing is fetched from the network. Its Latin subset lacks the third
tone and the ü tones (ǎ ǐ ǒ ǔ ǖ ǘ ǚ ǜ), which pinyin can't do without, so
`build/fonts/addpinyin.py` adds them, built from Poppins' own letters and accents the way it
builds ě and ü; then `pyftsubset` makes the woff2 files:

```bash
python3 build/fonts/addpinyin.py Poppins-Regular.ttf Poppins-Regular+pinyin.ttf
pyftsubset Poppins-Regular+pinyin.ttf --unicodes="U+0000-024F,U+02BB-02BC,U+02C6-02DD,U+0300-0304,U+0308,U+030C,U+1E00-1EFF,U+2000-206F,U+2190-2193,U+20AC,U+2122,U+2212,U+2215,U+FEFF,U+FFFD" --layout-features='*' --flavor=woff2 --output-file=site/fonts/poppins-400.woff2
```

Chinese uses a sans CJK stack (`Noto Sans SC`, `PingFang SC`, `Microsoft YaHei`). Character
tiles are capped at 19 per row, in one centred column.

## Screen sizes

The list card is always a whole number of tiles wide plus its gutters, so it snaps down a
card at a time as the window narrows instead of overflowing.

Every page is one centred column, and the menu is a drawer at every size.

| Window | Layout | Cards per row |
| --- | --- | --- |
| 901 px and up | the column at its widest; home's progress cards two by two | up to 19 |
| 601–900 px | tighter gutters | as many as fit (14 on an iPad mini, 15 on an 11-inch iPad) |
| 600 px and under | phone spacing, home's cards one under another, the logo without its name | as many as fit (5 on an iPhone SE, 6 on an iPhone 15, 7 on a Pro Max) |

**On iPhone and iPad.** Text fields are 16 px, so Safari doesn't zoom the page into them;
everything you tap is at least 44 px on a touch screen (36–40 for the small controls inside
rows and tables); a tap doesn't leave a character card pressed flat; the notch, the rounded
corners and the home bar are kept clear; the answer boxes turn off the keyboard's
autocorrect, so `ren4shi` stays as typed; and a tap on a word in the reader opens its card.
Added to the home screen (Share → Add to Home Screen), it opens full screen as HanziHome.
These were checked with Chromium's iPhone and iPad profiles (sizes, touch, pixel density),
not in Safari itself.

Tables scroll sideways inside their card. On touch screens a tap opens a card's status menu
and a second tap opens the character.
