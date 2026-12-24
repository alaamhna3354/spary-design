'use strict';

// Shared by the customer catalogue and offers. The form holds the draft until submit.
const catalogFilters = (() => {
  const productSorts = [['price','الأرخص أولًا'],['rating','الأعلى تقييمًا'],['near','الأقرب للمحافظة'],['newest','الأحدث']];
  const entries = values => [...new Set(values.filter(Boolean))].map(value => [value,value]);
  function fields(offers) {
    const records = retailCatalog.list().filter(item=>!offers || item.offer);
    const types = [
      ['cond','الحالة',[['new','جديدة'],['used','مستعملة']]],
      ['auth','الأصالة',[['agency','قطعة وكالة'],['trader','قطعة تاجر']]],
      ['origin','بلد المنشأ',entries(records.map(item => item.origin))],
      ['brand','ماركة القطعة',entries(records.map(item => item.brand))],
      ['gov','المحافظة',entries(GOVS)]
    ];
    if (!offers) types.unshift(['offersOnly','العروض',[['1','العروض فقط']]]);
    if (offers) types.push(['tr','التاجر',entries(records.map(item => item.tr)).map(([id]) => [id,TR[id].name])]);
    return types;
  }
  function amount(raw) {
    const value = raw.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15)).replace(/[٫،,]/g,'.');
    if (!value) return '';
    if (!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(value)) return null;
    const [whole,fraction] = value.split('.');
    return String(BigInt(whole || '0')) + (fraction ? '.' + fraction : '');
  }
  function fils(value) {
    const [whole,fraction=''] = value.split('.');
    return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3,'0'));
  }
  function matches(item,filters,store=false) {
    if (filters.offersOnly && !item.offer) return false;
    if (filters.cond && item.cond !== filters.cond) return false;
    if (!store && filters.auth && item.auth !== filters.auth) return false;
    if (filters.origin && item.origin !== filters.origin) return false;
    if (filters.brand && item.brand !== filters.brand) return false;
    if (filters.gov && TR[item.tr].gov !== filters.gov) return false;
    if (!store && filters.tr && item.tr !== filters.tr) return false;
    if (!filters.min && !filters.max) return true;
    const price = BigInt(Math.round(lp(item) * 1000));
    return (!filters.min || price >= fils(filters.min)) && (!filters.max || price <= fils(filters.max));
  }
  function applied(offers) {
    const {min,max} = S.filters;
    const labels = [];
    for (const [key,label,options] of fields(offers)) {
      const option = options.find(([value]) => value === S.filters[key]);
      if (option) labels.push([key,option[1],label]);
    }
    if (min || max) {
      const range = min && max ? '\u2066' + min + ' – ' + max + '\u2069' : min ? 'من ' + min : 'حتى ' + max;
      labels.push(['price',range + ' د.أ','السعر']);
    }
    return labels;
  }
  const clear = '<button type="button" class="catalog-clear" data-action="catalog-clear">مسح الفلاتر</button>';
  function controls(mixedPriority=false) {
    const offers = S.page === 'offers', store = S.page === 'store';
    const selected = store ? [] : applied(offers);
    const items = (offers ? offerSorts : productSorts).map(([id,title]) =>
      `<option value="${id}" ${S.sort===id?'selected':''}>${id==='near'&&!store?'الأقرب':title}</option>`).join('');
    const count = selected.length;
    const storeCount = store && Object.values(S.filters).filter(Boolean).length + (S.productsQuery?1:0) + (S.productsFilter==='car'?1:0) + (S.productsCategory!=='all'?1:0);
    const search = offers ? 'offers-search' : 'products-search';
    const sortId = offers ? 'offer-sort' : 'products-sort';
    const chips = selected.map(([key,text,label])=>
      `<button type="button" data-action="catalog-remove" data-value="${key}" aria-label="إزالة ${label}، ${esc(text)}"><bdi dir="auto">${esc(text)}</bdi>${ic('x',14)}</button>`).join('');
    const hint = mixedPriority?'<span class="products-featured-order" id="featured-order">المميّز أولًا، ثم الفرز</span>':'';
    return `<div class="products-sort-row${store?'':' catalog-controls'}${mixedPriority?' has-featured-order':''}">
      <button type="button" class="products-filter-button" data-action="${search}" ${store?'':'aria-label="البحث باسم القطعة أو رقمها أو السيارة أو الشاسيه"'}>${ic('search',16)}${store?'فلاتر البحث':'بحث'}${storeCount?' · '+storeCount:''}</button>
      ${store?'':`<button type="button" class="products-filter-button" data-action="filters" aria-haspopup="dialog" aria-label="فلاتر، المطبّق ${count}">${count?`<span class="filter-total">${count}</span>`:ic('filter',17)}فلاتر</button>`}
      ${hint}<select id="${sortId}" aria-label="ترتيب ${offers?'العروض':'القطع'}" ${mixedPriority?'aria-describedby="featured-order"':''}>${items}</select>
    </div>${count?`<div class="catalog-applied"><div role="group" aria-label="الفلاتر المطبّقة">${chips}</div>${clear}</div>`:''}`;
  }
  function open() {
    const offers = S.page === 'offers';
    const selects = fields(offers).map(([key,title,options]) => {
      const choices = options.map(([value,text]) =>
        `<option value="${esc(value)}" ${S.filters[key]===value?'selected':''}>${esc(text)}</option>`).join('');
      return `<label class="catalog-field-${key}">${title}<select name="${key}" dir="auto"><option value="">الكل</option>${choices}</select></label>`;
    }).join('');
    const bound = (key,title) => `<label>${title}<input type="text" name="${key}" value="${esc(S.filters[key]||'')}" autocomplete="off" dir="ltr" inputmode="decimal" aria-describedby="filter-error" placeholder="بلا حد"></label>`;
    sheet(offers?'فلاتر العروض':'فلاتر القطع',`<form id="filters-form" class="catalog-form" novalidate>
      <div class="catalog-fields">${selects}</div>
      <fieldset><legend>السعر بعد الخصم (د.أ)</legend><div class="catalog-fields">${bound('min','من')}${bound('max','حتى')}</div></fieldset>
      <p class="form-error" id="filter-error" role="alert" hidden></p>
      <div class="catalog-actions"><button type="submit" class="primary">تطبيق الفلاتر</button><button type="button" class="secondary" data-action="clear-filters">مسح</button><button type="button" class="secondary" data-action="catalog-cancel">إلغاء</button></div>
    </form>`);
    $('#filters-form').addEventListener('input',event=>{
      if(event.target.matches('input')){
        $('#filter-error').hidden=true;
        event.currentTarget.querySelectorAll('[aria-invalid]').forEach(field=>field.removeAttribute('aria-invalid'));
      }
    });
    $('#sheet').scrollTop=0;
  }
  function validate(form) {
    const data = Object.fromEntries(new FormData(form));
    const error = form.querySelector('#filter-error');
    error.hidden=true;
    const fail=(field,text)=>{
      error.textContent=text;
      error.hidden=false;
      form.elements[field].setAttribute('aria-invalid','true');
      form.elements[field].focus();
    };
    for (const key of ['min','max']) {
      form.elements[key].removeAttribute('aria-invalid');
      data[key]=amount(data[key]);
      if (data[key]===null) return fail(key,'أدخل سعرًا غير سالب، بحد أقصى 3 منازل عشرية.');
    }
    if (data.min && data.max && fils(data.min)>fils(data.max)) return fail('max','السعر الأعلى يجب أن يساوي السعر الأدنى أو يزيد عليه.');
    return Object.fromEntries(Object.entries(data).filter(([,value])=>value!==''));
  }
  function update(filters) {
    S.filters=filters;
    paint(true);
    revealCatalogResults();
  }
  function submit(form) {
    const filters=validate(form);
    if (!filters) return;
    closeSheet();
    update(filters);
  }
  function resetDraft() {
    const form=$('#filters-form');
    form.querySelectorAll('input,select').forEach(field=>{field.value='';field.removeAttribute('aria-invalid');});
    form.querySelector('#filter-error').hidden=true;
  }
  function remove(key) {
    const filters={...S.filters};
    if(key==='price'){delete filters.min;delete filters.max;}
    else delete filters[key];
    update(filters);
  }
  function empty() {
    return `<section class="products-empty" role="status"><span class="products-state__icon">${ic('filter',26)}</span><h2>لا نتائج بهذه الفلاتر</h2><p>جرّب تغيير الفلاتر أو مسحها مع الاحتفاظ ببحثك.</p><button class="catalog-clear" type="button" data-action="catalog-edit" aria-haspopup="dialog">تعديل الفلاتر</button></section>`;
  }
  return {open,controls,matches,submit,resetDraft,remove,clear:()=>update({}),empty};
})();
