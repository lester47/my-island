const titles = {camp:'12/11（五）露營', market:'12/12（六）市集'};
const leads = {camp:'竹山的星空、帳篷和營火時光。', market:'五座小島、鯉魚和紙燈下的攤位。'};
const heading = document.querySelector('h1');
const title = document.title;
const lead = document.querySelector('#lead');
const defaultLead = lead.textContent;
const viewer = document.querySelector('#viewer');
const viewerImg = document.querySelector('#viewer-img');
let shown = [];   // 目前相簿可看大圖的照片 {href, alt}
let current = 0;
let opener = null;

// 只接受根層或第一層子資料夾，略過隱藏項目與可疑路徑
function safeParts(path) {
  if (typeof path !== 'string') return null;
  const parts = path.split('/');
  if (parts.length > 2 || parts.some(part => !part || part.startsWith('.') || part.includes('\\'))) return null;
  return parts;
}

function countLabel(files) {
  if (!Array.isArray(files)) return '';
  const n = files.filter(safeParts).length;
  return n ? n + ' 張照片' : '照片整理中';
}

for (const el of document.querySelectorAll('[data-count]')) {
  el.textContent = countLabel(window.albumPhotos?.[el.dataset.count]);
}

function showAlbum() {
  const key = location.hash.slice(1);
  const selected = Object.hasOwn(titles, key);
  document.querySelector('#overview').hidden = selected;
  document.querySelector('#album').hidden = !selected;
  document.querySelector('#back').hidden = !selected;
  heading.textContent = selected ? titles[key] : title;
  lead.textContent = selected ? leads[key] : defaultLead;
  document.title = selected ? titles[key] + '｜活動回顧' : title;
  const gallery = document.querySelector('#photos');
  gallery.replaceChildren();
  shown = [];
  if (!selected) return;
  const banner = document.querySelector('#banner');
  banner.className = 'banner ' + key;
  banner.querySelector('img').src = 'covers/' + key + '.jpg';
  const files = window.albumPhotos?.[key];
  const notice = document.querySelector('#notice');
  const paths = Array.isArray(files) ? files.filter(safeParts) : [];
  notice.hidden = paths.length > 0;
  notice.textContent = Array.isArray(files) ? '活動照片整理中，老師整理好就會放上來。' : '相簿索引暫時無法讀取，請重新整理。';
  let previousFolder = '';
  for (const path of paths) {
    const parts = safeParts(path);
    if (!parts) continue;
    const folder = parts.length === 2 ? parts[0] : '';
    if (folder && folder !== previousFolder) {
      const label = document.createElement('h2');
      label.textContent = folder;
      gallery.append(label);
    }
    previousFolder = folder;
    const index = shown.length;
    const link = document.createElement('a');
    link.className = 'thumb';
    link.href = [key, ...parts].map(encodeURIComponent).join('/');
    const image = document.createElement('img');
    image.src = link.href;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = titles[key] + '活動照片 ' + (index + 1) + (folder ? '（' + folder + '）' : '');
    const hint = document.createElement('span');
    hint.className = 'zoom';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = '看大圖';
    link.append(image, hint);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button || typeof viewer.showModal !== 'function') return;
      event.preventDefault();
      opener = link;
      openViewer(index);
    });
    shown.push({href: link.href, alt: image.alt});
    gallery.append(link);
  }
}

function openViewer(index) {
  current = (index + shown.length) % shown.length;
  const photo = shown[current];
  viewerImg.src = photo.href;
  viewerImg.alt = photo.alt;
  document.querySelector('#viewer-open').href = photo.href;
  document.querySelector('#viewer-pos').textContent = '第 ' + (current + 1) + ' / ' + shown.length + ' 張';
  const single = shown.length < 2;
  document.querySelector('#viewer-prev').hidden = single;
  document.querySelector('#viewer-next').hidden = single;
  if (!viewer.open) viewer.showModal();
}

document.querySelector('#viewer-close').addEventListener('click', () => viewer.close());
document.querySelector('#viewer-prev').addEventListener('click', () => openViewer(current - 1));
document.querySelector('#viewer-next').addEventListener('click', () => openViewer(current + 1));
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') openViewer(current - 1);
  if (event.key === 'ArrowRight') openViewer(current + 1);
});
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => { viewerImg.removeAttribute('src'); opener?.focus(); });

showAlbum();
addEventListener('hashchange', () => { if (viewer.open) viewer.close(); showAlbum(); heading.focus(); });
