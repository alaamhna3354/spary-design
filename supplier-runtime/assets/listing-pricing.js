'use strict';

// Plain pricing rules shared by the listing, quantity picker, cart and bulk review.
window.listingPricing = (() => {
  const currencies=new Map([['JOD',{precision:3,roundAt:'unit'}]]);
  function configure(currency,rule) {
    if (!/^[A-Z]{3}$/.test(currency) || !Number.isInteger(rule.precision) || rule.precision<0 ||
        rule.precision>6 || !['unit','total'].includes(rule.roundAt)) throw Error('تحقق من إعدادات تقريب العملة.');
    currencies.set(currency,{...rule});
  }
  const today=()=>{
    const d=new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0,10)===value;
  const active=value=>!value || (validDate(value) && value>=today());
  const digits=value=>String(value??'').trim().replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).replace(/[٫,]/g,'.');
  const count=value=>/^\d+$/.test(digits(value)) && Number.isSafeInteger(Number(digits(value))) && Number(digits(value))>0 ? Number(digits(value)) : 0;
  // Parse decimal amounts directly into minor units so half a fils is never lost to floating point.
  function minor(value,precision) {
    const s=digits(value);
    if(!/^\d+(?:\.\d+)?$/.test(s))return 0n;
    const [whole,part='']=s.split('.');
    if(part.length>precision)return 0n;
    const n=BigInt(whole+part.padEnd(precision,'0'));
    return n<=BigInt(Number.MAX_SAFE_INTEGER)?n:0n;
  }
  const round=(numerator,denominator)=>(numerator+denominator/2n)/denominator;
  function adjust(value,percent,currency='JOD') {
    const rule=currencies.get(currency);
    if (!rule || !Number.isFinite(percent)) return null;
    const base=minor(value,rule.precision), ratio=minor(Math.abs(percent),3);
    if (!base || !ratio) return null;
    const factor=100000n+(percent<0?-ratio:ratio);
    if (factor<=0n) return null;
    const amount=round(base*factor,100000n);
    return amount>0n && amount<=BigInt(Number.MAX_SAFE_INTEGER) ? Number(amount)/10**rule.precision : null;
  }
  const prices=product=>product.catalogTiers?.length?product.catalogTiers:
    [{min:product.min || 1,price:product.basePrice}];
  const discountOn=p=>p.pricingActive ?? !!Number(p.discount);
  const bonusOn=p=>p.bonusActive ?? !!p.bonus?.length;
  const applicable=p=>discountOn(p) && p.legacyPricing && p.legacyTiers?.length ? p.legacyTiers : prices(p);
  function quote(product,paid,currency=product.currency || 'JOD') {
    const rule=currencies.get(currency), q=count(paid), min=count(product.min || 1);
    const invalid={ok:false,unit:0,free:0,total:0,paid:q,received:0,min};
    if (!rule || !q || !min || q<min) return invalid;
    const tier=applicable(product).findLast(row=>q>=count(row.min));
    if (!tier) return invalid;
    const factor=10**rule.precision;
    const base=minor(tier.price,rule.precision);
    const pct=discountOn(product) && !product.legacyPricing ? minor(product.discount,3) : 0n;
    if (!base || pct>=100000n) return invalid;
    const net=base*(100000n-pct);
    const unit=round(net,100000n);
    const total=rule.roundAt==='unit'?unit*BigInt(q):round(net*BigInt(q),100000n);
    const gift=bonusOn(product) ? product.bonus?.findLast(row=>q>=count(row.min)) : null;
    const free=gift?count(gift.qty):0;
    if (!unit || total>BigInt(Number.MAX_SAFE_INTEGER) || !Number.isSafeInteger(q+free)) return invalid;
    return {ok:true,unit:Number(unit)/factor,free,total:Number(total)/factor,paid:q,received:q+free,min};
  }
  function validate(p) {
    const rows=prices(p), bonus=bonusOn(p)?p.bonus || []:[];
    const rule=currencies.get(p.currency || 'JOD');
    if (!rule) return 'إعدادات العملة غير متاحة.';
    if (rows.length>20 || bonus.length>20) return 'الحدّ 20 شريحة سعر و20 شريحة بونص.';
    if (count(rows[0].min)!==count(p.min || 1)) return 'يجب أن تبدأ أول شريحة عند الحد الأدنى للطلب.';
    if (minor(rows[0].price,rule.precision)!==minor(p.basePrice,rule.precision)) return 'سعر الشريحة الأولى هو السعر الأساسي.';
    for (const [i,row] of rows.entries()) {
      if (!count(row.min) || (i && count(row.min)<=count(rows[i-1].min))) return 'أدخل كميات صحيحة موجبة ومتزايدة.';
      if (!minor(row.price,rule.precision) || (i && Number(row.price)>=Number(rows[i-1].price)))
        return 'أدخل سعرًا موجبًا أقل من الشريحة السابقة.';
    }
    for (const [i,row] of bonus.entries()) {
      if (!count(row.qty)) return 'أدخل عددًا صحيحًا موجبًا للهدية.';
      if (count(row.min)<count(rows[0].min) || (i && count(row.min)<=count(bonus[i-1].min)))
        return 'تبدأ كميات البونص من حد الطلب أو أكثر وتتزايد دون تكرار.';
    }
    if (discountOn(p) && !p.legacyPricing) {
      if (!minor(p.discount,3) || minor(p.discount,3)>=100000n) return 'أدخل نسبة خصم أكبر من صفر وأقل من 100.';
      if (rows.some(row=>{const result=quote(p,row.min);return !result.ok || result.unit>=Number(row.price);}))
        return 'راجع النسبة. يلزم سعر أقل وموجب بعد التقريب.';
    }
    if (rows.some(row=>!quote(p,row.min).ok)) return 'راجع قيمة الكمية والسعر.';
    return '';
  }
  function drops(p) {
    const result=[];
    for (const row of applicable(p).slice(1)) {
      const min=count(row.min), a=quote(p,min-1), b=quote(p,min);
      if (a.ok && b.ok && b.total<a.total) {
        const precision=currencies.get(p.currency || 'JOD').precision;
        result.push({min,before:a.total,after:b.total,difference:Number((a.total-b.total).toFixed(precision))});
      }
    }
    return result;
  }
  return {configure,quote,validate,drops,today,active,validDate,count,adjust};
})();
