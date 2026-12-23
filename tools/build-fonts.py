#!/usr/bin/env python3
"""Rebuild the bundled Noto Serif/Sans SC WOFF2 subsets.

The site ships a WOFF2 subset of each font, not the full multi-megabyte
Noto CJK variable fonts. The character set below keeps:
  - every character used by index.html, styles.css and app.js;
  - printable ASCII;
  - the 3,755 common Hanzi in GB2312 level 1 (rows 16-55); and
  - common punctuation and symbols.

This wider Hanzi coverage means wishes typed by visitors usually stay in the
same designed typeface (including on generated postcards) instead of falling
back to the system Songti / Heiti for missing characters.

Usage (from the repository root):
    python -m pip install fonttools brotli
    python tools/build-fonts.py
    python tools/build-fonts.py --serif-source D:\\fonts\\NotoSerifSC-VF.ttf

The generated files are written to assets/fonts/noel-serif-sc.woff2 and
assets/fonts/noel-sans-sc.woff2. See assets/fonts/OFL.txt for licensing.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE_FILES = ("index.html", "styles.css", "app.js")
GLYPH_LIST = ROOT / ".build" / "glyphs.txt"
OUTPUTS = {
    "serif": ROOT / "assets" / "fonts" / "noel-serif-sc.woff2",
    "sans": ROOT / "assets" / "fonts" / "noel-sans-sc.woff2",
}
EXTRA_PUNCTUATION = (
    "　、。·ˉˇ¨々—～‖…‘’“”〔〕〈〉《》「」『』〖〗【】±×÷∶∧∨∑∏∪∩∈∷√⊥∥∠"
    "⌒⊙∫∮≡≌≈∽∝≠≮≯≤≥∞∵∴♂♀°′″℃＄¤￠￡‰§№☆★○●◎◇◆□■△▲※→←↑↓↔〓"
    "！？，：；（）【】《》"
)


def collect_glyphs() -> str:
    characters: set[str] = set()
    for filename in PAGE_FILES:
        characters.update((ROOT / filename).read_text(encoding="utf-8"))
    characters.update(chr(code) for code in range(32, 127))
    # GB2312 rows 16-55 = level-1 Hanzi, the 3,755 most common characters.
    for high in range(0xB0, 0xD8):
        for low in range(0xA1, 0xFF):
            try:
                characters.add(bytes([high, low]).decode("gb2312"))
            except UnicodeDecodeError:
                pass
    characters.update(EXTRA_PUNCTUATION)
    return "".join(
        sorted(
            character
            for character in characters
            if character.isprintable() and character not in "\r\n\t"
        )
    )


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


def build(source: Path, output: Path, glyph_file: Path) -> None:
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

    glyphs = collect_glyphs()
    GLYPH_LIST.parent.mkdir(parents=True, exist_ok=True)
    GLYPH_LIST.write_text(glyphs, encoding="utf-8")
    print(f"Glyph set: {len(glyphs)} characters -> {GLYPH_LIST.relative_to(ROOT)}")

    for flavor, source in (
        ("serif", arguments.serif_source),
        ("sans", arguments.sans_source),
    ):
        output = OUTPUTS[flavor]
        build(source, output, GLYPH_LIST)
        print(f"Built {output.relative_to(ROOT)} ({output.stat().st_size / 1024:.0f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
