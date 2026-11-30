import {addDays,batches,bill,lastClosedMonth,money,normalizePhone,pendingOrderPlan,validDate} from './model.mjs';
import {normalize,quantityWord,stripVerbDo} from './parse.mjs';

const whatsappText=value=>value.normalize('NFC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[\u00a0\u202f]/g,' ');
const whatsappKey=value=>whatsappText(value).toLocaleLowerCase('en-IN').replace(/\s+/g,' ').trim();
const whatsappWords=(english,hinglish,hindi,lang)=>lang==='Hindi'?hindi:lang==='Hinglish'?hinglish:english;
const groupMessagePrefix=/^(?:sab(?:hi)?\s*ko\s+(?:msg|message)\s+bhej\s+(?:do|dijiye)|सब(?:ही)?को\s+(?:मैसेज|मेसेज|संदेश)\s+भेज\s+(?:दो|दीजिए))(?=[\s,.!?।:]|$)[\s,.!?।:]*/iu;

export function whatsappIntent(raw) {
  const words=whatsappKey(raw);
  const groupMessage=groupMessagePrefix.test(words);
  const channel=/\bwhats\s*app\b|व्हाट्सऐप|व्हाट्सएप|वॉट्सऐप/u;
  const paymentTopic=/\b(payments?|bills?|unpaid|paise|outstanding|baki|baaki)\b|भुगतान|पैसे|बकाया/.test(words);
  const reminderCue=/\bremind(?:er|ers)?\b|रिमाइंडर|याद दिला/.test(words);
  const sendBalance=!groupMessage&&!/\bgroup\b|ग्रुप|समूह/.test(words)&&
    /\b(?:send|bhej\w*)\b|भेज/.test(words)&&/\b(?:outstanding|unpaid|baki|baaki)\b|बाकी|बकाया/.test(words);
  if(paymentTopic&&(reminderCue||sendBalance))return {kind:'reminders'};
  if(!groupMessage&&(!channel.test(words)||!(/\b(group|broadcast|announcement|announce|sabko|everyone|send|bhej\w*|share)\b|ग्रुप|समूह|भेज|सबको|बताओ/.test(words))))return null;
  const content=whatsappText(raw).trim();
  const spokenBody=content.match(/(?:\b(?:ki|that)\b|(?:^|\s)कि)\s+(.+)/isu)?.[1];
  const message=(groupMessage?content.replace(groupMessagePrefix,'').replace(/^(?:ki|that|कि)\s+/iu,''):spokenBody??content
    .replace(/^.*?(?:\bbhej\s+(?:do|dijiye)|\bsend\b|भेज\s*(?:दो|दीजिए))\s*/iu,'')
    .replace(/^(?:a\s+)?whats\s*app\s+(?:group\s+)?/iu,'')
    .replace(/^(?:(?:a\s+)?(?:group\s+)?(?:message|announcement|update)\s*[:–-]\s*|[:–-]\s*)/iu,'')).trim();
  const subject=whatsappKey(message);
  const type=/\b(holiday|closed|chhutti|chutti|band)\b|छुट्टी|बंद/.test(subject)?'holiday':
    /\b(delay(?:ed)?|late|der|timing|reschedul\w*)\b|देरी|देर|समय बदले/.test(subject)?'timing':'menu';
  return {kind:'announcement',type,message};
}

function whatsappDate(text,base) {
  const cleaned=normalize(text);
  const second=/\b(parson|day after tomorrow)\b/.test(cleaned);
  const relative=[/\b(aaj|today)\b/.test(cleaned)?base:null,
    /\b(kal|tomorrow)\b/.test(cleaned.replace(/\bday after tomorrow\b/g,''))?addDays(base,1):null,second?addDays(base,2):null];
  const options=[...new Set([...(cleaned.match(/\b\d{4}-\d\d-\d\d\b/g)??[]).filter(validDate),...relative.filter(Boolean)])];
  return {date:options.length===1?options[0]:null,ambiguous:options.length>1};
}

export function announcementDraft(intent,lang,kitchenName,base) {
  const {date,ambiguous}=whatsappDate(intent.message,base);
  const headings={
    menu:['Menu update',date===base?'Aaj ka menu update':'Menu update','मेन्यू की जानकारी'],
    holiday:['Kitchen holiday','Kitchen ki chhutti','रसोई की छुट्टी'],
    timing:['Delivery timing update','Delivery timing update','डिलीवरी के समय की सूचना']
  };
  const heading=whatsappWords(...headings[intent.type],lang);
  const greeting=whatsappWords('Hello everyone!','Namaste sabhi ko!','सभी को नमस्ते!',lang);
  const signoff=whatsappWords('Thank you','Shukriya','धन्यवाद',lang);
  const cutoff=normalize(intent.message).match(/\b(\d{1,2}:[0-5]\d(?:\s*[ap]\.?m\.?)?)\s*(?:tak\b|तक)/i)?.[1]
    ??normalize(intent.message).match(/\b(?:by|before|until)\s+(\d{1,2}:[0-5]\d(?:\s*[ap]\.?m\.?)?)/i)?.[1]??null;
  return {date,ambiguous,cutoff,message:intent.message?greeting+'\n\n*'+heading+'*\n'+intent.message+'\n\n'+signoff+(kitchenName?'! — '+kitchenName:'!'):''};
}

export function whatsappLink(message,recipient='') {
  if(!recipient)return 'https://api.whatsapp.com/send?text='+encodeURIComponent(message);
  const phone=normalizePhone(recipient);
  if(!phone)return null;
  return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
}

export function unpaidForClosedMonth(db,month,base) {
  if(!validDate(month+'-01')||month>lastClosedMonth(base))return [];
  return db.customers.map(customer=>({customer,balance:bill(db,customer.id,month).balance}))
    .filter(row=>row.balance>0).sort((a,b)=>b.balance-a.balance);
}

export function reminderMessage(customer,balance,month,lang,kitchenName) {
  const period=new Intl.DateTimeFormat(lang==='Hindi'?'hi-IN':'en-IN',{year:'numeric',month:'long',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));
  const amount=money(balance), name=customer.name;
  const message=whatsappWords(
    'Hi '+name+', a gentle reminder that '+amount+' is outstanding for your '+period+' tiffin bill. Please let us know when it’s paid. Thank you!',
    'Namaste '+name+' ji! '+period+' ke tiffin bill ka '+amount+' baaki hai. Payment kar dein to humein bata dijiyega. Shukriya!',
    'नमस्ते '+name+' जी! '+period+' के टिफिन बिल का '+amount+' बाकी है। भुगतान हो जाए तो हमें बता दीजिएगा। धन्यवाद!',lang);
  return kitchenName?message+'\n— '+kitchenName:message;
}

export const whatsappThreadLimit=8000;
export const whatsappRowLimit=40;
const whatsappStamp='(\\d{1,2})[/.\\-](\\d{1,2})[/.\\-](\\d{2,4}),?\\s+\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s*[ap]\\.?m\\.?)?';
const whatsappHeader=new RegExp('^(?:\\['+whatsappStamp+'\\]\\s*|'+whatsappStamp+'\\s+[-–]\\s+)','i');
const whatsappSender=/^([^:\n]{1,100}):\s*(.+)$/u;

function whatsappEntries(raw) {
  const entries=[];
  for(const rawLine of whatsappText(raw).split(/\r?\n/)){
    const source=rawLine.trim();
    if(!source)continue;
    const header=source.match(whatsappHeader);
    const rest=header?source.slice(header[0].length):source;
    const identity=rest.match(whatsappSender);
    const previous=entries.at(-1);
    if(!header&&!identity&&previous?.stamp&&previous.sender){
      previous.source+='\n'+source;
      previous.message+=' '+source;
      continue;
    }
    let stamp=null;
    if(header){
      const [d,m,y]=(header[1]?header.slice(1,4):header.slice(4,7)).map(Number);
      const date=[y<100?2000+y:y,String(m>12?d:m).padStart(2,'0'),String(m>12?m:d).padStart(2,'0')].join('-');
      if(validDate(date))stamp=date;
    }
    entries.push({source,sender:identity?.[1].trim()??'',message:identity?.[2].trim()??rest,stamp});
  }
  return entries;
}

function whatsappFingerprint(text) {
  let hash=14695981039346656037n;
  for(const character of whatsappKey(text))hash=BigInt.asUintN(64,(hash^BigInt(character.codePointAt(0)))*1099511628211n);
  return hash.toString(16).padStart(16,'0');
}

function whatsappCustomers(db,sender) {
  const phone=normalizePhone(sender);
  const identity=whatsappKey(normalize(sender));
  return db.customers.filter(p=>whatsappKey(normalize(p.name))===identity||
    whatsappKey(normalize(p.name+' ('+p.locality+')'))===identity||(phone&&p.phone===phone));
}

function readyWhatsAppReply(row,db,base,defaultDate) {
  const value=normalize(row.message).replace(/[.!?।…]+$/u,'').trim();
  const recipients=whatsappCustomers(db,row.sender);
  if(!row.sender)return {...row,reason:'Add a customer name before this message.'};
  if(recipients.length!==1)return {...row,reason:recipients.length?'More than one customer has this name. Add the area in parentheses.':'No saved customer matches this name or number.'};
  const customer=recipients[0].id;
  const reply={...row,customer};
  if(/^(?:no|nahi|cancel|not for me)\b/.test(value))return {...reply,negative:true,reason:'Check the customer’s cancellation or refusal.'};
  if(/\b(same(?: for me)?|mere liye bhi|mera bhi)\b|मेरे लिए भी|मेरा भी/.test(value))return {...reply,reason:'Ask for the meal and quantity.'};
  const chosen=whatsappDate(value,row.stamp??base);
  if(chosen.ambiguous)return {...reply,reason:'This reply mentions more than one date.'};
  if(/^(?:yes(?:[ ,]+please)?|haan(?:[ ,]+ji)?|confirmed|confirm(?:[ ,]+please)?|haan[ ,]+confirm(?: karo| kar do)?|pakka)(?:[ ,]+(?:for\s+)?(?:today|tomorrow|day after tomorrow|aaj|kal|parson|\d{4}-\d\d-\d\d)(?:\s+ke liye)?)?$/.test(value)){
    const holds=db.records.filter(r=>r.customer===customer&&r.status==='reserved'&&r.date>=base&&r.group&&(!chosen.date||r.date===chosen.date));
    if(new Set(holds.map(r=>r.group)).size!==1)return {...reply,reason:'Match this yes to one held order.'};
    const first=holds[0];
    return {...reply,kind:'accept',group:first.group,date:first.date,meal:batches[first.batch].meal,qty:holds.reduce((n,r)=>n+r.qty,0)};
  }
  if(recipients[0].deleted)return {...reply,reason:'No saved customer matches this name or number.'};
  const lunch=/\b(lunch|dopahar)\b/.test(value), dinner=/\b(dinner|shaam|raat)\b/.test(value);
  const meal=lunch===dinner?null:lunch?'lunch':'dinner';
  const date=chosen.date??defaultDate;
  const numbers=stripVerbDo(value).replace(/\b\d{4}-\d\d-\d\d\b|\b\d{1,2}:[0-5]\d\b/g,'').match(/\b[a-z0-9]+\b/g)??[];
  const quantities=[...new Set(numbers.map(quantityWord).filter(n=>Number.isSafeInteger(n)&&n>0))];
  const qty=quantities.length===1?quantities[0]:null;
  const request={...reply,meal,date,qty};
  if(!meal||!qty||/(?:^|\s)-\d|\b\d+\.\d+\b/.test(value))return {...request,reason:'Specify one meal and one quantity.'};
  if(!validDate(date)||date<base)return {...request,reason:'Choose an upcoming order date.'};
  if(/\b(undo|cancel|discard|kam|reduce|instead|nahi|no|mat)\b|मत|रद्द/.test(value))return {...request,reason:'Review this correction or instruction manually.'};
  const simpleOrder=/^(?:(?:aaj|kal|parson|today|tomorrow)\s+)?(?:[a-z0-9]+\s+(?:lunch|dinner|dopahar|shaam|raat)|(?:lunch|dinner|dopahar|shaam|raat)\s+[a-z0-9]+)(?:\s+(?:tiffins?|meals?|please|aaj|kal|parson|today|tomorrow))*$/;
  if(!simpleOrder.test(value)&&!(/\b(chahiye|bhejo|send|order|reserve|need|want|book|please)\b|चाहिए|भेज/.test(value)))return {...request,reason:'Check whether this is an order request.'};
  if(!pendingOrderPlan(db,date,meal,qty))return {...request,reason:'This request exceeds available capacity.'};
  return {...request,kind:'request'};
}

// This parser only produces proposals. Source text never enters the command handler,
// network parser, or the persisted workspace.
export function parseWhatsAppThread(raw,db,base,defaultDate=base) {
  if(raw.length>whatsappThreadLimit)throw Error('Paste a shorter WhatsApp excerpt.');
  const entries=whatsappEntries(raw);
  if(entries.length>whatsappRowLimit)throw Error('Paste no more than 40 WhatsApp lines.');
  const seen=new Set(db.whatsappImportKeys??[]);
  const rows=entries.map(entry=>{
    const key=whatsappFingerprint((entry.stamp??defaultDate)+'\n'+entry.sender+'\n'+entry.message.replace(/[.!?।…]+$/u,''));
    const row={...entry,key};
    if(seen.has(key))return {...row,reason:'This reply is already in the list or was imported.'};
    seen.add(key);
    return readyWhatsAppReply(row,db,base,defaultDate);
  });
  return rows.map(row=>{
    if(!row.kind)return row;
    const conflict=rows.some(other=>other!==row&&other.customer===row.customer&&
      (other.negative||(other.kind&&other.date===row.date&&other.meal===row.meal)));
    return conflict?{...row,kind:null,reason:'This customer has conflicting replies.'}:row;
  });
}
