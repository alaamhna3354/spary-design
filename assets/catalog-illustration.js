'use strict';

// Artwork keys identify illustrations only, never vehicle fitment or product identity.
const catalogMedia = (() => {
  const tiles = ['sup-4', 'sup-5', 'sup-6', 'sup-7', 'sup-8', 'sup-9', 'oil-filter', 'sup-11', 'sup-12'];
  const grid = new URL('parts/supply-catalog-grid.png',document.currentScript.src);
  let probe, failed = false;
  const unavailable = () => {
    const message = document.createElement('span');
    message.className = 'catalog-illustration is-unavailable';
    message.textContent = 'الصورة غير متاحة';
    return message;
  };
  document.addEventListener('error', event => {
    if (event.target.matches?.('img[data-catalog-photo]')) event.target.replaceWith(unavailable());
  },true);
  // CSS backgrounds have no error event. Check the same local resource once.
  function checkGrid(){
    if (probe) return;
    probe = new Image();
    probe.onerror = () => {
      failed = true;
      document.querySelectorAll('.catalog-illustration[role="img"]').forEach(node => node.replaceWith(unavailable()));
    };
    probe.src = grid.href;
  }
  return ({illustration,src,listing}, name, detail = false) => {
    // The sample merchant basket also includes drawings from the local parts catalog.
    if (!src && !illustration && listing?.n) {
      const match = L.find(item => item.id === listing.id && item.n === listing.n);
      if (match) src = img(nm(match.n).img,match.bg,match.id);
    }
    if (src) {
      const photo = document.createElement('img');
      photo.setAttribute('data-catalog-photo','');
      photo.alt = detail ? name : '';
      photo.loading = detail ? 'eager' : 'lazy';
      photo.setAttribute('src',src);
      return photo.outerHTML;
    }
    const tile = tiles.indexOf(illustration);
    if (tile < 0 || failed) return unavailable().outerHTML;
    checkGrid();
    const image = document.createElement('span');
    image.className = 'catalog-illustration';
    image.setAttribute('role','img');
    image.setAttribute('aria-label','صورة توضيحية لقطعة ' + name);
    image.style.setProperty('--tile-position', (tile % 3) * 50 + '% ' + Math.floor(tile / 3) * 50 + '%');
    if (detail) image.appendChild(document.createElement('small')).textContent = 'صورة توضيحية';
    return image.outerHTML;
  };
})();
