const titles = {camp:'12/11（五）露營', market:'12/12（六）市集'};
const heading = document.querySelector('h1');
const title = document.title;

function showAlbum() {
  const key = location.hash.slice(1);
  const selected = Object.hasOwn(titles, key);
  document.querySelector('#overview').hidden = selected;
  document.querySelector('#album').hidden = !selected;
  document.querySelector('#back').hidden = !selected;
  heading.textContent = selected ? titles[key] : title;
  document.title = selected ? titles[key] + '｜活動回顧' : title;
  const gallery = document.querySelector('#photos');
  gallery.replaceChildren();
  if (selected) {
    const files = window.albumPhotos?.[key];
    const notice = document.querySelector('#notice');
    notice.hidden = Boolean(files?.length);
    notice.textContent = Array.isArray(files) ? '活動照片整理中' : '相簿索引暫時無法讀取，請重新整理。';
    let previousFolder = '';
    for (const [i,path] of (files || []).entries()) {
      const parts = path.split('/');
      if (parts.length > 2 || parts.some(part => !part || part.startsWith('.') || part.includes('\\'))) continue;
      const folder = parts.length === 2 ? parts[0] : '';
      if (folder && folder !== previousFolder) {
        const label = document.createElement('h2');
        label.textContent = folder;
        gallery.append(label);
      }
      previousFolder = folder;
      const link = document.createElement('a');
      link.href = [key, ...parts].map(encodeURIComponent).join('/');
      const image = document.createElement('img');
      image.src = link.href;
      image.loading = 'lazy';
      image.alt = titles[key] + '活動照片 ' + (i+1);
      link.append(image);
      gallery.append(link);
    }
  }
}
showAlbum();
addEventListener('hashchange', () => { showAlbum(); heading.focus(); });
