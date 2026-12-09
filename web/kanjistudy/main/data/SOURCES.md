# Data and engine credits

- `kanji_dictionary.json` is a subset of KANJIDIC2, downloaded from the [EDRDG KANJIDIC2 project](https://www.edrdg.org/wiki/KANJIDIC_Project.html) and generated for the characters in this course. KANJIDIC2 is licensed CC BY-SA 4.0. This subset retains English glosses, Japanese readings, stroke counts, school grades and legacy JLPT tags.
- `kanjivg/` contains unchanged per-character SVGs from [KanjiVG](https://kanjivg.tagaini.net/), copyright Ulrich Apel and contributors, CC BY-SA 3.0. Those source notices are retained in each SVG.
- `../vendor/kanjicanvas/` contains KanjiCanvas by Dominik Klein and Seth Clydesdale, licensed MIT. Its included `ref-patterns.js` supplies the offline recognition patterns. Upstream: https://github.com/asdfjkl/kanjicanvas
- DaKanji model MIT license is not included: the site uses KanjiCanvas pattern recognition instead of DaKanji.

Rebuild dictionary and SVG subset with `py -3 scripts/build-kanji-assets.py [path-to-kanjivg-main.zip]`. The KANJIDIC2 source archive is `data/kanjidic2.xml.gz`.
