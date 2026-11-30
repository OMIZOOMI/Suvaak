import {addDays, validDate} from './model.mjs';

export const locales = {'Hinglish':'hi-IN','Hindi':'hi-IN','English':'en-IN'};
const hindi = {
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
  सैक्टर:'sector', सेकटर:'sector', एम:'m', जीरोड:'g road', रोड:'road', बोला:'bola'
};
const quantities = {ek:1,one:1,do:2,two:2,teen:3,tin:3,three:3,char:4,chaar:4,four:4,paanch:5,panch:5,five:5,chhe:6,six:6,saat:7,seven:7,aath:8,eight:8,nau:9,nine:9,das:10,ten:10,gyarah:11,eleven:11,barah:12,twelve:12,terah:13,thirteen:13,chaudah:14,chauda:14,fourteen:14,pandrah:15,pandra:15,fifteen:15,bees:20,bis:20,twenty:20,pachis:25,pachchis:25,tees:30,thirty:30};
export const quantityWord=word=>/^\d+$/.test(word)?Number(word):Object.hasOwn(quantities,word)?quantities[word]:null;
export const normalize = raw => raw.normalize('NFC').toLowerCase().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406))
  .replace(/[\p{Script=Devanagari}\p{M}]+/gu,w=>hindi[w]||w)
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
  const candidates=matches(text,customers);
  const confirmation=/^(?:(?:haan[ ,]+)?(?:confirm|pakka)\s+(?:karo|kar\s+do)|yes[ ,]+confirm)[.!?।… ]*$/.test(text);
  const unmatchedLocality=/\bsector\s+\d+\b/.test(text)&&!candidates.length;
  const localities=customers.filter(p=>candidates.includes(p.id)).map(p=>numberedSector(normalize(p.locality))).filter(area=>/\d/.test(area)).sort((a,b)=>b.length-a.length);
  const withoutLocalities=localities.reduce((rest,area)=>rest.replace(bounded(area,'gu'),' '),text);
  const numberText=withoutLocalities.replace(/\b\d{4}-\d\d-\d\d\b/g,'').replace(/\bsector\s*\d+\b/g,'').replace(/\b(12:30|1:30|8:00)\s*(pm)?/g,'').replace(/\b(?:kar\s+do|do\s+(?:you|we|they|i|it))\b/g,'');
  const numbers=(numberText.match(/\b[a-z0-9]+\b/g)||[]).map(quantityWord).filter(n=>Number.isSafeInteger(n)&&n>0);
  const unique=[...new Set(numbers)];
  const direction=/\b(kam|less|reduce|remove|minus|fewer|decrease)\b/.test(text)?-1:/\b(zyada|increase|add|more|extra)\b/.test(text)?1:null;
  const once=/\b(sirf|only|one day|just tomorrow|just today)\b/.test(text);
  const recurring=/\b(kal se|aaj se|from tomorrow|from today|starting|daily|every day|roz|recurring)\b/.test(text);
  const scopeConflict=once&&recurring;
  const scope=scopeConflict?null:once?'once':recurring?'recurring':null;
  const capacity=/\b(sakte|available|availability|capacity|can we|can you|can i|could we|kitne|fit|space|room)\b/.test(text) ||
    (/\?$/.test(text)&&(!candidates.length||dateOptions.length||meal||numbers.length));
  const select = /\b(split|dono|both|full|later slot wala|late slot wala|later wala|late wala|pooch|ask the customer)\b/.test(text)?'full':/\b(partial|sirf early|early only|only early|early wala)\b/.test(text)?'partial':null;
  const preferred=/\b(early|12:30)\b/.test(text)&&!select?'early':/\b(later|late|1:30)\b/.test(text)&&!select?'late':null;
  const explicitCustomer=raw.match(/(?:customer\s*[:=]|customer ka naam\s+|naam\s+|for\s+)([\p{L}][\p{L} .'-]{1,45})\s*$/iu)?.[1]?.trim();
  const report=/\b(?:hisaab|hisab)\s+(?:batao|bataiye|dikhao|bata do)\b|\b(?:today['’]s totals|daily totals)\b/.test(text);
  const prep=/\b(?:kitna|kitne|kitni)\s+(?:(?:tiffin|lunch|dinner|khana)\s+)?(?:banana|banane)\s+(?:hai|hain|honge)\b|\bhow many (?:meals|tiffin) (?:do (?:we|i) |should (?:we|i) )?(?:need to )?(?:prepare|make|cook)\b/.test(text);
  const kind= /^(cancel|discard|radd|रद्द)[.! ]*$/.test(text)?'cancel':
    /^(undo( that)?|wapas lo)[.! ]*$/.test(text)?'undo':
    confirmation?'confirm':
    /^(replay|repeat|fir se bolo)[.! ]*$/.test(text)?'replay':
    negated?null:report?'report':prep?'prep':
    select?'select':capacity?'capacity':direction===-1 || (direction===1 && /\b(roz|se|subscription|daily|har din)\b/.test(text))?'revision':
    /\b(order|chahiye|want|need|book|reserve|bhejo)\b/.test(text)?'order':null;
  return {kind,date:day,meal,qty:unique.length===1?unique[0]:null,
    scope,direction,candidates,select,preferred,explicitCustomer,correction,
    unsureQty:unique.length>1,dateConflict,dateOptions,scopeConflict,unmatchedLocality,mealConflict:dinner&&lunch,negated};
}

export function canUseLocal(parsed,draft) {
  // Explicit conflicts are best resolved by asking the user.
  if(parsed.dateConflict||parsed.scopeConflict||parsed.mealConflict||parsed.unsureQty||parsed.unmatchedLocality)return true;
  const {kind,date,meal,qty,scope,direction,candidates,select,preferred,correction,explicitCustomer}=parsed;
  if(kind==='capacity'||kind==='order')return Boolean(date&&meal&&qty);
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

