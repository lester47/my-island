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
let published = {camp:[],market:[]};
let galleryState = 'loading';

// 只接受根層或第一層子資料夾，略過隱藏項目與可疑路徑
function safeParts(path) {
  if (typeof path !== 'string') return null;
  const parts = path.split('/');
  if (parts.length > 2 || parts.some(part => !part || part.startsWith('.') || part.includes('\\'))) return null;
  return parts;
}

function records(key) {
  const files=window.albumPhotos?.[key];
  const local = Array.isArray(files) ? files.flatMap(path => {
    const parts=safeParts(path);
    return parts ? [{href:[key,...parts].map(encodeURIComponent).join('/'),folder:parts.length===2 ? parts[0] : ''}] : [];
  }) : [];
  return [...local,...published[key]].sort((a,b) => a.folder.localeCompare(b.folder,'zh-Hant-TW'));
}

function renderCounts() {
  for (const el of document.querySelectorAll('[data-count]')) {
    const n=records(el.dataset.count).length;
    el.textContent=n ? n+' 張照片' : galleryState==='loading' ? '照片載入中' : '照片整理中';
  }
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
  const notice = document.querySelector('#notice');
  const photos = records(key);
  notice.hidden = photos.length > 0 && galleryState!=='unavailable';
  notice.textContent = galleryState==='loading' ? '正在讀取活動相簿…' : galleryState==='unavailable' ? '暫時無法讀取最新照片，請稍後重新整理。' : '活動照片整理中，老師整理好就會放上來。';
  let previousFolder = '';
  for (const {href,folder} of photos) {
    if (folder && folder !== previousFolder) {
      const label = document.createElement('h2');
      label.textContent = folder;
      gallery.append(label);
    }
    previousFolder = folder;
    const index = shown.length;
    const link = document.createElement('a');
    link.className = 'thumb';
    link.href = href;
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

renderCounts();
showAlbum();
(async () => {
  try { published=await window.loadLiyuPublishedGallery(); galleryState='ready'; }
  catch (_) { galleryState='unavailable'; }
  renderCounts();
  if (!viewer.open) showAlbum();
  else viewer.addEventListener('close',()=>showAlbum(),{once:true});
})();
addEventListener('hashchange', () => { if (viewer.open) viewer.close(); showAlbum(); heading.focus(); });
