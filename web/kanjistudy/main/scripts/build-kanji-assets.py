"""Build the local dictionary and KanjiVG subset used by KanjiMichi."""
import gzip
import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
COURSE = ROOT / "data/minna_kanji_eigoban_536_units.json"
KANJIDIC = ROOT / "data/kanjidic2.xml.gz"
KANJIVG_ZIP = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "AppData/Local/Temp/kanjivg-main.zip"
DICT_OUT = ROOT / "data/kanji_dictionary.json"
SVG_DIR = ROOT / "data/kanjivg"

course = json.loads(COURSE.read_text(encoding="utf-8"))
characters = {char for unit in course["units"] for char in unit.get("kanji", [])}
with gzip.open(KANJIDIC, "rb") as source:
    root = ET.parse(source).getroot()

dictionary = {}
for entry in root.findall("character"):
    literal = entry.findtext("literal")
    if literal not in characters:
        continue
    misc = entry.find("misc")
    rm = entry.find("reading_meaning")
    group = rm.find("rmgroup") if rm is not None else None
    readings = group.findall("reading") if group is not None else []
    meanings = [m.text for m in group.findall("meaning") if m.get("m_lang") is None and m.text] if group is not None else []
    on = [r.text for r in readings if r.get("r_type") == "ja_on" and r.text]
    kun = [r.text for r in readings if r.get("r_type") == "ja_kun" and r.text]
    record = {"on_readings": on, "kun_readings": kun, "meanings_en": meanings}
    if misc is not None:
        stroke = misc.findtext("stroke_count")
        grade = misc.findtext("grade")
        jlpt = misc.findtext("jlpt")
        if stroke:
            record["stroke_count"] = int(stroke)
        if grade:
            record["grade"] = int(grade)
        if jlpt:
            record["jlpt"] = int(jlpt)
    dictionary[literal] = record

DICT_OUT.write_text(json.dumps(dictionary, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
SVG_DIR.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(KANJIVG_ZIP) as archive:
    for char in characters:
        filename = f"kanji/{ord(char):05x}.svg"
        try:
            (SVG_DIR / f"{ord(char):05x}.svg").write_bytes(archive.read(filename))
        except KeyError:
            pass
print(f"Dictionary entries: {len(dictionary)}/{len(characters)}; KanjiVG SVG files: {len(list(SVG_DIR.glob('*.svg')))}")
