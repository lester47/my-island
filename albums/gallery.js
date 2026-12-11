'use strict';
// The only dynamic source is the gallery's anonymous, published-only index.
(() => {
  const origin = 'https://liyu-album-gallery-live.prime-lamp-2695.chatgpt.site';
  const books = ['camp','market'];
  const idPattern = /^[0-9a-f]{32}$/;
  function normalizePublished(raw) {
    if (!raw || typeof raw !== 'object' || !books.every(book => Array.isArray(raw[book]))) throw new Error('Invalid gallery index');
    return Object.fromEntries(books.map(book => {
      const seen = new Set();
      return [book, raw[book].slice(0,500).flatMap(row => {
        if (!row || typeof row.id!=='string' || !idPattern.test(row.id) ||
            row.url !== origin+'/media/'+row.id+'.jpg' || seen.has(row.id) ||
            typeof row.group!=='string' || row.group.length>80) return [];
        seen.add(row.id);
        return [{ href:row.url, folder:row.group }];
      })];
    }));
  }
  async function loadPublished() {
    const timer = new AbortController();
    const stop = setTimeout(() => timer.abort(),8000);
    try {
      const response = await fetch(origin+'/api/public/albums', { credentials:'omit', cache:'no-store', redirect:'error', signal:timer.signal });
      if (!response.ok) throw new Error('Published gallery not available');
      return normalizePublished(await response.json());
    } finally { clearTimeout(stop); }
  }
  if (typeof module==='object'&&module.exports) module.exports={normalizePublished,loadPublished,origin};
  else window.loadLiyuPublishedGallery=loadPublished;
})();
