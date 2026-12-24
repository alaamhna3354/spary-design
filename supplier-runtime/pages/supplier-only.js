// Keep the public preview inside the supplier journey, including nested notifications.
(() => {
  if (self === top) {
    document.documentElement.hidden = true;
    location.replace('../../../supplier.html');
    return;
  }
  const url = new URL(location.href);
  url.searchParams.set('persona', 'customer-supplier');
  url.searchParams.set('embedded', '1');
  if (url.pathname.includes('/SH-07-notifications/')) {
    url.searchParams.set('role', 'supplier');
    url.searchParams.set('mode', 'supplier');
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);

  // The shared account renderer lives at the public site root.
  document.addEventListener('click', event => {
    if (!event.target.closest('button[data-action="account"]')) return;
    event.stopImmediatePropagation();
    const account = new URL('../../../index.html', location.href);
    account.search = new URLSearchParams({
      screen:'account', frame:'1', embedded:'1', state:'logged',
      persona:'customer-supplier', mode:'supplier', from:'supplier'
    });
    location.assign(account);
  }, true);

  // The app recreates the dock and role picker on each render.
  const blocked = [
    'button[data-role]:not([data-role="supplier"])',
    'button[data-action="shop"]',
    'button[data-action="role-toggle"]', 'button[data-action="role-select"]'
  ].join(',');
  const disable = root => {
    if (root.nodeType !== 1) return;
    if (root.matches(blocked)) root.disabled = true;
    root.querySelectorAll(blocked).forEach(button => button.disabled = true);
  };
  new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(disable);
  }).observe(document.documentElement, {childList:true, subtree:true});
  const style = document.createElement('style');
  style.textContent = `
    .notification-role-switcher__affordance, .notification-role-switcher__hint {display:none}
    button[data-role]:disabled, button[data-action="shop"]:disabled {opacity:.4; cursor:not-allowed}
  `;
  document.head.append(style);
})();
