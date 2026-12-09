import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}


def value(cell):
    node = cell.find('m:v', NS)
    if node is None:
        node = cell.find('.//m:t', NS)
    return node.text if node is not None and node.text else ''


def rows(book, path):
    root = ET.fromstring(book.read(path))
    result = []
    for row in root.findall('.//m:sheetData/m:row', NS):
        cells = {}
        for cell in row.findall('m:c', NS):
            col = re.match(r'[A-Z]+', cell.attrib['r']).group()
            cells[col] = value(cell)
        result.append(cells)
    return result


def main():
    source = Path(sys.argv[1])
    target = Path(sys.argv[2])
    with zipfile.ZipFile(source) as book:
        grammar_rows = rows(book, 'xl/worksheets/sheet2.xml')
        vocab_rows = rows(book, 'xl/worksheets/sheet3.xml')
        verb_rows = rows(book, 'xl/worksheets/sheet4.xml')

    grammar = []
    for row in grammar_rows:
        if not row.get('A', '').isdigit():
            continue
        grammar.append({'lesson': int(row['A']), 'topic': row.get('B', ''), 'title': row.get('C', ''), 'pattern': row.get('D', ''), 'explanation': row.get('E', ''), 'example_ja': row.get('F', ''), 'meaning_vi': row.get('G', ''), 'source_order': len(grammar) + 1})
    vocabulary = []
    for row in vocab_rows:
        if not row.get('A', '').isdigit():
            continue
        vocabulary.append({'lesson': int(row['A']), 'source_order': int(row['B']) if row.get('B', '').isdigit() else len(vocabulary) + 1, 'lesson_title_source': row.get('C', ''), 'japanese': row.get('D', ''), 'meaning_vi': row.get('E', ''), 'reading': None, 'part_of_speech': None})
    header_index = next((i for i, row in enumerate(verb_rows) if row.get('A') == 'ます形'), None)
    verb_forms = []
    if header_index is not None:
        headers = [verb_rows[header_index].get(chr(65 + i), '') for i in range(9)]
        for row in verb_rows[header_index + 1:]:
            entry = {headers[i]: row.get(chr(65 + i), '') for i in range(9) if headers[i] and row.get(chr(65 + i), '')}
            if entry:
                verb_forms.append(entry)
    lessons = [{'lesson': n, 'book': 'Minna no Nihongo I' if n <= 25 else 'Minna no Nihongo II', 'grammar': [x for x in grammar if x['lesson'] == n], 'vocabulary': [x for x in vocabulary if x['lesson'] == n]} for n in range(1, 51)]
    if len(grammar) != 195 or len(vocabulary) != 1437 or len(lessons) != 50:
        raise SystemExit(f'Validation failed: lessons={len(lessons)} grammar={len(grammar)} vocabulary={len(vocabulary)}')
    payload = {'metadata': {'source': source.name, 'lesson_count': 50, 'grammar_count': len(grammar), 'vocabulary_count': len(vocabulary), 'verb_form_examples': len(verb_forms), 'content_note': 'Imported from the supplied workbook. Reading and part of speech are absent where the source does not provide them.'}, 'lessons': lessons, 'verb_forms': verb_forms}
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Imported {len(lessons)} lessons, {len(vocabulary)} vocabulary rows, {len(grammar)} grammar rows, {len(verb_forms)} verb examples.')


if __name__ == '__main__':
    main()
