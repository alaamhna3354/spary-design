'use strict';

// One active listing editor per page. Files stay on the seller's device.
window.listingMedia = (() => {
  const limit = 5;
  const photos = ['image/jpeg', 'image/png', 'image/webp'];
  const videos = ['video/mp4', 'video/webm'];
  const local = new Map();
  const attach = file => {
    const url = URL.createObjectURL(file);
    local.set(url, file);
    return url;
  };
  const views = new WeakMap();
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const hasCover = draft => {
    const cover = draft.photos?.[0];
    return local.has(cover) || /^data:image\/(png|jpeg|webp);base64,./.test(cover);
  };
  const release = url => { if (local.delete(url)) URL.revokeObjectURL(url); };
  let active;
  function clear(draft) {
    (draft.photos || []).forEach(release);
    release(draft.video);
    draft.photos = [];
    draft.video = '';
    views.delete(draft);
    if (active?.draft === draft) active = null;
  }

  const tool = (action, label, style = '') =>
    `<button type="button" data-lm="${action}" class="${style}">${label}</button>`;
  const upload = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/></svg>';
  function gallery(list, index) {
    if (!list.length) return '';
    const strip = list.map((url, i) => `<button type="button" data-lm="photo-${i}" aria-pressed="${i === index}" aria-label="${i ? 'الصورة ' + (i + 1) : 'صورة الغلاف'}"><img alt="" src="${escape(url)}"></button>`).join('');
    return `<button type="button" class="lm-cover" data-lm="zoom" aria-label="تكبير الصورة المحددة">
        <img src="${escape(list[index])}" alt=""><span>${index ? 'صورة ' + (index + 1) : 'الغلاف'}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>
      </button>
      ${list.length > 1 ? `<div class="lm-strip">${strip}</div>` : ''}
      <div class="lm-tools">
        ${index ? tool('promote', 'تعيين غلاف', 'lm-promote') : ''}
        ${tool('replace', 'استبدال')}${tool('remove', 'حذف', 'lm-delete')}
      </div>`;
  }
  function render(draft, manual, rerender) {
    const view = views.get(draft) || { index: 0, note: '' };
    views.set(draft, view);
    active = { draft, view, rerender };
    const list = draft.photos || [];
    const items = list.filter(url => url && (!url.startsWith('blob:') || local.has(url)));
    const clip = draft.video && local.has(draft.video);
    if (items.length !== list.length || (draft.video && !clip)) {
      view.note = 'انتهت معاينة بعض الملفات المحلية. اخترها من جهازك مجددًا.';
      draft.photos = items;
      if (!clip) draft.video = '';
    }
    view.index = Math.max(0, Math.min(view.index, items.length - 1));
    return `<div class="listing-media" dir="rtl">
      <section aria-label="صور القطعة">
        <header><h2>صور القطعة</h2><span>${items.length} من ${limit}</span></header>
        <p>${manual ? 'صورة الغلاف مطلوبة للنشر اليدوي.' : 'الصور اختيارية لقطعة من الكتالوج.'}</p>
        ${gallery(items, view.index)}
        ${items.length < limit ? tool('add', upload + (items.length ? 'إضافة صور أخرى' : 'اختيار الصور'), 'lm-upload') : ''}
        <input type="file" hidden data-lm-file="add" multiple accept="${photos.join(',')}">
        <input type="file" hidden data-lm-file="replace" accept="${photos.join(',')}">
        <p class="lm-hint"><bdi dir="ltr">JPG, PNG, WebP</bdi> · حتى 10 م.ب للصورة</p>
        ${items.length ? '<p>الصور الجديدة تظهر لك فقط حتى المراجعة.</p>' : ''}
        <div role="alert" data-lm-alert="photo"></div>
      </section>
      <section aria-label="فيديو القطعة">
        <header><h2>فيديو القطعة</h2><span>اختياري</span></header>
        ${clip ? `<video controls playsinline preload="metadata" aria-label="معاينة الفيديو" src="${escape(draft.video)}"></video>
        <div class="lm-tools">${tool('video', 'استبدال الفيديو')}${tool('remove-video', 'حذف الفيديو', 'lm-delete')}</div>` : tool('video', upload + 'اختيار فيديو', 'lm-upload')}
        <input type="file" hidden data-lm-file="video" accept="${videos.join(',')}">
        <p class="lm-hint"><bdi dir="ltr">MP4, WebM</bdi> · حتى 50 م.ب</p>
        <p>الفيديو للمعاينة على جهازك فقط. أعد اختياره بعد إعادة تحميل الصفحة.</p>
        <div role="alert" data-lm-alert="video"></div>
      </section>
      <p role="status">${view.note}</p>
    </div>`;
  }

  async function load(file, video) {
    if (!(video ? videos : photos).includes(file.type) || !file.size || file.size > (video ? 50 : 10) * 1024 * 1024)
      throw Error('تحقّق من نوع الملف وحجمه ثم جرّب مجددًا.');
    const url = URL.createObjectURL(file);
    try {
      if (video) {
        const player = document.createElement('video');
        await new Promise((resolve, reject) => {
          const timer = setTimeout(reject, 10000);
          player.onloadeddata = () => {
            clearTimeout(timer);
            if (player.videoWidth) resolve();
            else reject();
          };
          player.onerror = () => { clearTimeout(timer); reject(); };
          player.muted = true;
          player.src = url;
        });
      } else {
        const image = new Image();
        image.src = url;
        await image.decode();
      }
      local.set(url, file);
      return url;
    } catch {
      URL.revokeObjectURL(url);
      throw Error('تعذّر فتح الملف. اختر ملفًا آخر.');
    }
  }

  function update(ctx, focus, note = '') {
    ctx.view.note = note;
    ctx.rerender();
    document.querySelector(`.listing-media [data-lm="${focus}"]`)?.focus();
  }
  document.addEventListener('change', async event => {
    const input = event.target;
    if (!active || !input.matches('.listing-media [data-lm-file]')) return;
    const files = Array.from(input.files);
    if (!files.length) return;
    input.value = '';
    const ctx = active;
    const { draft, view } = ctx;
    const root = input.closest('.listing-media');
    const action = input.dataset.lmFile;
    const video = action === 'video';
    const alert = root.querySelector(video ? '[data-lm-alert="video"]' : '[data-lm-alert="photo"]');
    const list = draft.photos ||= [];
    if (action === 'add' && list.length + files.length > limit) {
      alert.textContent = 'اختر عددًا أقل من الصور. الحد الأقصى 5 صور للقطعة.';
      return;
    }
    alert.textContent = '';
    const urls = [];
    root.inert = true;
    try {
      for (const file of files) urls.push(await load(file, video));
      if (ctx !== active || !root.isConnected) { urls.forEach(release); return; }
    } catch (error) {
      urls.forEach(release);
      alert.textContent = error.message;
      return;
    } finally { root.inert = false; }
    if (video) {
      release(draft.video);
      draft.video = urls[0];
      update(ctx, 'video');
    } else {
      if (action === 'replace') {
        release(list[view.index]);
        list[view.index] = urls[0];
      } else {
        view.index = list.length;
        list.push(...urls);
      }
      update(ctx, 'zoom');
    }
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('.listing-media [data-lm]');
    if (!button || !active) return;
    const { draft, view } = active;
    const list = draft.photos || [];
    const action = button.dataset.lm;
    if (['add','replace','video'].includes(action)) {
      button.closest('.listing-media').querySelector(`[data-lm-file="${action}"]`).click();
    } else if (action === 'zoom') {
      const modal = document.createElement('dialog');
      modal.className = 'lm-dialog';
      modal.setAttribute('aria-label', 'معاينة الصورة');
      modal.innerHTML = `<img src="${escape(list[view.index])}" alt="صورة القطعة"><button type="button">إغلاق</button>`;
      modal.addEventListener('click', e => { if (e.target.tagName !== 'IMG') modal.close(); });
      modal.onclose = () => modal.remove();
      document.body.append(modal);
      modal.showModal();
    } else if (action.startsWith('photo-')) {
      view.index = Number(action.slice(6));
      update(active, action);
    } else if (action === 'promote') {
      list.unshift(...list.splice(view.index, 1));
      view.index = 0;
      update(active, 'photo-0', 'تم تغيير صورة الغلاف.');
    } else if (action === 'remove') {
      const wasCover = !view.index;
      release(list.splice(view.index, 1)[0]);
      update(active, list.length ? 'zoom' : 'add', wasCover && list.length ? 'أصبحت الصورة التالية هي الغلاف.' : 'حُذفت الصورة.');
    } else if (action === 'remove-video') {
      release(draft.video);
      draft.video = '';
      update(active, 'video', 'حُذف الفيديو.');
    }
  });

  return { render, hasCover, clear, fileFor: url => local.get(url), attach };
})();
