'use strict';

const carCatalogTerm = item => norm([item.name,...(item.alt||[])].join(' '));

// Use the asset directory of this script, including inside the standalone garage.
const makeMark = (() => {
  const brands = new URL('brands/', document.currentScript.src);
  const render = (make, cls='pick-logo') => {
    const initials = String(make.mono || make.name?.[0] || make.id?.[0] || '—').slice(0,3);
    const file = make.logo || (!make.mono && make.id ? make.id+'.svg' : '');
    const image = /^[a-z0-9_-]+\.svg$/i.test(file)
      ? `<img class="make-symbol" src="${esc(new URL(file,brands).href)}" alt="">` : '';
    return `<span class="${esc(cls)} make-emblem" aria-hidden="true"><em>${esc(initials)}</em>${image}</span>`;
  };
  // Keep the text visible until a bundled logo actually loads. CSS masks
  // are blocked on some file:// previews and cannot signal load failures.
  function ready(event) {
    const image=event.target;
    if(!image.matches?.('img.make-symbol'))return;
    image.parentElement?.classList.toggle('has-symbol',event.type==='load' && image.naturalWidth>0);
  }
  document.addEventListener('load',ready,true);
  document.addEventListener('error',ready,true);
  return render;
})();
