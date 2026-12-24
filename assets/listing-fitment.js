'use strict';

// Fitment belongs to a single listing. Keep unfinished edits separate from the
// selected vehicles so cancellation and a temporary change of mode are lossless.
window.listingFitment = (() => {
  const escText = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const make = id => MAKES.find(m => m.id === id);
  const model = car => make(car.mk)?.models.find(m => m.id === car.md);
  const label = car => [make(car.mk)?.name, model(car)?.name].filter(Boolean).join(' ') || 'سيارة غير محددة';
  const logo = item => item && typeof makeMark === 'function' ? makeMark(item, 'make-mark') : '';
  const top = new Date().getFullYear();
  const available = Array.from({length: top - 1980 + 1}, (_,i) => top - i);
  const used = d => d.condition === 'used';
  const removed = new WeakMap();
  let current;

  function expand(text) {
    const result = new Set();
    for (const group of String(text || '').split(/[،,]/)) {
      const match = group.trim().match(/^(\d{4})(?:\s*[–-]\s*(\d{4}))?$/);
      if (!match) return [];
      const start = +match[1], end = +(match[2] || match[1]);
      if (end < start || end > top || start < 1980) return [];
      for (let n = start; n <= end; n++) result.add(n);
    }
    return [...result].sort((a,b) => a - b);
  }
  function compact(numbers) {
    const groups = [];
    for (const year of [...new Set(numbers)].sort((a,b) => a - b)) {
      const last = groups[groups.length - 1];
      if (last && last[1] + 1 === year) last[1] = year;
      else groups.push([year, year]);
    }
    return groups.map(([a,b]) => a === b ? String(a) : a + '–' + b).join('، ');
  }
  function sync(d) {
    const first = d.fitments[0];
    d.mk = first?.mk || '';
    d.md = first?.md || '';
    d.years = first?.years || '';
  }
  function init(d) {
    if (Array.isArray(d.fitments)) return;
    d.fitments = [];
    if (!d.universal && d.mk && d.md) {
      d.fitments.push({mk:d.mk, md:d.md, years:String(d.years || ''), source:!d.manual && d.reference ? 'catalog' : 'seller'});
    }
    sync(d);
  }
  function valid(d) {
    init(d);
    return !!d.universal || (!d.fitmentEdit && d.fitments.length > 0 && d.fitments.every(row => model(row) && expand(row.years).length));
  }
  function summary(d) {
    init(d);
    const row = d.fitments[0];
    if (d.universal) return 'قطعة عامة';
    if (!row) return 'التوافق غير محدّد';
    const other = d.fitments.length - 1;
    return label(row) + (row.years ? ' · \u2066' + row.years + '\u2069' : '') +
      (other ? ' · ' + (other === 1 ? 'وسيارة أخرى' : 'المجموع ' + d.fitments.length) : '') + (used(d) ? ' · غير مؤكّد' : '');
  }

  function list(edit, query = '') {
    const mk = edit.step === 'mk';
    const source = mk ? MAKES : make(edit.mk)?.models || [];
    const key = typeof partSearch === 'undefined' ? norm : partSearch.normalize;
    const match = key(query);
    return source.filter(m => key(typeof carCatalogTerm === 'function' ? carCatalogTerm(m) : [m.name,...(m.alt || [])].join(' ')).includes(match))
      .map(m => `<button type="button" data-lf="choose-${edit.step}" data-id="${escText(m.id)}" aria-pressed="${edit[edit.step] === m.id}">${mk ? logo(m) : ''}${escText(m.name)}</button>`).join('') || '<p>لا توجد نتائج. جرّب اسمًا آخر.</p>';
  }
  function yearFields(edit) {
    const years = expand(edit.years);
    const select = (field, title) => `<label>${title}<select data-lf-range="${field}"><option value="">السنة</option>
      ${available.map(y => `<option${edit[field] === y ? ' selected' : ''}>${y}</option>`).join('')}</select></label>`;
    const older = edit.older || years.some(y => y < 2008);
    return `<div class="lf-years">
      <b>سنوات التوافق</b>
      <p>اختر السنوات أو أضف نطاقًا. اضغط على سنة محدّدة لاستثنائها.</p>
      <div class="lf-range">${select('from','من')}${select('to','إلى')}
        <button type="button" data-lf="apply-range">إضافة النطاق</button></div>
      <div class="lf-grid">${available.filter(y => older || y >= 2008).map(y =>
        `<button type="button" data-lf="year" data-id="${y}" aria-pressed="${years.includes(y)}">${y}</button>`).join('')}
        ${older ? '' : '<button type="button" data-lf="older">أقدم</button>'}
      </div>
      <div class="lf-choice" aria-live="polite">${years.length ? 'المحدّد <bdi dir="ltr">' + compact(years) + '</bdi>' : 'اختر سنة واحدة على الأقل'}</div>
    </div>`;
  }
  function options(edit) {
    const title = edit.step === 'mk' ? 'الصانع' : 'الموديل';
    return `<input type="search" placeholder="ابحث عن ${title}" aria-label="بحث عن ${title}" autocomplete="off">
      <div class="lf-options">${list(edit)}</div>`;
  }
  function fields(edit, quick) {
    return `<div class="lf-editor">
      <h3>${edit.index < 0 ? 'إضافة سيارة' : 'تعديل التوافق'}</h3>
      <div class="lf-pair">
        <button type="button" data-lf="mk" aria-pressed="${edit.step==='mk'}">${escText(make(edit.mk)?.name || 'الصانع')}</button>
        <button type="button" data-lf="md" aria-pressed="${edit.step==='md'}" ${edit.mk?'':'disabled'}>${escText(model(edit)?.name || 'الموديل')}</button>
      </div>
      ${edit.step === 'years' ? yearFields(edit) : options(edit)}
      <p role="alert" tabindex="-1">${escText(edit.error)}</p>
      ${quick ? '<button type="button" class="lf-primary" data-lf="save-media">اعتماد ومتابعة للوسائط</button>' : ''}
      <div class="lf-pair">${edit.step === 'years' ? `<button type="button" class="${quick ? '' : 'lf-primary'}" data-lf="save">${quick ? 'اعتماد والبقاء هنا' : 'اعتماد السيارة'}</button>` : ''}
        <button type="button" data-lf="cancel">إلغاء</button>
      </div>
    </div>`;
  }
  function card(row, index) {
    return `<div class="lf-car">
      <div class="lf-title">${logo(make(row.mk))}<b>${escText(label(row))}</b></div>
      <div class="lf-meta"><bdi dir="ltr">${escText(row.years) || '—'}</bdi>
        <span>${row.source === 'catalog' ? 'من الكتالوج' : 'تصريح البائع'}</span></div>
      <div class="lf-pair">
        <button type="button" data-lf="edit" data-index="${index}" aria-label="تعديل ${escText(label(row))}">تعديل</button>
        <button type="button" data-lf="remove" data-index="${index}" aria-label="إزالة ${escText(label(row))}">إزالة</button>
      </div>
    </div>`;
  }
  function render(d, rerender, continueToMedia) {
    init(d);
    current = { draft:d, rerender, continueToMedia };
    const general = !!d.universal;
    const edit = d.fitmentEdit;
    const last = removed.get(d)?.at(-1);
    return `<section class="listing-fitment" aria-label="توافق القطعة" dir="rtl">
      <h2>توافق القطعة</h2>
      <div class="lf-pair">
        <button type="button" data-lf="cars" aria-pressed="${!general}">سيارات محدّدة</button>
        <button type="button" data-lf="general" aria-pressed="${general}">قطعة عامة</button>
      </div>
      ${used(d) ? '<p class="lf-notice">توافق المستعمل غير مؤكّد. راجع بيانات القطعة الفعلية.</p>' : ''}
      ${general ? '<p>القطعة غير مخصّصة لموديل بعينه. راجع المقاس والمواصفات قبل النشر.</p>' :
        edit ? fields(edit, edit.step === 'years' && !d.fitments.length && d.manual && typeof continueToMedia === 'function') :
        d.fitments.map(card).join('') +
        (last ? `<button type="button" data-lf="undo">تراجع عن إزالة ${escText(label(last.row))}</button>` : '') +
        (d.fitments.length ? '<button type="button" data-lf="add" class="lf-primary">+ إضافة سيارة أخرى</button>' :
          '<div class="lf-editor"><h3>اختر صانع السيارة</h3>' + options({step:'mk'}) + '</div>')}
    </section>`;
  }

  function refresh(action, id) {
    current.rerender();
    if (current.draft.fitmentEdit?.error) {
      document.querySelector('.listing-fitment [role="alert"]')?.focus();
      return;
    }
    const button = document.querySelector(`.listing-fitment [data-lf="${action}"]${id == null ? '' : '[data-id="' + id + '"]'}`);
    if (!button) return;
    button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest'});
  }
  document.addEventListener('input', event => {
    if (!current || !event.target.matches('.listing-fitment input[type="search"]')) return;
    const results = event.target.parentElement.querySelector('.lf-options');
    results.innerHTML = list(current.draft.fitmentEdit || {step:'mk'},event.target.value);
    results.scrollTop = 0;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.matches('.listing-fitment input[type="search"]')) event.preventDefault();
  });
  document.addEventListener('change', event => {
    if (!current || !event.target.matches('.listing-fitment [data-lf-range]')) return;
    const edit = current.draft.fitmentEdit;
    edit[event.target.dataset.lfRange] = Number(event.target.value);
    edit.error = '';
    event.target.closest('.lf-editor').querySelector('[role="alert"]').textContent = '';
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('.listing-fitment [data-lf]');
    if (!current || !button) return;
    const { lf:action, id, index } = button.dataset;
    const d = current.draft, rows = d.fitments;
    if (action === 'choose-mk' && !d.fitmentEdit) d.fitmentEdit = {index:-1, step:'mk'};
    const edit = d.fitmentEdit;
    if (action === 'general' || action === 'cars') {
      if (d.universal && action === 'cars') {
        d.fitments = d.pausedFitments || [];
        delete d.pausedFitments;
      } else if (!d.universal && action === 'general') {
        d.pausedFitments = rows;
        d.fitments = [];
      }
      d.universal = action === 'general';
      sync(d);
      return refresh(action);
    }
    if (action === 'add' || action === 'edit') {
      const old = rows[index];
      d.fitmentEdit = {mk:old?.mk || '', md:old?.md || '', years:old?.years || '', index:old ? Number(index) : -1, step:old ? 'years' : 'mk'};
      return refresh('mk');
    }
    if (action === 'remove') {
      const history = removed.get(d) || [];
      history.push({ index:Number(index), row:rows.splice(Number(index),1)[0] });
      removed.set(d, history);
      sync(d);
      return refresh('undo');
    }
    if (action === 'undo') {
      const entry = removed.get(d).pop();
      rows.splice(entry.index,0,entry.row);
      sync(d);
      return refresh('add');
    }
    if (!edit) return;
    edit.error = '';
    if (action === 'cancel') {
      delete d.fitmentEdit;
      return refresh(rows.length ? 'add' : 'cars');
    }
    if (action === 'mk' || action === 'md') {
      edit.step = action;
      return refresh(action);
    }
    if (action === 'choose-mk' || action === 'choose-md') {
      const key = action.slice(7);
      if (edit[key] !== id) {
        if (key === 'mk') edit.md = '';
        edit.years = '';
        edit.from = edit.to = 0;
        edit[key] = id;
      }
      edit.step = key === 'mk' ? 'md' : 'years';
      return refresh('md');
    }
    if (action === 'older') {
      edit.older = true;
      return refresh('year',2007);
    }
    const years = new Set(expand(edit.years));
    if (action === 'year') {
      if (years.has(+id)) years.delete(+id);
      else years.add(+id);
      edit.years = compact(years);
      return refresh('year',id);
    }
    if (action === 'apply-range') {
      if (!edit.from || !edit.to || edit.from > edit.to) edit.error = 'اختر سنة البداية ثم سنة النهاية بالترتيب.';
      else {
        for (let year = edit.from; year <= edit.to; year++) years.add(year);
        edit.years = compact(years);
        edit.from = edit.to = 0;
      }
      return refresh('apply-range');
    }
    if (action === 'save' || action === 'save-media') {
      if (edit.from || edit.to) edit.error = 'أضف النطاق أو أفرغ حقليه قبل اعتماد السيارة.';
      else if (!years.size || !model(edit)) edit.error = 'اختر السيارة وسنة واحدة على الأقل.';
      else if (rows.some((r,i) => i !== edit.index && r.mk === edit.mk && r.md === edit.md))
        edit.error = 'السيارة مضافة مسبقًا. عدّل سنواتها من القائمة.';
      if (edit.error) return refresh('save');
      const old = rows[edit.index];
      if (!old || old.mk !== edit.mk || old.md !== edit.md || old.years !== edit.years)
        rows[old ? edit.index : rows.length] = {mk:edit.mk, md:edit.md, years:edit.years, source:'seller'};
      removed.delete(d);
      delete d.fitmentEdit;
      sync(d);
      if (action === 'save-media') return current.continueToMedia();
      return refresh('add');
    }
  });
  return { render, valid, summary };
})();
