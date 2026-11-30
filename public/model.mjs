export const batches = {
  early: { name: 'Early lunch', meal: 'lunch', time: '12:30 PM', capacity: 40, price: 120 },
  late: { name: 'Later lunch', meal: 'lunch', time: '1:30 PM', capacity: 30, price: 120 },
  dinner: { name: 'Dinner', meal: 'dinner', time: '8:00 PM', capacity: 40, price: 110 }
};
export const money = value => '₹' + new Intl.NumberFormat('en-IN').format(value);
export const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
export const addDays = (date, days) => {
  const value = new Date(date + 'T00:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0,10);
};
export const monthEnd = date => new Date(Date.UTC(+date.slice(0,4), +date.slice(5,7), 0)).toISOString().slice(0,10);
export const lastClosedMonth = date => addDays(date.slice(0,7)+'-01',-1).slice(0,7);
export function newId(cryptoApi=globalThis.crypto) {
  if(typeof cryptoApi.randomUUID==='function')return cryptoApi.randomUUID();
  const bytes=cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
export function normalizePhone(value) {
  const text=String(value??'').trim().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406));
  if(!/^\+?[\d\s()-]+$/.test(text))return null;
  const digits=text.replace(/\D/g,'');
  if(!text.startsWith('+')&&/^[6-9]\d{9}$/.test(digits))return '91'+digits;
  if((text.startsWith('+')&&/^[1-9]\d{7,14}$/.test(digits))||/^91[6-9]\d{9}$/.test(digits))return digits;
  return null;
}
export const pretty = (date, long=false) => new Intl.DateTimeFormat('en-IN', {timeZone:'UTC', weekday:long?'long':'short', day:'numeric', month:long?'long':'short'}).format(new Date(date+'T00:00:00Z'));
export const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const date = new Date(value+'T00:00:00Z');
  return !Number.isNaN(+date) && date.toISOString().slice(0,10) === value;
};
export const range = (start, end) => {
  const dates = [];
  for (let day=start; day<=end; day=addDays(day,1)) dates.push(day);
  return dates;
};
export function seed(date=today()) {
  const tomorrow = addDays(date,1);
  const subscribers = [
    ['Rajesh Sharma','Sector 14'], ['Neha Sharma','MG Road'], ['Anita Verma','Sector 9'],
    ['Ravi Patel','Green Park'], ['Meera Gupta','Civil Lines'], ['Kabir Singh','Vasant Vihar'],
    ['Pooja Rao','Lake Road'], ['Vikram Joshi','Model Town']
  ].map(([name, locality],i) => ({ id:'s'+i,name,locality,batch:i<4?'early':'late',start:date.slice(0,7)+'-01',end:monthEnd(tomorrow),daily:4 }));
  const records = subscribers.flatMap(person => range(person.start,person.end).map(day => ({
    id:person.id+'-'+day, customer:person.id, date:day, batch:person.batch, qty:person.daily,
    price:120, subscription:true, status:day<date?'completed':'confirmed'
  })));
  const people = [
    ['Aarav Mehta','Sector 12'],['Isha Kapoor','Station Road'],['Dev Foods','Industrial Area'],
    ['Priya Nair','Shanti Nagar'],['Nikhil Jain','Patel Road'],['Bluebird Studio','Sector 5']
  ].map(([name,locality],i)=>({id:'g'+i,name,locality}));
  const add = (id,customer,day,batch,qty,status) => records.push({id,customer,date:day,batch,qty,price:batches[batch].price,status});
  [date,tomorrow].forEach((day,i) => {
    add('e'+i,'g0',day,'early',i?12:8,'confirmed');
    add('l'+i,'g1',day,'late',i?6:2,'confirmed');
    add('d'+i,'g2',day,'dinner',i?25:16,'confirmed');
  });
  add('draft1','g3',date,'early',6,'decision');
  add('draft2','g4',date,'dinner',4,'decision');
  add('draft3','g5',date,'late',8,'decision');
  const closedDay=addDays(date.slice(0,7)+'-01',-1);
  add('closed-lunch-s0','s0',closedDay,'early',4,'completed');
  add('closed-lunch-s1','s1',closedDay,'early',4,'completed');
  return {customers:[...subscribers,...people], records, payments:subscribers.map((p,i)=>({customer:p.id,date:date.slice(0,7)+'-01',amount:i%2?3000:4500}))};
}
export const person = (db,id) => db.customers.find(p=>p.id===id);
export function counters(db,date,batch) {
  const rows = db.records.filter(row=>row.date===date && row.batch===batch);
  const sum = statuses => rows.filter(r=>statuses.includes(r.status)).reduce((total,r)=>total+r.qty,0);
  const confirmed = sum(['confirmed','completed']);
  const reserved = sum(['reserved']);
  return {confirmed,reserved,free:batches[batch].capacity-confirmed-reserved,capacity:batches[batch].capacity};
}
export function bill(db,customer,month) {
  const charges = db.records.filter(r=>r.customer===customer && r.date.startsWith(month) && ['confirmed','completed'].includes(r.status)).reduce((sum,r)=>sum+r.qty*r.price,0);
  const payments = db.payments.filter(p=>p.customer===customer && p.date.startsWith(month)).reduce((sum,p)=>sum+p.amount,0);
  return {charges,payments,balance:charges-payments};
}
export function plans(db,date,meal,qty,preferred) {
  const slots = Object.keys(batches).filter(k=>batches[k].meal===meal && (!preferred || k===preferred));
  const primary = slots[0];
  if (!primary || !qty) return [];
  const available = slots.map(batch=>({batch,qty:Math.max(0,counters(db,date,batch).free)}));
  let demand = qty;
  const combined = available.map(slot=>{
    const taken = Math.min(slot.qty,demand);
    demand -= taken;
    return {batch:slot.batch,qty:taken};
  }).filter(slot=>slot.qty>0);
  if (!combined.length) return [];
  return combined.length>1 ? [[combined[0]],combined] : [combined];
}
export function pendingOrderPlan(db,date,meal,qty,preferred) {
  const plan=[];
  let remaining=qty;
  for(const [batch,slot] of Object.entries(batches)){
    if(slot.meal!==meal||(preferred&&batch!==preferred))continue;
    const queued=db.records.filter(row=>row.date===date&&row.batch===batch&&row.status==='decision').reduce((n,row)=>n+row.qty,0);
    const amount=Math.min(remaining,Math.max(0,counters(db,date,batch).free-queued));
    if(amount>0)plan.push({batch,qty:amount});
    remaining-=amount;
  }
  return remaining===0?plan:null;
}

function importWhatsApp(next,items,minDate) {
  if(!Array.isArray(items)||!items.length||items.length>40)throw Error('Select at least one reply.');
  const keys=new Set(next.whatsappImportKeys??[]);
  for(const item of items){
    const {key,kind,customer,date,meal,qty,preferred,group}=item;
    if(!/^[0-9a-f]{16}$/.test(key)||keys.has(key))throw Error('A reply was already imported. Review the excerpt again.');
    if(!person(next,customer)||!validDate(date)||date<minDate||!['lunch','dinner'].includes(meal)||!Number.isSafeInteger(qty)||qty<=0)throw Error('Review the customer, date and quantity before importing.');
    if(kind==='accept'){
      const held=next.records.filter(row=>row.group&&row.group===group);
      if(!held.length||held.some(row=>row.status!=='reserved'||row.customer!==customer||row.date!==date||batches[row.batch].meal!==meal)||held.reduce((n,row)=>n+row.qty,0)!==qty)throw Error('The hold changed. Review the excerpt again.');
      if(held.some(row=>counters(next,date,row.batch).free<0))throw Error('These replies no longer fit the available capacity. Review the excerpt again.');
      held.forEach(row=>{row.status='confirmed';});
    }else if(kind==='request'){
      if(person(next,customer).deleted)throw Error('Choose a saved customer.');
      const plan=pendingOrderPlan(next,date,meal,qty,preferred);
      if(!plan)throw Error('These replies no longer fit the available capacity. Review the excerpt again.');
      const pendingGroup=newId();
      for(const slot of plan)next.records.push({id:newId(),group:pendingGroup,customer,date,...slot,price:batches[slot.batch].price,status:'decision'});
    }else throw Error('Review the reply before importing.');
    keys.add(key);
  }
  next.whatsappImportKeys=[...keys];
}
export function revision(db,draft,minDate=today()) {
  const p = person(db,draft.customer);
  if (!p?.end || p.deleted || !draft.scope || !validDate(draft.date) || draft.date<minDate || draft.date>p.end || !Number.isSafeInteger(draft.qty) || draft.qty<=0 || ![-1,1].includes(draft.direction)) throw Error('Please check the subscription, date and quantity.');
  const last = draft.scope==='recurring'?p.end:draft.date;
  const rows = db.records.filter(r=>r.customer===p.id && r.subscription && r.date>=draft.date && r.date<=last && r.status==='confirmed' && batches[r.batch].meal===draft.meal);
  if (!rows.length) throw Error('No editable subscription deliveries for this meal and date.');
  const qtyDelta = draft.qty*draft.direction;
  for (const row of rows) {
    if (row.qty+qtyDelta<0) throw Error('That reduction is larger than the scheduled quantity.');
    if (qtyDelta>counters(db,row.date,row.batch).free) throw Error('That increase exceeds capacity on '+pretty(row.date)+'.');
  }
  return {rows,last,qtyDelta};
}
export function apply(db,action,minDate=today()) {
  const next=structuredClone(db);
  if (action.kind==='revision') {
    const {rows,qtyDelta}=revision(next,action,minDate);
    rows.forEach(row=>row.qty+=qtyDelta);
  } else if (action.kind==='delivery') {
    const row=next.records.find(item=>item.id===action.id);
    if (!row || row.status!=='confirmed' || row.qty<=0) throw Error('Choose a confirmed delivery.');
    if (row.date>minDate) throw Error('A future delivery cannot be marked delivered.');
    row.status='completed';
  } else if (action.kind==='payment') {
    if (!person(next,action.customer)) throw Error('Choose a saved customer.');
    if (!validDate(action.date) || action.date>minDate) throw Error('Enter a valid payment date up to today.');
    if (!Number.isSafeInteger(action.amount) || action.amount<=0) throw Error('Enter a positive whole rupee amount.');
    const balance=bill(next,action.customer,action.date.slice(0,7)).balance;
    if (action.amount>balance) throw Error('The payment exceeds the outstanding balance for that month.');
    next.payments.push({customer:action.customer,date:action.date,amount:action.amount});
  } else if (action.kind==='order') {
    if (!validDate(action.date) || action.date<minDate || !Array.isArray(action.plan) || !action.plan.length) throw Error('Choose an upcoming date and an available plan.');
    let customer = person(next,action.customer);
    if (!customer && action.newName?.trim()) {
      customer = {id:newId(),name:action.newName.trim(),locality:'One-off customer'};
      next.customers.push(customer);
    }
    if (!customer||customer.deleted) throw Error('Choose a customer.');
    const group=newId();
    for (const {batch,qty} of action.plan) {
      if (!Object.hasOwn(batches,batch) || !Number.isSafeInteger(qty) || qty<=0 || qty>counters(next,action.date,batch).free) throw Error('Capacity changed. Review the current available plans.');
      next.records.push({id:newId(),group,customer:customer.id,date:action.date,batch,qty,price:batches[batch].price,status:'reserved',message:action.message});
    }
  } else if (action.kind==='status') {
    if (!['confirmed','declined'].includes(action.status)) throw Error('Choose a valid order status.');
    const rows=next.records.filter(r=>action.group?r.group===action.id:r.id===action.id);
    if (!rows.length || rows.some(r=>r.date<minDate || !['reserved','decision'].includes(r.status))) throw Error('This order is no longer pending.');
    if (action.status==='confirmed') {
      for (const row of rows) {
        if (row.status==='decision' && row.qty>counters(next,row.date,row.batch).free) throw Error('This batch does not have enough capacity.');
        row.status='confirmed';
      }
    } else {
      rows.forEach(row=>row.status='declined');
    }
  } else if(action.kind==='whatsapp-import') {
    importWhatsApp(next,action.items,minDate);
  } else if(action.kind==='whatsapp-draft') {
    const message=action.message?.trim();
    if(!message||message.length>2000)throw Error('Enter a WhatsApp draft of up to 2,000 characters.');
    next.whatsappDrafts=[{id:newId(),message,createdAt:new Date().toISOString(),opened:action.opened===true},...(next.whatsappDrafts??[])].slice(0,20);
  } else if(action.kind==='whatsapp-opened') {
    const draft=next.whatsappDrafts?.find(entry=>entry.id===action.id);
    if(draft)draft.opened=true;
  } else if(action.kind==='customer-create') {
    const name=action.name?.trim();
    if(!name||name.length>60)throw Error('Enter a customer name.');
    next.customers.push({id:newId(),name,locality:action.locality?.trim().slice(0,60)||'One-off customer'});
  } else if(action.kind==='customer-delete') {
    const customer=person(next,action.customer);
    if(!customer||customer.deleted)throw Error('Choose a saved customer.');
    if(next.records.some(row=>row.customer===customer.id)||next.payments.some(payment=>payment.customer===customer.id)){
      customer.deleted=true;
    }else{
      next.customers=next.customers.filter(entry=>entry.id!==customer.id);
    }
  } else if(action.kind==='customer-phone') {
    const customer=person(next,action.customer);
    const phone=normalizePhone(action.phone);
    if(!customer||(action.phone?.trim()&&!phone))throw Error('Enter an Indian mobile number or a number with its country code.');
    if(phone&&next.customers.some(p=>p.id!==customer.id&&p.phone===phone))throw Error('This number already belongs to another customer.');
    if(phone)customer.phone=phone;
    else delete customer.phone;
  } else throw Error('Unsupported action.');
  return next;
}
const storageKey='chalao-workspace-v1';
function validWorkspace(db) {
  return Array.isArray(db?.customers)&&db.customers.every(p=>typeof p?.id==='string'&&typeof p.name==='string'&&typeof p.locality==='string')&&
    Array.isArray(db.records)&&db.records.every(r=>validDate(r?.date)&&Object.hasOwn(batches,r.batch)&&db.customers.some(p=>p.id===r.customer)&&Number.isFinite(r.qty))&&
    Array.isArray(db.payments)&&db.payments.every(p=>validDate(p?.date)&&Number.isFinite(p.amount))&&
    (db.whatsappDrafts===undefined||Array.isArray(db.whatsappDrafts)&&db.whatsappDrafts.every(d=>typeof d?.message==='string'&&typeof d.id==='string'&&Number.isFinite(Date.parse(d.createdAt))))&&
    (db.whatsappImportKeys===undefined||Array.isArray(db.whatsappImportKeys));
}
function loadWorkspace(storage) {
  try {
    const state=JSON.parse((storage??globalThis.localStorage).getItem(storageKey));
    if(Number.isSafeInteger(state?.version)&&state.version>=0&&validWorkspace(state.db)&&Array.isArray(state.history)){
      return {...state,history:state.history.filter(validWorkspace)};
    }
  }catch{}
  return null;
}
export function readState(storage, initialKitchen=seed) {
  return loadWorkspace(storage)??{db:initialKitchen(),history:[],version:0};
}
export function transact(action,storage=localStorage) {
  const current=readState(storage);
  if (action.expected!==undefined && action.expected!==current.version) {
    const error=Error('The workspace changed. Review the latest preview before confirming.');
    error.code='STALE_REVIEW';
    throw error;
  }
  if (action.kind==='undo' && !current.history.length) throw Error('No committed changes to undo.');
  const state=action.kind==='undo'
    ? {db:current.history.at(-1),history:current.history.slice(0,-1),version:current.version+1}
    : {db:apply(current.db,action),history:action.kind==='whatsapp-opened'?current.history:[...current.history.slice(-14),current.db],version:current.version+1};
  storage.setItem(storageKey,JSON.stringify(state));
  return state;
}
export function initialize(storage, initialKitchen=seed) {
  const previous=loadWorkspace(storage);
  if(previous)return previous;
  const initial={db:initialKitchen(),history:[],version:0};
  try{(storage??globalThis.localStorage).setItem(storageKey,JSON.stringify(initial));}catch{}
  return initial;
}
