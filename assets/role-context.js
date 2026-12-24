/* Shared preview contract for one account with several accepted roles. */
(() => {
  const definitions = {
    guest: {
      capabilities: [],
      modes: [{ id: 'guest', label: 'ضيف', icon: 'user', internal: 'guest', owner: 'home' }]
    },
    customer: {
      capabilities: ['customer'],
      modes: [{ id: 'customer', label: 'زبون', icon: 'cart', internal: 'shop', owner: 'home' }]
    },
    'customer-merchant': {
      capabilities: ['customer', 'merchant'],
      modes: [
        { id: 'customer', label: 'أتسوّق لنفسي', icon: 'cart', internal: 'shop', owner: 'home' },
        { id: 'merchant', label: 'متجري', icon: 'store', internal: 'store', owner: 'home' }
      ]
    },
    'customer-merchant-supplier': {
      capabilities: ['customer', 'merchant', 'supplier'],
      modes: [
        { id: 'customer', label: 'زبون', icon: 'cart', internal: 'shop', owner: 'home' },
        { id: 'merchant', label: 'متجري', icon: 'store', internal: 'store', owner: 'home' },
        { id: 'supplier', label: 'مورّد', icon: 'supply', internal: 'supplier', owner: 'supplier-space' }
      ]
    },
    'customer-supplier': {
      capabilities: ['customer', 'supplier'],
      modes: [
        { id: 'customer', label: 'أتسوّق لنفسي', icon: 'cart', internal: 'shop', owner: 'home' },
        { id: 'supplier', label: 'المورّد', icon: 'supply', internal: 'supplier', owner: 'supplier-space' }
      ]
    },
    'customer-provider': {
      capabilities: ['customer', 'provider'],
      modes: [
        { id: 'customer', label: 'أتسوّق لنفسي', icon: 'cart', internal: 'shop', owner: 'home' },
        { id: 'provider', label: 'مزود الخدمة', icon: 'wrench', internal: 'provider', owner: 'provider-space' }
      ]
    }
  };

  for (const prefix of ['customer-merchant','customer-merchant-supplier']) {
    definitions[prefix+'-provider'] = {
      capabilities:[...definitions[prefix].capabilities,'provider'],
      modes:[{...definitions.customer.modes[0]},...definitions[prefix].modes.slice(1),{...definitions['customer-provider'].modes[1],label:'خدماتي'}]
    };
  }
  const normalizePersona = value => Object.hasOwn(definitions,value) ? value : 'guest';
  const modesFor = persona => definitions[normalizePersona(persona)]?.modes || definitions.guest.modes;
  const capabilitiesFor = persona => definitions[normalizePersona(persona)]?.capabilities || [];
  const modeFor = (persona, mode) => modesFor(persona).find(item => item.id === mode) || modesFor(persona)[0];
  const has = (persona, capability) => capabilitiesFor(persona).includes(capability);
  const roleSetFor = (persona, capability) => has(persona, 'merchant') ? 'multi' : capability;

  // A tab-local preview, with no identity or login details in the session marker.
  const key='spary-preview-role-v1';
  let fallback=null;
  function session() {
    try {
      const row=JSON.parse(sessionStorage.getItem(key));
      return row && {persona:normalizePersona(row.persona),last:normalizePersona(row.last),namespace:typeof row.namespace==='string'?row.namespace:''};
    } catch { return fallback; }
  }
  function remember(persona,last=persona,namespace='') {
    fallback={persona:normalizePersona(persona),last:normalizePersona(last),namespace};
    try {sessionStorage.setItem(key,JSON.stringify(fallback));} catch {return false;}
    return true;
  }
  const signedOut=()=>session()?.persona==='guest';
  const lastPersona=()=>session()?.last || 'guest';
  const resolve=persona=>session()?.persona || normalizePersona(persona);
  function logout(persona) {
    const current=normalizePersona(persona || session()?.persona || new URLSearchParams(location.search).get('persona'));
    return remember('guest',current==='guest'?lastPersona():current,lastNamespace());
  }
  const lastNamespace=()=>session()?.namespace||'';
  const namespace=()=>signedOut()?'':lastNamespace();
  function viewingAccount(persona) {
    return typeof S!=='undefined' && S.page==='account' && S.logged && !signedOut()
      && typeof carPersona==='function' && carPersona()===persona && resolve(persona)===persona;
  }
  const login=(persona,suffix='')=>normalizePersona(persona)!=='guest' && remember(persona,persona,suffix);
  function review(persona) {
    if (!/\/index\.html$/.test(location.pathname) || /\/pages\//.test(location.pathname)
        || window!==window.top || !Object.hasOwn(definitions,persona)) return false;
    return persona==='guest'?logout():remember(persona);
  }
  function link(path,persona,mode) {
    const target=new URL(path,location.href);
    const p=new URLSearchParams(location.search);
    if(persona || p.has('persona'))target.searchParams.set('persona',resolve(persona || p.get('persona')));
    if(mode && !target.searchParams.has('mode'))target.searchParams.set('mode',mode);
    // Keep the supplier review's merchant eligibility across editor and role changes.
    const supplierPage=/\/pages\/SUP-0[2346]-[^/]+\//;
    if (target.origin===location.origin && supplierPage.test(location.pathname) &&
        (supplierPage.test(target.pathname) || /\/pages\/MER-02-merchant-space\//.test(target.pathname))) {
      if (p.get('scenario')==='active') target.searchParams.set('scenario','active');
      if (p.get('state')==='no-specialty' || p.getAll('specialty').length>1) target.searchParams.set('specialty','none');
      else if (p.has('specialty')) target.searchParams.set('specialty',p.get('specialty'));
    }
    if(p.get('embedded')==='1'||window!==window.top){
      target.searchParams.set('embedded','1');
      if(!/\/pages\//.test(target.pathname))target.searchParams.set('frame','1');
    }
    return target.href;
  }
  window.SparyRoleContext = Object.freeze({
    resolve, logout, login, signedOut, lastPersona, review, link, namespace, lastNamespace, viewingAccount,
    definitions,
    normalizePersona,
    modesFor,
    capabilitiesFor,
    modeFor,
    has,
    roleSetFor
  });
})();
