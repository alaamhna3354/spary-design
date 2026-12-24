'use strict';

// One illustrative settlement for both retail and wholesale sales.
window.saleCommission = (() => {
  const breakdown = (wholesale=false) => `<div class="sale-commission__body">
    <p>مثال ${wholesale?'للجملة':'للتجزئة'} بنسبة 5٪ على ثمن القطع المحصّل فقط. تحدّد الإدارة نسبة كل مسار على حدة.</p>
    <dl>
      <div><dt>ثمن القطع</dt><dd>100 د.أ</dd></div>
      <div><dt>التوصيل على ${wholesale?'المورّد':'الزبون'}</dt><dd>7 د.أ</dd></div>
      <div><dt>المحصّل من ${wholesale?'التاجر':'الزبون'}</dt><dd>${wholesale?'100':'107'} د.أ</dd></div>
      <div><dt>عمولة البيع</dt><dd>5 د.أ</dd></div>
    </dl>
    <p>أجرة التوصيل خارج العمولة. إثبات التسليم وحده لا يثبت التحصيل.</p>
    <p><strong>عند الإلغاء قبل التحصيل</strong> تكون العمولة 0 د.أ.</p>
    <p><strong>إذا رُدّ 20 د.أ بعد التحصيل</strong> تبقى العمولة 5 د.أ. يمكنك تقديم شكوى لمراجعتها يدويًا.</p>
  </div>`;
  const example = () => `<details class="sale-commission">
    <summary>كيف تُحسب عمولة البيع؟</summary>${breakdown(!!document.querySelector('#supplier-space-app,#supplier-orders-app'))}
  </details>`;
  return {example,breakdown};
})();
