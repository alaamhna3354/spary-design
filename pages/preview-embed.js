'use strict';

// Detect embedding locally: file:// previews cannot inspect the parent document.
// Run in <head> so the handoff notes never flash inside the review phone.
if (window.self !== window.top || new URLSearchParams(location.search).get('embedded') === '1') {
  document.documentElement.dataset.embeddedPreview = 'true';
}

// Forward review context without reading a cross-origin file:// parent.
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  document.querySelectorAll('iframe[src*="index.html?screen="]').forEach(frame => {
    const target = new URL(frame.getAttribute('src'), location.href);
    let changed = false;
    ['persona','mode','account','role','basket','supply','from'].forEach(key => {
      if (params.has(key) && target.searchParams.get(key) !== params.get(key)) {
        target.searchParams.set(key,params.get(key)); changed = true;
      }
    });
    if (changed) frame.src = target.href;
  });
});
