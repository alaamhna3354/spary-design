// Standalone for the supply market and both catalogs. Normalize for matching only.
const partSearch = (() => {
  const text = value => String(value ?? '').toLowerCase()
    .replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ').trim().replace(/[٠-٩۰-۹]/g, digit => digit.charCodeAt(0) & 15);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const compact = value => value.replace(/[\s\u2010-\u2015\u2212-]/g, '');

  function matcher(query) {
    const term = text(query);
    const number = compact(term);
    return (oem, fields) => !term ||
      (number !== '' && compact(text(oem)).includes(number)) ||
      fields.some(value => text(value).includes(term));
  }

  // Arabic digits around a dash can reorder even in an LTR input. Override
  // only part codes, never names or the stored search value.
  const isCode = value => /[0-9٠-٩۰-۹]/.test(value) && /^[a-z0-9٠-٩۰-۹\s./_\u2010-\u2015\u2212-]+$/i.test(value);
  function syncDirection(input) {
    input.dir = isCode(input.value) ? 'ltr' : 'rtl';
    input.style.unicodeBidi = input.dir === 'ltr' ? 'bidi-override' : '';
  }
  document.addEventListener('input', ({ target }) => {
    if (target.matches('[data-part-search]')) syncDirection(target);
  });

  function field(id, query, icon, labelClass = id, hint = 'اسم القطعة أو رقمها', label = 'ابحث باسم القطعة أو رقمها') {
    const code = isCode(query);
    return `<label class="${labelClass}" style="padding-inline:10px">${icon}<input id="${id}" type="search" data-part-search dir="${code ? 'ltr' : 'rtl'}" style="text-align:right;${code ? 'unicode-bidi:bidi-override' : ''}" value="${esc(query)}" placeholder="${esc(hint)}" autocomplete="off" aria-label="${esc(label)}"></label>`;
  }

  return { field, matcher, syncDirection, isCode, normalize: text };
})();
