// Arabic summaries for whole-number counters. Quantities and prices stay in their own controls.
window.SparyCount = (() => {
  const plural = new Intl.PluralRules('ar');
  // Singular, nominative dual, oblique dual, plural, singular after 11–99.
  const forms = {
    order: ['طلب', 'طلبان', 'طلبين', 'طلبات', 'طلبًا'],
    store: ['متجر', 'متجران', 'متجرين', 'متاجر', 'متجرًا'],
    supplier: ['مورّد', 'مورّدان', 'مورّدين', 'مورّدين', 'مورّدًا'],
    part: ['قطعة', 'قطعتان', 'قطعتين', 'قطع', 'قطعة'],
    unit: ['وحدة', 'وحدتان', 'وحدتين', 'وحدات', 'وحدة'],
    ad: ['إعلان', 'إعلانان', 'إعلانين', 'إعلانات', 'إعلانًا'],
    role: ['دور', 'دوران', 'دورين', 'أدوار', 'دورًا'],
    unread: ['إشعار غير مقروء', 'إشعاران غير مقروءين', 'إشعارين غير مقروءين', 'إشعارات غير مقروءة', 'إشعارًا غير مقروء'],
    notification: ['إشعار جديد', 'إشعاران جديدان', 'إشعارين جديدين', 'إشعارات جديدة', 'إشعارًا جديدًا']
  };
  const text = (count, kind, grammaticalCase = 'nominative') => {
    const value = Number(count);
    const [one, dual, oblique, few, many] = forms[kind];
    switch (plural.select(value)) {
      case 'one':
        if (kind === 'part' || kind === 'unit') return one + ' واحدة';
        return kind === 'unread' || kind === 'notification' ? one : one + ' واحد';
      case 'two': return grammaticalCase === 'nominative' ? dual : oblique;
      case 'few': return value + ' ' + few;
      case 'many': return value + ' ' + many;
      default: return value + ' ' + one;
    }
  };
  return { text };
})();
