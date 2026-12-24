'use strict';

// Shared sample calendar. Merchant replies respect the schedule and holidays.
// A customer's retail decision deadline is continuous and never uses this clock.
window.orderHours=(()=>{
  function shift(value,hour,days=0){
    const t=new Date(value);
    t.setDate(t.getDate()+days);
    t.setHours(hour,0,0,0);
    return t.getTime();
  }
  function opening(record,value){
    let t=value;
    while(record?.holidays?.includes(shift(t,0)) || t>=shift(t,22))t=shift(t,8,1);
    return Math.max(t,shift(t,8));
  }
  function retail(record,start,minutes){
    if (!Number.isFinite(start) || !Number.isFinite(minutes) || minutes<0 || minutes>1440) return NaN;
    let t=opening(record,start),remaining=minutes*60000;
    while(remaining>shift(t,22)-t){
      remaining-=shift(t,22)-t;
      t=opening(record,shift(t,22));
    }
    return t+remaining;
  }
  // The supply sample has the same shift, without a specific store holiday.
  const supply=(start,minutes)=>retail(null,start,minutes);
  return Object.freeze({shift,opening,retail,supply});
})();
