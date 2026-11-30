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

  const normalizePersona = value => definitions[value] ? value : 'guest';
  const modesFor = persona => definitions[normalizePersona(persona)]?.modes || definitions.guest.modes;
  const capabilitiesFor = persona => definitions[normalizePersona(persona)]?.capabilities || [];
  const modeFor = (persona, mode) => modesFor(persona).find(item => item.id === mode) || modesFor(persona)[0];
  const has = (persona, capability) => capabilitiesFor(persona).includes(capability);
  const roleSetFor = (persona, capability) => has(persona, 'merchant') ? 'multi' : capability;

  window.SparyRoleContext = Object.freeze({
    definitions,
    normalizePersona,
    modesFor,
    capabilitiesFor,
    modeFor,
    has,
    roleSetFor
  });
})();
