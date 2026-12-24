'use strict';

// Open the inbox over the current preview. The page below keeps its search,
// unsaved fields, selected files and scroll position, including on file://.
window.SparyBell=(()=>{
  const root=new URL('../',document.currentScript.src);
  const roles=window.SparyRoleContext;
  const labels={customer:['الزبون','Customer'],merchant:['التاجر','Merchant'],supplier:['المورّد','Supplier'],provider:['مزوّد الخدمة','Service provider']};
  const source=new URLSearchParams(location.search);
  const fromNotice=source.get('from')==='notification';
  const selector='button[data-bell-role]';
  let active=null;

  function actor(role) {
    if(!Object.hasOwn(labels,role) || roles.signedOut())return '';
    const current=window.sparyReviewContext?.();
    let persona=current?.persona || source.get('persona');
    if(current && !S.logged)return '';
    if(persona==='guest' && current && S.logged && !source.has('persona'))persona='';
    if(!persona) {
      const multi=source.get('roles')==='multi';
      persona=role==='customer'?(source.get('account')==='dual'?'customer-merchant':'customer'):
        multi && role!=='merchant'?'customer-merchant-'+role:'customer-'+role;
    }
    const resolved=roles.resolve(persona);
    if(!roles.has(resolved,role) || source.get('persona')==='guest' && !current)return '';
    return resolved;
  }
  function status(persona,role,english) {
    let count=null, urgent=false;
    try {
      const n=sparyNotifications.count(persona,role);
      if(Number.isSafeInteger(n) && n>=0)count=n;
      urgent=count>0 && sparyNotifications.urgent(persona,role);
    } catch { /* Allow opening the inbox and its retry state without a false zero. */ }
    const name=labels[role][english?1:0];
    const label=english?'Notifications · '+name+(count===null?'':', '+count+' unread')+(urgent?', response needed':''):
      'إشعارات '+name+(count===null?'':count?'، غير المقروء '+count:'، لا إشعارات غير مقروءة')+(urgent?'، بانتظار ردّك':'');
    const badge=count?`<span aria-hidden="true" class="cart-badge notification-badge" data-bell-count="${count}">${count>99?'99+':count}</span>`:'';
    return {count,urgent,label,badge};
  }
  function button(role,icon,classes,english=false) {
    const persona=actor(role);
    if(!persona)return '';
    const {label,badge,urgent}=status(persona,role,english);
    return `<button type="button" class="${classes}" data-action="notifications" data-bell-role="${role}" aria-label="${label}" aria-haspopup="dialog"${english?' lang="en"':''}${urgent?' data-bell-urgent':''}>${icon}${badge}</button>`;
  }
  function refresh() {
    if(active || document.hidden)return;
    document.querySelectorAll(selector).forEach(btn=>{
      const role=btn.dataset.bellRole, persona=actor(role);
      if(!persona){btn.remove();return;}
      const {count,urgent,label,badge}=status(persona,role,btn.lang==='en');
      btn.setAttribute('aria-label',label);
      btn.toggleAttribute('data-bell-urgent',!!urgent);
      const old=btn.querySelector('[data-bell-count]');
      if(old?.dataset.bellCount!==String(count)) {
        old?.remove();
        if(badge)btn.insertAdjacentHTML('beforeend',badge);
      }
    });
  }
  function backToInbox() {
    if(!fromNotice)return false;
    if(history.length>1)history.back();
    else {
      const url=new URL('pages/SH-07-notifications/index.html',root);
      for(const field of ['role','mode','persona','lang','scenario','embedded'])
        if(source.has(field))url.searchParams.set(field,source.get(field));
      if(source.get('bell')==='1')url.searchParams.set('from','bell');
      location.replace(url.href);
    }
    return true;
  }
  function position(){
    if(!active)return;
    const {dialog,device}=active,box=device.getBoundingClientRect();
    const left=Math.max(0,box.left),top=Math.max(0,box.top);
    Object.assign(dialog.style,{left:left+'px',top:top+'px',width:Math.min(innerWidth-left,box.width)+'px',
      height:Math.min(innerHeight-top,box.height)+'px'});
  }
  function close(pop=false) {
    if(!active)return;
    const {dialog,button,token}=active;
    active=null;
    dialog.close();
    dialog.remove();
    if(!pop && token && history.state?.sparyBell===token)history.back();
    refresh();
    if(button.isConnected)button.focus({preventScroll:true});
  }
  function open(btn=document.querySelector(selector)) {
    if(active || !btn || backToInbox())return;
    const role=btn.dataset.bellRole,persona=actor(role);
    if(!persona)return refresh();
    const english=btn.lang==='en';
    const target=new URL((role==='supplier'?'supplier-runtime/':'')+'pages/SH-07-notifications/index.html',root);
    target.search=new URLSearchParams({from:'bell',role,mode:role,persona,embedded:'1'});
    if(english)target.searchParams.set('lang','en');
    if(source.get('state')==='offline')target.searchParams.set('state','offline');
    if(source.has('scenario'))target.searchParams.set('scenario',source.get('scenario'));
    const device=btn.closest('.page-preview__device,#device') || document.documentElement;
    const dialog=document.createElement('dialog'),frame=document.createElement('iframe');
    dialog.className='spary-bell-dialog';
    frame.title=english?'Notifications':'الإشعارات';
    dialog.setAttribute('aria-label',frame.title);
    frame.src=target.href;
    dialog.append(frame);
    document.body.append(dialog);
    active={button:btn,device,dialog,frame,persona};
    try {
      const token=crypto.randomUUID();
      history.pushState({...history.state,sparyBell:token},'');
      active.token=token;
    } catch { /* The inbox still has an explicit back action. */ }
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    position();
    dialog.showModal();
    frame.focus();
  }
  addEventListener('message',event=>{
    if(!active || event.source!==active.frame.contentWindow ||
       location.protocol!=='file:' && event.origin!==location.origin)return;
    const {type,role,ids,prefs,save}=event.data||{};
    if(type==='spary:bell-close')return close();
    // Chrome can keep separate live sessionStorage caches in local file frames.
    // Repeat the inbox's idempotent update for the current authorized account.
    if(location.protocol!=='file:' || !Object.hasOwn(labels,role) || !roles.has(active.persona,role) ||
       actor(active.button.dataset.bellRole)!==active.persona)return;
    const store=window.sparyNotifications;
    try {
      if(type==='spary:bell-read' && Array.isArray(ids)){
        const valid=new Set(store.list(active.persona,role).map(item=>item.id));
        if(ids.every(id=>valid.has(id)))store.mark(active.persona,role,ids);
      }
      if(type==='spary:bell-channels' && prefs && typeof save==='boolean'){
        const keys=Object.keys(store.channels(active.persona,role).prefs);
        if(keys.every(k=>typeof prefs[k]==='boolean'))
          store.edit(active.persona,role,Object.fromEntries(keys.map(k=>[k,prefs[k]])),save);
      }
    }catch{ /* Keep the last readable state when local storage is unavailable. */ }
  });
  addEventListener('popstate',()=>{if(active && history.state?.sparyBell!==active.token)close(true);});
  addEventListener('resize',position);
  addEventListener('pageshow',refresh);
  addEventListener('storage',refresh);
  addEventListener('online',refresh);
  addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  document.addEventListener('spary:rolechange',e=>{
    if(active && (e.detail?.role!==active.persona || !e.detail?.capabilities?.includes(active.button.dataset.bellRole)))close();
    refresh();
  });
  window.addEventListener('click',e=>{
    const btn=e.target.closest(selector);
    if(btn && !btn.disabled){
      e.preventDefault();
      e.stopImmediatePropagation();
      open(btn);
    }
  },true);
  setInterval(refresh,1000);
  return Object.freeze({button,refresh,open,backToInbox});
})();
