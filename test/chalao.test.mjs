import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,counters,plans,apply,bill,initialize,readState,transact,today,addDays,revision} from '../public/model.mjs';
import {parseLocal,canUseLocal,bindActiveSlot} from '../public/parse.mjs';
import {whatsappIntent} from '../public/whatsapp.mjs';
import {parseRequest,appHandler} from '../src/server.mjs';
const date='2026-11-27', tomorrow='2026-11-28', month='2026-11';
const order={kind:'order',date:tomorrow,customer:'g0',plan:[{batch:'early',qty:12},{batch:'late',qty:8}],message:'Namaste!'};
test('seeded commitments and drafts match the brief',()=>{
 const db=seed(date);
 assert.equal(db.customers.filter(p=>p.daily===4).length,8);
 assert.equal(db.records.filter(r=>r.status==='decision').length,3);
 assert.deepEqual(Object.keys({early:0,late:0,dinner:0}).map(k=>counters(db,tomorrow,k).confirmed),[28,22,25]);
 assert.deepEqual(plans(db,tomorrow,'lunch',20),[[{batch:'early',qty:12}],order.plan]);
 assert.equal(plans(db,date,'lunch',20)[1][0].qty,16);
});
test('reserve, accept and decline affect exactly the linked balance and capacity',()=>{
 const db=seed(date);
 const held=apply(db,order,date);
 const group=held.records.find(r=>r.status==='reserved').group;
 assert.deepEqual(counters(held,tomorrow,'early'),{confirmed:28,reserved:12,free:0,capacity:40});
 assert.deepEqual(bill(db,'g0',month),bill(held,'g0',month));
 assert.throws(()=>apply(held,order,date),/Capacity changed/);
 const confirmed=apply(held,{kind:'status',id:group,group:true,status:'confirmed'},date);
 assert.deepEqual(counters(confirmed,tomorrow,'early'),{confirmed:40,reserved:0,free:0,capacity:40});
 assert.equal(bill(confirmed,'g0',month).charges-bill(db,'g0',month).charges,2400);
 const declined=apply(held,{kind:'status',id:group,group:true,status:'declined'},date);
 assert.deepEqual(counters(declined,tomorrow,'late'),counters(db,tomorrow,'late'));
 assert.deepEqual(bill(declined,'g0',month),bill(db,'g0',month));
});
test('subscription changes begin on the effective date and never rewrite historical charges or payments',()=>{
 const db=seed(date), action={kind:'revision',customer:'s0',date:tomorrow,scope:'recurring',meal:'lunch',qty:2,direction:-1};
 const next=apply(db,action,date);
 assert.deepEqual(next.records.filter(r=>r.date<tomorrow),db.records.filter(r=>r.date<tomorrow));
 assert.deepEqual(next.payments,db.payments);
 assert.equal(bill(db,'s0',month).charges-bill(next,'s0',month).charges,720);
 assert.equal(counters(next,tomorrow,'early').confirmed,26);
 assert.equal(counters(next,tomorrow,'early').free,14);
 const one=apply(db,{...action,scope:'once'},date);
 assert.equal(bill(db,'s0',month).charges-bill(one,'s0',month).charges,240);
 assert.equal(one.records.find(r=>r.id==='s0-2026-11-29').qty,4);
 assert.throws(()=>revision(db,{...action,qty:5},date),/larger/);
 assert.throws(()=>revision(db,{...action,meal:'dinner'},date),/No editable/);
 const held=apply(db,order,date);
 assert.throws(()=>revision(held,{...action,direction:1},date),/exceeds capacity/);
});
test('reload and undo restore the complete records and reject stale confirmation',()=>{
 let saved;
 const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value;}};
 const initial=readState(storage);
 const d=today(), nextDay=addDays(d,1);
 const held=transact({...order,date:nextDay,expected:0},storage);
 assert.deepEqual(readState(storage),held);
 assert.throws(()=>transact({...order,date:nextDay,expected:0},storage),/workspace changed/);
 const group=held.db.records.find(r=>r.status==='reserved').group;
 const accepted=transact({kind:'status',group:true,id:group,status:'confirmed'},storage);
 assert.equal(counters(accepted.db,nextDay,'early').confirmed,40);
 assert.deepEqual(transact({kind:'undo'},storage).db,held.db);
 assert.deepEqual(transact({kind:'undo'},storage).db,initial.db);
});
test('mixed-language commands clarify names, dates, uncertain quantities and corrections',()=>{
 const customers=seed(date).customers;
 const parse=text=>parseLocal(text,customers,date);
 assert.equal(parse('Kal 20 extra lunch kar sakte hain?').date,tomorrow);
 assert.equal(parse('Later slot wala option. Customer se pooch lo.').select,'full');
 assert.deepEqual(parse('Sharma ji ke kal se do tiffin kam').candidates,['s0','s1']);
 assert.deepEqual(parse('Sector 14 wale.').candidates,['s0']);
 assert.equal(parse('शर्मा जी के कल से दो टिफिन कम').qty,2);
 assert.equal(parse('Sharma ji ke kal se do tiffin kam').scope,'recurring');
 assert.equal(parse('sirf kal').scope,'once');
 assert.equal(parse('Nahi, do nahi teen').qty,3);
 assert.equal(parse('Lunch nahi, dinner').meal,'dinner');
 assert.equal(parse('Kal do ya bees extra lunch kar sakte hain?').unsureQty,true);
 assert.equal(parse('Today or tomorrow for lunch?').dateConflict,true);
 assert.equal(parse('Haan, confirm karo').kind,'confirm');
});

test('conversational fillers and transcription variants keep names, localities and intent intact',()=>{
  const parse=text=>parseLocal(text,seed(date).customers,date);
  const command=parse('Hello Suvaak, arre suno, ek kaam karo bhai, Raajesh Sarma ke kal se actually दो tifin कम, please');
  assert.equal(command.kind,'revision');
  assert.equal(command.date,tomorrow);
  assert.equal(command.qty,2);
  assert.deepEqual(command.candidates,['s0']);
  assert.deepEqual(parse('umm, Nehaa Sharma, em gee road wale').candidates,['s1']);
  assert.deepEqual(parse('सुनो, सैक्टर चौदह वाले').candidates,['s0']);
  assert.deepEqual(parse('secktor १४० wale').candidates,[]);
});

test('same-field corrections replace the rejected value and preserve explicit alternatives',()=>{
  const parse=text=>parseLocal(text,seed(date).customers,date);
  const next=addDays(date,2);
  assert.equal(parse('kal nahi parso').date,next);
  assert.equal(parse('कल नहीं परसों').date,next);
  assert.equal(parse('do nahi teen tiffin').qty,3);
  assert.equal(parse('20 nahi १५ lunch').qty,15);
  assert.equal(parse('no wait 3').qty,3);
  assert.equal(parse('20 lunch, no wait 15, no wait 16').qty,16);
  assert.equal(parse('lunch nahi dinner').meal,'dinner');
  const full=parse('Arre kal nahi parson 20 nahi 15 lunch chahiye');
  assert.deepEqual({kind:full.kind,date:full.date,qty:full.qty,meal:full.meal},{kind:'order',date:next,qty:15,meal:'lunch'});
  assert.equal(parse('kal ya parson').dateConflict,true);
  assert.equal(parse('do ya teen').unsureQty,true);
  assert.equal(parse('kal 3 lunches nahi chahiye').negated,true);
  assert.equal(parse('kal 3 lunches nahi chahiye').kind,null);
});

test('colloquial Roman and Devanagari kitchen queries and group messages stay local',()=>{
  const parse=text=>parseLocal(text,seed(date).customers,date);
  assert.equal(parse('Suno, aaj ka hisaab batao').kind,'report');
  assert.equal(parse('आज का हिसाब बताओ').kind,'report');
  assert.equal(parse('aaj kitna banana hai?').kind,'prep');
  assert.equal(parse('आज कितने लंच बनाने हैं?').meal,'lunch');
  assert.deepEqual(whatsappIntent('Sabko msg bhej do ki kal ki delivery late hogi'),{
    kind:'announcement',type:'timing',message:'kal ki delivery late hogi'
  });
  assert.equal(whatsappIntent('सबको मैसेज भेज दो आज की डिलीवरी 2 बजे है').message,'आज की डिलीवरी 2 बजे है');
});

test('locality replies resolve a customer without supplying a tiffin quantity',()=>{
 const parse=text=>parseLocal(text,seed(date).customers,date);
 for(const text of ['Sector 14','Sector चौदह wale','सेक्टर १४ वाले','Sector fourteen?']){
   const reply=parse(text);
   assert.deepEqual(reply.candidates,['s0']);
   assert.equal(reply.qty,null);
   assert.equal(reply.kind,null);
 }
 const combined=parse('Sector चौदह wale Sharma ji ke kal se do tiffin kam');
 assert.equal(combined.qty,2);
});

test('offline intent classification handles customer creation, counts and lookups across scripts',()=>{
  const customers=[{id:'om',name:'Om',locality:'Pune'},{id:'gita',name:'Gita Patil',locality:'Sector 14'}];
  const parse=text=>parseLocal(text,customers,date);
  for(const [text,name] of [['एक नया कस्टमर ऐड करो',''],['naya customer jodo Gita','Gita'],['Add a customer named Gita Patil','Gita Patil'],['ग्राहक जोड़ो गीता','गीता']]){
    assert.equal(parse(text).kind,'customer-add');
    assert.equal(parse(text).name,name);
  }
  for(const [text,wantedDate] of [['आज कितने टिफिंस बनाने हैं',date],['kal kitne tiffin banane hain',tomorrow],['How many meals should we make tomorrow?',tomorrow]]){
    assert.equal(parse(text).kind,'prep');
    assert.equal(parse(text).date,wantedDate);
  }
  for(const [text,id] of [['ओम के कितने टिफिंस है','om'],['Gita ka bill batao','gita'],['How many tiffins does Om have today?','om'],['Show payment status for Gita','gita']]){
    assert.equal(parse(text).kind,'customer-query');
    assert.deepEqual(parse(text).candidates,[id]);
  }
  assert.equal(parse('Show Zoya’s bill').name,'Zoya');
  assert.deepEqual(parse('Show Zoya’s bill').candidates,[]);
  assert.equal(parse('How many tiffins?').kind,'prep');
  assert.equal(parse('How many meals can we make tomorrow?').kind,'capacity-query');
  assert.equal(parse('Which date?').kind,'read-unknown');
  assert.equal(parse('आज कितने पेंडिंग ऑर्डर्स हैं').kind,'orders-query');
  assert.equal(parse('Show payments').kind,'payments-query');
  assert.equal(parse('Kal 20 extra lunch kar sakte hain?').kind,'capacity');
  assert.equal(bindActiveSlot('दो नहीं तीन टिफ़िन',parse('दो नहीं तीन टिफ़िन'),'qty'),3);
  assert.equal(bindActiveSlot('Sector 14',parse('Sector 14'),'qty'),null);
});

test('two relative delivery dates stay unresolved until the user chooses one',()=>{
 const parse=text=>parseLocal(text,seed(date).customers,date);
 for(const text of ['Kal ya parson 20 lunch chahiye','कल या परसों 20 लंच','Tomorrow or day after tomorrow']){
   const result=parse(text);
   assert.equal(result.date,null);
   assert.equal(result.dateConflict,true);
   assert.deepEqual(result.dateOptions,[tomorrow,addDays(date,2)]);
 }
 assert.equal(parse('day after tomorrow').date,addDays(date,2));
});

test('confirmation phrases never yield a quantity',()=>{
 for(const text of ['Confirm','Haan, confirm kar do','confirm kar do','yes confirm','yes confirm?','हाँ, कन्फर्म कर दो','हाँ, पक्का कर दो']){
   const result=parseLocal(text,seed(date).customers,date);
   assert.equal(result.kind,'confirm');
   assert.equal(result.qty,null);
 }
});

test('voice routing separates queries, saved-order cancellation, and subscription changes',()=>{
  const parse=text=>parseLocal(text,seed(date).customers,date);
  assert.equal(parse('Koi naya order hai kya?').kind,'orders-query');
  for(const text of ["Cancel Aarav Mehta's lunch order for tomorrow",'कल का लंच ऑर्डर रद्द करो']){
    assert.equal(parse(text).kind,'saved-order-cancel');
    assert.equal(parse(text).date,tomorrow);
  }
  assert.equal(parse('Pause Rajesh Sharma’s lunch order').kind,'subscription-pause');
  assert.equal(parse('Resume Rajesh Sharma’s lunch order').kind,'subscription-resume');
  assert.equal(parse('Rajesh Sharma ke kal se do tiffin kam kar do').kind,'revision');
  for(const text of ['Total kitna payment baaki hai?','Kitne paise baaki hain?']){
    assert.equal(parse(text).kind,'payments-query');
  }
  assert.equal(parse('Cancel that').kind,'cancel');
  assert.equal(parse('Last change undo kar do').kind,'undo');
});

test('compound do is a verb ending while a standalone do remains a quantity',()=>{
  const parse=text=>parseLocal(text,seed(date).customers,date);
  for(const ending of ['bata do','bhej do','badha do','hata do','de do','बता दो','भेज दो','बढ़ा दो','हटा दो','दे दो']){
    assert.equal(parse(ending).qty,null,ending);
    assert.equal(parse('ek tiffin '+ending).qty,1,ending);
  }
  assert.equal(parse('do tiffin bhej do').qty,2);
});

test('payment recording requires an explicit cue and retains the amount and payer',()=>{
  const parse=text=>parseLocal(text,seed(date).customers,date);
  const ambiguous=parse('Sharma ji ne 1500 de diye');
  assert.equal(ambiguous.kind,'payment-record');
  assert.deepEqual(ambiguous.candidates,['s0','s1']);
  assert.equal(ambiguous.amount,1500);
  for(const [text,amount] of [['आज राजेश शर्मा ने १५०० रुपये दिए',1500],['Record a ₹500 payment from Rajesh Sharma today',500],['Record a ₹1,500 payment from Rajesh Sharma today',1500]]){
    const result=parse(text);
    assert.equal(result.kind,'payment-record');
    assert.deepEqual(result.candidates,['s0']);
    assert.equal(result.amount,amount);
    assert.equal(result.date,date);
  }
  assert.notEqual(parse('Sharma ji 1500').kind,'payment-record');
  assert.notEqual(parse('Sharma ji ne 2 tiffin de diye').kind,'payment-record');
  assert.equal(parse('Record a ₹500.50 payment from Rajesh today').amount,null);
  assert.equal(parse('Record a negative ₹500 payment from Rajesh today').amount,null);
  assert.equal(parse('Record a -₹500 payment from Rajesh today').amount,null);
});

test('locality matching uses complete sector numbers and conflicting scope stays unresolved',()=>{
  const customers=seed(date).customers;
  const area=parseLocal('Sector 140 wale',customers,date);
  assert.deepEqual(area.candidates,[]);
  assert.equal(area.unmatchedLocality,true);
  assert.equal(canUseLocal(area,{kind:'revision'}),true);
  const command=parseLocal('Sharma ji ke sirf kal se roz do tiffin kam',customers,date);
  assert.equal(command.kind,'revision');
  assert.equal(command.scopeConflict,true);
  assert.equal(command.scope,null);
});

test('local parsing handles complete commands and recognized replies, with fallback for unresolved language',()=>{
 const parse=text=>parseLocal(text,seed(date).customers,date);
 assert.equal(canUseLocal(parse('Kal 20 extra lunch kar sakte hain?'),null),true);
 assert.equal(canUseLocal(parse('Sharma ji ke kal se do tiffin kam'),null),true);
 assert.equal(canUseLocal(parse('Sector चौदह wale'),{kind:'revision'}),true);
 assert.equal(canUseLocal(parse('Kal ya parson lunch chahiye'),null),true);
 assert.equal(canUseLocal(parse('Order chahiye'),null),false);
 assert.equal(canUseLocal(parse('Make the usual arrangement'),{kind:'order'}),false);
});
test('parser endpoint refuses to expose an unconfigured model',async()=>{
 const request=new Request('http://localhost/api/parse',{method:'POST',body:'{"text":"kal"}'});
 assert.equal((await parseRequest(request,{})).status,503);
 const statusRequest=new Request('http://localhost/api/status');
 assert.deepEqual(await (await appHandler({}).fetch(statusRequest,{})).json(),{coarenaConfigured:false});
 assert.deepEqual(await (await appHandler({}).fetch(statusRequest,{COARENA_API_KEY:'test-only-key'})).json(),{coarenaConfigured:true});
 assert.equal((await appHandler({}).fetch(new Request('http://localhost/api/status',{method:'POST'}),{})).status,405);
});

test('delivery completion preserves cooking capacity and bill totals and closes subscription edits',()=>{
  const db=seed(date);
  const id='s0-'+date;
  const completed=apply(db,{kind:'delivery',id},date);
  assert.equal(completed.records.find(r=>r.id===id).status,'completed');
  assert.deepEqual(counters(completed,date,'early'),counters(db,date,'early'));
  assert.deepEqual(bill(completed,'s0',month),bill(db,'s0',month));
  assert.throws(()=>apply(completed,{kind:'delivery',id},date),/confirmed/);
  assert.throws(()=>apply(db,{kind:'delivery',id:'s0-'+tomorrow},date),/future/);
  assert.throws(()=>apply(completed,{kind:'revision',date,customer:'s0',scope:'once',meal:'lunch',qty:1,direction:-1},date),/No editable/);
});

test('payments update only the intended customer and month and reject invalid or excessive amounts',()=>{
  const db=seed(date);
  const before=bill(db,'s0',month);
  const action={kind:'payment',customer:'s0',date,amount:1200};
  const paid=apply(db,action,date);
  assert.deepEqual(bill(paid,'s0',month),{charges:before.charges,payments:before.payments+1200,balance:before.balance-1200});
  assert.deepEqual(bill(paid,'s1',month),bill(db,'s1',month));
  assert.deepEqual(paid.records,db.records);
  assert.throws(()=>apply(db,{...action,date:tomorrow},date),/date/);
  assert.throws(()=>apply(db,{...action,amount:1.5},date),/whole rupee/);
  assert.throws(()=>apply(db,{...action,amount:before.balance+1},date),/balance/);
});
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

async function clientHarness({initial=[['chalao-workspace-v1',JSON.stringify({db:seed(today()),history:[],version:0})]],speech={},timers={},localOnly=false,onboarding=false,storageBlocked=false,navigator={}}={}){
  const registry=new Map(), storage=new Map(initial), parseCalls=[];
  const nodes=new Map();
  const stub=selector=>{
    if(selector==='#whatsapp-draft'||selector==='[data-field]')return null;
    if(!nodes.has(selector))nodes.set(selector,{
      innerHTML:'',value:selector==='#language'?'Hinglish':'',dataset:{},attrs:{},
      get valueAsNumber(){return this.value===''?NaN:Number(this.value);},
      set valueAsNumber(value){this.value=String(value);},
      addEventListener(event,fn){registry.set(selector+event,fn);},
      focus(){},scrollIntoView(){},getClientRects(){return [];},setAttribute(name,value){this.attrs[name]=value}
    });
    return nodes.get(selector);
  };
  const browserStorage={getItem:key=>storage.get(key),setItem(key,value){
    if(storageBlocked&&key==='chalao-settings-v1')throw new Error('Storage blocked');
    storage.set(key,value);
  }};
  const window={addEventListener(){},scrollTo(){},open(){},...speech};
  if(onboarding)for(const selector of ['#welcome-setup','#welcome-guide']){
    Object.assign(stub(selector),{open:false,showModal(){this.open=true;},close(){this.open=false;}});
  }
  if(localOnly)stub('html').dataset.localOnly='true';
  const context=vm.createContext({
    window,navigator,document:{documentElement:stub('html'),querySelector:stub,querySelectorAll:()=>[],
      addEventListener(event,fn){registry.set(event,fn);}},
    localStorage:browserStorage,structuredClone,crypto:{randomUUID},setTimeout,clearTimeout,...timers,
    fetch:async(path)=>{if(path==='/api/parse')parseCalls.push(path);return {ok:false};},AbortSignal,console
  });
  let scripts='';
  for(const file of ['model','parse','whatsapp','app']){
    scripts+='\n'+(await readFile(new URL('../public/'+file+'.mjs',import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/^export /gm,'');
  }
  vm.runInContext(scripts,context);
  const click=(act,arg='')=>registry.get('click')({target:{closest:()=>({dataset:{act,arg}})}});
  const send=(text,signal={})=>vm.runInContext('handle('+JSON.stringify(text)+','+JSON.stringify(signal)+')',context);
  return {registry,stub,browserStorage,parseCalls,click,send,context};
}

test('client command controls run both scenarios from review through persisted updates',async()=>{
  const {registry,stub,browserStorage,parseCalls,click,send,context}=await clientHarness();
  assert.match(stub('#heading').innerHTML,/>Today</);
  // Phase 1: Home and language routing stay separate from the existing order workflows.
  assert.match(stub('#view').innerHTML,/>58<.*Meals to prepare/);
  assert.match(stub('#view').innerHTML,/3 orders need your attention/);
  assert.doesNotMatch(stub('#view').innerHTML,/class="stats"/);
  assert.equal((stub('#mobile-nav').innerHTML.match(/data-act="nav"/g)||[]).length,4);
  assert.doesNotMatch(stub('#assistant').innerHTML,/data-act="undo"/);
  await click('home-day','tomorrow');
  assert.match(stub('#view').innerHTML,/>75</);
  assert.match(stub('#view').innerHTML,/all-caught-up/);
  await click('home-day','today');
  stub('#language').value='Hindi';
  registry.get('change')({target:{id:'language'}});
  assert.match(stub('#mobile-nav').innerHTML,/ऑर्डर/);
  assert.match(stub('#view').innerHTML,/टिफिन बनाने हैं/);
  stub('#language').value='Hinglish';
  registry.get('change')({target:{id:'language'}});
  await click('review-orders');
  assert.match(stub('#heading').innerHTML,/class="back-button" data-act="orders-back"/);
  for(const [lang,label] of [['English','Back'],['Hindi','वापस'],['Hinglish','Back']]){
    stub('#language').value=lang;
    registry.get('change')({target:{id:'language'}});
    assert.ok(stub('#heading').innerHTML.includes(label));
  }
  await click('orders-back');
  assert.equal(stub('#main-content').dataset.tab,'home');
  assert.match(stub('#view').innerHTML,/data-act="review-orders"/);
  await click('nav','orders');
  assert.doesNotMatch(stub('#heading').innerHTML,/orders-back/);
  await click('nav','home');
  await click('review-orders');
  assert.match(stub('#view').innerHTML,/New orders/);
  assert.ok(stub('#view').innerHTML.indexOf('New orders')<stub('#view').innerHTML.indexOf('Cooking'));
  assert.match(stub('#view').innerHTML,/<details id="whatsapp-panel" class="panel-disclosure message-composer">/);
  assert.match(stub('#view').innerHTML,/<details class="panel-disclosure"><summary>/);
  await click('nav','customers');
  assert.match(stub('#view').innerHTML,/id="customer-search"/);
  registry.get('#viewinput')({target:{id:'customer-search',value:'Sector 14'}});
  assert.match(stub('#customer-list').innerHTML,/Rajesh Sharma/);
  assert.doesNotMatch(stub('#customer-list').innerHTML,/Neha Sharma/);
  registry.get('#viewinput')({target:{id:'customer-search',value:'unmatched area'}});
  assert.match(stub('#customer-list').innerHTML,/Customer nahi mila/);
  registry.get('#viewinput')({target:{id:'customer-search',value:''}});
  await click('nav','payments');
  assert.match(stub('#view').innerHTML,/Payment history/);
  assert.match(stub('#view').innerHTML,/Estimated unpaid amount/);
  assert.match(stub('#view').innerHTML,/<details class="list-disclosure payment-row">/);
  registry.get('change')({target:{id:'bill-month',value:'2000-01',dataset:{}}});
  assert.match(stub('#view').innerHTML,/Is mahine koi bill nahi hai/);
  registry.get('change')({target:{id:'bill-month',value:today().slice(0,7),dataset:{}}});
  assert.match(stub('#view').innerHTML,/data-act="payment"/);
  await click('nav','home');
  await send('confirm kar do',{voice:true});
  assert.equal(readState(browserStorage).version,0);
  assert.doesNotMatch(stub('#assistant').innerHTML,/confirmation-card/);
  await send('Kal ya parson 16 lunch chahiye');
  assert.match(stub('#assistant').innerHTML,/Kaunsi date:/);
  assert.equal((stub('#assistant').innerHTML.match(/data-act="pick-date"/g)||[]).length,2);
  await send('Kal');
  assert.match(stub('#assistant').innerHTML,/12 meals at 12:30 PM aur 4 meals at 1:30 PM/);
  await click('cancel');
  await send('Kal 20 extra lunch kar sakte hain?');
  assert.match(stub('#assistant').innerHTML,/12 meals at 12:30 PM aur 8 meals at 1:30 PM/);
  assert.match(stub('#assistant').innerHTML,/Partial plan/);
  assert.equal((stub('#assistant').innerHTML.match(/data-act="plan"/g)||[]).length,2);
  assert.doesNotMatch(stub('#assistant').innerHTML,/data-field=/);
  assert.equal(readState(browserStorage).version,0);
  await send('Later slot wala option. Customer se pooch lo.');
  assert.match(stub('#assistant').innerHTML,/Kis customer/);
  await send('Aarav Mehta');
  assert.match(stub('#assistant').innerHTML,/confirmation-preview.*₹0.*\+₹2,400.*data-act="confirm"/);
  assert.match(stub('#assistant').innerHTML,/<details class="assistant-details">/);
  assert.match(stub('#assistant').innerHTML,/Confirm change/);
  assert.equal(readState(browserStorage).version,0);
  await click('cancel');
  assert.equal(readState(browserStorage).version,0);
  await send('Kal 20 extra lunch kar sakte hain?');
  await click('plan','1');
  await send('Aarav Mehta');
  await click('confirm');
  assert.match(stub('#view').innerHTML,/Awaiting Customer Reply/);
  assert.match(stub('#assistant').innerHTML,/data-act="undo"/);
  await click('nav','home');
  await click('home-day','tomorrow');
  assert.match(stub('#view').innerHTML,/1 order ko customer ke jawab ka intezaar/);
  assert.doesNotMatch(stub('#view').innerHTML,/all-caught-up/);
  await click('review-orders');
  assert.match(stub('#heading').innerHTML,/data-act="orders-back"/);
  const group=readState(browserStorage).db.records.find(r=>r.status==='reserved').group;
  await click('accept',group);
  assert.equal(counters(readState(browserStorage).db,addDays(today(),1),'late').confirmed,30);
  await send('Sharma ji ke kal se do tiffin kam');
  assert.match(stub('#assistant').innerHTML,/Kaunse Sharma ji/);
  assert.match(stub('#assistant').innerHTML,/MG Road/);
  const versionBeforeReview=readState(browserStorage).version;
  await send('Haan, confirm kar do',{voice:true});
  assert.match(stub('#assistant').innerHTML,/Kaunse Sharma ji/);
  assert.equal(readState(browserStorage).version,versionBeforeReview);
  await send('Sector चौदह wale',{voice:true});
  assert.match(stub('#assistant').innerHTML,/confirmation-preview.*Rajesh Sharma.*Sector 14.*4 → 2.*-₹[\d,]+.*data-act="confirm"/);
  await send('yes confirm');
  assert.equal(readState(browserStorage).version,versionBeforeReview);
  await send('Nahi, do nahi teen');
  assert.match(stub('#assistant').innerHTML,/4 → 1/);
  await send('confirm kar do',{voice:true,confidence:0.4});
  assert.equal(readState(browserStorage).version,versionBeforeReview);
  await send('Haan, confirm kar do',{voice:true,confidence:0.9});
  assert.equal(counters(readState(browserStorage).db,addDays(today(),1),'early').confirmed,37);
  await send('Undo that');
  assert.equal(counters(readState(browserStorage).db,addDays(today(),1),'early').confirmed,40);
  assert.equal(parseCalls.length,0);
  await send('Make the usual arrangement');
  assert.equal(parseCalls.length,1);
  await click('dismiss');

  await click('nav','today');
  await click('delivery-filter','confirmed');
  assert.match(stub('#view').innerHTML,/Mark delivered/);
  await click('deliver','e0');
  assert.match(stub('#assistant').innerHTML,/Mark delivery complete/);
  assert.equal(readState(browserStorage).db.records.find(row=>row.id==='e0').status,'confirmed');
  await click('confirm');
  assert.equal(readState(browserStorage).db.records.find(row=>row.id==='e0').status,'completed');
  await click('delivery-filter','completed');
  assert.match(stub('#view').innerHTML,/Aarav Mehta/);

  const month=today().slice(0,7);
  const balance=bill(readState(browserStorage).db,'s0',month).balance;
  await click('open-bills',month);
  await click('payment','s0');
  stub('#payment-amount').valueAsNumber=100;
  stub('#payment-date').value=today();
  await click('review-payment');
  assert.match(stub('#assistant').innerHTML,/Confirm payment/);
  assert.equal(bill(readState(browserStorage).db,'s0',month).balance,balance);
  await click('confirm');
  assert.equal(bill(readState(browserStorage).db,'s0',month).balance,balance-100);
  await send('Undo that');
  assert.equal(bill(readState(browserStorage).db,'s0',month).balance,balance);
  await send('Undo that');
  assert.equal(readState(browserStorage).db.records.find(row=>row.id==='e0').status,'confirmed');

  // Restore the seeded slot capacity before checking the 25-of-20 shortfall.
  await click('undo');
  await click('undo');
  await click('nav','home');
  await send('Kal ya parson');
  assert.match(stub('#assistant').innerHTML,/standalone-date/);
  await send('Kal');
  assert.match(stub('#assistant').innerHTML,/ke liye kya karna hai/);
  await send('25 lunch chahiye');
  await send('full');
  assert.match(stub('#assistant').innerHTML,/25 mein se 20 hold karein \(5 kam\)/);
  assert.doesNotMatch(stub('#assistant').innerHTML,/data-act="confirm"/);
  await click('plan','1');
  await send('Aarav Mehta');
  assert.match(stub('#assistant').innerHTML,/data-act="confirm"/);
  await click('cancel');
  await send('Sharma ji ke sirf kal se roz do tiffin kam');
  assert.match(stub('#assistant').innerHTML,/Sirf ek din, ya mahine ke aakhir tak roz/);
  await click('scope','once');
  await send('Sector 140 wale');
  assert.match(stub('#assistant').innerHTML,/Kaunse Sharma ji/);
  await send('Sector 14 wale');
  assert.match(stub('#assistant').innerHTML,/4 → 2/);
  const beforeHindiConfirmation=readState(browserStorage).version;
  await send('हाँ, पक्का कर दो',{voice:true,confidence:0.9});
  assert.equal(readState(browserStorage).version,beforeHindiConfirmation+1);
  await click('undo');

  const beforeWhatsApp=readState(browserStorage);
  const beforeFetch=parseCalls.length;
  await click('nav','orders');
  registry.get('#viewinput')({target:{id:'inbox-message',value:'Undo that\nAarav Mehta: confirm kar do'}});
  await click('paste');
  assert.match(stub('#assistant').innerHTML,/Undo that/);
  assert.doesNotMatch(stub('#assistant').innerHTML,/data-act="confirm"/);
  assert.deepEqual(readState(browserStorage),beforeWhatsApp);
  assert.equal(parseCalls.length,beforeFetch);
  await click('edit-import');
  registry.get('#viewinput')({target:{id:'inbox-message',value:'Aarav Mehta: 2 lunch\nIsha Kapoor: 3 dinner'}});
  await click('paste');
  assert.match(stub('#assistant').innerHTML,/Chune hue jawab save karein/);
  await click('confirm');
  assert.equal(readState(browserStorage).history.length,beforeWhatsApp.history.length+1);
  assert.equal(readState(browserStorage).db.whatsappImportKeys.length,2);
  await click('undo');
  assert.deepEqual(readState(browserStorage).db,beforeWhatsApp.db);

  await click('nav','home');
  await send('Sabko WhatsApp group mein bhej do ki aaj lunch mein rajma chawal aur 4 roti hai, 11:30 tak confirm kar dein',{voice:true});
  assert.match(stub('#assistant').innerHTML,/11:30 tak jawab dein/);
  assert.match(stub('#assistant').innerHTML,/rajma chawal aur 4 roti/);
  await click('confirm');
  assert.match(stub('#assistant').innerHTML,/api\.whatsapp\.com\/send\?text=/);
  assert.equal(readState(browserStorage).db.whatsappDrafts[0].opened,true);
  await click('undo');
  assert.deepEqual(readState(browserStorage).db,beforeWhatsApp.db);
  await send('Unpaid customers ko payment reminder bhej do',{voice:true});
  assert.match(stub('#assistant').innerHTML,/Rajesh Sharma/);
  await click('review-reminder','s0');
  assert.match(stub('#assistant').innerHTML,/₹480/);
  assert.match(stub('#assistant').innerHTML,/Number jodein/);
  await click('customer-phone','s0');
  stub('#customer-whatsapp-phone').value='+91 98765 43210';
  await click('save-customer-phone');
  assert.match(stub('#assistant').innerHTML,/wa\.me\/919876543210\?text=/);
  await click('reminder-open');
  assert.match(stub('#assistant').innerHTML,/wa\.me\/919876543210\?text=/);
  await click('cancel');
  await click('undo');
  assert.equal(parseCalls.length,beforeFetch);
  await click('open-bills',month);

  // Phase 3: profile preferences are isolated from workspace transactions.
  const coreBefore=readState(browserStorage);
  await click('settings-open');
  assert.match(stub('#heading').innerHTML,/Profile &amp; Settings/);
  assert.match(stub('#view').innerHTML,/Undo history/);
  assert.equal((stub('#mobile-nav').innerHTML.match(/data-act="nav"/g)||[]).length,4);
  stub('#profile-kitchen').value='Om Kitchen';
  stub('#profile-owner').value='Om';
  stub('#profile-area').value='Sector 14';
  registry.get('#viewsubmit')({target:{id:'profile-form'},preventDefault(){}});
  assert.match(stub('#view').innerHTML,/Om Kitchen/);
  await click('set-theme','dark');
  assert.equal(stub('html').attrs['data-theme'],'dark');
  assert.equal(stub('meta[name="theme-color"]').attrs.content,'#101C29');
  await click('toggle-readback');
  const prefs=()=>JSON.parse(browserStorage.getItem('chalao-settings-v1'));
  assert.equal(prefs().voiceFeedback,false);
  registry.get('change')({target:{id:'profile-language',value:'Hindi'}});
  assert.equal(prefs().language,'Hindi');
  assert.equal(stub('#language').value,'Hindi');
  assert.match(stub('#view').innerHTML,/रसोई की प्रोफ़ाइल/);
  assert.equal(vm.runInContext('readPreferences().theme',context),'dark');
  assert.equal(vm.runInContext('readPreferences().kitchenName',context),'Om Kitchen');
  assert.deepEqual(readState(browserStorage),coreBefore);
  await click('settings-back');
  assert.match(stub('#view').innerHTML,/id="bill-month"/);
  await click('settings-open');
  await click('reset-confirm'); // Must be armed first.
  assert.deepEqual(readState(browserStorage),coreBefore);
  await click('reset-arm');
  assert.match(stub('#view').innerHTML,/id="reset-confirm"/);
  assert.deepEqual(readState(browserStorage),coreBefore);
  await click('reset-cancel');
  assert.deepEqual(readState(browserStorage),coreBefore);
  await click('reset-arm');
  await click('reset-confirm');
  const reset=readState(browserStorage);
  assert.equal(reset.version,coreBefore.version+1);
  assert.equal(reset.history.length,0);
  assert.equal(reset.db.records.filter(row=>row.status==='reserved').length,1);
  assert.deepEqual({...reset.db,records:reset.db.records.filter(row=>row.status!=='reserved')},seed(today()));
  assert.equal(prefs().theme,'dark');
  assert.equal(prefs().kitchenName,'Om Kitchen');
  assert.equal(prefs().voiceFeedback,false);
  await click('set-theme','light');
  assert.equal(stub('html').attrs['data-theme'],'light');
  await click('settings-back');
  await click('nav','home');
  assert.match(stub('#view').innerHTML,/>58</);
});


test('malformed workspace storage boots with a clean sample and discards invalid undo history',async()=>{
  const key='chalao-workspace-v1';
  const {stub,browserStorage}=await clientHarness({initial:[[key,'{broken JSON']]});
  assert.match(stub('#view').innerHTML,/Meals to prepare/);
  assert.equal(readState(browserStorage).version,0);
  browserStorage.setItem(key,JSON.stringify({db:{customers:[],records:[null],payments:[]},history:[],version:0}));
  assert.equal(initialize(browserStorage).db.customers.length,14);
  browserStorage.setItem(key,JSON.stringify({db:seed(today()),history:[null,{}],version:3}));
  assert.deepEqual(readState(browserStorage).history,[]);
});

test('a stale review offers Review again and requires a fresh confirmation',async()=>{
  const {click,stub,browserStorage}=await clientHarness();
  await click('nav','orders');
  await click('deliver','e0');
  transact({kind:'customer-phone',customer:'g0',phone:'+14155550100'},browserStorage);
  await click('confirm');
  assert.match(stub('#assistant').innerHTML,/data-act="review-again"/);
  assert.doesNotMatch(stub('#assistant').innerHTML,/data-act="confirm"/);
  assert.equal(readState(browserStorage).db.records.find(row=>row.id==='e0').status,'confirmed');
  await click('review-again');
  assert.match(stub('#assistant').innerHTML,/data-act="confirm"/);
  await click('confirm');
  assert.equal(readState(browserStorage).db.records.find(row=>row.id==='e0').status,'completed');
  const reloaded=await clientHarness({initial:[['chalao-workspace-v1',browserStorage.getItem('chalao-workspace-v1')]]});
  assert.equal(reloaded.stub('#assistant').innerHTML,'');
});

test('the standalone marker suppresses Coarena requests for unresolved commands',async()=>{
  const {send,parseCalls,stub,click,browserStorage}=await clientHarness({localOnly:true});
  const before=readState(browserStorage);
  await send('Make the usual arrangement',{voice:true});
  assert.equal(parseCalls.length,0);
  assert.match(stub('#assistant').innerHTML,/Message check karein/);
  assert.equal(stub('#assistant').innerHTML.match(/data-act="example-command"/g).length,2);
  await click('example-command','0');
  assert.match(stub('#assistant').innerHTML,/42 lunch aur 16 dinner tiffin/);
  await send('सुنو, आज का हिसाब बताओ');
  assert.match(stub('#assistant').innerHTML,/pakke tiffin ka total ₹6,800/);
  await send('Kal ya parson kitne tiffin banana hai?');
  assert.match(stub('#assistant').innerHTML,/data-act="standalone-date"/);
  await send('Kal');
  assert.match(stub('#assistant').innerHTML,/50 lunch aur 25 dinner tiffin/);
  await send('Arre, sabko msg bhej do ki kal ki delivery late hogi');
  assert.match(stub('#assistant').innerHTML,/kal ki delivery late hogi/);
  assert.doesNotMatch(stub('#assistant').innerHTML,/api\.whatsapp\.com/);
  assert.deepEqual(readState(browserStorage),before);
});

test('voice prompts fill customer name, locality, date and quantity before saving',async()=>{
  const {stub,send,click,browserStorage,parseCalls}=await clientHarness({localOnly:true});
  const voice=text=>send(text,{voice:true,confidence:0.95});
  const get=()=>readState(browserStorage);
  await voice('एक नया कस्टमर ऐड करो');
  assert.match(stub('#assistant').innerHTML,/id="new-customer-name"/);
  await voice('नाम है गीता पाटिल');
  assert.equal(stub('#new-customer-name').value,'गीता पाटिल');
  await voice('एरिया है सेक्टर 14');
  assert.equal(stub('#new-customer-area').value,'सेक्टर 14');
  assert.equal(get().version,0);
  await click('review-new-customer');
  assert.match(stub('#assistant').innerHTML,/गीता पाटिल · सेक्टर 14/);
  await click('confirm');
  assert.equal(get().db.customers.at(-1).name,'गीता पाटिल');
  assert.equal(get().db.customers.at(-1).locality,'सेक्टर 14');
  await voice('I want lunch');
  await voice('कल');
  assert.equal(stub('#assistant [data-field="date"]').value,addDays(today(),1));
  await click('review-fields');
  assert.match(stub('#assistant').innerHTML,/Tiffin ki sankhya/);
  await voice('दो नहीं तीन टिफ़िन');
  assert.equal(stub('#assistant [data-field="qty"]').value,'3');
  await click('review-fields');
  assert.match(stub('#assistant').innerHTML,/Kis customer/);
  assert.equal(get().version,1);
  assert.equal(parseCalls.length,0);
  assert.equal(stub('#main-content').dataset.flow,'active');
  await click('speak-back');
  assert.equal(stub('#main-content').dataset.tab,'home');
  assert.equal(stub('#main-content').dataset.flow,'idle');
  assert.equal(stub('#assistant').innerHTML,'');
});

test('voice reads return summaries or an add suggestion without opening order prompts',async()=>{
  const {send,click,stub,browserStorage,parseCalls}=await clientHarness();
  await send('आज कितने टिफिंस बनाने हैं',{voice:true});
  assert.match(stub('#assistant').innerHTML,/kul 58.*42 lunch aur 16 dinner/);
  for(const text of ['राजेश के कितने टिफिंस है','How many tiffins does Rajesh have today?','Rajesh ka bill batao']){
    await send(text,{voice:true});
    assert.match(stub('#assistant').innerHTML,/Rajesh Sharma.*4 lunch.*baaki bill/);
    assert.doesNotMatch(stub('#assistant').innerHTML,/data-field=|data-act="confirm"/);
  }
  await send('Show Zoya’s bill',{voice:true});
  assert.match(stub('#assistant').innerHTML,/Zoya abhi customer list mein nahi hain.*data-act="add-query-customer"/);
  assert.equal(readState(browserStorage).version,0);
  await click('add-query-customer','Zoya');
  assert.match(stub('#assistant').innerHTML,/Zoya/);
  await click('speak-back');
  await send('Show pending orders',{voice:true});
  assert.match(stub('#assistant').innerHTML,/3 orders check karne hain/);
  await send('Show payments',{voice:true});
  assert.match(stub('#assistant').innerHTML,/Andazan/);
  for(const text of ['How many tiffins?','Kaunsi date?']){
    await send(text,{voice:true});
    assert.doesNotMatch(stub('#assistant').innerHTML,/data-field=|data-act="confirm"/);
  }
  assert.equal(readState(browserStorage).version,0);
  assert.deepEqual(parseCalls,[]);
});

test('order questions and unsupported cancellations never open a new draft',async()=>{
  const {send,click,stub,browserStorage,parseCalls}=await clientHarness();
  const voice=text=>send(text,{voice:true,confidence:.95});
  const before=readState(browserStorage);
  await voice('Koi naya order hai kya?');
  assert.match(stub('#assistant').innerHTML,/3 orders check karne hain/);
  for(const phrase of ["Cancel Aarav Mehta's lunch order for tomorrow",'कल का लंच ऑर्डर रद्द करो']){
    await voice(phrase);
    assert.match(stub('#assistant').innerHTML,/data-act="open-saved-orders"/);
    assert.doesNotMatch(stub('#assistant').innerHTML,/data-field=|data-act="confirm"/);
  }
  await click('open-saved-orders',addDays(today(),1));
  assert.equal(stub('#main-content').dataset.tab,'orders');
  for(const phrase of ['Total kitna payment baaki hai?','Kitne paise baaki hain?']){
    await voice(phrase);
    assert.match(stub('#assistant').innerHTML,/Andazan.*baaki hain/);
    assert.doesNotMatch(stub('#assistant').innerHTML,/id="reminder-month"/);
  }
  await voice('Confirm');
  assert.deepEqual(readState(browserStorage),before);
  assert.deepEqual(parseCalls,[]);
});

test('one-off add keeps Om and one tiffin through the date, meal, Confirm and Undo steps',async()=>{
  const kitchen=seed(today());
  kitchen.customers.push({id:'om',name:'Om',locality:'Pune'});
  const initial=[['chalao-workspace-v1',JSON.stringify({db:kitchen,history:[],version:0})]];
  const {send,click,stub,browserStorage,parseCalls}=await clientHarness({initial});
  const voice=text=>send(text,{voice:true,confidence:.95});
  await voice('Om ke liye ek tiffin add karo');
  assert.match(stub('#assistant').innerHTML,/Om · 1 tiffin/);
  assert.match(stub('#assistant').innerHTML,/data-field="date"/);
  await voice('Cancel that');
  assert.match(stub('#assistant').innerHTML,/Draft cancel kar diya/);
  assert.equal(readState(browserStorage).version,0);
  await voice('ओम के लिए एक टिफिन ऐड करो');
  await click('pick-date',today());
  assert.match(stub('#assistant').innerHTML,/Om · 1 tiffin/);
  await voice('Lunch');
  assert.match(stub('#assistant').innerHTML,/confirmation-preview.*Om.*Pune.*1 meals at/);
  assert.equal(readState(browserStorage).version,0);
  await voice('Confirm');
  const held=readState(browserStorage).db.records.at(-1);
  assert.equal(held.customer,'om');
  assert.equal(held.qty,1);
  assert.equal(held.status,'reserved');
  await voice('Last change undo kar do');
  assert.deepEqual(readState(browserStorage).db,kitchen);
  assert.deepEqual(parseCalls,[]);
});

test('spoken payments preserve an ambiguous amount through customer selection and wait for confirmation',async()=>{
  const {send,click,stub,browserStorage,parseCalls}=await clientHarness();
  const get=()=>readState(browserStorage);
  const voice=(text,options)=>send(text,{voice:true,confidence:.95,...options});
  const before=get().db;
  await voice('Sharma ji ne 1500 de diye');
  assert.match(stub('#assistant').innerHTML,/₹1,500 · Kaunse Sharma ji\?/);
  assert.match(stub('#assistant').innerHTML,/Sector 14.*MG Road/);
  await voice('Confirm');
  assert.deepEqual(get().db,before);
  await voice('Sector 14 wale');
  assert.match(stub('#assistant').innerHTML,/Confirm payment.*₹1,500.*Rajesh Sharma/);
  assert.deepEqual(get().db,before);
  await voice('Confirm',{confidence:.4});
  assert.deepEqual(get().db,before);
  await voice('Confirm');
  assert.deepEqual(get().db.payments.at(-1),{customer:'s0',date:today(),amount:1500});
  await voice('Last change undo kar do');
  assert.deepEqual(get().db,before);
  await voice('आज राजेश शर्मा ने १५०० रुपये दिए');
  assert.match(stub('#assistant').innerHTML,/Confirm payment.*₹1,500.*Rajesh Sharma/);
  await voice('Cancel that');
  await voice('Record a ₹500 payment from Rajesh Sharma today');
  assert.match(stub('#assistant').innerHTML,/Confirm payment.*₹500.*Rajesh Sharma/);
  await voice('Cancel that');
  await click('nav','payments');
  await click('payment','s0');
  await voice('2 tiffin');
  assert.equal(stub('#payment-amount').value,'');
  await voice('१५० रुपये',{alternates:['1500']});
  assert.equal(stub('#payment-amount').value,'');
  await voice('१५० रुपये');
  assert.equal(stub('#payment-amount').value,'150');
  stub('#payment-date').value=today();
  await click('review-payment');
  assert.match(stub('#assistant').innerHTML,/Confirm payment.*₹150.*Rajesh Sharma/);
  assert.deepEqual(get().db,before);
  assert.deepEqual(parseCalls,[]);
});

test('Add customer stays available in a populated kitchen and the fresh Home CTA starts the mic',async()=>{
  const populated=await clientHarness();
  await populated.click('nav','customers');
  assert.match(populated.stub('#view').innerHTML,/data-act="add-customer"/);
  await populated.click('add-customer');
  assert.match(populated.stub('#assistant').innerHTML,/id="new-customer-name"/);
  const events=[];
  const fresh=await clientHarness({initial:[],speech:{SpeechRecognition:class{start(){events.push('listening');}}},
    navigator:{mediaDevices:{async getUserMedia(){events.push('permission');return {getTracks:()=>[]};}}}});
  const clicked=fresh.click('focus-first-mic');
  assert.deepEqual(events,['permission']);
  await clicked;
  assert.deepEqual(events,['permission','listening']);
});

test('customer deletion supports tap and voice review, preserves linked records and can be undone',async()=>{
  const {stub,send,click,browserStorage}=await clientHarness({localOnly:true});
  const get=()=>readState(browserStorage);
  const before=get();
  await click('nav','customers');
  assert.match(stub('#view').innerHTML,/data-act="customer-delete" data-arg="s0"/);
  await click('customer-delete','s0');
  assert.match(stub('#assistant').innerHTML,/Rajesh Sharma ko hatayein/);
  await click('cancel');
  assert.deepEqual(get(),before);
  await send('Sharma ji ko delete kar do',{voice:true});
  assert.equal((stub('#assistant').innerHTML.match(/data-act="customer-delete"/g)||[]).length,2);
  assert.deepEqual(get(),before);
  await send('Delete customer Rajesh Sharma',{voice:true});
  assert.deepEqual(get(),before);
  await click('confirm');
  assert.doesNotMatch(stub('#view').innerHTML,/Rajesh Sharma/);
  assert.deepEqual(get().db.records,before.db.records);
  assert.deepEqual(get().db.payments,before.db.payments);
  assert.throws(()=>apply(get().db,{...order,customer:'s0',date:today()}),/Choose a customer/);
  await click('undo');
  assert.deepEqual(get().db,before.db);
  for(const phrase of ['Delete customer Om','Om ko delete kar do','ओम को हटा दो','ग्राहक हटाओ ओम']){
    const parsed=parseLocal(phrase,[{id:'om',name:'Om',locality:'Pune'}],date);
    assert.equal(parsed.kind,'customer-delete');
    assert.deepEqual(parsed.candidates,['om']);
  }
});

test('readback ranks voices by locale and quality, then honors a saved device voice',async()=>{
  const utterances=[], events=new Map();
  const basic={lang:'hi-IN',name:'Hindi default',voiceURI:'basic',default:true,localService:true};
  const natural={lang:'hi-IN',name:'Google Hindi Natural',voiceURI:'natural'};
  const english={lang:'en-IN',name:'English India Siri',voiceURI:'english'};
  let voices=[basic,english];
  const {click,stub,registry,browserStorage,send}=await clientHarness({
    speech:{SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
      speechSynthesis:{getVoices:()=>voices,speak:utterance=>utterances.push(utterance),cancel(){},
        addEventListener:(name,fn)=>events.set(name,fn)}},
    timers:{setTimeout:()=>1,clearTimeout(){}}
  });
  await click('settings-open');
  assert.match(stub('#view').innerHTML,/Auto \(sabse achhi awaaz\)/);
  voices=[basic,english,natural];
  events.get('voiceschanged')();
  assert.match(stub('#readback-voice').innerHTML,/Google Hindi Natural.*Hindi default.*English India Siri/);
  await click('test-voice');
  assert.equal(utterances.at(-1).voice,natural);
  assert.equal(utterances.at(-1).lang,'hi-IN');
  assert.equal(utterances.at(-1).rate,0.92);
  assert.equal(utterances.at(-1).pitch,1.03);
  const change=registry.get('change');
  change({target:{id:'readback-voice',value:'basic'}});
  assert.equal(JSON.parse(browserStorage.getItem('chalao-settings-v1')).readbackVoices.Hinglish,'basic');
  await click('test-voice');
  assert.equal(utterances.at(-1).voice,basic);
  await click('settings-back');
  await send('aaj ka hisaab batao');
  assert.match(utterances.at(-1).text,/6800 rupaye/);
  change({target:{id:'language',value:'English'}});
  await click('settings-open');
  await click('test-voice');
  assert.equal(utterances.at(-1).voice,english);
  assert.equal(utterances.at(-1).rate,0.95);
});

test('WhatsApp announcement can be re-recorded or opened directly from its preview',async()=>{
  const opened=[], heardAgain=[];
  class MockRecognition { start(){heardAgain.push(true);} }
  const {send,click,stub,browserStorage,registry}=await clientHarness({localOnly:true,
    speech:{SpeechRecognition:MockRecognition,open:url=>opened.push(url)}});
  await send('Sabko msg bhej do ki lunch is at noon');
  assert.match(stub('#assistant').innerHTML,/data-act="confirm".*data-act="announcement-retry"/);
  await send('yes confirm',{voice:true});
  assert.equal(opened.length,0);
  await click('announcement-retry');
  assert.equal(heardAgain.length,1);
  assert.equal(readState(browserStorage).db.whatsappDrafts,undefined);
  await send('Sabko msg bhej do ki lunch is at noon');
  registry.get('#assistantinput')({target:{id:'announcement-message',value:'Lunch is at 1 pm.'}});
  await click('confirm');
  assert.equal(new URL(opened[0]).searchParams.get('text'),'Lunch is at 1 pm.');
  assert.equal(readState(browserStorage).db.whatsappDrafts[0].opened,true);
});

test('a mic tap requests audio access before recognition and ignores a grant after navigation',async()=>{
  const events=[], requests=[], recognitions=[];
  const settings=['chalao-settings-v1',JSON.stringify({language:'English',followUpListen:true})];
  class MockRecognition{
    constructor(){recognitions.push(this);}
    start(){events.push('listen');}
    abort(){}
  }
  const stream={getTracks:()=>[{stop:()=>events.push('release')}]};
  const {send,registry,stub,click}=await clientHarness({
    initial:[settings,['chalao-workspace-v1',JSON.stringify({db:seed(today()),history:[],version:0})]],
    speech:{SpeechRecognition:MockRecognition},
    navigator:{mediaDevices:{getUserMedia({audio}){
      assert.equal(audio,true);
      events.push('request');
      return new Promise((resolve,reject)=>requests.push({resolve,reject}));
    }}}
  });
  const mic=()=>registry.get('#micclick')({});
  await send('Sharma ji ke kal se do tiffin kam');
  assert.deepEqual(events,[]);
  const cancelled=mic();
  assert.equal(stub('#mic').dataset.mode,'requesting');
  assert.equal(recognitions.length,0);
  await click('nav','customers');
  requests[0].resolve(stream);
  await cancelled;
  assert.deepEqual(events,['request','release']);
  assert.equal(stub('#mic').dataset.mode,'idle');
  const denied=mic();
  requests[1].reject(Object.assign(new Error(),{name:'NotAllowedError'}));
  await denied;
  assert.match(stub('#speech-status').textContent,/Allow it for this site in your browser settings/);
  assert.equal(stub('#type-panel').open,true);
  const granted=mic();
  requests[2].resolve(stream);
  await granted;
  assert.deepEqual(events,['request','release','request','request','release','listen']);
  recognitions[0].onerror({error:'service-not-allowed'});
  assert.match(stub('#speech-status').textContent,/Speech recognition is blocked.*Siri/);
  await mic();
  assert.equal(requests.length,3);
  assert.equal(recognitions.length,2);
});

test('voice interruption, opt-in follow-up, silence, permissions and late events',async()=>{
  const utterances=[], recognitions=[], queued=new Map();
  let cancellations=0,timerId=0;
  class MockRecognition{
    constructor(){recognitions.push(this);}
    start(){this.started=true;}
    abort(){this.aborted=true;this.onend?.();}
    result(text,isFinal=true){
      this.onresult?.({results:[Object.assign([{transcript:text,confidence:0.9}],{isFinal})]});
    }
  }
  const {send,click,stub,registry,browserStorage}=await clientHarness({
    speech:{SpeechRecognition:MockRecognition,SpeechSynthesisUtterance:class{},
      speechSynthesis:{getVoices:()=>[],speak:utterance=>utterances.push(utterance),cancel:()=>{cancellations++;}}},
    timers:{setTimeout:(fn,delay)=>{queued.set(++timerId,{fn,delay});return timerId;},clearTimeout:id=>queued.delete(id)}
  });
  const mic=()=>registry.get('#micclick')({});
  await send('Sharma ji ke kal se do tiffin kam');
  utterances.at(-1).onend();
  assert.equal(recognitions.length,0);
  await click('cancel');
  await click('settings-open');await click('toggle-follow-up');await click('settings-back');
  await send('Sharma ji ke kal se do tiffin kam');
  const interrupted=utterances.at(-1);
  mic();
  assert.equal(cancellations,1);
  assert.equal(recognitions.at(-1).started,true);
  interrupted.onend();
  assert.equal(recognitions.length,1);
  const denied=recognitions.at(-1);
  denied.onerror({error:'not-allowed'});
  assert.equal(denied.aborted,true);
  assert.equal(stub('#speech-status').dataset.mode,'error');
  assert.equal(stub('#type-panel').open,true);
  denied.result('Undo that');denied.onend();
  assert.equal(stub('#heard-text').value,'');
  mic();recognitions.at(-1).onstart();recognitions.at(-1).onend();
  assert.equal(stub('#speech-status').dataset.mode,'error');
  await click('cancel');
  await send('Sharma ji ke kal se do tiffin kam');
  utterances.at(-1).onend();
  const auto=recognitions.at(-1);
  assert.equal(stub('#mic').dataset.mode,'listening');
  const timer=[...queued.values()].find(task=>task.delay===5000);
  assert.ok(timer);
  timer.fn();
  assert.equal(auto.aborted,true);
  assert.equal(stub('#mic').dataset.mode,'idle');
  assert.match(stub('#assistant').innerHTML,/Kaunse Sharma ji/);
  mic();const reply=recognitions.at(-1);
  reply.result('Sector 140 wale',false);
  assert.equal(stub('#heard-form').hidden,false);
  assert.equal(stub('#heard-text').value,'Sector 140 wale');
  stub('#heard-text').value='Sector 14 wale';
  registry.get('#heard-textinput')({});
  registry.get('#heard-formsubmit')({preventDefault(){}});
  assert.match(stub('#assistant').innerHTML,/4 → 2/);
  utterances.at(-1).onend();
  assert.equal(stub('#mic').dataset.mode,'idle');
  mic();const stale=recognitions.at(-1);
  stale.result('yes confirm');
  await click('confirm');
  const version=readState(browserStorage).version;
  stale.result('Undo that');stale.onend();
  assert.equal(readState(browserStorage).version,version);
  assert.equal(stale.aborted,true);
  mic();const switched=recognitions.at(-1);
  await click('nav','customers');
  switched.result('Undo that');switched.onend();
  assert.equal(readState(browserStorage).version,version);
  assert.equal(stub('#main-content').dataset.tab,'customers');
  mic();const cancelled=recognitions.at(-1);
  await click('cancel');
  cancelled.result('Undo that');cancelled.onend();
  assert.equal(readState(browserStorage).version,version);
});

test('new browser kitchens show zero meals, orders, customers and payments and can add a customer',async()=>{
  const {stub,click,send,browserStorage}=await clientHarness({initial:[]});
  assert.deepEqual(readState(browserStorage).db,{customers:[],records:[],payments:[]});
  assert.match(stub('#view').innerHTML,/>0<.*Meals to prepare/);
  assert.match(stub('#view').innerHTML,/data-act="try-sample"/);
  let focused=false;
  stub('#mic').focus=()=>{focused=true;};
  await click('focus-first-mic');
  assert.equal(focused,true);
  await click('nav','orders');
  assert.match(stub('#view').innerHTML,/0 pending/);
  await click('nav','customers');
  assert.match(stub('#view').innerHTML,/0 customers/);
  await click('nav','payments');
  assert.match(stub('#view').innerHTML,/₹0/);
  await click('nav','home');
  await send('Add customer Gita',{voice:true});
  assert.match(stub('#assistant').innerHTML,/Gita/);
  assert.equal(readState(browserStorage).db.customers.length,0);
  await click('confirm');
  assert.equal(readState(browserStorage).db.customers[0].name,'Gita');
});

test('first launch guide advances, skips, persists and replays from Settings',async()=>{
  const timers=[];
  const {stub,click,browserStorage,registry}=await clientHarness({initial:[],onboarding:true,timers:{setTimeout:(fn,delay)=>timers.push({fn,delay})}});
  assert.equal(timers[0].delay,1000);
  assert.equal(stub('#welcome-guide').open,false);
  timers.shift().fn();
  assert.equal(stub('#welcome-setup').open,true);
  await click('setup-skip');
  assert.equal(stub('#welcome-guide').open,false);
  assert.equal(timers[0].delay,180);
  timers.shift().fn();
  assert.equal(stub('#welcome-setup').open,false);
  assert.equal(stub('#welcome-guide').open,true);
  assert.match(stub('#guide-card').innerHTML,/4 mein se 1/);
  await click('guide-next');
  assert.match(stub('#guide-card').innerHTML,/4 mein se 2/);
  await click('guide-close');
  assert.equal(stub('#welcome-guide').open,false);
  assert.equal(browserStorage.getItem('suvaak-guide-v1'),'seen');
  const returning=await clientHarness({initial:['chalao-workspace-v1','suvaak-guide-v1','suvaak-setup-v1'].map(key=>[key,browserStorage.getItem(key)]),onboarding:true,timers:{setTimeout:()=>assert.fail('returning user onboarding scheduled')}});
  assert.equal(returning.stub('#welcome-guide').open,false);
  const reduced=[];
  await clientHarness({initial:[],onboarding:true,speech:{matchMedia:()=>({matches:true})},timers:{setTimeout:(_,delay)=>reduced.push(delay)}});
  assert.deepEqual(reduced,[0]);
  await click('settings-open');
  await click('setup-replay');
  assert.equal(stub('#welcome-setup').open,true);
  registry.get('#welcome-setupcancel')({preventDefault(){}});
  timers.shift().fn();
  assert.equal(stub('#welcome-guide').open,true);
  assert.match(stub('#guide-card').innerHTML,/4 mein se 1/);
  let restoredFocus=false;
  stub('[data-act="setup-replay"]').focus=()=>{restoredFocus=true;};
  registry.get('#welcome-guidecancel')({preventDefault(){}});
  assert.equal(stub('#welcome-guide').open,false);
  assert.equal(stub('#main-content').dataset.tab,'settings');
  assert.equal(restoredFocus,true);
});

test('setup advances one slide at a time and saves language, theme and optional profile fields',async()=>{
  const timers=[];
  const {stub,click,browserStorage,registry}=await clientHarness({initial:[],onboarding:true,speech:{matchMedia:()=>({matches:true})},timers:{setTimeout:fn=>timers.push(fn)}});
  const submit=()=>registry.get('#setup-formsubmit')({preventDefault(){}});
  const step=()=>stub('#setup-form').dataset.step;
  const key='chalao-settings-v1';
  assert.equal(browserStorage.getItem('suvaak-setup-v1'),'pending');
  const resumed=await clientHarness({initial:['chalao-workspace-v1','suvaak-setup-v1'].map(name=>[name,browserStorage.getItem(name)]),onboarding:true,timers:{setTimeout:fn=>fn()}});
  assert.equal(resumed.stub('#welcome-setup').open,true);
  timers.shift()();
  assert.equal(step(),0);
  assert.equal(stub('#setup-back').hidden,true);
  assert.equal(stub('#setup-slide-1').inert,true);
  await click('setup-language','Hindi');
  assert.equal(stub('html').attrs.lang,'hi');
  assert.equal(stub('#setup-Hindi').attrs['aria-pressed'],'true');
  assert.equal(stub('#setup-next').textContent,'आगे');
  submit();
  assert.equal(step(),1);
  assert.equal(stub('#setup-slide-0').inert,true);
  assert.equal(stub('#setup-back').hidden,false);
  await click('setup-theme','dark');
  assert.equal(stub('html').attrs['data-theme'],'dark');
  assert.equal(browserStorage.getItem(key),undefined);
  submit();
  assert.equal(step(),2);
  assert.equal(stub('#setup-kitchen').placeholder,'घर की रसोई');
  stub('#setup-kitchen').value='  Neha’s Kitchen  ';
  stub('#setup-area').value='  Bhopal  ';
  await click('setup-back');
  assert.equal(step(),1);
  submit();
  assert.equal(stub('#setup-kitchen').value,'  Neha’s Kitchen  ');
  submit();
  const {language,theme,kitchenName,area}=JSON.parse(browserStorage.getItem(key));
  assert.deepEqual({language,theme,kitchenName,area},{language:'Hindi',theme:'dark',kitchenName:'Neha’s Kitchen',area:'Bhopal'});
  assert.equal(browserStorage.getItem('suvaak-setup-v1'),'complete');
  assert.equal(stub('#welcome-setup').open,false);
  assert.equal(stub('#welcome-guide').open,true);
  assert.match(stub('#guide-card').innerHTML,/4 में से 1/);
  assert.equal(timers.length,0);
  assert.deepEqual(readState(browserStorage).db,{customers:[],records:[],payments:[]});
  const returning=await clientHarness({initial:['chalao-workspace-v1','suvaak-setup-v1',key].map(name=>[name,browserStorage.getItem(name)]),onboarding:true,timers:{setTimeout:()=>assert.fail('completed setup scheduled')}});
  assert.equal(returning.stub('html').attrs.lang,'hi');
  assert.equal(returning.stub('html').attrs['data-theme'],'dark');
  await returning.click('settings-open');
  assert.match(returning.stub('#view').innerHTML,/Neha’s Kitchen/);
});

test('setup recovers from blocked preference storage and can continue for this visit',async()=>{
  const {stub,click,registry}=await clientHarness({initial:[],onboarding:true,storageBlocked:true,speech:{matchMedia:()=>({matches:true})},timers:{setTimeout:fn=>fn()}});
  await click('setup-language','English');
  const submit=()=>registry.get('#setup-formsubmit')({preventDefault(){}});
  submit();submit();submit();
  assert.equal(stub('#welcome-setup').open,true);
  assert.equal(stub('#setup-error').hidden,false);
  assert.match(stub('#setup-error').textContent,/couldn’t be saved/);
  await click('setup-skip');
  assert.equal(stub('#welcome-guide').open,true);
  assert.equal(stub('html').attrs.lang,'en');
});

test('sample bridge loads in one tap and replacing a kitchen needs confirmation',async()=>{
  const {stub,click,browserStorage}=await clientHarness({initial:[],onboarding:true,speech:{matchMedia:()=>({matches:true})},timers:{setTimeout:()=>{}}});
  const current=()=>readState(browserStorage).db;
  await click('try-sample');
  assert.equal(current().customers.length,14);
  assert.ok(current().records.some(row=>row.status==='reserved'));
  assert.ok(current().payments.length);
  assert.match(stub('#view').innerHTML,/>58<.*Meals to prepare/);
  await click('dismiss');
  await click('settings-open');
  await click('reset-arm','fresh');
  assert.ok(current().customers.length);
  assert.match(stub('#view').innerHTML,/id="reset-confirm"/);
  await click('reset-confirm');
  assert.deepEqual(current(),{customers:[],records:[],payments:[]});
  await click('setup-replay');
  await click('setup-skip');
  for(let i=0;i<3;i++)await click('guide-next');
  assert.match(stub('#guide-card').innerHTML,/guide-fresh[^>]*>[^<]*0 tiffin.*guide-sample/);
  await click('guide-sample');
  assert.match(stub('#view').innerHTML,/>58<.*Meals to prepare/);
});
