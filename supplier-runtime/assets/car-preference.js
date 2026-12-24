'use strict';

// Preview-only storage. Keep the existing customer key, never share it across personas.
const carPreference = (() => {
  const demo = {mk:'hyundai',md:'avante',yr:'2013',cc:''};
  const allowed = persona => Object.hasOwn(window.SparyRoleContext.definitions,persona)
    && window.SparyRoleContext.has(persona,'customer');
  const key = persona => (persona==='customer'?'spary-mycar':'spary-mycar:'+persona)+(window.SparyRoleContext?.namespace()||'');
  const valid = car => !!(car && modelOf(car.mk,car.md) && /^\d{4}$/.test(car.yr));
  const same = (a,b) => a && b && a.mk===b.mk && a.md===b.md && String(a.yr)===String(b.yr);
  const snapshot = car => valid(car) ? {
    mk:car.mk,md:car.md,yr:String(car.yr),cc:/^\d+$/.test(car.cc)?String(car.cc):''
  } : null;
  function read(persona,{includeDemo=true}={}) {
    if (!allowed(persona)) return null;
    try {
      const raw=localStorage.getItem(key(persona));
      // Only a never-used persona gets the sample. Explicit removal stores null.
      return raw===null ? (includeDemo&&!window.SparyRoleContext.namespace()?{...demo}:null) : snapshot(JSON.parse(raw));
    } catch {return null;}
  }
  function save(persona,car,{clearCapacity=false}={}) {
    if (!allowed(persona) || (car!==null&&!valid(car))) return false;
    const next=snapshot(car),previous=read(persona);
    // The home picker never requests an explicit engine removal.
    if (!clearCapacity&&same(next,previous)&&!next.cc) next.cc=previous.cc;
    try {localStorage.setItem(key(persona),JSON.stringify(next));return true;}
    catch {return false;}
  }
  return {allowed,key,valid,same,read,save,example:()=>({...demo,cc:'1600'})};
})();
