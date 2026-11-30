import {addDays, validDate} from './model.mjs';

export const locales = {'Hinglish':'hi-IN','Hindi':'hi-IN','English':'en-IN'};
const scriptWords = {
  कल:'kal', आज:'aaj', परसों:'parson', से:'se', सिर्फ:'sirf', सिर्फ़:'sirf', रोज:'roz', रोज़:'roz',
  दो:'do', तीन:'teen', चार:'char', छह:'chhe', आठ:'aath', दस:'das', बारह:'barah', बीस:'bees', एक:'ek', पांच:'paanch', पाँच:'paanch',
  शर्मा:'sharma', राजेश:'rajesh', नेहा:'neha', जी:'ji', सेक्टर:'sector', चौदह:'chaudah', वाले:'wale', टिफिन:'tiffin', टिफ़िन:'tiffin',
  कम:'kam', ज्यादा:'zyada', ज़्यादा:'zyada', एक्स्ट्रा:'extra', लंच:'lunch', डिनर:'dinner', खाना:'khana', नहीं:'nahi', हाँ:'haan', हां:'haan',
  कन्फर्म:'confirm', कंफर्म:'confirm', पक्का:'pakka', करो:'karo', कैंसल:'cancel', कर:'kar', बाद:'late', वाला:'wala', ऑप्शन:'option', कस्टमर:'customer', पूछ:'pooch',
  पहले:'early', दोनों:'dono', शाम:'shaam', रात:'raat', दोपहर:'dopahar', कितने:'kitne', करसकते:'kar sakte',
  कितनी:'kitni', कितना:'kitna', बनाना:'banana', बनाने:'banane', बनानेहैं:'banane hain', हैं:'hain', है:'hai', होंगे:'honge',
  का:'ka', के:'ke', की:'ki', हिसाब:'hisaab', बताओ:'batao', बताइए:'bataiye', चाहिए:'chahiye',
  सात:'saat', नौ:'nau', ग्यारह:'gyarah', तेरह:'terah', पंद्रह:'pandrah', पन्द्रह:'pandrah', पन्द्रा:'pandrah',
  पच्चीस:'pachis', तीस:'tees', शरमा:'sharma', रवी:'ravi', रवि:'ravi',
  सैक्टर:'sector', सेकटर:'sector', एम:'m', जीरोड:'g road', रोड:'road', बोला:'bola',
  नया:'new', नई:'new', ऐड:'add', एड:'add', जोड़ो:'add', जोड़ें:'add', जोड़िए:'add', जोड़:'add', कीजिए:'karo', करिए:'karo',
  ग्राहक:'customer', ग्राहक़:'customer', नाम:'naam', एरिया:'area', इलाका:'area', लोकेशन:'area',
  टिफिंस:'tiffin', टिफिन्स:'tiffin', टिफ़िन्स:'tiffin', मील्स:'tiffin', टिफ़िंस:'tiffin',
  स्टेटस:'status', स्थिति:'status', बिल:'bill', बैलेंस:'balance', बकाया:'balance', भुगतान:'payment', पेमेंट:'payment', पेमेंट्स:'payment',
  कमाई:'earnings', ऑर्डर:'order', ऑर्डर्स:'order', लंबित:'pending', पेंडिंग:'pending', दिखाओ:'dikhao', बताइये:'bataiye', बाकी:'baaki',
  क्या:'kya', कौनसी:'kaunsi', कौनसे:'kaunse', कब:'kab', को:'ko', डिलीट:'delete', हटा:'hata', हटाओ:'hatao', हटाएँ:'hatao', हटाएं:'hatao',
  लिए:'liye', ने:'ne', दे:'de', दिए:'diye', दिये:'diye', दिया:'diya', रुपये:'rupaye', रुपए:'rupaye', रुपया:'rupaya', पैसे:'paise',
  बता:'bata', भेज:'bhej', बढ़ा:'badha', बढ़ा:'badha', बंद:'band', शुरू:'shuru',
  व्हाट्सऐप:'whatsapp', व्हाट्सएप:'whatsapp', व्हाट्सअप:'whatsapp', रद्द:'radd', वापस:'wapas', लो:'lo'
};
const quantities = {ek:1,one:1,do:2,two:2,teen:3,tin:3,three:3,char:4,chaar:4,four:4,paanch:5,panch:5,five:5,chhe:6,six:6,saat:7,seven:7,aath:8,eight:8,nau:9,nine:9,das:10,ten:10,gyarah:11,eleven:11,barah:12,twelve:12,terah:13,thirteen:13,chaudah:14,chauda:14,fourteen:14,pandrah:15,pandra:15,fifteen:15,bees:20,bis:20,twenty:20,pachis:25,pachchis:25,tees:30,thirty:30};
export const quantityWord=word=>/^\d+$/.test(word)?Number(word):Object.hasOwn(quantities,word)?quantities[word]:null;
export const normalize = raw => raw.normalize('NFC').toLowerCase().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406))
  .replace(/[\p{Script=Devanagari}\p{M}]+/gu,w=>Object.hasOwn(scriptWords,w)?scriptWords[w]:w)
  .replace(/\b(?:sharm+a|sharama|sarma)\b/g,'sharma')
  .replace(/\b(?:nehaa|naiha)\b/g,'neha').replace(/\b(?:rajes|raajesh|rajish)\b/g,'rajesh')
  .replace(/\b(?:sektor|secktor|sextor|sactor)\b/g,'sector')
  .replace(/\b(?:em[ .]*gee|m[ .]*g|m\s+ji)[ .]+road\b/g,'mg road')
  .replace(/\b(?:parso|parsoon|parsonn)\b/g,'parson').replace(/\b(?:tifin|tiffins)\b/g,'tiffin')
  .replace(/\b(lunch|dinner)es\b/g,'$1').trim();
const numberedSector = text => text.replace(/\bsector\s*([a-z]+|\d+)\b/g,(match,word)=>{
  const number=quantityWord(word);
  return number!==null?'sector '+number:match;
});
const bounded = (phrase,flags='u')=>new RegExp('(?<![\\p{L}\\p{M}\\p{N}])'+phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{M}\\p{N}])',flags);
const filler='hello[\\s,]+(?:suvaak|suvak)|(?:हेलो|नमस्ते)[\\s,]+(?:सुवाक्?|सुवाक)|ek kaam karo|एक काम करो|actually|please|umm+|uh+|arre|arey|suno|bhai|matlab|अरे|सुनो|भाई|प्ली[ज़ज]+|मतलब|असल में|उम्+';
const openingFiller=new RegExp('^(?:(?:'+filler+')[\\s,!.।…–—-]+)+','iu');
const conversationalFiller=new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(?:'+filler+')(?![\\p{L}\\p{M}\\p{N}])','giu');
export const trimSpeechOpening=raw=>raw.trim().replace(openingFiller,'').trim();

const correctionCue='(?:[,;.!…–—-]+\\s*)?(?:nahi[n]?|no\\s+wait|make\\s+that|instead)\\s*[,;.!…–—-]*\\s*';
const dayPhrase='day after tomorrow|tomorrow|today|parson|kal|aaj|\\d{4}-\\d{2}-\\d{2}';
const mealPhrase='lunch|dinner|dopahar|shaam|raat';
const numberPhrase='\\d+|'+Object.keys(quantities).join('|');
const correctedDay=new RegExp('\\b(?:'+dayPhrase+')\\b(\\s+se)?\\s*'+correctionCue+'('+dayPhrase+')\\b(\\s+se)?','g');
const correctedMeal=new RegExp('\\b(?:'+mealPhrase+')\\b\\s*'+correctionCue+'('+mealPhrase+')\\b','g');
const correctedQuantity=new RegExp('(?<!sector )(?<![\\w:-])(?:'+numberPhrase+')(?![\\w:-])(\\s+(?:tiffin|meals?|lunch|dinner))?\\s*'+correctionCue+'('+numberPhrase+')(?![\\w:-])','g');
const leadingCorrection=new RegExp('^(?:(?:no\\s+wait|make\\s+that|correction)\\b|nahi[n]?[.,])\\s*[,:.!…–—-]*\\s*(?=(?:'+dayPhrase+'|'+mealPhrase+'|'+numberPhrase+')\\b)');

// Stage 1: Normalize speech while keeping the original transcript for names and message text.
function cleanCommand(raw) {
  let text=numberedSector(normalize(trimSpeechOpening(raw))).replace(conversationalFiller,' ').replace(/\s+/g,' ').replace(/^\s*[,!.।…]+\s*/,'').trim();
  let correction=leadingCorrection.test(text);
  text=text.replace(leadingCorrection,'');
  // Repeat only when a same-field replacement shortened the command.
  let previous;
  do {
    previous=text;
    text=text.replace(correctedDay,(_,oldScope,day,newScope)=>day+(newScope||oldScope||''))
      .replace(correctedMeal,(_,meal)=>meal)
      .replace(correctedQuantity,(match,unit,quantity,index,line)=>{
        const after=line.slice(index+match.length);
        return quantity+(unit&&!/^\s+(?:tiffin|meals?|lunch|dinner)\b/.test(after)?unit:'');
      });
    correction||=text!==previous;
  }while(text!==previous);
  return {text:text.trim(),correction};
}

function originalPhrase(raw,phrase) {
  const words=[...raw.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu)];
  const count=phrase.split(' ').length;
  for(let index=words.length-count;index>=0;index--){
    const first=words[index], last=words[index+count-1];
    const span=raw.slice(first.index,last.index+last[0].length);
    if(normalize(span).replace(/\s+/g,' ')===phrase)return span;
    if(normalize(span).replace(/[’']s$/u,'')===phrase)return span.replace(/[’']s$/iu,'');
  }
  return phrase;
}

const consonants=Object.fromEntries('क:k ख:kh ग:g घ:gh च:ch छ:chh ज:j झ:jh ट:t ठ:th ड:d ढ:dh त:t थ:th द:d ध:dh न:n ण:n प:p फ:f ब:b भ:bh म:m य:y र:r ल:l व:v श:sh ष:sh स:s ह:h'.split(' ').map(pair=>pair.split(':')));
const vowels=Object.fromEntries('अ:a आ:a इ:i ई:i उ:u ऊ:u ए:e ऐ:ai ओ:o औ:au ा:a ि:i ी:i ु:u ू:u े:e ै:ai ो:o ौ:au ं:n ँ:n ्:'.split(' ').map(pair=>pair.split(':')));
function nameKey(value){
  const transliterated=normalize(value).replace(/[\p{Script=Devanagari}\p{M}]+/gu,word=>
    Array.from(word).map((letter,index)=>consonants[letter]?consonants[letter]+
      (Object.hasOwn(vowels,word[index+1])||index===word.length-1?'':'a'):vowels[letter]??letter).join(''));
  return transliterated.replace(/\b(?:ji|sir|madam)\b/g,'').replace(/[^\p{L}\p{M}]/gu,'').replace(/ee/g,'i').replace(/oo/g,'u');
}
function lookupCustomers(name,customers){
  const key=nameKey(name);
  if(!key)return [];
  const exact=customers.filter(customer=>nameKey(customer.name)===key);
  return (exact.length?exact:customers.filter(customer=>customer.name.split(/\s+/).some(part=>nameKey(part)===key))).map(customer=>customer.id);
}

// "Do" makes these verbs imperative. It is a number in "do tiffin".
export const stripVerbDo=text=>text.replace(/\b(kar|bata|bhej|badha|hata|de)\s+do\b/g,'$1');
const currencyNumber=/\b\d[\d,]*\d\b/g;
const ungroupMoney=text=>text.replace(currencyNumber,group=>
  /^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})$/.test(group)?group.replaceAll(',',''):group);
function paymentAmount(text){
  if(/\b(?:negative|minus)\b|-\s*(?:₹\s*)?\d|\d\.\d/.test(text))return null;
  const matches=ungroupMoney(text).match(/\d+|[a-z]+/g)??[];
  const amounts=matches.map(quantityWord).filter(amount=>amount!==null);
  return amounts.length===1&&Number.isSafeInteger(amounts[0])&&amounts[0]>0?amounts[0]:null;
}

// Stage 2: Require a query shape before classifying writes. A question mark alone is no intent.
function classifyIntent(text,raw,{negated,capacity,direction,select,hasQuantity}) {
  const phrase=text.replace(/[.!?।…]+$/u,'').trim();
  if(/^(?:(?:cancel|discard)(?: that)?|radd)$/.test(phrase))return {kind:'cancel'};
  if(/^(?:undo(?: that)?|wapas lo|last change undo kar do)$/.test(phrase))return {kind:'undo'};
  if(/^(?:(?:haan[ ,]+)?(?:confirm|pakka)\s+(?:karo|kar\s+do)|yes[ ,]+confirm|confirm)$/.test(phrase))return {kind:'confirm'};
  if(/^(replay|repeat|fir se bolo)$/.test(phrase))return {kind:'replay'};
  if(negated)return {kind:null};
  const removal=phrase.match(/^(?:delete|remove|hatao) (?:the )?customer(?: (.+))?$/u)
    ??phrase.match(/^customer (?:delete(?: kar do| karo)?|hatao|hata do)(?: (.+))?$/u)
    ??phrase.match(/^(?:customer )?(.+?) ko (?:customer list se )?(?:delete(?: kar do| karo)?|hatao|hata do)$/u)
    ??phrase.match(/^customer (.+?) (?:delete(?: kar do| karo)?|hatao|hata do)$/u);
  if(removal)return {kind:'customer-delete',name:removal[1]?originalPhrase(raw,removal[1]):''};
  const add=phrase.match(/^(?:(?:can you |could you )?add (?:a |one |ek )?(?:new |naya )?customer(?:\s+(?:named|called|name is|naam(?: hai)?))?|(?:ek |one )?(?:new |naya )?customer\s+(?:add(?:\s+(?:kar do|karo|karna hai))?|jodo))(?=\s|$)(?:\s+(.*))?$/u)
    ??phrase.match(/^(.+?) ko (?:new |naya )?customer (?:add(?: kar do| karo)?|jodo)$/u);
  if(add)return {kind:'customer-add',name:add[1]?originalPhrase(raw,add[1]):''};
  const mealsOrOrders=/\b(?:orders?|tiffin|meals?|lunch|dinner)\b/.test(phrase);
  if(mealsOrOrders&&/\b(?:cancel|radd)\b/.test(phrase))return {kind:'saved-order-cancel'};
  if(/\b(?:pause|suspend)\b/.test(phrase)||mealsOrOrders&&/\bband kar(?: do|o)?\b/.test(phrase))return {kind:'subscription-pause'};
  if(/\bresume\b/.test(phrase)||mealsOrOrders&&/\b(?:fir )?shuru karo\b/.test(phrase))return {kind:'subscription-resume'};

  const paymentInstruction=/^(?:(?:can you|could you) )?(?:record|log|enter|note)\b/.test(phrase)&&/\b(?:payment|rupees?|rupaye|rupaya)\b|₹/.test(phrase);
  const paidStatement=!mealsOrOrders&&/\bne\s+₹?\s*[\d,.]+(?:\s+(?:rupees?|rupaye|rupaya))?\s+(?:de\s+)?(?:diye|diya)\b/.test(phrase);
  if(paymentInstruction||paidStatement)return {kind:'payment-record'};

  const count='(?:how many|kitne|kitni|kitna)';
  const subject='(?:tiffin|meals?|lunch|dinner|orders? status|payment status|orders?|status|bill|balance|payment)';
  const lookup=phrase.replace(new RegExp('^(?:'+dayPhrase+')\\s+|\\s+(?:on |for )?(?:'+dayPhrase+')$','g'),'')
    .replace(/^(?:show me|tell me|show|check) (?:the )?/u,'');
  const customerName=lookup.match(new RegExp('^(.+?) (?:ka|ke|ki) (?:'+count+' )?'+subject+'(?:\\s+(?:hai|hain|honge|batao|bataiye|dikhao|kya hai))*$','u'))?.[1]
    ??lookup.match(new RegExp('^'+count+' '+subject+' (?:(?:does|has) )?(.+?) (?:have|has)$','u'))?.[1]
    ??lookup.match(new RegExp("^(?:(?:what is|what[’']s) )?(?:"+count+" )?"+subject+" (?:for|of) (.+)$",'u'))?.[1]
    ??lookup.match(/^(?:(?:what is|what[’']s) )?(.+?)[’']s (?:tiffin|meals?|order status|status|bill|balance)$/u)?.[1];
  if(customerName&&/^[\p{L}\p{M}][\p{L}\p{M} .’'-]{0,59}$/u.test(customerName)&&
    !/\b(?:aaj|kal|parson|today|tomorrow|we|i|our|my|the kitchen|orders?|meals?|everyone|lunch|dinner|tiffin|customers?|banana|banane|prepare|make)\b/.test(customerName))
    return {kind:'customer-query',name:originalPhrase(raw,customerName)};
  const writeAmount=/\b(?:add|kam|reduce|extra|more|zyada|order|reserve|book|chahiye|want)\b/.test(text);
  if(/\b(?:hisaab|hisab)\s+(?:batao|bataiye|dikhao|bata do)\b|\b(?:today['’]s totals|daily totals|earnings?|sales|revenue)\b/.test(text))return {kind:'report'};
  if(!writeAmount&&/\b(?:payments?|paise (?:mile|baaki|baki)|balance due|unpaid balances?)\b/.test(text))return {kind:'payments-query'};
  if(/\b(?:(?:pending|open|unconfirmed) orders?|orders? (?:pending|awaiting|waiting)|kitne orders? baaki|(?:how many|show|what are) (?:my |the )?orders?|status of (?:my |the )?orders?|(?:naya|naye) orders? (?:hai|hain|kya))\b/.test(text))return {kind:'orders-query'};
  const prep=/\b(?:kitna|kitne|kitni)\s+(?:(?:tiffin|lunch|dinner|khana)\s+)?(?:banana|banane)\b|\b(?:how many|kitne|kitni|kitna) (?:tiffin|meals?|lunch|dinner)\b/.test(text);
  if(prep&&!hasQuantity&&!writeAmount&&(capacity||/\b(?:can|could) (?:we|you|i)\b/.test(text)))return {kind:'capacity-query'};
  if(prep&&!capacity&&!writeAmount)return {kind:'prep'};
  if(!capacity&&/^(?:what|which|when|how|kaunsi|kaunse|kitne|kitni|kitna|kab|kya)\b/u.test(phrase))return {kind:'read-unknown'};
  if(select)return {kind:'select'};
  if(capacity)return {kind:'capacity'};
  if(direction===-1||(direction===1&&/\b(roz|se|subscription|daily|har din)\b/.test(text)))return {kind:'revision'};
  if(/\b(order|chahiye|want|need|book|reserve|bhejo)\b/.test(text)||(/\badd\b/.test(text)&&mealsOrOrders&&hasQuantity))return {kind:'order'};
  return {kind:null};
}
function matches(text, customers) {
  const sector=text.match(/\bsector\s+\d+\b/)?.[0];
  if(sector)return customers.filter(p=>bounded(sector).test(numberedSector(normalize(p.locality)))).map(p=>p.id);
  const found = customers.filter(p=>{
    const name=normalize(p.name), [first]=name.split(' ');
    const neighborhood=numberedSector(normalize(p.locality));
    return bounded(name).test(text) || (first && bounded(first).test(text)) ||
       (neighborhood&&neighborhood!=='one-off customer' && bounded(neighborhood).test(text)) ||
       (neighborhood==='mg road' && /m\.?\s*g\.?\s+road|em gee road/.test(text));
  });
  return found.length ? found.map(p=>p.id) : /\bsharma\b/.test(text)?customers.filter(p=>p.name.endsWith(' Sharma')).map(p=>p.id):[];
}
export function parseLocal(raw,customers,date) {
  const {text,correction}=cleanCommand(raw);
  const exactDates = [...new Set((text.match(/\b\d{4}-\d\d-\d\d\b/g)||[]).filter(validDate))];
  const twoDays=/\b(parson|day after tomorrow)\b/.test(text);
  const tomorrow=/\b(kal|tomorrow)\b/.test(text.replace(/\bday after tomorrow\b/g,''));
  const sameDay=/\b(aaj|today)\b/.test(text);
  const dateOptions=[...new Set([...exactDates,...[sameDay?date:null,tomorrow?addDays(date,1):null,twoDays?addDays(date,2):null].filter(Boolean)])];
  const dateConflict=dateOptions.length>1;
  const day=dateConflict?null:dateOptions[0]??null;
  const negated=/\b(?:nahin?|not|never|don['’]t)\b/.test(text);
  const dinner=/\b(dinner|shaam|raat)\b/.test(text);
  const lunch=/\b(lunch|dopahar)\b/.test(text);
  const meal=dinner&&!lunch?'dinner':lunch&&!dinner?'lunch':null;
  let candidates=matches(text,customers);
  const unmatchedLocality=/\bsector\s+\d+\b/.test(text)&&!candidates.length;
  const localities=customers.filter(p=>candidates.includes(p.id)).map(p=>numberedSector(normalize(p.locality))).filter(area=>/\d/.test(area)).sort((a,b)=>b.length-a.length);
  const withoutLocalities=localities.reduce((rest,area)=>rest.replace(bounded(area,'gu'),' '),text);
  const numberText=stripVerbDo(withoutLocalities).replace(/\b\d{4}-\d\d-\d\d\b/g,'').replace(/\bsector\s*\d+\b/g,'').replace(/\b(12:30|1:30|8:00)\s*(pm)?/g,'').replace(/\bdo\s+(?:you|we|they|i|it)\b/g,'');
  const numbers=(numberText.match(/\b[a-z0-9]+\b/g)||[]).map(quantityWord).filter(n=>Number.isSafeInteger(n)&&n>0);
  const unique=[...new Set(numbers)];
  const direction=/\b(kam|less|reduce|remove|minus|fewer|decrease)\b/.test(text)?-1:/\b(zyada|increase|add|more|extra)\b/.test(text)?1:null;
  const once=/\b(sirf|only|one day|just tomorrow|just today)\b/.test(text);
  const recurring=/\b(kal se|aaj se|from tomorrow|from today|starting|daily|every day|roz|recurring)\b/.test(text);
  const scopeConflict=once&&recurring;
  const scope=scopeConflict?null:once?'once':recurring?'recurring':null;
  const capacity=/\b(sakte|available|availability|capacity|fit|space|room)\b/.test(text) ||
    (/\b(?:can|could) (?:we|you|i)\b/.test(text)&&Boolean(meal||numbers.length)) ||
    (/\bextra\b/.test(text)&&Boolean(meal&&numbers.length)&&/\?$/.test(text));
  const select = /\b(split|dono|both|full|later slot wala|late slot wala|later wala|late wala|pooch|ask the customer)\b/.test(text)?'full':/\b(partial|sirf early|early only|only early|early wala)\b/.test(text)?'partial':null;
  const preferred=/\b(early|12:30)\b/.test(text)&&!select?'early':/\b(later|late|1:30)\b/.test(text)&&!select?'late':null;
  let explicitCustomer=raw.match(/(?:customer\s*[:=]|customer ka naam\s+|naam\s+|for\s+)([\p{L}][\p{L} .'-]{1,45})\s*$/iu)?.[1]?.trim();
  if(explicitCustomer&&new RegExp('^(?:'+dayPhrase+'|'+mealPhrase+')$').test(normalize(explicitCustomer)))explicitCustomer=undefined;
  const intent=classifyIntent(text,raw,{negated,capacity,direction,select,hasQuantity:numbers.length>0});
  if(intent.kind==='customer-query'||intent.kind==='customer-delete')candidates=lookupCustomers(intent.name,customers);
  else if(intent.kind==='order'&&!unmatchedLocality&&!candidates.length){
    const recipient=text.replace(new RegExp('^(?:'+dayPhrase+')\\s+'),'').match(/^([\p{L}\p{M} .’'-]{1,60}) ke liye\b/u)?.[1];
    if(recipient){
      candidates=lookupCustomers(recipient,customers);
      explicitCustomer=originalPhrase(raw,recipient);
    }
  }else if(!intent.kind&&!candidates.length&&!unmatchedLocality)candidates=lookupCustomers(text.replace(/[.!?।…]+$/u,''),customers);
  if(intent.kind==='payment-record'){
    const payer=text.replace(new RegExp('^(?:'+dayPhrase+')\\s+'),'').match(/^(.+?) ne\b/u)?.[1]
      ??text.match(/\bfrom\s+(.+?)(?=\s+(?:today|tomorrow|aaj|kal|parson|on \d{4}-\d{2}-\d{2})\b|[.!?।]?$)/u)?.[1];
    if(payer&&!unmatchedLocality&&!/\bsector \d+\b/.test(text))candidates=lookupCustomers(payer,customers);
    return {...intent,date:day,dateConflict,candidates,amount:paymentAmount(numberText)};
  }
  return {...intent,date:day,meal,qty:unique.length===1?unique[0]:null,
    scope,direction,candidates,select,preferred,explicitCustomer,correction,
    unsureQty:unique.length>1,dateConflict,dateOptions,scopeConflict,unmatchedLocality,mealConflict:dinner&&lunch,negated};
}

const slotPrefixes={
  name:/^(?:(?:my |customer(?:'s)? )?name is|(?:mera |customer ka )?naam(?: hai)?|(?:मेरा\s+|ग्राहक का\s+)?नाम(?:\s+है)?)\s*[:,]?\s+/iu,
  locality:/^(?:(?:my )?(?:area|locality|location)(?: is| hai)?|(?:एरिया|इलाका|लोकेशन)(?:\s+है)?)\s*[:,]?\s+/iu
};
// Stage 3: Bind only the field the current prompt is asking for.
export function bindActiveSlot(raw,parsed,slot){
  if(!slot||parsed.negated)return null;
  if(slot==='payment-amount'){
    const text=normalize(trimSpeechOpening(raw)).replace(/[!?।…]+$/u,'').replace(/\.$/u,'');
    return /^(?:amount(?: is)?\s+)?₹?\s*(?:[\d,.]+|[a-z]+)(?:\s+(?:rupees?|rupaye|rupaya))?$/.test(text)?paymentAmount(text):null;
  }
  if(slot==='qty')return !parsed.unsureQty&&!parsed.unmatchedLocality&&parsed.qty<=999?parsed.qty:null;
  if(slot==='date')return !parsed.dateConflict?parsed.date:null;
  if(slot==='meal')return !parsed.mealConflict?parsed.meal:null;
  if(slot==='name'||slot==='locality'){
    const value=trimSpeechOpening(raw).replace(slotPrefixes[slot],'').replace(/[.!?।…]+$/u,'').trim();
    const characters=slot==='name'?/^[\p{L}\p{M}][\p{L}\p{M} .’'-]*$/u:/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,’'-]*$/u;
    return value.length<=60&&characters.test(value)?value:null;
  }
  return null;
}

export function canUseLocal(parsed,draft) {
  // Explicit conflicts are best resolved by asking the user.
  if(parsed.dateConflict||parsed.scopeConflict||parsed.mealConflict||parsed.unsureQty||parsed.unmatchedLocality)return true;
  const {kind,date,meal,qty,scope,direction,candidates,select,preferred,correction,explicitCustomer}=parsed;
  if(kind==='order')return Boolean(qty&&(date&&meal||candidates.length||explicitCustomer));
  if(kind==='capacity')return Boolean(date&&meal&&qty);
  if(kind==='revision')return Boolean(date&&qty&&scope&&direction&&candidates.length);
  return Boolean(draft&&(date||meal||qty||scope||direction||candidates.length||select||preferred||explicitCustomer||correction));
}
export async function interpret(raw, local, context) {
  if (globalThis.location?.protocol==='file:') return local;
  try {
    const res=await fetch('/api/parse',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({text:raw,today:context.date,pending:context.pending,customers:context.customers}),
      signal:AbortSignal.timeout(4500)});
    if (!res.ok) return local;
    const model=await res.json();
    const candidateIds = Array.isArray(model.candidates)?model.candidates.filter(id=>context.customers.some(p=>p.id===id)):[];
    return {...local,
      kind:local.kind || (['revision','capacity','order','select'].includes(model.kind)?model.kind:null),
      qty:local.unsureQty?null:local.qty ?? (Number.isSafeInteger(model.qty)&&model.qty>0?model.qty:null),
      date:local.dateConflict?null:local.date || (validDate(model.date)?model.date:null),
      meal:local.mealConflict?null:local.meal || (['lunch','dinner'].includes(model.meal)?model.meal:null),
      scope:local.scope || (['once','recurring'].includes(model.scope)?model.scope:null),
      direction:local.direction || ([-1,1].includes(model.direction)?model.direction:null),
      preferred:local.preferred || (['early','late','dinner'].includes(model.batch)?model.batch:null),
      select:local.select || (['partial','full'].includes(model.select)?model.select:null),
      candidates:local.candidates.length?local.candidates:candidateIds
    };
  } catch { return local; }
}

