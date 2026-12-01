# -*- coding: utf-8 -*-
"""Rewrite the site's HSK data for HSK 3.0 (its 2026 syllabus), without the full database.

HSK 3.0 has six levels and an advanced band, 7-9, examined together; here the band is
level 7 (the app shows it as "HSK 7-9"). The lists come from data/raw/hsk_complete.json
(complete-hsk-vocabulary, MIT: its "newest-1" ... "newest-7" tags are HSK 3.0 as in the
2026 syllabus; "new-" is the 2021 HSK 3.0 and "old-" HSK 2.0, both left out).

Writes, in site/data:
  hsk.js        HZ.hsk       {level: [[word, pinyin, meaning], ...]}, most common first
  hskchars.js   HZ.hskChars  {level: [characters new at that level]}, most common first
  c/*.js        each character's "h": the HSK level that first brings it in, as in
                hskchars.js (or null)

Readings and meanings come from the site's own words.js where it has the word, so they
match the rest of the app; the list's own are used for the rest. Afterwards run
  node build/export_charorder.js
  node build/export_wordorder.js
so the learning path and the word order follow the new levels.

Run:  python build/export_hsk3.py
"""

import io
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw", "hsk_complete.json")
OUT = os.path.join(ROOT, "site", "data")
LEVELS = range(1, 8)


def log(*a):
    print(*a, flush=True)


def site_data(name):
    """The JSON value of a site/data file written as `expr=<json>;`."""
    with io.open(os.path.join(OUT, name), encoding="utf-8") as fh:
        text = fh.read()
    return json.loads(text[text.index("=") + 1:].rstrip().rstrip(";"))


def dump(name, expr, obj):
    path = os.path.join(OUT, name)
    body = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("%s=%s;\n" % (expr, body))
    return os.path.getsize(path)


# the pinyin syllables (site/learn.js keeps the list), to space a word's syllables
def _syllables():
    with io.open(os.path.join(ROOT, "site", "learn.js"), encoding="utf-8") as fh:
        m = re.search(r"const SYLLABLES = new Set\(\((.*?)\)\.split", fh.read(), re.S)
    return set(" ".join(re.findall(r"'([^']*)'", m.group(1))).split())


SYLLABLES = _syllables()


def tidy_pinyin(p):
    """The source's pinyin as the site writes it: u: as ü, an erhua r5 as r, and each
    syllable spaced (bù yīhuǐr5 -> bù yī huǐ r, lu:è -> lüè)."""
    p = p.replace("u:", "ü").replace("U:", "Ü")
    p = re.sub(r"r5\b", "r", p)
    return " ".join(_cut(tok) for tok in p.split())


def _cut(tok):
    plain = "".join(c for c in unicodedata.normalize("NFD", tok) if not unicodedata.combining(c))
    plain = unicodedata.normalize("NFC", plain).lower().replace("ü", "v")
    tok = unicodedata.normalize("NFC", tok)
    if len(plain) != len(tok):
        return tok
    best = [[]] + [None] * len(plain)          # fewest syllables that make up the letters
    for i in range(1, len(plain) + 1):
        for j in range(max(0, i - 6), i):
            s = plain[j:i]
            if best[j] is not None and (s in SYLLABLES or (s == "r" and j > 0)) and \
                    (best[i] is None or len(best[j]) + 1 < len(best[i])):
                best[i] = best[j] + [(j, i)]
    if not best[-1]:
        return tok
    return " ".join(tok[a:b] for a, b in best[-1])


def plain_gloss(g, toned=""):
    """The source's meanings start with a capital ("Joke"); the site's don't, but for a name
    (a capitalised reading, Bǐ "Belgium", is one, as in CC-CEDICT)"""
    if toned[:1].isupper():
        return g
    first = g.split(" ", 1)[0].rstrip(";,.")
    if first[:1].isupper() and first[1:].islower() and first not in PROPER:
        return g[0].lower() + g[1:]
    return g


PROPER = set("China Chinese Beijing Shanghai English Mr Mrs Ms Miss Dr Monday Tuesday Wednesday Thursday "
             "Friday Saturday Sunday January February March April May June July August September October "
             "November December Christmas Japan Japanese America American Europe Asia Africa Africa Taiwan "
             "Hong Kong Buddha Buddhism Buddhist Christian Islam Muslim Confucius Confucian Olympic Olympics "
             "Internet I Tang Song Ming Qing Han Spring Mid-Autumn Lantern Dragon Yellow Yangtze Great Russia "
             "Russian France French Germany German Britain British Korea Korean India Indian".split())


def short_gloss(defs, limit=70):
    """As export_static.short_gloss: the first two meanings, on one line."""
    t = "; ".join(d.replace("(bound form) ", "") for d in defs[:2])
    return t if len(t) <= limit else t[:limit - 1].rstrip() + "…"


NOT_A_MEANING = re.compile(r"^((old |euphemistic |archaic )?variant of |CL:|surname |\(Tw\) |also pr\.)")


def keep_meanings(parts):
    """A word's meanings without those that only point elsewhere (variant of 這裡|这里),
    a measure word (CL:個|个) or a surname, unless nothing else is left"""
    real = [m for m in parts if m and not NOT_A_MEANING.match(m)]
    return real or [m for m in parts if m]


_plain = lambda m: re.sub(r"\[[^\]]*\]", "", m).strip().rstrip("…")[:20]
POINTER = re.compile(r"^(?:(?:old |euphemistic )?variant of|abbr\. for) (?:[^|\[ ]*\|)?([^\[ ;,]+)")


def everyday(w, known, words, index, depth=0):
    """(pinyin, meaning) for an HSK word as the site teaches it: a character's main
    reading (index.js); for a longer word, the site's own (words.js) without the meanings
    of a name reading (树林 "woods", not Shù lín, a city in Taiwan), and if words.js has it
    only as a name, its first lowercase reading. A capitalised reading is kept only for a
    word that has no other (中国). A word given only as a variant of another (辞典, of
    词典) takes the other's meaning."""
    if len(w) == 1 and w in index and index[w][2]:
        return index[w][2], "; ".join(keep_meanings(index[w][3].split("; ")))
    e = words.get(w)
    readings = [r for r in (e[2] if e and len(e) > 2 else []) if r and r[0]]
    names = {_plain(m) for r in readings if r[0][:1].isupper() for m in r[1].split("; ")}
    lower = [r for r in readings if not r[0][:1].isupper()]
    have = known.get(w)
    if have and (not have[1][:1].isupper() or not lower):
        toned = have[1]
        parts = [p for p in have[2].split("; ") if p]
        if lower:
            kept = [p for p in parts if _plain(p) not in names]
            # (words.js cuts its glosses at 70 characters: when a name's meaning came off
            # the front, what is left may be cut short, or be nothing; take the reading's own)
            if len(kept) < len(parts) or not kept or kept[-1].endswith("…") and len(kept) < 2:
                same = next((r for r in lower if r[0] == toned), lower[0])
                kept = same[1].split("; ")
            parts = kept
        parts = keep_meanings(parts)
    elif lower:
        toned, parts = lower[0][0], keep_meanings(lower[0][1].split("; "))
    else:
        return None
    m = POINTER.match(parts[0])
    if m and len(parts) == 1 and depth < 2 and m.group(1) != w:
        other = everyday(m.group(1), known, words, index, depth + 1)
        if other:
            return toned, other[1]
    return toned, "; ".join(parts)


def main():
    if not os.path.exists(RAW):
        sys.exit("data/raw/hsk_complete.json is missing: get complete.json from "
                 "https://github.com/drkameleon/complete-hsk-vocabulary")
    with io.open(RAW, encoding="utf-8") as fh:
        data = json.load(fh)

    # the site's dictionary: words.js is in frequency order, most common first
    words = site_data("words.js")
    known = {}
    for rank, row in enumerate(words):
        if row[0] not in known:
            known[row[0]] = (rank, row[2], row[3])
    index = site_data("index.js")

    # each word at its lowest level in the 2026 HSK 3.0
    level_of, entry_of = {}, {}
    for item in data:
        w = item.get("simplified")
        if not w:
            continue
        for tag in item.get("level") or []:
            m = re.match(r"newest-(\d)$", str(tag))
            if m:
                L = int(m.group(1))
                if L < level_of.get(w, 99):
                    level_of[w] = L
                    entry_of[w] = item

    # each reading's meanings (readerwords.js keeps every reading of a word apart)
    with io.open(os.path.join(OUT, "readerwords.js"), encoding="utf-8") as fh:
        text = fh.read()
    readerwords = json.JSONDecoder().raw_decode(text[text.index("=") + 1:])[0]

    hsk = {str(L): [] for L in LEVELS}
    for w, L in level_of.items():
        item = entry_of[w]
        rank = known[w][0] if w in known else 10 ** 6 + (item.get("frequency") or 10 ** 6)
        site = everyday(w, known, readerwords, index)
        if site:
            toned, gloss = site
        else:
            # not in the site's dictionary: the list's own, a lowercase reading first
            forms = item.get("forms") or [{}]
            pin = lambda f: (f.get("transcriptions") or {}).get("pinyin", "")
            form = next((f for f in forms if not pin(f)[:1].isupper()), forms[0])
            toned = tidy_pinyin(pin(form))
            gloss = plain_gloss(short_gloss(keep_meanings(form.get("meanings") or [])), toned)
            m = POINTER.match(gloss)
            other = m and everyday(m.group(1), known, readerwords, index, 1)
            if other:
                gloss = other[1]
        gloss = gloss if len(gloss) <= 70 else gloss[:69].rstrip() + "…"
        hsk[str(L)].append((rank, [w, toned, gloss]))
    for L in hsk:
        hsk[L] = [row for _, row in sorted(hsk[L], key=lambda x: x[0])]
    size = dump("hsk.js", "HZ.hsk", hsk)
    log("hsk.js: %s words (%d bytes)" % ({k: len(v) for k, v in hsk.items()}, size))

    # the characters each level brings in, as export_static does it
    hsk_chars, seen = {}, set()
    for L in LEVELS:
        fresh = []
        for w, _t, _d in hsk[str(L)]:
            for c in w:
                if c in index and c not in seen:
                    seen.add(c)
                    fresh.append(c)
        fresh.sort(key=lambda c: index[c][0] or 99999)
        hsk_chars[str(L)] = fresh
    dump("hskchars.js", "HZ.hskChars", hsk_chars)
    log("hskchars.js: %s characters" % {k: len(v) for k, v in hsk_chars.items()})

    # each character's level, in its payload: the one that first brings it in, so the
    # character page and the lists agree
    first_in = {c: int(L) for L, cs in hsk_chars.items() for c in cs}
    changed = 0
    cdir = os.path.join(OUT, "c")
    for name in sorted(os.listdir(cdir)):
        path = os.path.join(cdir, name)
        with io.open(path, encoding="utf-8") as fh:
            text = fh.read()
        head = text[:text.index("=") + 1]
        chunk = json.loads(text[len(head):].rstrip().rstrip(";"))
        for ch, payload in chunk.items():
            h = first_in.get(ch)
            if payload.get("h") != h:
                payload["h"] = h
                changed += 1
        with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(head + json.dumps(chunk, ensure_ascii=False, separators=(",", ":")) + ";\n")
    log("character payloads: %d HSK levels changed" % changed)


if __name__ == "__main__":
    main()
