#!/usr/bin/env python3
"""Rebuild the bundled two-tier Noto Serif/Sans SC WOFF2 subsets.

The site ships WOFF2 subsets of Noto Serif SC and Noto Sans SC instead of the
full multi-megabyte CJK variable fonts. Each family is split into two faces:

  * a small BASE face covering every character used by index.html, styles.css
    and app.js, printable ASCII, and common punctuation. Every visitor loads
    only these two small files for the designed page.

  * a COMMON face covering the remaining common Hanzi from GB2312 level 1
    (rows 16-55). Its @font-face rule has a unicode-range containing only
    those characters, so browsers download it on demand only when a visitor
    writes a wish / name / blessing with a character outside the base set.
    Both tiers share the same Noto outlines, so mixed sentences stay in one
    seamless typeface (including exported postcards).

The script also regenerates the @font-face block between the two marker
comments near the top of styles.css, including the exact unicode-range for the
common supplement.

Usage (from the repository root):
    python -m pip install fonttools brotli
    python tools/build-fonts.py
    python tools/build-fonts.py --serif-source D:\\fonts\\NotoSerifSC-VF.ttf

See assets/fonts/OFL.txt for licensing.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE_FILES = ("index.html", "styles.css", "app.js")
STYLESHEET = ROOT / "styles.css"
BUILD_DIR = ROOT / ".build"
MARK_START = "/* ==== generated font-faces:start (run tools/build-fonts.py) ==== */"
MARK_END = "/* ==== generated font-faces:end ==== */"
FONT_DIR = ROOT / "assets" / "fonts"
EXTRA_PUNCTUATION = (
    "　、。·ˉˇ¨々—～‖…‘’“”〔〕〈〉《》「」『』〖〗【】±×÷∶∧∨∑∏∪∩∈∷√⊥∥∠"
    "⌒⊙∫∮≡≌≈∽∝≠≮≯≤≥∞∵∴♂♀°′″℃＄¤￠￡‰§№☆★○●◎◇◆□■△▲※→←↑↓↔〓"
    "！？，：；（）【】《》"
)


def printable(characters: set[str]) -> list[str]:
    return sorted(
        character
        for character in characters
        if character.isprintable() and character not in "\r\n\t"
    )


def collect_character_sets() -> tuple[list[str], list[str]]:
    """Return (base glyphs, common-supplement glyphs), both sorted."""
    page_and_symbols: set[str] = set()
    for filename in PAGE_FILES:
        text = (ROOT / filename).read_text(encoding="utf-8")
        if filename == "styles.css":
            # Do not let generated unicode-range hex values feed back into the
            # base glyph set; only actual visible page copy belongs here.
            start, end = text.find(MARK_START), text.find(MARK_END)
            if start != -1 and end > start:
                text = text[:start] + text[end + len(MARK_END):]
        page_and_symbols.update(text)
    page_and_symbols.update(chr(code) for code in range(32, 127))
    page_and_symbols.update(EXTRA_PUNCTUATION)

    common_hanzi: set[str] = set()
    # GB2312 rows 16-55 = level-1 Hanzi, the 3,755 most common characters.
    for high in range(0xB0, 0xD8):
        for low in range(0xA1, 0xFF):
            try:
                common_hanzi.add(bytes([high, low]).decode("gb2312"))
            except UnicodeDecodeError:
                pass

    base = set(printable(page_and_symbols))
    supplement = sorted(common_hanzi - base)
    return sorted(base), supplement


def unicode_range(characters: list[str]) -> str:
    codepoints = sorted({ord(character) for character in characters})
    ranges: list[str] = []
    start = previous = codepoints[0]
    for point in codepoints[1:]:
        if point == previous + 1:
            previous = point
            continue
        ranges.append(f"U+{start:04X}" if start == previous else f"U+{start:04X}-{previous:04X}")
        start = previous = point
    ranges.append(f"U+{start:04X}" if start == previous else f"U+{start:04X}-{previous:04X}")
    # Wrap the long list over several indented lines so styles.css stays readable.
    lines: list[str] = []
    current = ""
    for item in ranges:
        piece = item + ","
        if current and len(current) + len(piece) > 88:
            lines.append(current)
            current = piece
        else:
            current += (" " if current else "") + piece
    if current:
        lines.append(current)
    return "\n      ".join(lines).rstrip(",")


def font_faces_rules() -> str:
    # Compute directly instead of relying on the already-generated CSS block.
    page_and_symbols: set[str] = set()
    for filename in PAGE_FILES:
        text = (ROOT / filename).read_text(encoding="utf-8")
        if filename == "styles.css":
            start, end = text.find(MARK_START), text.find(MARK_END)
            if start != -1 and end > start:
                text = text[:start] + text[end + len(MARK_END):]
        page_and_symbols.update(text)
    page_and_symbols.update(chr(code) for code in range(32, 127))
    page_and_symbols.update(EXTRA_PUNCTUATION)
    base = set(printable(page_and_symbols))
    supplement = sorted(
        character
        for character in (
            bytes([high, low]).decode("gb2312", errors="ignore")
            for high in range(0xB0, 0xD8)
            for low in range(0xA1, 0xFF)
        )
        if character and character not in base
    )
    common_range = unicode_range(supplement)
    return f"""{MARK_START}
/* Base faces: every glyph used by the page UI, seed wishes and ASCII. */
@font-face {{
  font-family: "Noel Serif SC";
  src: url("assets/fonts/noel-serif-sc.woff2") format("woff2");
  font-style: normal;
  font-weight: 200 900;
  font-display: swap;
}}

@font-face {{
  font-family: "Noel Sans SC";
  src: url("assets/fonts/noel-sans-sc.woff2") format("woff2");
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
}}

/* Common Hanzi supplement: loaded on demand via unicode-range. */
@font-face {{
  font-family: "Noel Serif SC";
  src: url("assets/fonts/noel-serif-sc-common.woff2") format("woff2");
  font-style: normal;
  font-weight: 200 900;
  font-display: swap;
  unicode-range:
      {common_range};
}}

@font-face {{
  font-family: "Noel Sans SC";
  src: url("assets/fonts/noel-sans-sc-common.woff2") format("woff2");
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  unicode-range:
      {common_range};
}}
{MARK_END}"""


def update_stylesheet(rules: str) -> None:
    css = STYLESHEET.read_text(encoding="utf-8")
    start = css.find(MARK_START)
    end = css.find(MARK_END)
    if start == -1 or end == -1 or end < start:
        raise SystemExit(f"Could not find generated font-face markers in {STYLESHEET}")
    end += len(MARK_END)
    STYLESHEET.write_text(css[:start] + rules + css[end:], encoding="utf-8", newline="\n")


def check_dependencies() -> None:
    missing = []
    for module in ("fontTools", "brotli"):
        try:
            __import__(module)
        except ImportError:
            missing.append(module)
    if missing:
        raise SystemExit(
            "Missing Python package(s): "
            + ", ".join(missing)
            + ". Install with: python -m pip install fonttools brotli"
        )


def subset(source: Path, output: Path, glyph_file: Path) -> None:
    if output.exists():
        output.unlink()
    command = [
        sys.executable,
        "-m",
        "fontTools.subset",
        str(source),
        f"--text-file={glyph_file}",
        f"--output-file={output}",
        "--flavor=woff2",
        "--layout-features=*",
        "--no-hinting",
        "--desubroutinize",
    ]
    subprocess.run(command, check=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--serif-source",
        type=Path,
        default=Path(r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"),
        help="Path to the NotoSerifSC-VF.ttf variable font",
    )
    parser.add_argument(
        "--sans-source",
        type=Path,
        default=Path(r"C:\Windows\Fonts\NotoSansSC-VF.ttf"),
        help="Path to the NotoSansSC-VF.ttf variable font",
    )
    arguments = parser.parse_args()
    check_dependencies()
    for source in (arguments.serif_source, arguments.sans_source):
        if not source.is_file():
            parser.error(f"Font source not found: {source}. Pass --serif-source / --sans-source.")

    base, supplement = collect_character_sets()
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    base_file = BUILD_DIR / "glyphs-base.txt"
    supplement_file = BUILD_DIR / "glyphs-common.txt"
    base_file.write_text("".join(base), encoding="utf-8")
    supplement_file.write_text("".join(supplement), encoding="utf-8")
    print(f"Base glyph set: {len(base)} characters -> {base_file.relative_to(ROOT)}")
    print(f"Common-Hanzi supplement: {len(supplement)} characters -> {supplement_file.relative_to(ROOT)}")

    rules = font_faces_rules()
    update_stylesheet(rules)
    print(f"Updated generated @font-face rules and unicode-range in {STYLESHEET.name}")

    jobs = (
        ("base serif", arguments.serif_source, FONT_DIR / "noel-serif-sc.woff2", base_file),
        ("base sans", arguments.sans_source, FONT_DIR / "noel-sans-sc.woff2", base_file),
        ("common serif", arguments.serif_source, FONT_DIR / "noel-serif-sc-common.woff2", supplement_file),
        ("common sans", arguments.sans_source, FONT_DIR / "noel-sans-sc-common.woff2", supplement_file),
    )
    for label, source, output, glyph_file in jobs:
        subset(source, output, glyph_file)
        print(f"Built {label}: {output.relative_to(ROOT)} ({output.stat().st_size / 1024:.0f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
