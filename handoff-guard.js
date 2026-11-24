/* Keep unfinished purchase journeys out of the client-facing phase-one review. */
(function () {
  const blockedActions = new Set([
    'cart',
    'orders',
    'order-detail',
    'checkout',
    'cancel-order',
    'confirm-cancel',
    'notifications',
    'addresses',
    'join',
    'merchant-space',
    'supplier-space',
    'provider-space'
  ]);

  document.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]');
    const action = control?.dataset.action;
    if (!blockedActions.has(action)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (action === 'cart') return;
    setTimeout(() => {
      if (typeof toast === 'function') {
        toast('السلة ومراحل الطلب غير مشمولة في هذه المرحلة.');
      }
    }, 0);
  }, true);
})();
