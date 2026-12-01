# Recordings

The recordings here come from **audio-cmn** (https://github.com/hugolpz/audio-cmn), at its
24 kbit/s quality, renamed (`s/ban4.mp3` was `24k-abr/syllabs/cmn-ban4.mp3`; `w/中国.mp3`
was `24k-abr/hsk/cmn-中国.mp3`). They are licensed under the Creative Commons
Attribution-ShareAlike licence (CC BY-SA, https://creativecommons.org/licenses/by-sa/3.0/),
like the originals:

* `s/` — every Mandarin syllable in every tone, read by **Chen Wang**, CC BY-SA.
* `w/` — the words and characters of the HSK (2000) lists, read by **Yue Tan**, from the
  Shtooka project's cmn-caen-tan collection (http://packs.shtooka.net/cmn-caen-tan/readme.txt),
  CC BY-SA.

Curated and compressed by Hugo Lopez (PLIDAM, INALCO); recording software by Nicolas Vion.
The rest of HanziHome is not under this licence; only these files are.

# Generated recordings

`g/` — the 3,500 most common characters, the HSK 3.0 (2026) characters and words, the 3,000 most
common words that `w/` has no recording of, and the tone trainer's words; and `gs/` — every
syllable `s/` has, in every tone it has, filed the same way (`gs/ma1.mp3`). Said by a
computer voice, not a person: **Kokoro v1.1-zh** (https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh,
by hexgrad, Apache License 2.0), voice `zf_017`, run through kokoro-onnx. Each is said from the
site's own pinyin (a word's from `site/data/hsk.js` or `words.js`, a character's main reading
from `site/data/index.js`), with misaki's tone changes (不客气 bú, 洗手间 xí) and erhua. The syllables in `gs/` and the
tone trainer's words are each said inside a carrier phrase (我说 … 这个字), cut out of it on the
model's phoneme durations, and given their tones' standard pitch shapes with the WORLD vocoder
(pyworld), since the voice says a syllable alone with hardly any tone.
These are not under CC BY-SA.
