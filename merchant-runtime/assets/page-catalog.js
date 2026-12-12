'use strict';

(() => {
  const pages = [
    { id: 'SH-02', title: 'تسجيل الدخول وOTP', path: 'pages/SH-02-auth/index.html' },
    { id: 'SH-03', title: 'الموافقة على الشروط والخصوصية', path: 'pages/SH-03-legal/index.html' },
    { id: 'SH-05', title: 'الحساب والإعدادات', path: 'pages/SH-05-account/index.html' },
    { id: 'SH-06', title: 'العناوين', path: 'pages/SH-06-addresses/index.html' },
    { id: 'SH-07', title: 'الإشعارات وإعدادات القنوات', path: 'pages/SH-07-notifications/index.html' },
    { id: 'CUS-03', title: 'تفاصيل القطعة والعرض', path: 'pages/CUS-03-part-detail/index.html' },
    { id: 'CUS-04', title: 'صفحة العروض', path: 'pages/CUS-04-offers/index.html' },
    { id: 'CUS-05', title: 'السلة متعددة التجار / سلة التوريد', path: 'pages/CUS-05-cart/index.html' },
    { id: 'CUS-06', title: 'إتمام الطلب', path: 'pages/CUS-06-checkout/index.html' },
    { id: 'CUS-07', title: 'انتظار تأكيد التجار / طلباتي', path: 'pages/CUS-07-orders/index.html' },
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
    { id: 'MER-09', title: 'اشتراك وباقة التاجر', path: 'pages/MER-09-merchant-subscription/index.html' },
    { id: 'MER-10', title: 'إدارة عروض القطع', path: 'pages/MER-10-offers/index.html' },
    { id: 'MER-11', title: 'دليل الموردين للتاجر', path: 'pages/MER-11-supplier-market/index.html' },
    { id: 'MER-13', title: 'قطع المورد المحدد', path: 'pages/MER-13-merchant-supplier/index.html?supplier=elite' },
    { id: 'MER-14', title: 'تفاصيل قطعة المورد', path: 'pages/MER-14-merchant-supplier-part/index.html?part=sup-1' },
    { id: 'MER-12', title: 'طلبات التاجر من الموردين', path: 'pages/MER-12-supplier-orders/index.html' },
    { id: 'SUP-01', title: 'طلب صفة مورّد', path: 'pages/SUP-01-supplier-application/index.html' },
    { id: 'SUP-02', title: 'مساحة المورد الرئيسية', path: 'pages/SUP-02-supplier-space/index.html' },
    { id: 'SUP-03', title: 'كتالوج المورد وأسعاره', path: 'pages/SUP-03-supplier-catalog/index.html' },
    { id: 'SUP-04', title: 'طلبات التجار للمورد', path: 'pages/SUP-04-supplier-orders/index.html' },
    { id: 'SUP-05', title: 'اشتراك المورد', path: 'pages/SUP-05-supplier-subscription/index.html' },
    { id: 'PRO-01', title: 'طلب صفة مزود خدمة', path: 'pages/PRO-01-provider-application/index.html' },
    { id: 'PRO-02', title: 'مساحة مزود الخدمة', path: 'pages/PRO-02-provider-space/index.html' },
    { id: 'PRO-03', title: 'إنشاء/تعديل إعلان خدمة', path: 'pages/PRO-03-provider-listing/index.html' },
    { id: 'ADM-05', title: 'إدارة الطلبات والتكاملات', path: 'pages/ADM-05-order-operations/index.html' },
    { id: 'SYS-01', title: 'حالات الصلاحيات والخصوصية', path: 'pages/SYS-01-permissions/index.html' },
    { id: 'SYS-02', title: 'الحالات العامة للتشغيل', path: 'pages/SYS-02-system-states/index.html' }
  ];
  window.SparyPageCatalog = pages;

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
    'customer-provider': 'زبون ومزود خدمة'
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
    const persona = context.persona;
    url.searchParams.set('persona', persona);
    url.searchParams.set('mode', context.mode);
    if (page.id === 'CUS-05') {
      const hasMerchant = ['customer-merchant', 'customer-merchant-supplier'].includes(persona);
      url.searchParams.set('account', hasMerchant ? 'dual' : 'customer');
      url.searchParams.set('role', hasMerchant ? 'customer' : 'customer');
      url.searchParams.set('state', persona === 'guest' ? 'guest' : 'default');
    }
    if (page.id === 'SH-07') {
      const role = ['merchant', 'supplier', 'provider'].includes(context.mode) ? context.mode : 'customer';
      url.searchParams.set('role', role);
      const notificationRoles = (context.capabilities || []).filter(item => ['customer', 'merchant', 'supplier', 'provider'].includes(item));
      if (notificationRoles.length) url.searchParams.set('roles', notificationRoles.join(','));
      if (context.persona) url.searchParams.set('persona', context.persona);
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
    if (page.id === 'MER-02') {
      url.searchParams.set('mode', 'merchant');
    }
    return url.href;
  };

  select.innerHTML = '';
  families.forEach(family => {
    const group = document.createElement('optgroup');
    group.label = familyNames[family] || family;
    pages.filter(page => page.id.startsWith(`${family}-`)).forEach(page => {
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
    status.textContent = `${pages.length} واجهة جاهزة للمراجعة · الشخصية الحالية: ${personaNames[context.persona] || context.persona} · الوضع: ${context.mode}.`;
  };

  select.disabled = false;
  select.addEventListener('change', sync);
  document.addEventListener('spary:rolechange', sync);
  sync();
})();
