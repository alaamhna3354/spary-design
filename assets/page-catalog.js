'use strict';

(() => {
  const pages = [
    { id: 'SH-02', title: 'تسجيل الدخول', path: 'pages/SH-02-auth/index.html' },
    { id: 'SH-03', title: 'الموافقة على الشروط والخصوصية', path: 'pages/SH-03-legal/index.html' },
    { id: 'SH-05', title: 'الحساب والإعدادات', path: 'pages/SH-05-account/index.html' },
    { id: 'SH-06', title: 'العناوين', path: 'pages/SH-06-addresses/index.html' },
    { id: 'SH-07', title: 'الإشعارات وإعدادات القنوات', path: 'pages/SH-07-notifications/index.html' },
    { id: 'SH-08', title: 'سيارتي', path: 'pages/SH-08-my-car/index.html' },
    { id: 'CUS-03', title: 'تفاصيل القطعة والعرض', path: 'pages/CUS-03-part-detail/index.html' },
    { id: 'CUS-04', title: 'صفحة العروض', path: 'pages/CUS-04-offers/index.html' },
    { id: 'CUS-05', title: 'السلة', path: 'pages/CUS-05-cart/index.html' },
    { id: 'CUS-06', title: 'إتمام الطلب', path: 'pages/CUS-06-checkout/index.html' },
    { id: 'CUS-07', title: 'طلباتي', path: 'pages/CUS-07-orders/index.html' },
    { id: 'CUS-08', title: 'اختيار بديل أو إلغاء', path: 'pages/CUS-08-alternative/index.html' },
    { id: 'CUS-10', title: 'إرجاع قطعة واسترداد المبلغ', path: 'pages/CUS-10-returns/index.html' },
    { id: 'CUS-11', title: 'التقييم والشكوى', path: 'pages/CUS-11-feedback/index.html' },
    { id: 'CUS-12', title: 'دليل الخدمات وتفاصيلها', path: 'pages/CUS-12-services/index.html' },
    { id: 'CUS-13', title: 'دليل الفئات', path: 'pages/CUS-13-categories/index.html' },
    { id: 'CUS-14', title: 'كل القطع', path: 'pages/CUS-14-products/index.html' },
    { id: 'MER-01', title: 'طلب صفة تاجر', path: 'pages/MER-01-merchant-application/index.html' },
    { id: 'MER-02', title: 'مساحة التاجر الرئيسية', path: 'pages/MER-02-merchant-space/index.html' },
    { id: 'MER-03', title: 'واجهة المتجر للزبون', path: 'pages/MER-03-merchant-public-store/index.html' },
    { id: 'MER-04', title: 'قائمة القطع وإدارتها', path: 'pages/MER-04-merchant-parts/index.html' },
    { id: 'MER-05', title: 'إضافة وتعديل قطعة', path: 'pages/MER-05-merchant-part/index.html' },
    { id: 'MER-06', title: 'طلب اسم قطعة جديد', path: 'pages/MER-06-part-name-request/index.html' },
    { id: 'MER-07', title: 'طلبات الزبائن للتاجر', path: 'pages/MER-07-merchant-orders/index.html' },
    { id: 'MER-08', title: 'إعدادات التوصيل المجاني', path: 'pages/MER-08-free-delivery/index.html' },
    { id: 'MER-09', title: 'أرشيف اشتراك التاجر', path: 'pages/MER-09-merchant-subscription/index.html' },
    { id: 'MER-10', title: 'إدارة عروض القطع', path: 'pages/MER-10-offers/index.html' },
    { id: 'MER-11', title: 'دليل الموردين للتاجر', path: 'pages/MER-11-supplier-market/index.html' },
    { id: 'MER-13', title: 'قطع المورد المحدد', path: 'pages/MER-13-merchant-supplier/index.html?supplier=elite' },
    { id: 'MER-14', title: 'تفاصيل قطعة المورد', path: 'pages/MER-14-merchant-supplier-part/index.html?part=sup-1' },
    { id: 'MER-12', title: 'طلبات التاجر من الموردين', path: 'pages/MER-12-supplier-orders/index.html' },
    { id: 'SUP-01', title: 'طلب صفة مورّد', path: 'pages/SUP-01-supplier-application/index.html' },
    { id: 'SUP-02', title: 'مساحة المورد الرئيسية', path: 'pages/SUP-02-supplier-space/index.html' },
    { id: 'SUP-03', title: 'كتالوج المورد وأسعاره', path: 'pages/SUP-03-supplier-catalog/index.html' },
    { id: 'SUP-04', title: 'طلبات التجار للمورد', path: 'pages/SUP-04-supplier-orders/index.html' },
    { id: 'SUP-05', title: 'أرشيف اشتراك المورّد', path: 'pages/SUP-05-supplier-subscription/index.html' },
    { id: 'SUP-06', title: 'أسعار المورّد وعروضه', path: 'pages/SUP-06-supplier-offers/index.html' },
    { id: 'PRO-01', title: 'طلب صفة مزود خدمة', path: 'pages/PRO-01-provider-application/index.html' },
    { id: 'PRO-02', title: 'مساحة مزود الخدمة', path: 'pages/PRO-02-provider-space/index.html' },
    { id: 'PRO-03', title: 'إنشاء/تعديل إعلان خدمة', path: 'pages/PRO-03-provider-listing/index.html' },
    { id: 'ADM-05', title: 'إدارة الطلبات والتكاملات', path: 'pages/ADM-05-order-operations/index.html' },
    { id: 'SYS-01', title: 'حالات الصلاحيات والخصوصية', path: 'pages/SYS-01-permissions/index.html' },
    { id: 'SYS-02', title: 'الحالات العامة للتشغيل', path: 'pages/SYS-02-system-states/index.html' }
  ];
  window.SparyPageCatalog = pages;

  if (framePreview) return;
  const select = document.querySelector('#page-catalog-select');
  const link = document.querySelector('#page-catalog-open');
  const status = document.querySelector('#page-catalog-status');
  if (!select || !link || !status) return;

  const familyNames = {
    SH: 'الأساس المشترك',
    CUS: 'تجربة الزبون',
    MER: 'التاجر',
    SUP: 'المورد',
    PRO: 'مزود الخدمة',
    ADM: 'الإدارة',
    SYS: 'حالات النظام'
  };
  const personaNames = {
    guest: 'ضيف',
    customer: 'زبون',
    'customer-merchant': 'زبون عنده متجر',
    'customer-merchant-supplier': 'زبون عنده متجر ومورد',
    'customer-supplier': 'زبون ومورد',
    'customer-provider': 'زبون ومزود خدمة',
    'customer-merchant-provider':'زبون وتاجر ومزود خدمة',
    'customer-merchant-supplier-provider':'زبون وتاجر ومورّد ومزود خدمة'
  };
  const families = [...new Set(pages.map(page => page.id.split('-')[0]))];

  const activeContext = () => {
    const live = window.sparyReviewContext?.();
    if (live) return live;
    const persona = new URLSearchParams(location.hash.slice(1)).get('as') || 'guest';
    return { persona, mode: window.SparyRoleContext?.modeFor(persona)?.id || 'guest' };
  };
  const hrefFor = page => {
    const url = new URL(page.path, location.href);
    url.searchParams.set('from', 'root-review');
    const context = activeContext();
    const persona = window.SparyRoleContext.resolve(context.persona);
    url.searchParams.set('persona', persona);
    url.searchParams.set('mode', context.mode);
    if (page.id==='MER-05')url.searchParams.set('mode','add');
    if (page.id==='MER-08') {
      const source=new URLSearchParams(location.search);
      if (window.SparyRoleContext.has(persona,'merchant')) url.searchParams.set('mode','merchant');
      if (['guest','permission','denied','pending','unauthorized','locked','blocked','suspended','rejected'].includes(source.get('state')) ||
          ['state','role','currency','persona','as','account','merchant','mode'].some(k=>source.getAll(k).length>1) ||
          source.has('merchant') && source.get('merchant')!=='nash' ||
          source.has('currency') && source.get('currency')!=='JOD' ||
          source.has('role') && source.get('role')!=='merchant' ||
          source.get('as')==='customer' || source.get('account')==='customer') url.searchParams.set('state','permission');
    }
    if (['MER-11','MER-12','MER-13','MER-14'].includes(page.id) && window.SparyRoleContext.has(persona,'merchant')) {
      url.searchParams.set('mode','merchant');
    }
    if (['MER-02','MER-04','MER-11','MER-12','MER-13','MER-14','CUS-05'].includes(page.id)) {
      const source=new URLSearchParams(location.search);
      const invalid=['specialty','persona','mode','role','state','as','account'].some(key=>source.getAll(key).length>1);
      if (invalid || ['guest','permission','denied','pending','unauthorized','locked'].includes(source.get('state')) ||
          source.get('account')==='customer' || source.get('as')==='customer') {
        if(page.id==='CUS-05')url.searchParams.set('specialty','none');
        else url.searchParams.set('state','permission');
      }
      if (!invalid && source.has('specialty'))url.searchParams.set('specialty',source.get('specialty'));
      if (source.get('state')==='no-specialty')url.searchParams.set('specialty','none');
      if (source.getAll('scenario').length===1 && (['active','tiers'].includes(source.get('scenario')) ||
          ['CUS-05','MER-12'].includes(page.id) && ['price','gift','missing','blocked','lost','validation'].includes(source.get('scenario'))))
        url.searchParams.set('scenario',source.get('scenario'));
    }
    if (['SH-06','CUS-06','CUS-07','CUS-08','CUS-10','CUS-11'].includes(page.id)) {
      const query=new URLSearchParams(location.search);
      url.searchParams.set('role','customer');
      url.searchParams.set('mode','customer');
      if(persona==='guest' || query.get('state')==='guest')url.searchParams.set('state','guest');
      if(query.getAll('scenario').length===1 && ['active','price','shipping','missing','lost'].includes(query.get('scenario')))url.searchParams.set('scenario',query.get('scenario'));
    }
    if (['CUS-07','CUS-08','CUS-10','CUS-11'].includes(page.id)) {
      const query=new URLSearchParams(location.search);
      if(['permission','denied','unauthorized','locked','blocked'].includes(query.get('state')) ||
         ['state','persona','role','mode','scenario'].some(key=>query.getAll(key).length>1))
        url.searchParams.set('state','permission');
      if(page.id==='CUS-07' && !url.searchParams.has('state') &&
         ['confirmed','sent','shipping','failed','refused','delivered','collected','cancelled','part-cancelled','cancel-sync'].includes(query.get('state')))
        url.searchParams.set('state',query.get('state'));
      if(['CUS-10','CUS-11'].includes(page.id) && !url.searchParams.has('state') &&
         ['delivered','collected','failed','refused','not-eligible','offline'].includes(query.get('state')))
        url.searchParams.set('state',query.get('state'));
      for(const field of ['order','ref','example',...(page.id!=='CUS-07'?['line']:[]),...(page.id==='CUS-11'?['tab','ticket']:[])])
        query.getAll(field).forEach(value=>url.searchParams.append(field,value));
    }
    if (page.id==='MER-07') {
      const query=new URLSearchParams(location.search);
      if (window.SparyRoleContext.has(persona,'merchant')) url.searchParams.set('mode','merchant');
      for(const field of ['example','ref','order','merchant'])query.getAll(field).forEach(value=>url.searchParams.append(field,value));
      if(['guest','permission','denied','locked','pending','unauthorized','blocked','failed','refused','delivered','collected'].includes(query.get('state')))
        url.searchParams.set('state',query.get('state'));
      if(['persona','state','role','mode','account'].some(key=>query.getAll(key).length>1))url.searchParams.set('state','permission');
    }
    const sourceAuth=new URLSearchParams(location.search);
    if (['CUS-04','MER-07'].includes(page.id)) {
      const empty=page.id==='CUS-04' && sourceAuth.getAll('state').length===1 && sourceAuth.get('state')==='empty';
      if (empty) url.searchParams.set('state','empty');
      else if (sourceAuth.getAll('scenario').length===1 && sourceAuth.get('scenario')==='active')
        url.searchParams.set('scenario','active');
    }
    if (['MER-02','MER-07'].includes(page.id) && sourceAuth.getAll('lang').length===1 &&
        ['ar','en'].includes(sourceAuth.get('lang'))) url.searchParams.set('lang',sourceAuth.get('lang'));
    if(page.id==='CUS-12'){
      for(const field of ['gov','type','area'])if(sourceAuth.getAll(field).length===1)url.searchParams.set(field,sourceAuth.get(field));
      if(['loading','error','offline','empty'].includes(sourceAuth.get('state')))url.searchParams.set('state',sourceAuth.get('state'));
    }
    if(['MER-01','SUP-01','SUP-02','SUP-03','SUP-04','SUP-06'].includes(page.id)){
      if(sourceAuth.get('state')==='no-specialty')url.searchParams.set('specialty','none');
      else if(sourceAuth.has('specialty'))url.searchParams.set('specialty',sourceAuth.getAll('specialty').length===1?sourceAuth.get('specialty'):'invalid');
    }
    if(['SH-02','SH-03','SH-05','SH-06','SH-07','SH-08','CUS-03','CUS-05','CUS-06','CUS-07','CUS-08','CUS-10','CUS-11','MER-01','SUP-01','PRO-01'].includes(page.id)){
      for(const field of ['kind','terms','privacy'])if(sourceAuth.getAll(field).length===1)url.searchParams.set(field,sourceAuth.get(field));
      if(['SH-02','SH-03'].includes(page.id) && sourceAuth.getAll('returnTo').length===1)
        url.searchParams.set('returnTo',sourceAuth.get('returnTo'));
      if(page.id==='SH-03' && ['updated','terms','privacy','offline','error'].includes(sourceAuth.get('state')))
        url.searchParams.set('state',sourceAuth.get('state'));
      if(['SH-07','SH-08','PRO-01','MER-01','SUP-01'].includes(page.id) && (persona==='guest'||sourceAuth.get('state')==='guest'))
        url.searchParams.set('state','guest');
    }
    if (page.id === 'CUS-03'){
      if(!sourceAuth.has('item')&&!sourceAuth.has('store'))url.searchParams.set('item','13');
      for(const field of ['item','store'])sourceAuth.getAll(field).forEach(value=>url.searchParams.append(field,value));
    }
    if (page.id === 'CUS-05') {
      const hasMerchant = window.SparyRoleContext.has(persona,'merchant');
      url.searchParams.set('account', hasMerchant ? 'dual' : 'customer');
      url.searchParams.set('role', hasMerchant ? 'customer' : 'customer');
      url.searchParams.set('state', persona === 'guest' ? 'guest' : 'default');
    }
    if (page.id === 'SH-07') {
      for (const key of ['state','scenario','lang']) if(sourceAuth.getAll(key).length===1)url.searchParams.set(key,sourceAuth.get(key));
      if(persona==='guest')url.searchParams.set('state','guest');
      const role = ['merchant', 'supplier', 'provider'].includes(context.mode) ? context.mode : 'customer';
      url.searchParams.set('role', role);
      const notificationRoles = (context.capabilities || []).filter(item => ['customer', 'merchant', 'supplier', 'provider'].includes(item));
      if (notificationRoles.length) url.searchParams.set('roles', notificationRoles.join(','));
    }
    if (['SUP-02','SUP-03','SUP-04','SUP-05','SUP-06'].includes(page.id)) {
      const source=new URLSearchParams(location.search);
      const allowed=window.SparyRoleContext.has(persona,'supplier');
      if (allowed) url.searchParams.set('mode','supplier');
      for(const key of ['supplier','scenario']) if(source.has(key))url.searchParams.set(key,source.get(key));
      if (!allowed || ['supplier','persona','mode','role','scenario','state','as','account'].some(key=>source.getAll(key).length>1) ||
          ['permission','guest','denied','unauthorized','locked','suspended','pending'].includes(source.get('state')) ||
          source.get('as')==='customer'||source.get('account')==='customer'||source.has('role')&&source.get('role')!=='supplier')
        url.searchParams.set('state','permission');
    }
    if (page.id === 'SUP-02') {
      url.searchParams.set('roles', window.SparyRoleContext?.roleSetFor(persona, 'supplier') || 'supplier');
      url.searchParams.set('mode', 'supplier');
      url.searchParams.delete('as');
    }
    if (page.id === 'PRO-02') {
      url.searchParams.set('roles', window.SparyRoleContext?.roleSetFor(persona, 'provider') || 'provider');
      url.searchParams.set('mode', 'provider');
      url.searchParams.delete('as');
    }
    if (/^MER-(02|04|0[6-9]|1\d)$/.test(page.id))url.searchParams.set('mode','merchant');
    if(page.id==='PRO-03')url.searchParams.set('mode','provider');
    if(/^(MER-(02|0[4-9]|1\d)|SUP-0[2-6]|PRO-0[23])$/.test(page.id) &&
       (['permission','guest','denied','unauthorized','locked','suspended','pending','rejected','blocked'].includes(sourceAuth.get('state'))||
        ['state','persona','role','mode','as','account'].some(k=>sourceAuth.getAll(k).length>1)))url.searchParams.set('state','permission');
    if(page.id==='SYS-01'||page.id==='SYS-02'||page.id==='SH-05'){
      const settings=page.id==='SH-05'?['state','rejected','exportState','orderState','lang']:['rejected','retry','state'];
      for(const field of settings)if(sourceAuth.getAll(field).length===1)url.searchParams.set(field,sourceAuth.get(field));
    }
    return url.href;
  };

  const archive = ['MER-09','SUP-05'];
  window.sparyCatalogHref = hrefFor;
  select.innerHTML = '';
  [...families,'archive'].forEach(family => {
    const group = document.createElement('optgroup');
    group.label = familyNames[family] || 'أرشيف الباقات · خارج النسخة الحالية';
    pages.filter(page => archive.includes(page.id) ? family==='archive' : page.id.startsWith(`${family}-`)).forEach(page => {
      const option = document.createElement('option');
      option.value = page.path;
      option.textContent = `${page.id} · ${page.title}`;
      group.append(option);
    });
    select.append(group);
  });

  const sync = () => {
    const page = pages.find(item => item.path === select.value) || pages[0];
    link.href = hrefFor(page);
    const context = activeContext();
    const required = /^MER-(02|0[4-9]|1[0-4])$/.test(page.id) ? 'merchant' :
      /^SUP-0[2-6]$/.test(page.id) ? 'supplier' : /^PRO-0[23]$/.test(page.id) ? 'provider' : '';
    const need = {merchant:'تاجر', supplier:'مورّد', provider:'مزوّد خدمة'};
    const hint = required && !context.capabilities.includes(required) ? ' · تحتاج صفة ' + need[required] :
      page.id==='ADM-05' ? ' · مثال إداري مستقل' : '';
    status.textContent = (archive.includes(page.id) ? 'أرشيف خارج المسار الحالي' : personaNames[context.persona]) + hint;
  };

  select.disabled = false;
  select.addEventListener('change', sync);
  document.addEventListener('spary:rolechange', sync);
  sync();
})();
