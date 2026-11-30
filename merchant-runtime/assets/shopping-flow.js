/* Local review state only. No order, payment or role is authorized by this prototype. */
(() => {
  const source = new URL(document.currentScript.src);
  const root = new URL('../', source);
  const params = new URLSearchParams(location.search);
  const context = ['persona', 'account', 'role', 'mode', 'embedded'];
  const scope = () => params.get('persona') || new URLSearchParams(location.hash.slice(1)).get('as') || (params.get('account') === 'dual' ? 'customer-merchant' : 'customer');
  const imported = new Set();
  const validItems = items => Array.isArray(items) ? items.filter(item => Number.isInteger(item?.id) && Number.isInteger(item.qty) && item.qty > 0 && item.qty <= 9999).slice(0,100) : [];
  const normalize = (key, value) => {
    if (key === 'basket') return Array.isArray(value) ? validItems(value) : null;
    if (key === 'order') return value && Array.isArray(value.items) ? {items:validItems(value.items)} : null;
    if (key === 'supply' || key === 'supplyOrder') {
      if (!Array.isArray(value)) return null;
      return value.slice(0,100).filter(group => group && /^[a-zA-Z0-9-]+$/.test(group.id) && Array.isArray(group.items)).map(group => ({
        ...group, items: validItems(group.items).filter(item => Number.isInteger(item.min) && item.min > 0 && Array.isArray(item.tiers) && item.tiers.length && item.tiers.every(tier => Array.isArray(tier) && Number.isInteger(tier[0]) && tier[0] > 0 && Number.isFinite(tier[1]) && tier[1] >= 0)).map(item => ({...item, product:item.product ? {...item.product,pic:/^[a-zA-Z0-9_./-]+$/.test(item.product.pic || '') ? item.product.pic : 'hero-pads.webp'} : undefined}))
      })).filter(group => group.items.length);
    }
    return value;
  };
  const read = (key, fallback = null) => {
    try {
      const storageKey = `spary-flow:${scope()}:${key}`;
      if (!imported.has(storageKey)) {
        imported.add(storageKey);
        if (params.has(key)) { try { sessionStorage.setItem(storageKey,params.get(key)); } catch {} }
      }
      let raw = params.get(key);
      try { raw = sessionStorage.getItem(storageKey) ?? raw; } catch {}
      return normalize(key, JSON.parse(raw)) ?? fallback;
    }
    catch { return fallback; }
  };
  const save = (key, value) => {
    params.set(key, JSON.stringify(value));
    imported.add(`spary-flow:${scope()}:${key}`);
    try { sessionStorage.setItem(`spary-flow:${scope()}:${key}`, JSON.stringify(value)); } catch {}
  };
  const url = (path, extra = {}) => {
    const target = new URL(path, root);
    target.searchParams.set('persona', scope());
    context.forEach(key => { if (params.has(key)) target.searchParams.set(key, params.get(key)); });
    Object.entries(extra).forEach(([key, value]) => { if (value !== undefined && value !== null) target.searchParams.set(key, String(value)); });
    const wholesale = /\/MER-(11|12)-/.test(target.pathname) || target.searchParams.get('role') === 'merchant';
    (wholesale ? ['supply','supplyOrder'] : ['basket','order']).forEach(key => { const value = read(key); if (value !== null) target.searchParams.set(key, JSON.stringify(value)); });
    return target.href;
  };
  const go = (path, extra) => location.assign(url(path, extra));
  const basket = fallback => {
    const value = read('basket', fallback);
    return Array.isArray(value) ? value.filter(item => Number.isInteger(item.id) && Number.isInteger(item.qty) && item.qty > 0 && item.qty <= 9999) : fallback;
  };
  window.SparyShopping = { read, save, url, go, basket };
})();
