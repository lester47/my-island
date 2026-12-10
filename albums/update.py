"""索引兩本相簿的根目錄與第一層子資料夾。"""
import json
import stat
from pathlib import Path

root = Path(__file__).resolve().parent
formats = {".jpg", ".jpeg", ".png", ".webp", ".avif"}


def visible_mode(path):
    if path.name.startswith("."):
        return 0
    info = path.lstat()
    attrs = getattr(info, "st_file_attributes", 0)
    if attrs & (stat.FILE_ATTRIBUTE_HIDDEN | stat.FILE_ATTRIBUTE_REPARSE_POINT):
        return 0
    return info.st_mode  # lstat 不跟隨符號連結


def image_names(directory):
    return sorted(p.name for p in directory.iterdir()
                  if p.suffix.lower() in formats and stat.S_ISREG(visible_mode(p)))


albums = {}
for key in ("camp", "market"):
    directory = root / key
    files = []
    if stat.S_ISDIR(visible_mode(directory)):
        files.extend(image_names(directory))
        for folder in sorted(directory.iterdir()):
            if stat.S_ISDIR(visible_mode(folder)):
                files.extend(folder.name + "/" + name for name in image_names(folder))
    albums[key] = files

data = json.dumps(albums, ensure_ascii=True, indent=2)
(root / "photos.js").write_text("window.albumPhotos = " + data + ";\n", encoding="utf-8")
print("露營", len(albums["camp"]), "張；市集", len(albums["market"]), "張")
