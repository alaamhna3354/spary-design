'use strict';

// A read-only projection for retail prices. Keep the sample catalogue immutable:
// wholesale products and order history use their own price and identity records.
window.retailCatalog = (() => {
  const params=new URLSearchParams(location.search);
  const demo=params.get('scenario')==='active' && params.getAll('scenario').length===1;
  const ended=params.get('state')==='expired' && ['offers','detail'].includes(params.get('screen'));
  const nextWeek=new Date(listingPricing.today()+'T00:00:00Z');
  nextWeek.setUTCDate(nextWeek.getUTCDate()+7);
  const fixtures=demo ? [
    {id:3,tr:'amana',price:10.125,endsAt:''},
    {id:8,tr:'shamal',price:40.5,endsAt:nextWeek.toISOString().slice(0,10)}
  ] : [];
  function resolve(source) {
    if (!source) return null;
    const item={...source};
    delete item.offer;
    const shared=source.tr==='nash' && merchantListings.shared(source.id);
    if (shared && shared.status!=='published') return null;
    if (shared) item.price=shared.price;
    if (ended && source.id===9 && source.tr==='nash') return {...item,expiredPreview:true};
    const stored=shared && retailOffers.read(item.id,item.tr);
    const demoOffer=fixtures.find(row=>row.id===item.id && row.tr===item.tr);
    const active=stored ? stored.status==='active' && {
      price:stored.price, endsAt:stored.ends, percent:stored.percent,
      publishedAt:stored.updated ? new Date(stored.updated).toISOString() : ''
    } : demoOffer || (!shared && source.offer);
    if (!active || !listingPricing.active(active.endsAt) || !(active.price>0 && active.price<item.price)) return item;
    const saving=Math.round(item.price*1000)-Math.round(active.price*1000);
    item.offer={price:active.price, endsAt:active.endsAt, publishedAt:active.publishedAt||'',
      pct:saving*100/Math.round(item.price*1000), percent:active.percent, saving:saving/1000, example:!!demoOffer};
    return item;
  }
  const list=()=>L.map(resolve).filter(Boolean);
  const find=id=>resolve(L.find(row=>row.id===Number(id)));
  function badge(offer) {
    if (offer.percent) return `خصم <bdi dir="ltr">${Number(offer.percent)}%</bdi>`;
    return `وفّر&nbsp;<bdi dir="ltr">${offer.saving.toFixed(3)}</bdi>&nbsp;د.أ`;
  }

  // Re-evaluate open pages at the local date boundary, and immediately after
  // returning from another preview. Only re-render if public terms changed.
  function watch(refresh) {
    const fingerprint=()=>JSON.stringify(list().map(p=>[p.id,p.price,p.offer?.price,p.offer?.endsAt]));
    let previous=fingerprint(), timer;
    function check() {
      clearTimeout(timer);
      const now=new Date(), midnight=new Date(now);
      midnight.setHours(24,0,0,100);
      timer=setTimeout(check,Math.max(100,midnight-now));
      const latest=fingerprint();
      if (latest===previous) return;
      previous=latest;
      refresh();
    }
    for (const type of ['focus','pageshow','storage']) window.addEventListener(type,check);
    document.addEventListener('visibilitychange',check);
    check();
  }
  return {list,find,badge,demo,watch};
})();
