"""Utility to convert the TXT vocabulary lists into the JSON file
consumed by the mobile app.

Usage:
    python scripts/generate_base_pairs.py
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TXT_DE = ROOT / 'almanca_kelimeler_tum.txt'
TXT_TR = ROOT / 'turkce_kelimeler_tum.txt'
OUTPUT = ROOT / 'data' / 'basePairs.json'


def parse_line(line: str) -> tuple[str, str]:
    line = line.strip()
    if not line:
        return '', ''
    if line.endswith(';'):
        line = line[:-1]
    if ',' in line:
        word, sentence = line.split(',', 1)
    else:
        word, sentence = line, ''
    return word.strip(), sentence.strip()


def load_pairs(path: Path) -> list[dict[str, str]]:
    data: list[dict[str, str]] = []
    text = path.read_text(encoding='utf-8')
    for raw in text.splitlines():
        word, sentence = parse_line(raw)
        if word:
            data.append({'word': word, 'sentence': sentence})
    return data


def main() -> None:
    if not TXT_DE.exists() or not TXT_TR.exists():
        raise SystemExit('TXT kaynak dosyaları bulunamadı.')

    words_de = load_pairs(TXT_DE)
    words_tr = load_pairs(TXT_TR)

    if len(words_de) != len(words_tr):
        raise SystemExit(
            f'Satır sayıları eşleşmiyor: Almanca={len(words_de)} Türkçe={len(words_tr)}'
        )

    output = []
    for idx, (de_item, tr_item) in enumerate(zip(words_de, words_tr), start=0):
        output.append(
            {
                'id': f'base-{idx}',
                'source': 'base',
                'de': de_item,
                'tr': tr_item,
            }
        )

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'JSON güncellendi ({len(output)} kayıt): {OUTPUT}')


if __name__ == '__main__':
    main()
