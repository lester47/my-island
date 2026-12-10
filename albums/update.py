"""將已核准且放入兩個相簿目錄的圖片索引至靜態網站。"""
from pathlib import Path
import json

root = Path(__file__).resolve().parent
formats = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
albums = {}
for key in ("camp", "market"):
    albums[key] = sorted(p.name for p in (root / key).iterdir()
                         if p.is_file() and not p.is_symlink()
                         and not p.name.startswith(".") and p.suffix.lower() in formats)

data = json.dumps(albums, ensure_ascii=True, indent=2)
(root / "photos.js").write_text("window.albumPhotos = " + data + ";\n", encoding="utf-8")
print("露營", len(albums["camp"]), "張；市集", len(albums["market"]), "張")
