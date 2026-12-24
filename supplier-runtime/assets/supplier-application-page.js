'use strict';
(() => {
  const icons = {
    back: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-back"></use></svg>',
    box: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-box"></use></svg>',
    shield: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-shield"></use></svg>',
    file: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-file"></use></svg>',
    check: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-check"></use></svg>',
    alert: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-alert"></use></svg>',
    upload: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-upload"></use></svg>',
    lock: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-lock"></use></svg>',
    clock: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-clock"></use></svg>',
    retry: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-retry"></use></svg>',
    wifi: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-wifi"></use></svg>',
    user: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-user"></use></svg>'
  };
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="supplier-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="supplier-i-box" viewBox="0 0 24 24"><path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5v-8Z"/><path d="M4.5 8.7 12 13l7.5-4.3M12 13v8"/></symbol>
    <symbol id="supplier-i-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></symbol>
    <symbol id="supplier-i-file" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h5"/></symbol>
    <symbol id="supplier-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
    <symbol id="supplier-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="supplier-i-upload" viewBox="0 0 24 24"><path d="M12 16V4M8 8l4-4 4 4M5 14v5h14v-5"/></symbol>
    <symbol id="supplier-i-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
    <symbol id="supplier-i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="supplier-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="supplier-i-wifi" viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/></symbol>
    <symbol id="supplier-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
  </svg>`;

  window.businessApplication('supplier',icons,sprite);
})();
