// Shared pages also load index.html in a frame. Only the outer entry chooses the persona.
(() => {
  const url = new URL(location.href);
  const params = url.searchParams;
  const roles = window.SparyRoleContext;
  if (self === top && params.get('frame') !== '1') {
    const persona = document.documentElement.dataset.entry;
    if (persona === 'guest') roles.logout();
    else roles.login(persona);
    params.set('persona', persona);
    if (persona === 'customer-merchant') {
      params.set('mode', 'merchant');
      if (!params.has('screen')) params.set('screen', 'merchant-space');
    } else if (!params.has('scenario')) {
      // Use the catalogue's built-in, date-safe offers through detail and checkout.
      params.set('scenario', 'active');
    }
    history.replaceState(history.state, '', url);
  }

  const actor = roles.resolve(params.get('persona'));
  const supplier = actor === 'customer-supplier' && params.get('screen') === 'account';
  if (!supplier && actor !== 'customer-merchant') return;
  const mode = supplier ? 'supplier' : 'merchant';
  const otherMode = 'button[data-action="mode"]:not([data-value="' + mode + '"])';
  document.addEventListener('spary:surface', () => {
    document.querySelectorAll(otherMode).forEach(button => button.disabled = true);
  });
  document.addEventListener('click', event => {
    if (event.target.closest(otherMode)) event.stopImmediatePropagation();
  }, true);
  if (!supplier) return;

  const destinations = {
    catalog:'SUP-03-supplier-catalog', offers:'SUP-06-supplier-offers',
    home:'SUP-02-supplier-space', orders:'SUP-04-supplier-orders'
  };
  function navigate(action) {
    const target = new URL('supplier-runtime/pages/' + destinations[action] + '/index.html', location.href);
    target.search = new URLSearchParams({persona:actor, embedded:'1', from:'account'});
    location.assign(target);
  }

  // Account renders the shopping dock by default. Keep the supplier's five destinations.
  document.addEventListener('spary:surface', () => {
    const dock = document.querySelector('#dock');
    if (dock.dir === 'ltr') {
      const labels = {catalog:'Catalog', home:'Supplier', orders:'Orders'};
      for (const [action, label] of Object.entries(labels)) {
        const node = dock.querySelector('[data-action="' + action + '"] .nav-label');
        if (node) node.textContent = label;
      }
    }
    // These controls leave the supplier preview for shopping or another role.
    for (const action of ['cart','join','logout','delete-account']) {
      document.querySelectorAll('button[data-action="' + action + '"]').forEach(button => button.disabled = true);
    }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'logout-all') {
      event.stopImmediatePropagation();
      closeSheet();
    } else if (action === 'back' && button.closest('.account-page-hero')) {
      event.stopImmediatePropagation();
      if (history.length > 1) history.back();
      else navigate('home');
    } else if (action === 'mode' || action === 'orders' || action === 'account-orders' || button.closest('#dock')) {
      event.stopImmediatePropagation();
      if (action === 'mode' && button.dataset.value === 'supplier') navigate('home');
      else if (action === 'account-orders') navigate('orders');
      else if (Object.hasOwn(destinations, action)) navigate(action);
    }
  }, true);
})();
