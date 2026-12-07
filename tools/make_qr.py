"""Make the QR code students scan.

Usage:  python tools/make_qr.py https://USERNAME.github.io/REPO/

Writes qr/qr-code.png (for slides / screens) and qr/qr-poster.html (print it, A4).
Needs:  python -m pip install "qrcode[pil]"
"""
import html
import sys
from pathlib import Path

import qrcode
from qrcode.constants import ERROR_CORRECT_M

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "qr"

COLORS = ["#E53935", "#FB8C00", "#FDD835", "#B6D235", "#2E9E48", "#1B5E20", "#13B5A6",
          "#6CCBF5", "#1E63D6", "#1A237E", "#7B1FA2", "#B9A3E3", "#F58BB4", "#D81B60",
          "#7B1E3A", "#6D4C41", "#DCC8A6", "#9E9E9E", "#000000", "#9BE8C9"]


def main(url: str) -> None:
    OUT.mkdir(exist_ok=True)
    qr = qrcode.QRCode(error_correction=ERROR_CORRECT_M, box_size=24, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    qr.make_image(fill_color="black", back_color="white").save(OUT / "qr-code.png")

    dots = "".join(f'<span style="background:{c}"></span>' for c in COLORS)
    (OUT / "qr-poster.html").write_text(f"""<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><title>QR – איזו קבוצה אני?</title>
<style>
  @page {{ size: A4; margin: 0; }}
  body {{ margin: 0; font-family: Rubik, "Segoe UI", Arial, sans-serif; }}
  .page {{ width: 210mm; height: 297mm; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 10mm; text-align: center; }}
  h1 {{ font-size: 30mm; line-height: .95; margin: 0; font-weight: 900; }}
  p {{ font-size: 7mm; margin: 0; color: #333; }}
  img {{ width: 120mm; height: 120mm; image-rendering: pixelated; }}
  .dots {{ display: grid; grid-template-columns: repeat(10, 9mm); gap: 3mm; }}
  .dots span {{ width: 9mm; height: 9mm; border-radius: 50%; display: block;
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
  .url {{ font-size: 4.5mm; color: #777; direction: ltr; }}
</style></head><body><div class="page">
  <div class="dots">{dots}</div>
  <h1>איזו קבוצה<br>אני?</h1>
  <img src="qr-code.png" alt="QR">
  <p>סרקו, כתבו את השם המלא שלכם וגלו את הקבוצה 🎵</p>
  <p class="url">{html.escape(url)}</p>
</div></body></html>
""", encoding="utf-8")
    print("Wrote", OUT / "qr-code.png", "and", OUT / "qr-poster.html")


if __name__ == "__main__":
    if len(sys.argv) != 2 or not sys.argv[1].startswith("https://"):
        sys.exit("Usage: python tools/make_qr.py https://USERNAME.github.io/REPO/")
    main(sys.argv[1])
