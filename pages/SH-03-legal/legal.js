const icon = (name, size = 18) => {
  const paths = {
    arrow: '<path d="M7 12h10M13 6l6 6-6 6"/>',
    back: '<path d="M10 6l6 6-6 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h5"/>',
    info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    shield: '<path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    warning: '<path d="m12 4 8 15H4z"/><path d="M12 9v4M12 16h.01"/>'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.info}</svg>`;
};

const mark = (size = 28) => `<svg width="${size}" height="${size}" viewBox="8 8 84 84" fill="currentColor" aria-hidden="true"><path d="M86 14H38C24.745 14 14 24.745 14 38S24.745 62 38 62H39.8L49.4 46H38C33.582 46 30 42.418 30 38S33.582 30 38 30H76.4Z"/><path d="M86 14H38C24.745 14 14 24.745 14 38S24.745 62 38 62H39.8L49.4 46H38C33.582 46 30 42.418 30 38S33.582 30 38 30H76.4Z" transform="rotate(180 50 50)"/></svg>`;

const app = document.querySelector('#legal-app');
const params = new URLSearchParams(location.search);
const initialState = ['default', 'ready', 'updated', 'terms', 'privacy', 'saving', 'success', 'error', 'offline'].includes(params.get('state')) ? params.get('state') : 'default';
const journey=window.authJourney;
let offlineDemo=initialState==='offline';
const framed=params.get('authFrame')==='1' && parent!==window;
const directReader=framed && ['terms','privacy'].includes(initialState);
let currentState=initialState,shown=journey.versions(),timer=null;
let updated=initialState==='updated'||journey.context().kind==='updated';

function topbar(title, subtitle = 'إكمال التسجيل', backAction = 'back', autoFocus = false) {
  return `<header class="legal-topbar">
    <button class="legal-icon-button" type="button" data-action="${backAction}" ${autoFocus ? 'data-autofocus' : ''} aria-label="رجوع">${icon('back', 19)}</button>
    <div class="legal-topbar__copy"><strong>${title}</strong><small>${subtitle}</small></div>
    <span class="legal-topbar__mark" aria-hidden="true">${icon('shield', 18)}</span>
  </header>`;
}

function documentRow(type, title, description) {
  return `<button class="legal-document-row" type="button" data-doc="${type}">
    <span class="legal-document-row__icon">${icon('file', 19)}</span>
    <span class="legal-document-row__copy"><strong>${title} <bdi dir="ltr">${shown[type]}</bdi></strong><small>${description}</small></span>
    <span class="legal-document-row__arrow">${icon('chevron', 17)}</span>
  </button>`;
}

function consentHero(state) {
  const updated = state === 'updated';
  const previous=journey.accepted() || {terms:'T-1',privacy:'P-1'};
  const subject=shown.terms===previous.terms?'سياسة الخصوصية':shown.privacy===previous.privacy?'شروط الاستخدام':'شروط الاستخدام وسياسة الخصوصية';
  const copy = updated ? 'راجع تحديث '+subject+' قبل الموافقة من جديد.' : 'قبل ما نكمل، خذ لحظة وراجع كيف نستخدم المنصة وبياناتك.';
  return `<header class="surface-page-hero surface-page-hero--privacy legal-page-hero ${updated ? 'legal-page-hero--updated' : ''}">
    <div class="surface-page-top">
      <button class="surface-top-action" type="button" data-action="back" aria-label="رجوع">${icon('back', 19)}</button>
      <div class="surface-page-brand">${mark(28)}<span>الشروط والخصوصية</span></div>
      <span class="surface-top-action surface-top-action--accent surface-top-action--static" aria-hidden="true">${icon('lock', 18)}</span>
    </div>
    <div class="surface-page-copy"><h1>${updated ? 'في تحديث <em>مهم.</em>' : 'موافقتك <em>واضحة.</em>'}</h1><p>${copy}</p></div>
    <div class="surface-page-context surface-page-context--static legal-page-context"><span class="surface-page-context__icon">${icon(updated ? 'info' : 'lock', 17)}</span><span class="surface-page-context__copy"><small>${updated ? 'تحديث يحتاج موافقتك' : 'بعد الموافقة'}</small><b>${updated?'راجع النسخة الجديدة · ':''}${journey.context().label}</b></span></div>
  </header>`;
}

function consentScreen(state) {
  return `<main class="legal-app__body legal-app__body--consent">
    ${consentHero(state)}
    <div class="legal-app__content">

      <section class="legal-section" aria-labelledby="legal-documents-title">
      <div class="legal-section__head"><h2 id="legal-documents-title">اقرأ قبل المتابعة</h2><span>نسخ المعاينة</span></div>
      <div class="legal-documents">
        ${documentRow('terms', 'شروط الاستخدام', 'القواعد التي تنظّم استخدام Spary والحساب والطلبات')}
        ${documentRow('privacy', 'سياسة الخصوصية', 'كيف نتعامل مع بياناتك وحقوقك على المنصة')}
      </div>
      </section>
      <section class="legal-consent" aria-labelledby="consent-title">
        <div class="legal-consent__head">
          <div class="legal-consent__title">
            <span class="legal-consent__title-icon">${icon('lock', 17)}</span>
            <span class="legal-consent__title-copy"><h2 id="consent-title">موافقتك</h2><small>مطلوبة للمتابعة</small></span>
          </div>
          <span class="legal-consent__status">تأكيد صريح</span>
        </div>
        <label class="legal-check">
          <input type="checkbox" data-consent  aria-describedby="consent-copy">
          <span class="legal-check__box">${icon('check', 15)}</span>
          <span id="consent-copy" class="legal-check__copy"><strong>أوافق على شروط الاستخدام وسياسة الخصوصية.</strong><small>بعد قراءتهما، حدد المربع للمتابعة.</small></span>
        </label>
        <p id="legal-save-note" class="legal-save-note">${icon('lock',15)}تُحفظ نسخة كل وثيقة ووقت موافقتك في هذه المعاينة.</p>
        <p id="legal-feedback" role="alert" hidden></p>
        <button class="legal-submit" type="button" data-action="submit" disabled aria-describedby="legal-save-note">أوافق وأكمل</button>
      </section>
    </div>
  </main>`;
}

function documentScreen(type) {
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'سياسة الخصوصية' : 'شروط الاستخدام';
  const intro = isPrivacy ? 'تعرف على البيانات التي نستخدمها وحقوقك عند استخدام Spary.' : 'تعرف على القواعد الأساسية لاستخدام Spary والحساب والطلبات.';
  const sections = isPrivacy ? [
    ['البيانات التي نستخدمها', 'نستخدم البيانات اللازمة للتحقق من الحساب وتشغيل الوظائف التي تطلبها، وبالقدر الذي يحتاجه دورك داخل المنصة.'],
    ['حقوقك', 'يمكنك طلب تصدير بياناتك أو حذف حسابك وفق الشروط والإجراءات المعتمدة. تبقى بعض سجلات الطلبات مجهولة الهوية لأغراض المحاسبة والنزاعات.'],
    ['متى نطلب الموافقة من جديد؟', 'عند تحديث سياسة الخصوصية، ستظهر هذه الصفحة عند دخولك التالي حتى تراجع النسخة الجديدة وتوافق عليها.']
  ] : [
    ['استخدام المنصة', 'توضح الشروط طريقة استخدام Spary للحساب وتصفح القطع والخدمات والتواصل مع الأطراف الأخرى.'],
    ['الحساب والأدوار', 'يستخدم الحساب رقم موبايل واحدًا، وقد تتوفر أدوار إضافية بعد قبول الإدارة للطلب المرتبط بها.'],
    ['الطلبات والخدمات', 'تظهر تفاصيل الطلب والتواصل حسب الدور والصلاحية. الخدمات المساندة للتواصل المباشر، وليست حجزًا أو دفعًا داخل المنصة.']
  ];
  return `<main class="legal-app__body legal-app__body--document">
    ${topbar(title,'الإصدار '+shown[type], 'back', true)}
    <article class="legal-document-view">
      <span class="legal-document-view__icon">${icon('file', 22)}</span>
      <h1>${title}</h1>
      <p class="legal-document-view__intro">${intro}</p>
      ${sections.map(([heading, copy]) => `<section><h2>${heading}</h2><p>${copy}</p></section>`).join('')}
      <aside class="legal-document-view__note">${icon('info', 16)}<span>هذه نسخة تجريبية للمعاينة.</span></aside>
      <div class="legal-document-view__version"><span>رقم النسخة</span><strong dir="ltr">${shown[type]}</strong></div>
    </article>
    <button class="legal-secondary" type="button" data-action="back">${icon('back', 17)}<span>${directReader?(params.get('from')==='account'?'العودة للحساب':'العودة للدخول'):'رجوع للموافقة'}</span></button>
  </main>`;
}

function successScreen() {
  const saved=journey.accepted();
  return `<main class="legal-app__body legal-app__body--success">
    ${topbar('تم الحفظ', 'الشروط والخصوصية')}
    <section class="legal-success">
      <span class="legal-success__mark">${icon('check',31)}</span>
      <h1>تم حفظ موافقتك</h1>
      <p>شروط الاستخدام <bdi dir="ltr">${shown.terms}</bdi> · سياسة الخصوصية <bdi dir="ltr">${shown.privacy}</bdi></p>
      <small>${new Date(saved.at).toLocaleString('ar-JO-u-nu-latn',{dateStyle:'medium',timeStyle:'short'})}</small>
      <button class="legal-submit" data-action="continue">متابعة إلى ${journey.context().label} ${icon('arrow',17)}</button>
    </section>
  </main>`;
}

function noticeText(text){
  const area=app.querySelector('#legal-feedback');
  if(!area)return;
  area.hidden=!text;
  area.textContent=text;
}

function refreshConsent(){
  const check=app.querySelector('[data-consent]');
  const submit=app.querySelector('[data-action=submit]');
  if(!check||!submit)return;
  const saving=timer!==null;
  submit.disabled=!check.checked || saving || offlineDemo || !navigator.onLine;
  submit.setAttribute('aria-busy',String(saving));
  submit.innerHTML=saving?'<span class="legal-spinner" aria-hidden="true"></span> جارٍ حفظ الموافقة':'أوافق وأكمل '+icon('arrow',17);
  app.dataset.state=saving?'saving':check.checked?'ready':updated?'updated':'default';
}

function render(focus){
  const documentOpen=['terms','privacy'].includes(currentState);
  const success=currentState==='success' && journey.accepted() && !journey.needsConsent();
  if(!success&&!documentOpen)currentState=updated?'updated':'default';
  app.innerHTML=documentOpen?documentScreen(currentState):success?successScreen():consentScreen(currentState);
  app.dataset.state=currentState;
  refreshConsent();
  app.scrollTop=0;
  if(focus)app.querySelector(focus)?.focus({preventScroll:true});
  if(!navigator.onLine || offlineDemo)noticeText('لم تُحفظ الموافقة. تحقّق من الاتصال ثم أعد المحاولة.');
  else if(initialState==='error')noticeText('تعذّر حفظ الموافقة. راجع الوثيقتين وأعد المحاولة.');
}
function stopSave(){
  clearTimeout(timer);
  timer=null;
}
function changed(){
  const latest=journey.versions();
  if(latest.terms===shown.terms&&latest.privacy===shown.privacy)return false;
  stopSave();shown=latest;updated=true;currentState='updated';render();
  noticeText('تغيّرت نسخة الوثائق. راجع النسخة الجديدة وحدّد موافقتك مرة أخرى.');
  return true;
}
function result(accepted){
  stopSave();
  if(framed){
    parent.postMessage({type:'spary:legal-result',accepted,receipt:accepted?journey.accepted():null},location.protocol==='file:'?'*':location.origin);
    return;
  }
  if(params.has('journey')||params.has('returnTo')){
    if(accepted && !params.has('journey') && params.get('persona')!=='guest')journey.finish();else journey.cancel();
    return;
  }
  if(history.length>1)history.back();
  else location.replace('../../index.html');
}
function back(){
  stopSave();
  if(['terms','privacy'].includes(currentState) && !directReader){
    const from=currentState;
    currentState=updated?'updated':'default';
    render('[data-doc="'+from+'"]');
  }else result(false);
}
app.addEventListener('change',e=>{
  if(!e.target.matches('[data-consent]') || changed())return;
  if(!e.target.checked)stopSave();
  if(!offlineDemo && navigator.onLine)noticeText('');
  refreshConsent();
});
app.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button || button.disabled)return;
  if(button.dataset.action==='back')return back();
  if(changed())return;
  if(button.dataset.doc){
    stopSave();currentState=button.dataset.doc;
    render('[data-autofocus]');return;
  }
  if(button.dataset.action==='continue')return result(true);
  if(button.dataset.action!=='submit')return;
  const check=app.querySelector('[data-consent]');
  if(!check?.checked || timer!==null)return;
  if(!navigator.onLine){noticeText('لا يوجد اتصال. لم تُحفظ الموافقة.');return;}
  noticeText('');
  timer=setTimeout(()=>{
    timer=null;
    if(changed())return;
    if(!check.isConnected || !check.checked || !navigator.onLine || !journey.accept(shown)){
      refreshConsent();
      noticeText(check.checked?'تعذّر حفظ موافقتك في هذا التبويب. تحقق من الاتصال والتخزين وأعد المحاولة.':'لم تُحفظ الموافقة.');
      return;
    }
    if(framed || params.has('journey'))return result(true);
    currentState='success';render('[data-action=continue]');
  },650);
  refreshConsent();
});
window.addEventListener('message',e=>{
  if(!framed || e.source!==parent || e.data?.type!=='spary:legal-stale' ||
     location.protocol!=='file:' && e.origin!==location.origin)return;
  stopSave();render();
  noticeText('تعذّر تثبيت الموافقة في جلسة الدخول. ارجع وراجع النسخة المعروضة قبل إعادة المحاولة.');
});
window.addEventListener('pagehide',stopSave);
window.addEventListener('pageshow',e=>{if(e.persisted&&!changed())render();});
window.addEventListener('focus',changed);
window.addEventListener('offline',()=>{stopSave();refreshConsent();noticeText('لا يوجد اتصال. لم تُحفظ الموافقة.');});
window.addEventListener('online',()=>{offlineDemo=false;if(!changed()){refreshConsent();noticeText('عاد الاتصال. راجع اختيارك قبل الحفظ.');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();back();}});
document.addEventListener('spary:rolechange',e=>{
  if(e.detail?.role!==journey.context().persona){stopSave();app.replaceChildren();result(false);}
});
render();
