'use strict';

// Detect embedding locally: file:// previews cannot inspect the parent document.
// Run in <head> so the handoff notes never flash inside the review phone.
if (window.self !== window.top || new URLSearchParams(location.search).get('embedded') === '1') {
  document.documentElement.dataset.embeddedPreview = 'true';
}


// Gate private previews before the catalog/editor or its internal frame is shown.
// A stand-alone example can supply its sample role only before a session exists.
(() => {
  const roles=window.SparyRoleContext;
  const page=/\/pages\/([A-Z]{2,3}-\d{2})-/.exec(location.pathname)?.[1];
  if(!roles || !page || /^(SYS-|SH-0[235])/.test(page))return;
  const required=/^MER-(02|0[4-9]|1\d)$/.test(page)?'merchant':
    /^SUP-0[2-6]$/.test(page)?'supplier':/^PRO-0[23]$/.test(page)?'provider':'';
  const personal=/^(SH-0[678]|CUS-(05|06|07|08|10|11)|(?:MER|PRO|SUP)-01)$/.test(page);
  const admin=page==='ADM-05';
  const blocked=['guest','permission','unauthorized','denied','locked','blocked','pending','rejected','suspended','forbidden'];
  const modeExceptions={
    'PRO-03':['new','edit'],'MER-05':['add','edit'],'MER-10':['new'],
    'SUP-03':location.pathname.endsWith('/edit.html')?['edit','add']:[]
  };
  const path=location.pathname;
  const namespace=roles.namespace();
  let leaving=false;
  const leave=url=>{
    leaving=true;
    document.documentElement.hidden=true;
    document.documentElement.inert=true;
    location.replace(url);
  };
  function deny(guest) {
    const target=new URL('../SYS-01-permissions/index.html',location.href);
    const q=new URLSearchParams(location.search);
    target.searchParams.set('state',guest?'unauthorized':'role-unavailable');
    const persona=roles.resolve(q.get('persona'));
    if(guest || persona!=='guest')target.searchParams.set('persona',guest?'guest':persona);
    if(q.get('embedded')==='1'||window!==window.top)target.searchParams.set('embedded','1');
    if(required)target.searchParams.set('space',required);
    leave(target.href);
  }
  function guard() {
    if(leaving || location.pathname!==path)return;
    const url=new URL(location.href), q=url.searchParams;
    let requested=q.get('persona');
    const active=roles.resolve(requested);
    const guest=roles.signedOut() || requested==='guest' || q.get('state')==='guest';
    if(!guest && namespace!==roles.namespace() && (personal||required||admin)){
      document.documentElement.hidden=true;
      location.reload();
      return;
    }
    if(!guest && personal && active!=='guest' && !q.has('persona')){
      requested=active;
      q.set('persona',active);
      history.replaceState(history.state,'',url);
    }
    if(!guest && page==='CUS-07' && namespace && !q.has('order') && !q.has('ref') && !q.has('example') && !q.has('view')){
      q.set('view','list');
      history.replaceState(history.state,'',url);
    }
    const ambiguous=['persona','state','role','mode','as','audience','roles','account',...(required==='supplier'?['supplier']:[])]
      .some(k=>q.getAll(k).length>1);
    if(required) {
      const wrongRole=['as','role','audience'].some(k=>q.has(k)&&q.get(k)!==required);
      const wrongMode=q.has('mode') && q.get('mode')!==required && !modeExceptions[page]?.includes(q.get('mode'));
      const foreign=required==='supplier' && q.has('supplier') && q.get('supplier')!=='wasla';
      const noRole=(q.has('persona')||active!=='guest') && (!roles.has(active,required) || q.has('persona') && requested!==active);
      if(guest || ambiguous || noRole || wrongMode || wrongRole || foreign || blocked.includes(q.get('state')) ||
         q.has('account') && ![required,'dual','multi'].includes(q.get('account')))return deny(guest);
      if(!requested && active!=='guest') {
        url.searchParams.set('persona',active);
        history.replaceState(history.state,'',url);
      }
    } else if(admin && roles.signedOut())return deny(true);
    else if(personal && !guest && (ambiguous || requested && requested!==active))return deny(false);
    else if(guest && (personal || !admin)) {
      if(personal && page==='CUS-05' && ['merchant','supplier'].includes(q.get('role')))return deny(true);
      if(q.get('persona')!=='guest' || personal && q.get('state')!=='guest' || q.has('role')&&q.get('role')!=='customer' ||
         q.has('mode')&&!['customer','guest'].includes(q.get('mode')) || q.get('account')==='dual') {
        q.set('persona','guest');
        if(personal)q.set('state','guest');
        q.set('role','customer'); q.set('mode','customer'); q.delete('account');
        for(const k of ['as','roles','supply','address'])q.delete(k);
        if(roles.signedOut() && requested!=='guest')for(const k of ['basket','order','ref','ticket','line'])q.delete(k);
        url.hash='';
        if(document.readyState==='loading')history.replaceState(history.state,'',url);
        else return leave(url.href);
      }
    }
    document.documentElement.hidden=false;
  }
  guard();
  addEventListener('pagehide',e=>{if(e.persisted && (personal||required||admin))document.documentElement.hidden=true;});
  addEventListener('pageshow',guard);
  addEventListener('storage',guard);
  addEventListener('focus',guard);
  if(required)document.addEventListener('spary:rolechange',event=>{
    const d=event.detail || {};
    const initial=new URLSearchParams(location.search).get('persona');
    if(!d.capabilities?.includes(required) || d.mode && d.mode!==required || initial && d.role!==initial)
      deny(d.role==='guest'||roles.signedOut());
  });
})();

// Forward review context without reading a cross-origin file:// parent.
// Keep role checks separate from the public product URL.
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  document.querySelectorAll('iframe[src*="index.html?screen="],iframe[data-part-detail],iframe[data-buyer-page]').forEach(frame => {
    const target = new URL(frame.dataset.partDetail || frame.dataset.buyerPage || frame.getAttribute('src'), location.href);
    if (params.get('from')==='cart' && ['detail','store'].includes(target.searchParams.get('screen'))) {
      window.addEventListener('message',event=>{
        if (event.source!==frame.contentWindow || event.data!=='spary:retail-cart-back' ||
            location.protocol!=='file:' && event.origin!==location.origin) return;
        const cart=new URL('../CUS-05-cart/index.html',location.href);
        for(const key of ['persona','mode','account','role','embedded','scenario']) {
          if(params.getAll(key).length===1)cart.searchParams.set(key,params.get(key));
        }
        if(params.get('persona')==='guest'||params.get('cartState')==='guest')cart.searchParams.set('state','guest');
        location.replace(cart.href);
      });
    }
    let changed = frame.hasAttribute('data-buyer-page');
    if (['offers','detail','products','store'].includes(target.searchParams.get('screen')) && params.get('scenario')==='active') {
      target.searchParams.set('scenario','active');
      changed=true;
    }
    if (['offers','detail'].includes(target.searchParams.get('screen')) && ['loading','empty','error','expired'].includes(params.get('state'))) {
      target.searchParams.set('state',params.get('state'));
      changed=true;
    }
    if (['detail','products'].includes(target.searchParams.get('screen')) && params.get('assistant')==='off') {
      target.searchParams.set('assistant','off');
      changed = true;
    }
    if (changed || frame.hasAttribute('data-part-detail')) {
      const persona = new URLSearchParams(location.hash.slice(1)).get('as');
      if (persona && !params.has('persona')) target.searchParams.set('persona', persona);
      if (target.searchParams.get('screen') === 'store' || frame.hasAttribute('data-part-detail')) {
        const stores = params.getAll('store');
        if (stores.length) target.searchParams.set('store', stores.length===1 && /^[a-z0-9_-]+$/i.test(stores[0]) ? stores[0] : 'invalid');
        if (target.searchParams.get('screen') === 'store' && params.get('agency')==='1') target.searchParams.set('agency','1');
      }
    }
    if (frame.hasAttribute('data-part-detail')) {
      // Resolve the target before the first navigation. Never flash the demo item.
      const items = params.getAll('item');
      const valid = items.length === 1 && /^[1-9]\d*$/.test(items[0]) && Number.isSafeInteger(Number(items[0]));
      target.searchParams.set('item', valid ? items[0] : 'invalid');
      if (params.get('from') === 'root-review' && params.get('origin') === 'home' && window.parent !== window) {
        target.searchParams.set('origin', 'home');
        window.addEventListener('message', event => {
          if (event.source !== frame.contentWindow || event.data !== 'spary:detail-back') return;
          if (event.origin !== (location.protocol === 'file:' ? 'null' : location.origin)) return;
          window.parent.postMessage(event.data, location.protocol === 'file:' ? '*' : location.origin);
        });
      }
      changed = true;
    }
    if (frame.hasAttribute('data-catalog-search') && params.get('query') && !params.has('vin')) {
      target.searchParams.set('query', params.get('query'));
      changed = true;
    }
    if (frame.hasAttribute('data-catalog-search') && !params.has('vin')) {
      if (params.get('state') === 'vin-error') {
        target.searchParams.set('state', 'vin-error');
        changed = true;
      }
      if (target.searchParams.get('screen') === 'products') {
        const state = params.get('state');
        if (['empty','loading','error'].includes(state)) target.searchParams.set('state',state);
        const via = params.get('via');
        const category=params.get('category');
        if (params.getAll('category').length===1 && /^[a-z][a-z0-9_-]*$/.test(category||'')) {
          target.searchParams.set('category',category);
          changed = true;
        }
        if (['name','vin','car'].includes(via)) {
          target.searchParams.set('via', via);
          changed = true;
        }
        const carKeys = ['mk','md','year'];
        if ((!via || via==='vin' || via==='car') && carKeys.every(key=>params.getAll(key).length<=1)) carKeys.forEach(key => {
          const value=params.get(key);
          if (/^[a-z0-9_-]+$/i.test(value||'')) {
            target.searchParams.set(key,value);
            changed = true;
          }
        });
      }
    }
    ['persona','mode','account','role','basket','supply','from','kind','terms','privacy'].forEach(key => {
      if (params.has(key) && target.searchParams.get(key) !== params.get(key)) {
        target.searchParams.set(key,params.get(key)); changed = true;
      }
    });
    if (changed) frame.src = target.href;
  });
});

// file:// documents have opaque origins. Forward only the active child’s
// screen, never DOM access, account records or a navigation URL.
if (window !== parent) {
  const reviewOrigin = location.protocol === 'file:' ? 'null' : location.origin;
  const announce = message => parent.postMessage(message, reviewOrigin === 'null' ? '*' : reviewOrigin);
  let surface;
  const describe = () => {
    if (document.documentElement.hidden || document.querySelector('.page-preview__device iframe')) return;
    const id = /\/pages\/([A-Z]{2,3}-\d{2})-/.exec(location.pathname)?.[1];
    if (!id) return;
    const q = new URLSearchParams(location.search);
    const params = new URLSearchParams();
    // Preserve duplicate values for the receiving page's normal rejection rules.
    for (const key of ['persona','mode','role','account','as','roles','state','from','view','order',
      'ref','example','line','ticket','tab','scenario','lang','item','store','part','supplier','specialty','merchant'])
      for (const value of q.getAll(key)) params.append(key,value);
    surface = {type:'spary:surface', id, params:params.toString()};
    announce(surface);
  };
  addEventListener('message', event => {
    if (event.origin !== reviewOrigin) return;
    const child = document.querySelector('.page-preview__device iframe');
    if (child && event.source===child.contentWindow && location.protocol==='file:') {
      if (event.data?.type==='spary:signed-in') {
        const {persona,scope}=event.data;
        if (typeof scope==='string' && SparyRoleContext.login(persona,scope)) announce(event.data);
        return;
      }
      if (event.data?.type==='spary:logout' && !location.pathname.includes('/SH-05-')) {
        SparyRoleContext.logout();
        announce(event.data);
        return;
      }
    }
    if (event.data?.type !== 'spary:surface') return;
    const bell = document.querySelector('.spary-bell-dialog[open] iframe');
    if (event.source === bell?.contentWindow) announce({...event.data,overlay:true});
    else if (event.source === child?.contentWindow) {
      if (!event.data.overlay) surface = event.data;
      if (!bell) announce(event.data);
    }
  });
  addEventListener('pageshow',describe);
  addEventListener('DOMContentLoaded',()=>{
    describe();
    new MutationObserver(changes=>{
      if (surface && changes.some(change=>Array.from(change.removedNodes).some(node=>node.matches?.('.spary-bell-dialog'))))
        announce(surface);
    }).observe(document.body,{childList:true});
  });
}
