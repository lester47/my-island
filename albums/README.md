# 活動照片維護

將核准公開的露營照片放入 `albums/camp/`，市集照片放入 `albums/market/`。可放 JPG、JPEG、PNG、WebP 或 AVIF。照片依檔名排序，建議以 001、002 開頭。原圖會原樣公開，請放入已完成必要遮蔽及移除定位資訊的版本。

在 Windows 檔案總管開啟上述任一目錄，在空白處按右鍵 → **新增 → 資料夾**，輸入想顯示的組名，再放入核准照片。直接放在根目錄的照片仍排在最前面，接著依資料夾名稱分組。只顯示有支援圖片的第一層資料夾；更深層、隱藏項目與符號連結均略過。

1. 在專案根目錄執行 `python3 albums/update.py`，Windows 可用 `py albums/update.py`。它會列出兩本的張數並重建 `albums/photos.js`，新增、改名、移除照片皆用同一指令。
2. 開啟 `albums/index.html` 檢查兩本相簿。首頁需要透過 HTTP 預覽。
3. 核准發佈時，在 GitHub Desktop 確認照片與索引同時列入變更，按 **Commit** 與 **Push origin** 到工作分支，再按 **Create Pull Request** 送審。維護者依原流程合併至 Pages 發佈分支後，在 GitHub 的 **Actions → pages build and deployment** 確認完成。

單在 GitHub 網頁上傳圖片不會重建索引。這兩個資料夾屬於網站維護者，訪客只能瀏覽。
