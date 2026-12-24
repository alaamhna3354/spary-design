'use strict';

// Local HTML preview only. Destinations are named routes, never URLs. The
// original page keeps its own data. No phone number or address crosses frames.
window.authJourney=(()=>{
  const p=new URLSearchParams(location.search);
  const root=new URL('../',document.currentScript.src);
  const documentsKey='spary-legal-versions-v1';
  const routeKey=id=>'spary-auth-return-v1:'+id;
  const actors=['customer','customer-merchant','customer-supplier','customer-merchant-supplier','customer-provider','customer-merchant-provider','customer-merchant-supplier-provider'];
  const routes={
    'my-car':['SH-08-my-car','سيارتي'],notifications:['SH-07-notifications','الإشعارات'],
    provider:['PRO-01-provider-application','طلب انضمام مزوّد خدمة'],merchant:['MER-01-merchant-application','طلب فتح متجر'],
    supplier:['SUP-01-supplier-application','طلب انضمام مورّد'],addresses:['SH-06-addresses','عناوين التوصيل'],
    orders:['CUS-07-orders','طلباتي'],returns:['CUS-10-returns','إرجاع القطعة'],
    feedback:['CUS-11-feedback','التقييم والدعم'],alternative:['CUS-08-alternative','بدائل القطعة'],
    cart:['CUS-05-cart','السلة'],checkout:['CUS-06-checkout','مراجعة الطلب'],
    detail:['CUS-03-part-detail','استفسار توافق القطعة'],home:['','الرئيسية'],account:['','حسابي'],
    sessions:['SH-05-account','الأمان والجلسات'],'export-data':['SH-05-account','تصدير بياناتي'],
    permissions:['SYS-01-permissions','الأذونات']
  };
  const aliases={'/account/my-car':'my-car','/notifications':'notifications','/merchant/apply':'merchant',
    '/supplier/apply':'supplier','/provider/apply':'provider','/system/permissions':'permissions',
    '/orders':'orders','/account/addresses':'addresses',address:'addresses'};
  const route=raw=>Object.hasOwn(routes,raw)?raw:Object.hasOwn(aliases,raw)?aliases[raw]:null;
  const allowedKind=k=>['new','updated','returning'].includes(k)?k:'returning';
  const version=v=>v==='2'?2:1;
  const kind=allowedKind(p.get('kind') || (p.get('state')==='updated'?'updated':'returning'));
  const selected=route(p.get('returnTo')) || (!p.has('returnTo')&&route(p.get('from'))) || 'home';
  let target=selected;
  const token=p.get('journey');
  const unique=names=>names.every(k=>p.getAll(k).length<=1);
  function pending(){
    if(!token || !/^[a-f0-9-]{36}$/.test(token) || !unique(['returnTo','journey','persona','kind','terms','privacy']))return null;
    try {
      const row=JSON.parse(sessionStorage.getItem(routeKey(token)));
      return row?.target===route(p.get('returnTo')) && row.kind===kind && actors.includes(row.persona)?row:null;
    } catch {return null;}
  }
  let persona=pending()?.persona || (actors.includes(p.get('persona'))?p.get('persona'):'customer');
  const roleSession=window.SparyRoleContext;
  let suffix=roleSession?.namespace()||'',newIdentity=false,selectedId='';
  const ownerKey='spary-demo-identities-v1';
  const accountKey=()=>persona+suffix;
  const consentKey=()=>'spary-legal-consent-v1:'+accountKey()+
    (p.get('authFrame')==='1' && p.get('separate')==='1'?':reader':'');
  function accounts(){return JSON.parse(sessionStorage.getItem(ownerKey)||'{}');}
  // The number is never placed in a link or in the profile table. Review
  // accounts have separate, opaque local data scopes. No remote login occurs.
  async function identify(phone){
    const id=phone==='0790000142'?'sample':Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode('spary-demo:'+phone)))).map(n=>n.toString(16).padStart(2,'0')).join('');
    const list=accounts();
    const prior=list[id];
    const record=prior && !prior.deleted && actors.includes(prior.persona)?prior:null;
    const separate=!record&&(!!prior||Object.keys(list).length>0||roleSession?.signedOut()&&roleSession.lastPersona()!=='guest');
    selectedId=id;
    persona=record?.persona||(separate?'customer':pending()?.persona||'customer');
    suffix=record?.suffix||(separate?crypto.randomUUID():'');
    newIdentity=separate;
  }
  // Only an explicit review decision on an existing, submitted application
  // can request a role refresh. Nothing on the authentication URL grants it.
  let renewed='';
  const applicationKey=(who,space,role)=>'spary-application-v2:'+who+':'+space+':'+role;
  function renewal(row,list){
    const req=row?.renewal;
    if(!req || req.account!==selectedId || req.space!==suffix || row.persona!==persona ||
       !['merchant','supplier'].includes(row.target) || roleSession.has(persona,row.target))return null;
    const owner=list[selectedId];
    if(!owner || owner.deleted || owner.persona!==persona || owner.suffix!==suffix)return null;
    const record=JSON.parse(sessionStorage.getItem(applicationKey(persona,suffix,row.target))||'null');
    if(!record || record.id!==req.id || record.status!=='approved')return null;
    const next=['customer','merchant','supplier','provider'].filter(k=>k===row.target || roleSession.has(persona,k)).join('-');
    if(!actors.includes(next))return null;
    return {next,record,role:row.target};
  }
  function signIn(){
    if(!selectedId||needsConsent() || token&&!pending())return false;
    try{
      const list=accounts();
      const grant=renewal(pending(),list);
      if(grant){
        const {next,record,role}=grant;
        if(!roleSession.login(next,suffix))return false;
        try{
          window.SparySpecialties.register(next,role,record.specialties,persona);
          const consent=accepted();
          if(consent)sessionStorage.setItem('spary-legal-consent-v1:'+next+suffix,JSON.stringify({...consent,persona:next}));
          const previous=role==='merchant'?'supplier':'merchant';
          if(roleSession.has(persona,previous)){
            const prior=sessionStorage.getItem('spary-business-profile:'+persona+':'+suffix+':'+previous);
            if(prior)sessionStorage.setItem('spary-business-profile:'+next+':'+suffix+':'+previous,prior);
          }
          const profile={name:record.name,governorate:record.governorate};
          sessionStorage.setItem('spary-business-profile:'+next+':'+suffix+':'+role,JSON.stringify(profile));
          list[selectedId]={persona:next,suffix};
          sessionStorage.setItem(ownerKey,JSON.stringify(list));
          renewed=role;
          persona=next;
          return true;
        }catch{
          roleSession.login(persona,suffix);return false;
        }
      }
      list[selectedId]={persona,suffix};
      sessionStorage.setItem(ownerKey,JSON.stringify(list));
      return roleSession.login(persona,suffix);
    }catch{return false;}
  }
  function endAccount(owner,deleted){
    try{
      const list=accounts(),space=roleSession.namespace();
      const id=Object.keys(list).find(k=>!list[k]?.deleted && list[k].persona===owner && list[k].suffix===space)||'sample';
      list[id]=deleted?{deleted:true}:{persona:owner,suffix:space};
      sessionStorage.setItem(ownerKey,JSON.stringify(list));
    }catch{/* logout still removes the displayed identity */}
  }
  const snapshot=(terms,privacy)=>({terms:'T-'+terms,privacy:'P-'+privacy});
  const base=snapshot(1,1);
  const equal=(a,b)=>a?.terms===b.terms && a?.privacy===b.privacy;
  function versions(){
    let saved={};
    try{saved=JSON.parse(sessionStorage.getItem(documentsKey))||{};}catch{}
    const record=accepted();
    return snapshot(Math.max(version(p.get('terms')),Number(saved.terms===2 || record?.terms==='T-2')+1),
      Math.max(kind==='updated'?2:version(p.get('privacy')),Number(saved.privacy===2 || record?.privacy==='P-2')+1));
  }
  function accepted(){
    try{
      const data=JSON.parse(sessionStorage.getItem(consentKey()));
      return data && data.persona===persona && Number.isFinite(Date.parse(data.at))?data:null;
    }catch{return null;}
  }
  function context(){
    const docs=versions();
    const recorded=accepted();
    const updated=kind==='updated' || !equal(recorded || base,docs);
    const refresh=pending()?.renewal;
    const label=refresh && ['merchant','supplier'].includes(target)?
      selectedId && refresh.account!==selectedId?'حسابك دون تغيير الصفة':target==='merchant'?'مساحة التاجر':'مساحة المورّد':routes[target][1];
    return {target,label,persona,kind:updated?'updated':kind,...docs};
  }
  function needsConsent(){
    const record=accepted();
    // Returning accounts in the preview already accepted the original pair.
    // The scenario does not create an acceptance entry for the current visitor.
    return !equal(record || (newIdentity||kind==='new'?null:base),versions());
  }
  function accept(shown){
    if(!navigator.onLine || !equal(shown,versions()))return false;
    return receive({persona,...shown,at:new Date().toISOString()});
  }
  // Chrome's local-file preview can keep frame storage separate. The owning
  // dialog verifies its exact source window before forwarding the signed-off pair.
  function receive(receipt){
    if(!navigator.onLine || !receipt || receipt.persona!==persona || !equal(receipt,versions()) ||
      !Number.isFinite(Date.parse(receipt.at)))return false;
    const record={persona,...versions(),at:receipt.at};
    try{
      sessionStorage.setItem(consentKey(),JSON.stringify(record));
      return accepted()?.at===record.at && !needsConsent();
    }catch{return false;}
  }
  function setTarget(value){if(route(value))target=route(value);}
  function copySettings(q){
    q.set('kind',kind);
    for(const k of ['terms','privacy'])if(['1','2'].includes(p.get(k)))q.set(k,p.get(k));
  }
  function legalUrl(view='consent'){
    const url=new URL('pages/SH-03-legal/index.html',root);
    const q=url.searchParams;
    q.set('authFrame','1');q.set('embedded','1');q.set('persona',persona);
    q.set('returnTo',target);copySettings(q);
    if(newIdentity||suffix){
      q.set('separate','1');
      if(newIdentity)q.set('kind','new');
      const docs=versions();q.set('terms',docs.terms.slice(2));q.set('privacy',docs.privacy.slice(2));
    }
    const current=versions();
    q.set('terms',current.terms.slice(2));q.set('privacy',current.privacy.slice(2));
    q.set('state',['terms','privacy'].includes(view)?view:'default');
    return url.href;
  }
  function start(value,applicationId){
    const dest=route(value);
    if(!dest)return;
    const id=crypto.randomUUID();
    const extra={};
    if(['orders','returns','alternative','feedback'].includes(dest)){
      for(const field of ['order','ref','example','line','ticket','tab','reason','item']){
        const raw=p.get(field);
        if(!p.has(field))continue;
        if(p.getAll(field).length!==1 || !/^[a-z0-9-]{1,64}$/i.test(raw)) {extra.order='invalid';break;}
        extra[field]=raw;
      }
    }
    if(['active','shipping','lost','missing','price'].includes(p.get('scenario')))extra.scenario=p.get('scenario');
    if(dest==='provider' && /^[123]$/.test(p.get('step')))extra.step=p.get('step');
    if(dest==='addresses' && p.get('from')==='CUS-06')extra.from='CUS-06';
    if(dest==='notifications' && ['customer','merchant','supplier','provider'].includes(p.get('role')) &&
      persona.split('-').includes(p.get('role')))extra.role=p.get('role');
    const data={target:dest,extra,persona,kind,embedded:p.get('embedded')==='1'||window!==parent};
    const url=new URL('index.html',root);
    const q=url.searchParams;
    q.set('screen','auth');q.set('frame','1');q.set('state','phone');
    q.set('persona','guest');q.set('role','customer');q.set('mode','customer');
    copySettings(q);q.set('returnTo',dest);q.set('journey',id);
    try{
      if(applicationId && ['merchant','supplier'].includes(dest)){
        const owner=roleSession.resolve(persona),space=roleSession.namespace();
        const record=JSON.parse(sessionStorage.getItem(applicationKey(owner,space,dest))||'null');
        if(!record || record.status!=='approved' || record.id!==applicationId || owner==='guest')return;
        const list=accounts();
        let account=Object.keys(list).find(k=>!list[k]?.deleted && list[k].persona===owner && list[k].suffix===space);
        if(!account && !space && !list.sample){
          account='sample';list.sample={persona:owner,suffix:space};
          sessionStorage.setItem(ownerKey,JSON.stringify(list));
        }
        if(!account)throw Error();
        data.renewal={id:record.id,account,space};data.persona=owner;
      }
      sessionStorage.setItem(routeKey(id),JSON.stringify(data));
    }
    catch {
      const msg=document.createElement('p');msg.setAttribute('role','alert');
      msg.textContent='تعذّر حفظ وجهة العودة في التبويب. تحقّق من مساحة التخزين ثم أعد المحاولة.';
      document.querySelector('[data-action=login],[data-action=renew]')?.after(msg);return;
    }
    location.assign(url.href);
  }
  let finished=false;
  function resume(success){
    if(finished || success && needsConsent())return false;
    const row=pending();
    const bad=!!(p.has('journey')&&!row || !unique(['returnTo','journey','persona','kind','terms','privacy']) ||
      p.has('returnTo')&&!route(p.get('returnTo')));
    const dest=bad?'home':row?.renewal && success && !renewed?'account':row?.target || selected;
    const page=success && !bad && renewed ? (renewed==='merchant'?'MER-02-merchant-space':'SUP-02-supplier-space'):routes[dest][0];
    const url=new URL(page?'pages/'+page+'/index.html':'index.html',root);
    const q=url.searchParams;
    const who=!bad && success?persona:'guest';
    if(!page){q.set('screen',dest);q.set('frame','1');}
    q.set('persona',who);q.set('role',renewed||'customer');q.set('mode',renewed||'customer');
    if(!success){q.set('state','guest');copySettings(q);}
    if(row?.embedded || p.get('embedded')==='1')q.set('embedded','1');
    for(const [k,v] of Object.entries(row?.extra||{})){
      if(['order','ref','example','line','ticket','tab','reason','item','scenario','step','from'].includes(k))q.set(k,v);
      if(k==='role' && success && dest==='notifications' && persona.split('-').includes(v)){q.set('role',v);q.set('mode',v);}
    }
    if(row){try{sessionStorage.removeItem(routeKey(token));}catch{return false;}}
    finished=true;
    location.replace(url.href);
    return true;
  }
  return {identify,signIn,endAccount,context,setTarget,needsConsent,versions,accepted,accept,receive,legalUrl,start,finish:()=>resume(true),cancel:()=>resume(false)};
})();
