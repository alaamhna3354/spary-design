'use strict';

if(!framePreview){

const reviewerFallback={flows:[
 {id:'FLOW-C01',title:'اختيار فئة ثم تطبيق فلاتر الكتالوج',status:'review-with-implementation-fix',personas:['customer'],steps:[
  {id:'C01-01',screenId:'SH-01',state:'default',persona:'customer',mode:'customer',enter:{type:'start'}},
  {id:'C01-02',screenId:'CUS-13',state:'default',persona:'customer',mode:'customer',enter:{type:'action',actionId:'home.categories.open'}},
  {id:'C01-03',screenId:'CUS-14',variant:'search-results',state:'default',persona:'customer',mode:'customer',enter:{type:'action',actionId:'categories.category.select',context:{category:'brakes',vehicle:{make:'hyundai',model:'avante',year:2013}}},assertions:['الفئة والسيارة مفعّلتان داخل CUS-14','واجهة results القديمة غير مستخدمة']},
  {id:'C01-04',screenId:'CUS-14',state:'filtered',persona:'customer',mode:'customer',enter:{type:'action',actionId:'catalog.filters.apply',context:{filters:{condition:'new'},sort:'price'}}},
  {id:'C01-05',screenId:'CUS-03',state:'default',persona:'customer',mode:'customer',enter:{type:'action',actionId:'catalog.product.open',context:{productId:'part-002'}}}
 ]},
 {id:'FLOW-G01',title:'ضيف يبحث ويكمل الطلب بعد التسجيل',status:'review-with-implementation-fix',personas:['guest','customer'],steps:[
  {id:'G01-01',screenId:'SH-01',state:'default',persona:'guest',mode:'guest',enter:{type:'start'}},
  {id:'G01-02',screenId:'CUS-14',variant:'search-results',state:'default',persona:'guest',mode:'guest',enter:{type:'action',actionId:'home.search.name.submit',context:{query:'فلتر زيت'}},assertions:['البحث ظاهر كفلتر مطبق','CUS-14 مستخدمة بدل results القديمة']}
 ]}
]};

const reviewerScreenTitles={
 'SH-01':'الصفحة الرئيسية','SH-02':'تسجيل الدخول','SH-03':'الشروط والخصوصية','SH-05':'الحساب والإعدادات','SH-06':'العناوين','SH-07':'الإشعارات',
 'CUS-03':'تفاصيل القطعة','CUS-04':'العروض','CUS-05':'السلة','CUS-06':'إتمام الطلب','CUS-07':'طلباتي','CUS-08':'اختيار بديل','CUS-09':'تفاصيل الطلب','CUS-10':'الإرجاع','CUS-11':'التقييم والشكوى','CUS-12':'الخدمات','CUS-13':'كل الفئات','CUS-14':'كل القطع',
 'MER-01':'طلب صفة تاجر','MER-02':'مساحة التاجر','MER-04':'إدارة القطع','SUP-01':'طلب صفة مورد','SUP-02':'مساحة المورد','PRO-01':'طلب صفة مزود خدمة','PRO-02':'مساحة مزود الخدمة'
};
const reviewerInternalPages={'SH-01':'home','SH-02':'auth','SH-05':'account','CUS-03':'detail','CUS-04':'offers','CUS-05':'cart','CUS-06':'checkout','CUS-07':'orders','CUS-12':'services','CUS-13':'categories','CUS-14':'products','MER-02':'home','MER-04':'merchant-parts'};
const reviewerStatusLabels={'ready-for-review':'جاهز للمراجعة','review-with-implementation-fix':'يحتاج تصحيح ربط','review-with-known-design-issue':'مشكلة تصميم معروفة','blocked':'محجوب'};

let reviewerData=reviewerFallback,reviewerFlow=null,reviewerStepIndex=0,reviewerApplying=false;
const reviewerEl=id=>document.getElementById(id);
const reviewerCaps=id=>PERSONA_CAPABILITIES[id]||[];
const reviewerCanActAs=(current,required)=>required==='guest'?current==='guest':required&&reviewerCaps(required).every(cap=>reviewerCaps(current).includes(cap));
const reviewerFlowFits=(flow,current)=>flow.status!=='blocked'&&reviewerCanActAs(current,flow.steps?.[0]?.persona||flow.personas?.[0]);
const reviewerContext=(flow,index)=>flow.steps.slice(0,index+1).reduce((all,step)=>Object.assign(all,step.enter?.context||{}),{});

function reviewerProductParams(context,state){
 const vehicle=context.vehicle?{mk:context.vehicle.make||context.vehicle.mk,md:context.vehicle.model||context.vehicle.md,year:context.vehicle.year||context.vehicle.yr}:{};
 const params=productsCatalogParams({text:context.query,category:context.category,vin:context.vin,found:state!=='vin-empty'&&state!=='vin-error',...vehicle});
 if(context.filters)params.filters={cond:context.filters.condition||context.filters.cond||'',...context.filters};
 if(context.sort)params.sort=context.sort;
 if(state==='vin-empty')params.productsState='empty';
 if(state==='vin-error')params.productsState='error';
 return params;
}

function reviewerPickProduct(context){
 const category=CATS.find(c=>c.id===context.category),vehicle=context.vehicle;
 return L.find(item=>(!category||category.parts.includes(item.n))&&(!vehicle||(item.mk===(vehicle.make||vehicle.mk)&&item.md===(vehicle.model||vehicle.md))))||L[0];
}

function reviewerApplyStep(index){
 if(!reviewerFlow)return;
 reviewerStepIndex=Math.max(0,Math.min(index,reviewerFlow.steps.length-1));
 const step=reviewerFlow.steps[reviewerStepIndex],context=reviewerContext(reviewerFlow,reviewerStepIndex),notice=reviewerEl('review-stage-notice');
 reviewerApplying=true;
 if(step.persona&&!reviewerCanActAs(role,step.persona))setRole(step.persona,true);
 if(step.mode==='merchant'){S.store=true;S.mode='store';}else if(step.mode==='customer'||step.mode==='guest'){S.mode='shop';}
 S.back=[];
 notice.hidden=true;notice.textContent='';
 const page=reviewerInternalPages[step.screenId];
 if(!page){notice.textContent=`${step.screenId} موثقة في الرحلة، ودمج مصدرها داخل إطار المراجعة سيتم في المرحلة التالية.`;notice.hidden=false;}
 else if(step.screenId==='CUS-14')go(page,reviewerProductParams(context,step.state),false);
 else if(step.screenId==='CUS-03')go(page,{item:reviewerPickProduct(context).id},false);
 else if(step.screenId==='CUS-05'){
  const supplierCart=step.variant==='supplier-cart'||step.state==='supplier-cart'||step.mode==='merchant';
  S.cartRole=supplierCart?'merchant':'customer';
  S.cartState=supplierCart?'default':step.persona==='guest'?'guest':['empty','loading','error','offline'].includes(step.state)?step.state:'default';
  if(!supplierCart&&!S.cart.length)S.cart=[1,2,13].filter(id=>L.some(item=>item.id===id));
  go(page,{},false);
 }
 else if(step.screenId==='CUS-06'){S.logged=true;if(!S.cart.length)S.cart=L.slice(0,2).map(item=>item.id);go(page,{},false);}
 else if(step.screenId==='CUS-07'){S.logged=true;S.ordersState=step.state==='pending'?'default':step.state;if(!S.orders.some(order=>order.demo))S.orders.unshift(demoOrder());go(page,{},false);}
 else if(step.screenId==='SH-02'){S.authState=step.state==='otp'?'otp':'phone';go(page,{},false);}
 else go(page,{},false);
 reviewerApplying=false;
 reviewerRender();reviewerSyncUrl();
}

function reviewerRender(){
 if(!reviewerFlow)return;
 const step=reviewerFlow.steps[reviewerStepIndex],status=reviewerFlow.status;
 reviewerEl('flow-summary').textContent=reviewerFlow.title;
 reviewerEl('flow-status').textContent=reviewerStatusLabels[status]||status;
 reviewerEl('flow-status').dataset.status=status;
 reviewerEl('flow-progress').textContent=`${reviewerStepIndex+1} من ${reviewerFlow.steps.length}`;
 reviewerEl('flow-steps').innerHTML=reviewerFlow.steps.map((item,i)=>`<button type="button" class="flow-step" data-flow-step="${i}" ${i===reviewerStepIndex?'aria-current="step"':''}><span class="flow-step__number">${i+1}</span><span class="flow-step__copy"><b>${reviewerScreenTitles[item.screenId]||item.screenId}</b><small>${item.screenId}</small></span><span class="flow-step__state">${item.state||'default'}</span></button>`).join('');
 reviewerEl('flow-prev').disabled=reviewerStepIndex===0;reviewerEl('flow-next').disabled=reviewerStepIndex===reviewerFlow.steps.length-1;
 reviewerEl('flow-screen-id').textContent=step.screenId;reviewerEl('flow-inspector-title').textContent=reviewerScreenTitles[step.screenId]||step.screenId;
 reviewerEl('flow-state').textContent=[step.variant,step.state].filter(Boolean).join(' · ')||'default';
 reviewerEl('flow-action').textContent=step.enter?.actionId||step.enter?.type||'start';
 const context=step.enter?.context;reviewerEl('flow-context').textContent=context?JSON.stringify(context):'بلا سياق إضافي';
 reviewerEl('flow-assertion').textContent=step.assertions?.join(' · ')||'راجع امتداد الهوية البصرية، السياق، وسلوك الرجوع.';
 reviewerEl('review-stage-screen').textContent=step.screenId;reviewerEl('review-stage-title').textContent=reviewerScreenTitles[step.screenId]||step.screenId;
 reviewerEl('flow-steps').querySelector('[aria-current="step"]')?.scrollIntoView({block:'nearest'});
}

function reviewerAvailableFlows(){const matching=reviewerData.flows.filter(flow=>reviewerFlowFits(flow,role));return matching.length?matching:reviewerData.flows.filter(flow=>flow.status!=='blocked');}
function reviewerRefreshFlows(preferred,resetStep=false){
 const select=reviewerEl('flow-select'),flows=reviewerAvailableFlows();
 select.innerHTML=flows.map(flow=>`<option value="${flow.id}">${flow.id} · ${flow.title}</option>`).join('');select.disabled=false;
 const requested=preferred||new URLSearchParams(location.search).get('flow');reviewerFlow=flows.find(flow=>flow.id===requested)||flows[0];
 select.value=reviewerFlow.id;const rawStep=resetStep?1:Number(new URLSearchParams(location.search).get('step'));reviewerStepIndex=Number.isFinite(rawStep)&&rawStep>0?Math.min(rawStep-1,reviewerFlow.steps.length-1):0;
 reviewerApplyStep(reviewerStepIndex);
}
function reviewerSyncUrl(){try{const url=new URL(location.href);url.searchParams.set('flow',reviewerFlow.id);url.searchParams.set('step',String(reviewerStepIndex+1));history.replaceState(null,'',url);}catch{}}

reviewerEl('flow-select').addEventListener('change',event=>{reviewerFlow=reviewerData.flows.find(flow=>flow.id===event.target.value);reviewerStepIndex=0;reviewerApplyStep(0);});
reviewerEl('flow-steps').addEventListener('click',event=>{const button=event.target.closest('[data-flow-step]');if(button)reviewerApplyStep(Number(button.dataset.flowStep));});
reviewerEl('flow-prev').addEventListener('click',()=>reviewerApplyStep(reviewerStepIndex-1));reviewerEl('flow-next').addEventListener('click',()=>reviewerApplyStep(reviewerStepIndex+1));
document.addEventListener('spary:rolechange',()=>{if(!reviewerApplying)reviewerRefreshFlows(null,true);});

(async function reviewerInit(){
 try{const response=await fetch('FLOW-MANIFESTS.json',{cache:'no-store'});if(!response.ok)throw new Error(String(response.status));reviewerData=await response.json();}
 catch{reviewerData=reviewerFallback;reviewerEl('review-stage-notice').textContent='تعذّر تحميل السجل الكامل عند الفتح المباشر؛ المتاح الآن رحلتا البحث والفئات. افتح المشروع عبر خادم محلي لعرض الرحلات كلها.';reviewerEl('review-stage-notice').hidden=false;}
 reviewerRefreshFlows();
})();
}
