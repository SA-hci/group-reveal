# איזו קבוצה אני? (group reveal)

Students scan one QR code, type their name (or ID number), and get their group
number and colour on a full screen while their group's song plays.

## Folder
```
index.html        the app (colours are in COLORS near the top of the script)
data.js           hashed lookup table: no names, IDs, phones or emails
songs/            01.mp3 … 20.mp3, one per group
qr/               qr-code.png and qr-poster.html (printable A4)
tools/build.py    rebuilds data.js from the spreadsheet
tools/make_qr.py  rebuilds the QR for a new address
.nojekyll         tells GitHub Pages to serve files as they are
.gitignore        keeps any .xlsx out of the repo
```
The app has no libraries to install. The only outside resource is the Rubik font
from Google Fonts; without it the page falls back to the phone's own font.

## Put it online (GitHub Pages)
1. Upload everything in this folder to the repo. **Never upload the student spreadsheet.**
2. Repo → Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
3. After a minute the page is at `https://USERNAME.github.io/REPO/`.

## Update the groups
Close the spreadsheet in Excel, then from this folder:

    python tools/build.py "C:\...\אלפון סטודנטים תשפז.xlsx"

Upload the new `data.js`.

## New QR code (if the address changes)
    python -m pip install "qrcode[pil]"
    python tools/make_qr.py https://USERNAME.github.io/REPO/

## Check a group without a name
`…/?group=7` shows group 7's screen and lets you play its song.
