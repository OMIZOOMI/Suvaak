import test from 'node:test';
import assert from 'node:assert/strict';
import {apply,counters,lastClosedMonth,newId,normalizePhone,seed,transact,today,addDays} from '../public/model.mjs';
import {announcementDraft,parseWhatsAppThread,reminderMessage,unpaidForClosedMonth,whatsappIntent,whatsappLink} from '../public/whatsapp.mjs';

const date='2026-11-30', tomorrow='2026-12-01';
const proposed=rows=>rows.filter(row=>row.kind).map(({source,sender,message,stamp,...proposal})=>proposal);

test('group announcements preserve the spoken menu, date and cutoff in all three language templates',()=>{
  const intent=whatsappIntent('Sabko WhatsApp group mein bhej do ki aaj lunch mein rajma chawal aur 4 roti hai, 11:30 tak confirm kar dein');
  assert.equal(intent.kind,'announcement');
  assert.equal(intent.type,'menu');
  for(const [lang,heading] of [['English','Menu update'],['Hinglish','Aaj ka menu update'],['Hindi','मेन्यू की जानकारी']]){
    const preview=announcementDraft(intent,lang,'Om Kitchen',date);
    assert.match(preview.message,new RegExp(heading));
    assert.match(preview.message,/rajma chawal aur 4 roti/);
    assert.equal(preview.date,date);
    assert.equal(preview.cutoff,'11:30');
    const url=new URL(whatsappLink(preview.message));
    assert.equal(url.hostname,'api.whatsapp.com');
    assert.equal(url.searchParams.get('text'),preview.message);
  }
  const holiday=whatsappIntent('Send a WhatsApp announcement that tomorrow the kitchen is closed for a holiday');
  assert.equal(holiday.type,'holiday');
  assert.equal(announcementDraft(holiday,'English','',date).date,tomorrow);
  const delay=whatsappIntent('व्हाट्सऐप ग्रुप में भेज दो कि आज डिलीवरी में देरी होगी');
  assert.match(announcementDraft(delay,'Hindi','',date).message,/डिलीवरी के समय की सूचना/);
  assert.equal(whatsappIntent('Unpaid customers ko payment reminder bhej do').kind,'reminders');
});

test('closed-month reminders use exact positive balances and validated local phone numbers',()=>{
  let db=seed(date);
  assert.equal(lastClosedMonth(date),'2026-10');
  assert.deepEqual(unpaidForClosedMonth(db,'2026-11',date),[]);
  assert.deepEqual(unpaidForClosedMonth(db,'2026-13',date),[]);
  assert.equal(normalizePhone('९८७६५ ४३२१०'),'919876543210');
  assert.equal(normalizePhone('+1 (415) 555-0100'),'14155550100');
  assert.equal(normalizePhone('1234567890'),null);
  assert.equal(whatsappLink('message','1234567890'),null);
  db=apply(db,{kind:'customer-phone',customer:'s0',phone:'+91 98765-43210'},date);
  assert.throws(()=>apply(db,{kind:'customer-phone',customer:'s1',phone:'9876543210'},date),/already belongs/);
  db.payments.push({customer:'s1',date:'2026-10-31',amount:480});
  const [{customer,balance}]=unpaidForClosedMonth(db,'2026-10',date);
  assert.equal(unpaidForClosedMonth(db,'2026-10',date).length,1);
  assert.equal(balance,480);
  for(const lang of ['English','Hinglish','Hindi']){
    const message=reminderMessage(customer,balance,'2026-10',lang,'Om Kitchen');
    assert.match(message,/₹480/);
    assert.match(message,/October 2026|अक्टूबर 2026/);
    const url=new URL(whatsappLink(message,'+'+customer.phone));
    assert.equal(url.origin,'https://wa.me');
    assert.equal(url.pathname,'/919876543210');
    assert.equal(url.searchParams.get('text'),message);
  }
});

test('a balance question needs an explicit reminder or send cue to enter WhatsApp reminders',()=>{
  for(const text of ['Total kitna payment baaki hai?','Kitne paise baaki hain?','Show unpaid balances','How much is outstanding?','कितने पैसे बाकी हैं?']){
    assert.equal(whatsappIntent(text),null,text);
  }
  for(const text of ['Unpaid customers ko payment reminder bhej do','Send outstanding balances','जिनका भुगतान बाकी है उन्हें याद दिलाओ']){
    assert.equal(whatsappIntent(text)?.kind,'reminders',text);
  }
  assert.equal(whatsappIntent('Send a WhatsApp group message that the unpaid balance is due today')?.kind,'announcement');
});

test('the passive parser handles exported timestamps, source lines and recognized holds',()=>{
  const held=apply(seed(date),{kind:'order',customer:'g0',date:tomorrow,plan:[{batch:'early',qty:2}]},date);
  const raw='[30/11/26, 10:15:04 am] Aarav Mehta: yes\n30/11/26, 10:16 am - Isha Kapoor: kal 3 lunch\nPriya Nair: 2 dinner\nNikhil Jain: same for me\nUndo that\nBluebird Studio: Undo that\nNeha Sharma: lunch';
  const rows=parseWhatsAppThread(raw,held,date,tomorrow);
  assert.deepEqual(rows.slice(0,3).map(({kind,customer,date,meal,qty})=>[kind,customer,date,meal,qty]),[
    ['accept','g0',tomorrow,'lunch',2],['request','g1',tomorrow,'lunch',3],['request','g3',tomorrow,'dinner',2]
  ]);
  assert.equal(rows[0].source.includes('10:15:04'),true);
  assert.ok(rows.slice(3).every(row=>row.reason&&!row.kind));
  assert.ok(parseWhatsAppThread('Aarav Mehta: -2 lunch\nIsha Kapoor: I ate 2 lunch',held,date,tomorrow).every(row=>!row.kind));
  assert.equal(parseWhatsAppThread('Neha Sharma: kal 2 lunch',held,date,date)[0].date,tomorrow);
  assert.equal(parseWhatsAppThread('Neha Sharma: ek lunch please bhej do',held,date,date)[0].qty,1);
  assert.equal(parseWhatsAppThread('[29/11/26, 10:00 am] Neha Sharma: kal 2 lunch',held,date,tomorrow)[0].date,date);
});

test('ambiguous people, holds, conflicting replies and duplicate imports require review',()=>{
  let db=seed(date);
  db.customers.push({id:'s99',name:'Aarav Mehta',locality:'Station Road'});
  assert.match(parseWhatsAppThread('Aarav Mehta: 2 lunch',db,date,tomorrow)[0].reason,/More than one customer/);
  assert.equal(parseWhatsAppThread('Aarav Mehta (Sector 12): 2 lunch',db,date,tomorrow)[0].kind,'request');
  db=apply(db,{kind:'order',customer:'g0',date:tomorrow,plan:[{batch:'early',qty:2}]},date);
  db=apply(db,{kind:'order',customer:'g0',date:tomorrow,plan:[{batch:'early',qty:1}]},date);
  assert.match(parseWhatsAppThread('Aarav Mehta (Sector 12): yes',db,date,tomorrow)[0].reason,/one held order/);
  const conflicting=parseWhatsAppThread('Isha Kapoor: 2 lunch\nIsha Kapoor: 3 lunch',db,date,tomorrow);
  assert.ok(conflicting.every(row=>!row.kind&&row.reason.includes('conflicting')));
  const duplicates=parseWhatsAppThread('Neha Sharma: 2 lunch\nNeha Sharma: 2 lunch.',db,date,tomorrow);
  assert.equal(duplicates[0].kind,'request');
  assert.match(duplicates[1].reason,/already/);
  const saved=apply(db,{kind:'whatsapp-import',items:proposed(duplicates)},date);
  assert.match(parseWhatsAppThread('Neha Sharma: 2 lunch',saved,date,tomorrow)[0].reason,/already/);
});

test('capacity is rechecked for the whole selected batch and split pending orders stay grouped',()=>{
  const db=seed(date);
  const rows=parseWhatsAppThread('Aarav Mehta: 18 lunch\nIsha Kapoor: 5 lunch',db,date,tomorrow);
  assert.equal(proposed(rows).length,2);
  assert.throws(()=>apply(db,{kind:'whatsapp-import',items:proposed(rows)},date),/available capacity/);
  assert.equal(db.whatsappImportKeys,undefined);
  const saved=apply(db,{kind:'whatsapp-import',items:proposed(rows.slice(0,1))},date);
  const added=saved.records.filter(r=>r.date===tomorrow&&r.status==='decision');
  assert.deepEqual(added.map(r=>r.qty),[12,6]);
  assert.equal(new Set(added.map(r=>r.group)).size,1);
  assert.equal(counters(saved,tomorrow,'early').confirmed,28);
  const approved=apply(saved,{kind:'status',group:true,id:added[0].group,status:'confirmed'},date);
  assert.equal(counters(approved,tomorrow,'early').confirmed,40);
  assert.equal(counters(approved,tomorrow,'late').confirmed,28);
});

test('one Undo restores both an accepted hold and a new order, including deduplication state',()=>{
  const base=today(), next=addDays(base,1);
  const initial=apply(seed(base),{kind:'order',customer:'g0',date:next,plan:[{batch:'early',qty:2}],message:'Please confirm two lunches.'},base);
  let saved=JSON.stringify({db:initial,history:[],version:0});
  const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value;}};
  const raw='Aarav Mehta: yes\nIsha Kapoor: 3 lunch';
  const rows=parseWhatsAppThread(raw,initial,base,next);
  const result=transact({kind:'whatsapp-import',expected:0,items:proposed(rows)},storage);
  assert.equal(result.history.length,1);
  assert.equal(result.db.whatsappImportKeys.length,2);
  assert.equal(result.db.records.some(r=>r.customer==='g1'&&r.status==='decision'&&r.date===next),true);
  assert.ok(!saved.includes('Aarav Mehta: yes'));
  assert.ok(parseWhatsAppThread(raw,result.db,base,next).every(row=>row.reason.includes('already')));
  assert.deepEqual(transact({kind:'undo'},storage).db,initial);
});

test('the LAN UUID fallback uses random bytes with valid RFC 4122 version and variant bits',()=>{
  assert.equal(newId({getRandomValues(bytes){bytes.fill(255);return bytes;}}),'ffffffff-ffff-4fff-bfff-ffffffffffff');
});
