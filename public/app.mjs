import {batches,money,today,addDays,pretty,person,counters,bill,plans,revision,apply,initialize,transact,readState,validDate,seed,lastClosedMonth} from './model.mjs';
import {locales,parseLocal,canUseLocal,interpret,trimSpeechOpening,bindActiveSlot} from './parse.mjs';
import {whatsappIntent,announcementDraft,whatsappLink,unpaidForClosedMonth,reminderMessage,parseWhatsAppThread,whatsappThreadLimit} from './whatsapp.mjs';

const icons={
  settings:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="M10 2h4l.6 2.8 2 .8 2.4-1.5 2.9 2.9-1.5 2.4.8 2L24 12l-2.8.6-.8 2 1.5 2.4-2.9 2.9-2.4-1.5-2 .8L14 22h-4l-.6-2.8-2-.8L5 19.9 2.1 17l1.5-2.4-.8-2L0 12l2.8-.6.8-2L2.1 7 5 4.1l2.4 1.5 2-.8z" transform="translate(1 1) scale(.92)"/>',
  back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',

  home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  today:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h3m2 0h3"/>',
  tomorrow:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5h6m-2-2 2 2-2 2"/>',
  people:'<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-4"/><circle cx="9.5" cy="7" r="4"/><path d="M17 3a4 4 0 0 1 0 8"/>',
  bill:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6m-6 4h3"/>',
  inbox:'<path d="M21 11.5a9 9 0 0 1-13.3 7.9L3 21l1.5-4.7A9 9 0 1 1 21 11.5ZM8 11h8m-8 3h5"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  undo:'<path d="M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
  moon:'<path d="M20 15A8 8 0 0 1 9 4a8.4 8.4 0 1 0 11 11Z"/>',
  box:'<path d="M3 7h18v13H3zM5 4h14l2 3H3zm4 7h6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  filter:'<path d="M4 7h16M7 12h10m-7 5h4"/>',
  audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  edit:'<path d="m14 5 5 5M4 20l4-1L20 7l-3-3L5 16z"/>',
  retry:'<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',
  share:'<path d="M4 13v7h16v-7M12 16V3m-5 5 5-5 5 5"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon));
const $=sel=>document.querySelector(sel);
const logoSource=$('link[rel="icon"]').href;
document.querySelectorAll('[data-suvaak-logo]').forEach(logo=>{logo.src=logoSource;});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=name=>name.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase();
const sum=rows=>rows.reduce((n,row)=>n+row.qty,0);
// UI copy only. English keys and their Hinglish/Hindi equivalents.
const copy={
  '{0} · {1} tiffin':['{0} · {1} tiffin','{0} · {1} टिफिन'],
  '{0} · {1} tiffins':['{0} · {1} tiffin','{0} · {1} टिफिन'],
  'Open Orders to review a saved order.':['Saved order dekhne ke liye Orders kholein.','सहेजा गया ऑर्डर देखने के लिए ऑर्डर खोलें।'],
  'Pausing or resuming subscriptions by voice is not available yet.':['Voice se subscription pause ya resume abhi nahi kar sakte.','आवाज़ से सदस्यता रोकने या फिर शुरू करने की सुविधा अभी उपलब्ध नहीं है।'],
  'Listen again or type the amount.':['Rakam fir se boliye ya type karein.','रकम फिर से बोलें या लिखें।'],
  'Delete customer':['Customer hatayein','ग्राहक हटाएँ'],
  'Delete {0}?':['{0} ko hatayein?','{0} को हटाएँ?'],
  'Existing orders and payments will stay in your records.':['Purane aur tay orders aur payments record mein rahenge.','मौजूदा ऑर्डर और भुगतान रिकॉर्ड में रहेंगे।'],
  'Customer deleted.':['Customer hata diya.','ग्राहक हटा दिया गया।'],
  'Say “Delete customer” followed by their name.':['Boliye “Delete customer” aur unka naam.','बोलें “ग्राहक हटाओ” और उनका नाम।'],
  'Field filled. Check it and continue.':['Field bhar gaya. Dekhkar aage badhein.','जानकारी भर गई। देखकर आगे बढ़ें।'],
  '{0} isn’t in your customer list yet.':['{0} abhi customer list mein nahi hain.','{0} अभी आपकी ग्राहक सूची में नहीं हैं।'],
  'Add {0} as customer':['{0} ko customer banayein','{0} को ग्राहक के रूप में जोड़ें'],
  'More than one customer matches. Choose a customer.':['Ek se zyada customer mile. Ek chunein.','एक से ज़्यादा ग्राहक मिले। एक चुनें।'],
  '{0} has {1} lunch and {2} dinner tiffins on {3}. {4} bill balance: {5}.':['{0} ke {3} ko {1} lunch aur {2} dinner tiffin hain. {4} ka baaki bill: {5}.','{0} के {3} को दोपहर के {1} और रात के {2} टिफिन हैं। {4} का बाकी बिल {5} है।'],
  'For {0}, {1} orders need review and {2} are waiting for a customer reply.':['{0} ko {1} orders check karne hain aur {2} ko customer ke jawab ka intezaar hai.','{0} को {1} ऑर्डर देखने हैं और {2} को ग्राहक के जवाब का इंतज़ार है।'],
  'For {0}, there’s room for {1} more lunch and {2} more dinner tiffins.':['{0} ko {1} aur lunch aur {2} aur dinner tiffin ki jagah hai.','{0} को दोपहर के {1} और रात के {2} और टिफिन की जगह है।'],
  'For {0}, payments received total {1}. The estimated outstanding amount is {2}.':['{0} mein {1} mile. Andazan {2} baaki hain.','{0} में {1} मिले। अनुमानित बकाया {2} है।'],
  'Send this message?':['Yeh message bhejein?','यह संदेश भेजें?'],
  'Yes, open WhatsApp':['Haan, WhatsApp kholein','हाँ, व्हाट्सऐप खोलें'],
  'Cancel and speak again':['Cancel karke fir bolein','रद्द करें और फिर बोलें'],
  'Review the message, then open WhatsApp to choose your group and send.':['Message dekh lein. Fir WhatsApp kholkar group chunein aur bhejein.','संदेश देख लें। फिर व्हाट्सऐप खोलकर समूह चुनें और भेजें।'],
  'Your kitchen starts here':['Yahin se kitchen shuru karein','अपनी रसोई यहाँ से शुरू करें'],
  'Speak to get started':['Bolkar shuru karein','बोलकर शुरू करें'],
  'Try sample kitchen':['Sample kitchen try karein','नमूना रसोई आज़माएँ'],
  'Try saying “Add customer Gita.”':['Bolkar dekhein “Add customer Gita.”','बोलकर देखें “ग्राहक जोड़ो गीता।”'],
  'No customers yet':['Abhi koi customer nahi hai','अभी कोई ग्राहक नहीं है'],
  'No payments yet. Recorded payments will appear here.':['Abhi koi payment nahi hai. Record kiye payment yahan dikhenge.','अभी कोई भुगतान नहीं है। दर्ज किए गए भुगतान यहाँ दिखेंगे।'],
  'No orders yet. New orders will appear here.':['Abhi koi order nahi hai. Naye orders yahan dikhenge.','अभी कोई ऑर्डर नहीं है। नए ऑर्डर यहाँ दिखेंगे।'],
  'Add customer':['Customer jodein','ग्राहक जोड़ें'],'Customer added.':['Customer jud gaya.','ग्राहक जोड़ दिया गया।'],
  'Enter a customer name.':['Customer ka naam likhein.','ग्राहक का नाम लिखें।'],
  'Review customer':['Customer check karein','ग्राहक की जानकारी जाँचें'],
  'Replay setup & guide':['Setup aur guide fir dekhein','सेटअप और गाइड फिर देखें'],
  'Choose your language':['Apni language chunein','अपनी भाषा चुनें'],
  'Use Suvaak in the language you speak.':['Suvaak apni boli mein use karein.','सुवाक् को अपनी बोली में इस्तेमाल करें।'],
  'Choose your appearance':['Apni screen ka look chunein','अपनी स्क्रीन का रंग चुनें'],
  'Pick the look that’s easiest on your eyes.':['Jo aankhon ko aaraam de, woh chunein.','जो रंग आँखों को आराम दे, उसे चुनें।'],
  'Light Mode':['Light Mode','लाइट मोड'],'Dark Mode':['Dark Mode','डार्क मोड'],
  'Name your kitchen':['Apni kitchen ka naam dein','अपनी रसोई का नाम रखें'],
  'Use your kitchen or owner name. You can leave both fields blank.':['Kitchen ka ya apna naam dein. Dono jagah khaali bhi chhod sakte hain.','रसोई का या अपना नाम लिखें। दोनों जगह खाली भी छोड़ सकते हैं।'],
  'Kitchen or owner name':['Kitchen ya owner ka naam','रसोई या मालिक का नाम'],
  'e.g. Sector 14':['Jaise Sector 14','जैसे सेक्टर 14'],
  'Settings couldn’t be saved. Try again or skip to continue for this visit.':['Settings save nahi hui. Fir try karein ya is baar aage badhne ke liye Skip karein.','पसंद सेव नहीं हुई। फिर कोशिश करें या इस बार आगे बढ़ने के लिए छोड़ें दबाएँ।'],
  'Start fresh (0 tiffins)':['Nayi shuruaat (0 tiffin)','नई शुरुआत (0 टिफिन)'],
  'Load sample kitchen':['Sample kitchen load karein','नमूना रसोई खोलें'],
  'Replace this kitchen?':['Is kitchen ko badlein?','यह रसोई बदलें?'],
  'This replaces saved kitchen data and clears Undo history. Your profile and preferences stay.':['Kitchen data aur Undo history replace ho jayegi. Profile aur settings wahi rahengi.','रसोई का डेटा और बदलावों का इतिहास बदल जाएगा। प्रोफ़ाइल और पसंद बनी रहेंगी।'],
  'Fresh kitchen ready.':['Nayi kitchen taiyaar hai.','नई रसोई तैयार है।'],
  'Sample kitchen loaded.':['Sample kitchen taiyaar hai.','नमूना रसोई तैयार है।'],
  'Could not switch kitchens. Try again in Settings.':['Kitchen switch nahi hui. Settings se fir koshish karein.','रसोई नहीं बदली। सेटिंग्स से फिर कोशिश करें।'],
  '{0} of {1}':['{1} mein se {0}','{1} में से {0}'],'Next':['Aage','आगे'],'Done':['Ho gaya','हो गया'],'Skip':['Skip karein','छोड़ें'],
  'Today’s kitchen & orders':['Aaj ki kitchen aur orders','आज की रसोई और ऑर्डर'],
  'Your workspace':['Aapki kitchen ke tabs','आपकी रसोई के टैब'],
  'Tap and speak in Hindi, Hinglish, or English to handle orders, updates, and WhatsApp messages.':['Tap karke Hindi, Hinglish ya English mein boliye. Orders, updates aur WhatsApp messages yahin se sambhalein.','दबाकर हिंदी, हिंग्लिश या अंग्रेज़ी में बोलें। ऑर्डर, बदलाव और व्हाट्सऐप संदेश यहीं से सँभालें।'],
  'See today’s and tomorrow’s meal counts and urgent orders at a glance.':['Aaj aur kal ke tiffin aur zaroori orders ek nazar mein dekhein.','आज और कल के टिफिन और ज़रूरी ऑर्डर एक नज़र में देखें।'],
  'Review orders and WhatsApp replies, find customers, or track monthly earnings.':['Orders aur WhatsApp ke jawab dekhein, customer dhoondhein aur mahine ki kamai dekhein.','ऑर्डर और व्हाट्सऐप के जवाब देखें, ग्राहक खोजें और महीने की कमाई देखें।'],
  'Switch language, turn on Dark Mode, or choose fresh or sample data anytime.':['Language badlein, Dark Mode on karein ya kabhi bhi fresh ya sample kitchen chunein.','भाषा बदलें, डार्क मोड चालू करें या कभी भी नई या नमूना रसोई चुनें।'],

  'Heard:':['Suna:','सुना:'],'Use edited text':['Edited message use karein','सुधारा गया संदेश इस्तेमाल करें'],
  'Tap to interrupt':['Rok kar bolne ke liye tap karein','रोककर बोलने के लिए दबाएँ'],
  'Listen after a question':['Sawaal ke baad sunein','सवाल के बाद सुनें'],
  'Opens the mic for up to 5 seconds after a clarification.':['Sawaal ke baad mic 5 seconds tak khulta hai.','स्पष्टीकरण के सवाल के बाद माइक 5 सेकंड तक खुलता है।'],
  'Review again':['Fir se check karein','फिर से जाँचें'],
  'The workspace changed. Review the latest preview before confirming.':['Workspace badla hai. Naya preview check karein.','काम का डेटा बदल गया है। नया पूर्वावलोकन जाँचें।'],
  'This order is no longer available to review.':['Yeh order ab review ke liye nahi hai.','यह ऑर्डर अब समीक्षा के लिए उपलब्ध नहीं है।'],
  'WhatsApp':['WhatsApp','व्हाट्सऐप'],'Recent drafts':['Recent drafts','हाल के संदेश'],
  'No announcements saved yet. Start one with the mic.':['Abhi koi announcement saved nahi hai. Mic se shuru karein.','अभी कोई सूचना सेव नहीं है। माइक से शुरू करें।'],
  'Paste group replies':['Group ke jawab paste karein','ग्रुप के जवाब पेस्ट करें'],
  'Pasted replies stay on this device.':['Paste kiye jawab isi device par rehte hain.','पेस्ट किए गए जवाब इसी डिवाइस पर रहते हैं।'],
  'Order date when the reply gives none':['Jawab mein date na ho to yeh date','जवाब में तारीख न हो तो यह तारीख'],
  'Review replies':['Jawab check karein','जवाब देखें'],'Edit excerpt':['Excerpt edit karein','संदेश बदलें'],
  'Add at least one reply to review.':['Review ke liye kam se kam ek jawab paste karein.','जाँचने के लिए कम से कम एक जवाब पेस्ट करें।'],
  'Select the replies you want to apply.':['Jo jawab save karne hain unhein chunein.','जिन जवाबों को लागू करना है उन्हें चुनें।'],
  'Select at least one reply.':['Kam se kam ek jawab chunein.','कम से कम एक जवाब चुनें।'],
  'No replies are ready. Check the lines below.':['Koi jawab ready nahi hai. Neeche check karein.','कोई जवाब तैयार नहीं है। नीचे की पंक्तियाँ देखें।'],
  'Apply selected replies':['Chune hue jawab save karein','चुने हुए जवाब लागू करें'],
  'Confirm held order':['Held order confirm karein','रोका हुआ ऑर्डर पक्का करें'],
  'Add pending order':['Pending order jodein','लंबित ऑर्डर जोड़ें'],
  'Needs review':['Check karein','जाँच ज़रूरी है'],'WhatsApp replies applied':['WhatsApp ke jawab save ho gaye','व्हाट्सऐप के जवाब लागू हुए'],
  'Add a customer name before this message.':['Message ke aage customer ka naam likhein.','संदेश से पहले ग्राहक का नाम लिखें।'],
  'More than one customer has this name. Add the area in parentheses.':['Is naam ke ek se zyada customer hain. Area brackets mein likhein.','इस नाम के कई ग्राहक हैं। इलाका कोष्ठक में लिखें।'],
  'No saved customer matches this name or number.':['Is naam ya number ka customer nahi mila.','इस नाम या नंबर का ग्राहक नहीं मिला।'],
  'Check the customer’s cancellation or refusal.':['Customer ka mana karna check karein.','ग्राहक का मना करना जाँचें।'],
  'Ask for the meal and quantity.':['Meal aur quantity poochhein.','खाना और संख्या पूछें।'],
  'This reply mentions more than one date.':['Is jawab mein ek se zyada dates hain.','इस जवाब में कई तारीखें हैं।'],
  'Match this yes to one held order.':['Is haan ko ek held order se milayein.','इस हाँ को किसी एक रोके हुए ऑर्डर से मिलाएँ।'],
  'Specify one meal and one quantity.':['Ek meal aur ek quantity batayein.','एक खाना और एक संख्या बताएँ।'],
  'Choose an upcoming order date.':['Aane wali order date chunein.','ऑर्डर के लिए आने वाली तारीख चुनें।'],
  'Review this correction or instruction manually.':['Yeh badlav khud check karein.','इस बदलाव या निर्देश को खुद जाँचें।'],
  'This request exceeds available capacity.':['Itne tiffin ki jagah nahi hai.','इतने टिफिन की जगह नहीं है।'],
  'Check whether this is an order request.':['Check karein ki yeh order hai.','जाँचें कि यह ऑर्डर है या नहीं।'],
  'These replies no longer fit the available capacity. Review the excerpt again.':['Chune hue jawab ek saath fit nahi hote. Kam jawab chunein.','चुने हुए जवाब एक साथ उपलब्ध जगह में नहीं आते। कम जवाब चुनें।'],
  'The hold changed. Review the excerpt again.':['Held order badal gaya hai. Jawab fir se check karein.','रोका गया ऑर्डर बदल गया है। जवाब फिर से जाँचें।'],
  'A reply was already imported. Review the excerpt again.':['Ek jawab pehle import hua hai. Excerpt fir se check karein.','एक जवाब पहले आयात हो चुका है। संदेश फिर से जाँचें।'],
  'This reply is already in the list or was imported.':['Yeh jawab list mein hai ya pehle import hua hai.','यह जवाब सूची में है या पहले आयात हो चुका है।'],
  'This customer has conflicting replies.':['Is customer ke jawab alag-alag hain.','इस ग्राहक के जवाब एक दूसरे से मेल नहीं खाते।'],
  'Paste a shorter WhatsApp excerpt.':['Chhota WhatsApp excerpt paste karein.','व्हाट्सऐप का छोटा हिस्सा पेस्ट करें।'],
  'Paste no more than 40 WhatsApp lines.':['WhatsApp ki 40 lines tak paste karein.','व्हाट्सऐप की अधिकतम 40 पंक्तियाँ पेस्ट करें।'],
  'Group announcement':['Group announcement','ग्रुप की सूचना'],'Announcement message':['Announcement message','सूचना का संदेश'],
  'Edit the message before saving.':['Save se pehle message check karein.','सेव करने से पहले संदेश देखें।'],
  'Date mentioned: {0}.':['Date: {0}.','बताई गई तारीख: {0}।'],'Reply by {0}.':['{0} tak jawab dein.','{0} तक जवाब दें।'],
  'Check the dates in this message.':['Message ki dates check karein.','संदेश की तारीखें जाँचें।'],
  'Save draft':['Draft save karein','संदेश सेव करें'],'Draft saved':['Draft save ho gaya','संदेश सेव हो गया'],
  'Open WhatsApp':['WhatsApp kholein','व्हाट्सऐप खोलें'],'WhatsApp opened':['WhatsApp khola','व्हाट्सऐप खोला'],
  'Choose the group in WhatsApp to send.':['Bhejne ke liye WhatsApp mein group chunein.','भेजने के लिए व्हाट्सऐप में ग्रुप चुनें।'],
  'Enter a WhatsApp draft of up to 2,000 characters.':['2,000 characters tak ka message likhein.','अधिकतम 2,000 अक्षरों का संदेश लिखें।'],
  'Copy':['Copy','कॉपी करें'],'Copied':['Copy ho gaya','कॉपी हो गया'],
  'Select and copy the message manually.':['Message select karke copy karein.','संदेश चुनकर कॉपी करें।'],
  'Payment reminders':['Payment reminders','भुगतान की याद दिलाएँ'],'Closed billing month':['Band billing month','पूरा हो चुका बिलिंग महीना'],
  'No unpaid bills for this month.':['Is mahine ka koi bill baaki nahi hai.','इस महीने का कोई बिल बाकी नहीं है।'],
  'Choose a closed billing month.':['Poora ho chuka billing month chunein.','पूरा हो चुका बिलिंग महीना चुनें।'],
  'Choose a customer to preview their reminder.':['Reminder dekhne ke liye customer chunein.','याद दिलाने वाला संदेश देखने के लिए ग्राहक चुनें।'],
  'Reminder message':['Reminder message','याद दिलाने वाला संदेश'],'Open reminder':['Reminder kholein','याद दिलाने वाला संदेश खोलें'],
  'Copy reminder':['Reminder copy karein','याद दिलाने वाला संदेश कॉपी करें'],
  'Add number':['Number jodein','नंबर जोड़ें'],'Edit number':['Number badlein','नंबर बदलें'],
  'WhatsApp phone number':['WhatsApp number','व्हाट्सऐप नंबर'],'Save number':['Number save karein','नंबर सेव करें'],
  'Customer number updated.':['Customer ka number update ho gaya.','ग्राहक का नंबर बदल गया।'],
  'Enter an Indian mobile number or a number with its country code.':['Indian mobile number ya country code ke saath number likhein.','भारतीय मोबाइल नंबर या देश कोड के साथ नंबर लिखें।'],
  'This number already belongs to another customer.':['Yeh number kisi aur customer ka hai.','यह नंबर किसी दूसरे ग्राहक का है।'],
  'Hold {0} of {1} ({2} short)':['{1} mein se {0} hold karein ({2} kam)','{1} में से {0} रोकें ({2} कम)'],
  'Only {0} of {1} fit. Choose a smaller hold or change the date.':['{1} mein se sirf {0} ki jagah hai. Kam quantity ya doosri date chunein.','{1} में से सिर्फ़ {0} की जगह है। कम संख्या या दूसरी तारीख चुनें।'],
  'What should I do for {0}?':['{0} ke liye kya karna hai?','{0} के लिए क्या करना है?'],
  'Profile & Settings':['Profile & Settings','प्रोफ़ाइल और सेटिंग्स'],'Back':['Back','वापस'],
  'Your kitchen, your preferences':['Aapki kitchen, aapki settings','आपकी रसोई, आपकी पसंद'],
  'Kitchen Profile':['Kitchen Profile','रसोई की प्रोफ़ाइल'],'Home Kitchen':['Home Kitchen','घर की रसोई'],
  'Kitchen name':['Kitchen ka naam','रसोई का नाम'],'Owner name':['Owner ka naam','मालिक का नाम'],
  'Location or area':['Area ya location','इलाका या स्थान'],'Optional':['Optional','वैकल्पिक'],
  'Edit profile':['Edit profile','प्रोफ़ाइल बदलें'],'Save profile':['Save profile','प्रोफ़ाइल सेव करें'],'Profile saved.':['Profile save ho gaya.','प्रोफ़ाइल सेव हो गई।'],
  'Enter a kitchen name.':['Kitchen ka naam likhein.','रसोई का नाम लिखें।'],
  'Appearance':['Appearance','दिखावट'],'Light':['Light','हल्का'],'Dark':['Dark','गहरा'],
  'Choose a comfortable screen appearance.':['Aankhon ke liye comfortable theme chunein.','आँखों को आराम देने वाली थीम चुनें।'],
  'Voice & Readback':['Voice aur jawab','आवाज़ और जवाब'],
  'Readback voice':['Jawab ki awaaz','जवाब की आवाज़'],
  'rupees':['rupaye','रुपये'],' to ':['se','से'],
  'Auto (best available)':['Auto (sabse achhi awaaz)','अपने आप (सबसे अच्छी आवाज़)'],
  'Test voice':['Awaaz sun kar dekhein','आवाज़ सुनकर देखें'],
  'Playing voice preview…':['Awaaz ka sample chal raha hai…','आवाज़ का नमूना चल रहा है…'],
  'Could not play this voice. Try another.':['Yeh awaaz nahi chali. Doosri chunein.','यह आवाज़ नहीं चली। कोई और चुनें।'],
  'Hello! I’m Suvaak. Shall we see how many tiffins we need today?':['Namaste! Main Suvaak hoon. Chaliye dekhein, aaj kitne tiffin banane hain?','नमस्ते! मैं सुवाक् हूँ। चलिए देखें, आज कितने टिफिन बनाने हैं?'],
  'Read responses aloud':['Jawab bolkar sunayein','जवाब बोलकर सुनाएँ'],'Hear Suvaak’s replies when speech playback is supported.':['Browser support kare to Suvaak jawab bolkar sunayega.','ब्राउज़र में सुविधा होने पर सुवाक् जवाब बोलकर सुनाएगा।'],
  'On':['On','चालू'],'Off':['Off','बंद'],'Speech playback is unavailable in this browser.':['Is browser mein voice feedback available nahi hai.','इस ब्राउज़र में आवाज़ सुनाने की सुविधा उपलब्ध नहीं है।'],
  'Readiness':['Readiness','तैयारी की स्थिति'],'Microphone':['Microphone','माइक्रोफ़ोन'],'Coarena':['Coarena','Coarena'],
  'Checking…':['Check ho raha hai…','जांच हो रही है…'],'Check status':['Check status','स्थिति जांचें'],
  'Needs HTTPS':['HTTPS chahiye','HTTPS चाहिए'],'Microphone access normally requires a secure HTTPS connection. You can still type.':['Mic ke liye secure HTTPS connection chahiye. Abhi type kar sakte hain.','माइक्रोफ़ोन के लिए सुरक्षित HTTPS कनेक्शन चाहिए। आप लिखकर बता सकते हैं।'],
  'Not supported':['Supported nahi hai','सुविधा उपलब्ध नहीं'],'This browser cannot recognize speech. Type instead.':['Is browser mein voice recognition nahi hai. Type karein.','यह ब्राउज़र आवाज़ नहीं पहचान सकता। लिखकर बताएं।'],
  'Permission blocked':['Permission blocked','अनुमति बंद'],'Allow microphone access in your browser settings, or type instead.':['Browser settings mein microphone allow karein, ya type karein.','ब्राउज़र सेटिंग्स में माइक्रोफ़ोन की अनुमति दें या लिखकर बताएं।'],
  'Permission granted':['Permission mil gayi','अनुमति मिल गई'],'Browser permission is granted; live recognition is not tested.':['Browser permission mil gayi; live recognition test nahi hua.','ब्राउज़र की अनुमति मिल गई; आवाज़ पहचानने की जांच नहीं हुई।'],
  'Browser supported':['Browser supported','ब्राउज़र समर्थित'],'Permission and live recognition are not verified until you speak.':['Bolne ke baad hi mic permission aur recognition check honge.','बोलने पर ही अनुमति और आवाज़ पहचानने की जांच होगी।'],
  'Configured':['Configured','कॉन्फ़िगर है'],'The server has an API key. The live connection has not been verified.':['Server mein API key hai. Live connection test nahi hua.','सर्वर में API कुंजी है। लाइव कनेक्शन की जांच नहीं हुई।'],
  'Local demo mode':['Local demo mode','स्थानीय डेमो मोड'],'No API key is configured. Suvaak uses the built-in interpreter.':['API key set nahi hai. Suvaak local interpreter use karta hai.','API कुंजी सेट नहीं है। सुवाक् स्थानीय इंटरप्रेटर इस्तेमाल करता है।'],
  'Standalone demo':['Standalone demo','अलग डेमो'],'The standalone demo cannot check the server configuration.':['Standalone demo server ki settings check nahi kar sakta.','अलग डेमो सर्वर की सेटिंग्स जांच नहीं सकता।'],
  'Status unavailable':['Status unavailable','स्थिति उपलब्ध नहीं'],'Could not check the server. The local interpreter is still available.':['Server check nahi hua. Local interpreter available hai.','सर्वर की जांच नहीं हो सकी। स्थानीय इंटरप्रेटर उपलब्ध है।'],
  'Checking server configuration.':['Server settings check ho rahi hain.','सर्वर की सेटिंग्स जांची जा रही हैं।'],
  'Demo & Safety':['Demo & Safety','डेमो और सुरक्षा'],'Undo history':['Undo history','वापस लिए जा सकने वाले बदलाव'],
  '{0} saved changes':['{0} saved changes','{0} सेव किए बदलाव'],'No saved changes to undo.':['Undo karne ko koi saved change nahi hai.','वापस लेने के लिए कोई सेव किया बदलाव नहीं है।'],
  'Most recent first. Exact timestamps are not stored.':['Latest change pehle. Exact time save nahi hota.','सबसे नया बदलाव पहले। सटीक समय दर्ज नहीं होता।'],
  'Latest change':['Latest change','सबसे नया बदलाव'],'Change {0}':['Change {0}','बदलाव {0}'],
  'Payment recorded · {0}':['Payment save hua · {0}','भुगतान दर्ज · {0}'],
  'Order reserved · {0} meals':['Order reserve hua · {0} meals','ऑर्डर की जगह रोकी गई · {0} टिफिन'],
  'Daily tiffins changed':['Daily tiffins badle','रोज़ के टिफिन बदले'],'Delivery updated':['Delivery update hui','डिलीवरी बदली'],
  'Order status changed':['Order status badla','ऑर्डर की स्थिति बदली'],'Workspace change':['Kitchen mein change','रसोई में बदलाव'],
  'Undo latest change':['Latest change undo karein','सबसे नया बदलाव वापस लें'],
  'Reset demo data':['Reset demo data','डेमो का डेटा रीसेट करें'],'Restore the original sample customers, orders and payments.':['Original sample customers, orders aur payments wapas laayein.','मूल नमूना ग्राहक, ऑर्डर और भुगतान वापस लाएँ।'],
  'Reset all demo data?':['Saara demo data reset karein?','सारा डेमो डेटा रीसेट करें?'],
  'This replaces all customers, orders, payments and Undo history in this browser. Your profile and preferences stay saved. This cannot be undone.':['Is browser ke customers, orders, payments aur Undo history replace ho jayenge. Profile aur settings saved rahengi. Isse undo nahi kar sakte.','इस ब्राउज़र के ग्राहक, ऑर्डर, भुगतान और बदलावों का इतिहास बदल जाएगा। प्रोफ़ाइल और पसंद सेव रहेंगी। इसे वापस नहीं लिया जा सकता।'],
  'Yes, reset demo data':['Haan, demo data reset karein','हाँ, डेमो डेटा रीसेट करें'],'Resetting demo…':['Demo reset ho raha hai…','डेमो रीसेट हो रहा है…'],
  'Demo data reset. Your profile and preferences are unchanged.':['Demo reset ho gaya. Profile aur settings nahi badli.','डेमो डेटा रीसेट हो गया। प्रोफ़ाइल और पसंद नहीं बदली।'],
  'Could not reset demo data. Please try again.':['Demo reset nahi hua. Dobara try karein.','डेमो डेटा रीसेट नहीं हुआ। फिर कोशिश करें।'],
  'Could not undo the latest change.':['Latest change undo nahi hua.','सबसे नया बदलाव वापस नहीं लिया जा सका।'],'Preferences saved.':['Settings save ho gayi.','पसंद सेव हो गई।'],'Could not save preferences.':['Settings save nahi hui.','पसंद सेव नहीं हुई।'],

  'Choose another date':['Dusri date chunein','दूसरी तारीख चुनें'],
  'Customer response':['Customer ka jawab','ग्राहक का जवाब'],'Demo only: record a simulated customer reply.':['Demo: customer ka jawab record karein.','अभ्यास: ग्राहक का काल्पनिक जवाब दर्ज करें।'],
  '{0} waiting':['{0} waiting','{0} इंतज़ार में'],'{0} confirmed, {1} reserved, {2} available':['{0} confirmed, {1} reserved, {2} available','{0} पक्के, {1} रोके गए, {2} की जगह'],
  'Deliveries':['Deliveries','डिलीवरी'],'{0} of {1} meals delivered':['{1} mein se {0} delivered','{1} में से {0} टिफिन पहुँच गए'],
  'Find a customer':['Customer dhoondhein','ग्राहक खोजें'],'Search by name or area':['Naam ya area se dhoondhein','नाम या क्षेत्र से खोजें'],
  'No matching customers. Try another name or area.':['Customer nahi mila. Dusra naam ya area try karein.','ग्राहक नहीं मिला। दूसरा नाम या क्षेत्र खोजें।'],
  '{0} customers':['{0} customers','{0} ग्राहक'],'{0} daily tiffins':['Roz {0} tiffins','रोज़ {0} टिफिन'],
  'Active':['Active','चालू'],'Paused tomorrow':['Kal band','कल रुका है'],'Paused today':['Aaj band','आज रुका है'],'Ended':['Plan khatam','योजना समाप्त'],
  'No plan for this day':['Is din plan nahi','इस दिन कोई योजना नहीं'],'Plan ends':['Plan kab tak','योजना की अंतिम तारीख'],
  'Delivery batch':['Delivery time','पहुँचाने का समय'],'Tiffins on {0}':['{0} ke tiffins','{0} के टिफिन'],
  'No daily subscription. Orders are managed individually.':['Daily plan nahi hai. Alag orders lete hain.','रोज़ की योजना नहीं है। ऑर्डर अलग से लिए जाते हैं।'],
  'Customer payments':['Customer payments','ग्राहकों के भुगतान'],'Unpaid balances first':['Baaki paise sabse pehle','बकाया पैसे पहले'],
  'Payment history':['Payment history','भुगतान का हिसाब'],'No payments recorded this month.':['Is mahine payment record nahi hai.','इस महीने कोई भुगतान दर्ज नहीं है।'],
  'Paste a customer message to review. No messages are sent automatically.':['Customer ka message paste karein. Message apne aap nahi bheja jayega.','ग्राहक का संदेश पेस्ट करें। कोई संदेश अपने आप नहीं भेजा जाएगा।'],

  'Suvaak':['Suvaak','सुवाक्'],'Kitchen workspace':['Kitchen workspace','रसोई का कार्यक्षेत्र'],
  'Home':['Home','होम'],'Orders':['Orders','ऑर्डर'],'Customers':['Customers','ग्राहक'],'Payments':['Payments','भुगतान'],
  'Today':['Today','आज'],'Tomorrow':['Tomorrow','कल'],'Language':['Language','भाषा'],'Workspace':['Kitchen','रसोई'],
  'Skip to workspace':['Skip to kitchen','रसोई पर जाएँ'],'Speak to Suvaak':['Speak to Suvaak','सुवाक् से बोलें'],'Speak a reply':['Bolkar jawab dein','बोलकर जवाब दें'],
  'Type instead':['Type karein','लिखकर बताएं'],'Your message':['Aapka message','आपका संदेश'],
  'Tell Suvaak what to do…':['Suvaak ko batayein…','सुवाक् को बताएं…'],'Send message':['Send message','संदेश भेजें'],
  'Voice command controls':['Suvaak se baat karein','सुवाक् से बात करें'],
  'Meals to prepare':['Meals to prepare','टिफिन बनाने हैं'],'Lunch':['Lunch','दोपहर का खाना'],'Dinner':['Dinner','रात का खाना'],
  'meal':['meal','टिफिन'],'meals':['meals','टिफिन'],'{0} order needs your attention':['{0} order needs your attention','{0} ऑर्डर पर ध्यान दें'],
  '{0} orders need your attention':['{0} orders need your attention','{0} ऑर्डर पर ध्यान दें'],
  '{0} order waiting for a reply':['{0} order ko customer ke jawab ka intezaar','{0} ऑर्डर पर ग्राहक के जवाब का इंतज़ार है'],
  '{0} orders waiting for a reply':['{0} orders ko customer ke jawab ka intezaar','{0} ऑर्डर पर ग्राहक के जवाब का इंतज़ार है'],
  'Review orders':['Review orders','ऑर्डर देखें'],'All caught up':['Sab ho gaya','सब ठीक है'],
  'No new orders to review':['Koi naya order nahi hai','कोई नया ऑर्डर नहीं है'],
  'Date':['Date','तारीख'],'View date':['Date dekhein','तारीख देखें'],'Daily schedule':['Daily schedule','दिन की तैयारी'],
  'WhatsApp message':['WhatsApp message','व्हाट्सऐप संदेश'],'Back to orders':['Back to orders','ऑर्डर पर लौटें'],
  'Daily tiffins and one-off orders':['Daily tiffins aur one-off orders','रोज़ के टिफिन और अलग ऑर्डर'],
  'Monthly estimates and payments':['Monthly bills aur payments','महीने के अनुमानित बिल और भुगतान'],
  'Review orders from pasted customer messages':['Customer ka message paste karein','ग्राहक का संदेश पेस्ट करें'],
  'Confirmed meals':['Confirmed meals','पक्के टिफिन'],'Waiting for confirmation':['Waiting for confirmation','जवाब का इंतज़ार'],
  'Meals delivered':['Meals delivered','पहुँचाए गए टिफिन'],'Estimated unpaid amount':['Estimated unpaid amount','अनुमानित बकाया राशि'],
  'View bills for this month':['View bills for this month','इस महीने के बिल देखें'],'Review':['Review','देखें'],
  'No orders need a decision for this date.':['Is din koi naya order nahi hai.','इस दिन कोई नया ऑर्डर नहीं है।'],
  'Early lunch':['Early lunch','पहला दोपहर का खाना'],'Later lunch':['Later lunch','दूसरा दोपहर का खाना'],
  'Full':['Full','जगह नहीं'],'{0} free':['{0} free','{0} की जगह'],'{0} reserved · {1} per meal':['{0} reserved · {1} per meal','{0} रोके गए · {1} प्रति टिफिन'],
  'Share draft':['Share draft','संदेश साझा करें'],'Simulate Accept':['Simulate Accept','स्वीकृति का अभ्यास'],'Simulate Decline':['Simulate Decline','अस्वीकृति का अभ्यास'],
  'Cancel reservation':['Cancel reservation','बुकिंग रद्द करें'],'All':['All','सभी'],'To deliver':['To deliver','पहुँचाने हैं'],
  'Delivered':['Delivered','पहुँच गए'],'Daily tiffins':['Daily tiffins','रोज़ के टिफिन'],'One-off':['One-off','एक बार'],
  'Mark delivered':['Mark delivered','पहुँच गया'],'Scheduled':['Scheduled','तय है'],'Cooking and available space':['Cooking aur free space','खाना और खाली जगह'],
  'Cooking + delivery limit':['Cooking + delivery limit','खाना और पहुँचाने की सीमा'],'New orders':['New orders','नए ऑर्डर'],
  '{0} pending':['{0} pending','{0} बाकी'],'Delivery batches':['Delivery batches','पहुँचाने का समय'],'Delivery status':['Delivery status','डिलीवरी की स्थिति'],
  'No deliveries match this view.':['Is list mein koi delivery nahi hai.','इस सूची में कोई डिलीवरी नहीं है।'],
  'Awaiting Customer Reply':['Awaiting Customer Reply','ग्राहक के जवाब का इंतज़ार'],'Pending':['Pending','बाकी'],
  '{0} lunch tiffins tomorrow · through {1}':['Kal {0} lunch tiffins · {1} tak','कल {0} दोपहर के टिफिन · {1} तक'],
  'One-off orders':['One-off orders','एक बार के ऑर्डर'],'Change tiffins':['Change tiffins','टिफिन बदलें'],
  'Billing month':['Billing month','बिल का महीना'],'Money received':['Money received','मिले हुए पैसे'],
  'Unpaid amount':['Unpaid amount','बाकी पैसे'],'Estimated charges':['Estimated charges','अनुमानित बिल'],'Paid':['Paid','मिले'],
  'Credit':['Credit','अग्रिम'],'Balance':['Balance','बाकी'],'Record payment':['Money received','पैसे मिले'],
  'No bills for the selected month.':['Is mahine koi bill nahi hai.','इस महीने कोई बिल नहीं है।'],
  'Simulated inbox':['Simulated inbox','अभ्यास इनबॉक्स'],'Paste a customer message':['Customer ka message paste karein','ग्राहक का संदेश पेस्ट करें'],
  'Review a proposed order or subscription change before saving.':['Save karne se pehle order dekhein.','सेव करने से पहले ऑर्डर देखें।'],
  'Customer message':['Customer message','ग्राहक का संदेश'],'Tomorrow I need 6 lunch tiffins…':['Kal lunch mein 6 tiffin chahiye…','कल दोपहर के 6 टिफिन चाहिए…'],'Review message':['Review message','संदेश देखें'],
  'View details':['View details','पूरी जानकारी देखें'],'Edit details':['Edit details','जानकारी बदलें'],
  'Replay':['Fir se suno','फिर सुनें'],'Retry':['Try again','फिर कोशिश करें'],'Edit transcript':['Message edit karein','संदेश बदलें'],
  'Close':['Close','बंद करें'],'Cancel':['Cancel','रद्द करें'],'Confirm change':['Confirm change','बदलाव पक्का करें'],'Undo':['Undo','वापस लें'],
  'Confirm':['Confirm','पक्का करें'],'Continue':['Continue','आगे बढ़ें'],'Review details':['Review details','जानकारी देखें'],
  'Meal':['Meal','खाना'],'Choose meal':['Meal chunein','खाना चुनें'],'Quantity change':['Kitne tiffin badlein','कितने टिफिन बदलें'],
  'Meals':['Meals','टिफिन'],'Quantity':['Quantity','संख्या'],'Applies for':['Kab tak','कब तक'],
  'Choose duration':['Kab tak chunein','समय चुनें'],'One day':['One day','एक दिन'],'Through month-end':['Mahine ke aakhir tak','महीने के अंत तक'],
  'Change':['Change','बदलाव'],'Choose change':['Change chunein','बदलाव चुनें'],'Reduce':['Kam karein','कम करें'],'Increase':['Badhaayein','बढ़ाएं'],
  'Customer':['Customer','ग्राहक'],'Choose customer':['Customer chunein','ग्राहक चुनें'],'New customer':['New customer','नया ग्राहक'],
  'Customer name':['Customer ka naam','ग्राहक का नाम'],'Which customer?':['Kis customer ke liye?','किस ग्राहक के लिए?'],
  'Which Sharma ji?':['Kaunse Sharma ji?','कौन से शर्मा जी?'],'Which daily tiffin customer?':['Kaunse daily tiffin customer ke liye?','किस रोज़ के टिफिन वाले ग्राहक के लिए?'],
  'Choose a customer':['Customer chunein','ग्राहक चुनें'],'Delivery date':['Delivery ki date','पहुँचाने की तारीख'],
  'Which day?':['Kaunsi date?','किस दिन?'],'Choose a meal':['Lunch ya dinner chunein','खाना चुनें'],'Lunch or dinner?':['Lunch ya dinner?','दोपहर या रात का खाना?'],
  'Which date: {0} or {1}?':['Kaunsi date: {0} ya {1}?','कौन सी तारीख: {0} या {1}?'],
  'Check the quantity':['Tiffin ki sankhya','संख्या बताएं'],'How many tiffins?':['Kitne tiffin?','कितने टिफिन?'],
  'How many tiffins should change?':['Kitne tiffin badlein?','कितने टिफिन बदलें?'],'How often?':['How often?','कब तक?'],
  'One day or every day until month-end?':['Sirf ek din, ya mahine ke aakhir tak roz?','सिर्फ एक दिन या महीने के अंत तक रोज़?'],
  'Change the quantity':['Change the quantity','संख्या बदलें'],'Reduce or increase the quantity?':['Quantity kam karein ya badhayein?','टिफिन कम करें या बढ़ाएं?'],
  'Delivery and cooking details':['Delivery aur cooking details','खाना और पहुँचाने की जानकारी'],'Date / batch':['Date / time','तारीख / समय'],'Cooking':['Cooking','बनाने हैं'],'Free':['Free','जगह'],
  '{0} estimated bill':['{0} estimated bill','{0} अनुमानित बिल'],'{0} to {1}':['{0} se {1}','{0} से {1}'],
  'Review daily tiffin change':['Review daily tiffin change','रोज़ के टिफिन में बदलाव देखें'],
  'Estimated bill change':['Estimated bill change','अनुमानित बिल में बदलाव'],
  'Cooking and deliveries will update for {0} day.':['{0} din ki cooking aur delivery update hogi.','{0} दिन की तैयारी और डिलीवरी बदलेंगी।'],
  'Cooking and deliveries will update for {0} days.':['{0} din ki cooking aur deliveries update hongi.','{0} दिनों की तैयारी और डिलीवरी बदलेंगी।'],
  'Bill change now':['Bill change abhi','अभी बिल में बदलाव'],
  'After customer confirms':['Customer confirm kare tab','ग्राहक के पक्का करने पर'],
  '{0}, {1}\n{2}: {3} tiffins\nEstimated bill {4} less.':['{0}, {1}\n{2}: {3} tiffin\nEstimated bill {4} kam.','{0}, {1}\n{2}: {3} टिफिन\nअनुमानित बिल {4} कम।'],
  '{0}, {1}\n{2}: {3} tiffins\nEstimated bill {4} more.':['{0}, {1}\n{2}: {3} tiffin\nEstimated bill {4} zyada.','{0}, {1}\n{2}: {3} टिफिन\nअनुमानित बिल {4} ज़्यादा।'],
  'Review the change':['Review the change','बदलाव देखें'],'No space for this order':['Jagah nahi hai','इस ऑर्डर के लिए जगह नहीं है'],
  'Try a different date or meal.':['Dusri date ya meal chunein.','दूसरी तारीख या खाना चुनें।'],'Check lunch instead':['Lunch check karein','दोपहर का खाना देखें'],
  'Can you take this order?':['Order le sakte hain?','क्या यह ऑर्डर ले सकते हैं?'],
  'Up to {0} meals are available: {1}. Which option?':['{0} tiffin tak bana sakte hain. {1}. Kaunsa time theek rahega?','{0} टिफिन तक बना सकते हैं। {1}। कौन सा समय ठीक रहेगा?'],
  ' and ':[' aur ',' और '],
  '{0} meals only':['{0} meals only','सिर्फ {0} टिफिन'],'All {0} meals':['All {0} meals','सभी {0} टिफिन'],
  'Partial plan':['Partial plan','कुछ टिफिन'],'Full split':['Full split','दो समय में पूरे टिफिन'],'Full plan':['Full plan','पूरे टिफिन'],
  '{0} meals at {1}':['{0} meals at {1}','{0} टिफिन {1} बजे'],'Enter the customer name.':['Customer ka naam batayein.','ग्राहक का नाम बताएं।'],
  'Select a saved customer or enter a new name.':['Customer chunein ya naya naam batayein.','ग्राहक चुनें या नया नाम बताएं।'],
  'Review order':['Review order','ऑर्डर देखें'],'{0} · {1}\n{2}\nOrder total {3}.':['{0} · {1}\n{2}\nTotal {3}.','{0} · {1}\n{2}\nऑर्डर का कुल {3}।'],
  'Editable WhatsApp draft':['WhatsApp draft edit karein','व्हाट्सऐप संदेश बदलें'],
  'Save to hold these meals. No message is sent and the bill stays unchanged until the customer confirms.':['Confirm karne par tiffin reserve honge. Message send nahi hoga aur bill abhi nahi badhega.','पक्का करने पर टिफिन की जगह रोकी जाएगी। अभी संदेश नहीं जाएगा और बिल नहीं बढ़ेगा।'],
  'Listening… Tap to stop':['Sun raha hai… Tap to stop','सुन रहा है… रोकने के लिए दबाएं'],
  'Thinking…':['Samajh raha hai…','समझ रहा है…'],'Speaking…':['Bol raha hai…','बोल रहा है…'],
  'Mic ready · push to talk':['Mic ready','माइक तैयार'],'Speech recognition unavailable · type instead':['Mic available nahi hai · type karein','माइक उपलब्ध नहीं है · लिखकर बताएं'],
  'Spoken replies unavailable · read on screen':['Awaaz available nahi hai · screen par padhein','आवाज़ उपलब्ध नहीं है · स्क्रीन पर पढ़ें'],
  'Spoken reply unavailable · read on screen':['Awaaz available nahi hai · screen par padhein','आवाज़ उपलब्ध नहीं है · स्क्रीन पर पढ़ें'],
  'Waiting for microphone access… Tap to cancel':['Mic permission ka intezaar… Rokne ke liye tap karein','माइक्रोफ़ोन की अनुमति का इंतज़ार… रद्द करने के लिए दबाएँ'],
  'Microphone access is blocked. Allow it for this site in your browser settings, then tap the mic again.':['Mic access block hai. Browser settings mein is site ke liye mic allow karein, phir mic par tap karein.','माइक्रोफ़ोन का इस्तेमाल बंद है। ब्राउज़र सेटिंग्स में इस साइट को अनुमति दें, फिर माइक दबाएँ।'],
  'Speech recognition is blocked. Check your browser and device speech settings. In Safari, check that Siri is enabled.':['Speech recognition block hai. Browser aur device ki speech settings check karein. Safari mein Siri on hai ya nahi, dekhein.','आवाज़ पहचानने की सुविधा बंद है। ब्राउज़र और डिवाइस की स्पीच सेटिंग्स देखें। Safari में देखें कि Siri चालू है।'],
  'Could not open the microphone. Check that it is connected and available, then try again.':['Mic nahi khul saka. Check karein ki mic connected aur available hai, phir try karein.','माइक्रोफ़ोन नहीं खुल सका। देखें कि वह जुड़ा हुआ और उपलब्ध है, फिर कोशिश करें।'],
  'Speech connection dropped · type instead':['Connection toot gaya · type karein','कनेक्शन टूट गया · लिखकर बताएं'],
  'Speech recognition failed · try again or type':['Awaaz samajh nahi aayi · phir bolein ya type karein','आवाज़ समझ नहीं आई · फिर बोलें या लिखें'],
  'Partial transcript · edit and review':['Message adhoora hai · check karein','संदेश अधूरा है · जांचें'],
  'No speech heard · try again or type':['Awaaz nahi aayi · phir bolein ya type karein','आवाज़ नहीं आई · फिर बोलें या लिखें'],
  'Confirmation unclear · repeat or tap Confirm':['Confirm clear nahi hua · phir bolein ya confirm dabayein','पुष्टि साफ़ नहीं हुई · फिर बोलें या पक्का करें'],
  'Tap Confirm or speak during the confirmation prompt':['Confirm dabayein ya bolkar confirm karein','पक्का करें या बोलकर पुष्टि करें'],
  'Nothing to confirm':['Confirm karne ko kuch nahi','पक्का करने के लिए कुछ नहीं'],'Review an active draft first.':['Pehle change dekhein.','पहले बदलाव देखें।'],
  'Check the command':['Message check karein','संदेश जांचें'],
  'Could you say that another way? Try one of these.':['Ek baar doosre tareeke se bolenge? Inmein se ek try karein.','क्या आप इसे दूसरे तरीके से कह सकते हैं? इनमें से एक आज़माएँ।'],
  'How many meals should we prepare today?':['Aaj kitna banana hai?','आज कितना बनाना है?'],
  'Show today’s totals':['Aaj ka hisaab batao','आज का हिसाब बताओ'],
  'Kitchen update':['Kitchen ka hisaab','रसोई की जानकारी'],
  'For {0}, prepare {1} tiffins in total. That’s {2} lunch and {3} dinner tiffins.':['{0} ko kul {1} tiffin banane hain. {2} lunch aur {3} dinner tiffin.','{0} को कुल {1} टिफिन बनाने हैं। दोपहर के {2} और रात के {3} टिफिन।'],
  'For {0}, there are {1} {2} tiffins to prepare.':['{0} ko {1} {2} tiffin banane hain.','{0} को {2} के लिए {1} टिफिन बनाने हैं।'],
  'For {0}, confirmed meals total {1}. You received {2} that day.':['{0} ke pakke tiffin ka total {1} hai. Us din {2} mile.','{0} के पक्के टिफिन की कुल रकम {1} है। उस दिन {2} मिले।'],
  'Draft discarded':['Draft discarded','बदलाव रद्द'],'Your change was cancelled.':['Draft cancel kar diya.','आपका बदलाव रद्द हो गया।'],
  'Saved':['Saved','सेव हो गया'],'Change undone':['Change undone','बदलाव वापस लिया'],
  'Last change undone. Linked records restored.':['Pichla change wapas ho gaya.','पिछला बदलाव वापस हो गया।'],
  'Meals held while waiting for the customer’s reply.':['Tiffin reserve ho gaye. Customer ke jawab ka intezaar hai.','टिफिन की जगह रोक दी गई। ग्राहक के जवाब का इंतज़ार है।'],
  'Daily tiffins, cooking, deliveries and bill estimate updated.':['Daily tiffins, cooking, deliveries aur bill update ho gaye.','रोज़ के टिफिन, खाना, डिलीवरी और अनुमानित बिल बदल गए।'],
  'Delivery marked complete.':['Delivery complete ho gayi.','डिलीवरी पूरी हो गई।'],'Payment recorded. The unpaid amount has been updated.':['Payment save ho gaya. Baaki paise update ho gaye.','भुगतान सेव हो गया। बाकी पैसे बदल गए।'],
  'Order confirmed. Cooking counts and bill updated.':['Order confirm ho gaya. Cooking aur bill update ho gaye.','ऑर्डर पक्का हो गया। खाना और बिल बदल गए।'],
  'Order closed. Any reserved capacity is available again.':['Order band ho gaya. Roki hui jagah ab free hai.','ऑर्डर बंद हो गया। रोकी गई जगह फिर खाली है।'],
  'A previous change is saved.':['Pichla change saved hai.','पिछला बदलाव सेव है।'],'Review before saving':['Save karne se pehle check karein','सेव करने से पहले देखें'],
  'Cancel review':['Cancel review','रद्द करें'],'Review incoming order':['New order dekhein','नया ऑर्डर देखें'],
  'Approve order':['Approve order','ऑर्डर स्वीकार करें'],'Decline order':['Decline order','ऑर्डर मना करें'],
  'Mark delivery complete?':['Mark delivery complete?','डिलीवरी पूरी हुई?'],
  'Received amount (₹)':['Received amount (₹)','मिली राशि (₹)'],'Payment date':['Payment date','भुगतान की तारीख'],'Review payment':['Review payment','भुगतान देखें'],
  'Confirm payment':['Confirm payment','भुगतान पक्का करें'],'{0} unpaid for {1}':['{1} ke {0} baaki','{1} के {0} बाकी'],
  '{0} received from {1} on {2}. Unpaid amount: {3} → {4}.':['{0} received from {1} on {2}. Baaki: {3} → {4}.','{2} को {1} से {0} मिले। बाकी: {3} → {4}।'],
  'Draft copied':['Draft copied','संदेश कॉपी हुआ'],'Paste the draft into WhatsApp when ready.':['WhatsApp mein message paste karein.','व्हाट्सऐप में संदेश पेस्ट करें।'],
  'Copy this draft into WhatsApp.':['WhatsApp mein message copy karein.','यह संदेश व्हाट्सऐप में कॉपी करें।'],
  'Confirm order decision':['Confirm order decision','ऑर्डर का फैसला पक्का करें'],
  'Approve this order?':['Approve this order?','ऑर्डर स्वीकार करें?'],'Decline this order?':['Decline this order?','ऑर्डर मना करें?'],
  'Edit proposed action':['Edit proposed action','बदलाव की जानकारी बदलें'],'Review your changes when ready.':['Change check karke review karein.','बदलाव की जांच करके देखें।']
};
const preferenceKey='chalao-settings-v1';
const defaults={kitchenName:'',ownerName:'',area:'',theme:'light',language:'Hinglish',voiceFeedback:true,followUpListen:false,readbackVoices:{}};
const trimProfile=value=>typeof value==='string'?value.trim().slice(0,100):'';
function readPreferences(){
  try{
    const data=JSON.parse(localStorage.getItem(preferenceKey)||'{}')||{};
    return {...defaults,kitchenName:trimProfile(data.kitchenName),ownerName:trimProfile(data.ownerName),area:trimProfile(data.area),
      theme:data.theme==='dark'?'dark':'light',language:Object.hasOwn(locales,data.language)?data.language:'Hinglish',voiceFeedback:data.voiceFeedback!==false,followUpListen:data.followUpListen===true,
      readbackVoices:Object.fromEntries(Object.keys(locales).filter(lang=>typeof data.readbackVoices?.[lang]==='string').map(lang=>[lang,data.readbackVoices[lang]]))};
  }catch{return {...defaults};}
}
let preferences=readPreferences(), setupDraft=null;
let settingsReturn='home', profileDraft={}, profileExpanded=false, settingsNotice='', settingsError=false, resetArmed=null, resetPending=false;
let coarenaStatus='checking', micPermission='unknown', readinessVersion=0, settingsUndoPending=false;
const language=()=>setupDraft?.language??preferences.language;
function updateAppearance(){
  const theme=setupDraft?.theme??preferences.theme;
  document.documentElement?.setAttribute('data-theme',theme);
  document.documentElement?.setAttribute('lang',language()==='Hindi'?'hi':language()==='Hinglish'?'hi-Latn':'en');
  $('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#101C29':'#F1F6FA');
  $('#language').value=language();
}
function savePreferences(patch){
  try{
    const next={...preferences,...patch};
    localStorage.setItem(preferenceKey,JSON.stringify(next));
    preferences=next;settingsError=false;settingsNotice='Preferences saved.';
    updateAppearance();return true;
  }catch{settingsError=true;settingsNotice='Could not save preferences.';updateAppearance();return false;}
}
const t=(key,...args)=>{
  const translation=Object.hasOwn(copy,key)?copy[key][language()==='Hindi'?1:language()==='Hinglish'?0:-1]||key:key;
  return translation.replace(/\{(\d+)\}/g,(_,i)=>String(args[Number(i)]??''));
};
const l=(key,...args)=>()=>t(key,...args.map(resolve));
const resolve=value=>typeof value==='function'?value():value;
const dateLabel=(date,long=false)=>language()==='Hindi'?
  new Intl.DateTimeFormat('hi-IN',{timeZone:'UTC',weekday:long?'long':'short',day:'numeric',month:long?'long':'short'}).format(new Date(date+'T00:00:00Z')):pretty(date,long);

const workspaceKey='chalao-workspace-v1', guideKey='suvaak-guide-v1', setupKey='suvaak-setup-v1';
function localValue(key){
  try{return localStorage.getItem(key);}catch{return null;}
}
const setupStatus=localValue(setupKey);
const firstVisit=setupStatus==='pending'||(!setupStatus&&!localValue(guideKey)&&localValue(workspaceKey)==null);
const emptyKitchen=()=>({customers:[],records:[],payments:[]});
const readKitchen=()=>readState(undefined,emptyKitchen);
const sampleKitchen=()=>{
  const date=today();
  return apply(seed(date),{kind:'order',customer:'g2',date,plan:[{batch:'dinner',qty:2}],
    message:'Namaste Dev Foods! Can you confirm 2 dinner tiffins for tonight?'},date);
};
let state=initialize(undefined,emptyKitchen);
let active='home', homeDay='today', draft=null, dialogue=null, lastReply='', lastInput='', pending=false;
let speechMode='idle', speechMessage='Mic ready · push to talk';
let deliveryFilter='all', ordersFromHome=false;
let dateClarification=[], commandDate=null, queryAfterDate=null, pendingCustomerQuery=null;
const selectedDate=()=>active==='home'?(homeDay==='tomorrow'?addDays(today(),1):today()):customDate||(active==='tomorrow'?addDays(today(),1):today());
const db=()=>state.db;
const activeCustomers=()=>db().customers.filter(customer=>!customer.deleted);
const kitchenIsEmpty=({db,history})=>!db.customers.length&&!db.records.length&&!db.payments.length&&!db.whatsappDrafts?.length&&!history.length;
const firstCustomerButton=(tone='primary')=>button('Speak to get started','focus-first-mic',tone);
function orderGroups(rows){
  const groups=new Map();
  for(const row of rows){
    const key=row.group||row.id;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(row);
  }
  return [...groups.values()];
}
const orderValue=rows=>rows.reduce((amount,row)=>amount+row.qty*row.price,0);
const orderSlotsLabel=rows=>rows.map(row=>t('{0} meals at {1}',row.qty,batches[row.batch].time)).join(' · ');
const actionStyles={
  confirm:['green','check'], accept:['green','check'], deliver:['green','check'], payment:['green','bill'],
  decline:['red','close'], cancel:['red','close'], release:['red','close'],
  review:['blue','arrow'], 'edit-details':['blue','edit'], edit:['blue','edit'],
  customer:['blue','edit'], replay:['blue','audio'], retry:['blue','retry'],
  'review-fields':['blue','arrow'], 'review-payment':['blue','arrow'],
  share:['whatsapp','share'], paste:['whatsapp','inbox']
};
const button=(label,action,cls='',arg='')=>{
  const [tone,glyph]=(action==='decision'?(arg==='confirmed'?['green','check']:['red','close']):actionStyles[action])||[];
  return '<button type="button" class="btn '+cls+(tone?' action-'+tone:'')+'" data-act="'+action+'" data-arg="'+esc(arg)+'">'+(glyph?icon(glyph):'')+(label.startsWith('<')?label:t(label))+'</button>';
};
const section=(title,body,note='',id='')=>'<section class="section"'+(id?' id="'+id+'"':'')+'><div class="section-title"><h2>'+t(title)+'</h2>'+note+'</div>'+body+'</section>';
const avatar=p=>'<span class="person"><span class="avatar" aria-hidden="true">'+esc(initials(p.name))+'</span><span class="person-copy"><strong>'+esc(p.name)+'</strong><small>'+esc(p.locality)+'</small></span></span>';
const labels={home:['Home','home'],orders:['Orders','box'],customers:['Customers','people'],payments:['Payments','bill']};
const currentTab=()=>active==='settings'?'settings':active==='home'?'home':active==='customers'?'customers':active==='bills'?'payments':'orders';
const daySwitch=(day,action)=>'<div class="day-switch" aria-label="'+esc(t('View date'))+'">'+['today','tomorrow'].map(k=>'<button type="button" data-act="'+action+'" data-arg="'+k+'" aria-pressed="'+(day===k)+'">'+t(k==='today'?'Today':'Tomorrow')+'</button>').join('')+'</div>';
function render() {
  updateAppearance();
  const tab=currentTab(), date=selectedDate(), dayView=active==='today'||active==='tomorrow';
  $('#main-content').dataset.tab=tab;
  document.title=t('Suvaak')+' · '+t('Kitchen workspace');
  document.querySelectorAll('[data-brand-name]').forEach(node=>{node.textContent=t('Suvaak');});
  for (const el of [$('#nav'),$('#mobile-nav')]) {
    el.setAttribute('aria-label',t('Workspace'));
    el.innerHTML=Object.entries(labels).map(([k,[label,i]])=>'<button type="button" class="nav-btn '+(k===tab?'active':'')+'" data-act="nav" data-arg="'+k+'" '+(k===tab?'aria-current="page"':'')+'><span class="nav-icon">'+icon(i)+'</span>'+t(label)+'</button>').join('');
  }
  for(const [selector,key] of Object.entries({'#language-label':'Language','#type-label':'Type instead','#transcript-label':'Your message','#skip-link':'Skip to workspace'})) $(selector).textContent=t(key);
  $('#language').setAttribute('aria-label',t('Language'));
  $('#settings-open').setAttribute('aria-label',t('Profile & Settings'));
  $('#settings-open').setAttribute('title',t('Profile & Settings'));
  $('#speak-back').innerHTML=icon('back')+t('Back');
  $('.voice').setAttribute('aria-label',t('Voice command controls'));
  transcript.setAttribute('placeholder',t('Tell Suvaak what to do…'));
  $('.run').setAttribute('aria-label',t('Send message'));
  $('.run').setAttribute('title',t('Send message'));
  const title=active==='settings'?t('Profile & Settings'):active==='home'?t(homeDay==='today'?'Today':'Tomorrow'):dayView?t('Orders'):t(labels[tab][0]);
  const subtitle=active==='settings'?t('Your kitchen, your preferences'):active==='home'||dayView?dateLabel(date,true):t(({customers:'Daily tiffins and one-off orders',bills:'Monthly estimates and payments'})[active]);
  if(active==='settings'){
    $('#heading').innerHTML='<div class="settings-heading"><button type="button" class="back-button" data-act="settings-back" '+(resetPending||settingsUndoPending?'disabled':'')+'>'+icon('back')+t('Back')+'</button><h1 tabindex="-1">'+esc(title)+'</h1><p class="date-label">'+subtitle+'</p></div>';
    $('#view').innerHTML=settingsView();
  }else if(active==='home'){
    $('#heading').innerHTML='<div class="home-heading"><h1 class="sr-only" tabindex="-1">'+title+'</h1>'+daySwitch(homeDay,'home-day')+'<p class="date-label">'+subtitle+'</p></div>';
    $('#view').innerHTML=homeView(date);
  }else{
    $('#heading').innerHTML=(dayView&&ordersFromHome?'<button type="button" class="back-button" data-act="orders-back">'+icon('back')+t('Back')+'</button>':'')+'<div class="heading"><div><h1 tabindex="-1">'+title+'</h1><p class="date-label">'+subtitle+'</p></div></div>'+
      (dayView?'<div class="orders-tools">'+daySwitch(date===today()?'today':date===addDays(today(),1)?'tomorrow':'','orders-day')+'<details class="order-date-extra"><summary>'+t('Choose another date')+'</summary><label class="date-picker">'+icon('today')+'<span class="sr-only">'+t('View date')+'</span><input id="work-date" type="date" value="'+date+'"></label></details></div>':'');
    $('#view').innerHTML=dayView?dashboard(date):active==='customers'?customerView():billsView();
  }
  renderAssistant();
  updateSpeechUI();
}
function mealsToPrepare(date,meal){
  // Show the outstanding cooking work on the selected day, not completed or unconfirmed meals.
  return sum(db().records.filter(row=>row.date===date&&row.status==='confirmed'&&batches[row.batch].meal===meal));
}
function homeView(date){
  const lunch=mealsToPrepare(date,'lunch');
  const dinner=mealsToPrepare(date,'dinner');
  const orders=db().records.filter(r=>r.date===date);
  const count=orderGroups(orders.filter(r=>r.status==='decision')).length;
  const waiting=new Set(orders.filter(r=>r.status==='reserved').map(r=>r.group)).size;
  const waitingLabel=t(waiting===1?'{0} order waiting for a reply':'{0} orders waiting for a reply',waiting);
  const attention=count?t(count===1?'{0} order needs your attention':'{0} orders need your attention',count):waitingLabel;
  const empty=kitchenIsEmpty(state);
  return '<div class="home-overview" id="home-overview"><section class="home-meals" aria-label="'+t('Meals to prepare')+'"><span class="home-meal-icon">'+icon('box')+'</span><div class="home-total"><strong>'+ (lunch+dinner) +'</strong><h2>'+t('Meals to prepare')+'</h2></div><div class="meal-split"><div>'+icon('sun')+'<span>'+t('Lunch')+'</span><strong>'+lunch+'</strong></div><div>'+icon('moon')+'<span>'+t('Dinner')+'</span><strong>'+dinner+'</strong></div></div></section>'+
    (count||waiting?'<button type="button" class="attention-card" data-act="review-orders"><span class="attention-icon">'+icon('clock')+'</span><span><strong>'+attention+'</strong><span>'+(count&&waiting?waitingLabel:t('Review orders'))+'</span></span>'+icon('arrow')+'</button>':'<div class="attention-card all-caught-up"><span class="attention-icon">'+icon('check')+'</span><span><strong>'+t(empty?'Your kitchen starts here':'All caught up')+'</strong><span>'+t(empty?'No orders yet. New orders will appear here.':'No new orders to review')+'</span></span></div>')+'</div>'+
    (empty?'<div class="kitchen-start">'+firstCustomerButton()+button('Try sample kitchen','try-sample','outline')+
      '<p class="fine">'+t('Try saying “Add customer Gita.”')+'</p></div>':'');
}
function dashboard(date) {
  const rows=db().records.filter(r=>r.date===date);
  const decisions=orderGroups(rows.filter(r=>r.status==='decision'));
  const confirmed=rows.filter(r=>['confirmed','completed'].includes(r.status)&&r.qty>0);
  const reserved=rows.filter(r=>r.status==='reserved');
  const waiting=[...new Set(reserved.map(r=>r.group))];
  const decision=decisions.length?'<div class="record-list">'+decisions.map(group=>'<article class="order-row"><div class="order-main">'+avatar(person(db(),group[0].customer))+'<p class="fine order-meta">'+orderSlotsLabel(group)+' · '+money(orderValue(group))+'</p></div>'+button('Review','review','primary',group[0].id)+'</article>').join('')+'</div>':'<p class="empty fine">'+t(kitchenIsEmpty(state)?'No orders yet. New orders will appear here.':'No orders need a decision for this date.')+'</p>';
  const reservations=waiting.map(group=>{
    const list=reserved.filter(r=>r.group===group);
    const lead=list[0];
    return '<article class="waiting-order"><div class="waiting-heading">'+avatar(person(db(),lead.customer))+'<span class="pill">'+t('Waiting for confirmation')+'</span></div><div class="order-total"><strong>'+sum(list)+' '+t('meals')+'</strong><strong>'+money(list.reduce((n,r)=>n+r.qty*r.price,0))+'</strong></div><ul class="batch-lines">'+list.map(r=>'<li>'+t('{0} meals at {1}',r.qty,batches[r.batch].time)+'</li>').join('')+'</ul>'+button('Share draft','share','primary',group)+'<details class="inline-details"><summary>'+t('Customer response')+'</summary><p class="fine">'+t('Demo only: record a simulated customer reply.')+'</p><div class="actions">'+button('Simulate Accept','accept','primary',group)+button('Simulate Decline','decline','outline',group)+button('Cancel reservation','release','subtle',group)+'</div></details></article>';
  }).join('');
  const cooking='<div class="cooking-summary">'+['lunch','dinner'].map(meal=>{
    const list=confirmed.filter(r=>batches[r.batch].meal===meal&&r.status==='confirmed');
    return '<div class="cooking-meal"><span class="batch-icon">'+icon(meal==='lunch'?'sun':'moon')+'</span><div><span>'+t(meal==='lunch'?'Lunch':'Dinner')+'</span><strong>'+sum(list)+'</strong><small>'+t('Meals to prepare')+'</small></div></div>';
  }).join('')+'</div>';
  const capacity='<details class="panel-disclosure"><summary><span>'+t('Cooking and available space')+'</span></summary><div class="disclosure-body"><p class="fine">'+t('Cooking + delivery limit')+'</p><div class="capacity-list">'+Object.entries(batches).map(([key,b])=>{
    const c=counters(db(),date,key);
    const capacityState=c.free>5?'healthy':c.free>0?'low':'full';
    return '<div class="capacity-row capacity-'+capacityState+'"><div class="capacity-label"><strong>'+t(b.name)+'</strong><span class="fine">'+b.time+'</span></div><div class="capacity"><strong>'+c.confirmed+'<small> / '+c.capacity+'</small></strong><span class="pill '+capacityState+'">'+(c.free?t('{0} free',c.free):t('Full'))+'</span></div><div class="meter" role="img" aria-label="'+esc(t('{0} confirmed, {1} reserved, {2} available',c.confirmed,c.reserved,c.free))+'"><b style="width:'+c.confirmed/c.capacity*100+'%"></b><i style="width:'+c.reserved/c.capacity*100+'%"></i></div><p class="fine">'+t('{0} reserved · {1} per meal',c.reserved,money(b.price))+'</p></div>';
  }).join('')+'</div></div></details>';
  const labelsByFilter={all:'All',confirmed:'To deliver',completed:'Delivered'};
  const filters='<div class="filters" aria-label="'+t('Delivery status')+'">'+Object.entries(labelsByFilter).map(([key,label])=>
    '<button type="button" class="filter" data-act="delivery-filter" data-arg="'+key+'" aria-pressed="'+(deliveryFilter===key)+'">'+t(label)+'</button>').join('')+'</div>';
  const deliveries='<div class="delivery-list">'+Object.entries(batches).map(([key,b])=>{
    const list=confirmed.filter(r=>r.batch===key&&(deliveryFilter==='all'||r.status===deliveryFilter));
    if(!list.length)return '';
    const details=list.map(r=>'<li class="delivery-row '+(r.status==='completed'?'delivered-row':'scheduled-row')+'"><div><strong>'+esc(person(db(),r.customer).name)+'</strong><small>'+r.qty+' '+t('meals')+' · '+t(r.subscription?'Daily tiffins':'One-off')+'</small></div>'+
      (r.status==='completed'?'<span class="pill good">'+icon('check')+t('Delivered')+'</span>':r.date<=today()?button('Mark delivered','deliver','outline',r.id):'<span class="pill scheduled">'+icon('clock')+t('Scheduled')+'</span>')+'</li>').join('');
    return '<details class="delivery" '+(deliveryFilter!=='all'?'open':'')+'><summary><span>'+t(b.name)+'<small>'+b.time+'</small></span><span>'+sum(list)+' '+t('meals')+'</span></summary><ul>'+details+'</ul></details>';
  }).join('')+'</div>';
  const hasDeliveries=confirmed.some(r=>deliveryFilter==='all'||r.status===deliveryFilter);
  const delivered=sum(confirmed.filter(r=>r.status==='completed'));
  return '<div class="orders-stack">'+section('New orders',decision+messageComposer(),'<span class="pill">'+t('{0} pending',decisions.length)+'</span>','new-orders')+
    (reservations?section('Awaiting Customer Reply','<div class="waiting-list">'+reservations+'</div>','<span class="pill">'+t('{0} waiting',waiting.length)+'</span>'):'')+
    section('Cooking',cooking+capacity)+
    section('Deliveries','<p class="fine delivery-progress">'+t('{0} of {1} meals delivered',delivered,sum(confirmed))+'</p>'+filters+(hasDeliveries?deliveries:'<p class="empty fine">'+t('No deliveries match this view.')+'</p>'))+'</div>';
}
let customerQuery='';
function customerMatches(){
  const query=customerQuery.trim().toLocaleLowerCase();
  return activeCustomers().filter(p=>(p.name+' '+p.locality).toLocaleLowerCase().includes(query));
}
function customerView() {
  const people=customerMatches();
  return '<div class="customer-search-wrap"><label class="field" for="customer-search">'+t('Find a customer')+'</label><input id="customer-search" type="search" autocomplete="off" placeholder="'+esc(t('Search by name or area'))+'" value="'+esc(customerQuery)+'"></div><div class="actions">'+button('Add customer','add-customer','primary')+'</div><p id="customer-count" class="fine list-count" role="status" aria-live="polite">'+t('{0} customers',people.length)+'</p><div id="customer-list">'+customerList(people)+'</div>';
}
function customerList(people=customerMatches()){
  if(!people.length)return '<p class="empty fine">'+t(activeCustomers().length?'No matching customers. Try another name or area.':'No customers yet')+'</p>';
  return '<div class="record-list customer-list">'+people.map(p=>{
    const tomorrow=addDays(today(),1);
    const plannedDate=p.end&&p.end>=tomorrow?tomorrow:today();
    const plan=db().records.filter(r=>r.customer===p.id&&r.subscription&&r.date===plannedDate&&['confirmed','completed'].includes(r.status));
    const qty=sum(plan);
    const subscription=Boolean(p.end);
    const status=!subscription?'One-off':p.end<today()?'Ended':!plan.length?'No plan for this day':qty===0?(plannedDate===tomorrow?'Paused tomorrow':'Paused today'):'Active';
    const meals=subscription?t('{0} daily tiffins',qty)+' · '+t(plannedDate===tomorrow?'Tomorrow':'Today'):t('One-off orders');
    const details=subscription?'<dl class="detail-grid"><div><dt>'+t('Plan ends')+'</dt><dd>'+dateLabel(p.end,true)+'</dd></div><div><dt>'+t('Delivery batch')+'</dt><dd>'+t(batches[p.batch]?.name||'Lunch')+' · '+(batches[p.batch]?.time||'')+'</dd></div><div><dt>'+t('Tiffins on {0}',dateLabel(plannedDate))+'</dt><dd>'+qty+'</dd></div></dl>'+(p.end>=today()?button('Change tiffins','customer','primary',p.id):''):
      '<p class="fine">'+t('No daily subscription. Orders are managed individually.')+'</p>';
    return '<details class="list-disclosure customer-row"><summary><span class="row-info">'+avatar(p)+'<span class="row-secondary">'+esc(meals)+'</span></span><span class="row-side"><span class="pill '+(status==='Active'?'good':status.startsWith('Paused')?'':'neutral')+'">'+t(status)+'</span></span></summary><div class="disclosure-body">'+details+'<div class="actions">'+button(p.phone?'Edit number':'Add number','customer-phone','outline',p.id)+button('Delete customer','customer-delete','outline',p.id)+'</div></div></details>';
  }).join('')+'</div>';
}
let billMonth='';
function billsView() {
  const month=billMonth||today().slice(0,7);
  const rows=db().customers.map(p=>[p,bill(db(),p.id,month)]).filter(([,b])=>b.charges||b.payments);
  const balances=rows.reduce((totals,[,b])=>({paid:totals.paid+b.payments,due:totals.due+Math.max(0,b.balance)}),{paid:0,due:0});
  rows.sort(([,a],[,b])=>Math.max(0,b.balance)-Math.max(0,a.balance));
  const list=rows.map(([p,b])=>{
    const payments=db().payments.filter(payment=>payment.customer===p.id&&payment.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
    const history=payments.length?'<ul class="payment-history">'+payments.map(payment=>'<li><span>'+dateLabel(payment.date,true)+'</span><strong>'+money(payment.amount)+'</strong></li>').join('')+'</ul>':'<p class="fine">'+t('No payments recorded this month.')+'</p>';
    const status=b.balance>0?'Unpaid amount':b.balance<0?'Credit':'Paid';
    return '<details class="list-disclosure payment-row"><summary><span class="row-info">'+avatar(p)+'</span><span class="row-side"><strong class="payment-balance '+(b.balance>0?'due':'settled')+'">'+money(Math.abs(b.balance))+'</strong><span class="fine">'+t(status)+'</span></span></summary><div class="disclosure-body"><dl class="detail-grid"><div><dt>'+t('Estimated charges')+'</dt><dd>'+money(b.charges)+'</dd></div><div><dt>'+t('Money received')+'</dt><dd>'+money(b.payments)+'</dd></div><div><dt>'+t(status)+'</dt><dd>'+money(Math.abs(b.balance))+'</dd></div></dl><h3>'+t('Payment history')+'</h3>'+history+(b.balance>0&&month<=today().slice(0,7)?button('Money received','payment','primary',p.id):'')+'</div></details>';
  }).join('');
  return '<div class="billing-header"><label class="field date-picker">'+t('Billing month')+'<input id="bill-month" type="month" value="'+month+'"></label>'+
    '<div class="billing-total"><small>'+t('Money received')+'</small><strong>'+money(balances.paid)+'</strong></div><div class="billing-total"><small>'+t('Estimated unpaid amount')+'</small><strong>'+money(balances.due)+'</strong></div></div>'+
    section('Customer payments',rows.length?'<p class="fine list-count">'+t('Unpaid balances first')+'</p><div class="record-list payment-list">'+list+'</div>':'<p class="empty fine">'+t(kitchenIsEmpty(state)?'No payments yet. Recorded payments will appear here.':'No bills for the selected month.')+'</p>');
}
let pasted='', importDate='', whatsappExpanded=false;
const externalButton=(label,url,action,arg='',tone='primary')=>'<a class="btn '+tone+'" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'" data-act="'+action+'" data-arg="'+esc(arg)+'">'+t(label)+'</a>';
const whatsappFeedback=()=>'<p class="whatsapp-feedback fine" role="status"></p>';
function messageComposer(){
  const recent=(db().whatsappDrafts??[]).slice(0,5);
  const day=new Intl.DateTimeFormat(language()==='Hindi'?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'});
  const history=recent.length?'<ul class="whatsapp-history">'+recent.map(entry=>
    '<li><div class="whatsapp-history-heading"><strong>'+t(entry.opened?'WhatsApp opened':'Draft saved')+'</strong><time datetime="'+esc(entry.createdAt)+'">'+esc(day.format(new Date(entry.createdAt)))+'</time></div>'+
    '<p class="whatsapp-message">'+esc(entry.message)+'</p><div class="actions">'+externalButton('Open WhatsApp',whatsappLink(entry.message),'whatsapp-open',entry.id,'outline')+
    button('Copy','whatsapp-copy-history','outline',entry.id)+'</div></li>'
  ).join('')+'</ul>':'<p class="fine">'+t('No announcements saved yet. Start one with the mic.')+'</p>';
  return '<details id="whatsapp-panel" class="panel-disclosure message-composer"'+(whatsappExpanded?' open':'')+'><summary><span>'+icon('inbox')+t('WhatsApp')+'</span></summary>'+
    '<div class="disclosure-body whatsapp-section"><label class="field">'+t('Paste group replies')+'<textarea id="inbox-message" rows="4" maxlength="'+whatsappThreadLimit+'" placeholder="Aarav Mehta: yes">'+esc(pasted)+'</textarea></label>'+
    '<p class="fine">'+t('Pasted replies stay on this device.')+'</p><label class="field">'+t('Order date when the reply gives none')+'<input type="date" id="whatsapp-import-date" min="'+today()+'" value="'+esc(importDate||selectedDate())+'"></label>'+
    '<div class="actions">'+button('Review replies','paste','primary')+'</div>'+whatsappFeedback()+
    '<div class="whatsapp-recent"><h3>'+t('Recent drafts')+'</h3>'+history+'</div></div></details>';
}
function historySummary(before,after){
  if(after.whatsappDrafts?.[0]?.id!==before.whatsappDrafts?.[0]?.id)return t('Draft saved');
  if((after.whatsappImportKeys?.length??0)>(before.whatsappImportKeys?.length??0))return t('WhatsApp replies applied');
  if(after.payments.length>before.payments.length){
    const amount=after.payments.slice(before.payments.length).reduce((total,payment)=>total+payment.amount,0);
    return t('Payment recorded · {0}',money(amount));
  }
  const old=new Map(before.records.map(r=>[r.id,r]));
  const added=after.records.filter(r=>!old.has(r.id));
  if(added.length)return t('Order reserved · {0} meals',sum(added));
  if(after.records.some(r=>old.has(r.id)&&old.get(r.id).qty!==r.qty))return t('Daily tiffins changed');
  if(after.records.some(r=>r.status==='completed'&&old.has(r.id)&&old.get(r.id).status!==r.status))return t('Delivery updated');
  if(after.records.some(r=>old.has(r.id)&&old.get(r.id).status!==r.status))return t('Order status changed');
  return t('Workspace change');
}
function historyView(){
  if(!state.history.length)return '<p class="fine">'+t('No saved changes to undo.')+'</p>';
  return '<p class="fine">'+t('Most recent first. Exact timestamps are not stored.')+'</p><ol class="history-list">'+
    state.history.map((before,i)=>historySummary(before,state.history[i+1]||state.db)).reverse().map((summary,i)=>'<li><span><strong>'+esc(summary)+'</strong><small>'+t(i===0?'Latest change':'Change {0}',i+1)+'</small></span>'+icon('undo')+'</li>').join('')+'</ol><button type="button" class="btn outline" data-act="settings-undo" '+(settingsUndoPending||resetPending?'disabled':'')+'>'+t('Undo latest change')+'</button>';
}
function statusItem(title,kind,label,body){
  return '<div class="readiness-item"><div class="readiness-heading"><strong>'+t(title)+'</strong><span class="pill '+(kind==='good'?'good':kind==='neutral'?'neutral':'')+'">'+t(label)+'</span></div><p class="fine">'+t(body)+'</p></div>';
}
const isLocalOnly=()=>document.documentElement?.dataset?.localOnly==='true'||globalThis.location?.protocol==='file:';
function readinessView(){
  const secure=globalThis.isSecureContext!==false;
  const micStatus=!secure?['warn','Needs HTTPS','Microphone access normally requires a secure HTTPS connection. You can still type.']:
    !Recognition?['neutral','Not supported','This browser cannot recognize speech. Type instead.']:
    micPermission==='denied'?['warn','Permission blocked','Allow microphone access in your browser settings, or type instead.']:
    micPermission==='granted'?['good','Permission granted','Browser permission is granted; live recognition is not tested.']:
    ['neutral','Browser supported','Permission and live recognition are not verified until you speak.'];
  const aiStatus={
    checking:['neutral','Checking…','Checking server configuration.'],
    configured:['good','Configured','The server has an API key. The live connection has not been verified.'],
    local:['neutral','Local demo mode','No API key is configured. Suvaak uses the built-in interpreter.'],
    standalone:['neutral','Standalone demo','The standalone demo cannot check the server configuration.'],
    unknown:['warn','Status unavailable','Could not check the server. The local interpreter is still available.']
  }[coarenaStatus];
  return statusItem('Microphone',...micStatus)+statusItem('Coarena',...aiStatus);
}
async function checkReadiness(){
  const request=++readinessVersion;
  coarenaStatus=isLocalOnly()?'standalone':'checking';
  if(active==='settings')$('#settings-readiness').innerHTML=readinessView();
  const checkMic=async()=>{
    if(!navigator.permissions?.query||globalThis.isSecureContext===false)return 'unknown';
    try{return (await navigator.permissions.query({name:'microphone'})).state;}catch{return 'unknown';}
  };
  const checkAI=async()=>{
    if(isLocalOnly())return 'standalone';
    try{
      const response=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(2200)});
      if(!response.ok)return 'unknown';
      const status=await response.json();
      return status.coarenaConfigured===true?'configured':status.coarenaConfigured===false?'local':'unknown';
    }catch{return 'unknown';}
  };
  const [mic,ai]=await Promise.all([checkMic(),checkAI()]);
  if(request!==readinessVersion)return;
  micPermission=mic;coarenaStatus=ai;
  if(active==='settings')$('#settings-readiness').innerHTML=readinessView();
}
function settingsView(){
  const kitchen=preferences.kitchenName||t('Home Kitchen');
  const languageOptions=['English','Hinglish','Hindi'].map(name=>'<option value="'+name+'" '+(language()===name?'selected':'')+'>'+ (name==='Hindi'?'हिन्दी':name) +'</option>').join('');
  const themeChoice='<div class="theme-choice" role="group" aria-label="'+esc(t('Appearance'))+'">'+['light','dark'].map(theme=>'<button type="button" class="theme-option" data-act="set-theme" data-arg="'+theme+'" aria-pressed="'+(preferences.theme===theme)+'">'+icon(theme==='light'?'sun':'moon')+'<span>'+t(theme==='light'?'Light':'Dark')+'</span>'+(preferences.theme===theme?icon('check'):'')+'</button>').join('')+'</div>';
  const profileForm='<form id="profile-form" class="profile-form"><div class="field-grid">'+
    '<label class="field">'+t('Kitchen name')+'<input id="profile-kitchen" name="kitchenName" maxlength="100" autocomplete="organization" required '+(settingsError&&settingsNotice==='Enter a kitchen name.'?'aria-invalid="true" aria-describedby="settings-notice"':'')+' value="'+esc(profileDraft.kitchenName||'')+'" placeholder="'+esc(t('Home Kitchen'))+'"></label>'+
    '<label class="field">'+t('Owner name')+' <span class="fine">'+t('Optional')+'</span><input id="profile-owner" name="ownerName" maxlength="100" autocomplete="name" value="'+esc(profileDraft.ownerName||'')+'"></label>'+
    '<label class="field">'+t('Location or area')+' <span class="fine">'+t('Optional')+'</span><input id="profile-area" name="area" maxlength="100" autocomplete="address-level2" value="'+esc(profileDraft.area||'')+'"></label></div><button class="btn primary" type="submit">'+icon('check')+t('Save profile')+'</button></form>';
  const replacementLabel=resetArmed==='fresh'?'Start fresh (0 tiffins)':'Load sample kitchen';
  const reset=resetArmed?'<div class="reset-confirmation" role="group" aria-labelledby="reset-question"><h3 id="reset-question" tabindex="-1">'+t('Replace this kitchen?')+'</h3><p id="reset-warning">'+t('This replaces saved kitchen data and clears Undo history. Your profile and preferences stay.')+'</p><div class="actions"><button type="button" class="btn danger-button" id="reset-confirm" data-act="reset-confirm" aria-describedby="reset-warning" '+(resetPending?'disabled':'')+'>'+t(replacementLabel)+'</button><button type="button" class="btn outline" id="reset-cancel" data-act="reset-cancel" '+(resetPending?'disabled':'')+'>'+t('Cancel')+'</button></div></div>':
    '<div class="kitchen-settings-actions">'+(kitchenIsEmpty(state)?firstCustomerButton('outline')+button('Try sample kitchen','try-sample','primary'):'')+
    button('Replay setup & guide','setup-replay','outline')+button('Start fresh (0 tiffins)','reset-arm','outline','fresh')+
    button('Load sample kitchen','reset-arm','outline','sample')+'</div>';
  return '<div class="settings-stack"><div class="profile-hero"><span class="profile-avatar">'+icon('people')+'</span><div><h2>'+esc(kitchen)+'</h2>'+
    (preferences.ownerName?'<p>'+esc(preferences.ownerName)+'</p>':'')+(preferences.area?'<p class="profile-location">'+icon('pin')+esc(preferences.area)+'</p>':'')+'</div></div>'+
    '<div id="settings-notice" tabindex="-1" class="settings-notice '+(settingsError?'error':'')+'" role="'+(settingsError?'alert':'status')+'" aria-live="'+(settingsError?'assertive':'polite')+'">'+(settingsNotice?esc(t(settingsNotice)):'')+'</div>'+
    '<details id="profile-details" class="settings-card settings-profile" '+(profileExpanded?'open':'')+'><summary><h2 class="profile-card-title">'+t('Kitchen Profile')+'<span class="fine">'+t('Edit profile')+'</span></h2></summary><div class="profile-form-body">'+profileForm+'</div></details>'+
    '<section class="settings-card"><h2>'+t('Appearance')+'</h2><p class="fine">'+t('Choose a comfortable screen appearance.')+'</p>'+themeChoice+'</section>'+
    '<section class="settings-card"><h2>'+t('Language')+'</h2><label class="field"><span>'+t('Language')+'</span><select id="profile-language">'+languageOptions+'</select></label></section>'+
    '<section class="settings-card"><h2>'+t('Voice & Readback')+'</h2><div class="preference-row"><div><strong id="readback-label">'+t('Read responses aloud')+'</strong><p class="fine" id="readback-description">'+t('Hear Suvaak’s replies when speech playback is supported.')+'</p></div><button type="button" class="readback-switch" role="switch" aria-checked="'+preferences.voiceFeedback+'" aria-labelledby="readback-label" aria-describedby="readback-description" data-act="toggle-readback"><span class="switch-track"><span></span></span><span>'+t(preferences.voiceFeedback?'On':'Off')+'</span></button></div>'+
    (synth&&window.SpeechSynthesisUtterance?'<div class="readback-picker"><label class="field" for="readback-voice"><span>'+t('Readback voice')+'</span><select id="readback-voice">'+readbackOptions()+'</select></label>'+
    button('Test voice','test-voice','outline')+'</div><p class="fine readback-note" id="voice-test-status" role="status"></p>':'<p class="fine readback-note">'+t('Speech playback is unavailable in this browser.')+'</p>')+
    '<div class="preference-row"><div><strong id="follow-up-label">'+t('Listen after a question')+'</strong><p class="fine" id="follow-up-description">'+t('Opens the mic for up to 5 seconds after a clarification.')+'</p></div>'+
    '<button type="button" class="readback-switch" role="switch" aria-checked="'+preferences.followUpListen+'" aria-labelledby="follow-up-label" aria-describedby="follow-up-description" data-act="toggle-follow-up"><span class="switch-track"><span></span></span><span>'+t(preferences.followUpListen?'On':'Off')+'</span></button></div>'+
    '<div class="settings-status-title"><h3>'+t('Readiness')+'</h3>'+button('Check status','check-readiness','outline')+'</div><div id="settings-readiness" aria-live="polite">'+readinessView()+'</div></section>'+
    '<section class="settings-card"><h2>'+t('Demo & Safety')+'</h2><details class="panel-disclosure undo-disclosure"><summary><span>'+icon('undo')+t('Undo history')+'</span><span class="fine">'+t('{0} saved changes',state.history.length)+'</span></summary><div class="disclosure-body">'+historyView()+'</div></details><div class="reset-zone">'+reset+'</div></section></div>';
}
function openKitchenReset(mode){
  resetArmed=mode;
  if(active!=='settings'){settingsReturn=active;active='settings';}
  render();
  $('#reset-question')?.focus();
}
async function switchKitchen(mode,replace=false){
  if(resetPending||settingsUndoPending||(replace&&active!=='settings'))return;
  resetPending=true;
  try{
    const run=()=>{
      const latest=readKitchen();
      if(!replace&&!kitchenIsEmpty(latest))return null;
      const next={db:mode==='fresh'?emptyKitchen():sampleKitchen(),history:[],version:latest.version+1};
      localStorage.setItem(workspaceKey,JSON.stringify(next));
      return next;
    };
    const next=await (navigator.locks?navigator.locks.request('chalao-workspace-write',run):run());
    if(!next){state=readKitchen();settingsNotice='';openKitchenReset(mode);return;}
    state=next;clearDraft();homeDay='today';customDate='';billMonth='';customerQuery='';pasted='';importDate='';whatsappExpanded=false;deliveryFilter='all';ordersFromHome=false;
    updateHeard('');transcript.value='';$('#type-panel').open=false;
    settingsNotice=mode==='fresh'?'Fresh kitchen ready.':'Sample kitchen loaded.';
    settingsError=false;resetArmed=null;
    if(!replace){active='home';window.scrollTo(0,0);}
  }catch{
    settingsNotice='Could not switch kitchens. Try again in Settings.';settingsError=true;
  }finally{
    resetPending=false;render();
    if(active==='settings'){
      if(settingsNotice)$('#settings-notice')?.focus();
      else $('#reset-question')?.focus();
    }else{
      announce(l(settingsNotice),'',{notice:!settingsError,speak:false,error:settingsError,controls:false});
      if(!settingsError){window.scrollTo(0,0);$('#heading [aria-pressed="true"]')?.focus({preventScroll:true});}
    }
  }
}
function announce(title,text,{speak=true,error=false,choices=[],summary='',controls=true,field='',saved=false,notice=false,note='',preview='',customerPrompt=false,primary='Confirm change',extraAction='',followUp=false}={}) {
  dialogue={title,text,error,choices,summary,controls,field,saved,notice,note,preview,customerPrompt,primary,extraAction};
  lastReply=resolve(text);
  renderAssistant();
  updateSpeechUI();
  $('#assistant').scrollIntoView({block:'nearest'});
  if(!saved&&!notice)$('#assistant h2')?.focus({preventScroll:true});
  const prompt=dialogue;
  const listen=followUp&&preferences.followUpListen?()=>{
    if(dialogue===prompt&&preferences.followUpListen&&active!=='settings'&&!micBlocked)startSpeech(true);
  }:null;
  if(speak&&preferences.voiceFeedback&&active!=='settings')say(lastReply,listen);
  else if(speak)listen?.();
}
function renderAssistant() {
  const main=$('#main-content');
  if(active==='settings'){main.dataset.flow='idle';$('#assistant').innerHTML='';return;}
  main.dataset.flow=draft||dialogue&&!dialogue.saved&&!dialogue.notice||['requesting','listening','busy'].includes(speechMode)?'active':'idle';
  if(!dialogue){$('#assistant').innerHTML='';return;}
  const {title,text,error,choices,summary,controls,field,saved,notice,note,preview,primary,extraAction}=dialogue;
  const choiceList=resolve(choices), detail=resolve(summary);
  const ready=!!draft?.ready, editing=draft&&isCommand(draft.kind)&&!ready;
  const cancelButton=draft?.kind==='whatsapp-draft'?button('Cancel and speak again','announcement-retry','outline'):button('Cancel','cancel','outline');
  const edit=draft&&(editing||(ready&&(isCommand(draft.kind)||['payment','status'].includes(draft.kind))))&&field!=='all'?button('Edit details','edit-details','outline'):'';
  const helpers=controls?button('Replay','replay','outline')+button('Edit transcript','edit','outline'):'';
  const more=ready?detail+'<div class="actions">'+edit+helpers+'</div>':'<div class="actions">'+edit+helpers+'</div>';
  const details=(ready?(detail||edit||helpers):(edit||helpers))?'<details class="assistant-details"><summary>'+t('View details')+'</summary><div class="details-body">'+more+'</div></details>':'';
  if(saved||notice){
    $('#assistant').innerHTML='<div class="assistant-card saved-banner '+(saved?'is-saved':'')+'" role="status"><div><h2>'+esc(resolve(title))+'</h2><p>'+esc(resolve(text))+'</p></div>'+
      resolve(extraAction)+(saved&&state.history.length?button('Undo','undo','outline'):'')+button(icon('close')+'<span class="sr-only">'+t('Close')+'</span>','dismiss','close-banner')+'</div>';
    return;
  }
  $('#assistant').innerHTML='<div class="assistant-card '+(error?'app-error':'')+(ready?' confirmation-card':'')+'"><h2 tabindex="-1">'+esc(resolve(title))+'</h2>'+
    (ready&&preview?resolve(preview):'<p>'+esc(resolve(text))+'</p>')+
    (note?'<p class="confirmation-note">'+esc(resolve(note))+'</p>':'')+
    (!ready?detail:'')+(choiceList.length?'<div class="button-row">'+choiceList.join('')+'</div>':'')+
    (editing&&field?fields(field):'')+
    (ready?'<div class="actions confirmation-actions">'+button(primary,'confirm','primary')+resolve(extraAction)+cancelButton+'</div>':
      '<div class="actions">'+resolve(extraAction)+(draft?button('Cancel','cancel','subtle'):button('Close','dismiss','subtle'))+'</div>')+
    details+'</div>';
}
const option=(val,label,selected)=>'<option value="'+val+'" '+(val===selected?'selected':'')+'>'+esc(t(label))+'</option>';
function fields(only='all') {
  const sub=draft.kind==='revision';
  const field=(key,label,control)=>only==='all'||only===key?'<label class="field">'+t(label)+control+'</label>':'';
  return '<div class="field-grid '+(only==='all'?'':'single-field')+'">'+field('date','Date','<input data-field="date" type="date" min="'+today()+'" value="'+esc(draft.date)+'">')+
    field('meal','Meal','<select data-field="meal">'+[['','Choose meal'],['lunch','Lunch'],['dinner','Dinner']].map(([v,label])=>option(v,label,draft.meal||'')).join('')+'</select>')+
    field('qty',sub?'Quantity change':'Meals','<input data-field="qty" type="number" inputmode="numeric" min="1" max="999" value="'+esc(draft.qty)+'" placeholder="'+t('Quantity')+'">')+
    (sub?field('scope','Applies for','<select data-field="scope">'+[['','Choose duration'],['once','One day'],['recurring','Through month-end']].map(([v,label])=>option(v,label,draft.scope||'')).join('')+'</select>')+
      field('direction','Change','<select data-field="direction">'+[['','Choose change'],['-1','Reduce'],['1','Increase']].map(([v,label])=>option(v,label,String(draft.direction??''))).join('')+'</select>'):'')+
    (sub||draft.plan||draft.kind==='order'||only==='customer'?field('customer','Customer','<select data-field="customer">'+option('','Choose customer',draft.customer||'')+activeCustomers().filter(p=>!sub||p.end).map(p=>option(p.id,p.name+' ('+p.locality+')',draft.customer)).join('')+(!sub?option('new','New customer',draft.customer):'')+'</select>'):'')+
    (draft.customer==='new'?field('newName','Customer name','<input data-field="newName" value="'+esc(draft.newName)+'" maxlength="60">'):'')+
    '</div><div class="actions">'+button(only==='all'?'Review details':'Continue','review-fields','primary')+'</div>';
}
function pullFields() {
  for(const el of document.querySelectorAll('[data-field]')) {
    const k=el.dataset.field;
    const v=['qty','direction'].includes(k)?Number(el.value)||null:el.value||null;
    if (draft[k]!==v && ['date','meal','qty'].includes(k)){draft.plan=null;draft.selected=null;}
    draft[k]=v;
  }
}
function customerChoices(ids) {
  return ids.map(id=>{
    const p=person(db(),id);
    if(!p)return '';
    const row=db().records.find(r=>r.customer===id&&r.date===draft.date&&r.subscription);
    return button('<strong>'+esc(p.name)+'</strong><small>'+esc(p.locality)+(row?' · '+row.qty+' '+t('meals'):'')+'</small>','pick-customer','choice outline',id);
  });
}
const signedMoney=amount=>(amount<0?'-':amount>0?'+':'')+money(Math.abs(amount));
const dateQuestion=dates=>dates.length===2?l('Which date: {0} or {1}?',...dates.map(date=>()=>dateLabel(date,true))):l('Which day?');
function changePreview(customer,locality,date,metrics,detail='') {
  return '<div class="confirmation-preview"><p><strong>'+esc(customer)+'</strong> · '+esc(locality)+'</p><p>'+esc(date)+'</p><dl>'+
    metrics.map(([label,value])=>'<div><dt>'+esc(t(label))+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>'+
    (detail?'<p>'+esc(detail)+'</p>':'')+'</div>';
}
function ready(title,text,summary,note='',preview='',options={}) {
  draft.ready=true;
  draft.expected=state.version;
  announce(title,text,{summary,note,preview,...options});
}
function refresh(voice=true) {
  if (!draft) return;
  draft.ready=false;
  const show=(title,msg,opts)=>announce(l(title),msg,{speak:voice,followUp:!opts?.error,...opts});
  const orderCustomer=draft.kind==='order'&&(draft.customer==='new'?draft.newName:person(db(),draft.customer)?.name);
  const orderNote=orderCustomer&&draft.qty?l(draft.qty===1?'{0} · {1} tiffin':'{0} · {1} tiffins',orderCustomer,draft.qty):'';
  if(!validDate(draft.date)&&draft.dateOptions?.length) {
    const dates=draft.dateOptions;
    return show('Delivery date',dateQuestion(dates),{choices:()=>dates.map(date=>button(dateLabel(date,true),'pick-date','choice outline',date)),field:'date',note:orderNote});
  }
  if(draft.kind==='revision'&&draft.scopeConflict&&!draft.scope)return show('How often?',l('One day or every day until month-end?'),{choices:()=>[button('One day','scope','choice outline','once'),button('Through month-end','scope','choice outline','recurring')]});
  if (draft.kind==='revision' && !draft.customer) {
    const ids=draft.candidates?.length?draft.candidates:activeCustomers().filter(p=>p.end).map(p=>p.id);
    return show('Choose a customer',l(ids.length===2&&ids.every(id=>person(db(),id)?.name.endsWith(' Sharma'))?'Which Sharma ji?':'Which daily tiffin customer?'),{customerPrompt:true,...(ids.length<=4?{choices:()=>customerChoices(ids)}:{field:'customer'})});
  }
  if(!validDate(draft.date)||draft.date<today()) return show('Delivery date',l('Which day?'),{choices:()=>[button('Today','pick-date','choice outline',today()),button('Tomorrow','pick-date','choice outline',addDays(today(),1))],field:'date',note:orderNote});
  if(!draft.meal) return show('Choose a meal',l('Lunch or dinner?'),{choices:()=>[button('Lunch','pick-meal','choice outline','lunch'),button('Dinner','pick-meal','choice outline','dinner')],note:orderNote});
  if(!Number.isSafeInteger(draft.qty)||draft.qty<=0) return show('Check the quantity',l(draft.kind==='revision'?'How many tiffins should change?':'How many tiffins?'),{field:'qty'});
  if(draft.kind==='revision') {
    if(!draft.scope)return show('How often?',l('One day or every day until month-end?'),{choices:()=>[button('One day','scope','choice outline','once'),button('Through month-end','scope','choice outline','recurring')]});
    if(!draft.direction)return show('Change the quantity',l('Reduce or increase the quantity?'),{choices:()=>[button('Reduce','pick-direction','choice outline',-1),button('Increase','pick-direction','choice outline',1)]});
    try {
      const {rows,last,qtyDelta}=revision(db(),draft);
      const beforeDb=db();
      const p=person(beforeDb,draft.customer), after=apply(beforeDb,draft);
      const dates=()=>dateLabel(rows[0].date)+(last===rows[0].date?'':' – '+dateLabel(last));
      const months=[...new Set(rows.map(r=>r.date.slice(0,7)))];
      const forecast=months.map(m=>[m,bill(beforeDb,p.id,m),bill(after,p.id,m)]);
      const amount=forecast.reduce((n,[,before,updated])=>n+updated.charges-before.charges,0);
      const summary=()=>'<div class="notice"><strong>'+t('Delivery and cooking details')+'</strong><div class="table-wrap"><table class="list-table"><thead><tr><th>'+t('Date / batch')+'</th><th>'+t('Cooking')+'</th><th>'+t('Free')+'</th></tr></thead><tbody>'+rows.map(r=>{
        const before=counters(beforeDb,r.date,r.batch), updated=counters(after,r.date,r.batch);
        return '<tr><td>'+dateLabel(r.date)+' · '+batches[r.batch].time+'</td><td>'+before.confirmed+' → '+updated.confirmed+'</td><td>'+before.free+' → '+updated.free+'</td></tr>';
      }).join('')+'</tbody></table></div>'+forecast.map(([m,prev,next])=>'<p class="notice"><strong>'+t('{0} estimated bill',m)+'</strong> '+money(prev.charges)+' → '+money(next.charges)+' · '+t('Balance')+' '+money(prev.balance)+' → '+money(next.balance)+'</p>').join('')+'</div>';
      const quantities=(format)=>[...new Set(rows.map(r=>format(r.qty,r.qty+qtyDelta)))].join(', ');
      const preview=()=>changePreview(p.name,p.locality,dates(),[
        ['Daily tiffins',quantities((before,after)=>before+' → '+after)],['Estimated bill change',signedMoney(amount)]
      ],t(rows.length===1?'Cooking and deliveries will update for {0} day.':'Cooking and deliveries will update for {0} days.',rows.length));
      const readback=l(amount<0?'{0}, {1}\n{2}: {3} tiffins\nEstimated bill {4} less.':'{0}, {1}\n{2}: {3} tiffins\nEstimated bill {4} more.',p.name,p.locality,dates,()=>quantities((before,after)=>t('{0} to {1}',before,after)),money(Math.abs(amount)));
      return ready(l('Review daily tiffin change'),readback,summary,'',preview);
    } catch(e){return show('Review the change',e.message,{error:true});}
  }
  if(!draft.plan) {
    const options=plans(db(),draft.date,draft.meal,draft.qty,draft.preferred);
    if(!options.length) {
      const slots=Object.keys(batches).filter(k=>batches[k].meal===draft.meal);
      const choices=()=>slots.filter(k=>counters(db(),draft.date,k).free>0).map(k=>button(batches[k].name,'pick-batch','choice outline',k)).concat(draft.meal==='dinner'?[button('Check lunch instead','pick-meal','choice outline','lunch')]:[]);
      return show('No space for this order',l('Try a different date or meal.'),{choices,field:'date',error:true});
    }
    draft.options=options;
    const max=options.at(-1);
    const shortfall=sum(max)<draft.qty;
    const preferred=draft.selected==='partial'?options[0]:options.at(-1);
    if(!shortfall&&(draft.selected || (draft.kind==='order' && options.length===1 && sum(preferred)===draft.qty))){
      draft.plan=preferred;
    } else {
      const spoken=shortfall?l('Only {0} of {1} fit. Choose a smaller hold or change the date.',sum(max),draft.qty):
        l('Up to {0} meals are available: {1}. Which option?',sum(max),()=>max.map(slot=>t('{0} meals at {1}',slot.qty,batches[slot.batch].time)).join(t(' and ')));
      const choices=()=>options.map((plan,i)=>{
        const kind=sum(plan)<draft.qty?'Partial plan':plan.length>1?'Full split':'Full plan';
        const count=sum(plan);
        const label=shortfall?t('Hold {0} of {1} ({2} short)',count,draft.qty,draft.qty-count):t(count<draft.qty?'{0} meals only':'All {0} meals',count);
        return '<button type="button" class="btn choice plan-choice outline" data-act="plan" data-arg="'+i+'" aria-label="'+esc(label+' · '+t(kind))+'"><strong>'+label+'</strong><small>'+plan.map(s=>t('{0} meals at {1}',s.qty,batches[s.batch].time)).join(' · ')+'</small>'+icon('arrow')+'</button>';
      });
      return show('Can you take this order?',spoken,{choices,field:shortfall?'date':''});
    }
  }
  if(!draft.customer)return show('Choose a customer',l('Which customer?'),{customerPrompt:true,...(draft.candidates?.length&&draft.candidates.length<=4?{choices:()=>customerChoices(draft.candidates)}:{field:'customer'})});
  if(draft.customer==='new'&&!draft.newName?.trim())return show('Customer name',l('Enter the customer name.'),{field:'newName'});
  const customer=draft.customer==='new'?draft.newName:person(db(),draft.customer)?.name;
  if(!customer)return show('Choose a customer',l('Select a saved customer or enter a new name.'),{field:'customer'});
  const price=draft.plan.reduce((n,s)=>n+s.qty*batches[s.batch].price,0);
  const windows=draft.plan.map(s=>s.qty+' '+draft.meal+' tiffin '+batches[s.batch].time).join(' aur ');
  const message='Namaste '+customer+'! '+pretty(draft.date)+' ke liye '+windows+' available hain. Total '+money(price)+'. Kya aap ye order confirm karenge?';
  if(draft.generatedMessage!==message){draft.message=message;draft.generatedMessage=message;}
  const reviewedDate=draft.date, reviewedPlan=draft.plan;
  const orderSlots=()=>reviewedPlan.map(s=>t('{0} meals at {1}',s.qty,batches[s.batch].time)).join(' · ');
  const preview=()=>changePreview(customer,person(db(),draft.customer)?.locality||t('One-off'),dateLabel(reviewedDate,true),[
    ['Bill change now',money(0)],['After customer confirms',signedMoney(price)]
  ],orderSlots());
  return ready(l('Review order'),l('{0} · {1}\n{2}\nOrder total {3}.',customer,()=>dateLabel(reviewedDate),orderSlots,money(price)),
    ()=>'<label class="field message-field">'+t('Editable WhatsApp draft')+'<textarea id="whatsapp-draft">'+esc(draft.message)+'</textarea></label>',
    l('Save to hold these meals. No message is sent and the bill stays unchanged until the customer confirms.'),preview);
}
let recognition=null, talking=false, speechToken=0, listenTimer=null, readbackTimer=null, micBlocked=false;
let micAccessChecked=false;
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const transcript=$('#transcript'), heard=$('#heard-text'), mic=$('#mic'), synth=window.speechSynthesis;
const voiceId=voice=>voice.voiceURI||voice.lang+'|'+voice.name;
const voiceLocale=voice=>voice.lang.toLowerCase().replaceAll('_','-');
function rankedVoices(){
  const locale=locales[language()].toLowerCase();
  const score=voice=>{
    const tag=voiceLocale(voice);
    const match=tag===locale?40:tag.split('-')[0]===locale.split('-')[0]?10:0;
    const quality=/enhanced|premium|natural|neural|siri/i.test(voice.name)?8:/google/i.test(voice.name)?5:0;
    return match+quality+(voice.localService?2:0)+(voice.default?1:0);
  };
  return Array.from(synth?.getVoices()??[]).sort((a,b)=>score(b)-score(a));
}
function readbackOptions(){
  const saved=preferences.readbackVoices[language()];
  return '<option value="">'+esc(t('Auto (best available)'))+'</option>'+rankedVoices().map(voice=>
    '<option value="'+esc(voiceId(voice))+'" '+(voiceId(voice)===saved?'selected':'')+'>'+esc(voice.name+' · '+voice.lang)+'</option>').join('');
}
function refreshVoicePicker(){
  const select=$('#readback-voice');
  if(active==='settings'&&select)select.innerHTML=readbackOptions();
}
function shapeReadback(text){
  const currency=t('rupees');
  return text.replace(/₹([\d,]+(?:\.\d+)?)/g,(_,amount)=>amount.replaceAll(',','')+' '+currency)
    .replace(/\s*·\s*/g,', ').replace(/\s*→\s*/g,' '+t(' to ')+' ')
    .replace(/([^.!?।])\n+/g,'$1. ').replace(/\n+/g,' ').trim();
}
function voiceTestStatus(message=''){
  const status=$('#voice-test-status');
  if(active==='settings'&&status)status.textContent=message?t(message):'';
}
function updateSpeechUI(){
  mic.dataset.mode=speechMode;
  $('#main-content').dataset.speechMode=speechMode;
  $('#cancel-request').textContent=t('Cancel');
  $('#heard-label').textContent=t('Heard:');
  $('#heard-submit').setAttribute('aria-label',t('Use edited text'));
  $('#heard-submit').setAttribute('title',t('Use edited text'));
  $('#speech-status').dataset.mode=speechMode;
  $('#speech-status').textContent=speechMode==='idle'&&Recognition?'':t(speechMessage);
  mic.setAttribute('aria-pressed',String(speechMode==='listening'||speechMode==='requesting'));
  const label=t(speechMode==='requesting'?speechMessage:speechMode==='listening'?'Listening… Tap to stop':speechMode==='busy'?'Thinking…':speechMode==='speaking'?'Tap to interrupt':draft?'Speak a reply':'Speak to Suvaak');
  mic.setAttribute('aria-label',label);
  $('#mic .mic-label').textContent=label;
  $('#main-content').dataset.flow=active==='settings'?'idle':draft||dialogue&&!dialogue.saved&&!dialogue.notice||['requesting','listening','busy'].includes(speechMode)?'active':'idle';
}
const setSpeech=(mode,msg)=>{
  speechMode=mode;speechMessage=msg;
  if(mode==='error'&&!/Spoken repl/.test(msg))$('#type-panel').open=true;
  updateSpeechUI();
};
const idle=()=>{speechMode='idle';speechMessage=Recognition?'Mic ready · push to talk':'Speech recognition unavailable · type instead';updateSpeechUI();};
function focusTranscript(){
  $('#type-panel').open=true;
  transcript.focus();
}
function updateHeard(value) {
  if(heard.value!==value)heard.value=value;
  $('#heard-form').hidden=!value;
}
function clearListenTimer(){
  if(listenTimer!==null){clearTimeout(listenTimer);listenTimer=null;}
}
function abortRecognition(){
  clearListenTimer();
  const current=recognition;
  recognition=null;
  try{current?.abort();}catch{}
}
function stopSpeech(){
  abortRecognition();
  speechToken++;
  if(readbackTimer!==null){clearTimeout(readbackTimer);readbackTimer=null;}
  if(talking){talking=false;synth?.cancel();}
  if(active==='settings')voiceTestStatus();
  idle();
}
function say(text,onQuestionEnd=null,testVoice=false) {
  stopSpeech();
  if(!synth || !window.SpeechSynthesisUtterance) {
    setSpeech('error','Spoken replies unavailable · read on screen');
    return;
  }
  const token=++speechToken;
  talking=true;
  const utter=new window.SpeechSynthesisUtterance(shapeReadback(text));
  const locale=locales[language()];
  const voices=rankedVoices();
  const voice=voices.find(v=>voiceId(v)===preferences.readbackVoices[language()])||
    voices.find(v=>voiceLocale(v).split('-')[0]===locale.split('-')[0]);
  if(voice)utter.voice=voice;
  utter.lang=voice?.lang||locale;
  utter.rate=language()==='English'?0.95:0.92;
  utter.pitch=1.03;
  setSpeech('speaking','Speaking…');
  if(testVoice)voiceTestStatus('Playing voice preview…');
  const finish=(error=false)=>{
    if(token!==speechToken||!talking)return;
    talking=false;
    if(readbackTimer!==null){clearTimeout(readbackTimer);readbackTimer=null;}
    if(testVoice){idle();voiceTestStatus(error?'Could not play this voice. Try another.':'');}
    else if(error)setSpeech('error','Spoken reply unavailable · read on screen');
    else {idle();onQuestionEnd?.();}
  };
  utter.onend=()=>finish();
  utter.onerror=()=>finish(true);
  readbackTimer=setTimeout(()=>{
    if(token!==speechToken||!talking)return;
    finish(true);synth.cancel();
  },Math.max(9500,text.length*120));
  try{synth.speak(utter);}catch{finish(true);}
}
async function startSpeech(followUp=false) {
  const automatic=followUp===true;
  if(pending||active==='settings')return;
  if(speechMode==='requesting'){
    if(!automatic)stopSpeech();
    return;
  }
  if(talking)stopSpeech();
  if(globalThis.isSecureContext===false){
    setSpeech('error','Microphone access normally requires a secure HTTPS connection. You can still type.');
    return;
  }
  if(!Recognition){setSpeech('error','Speech recognition unavailable · type instead');focusTranscript();return;}
  if(recognition){try{recognition.stop();}catch{stopSpeech();}return;}
  if(navigator.mediaDevices?.getUserMedia&&!micAccessChecked){
    if(automatic)return;
    const token=++speechToken;
    setSpeech('requesting','Waiting for microphone access… Tap to cancel');
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      // Recognition opens its own input. Release this permission check immediately.
      for(const track of stream.getTracks())track.stop();
      if(token!==speechToken)return;
      micAccessChecked=true;
      micPermission='granted';
    }catch(error){
      if(token!==speechToken)return;
      const blocked=error.name==='NotAllowedError'||error.name==='SecurityError';
      micBlocked=true;
      micPermission=blocked?'denied':'unknown';
      setSpeech('error',blocked?'Microphone access is blocked. Allow it for this site in your browser settings, then tap the mic again.':
        'Could not open the microphone. Check that it is connected and available, then try again.');
      return;
    }
  }
  let current;
  try{current=new Recognition();}catch{
    setSpeech('error','Speech recognition unavailable · type instead');
    return;
  }
  recognition=current;
  let final='',partial='',confidence=null,alternates=[];
  current.lang=locales[language()];
  current.interimResults=true;
  current.continuous=false;
  current.maxAlternatives=3;
  setSpeech('listening','Listening… Tap to stop');
  if(!automatic)$('.voice').scrollIntoView({block:'nearest'});
  current.onresult=event=>{
    if(recognition!==current)return;
    const finished=[], unfinished=[];
    for(const result of Array.from(event.results)){
      if(!result[0])continue;
      if(result.isFinal)finished.push(Array.from(result));
      else unfinished.push(result[0].transcript.trim());
    }
    const segments=finished.map(result=>result[0].transcript.trim());
    const scores=finished.map(result=>result[0].confidence).filter(score=>Number.isFinite(score)&&score>0);
    confidence=scores.length?Math.min(...scores):null;
    final=segments.join(' ').trim();
    partial=unfinished.join(' ').trim();
    alternates=finished.flatMap((result,index)=>result.slice(1).map(alt=>
      segments.map((segment,i)=>i===index?alt.transcript.trim():segment).join(' ')));
    updateHeard([final,partial].filter(Boolean).join(' '));
  };
  const silence=()=>{
    if(partial.trim())setSpeech('error','Partial transcript · edit and review');
    else if(!automatic)setSpeech('error','No speech heard · try again or type');
    else idle();
  };
  current.onerror=event=>{
    if(recognition!==current)return;
    abortRecognition();
    if(event.error==='no-speech'){silence();return;}
    recognitionError(event.error);
  };
  current.onstart=()=>{if(recognition===current)micBlocked=false;};
  current.onend=()=>{
    if(recognition!==current)return;
    recognition=null;clearListenTimer();
    if(final.trim()){idle();void handle(final.trim(),{voice:true,confidence,alternates});}
    else silence();
  };
  if(automatic)listenTimer=setTimeout(()=>{
    if(recognition!==current)return;
    if(final.trim()){const reply=final.trim();abortRecognition();idle();void handle(reply,{voice:true,confidence,alternates});}
    else {abortRecognition();silence();}
  },5000);
  try{current.start();}catch(e){
    abortRecognition();
    recognitionError(e.name==='NotAllowedError'||e.name==='SecurityError'?'not-allowed':'unavailable');
  }
}
function recognitionError(code){
  if(code==='not-allowed'||code==='audio-capture')micAccessChecked=false;
  if(['not-allowed','service-not-allowed','audio-capture'].includes(code))micBlocked=true;
  const messages={
    'not-allowed':'Speech recognition is blocked. Check your browser and device speech settings. In Safari, check that Siri is enabled.',
    'service-not-allowed':'Speech recognition is blocked. Check your browser and device speech settings. In Safari, check that Siri is enabled.',
    'audio-capture':'Could not open the microphone. Check that it is connected and available, then try again.',
    network:'Speech connection dropped · type instead',
    unavailable:'Speech recognition unavailable · type instead'
  };
  setSpeech('error',Object.hasOwn(messages,code)?messages[code]:'Speech recognition failed · try again or type');
}
let parseVersion=0;
function clearDraft(){
  parseVersion++;
  pending=false;draft=null;dialogue=null;dateClarification=[];commandDate=null;queryAfterDate=null;pendingCustomerQuery=null;
  stopSpeech();
}
const newDraft=(kind,values={})=>({kind,customer:null,meal:kind==='revision'?'lunch':null,...values});
const isCommand=kind=>['capacity','revision','order'].includes(kind);
const commandExamples=['How many meals should we prepare today?','Show today’s totals'];
function suggestCommands(){
  announce(l('Check the command'),l('Could you say that another way? Try one of these.'),{
    controls:false,
    choices:()=>commandExamples.map((label,index)=>button(label,'example-command','example-chip outline',index))
  });
}
const isReadQuery=kind=>['report','prep','capacity-query','customer-query','payments-query','orders-query'].includes(kind);
function showKitchenQuery({kind,meal,name,candidates},date){
  const records=db().records.filter(row=>row.date===date);
  const month=date.slice(0,7);
  const period=new Intl.DateTimeFormat(document.documentElement.lang,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));
  let reply;
  if(kind==='customer-query'){
    if(candidates.length!==1){
      const choices=()=>candidates.length?candidates.map(id=>{
        const customer=person(db(),id);
        return customer?button('<span>'+esc(customer.name+' · '+customer.locality)+'</span>','query-customer','choice outline',id):'';
      }):[button('<span>'+esc(t('Add {0} as customer',name))+'</span>','add-query-customer','outline',name)];
      pendingCustomerQuery=candidates.length?{date,candidates}:null;
      announce(l('Customers'),candidates.length?l('More than one customer matches. Choose a customer.'):l('{0} isn’t in your customer list yet.',name),{controls:false,choices});
      return;
    }
    const customer=person(db(),candidates[0]);
    if(!customer)return;
    const meals=records.filter(row=>row.customer===customer.id&&['confirmed','completed'].includes(row.status));
    reply=l('{0} has {1} lunch and {2} dinner tiffins on {3}. {4} bill balance: {5}.',customer.name,
      sum(meals.filter(row=>batches[row.batch].meal==='lunch')),sum(meals.filter(row=>batches[row.batch].meal==='dinner')),
      ()=>dateLabel(date),period,money(bill(db(),customer.id,month).balance));
  }else if(kind==='capacity-query'){
    const free=batch=>Math.max(0,counters(db(),date,batch).free);
    reply=l('For {0}, there’s room for {1} more lunch and {2} more dinner tiffins.',()=>dateLabel(date),free('early')+free('late'),free('dinner'));
  }else if(kind==='orders-query'){
    reply=l('For {0}, {1} orders need review and {2} are waiting for a customer reply.',()=>dateLabel(date),
      orderGroups(records.filter(row=>row.status==='decision')).length,orderGroups(records.filter(row=>row.status==='reserved')).length);
  }else if(kind==='payments-query'){
    const payments=db().payments.filter(payment=>payment.date.startsWith(month)).reduce((total,payment)=>total+payment.amount,0);
    const due=db().customers.reduce((total,customer)=>total+Math.max(0,bill(db(),customer.id,month).balance),0);
    reply=l('For {0}, payments received total {1}. The estimated outstanding amount is {2}.',period,money(payments),money(due));
  }else if(kind==='report'){
    const charges=orderValue(records.filter(row=>['confirmed','completed'].includes(row.status)));
    const payments=db().payments.filter(payment=>payment.date===date).reduce((total,payment)=>total+payment.amount,0);
    reply=l('For {0}, confirmed meals total {1}. You received {2} that day.',()=>dateLabel(date),money(charges),money(payments));
  }else if(meal){
    reply=l('For {0}, there are {1} {2} tiffins to prepare.',()=>dateLabel(date),mealsToPrepare(date,meal),l(meal==='lunch'?'Lunch':'Dinner'));
  }else{
    const lunch=mealsToPrepare(date,'lunch'), dinner=mealsToPrepare(date,'dinner');
    reply=l('For {0}, prepare {1} tiffins in total. That’s {2} lunch and {3} dinner tiffins.',()=>dateLabel(date),lunch+dinner,lunch,dinner);
  }
  if(draft){setSpeech('filled',resolve(reply));return;}
  announce(l('Kitchen update'),reply,{notice:true,controls:false});
}
function fillGuidedReply(raw,parsed,signal,questionable,date){
  if(!draft||draft.ready||(!signal.voice&&!signal.edited))return false;
  const creating=draft.kind==='customer-create';
  const customerName=creating?$('#new-customer-name'):null;
  const customerArea=creating?$('#new-customer-area'):null;
  const areaAnswer=creating&&(/^(?:area|locality|location|एरिया|इलाका|लोकेशन)(?:\s|:)/iu.test(raw)||
    document.activeElement===customerArea||(Boolean(customerName?.value)&&!/\b(?:name|naam)\b|नाम/iu.test(raw)));
  const field=creating?(areaAnswer?'locality':'name'):dialogue?.field;
  const slot=field==='newName'?'name':field;
  if(parsed.kind&&!(slot==='qty'&&parsed.kind==='order'&&!parsed.date&&!parsed.meal))return false;
  const value=bindActiveSlot(raw,parsed,slot);
  if(value===null||questionable)return false;
  if(slot==='qty'&&(signal.alternates||[]).some(text=>{
    const other=bindActiveSlot(text,parseLocal(text,activeCustomers(),date),slot);
    return other!==null&&other!==value;
  }))return false;
  if(slot==='date'&&(value<date||draft.dateOptions?.length&&!draft.dateOptions.includes(value)))return false;
  const input=creating?(areaAnswer?customerArea:customerName):$('#assistant [data-field="'+field+'"]');
  draft[field]=value;
  if(!creating){draft.plan=null;draft.selected=null;if(slot==='date')draft.dateOptions=null;}
  if(input){
    input.value=String(value);
    input.focus({preventScroll:true});
    setSpeech('filled','Field filled. Check it and continue.');
  }else refresh(false);
  return true;
}
async function handle(raw,signal={}) {
  if(!raw.trim())return;
  lastInput=raw;
  const date=today();
  const command=trimSpeechOpening(raw);
  const special=whatsappIntent(command);
  if(special&&!pending){
    clearDraft();
    if(special.kind==='announcement')showAnnouncement(special,date);
    else {draft={kind:'reminders',month:lastClosedMonth(date)};showReminders();}
    return;
  }
  let p=parseLocal(command,activeCustomers(),date);
  const questionable=signal.voice && signal.confidence!==null && signal.confidence!==undefined && signal.confidence>0 && signal.confidence<0.55;
  if(p.kind==='cancel'){clearDraft();announce(l('Draft discarded'),l('Your change was cancelled.'),{controls:false,notice:true,speak:false});return;}
  if(p.kind==='undo'&&!questionable){await commit({kind:'undo'});return;}
  if(p.kind==='replay'){if(lastReply)say(lastReply);return;}
  if(p.kind==='confirm'){
    if(signal.voice && !questionable && draft?.ready && !pending)await confirm();
    else if(draft?.ready)setSpeech('error',questionable?'Confirmation unclear · repeat or tap Confirm':'Tap Confirm or speak during the confirmation prompt');
    else setSpeech('error','Nothing to confirm');
    return;
  }
  if(pending)return;
  if(p.kind==='saved-order-cancel'){
    const message='Open Orders to review a saved order.';
    if(draft)setSpeech('notice',message);
    else announce(l('Review orders'),l(message),{controls:false,extraAction:()=>button('Orders','open-saved-orders','outline',p.date||'')});
    return;
  }
  if(p.kind==='subscription-pause'||p.kind==='subscription-resume'){
    setSpeech('notice','Pausing or resuming subscriptions by voice is not available yet.');
    return;
  }
  if(p.kind==='payment-record'){
    const conflictingAmount=(signal.alternates||[]).some(alternate=>{
      const other=parseLocal(alternate,activeCustomers(),date);
      return other.kind==='payment-record'&&other.amount!==null&&other.amount!==p.amount;
    });
    beginVoicePayment(p,questionable||conflictingAmount?null:p.amount,date);
    return;
  }
  if(draft?.kind==='payment-customer'&&!p.kind&&!p.negated&&!questionable){
    const matches=p.candidates.filter(id=>draft.candidates.includes(id));
    if(matches.length===1){choosePaymentCustomer(matches[0]);return;}
  }
  if(draft?.kind==='payment'&&!draft.ready&&!p.kind&&(signal.voice||signal.edited)){
    const amount=bindActiveSlot(command,p,'payment-amount');
    if(amount!==null){
      const conflicting=(signal.alternates||[]).some(text=>{
        const other=bindActiveSlot(text,p,'payment-amount');
        return other!==null&&other!==amount;
      });
      if(!questionable&&!conflicting){
        draft.amount=amount;
        $('#payment-amount').value=String(amount);
        setSpeech('filled','Field filled. Check it and continue.');
      }else setSpeech('notice','Listen again or type the amount.');
      return;
    }
  }
  if(p.kind==='customer-add'){beginCustomer(p.name);return;}
  if(p.kind==='customer-delete'){
    clearDraft();
    if(p.candidates.length===1){reviewCustomerDeletion(p.candidates[0]);return;}
    const choices=()=>p.candidates.map(id=>{
      const customer=person(db(),id);
      return customer?button('<span>'+esc(customer.name+' · '+customer.locality)+'</span>','customer-delete','outline',id):'';
    });
    const prompt=p.candidates.length?l('More than one customer matches. Choose a customer.'):
      p.name?l('{0} isn’t in your customer list yet.',p.name):l('Say “Delete customer” followed by their name.');
    announce(l('Delete customer'),prompt,{controls:false,choices});
    return;
  }
  if(fillGuidedReply(command,p,signal,questionable,date))return;
  if(p.kind==='read-unknown'){
    if(!draft)suggestCommands();
    return;
  }
  if(draft&&isReadQuery(p.kind)){
    if(!p.dateConflict&&(p.kind!=='customer-query'||p.candidates.length===1))showKitchenQuery(p,p.date||date);
    return;
  }
  if(draft && ['delivery','payment','payment-customer','whatsapp-draft','whatsapp-import','reminders','customer-phone','customer-create','customer-delete'].includes(draft.kind))return;
  if(draft?.ready && ['decision','status'].includes(draft.kind))return;
  if(p.negated){
    if(!draft){dateClarification=[];queryAfterDate=null;suggestCommands();}
    else setSpeech('error','Speech recognition failed · try again or type');
    return;
  }
  if(!draft&&dateClarification.length&&p.date&&(!p.kind||p.kind==='capacity')&&!p.qty&&!p.meal){
    selectStandaloneDate(p.date);return;
  }
  if(!draft&&commandDate&&!p.date&&!p.dateConflict)p={...p,date:commandDate};
  if(isReadQuery(p.kind)){
    if(draft)return;
    if(p.dateConflict){
      queryAfterDate=p;askStandaloneDate(p.dateOptions);
    }else{
      dateClarification=[];queryAfterDate=null;commandDate=null;
      showKitchenQuery(p,p.date||date);
    }
    return;
  }
  if(draft&&!draft.ready&&document.querySelector('[data-field]'))pullFields();
  const prior=draft?.ready;
  let parsed=p;
  if(!canUseLocal(p,draft)&&!isLocalOnly()){
    const request=++parseVersion;
    pending=true;
    setSpeech('busy','Thinking…');
    const context={date,customers:activeCustomers().map(({id,name,locality})=>({id,name,locality})),
      pending:draft?{kind:draft.kind,date:draft.date,meal:draft.meal,qty:draft.qty,scope:draft.scope}:null};
    parsed=await interpret(command,p,context);
    if(request!==parseVersion)return;
    pending=false;
  }
  idle();
  const customerReply=dialogue?.customerPrompt&&!p.kind&&!p.correction&&(parsed.candidates.length>0||p.explicitCustomer);
  const mayReplace=!customerReply&&isCommand(parsed.kind);
  const isNew=!draft || (mayReplace&&!parsed.correction && (prior||draft.kind!==parsed.kind));
  if(isNew && !isCommand(parsed.kind)) {
    if(parsed.dateConflict){
      queryAfterDate=null;askStandaloneDate(parsed.dateOptions);return;
    }
    if(parsed.scopeConflict){announce(l('How often?'),l('One day or every day until month-end?'));return;}
    suggestCommands();return;
  }
  if(isNew){draft=newDraft(parsed.kind);dateClarification=[];commandDate=null;queryAfterDate=null;}
  const d=draft;
  d.ready=false;
  if(parsed.dateConflict){d.date=null;d.dateOptions=parsed.dateOptions;d.plan=null;d.selected=null;}
  if(parsed.mealConflict){d.meal=null;d.plan=null;d.selected=null;}
  if(parsed.scopeConflict){d.scope=null;d.scopeConflict=true;}
  const alternativeQuantity=(signal.alternates||[]).some(s=>{
    const quantity=parseLocal(s,activeCustomers(),date).qty;
    return quantity!==null && p.qty!==null && quantity!==p.qty;
  });
  if(!customerReply&&(parsed.unsureQty||((questionable||alternativeQuantity)&&(parsed.qty||isNew)))){
    d.qty=null;d.plan=null;d.selected=null;
  }
  for(const key of ['date','meal','qty','scope','direction','preferred']){
    if(key==='qty' && (customerReply||parsed.unsureQty||questionable||alternativeQuantity))continue;
    if(key==='scope' && parsed.select)continue;
    if(parsed[key]!==null && parsed[key]!==undefined && parsed[key]!==d[key]){
      d[key]=parsed[key];
      if(key==='date')d.dateOptions=null;
      if(['date','meal','qty','preferred'].includes(key)){
        d.plan=null;d.selected=null;
        if(key==='meal'&&!parsed.preferred)d.preferred=null;
      }
    }
  }
  if(parsed.select && d.kind!=='revision'){d.selected=parsed.select;d.plan=null;d.preferred=null;}
  if((!parsed.correction||isNew)&&parsed.candidates.length){
    d.candidates=parsed.candidates.filter(id=>d.kind!=='revision'||person(db(),id)?.end);
    if(d.candidates.length===1)d.customer=d.candidates[0];
    else if(!d.customer||!d.candidates.includes(d.customer))d.customer=null;
  }else if(!parsed.unmatchedLocality && d.kind!=='revision' && !d.customer && (parsed.explicitCustomer ||
    (d.plan && !parsed.kind&&!parsed.correction&&!parsed.qty&&!parsed.date&&!parsed.meal&&/^[\p{L} .'-]{2,52}$/u.test(raw)))) {
    d.customer='new';d.newName=parsed.explicitCustomer||command;
  }
  refresh();
}
function askStandaloneDate(dates){
  dateClarification=dates;commandDate=null;
  announce(l('Delivery date'),dateQuestion(dates),{choices:()=>dates.map(day=>button(dateLabel(day,true),'standalone-date','choice outline',day)),controls:false,followUp:true});
}
function selectStandaloneDate(date){
  if(queryAfterDate){
    const query=queryAfterDate;
    queryAfterDate=null;dateClarification=[];
    showKitchenQuery(query,date);
    return;
  }
  commandDate=date;dateClarification=[];
  announce(l('Delivery date'),l('What should I do for {0}?',()=>dateLabel(date,true)),{controls:false,followUp:true});
}
function writeAction(action){
  const run=()=>transact(action);
  return navigator.locks?navigator.locks.request('chalao-workspace-write',run):run();
}
async function commit(action) {
  try{
    state=await writeAction(action);
    clearDraft();
    if(action.kind==='order'||action.kind==='revision'){
      customDate='';
      if(action.date===today())active='today';
      else if(action.date===addDays(today(),1))active='tomorrow';
      else {active='tomorrow';customDate=action.date;}
    }
    if(action.kind==='whatsapp-draft'||action.kind==='whatsapp-import'){
      whatsappExpanded=true;
      if(active==='home'){active=homeDay;customDate='';}
      if(action.kind==='whatsapp-import'){
        pasted='';
        const dates=new Set(action.items.map(item=>item.date));
        if(dates.size===1){
          const [date]=dates;
          active=date===today()?'today':'tomorrow';
          customDate=date===today()||date===addDays(today(),1)?'':date;
        }
      }
    }
    render();
    const text=action.kind==='undo'?'Last change undone. Linked records restored.':
      action.kind==='order'?'Meals held while waiting for the customer’s reply.':
      action.kind==='revision'?'Daily tiffins, cooking, deliveries and bill estimate updated.':
      action.kind==='delivery'?'Delivery marked complete.':
      action.kind==='payment'?'Payment recorded. The unpaid amount has been updated.':
      action.kind==='whatsapp-draft'?'Choose the group in WhatsApp to send.':
      action.kind==='whatsapp-import'?'WhatsApp replies applied':
      action.kind==='customer-create'?'Customer added.':
      action.kind==='customer-delete'?'Customer deleted.':
      action.kind==='customer-phone'?'Customer number updated.':
      action.status==='confirmed'?'Order confirmed. Cooking counts and bill updated.':'Order closed. Any reserved capacity is available again.';
    const title=action.kind==='undo'?'Change undone':action.kind==='whatsapp-draft'?'WhatsApp opened':'Saved';
    const savedDraftId=action.kind==='whatsapp-draft'?db().whatsappDrafts[0].id:null;
    const extraAction=action.kind==='whatsapp-draft'?()=>{
      const entry=db().whatsappDrafts?.find(item=>item.id===savedDraftId);
      return entry?externalButton('Open WhatsApp',whatsappLink(entry.message),'whatsapp-open',entry.id)+button('Copy','whatsapp-copy-history','outline',entry.id)+whatsappFeedback():'';
    }:'';
    announce(l(title),l(text),{saved:true,controls:false,extraAction,speak:!['delivery','payment','customer-phone'].includes(action.kind)});
  }catch(e){
    state=readKitchen();
    if(draft){draft.ready=false;draft.plan=null;draft.selected=null;}
    dialogue=null;
    render();
    if(e.code==='STALE_REVIEW'&&draft){
      announce(l('Review before saving'),l(e.message),{error:true,speak:false,controls:false,extraAction:()=>button('Review again','review-again','primary')});
      return;
    }
    if(draft?.kind==='payment'){renderPayment(e.message);return;}
    if(draft?.kind==='whatsapp-import'){showImportReview(e.message);return;}
    if(draft?.kind==='whatsapp-draft'){renderAnnouncement(e.message);return;}
    if(draft?.kind==='customer-create'){beginCustomer(draft.name,e.message);return;}
    if(draft?.kind==='customer-phone'){showCustomerPhone(person(db(),draft.customer),e.message);return;}
    announce(l('Review before saving'),e.message,{error:true,choices:[]});
  }
}
async function confirm(openWhatsApp=false) {
  if(!draft?.ready||pending)return;
  let action;
  if(draft.kind==='whatsapp-draft'){
    if(!openWhatsApp){setSpeech('error','Review the message, then open WhatsApp to choose your group and send.');return;}
    const message=draft.message.trim();
    if(!message||message.length>2000){renderAnnouncement('Enter a WhatsApp draft of up to 2,000 characters.');return;}
    window.open(whatsappLink(message),'_blank','noopener,noreferrer');
    action={kind:draft.kind,message,opened:true};
  }else if(draft.kind==='whatsapp-import'){
    const items=draft.rows.filter(row=>row.kind&&draft.selectedKeys.has(row.key))
      .map(({key,kind,customer,date,meal,qty,group})=>({key,kind,customer,date,meal,qty,group}));
    if(!items.length){renderImport('Select at least one reply.');return;}
    action={kind:draft.kind,expected:draft.expected,items};
  }else{
    if($('#whatsapp-draft'))draft.message=$('#whatsapp-draft').value;
    action={...draft,kind:['revision','status','delivery','payment','customer-create','customer-delete'].includes(draft.kind)?draft.kind:'order'};
  }
  stopSpeech();
  draft.ready=false;
  renderAssistant();
  await commit(action);
}
function decisionRows(row){
  return row.group?db().records.filter(item=>item.group===row.group&&item.status==='decision'):[row];
}
const decisionText=rows=>person(db(),rows[0].customer).name+' · '+orderSlotsLabel(rows)+' · '+dateLabel(rows[0].date)+' · '+money(orderValue(rows))+'.';
function reviewDecision(id) {
  const row=db().records.find(r=>r.id===id);
  if(!row||row.status!=='decision'||row.date<today()){unavailableReview();return;}
  const rows=decisionRows(row);
  draft={kind:'decision',id,expected:state.version};
  announce(l('Review incoming order'),()=>decisionText(rows),
    {speak:false,choices:()=>[button('Approve order','decision','primary','confirmed'),button('Decline order','decision','outline','declined')]});
}
function reviewDelivery(id) {
  const row=db().records.find(r=>r.id===id);
  if(!row||row.status!=='confirmed'||row.qty<=0||row.date>today()){unavailableReview();return;}
  clearDraft();
  draft={kind:'delivery',id,expected:state.version,ready:true};
  announce(l('Mark delivery complete?'),()=>person(db(),row.customer).name+' · '+t('{0} meals at {1}',row.qty,batches[row.batch].time)+' · '+dateLabel(row.date)+'.',
    {speak:false,controls:false});
  $('#assistant [data-act="confirm"]')?.focus({preventScroll:true});
}
function beginVoicePayment(parsed,amount,base){
  clearDraft();
  const date=parsed.dateConflict?'':parsed.date||base;
  const month=(date||base).slice(0,7);
  const candidates=parsed.candidates.length?parsed.candidates:activeCustomers().map(customer=>customer.id);
  if(!candidates.length){announce(l('Record payment'),l('No customers yet'),{controls:false});return;}
  draft={kind:'payment-customer',candidates,date,month,amount};
  if(parsed.candidates.length===1){choosePaymentCustomer(candidates[0]);return;}
  const sharmas=parsed.candidates.length===2&&candidates.every(id=>person(db(),id)?.name.endsWith(' Sharma'));
  const choices=()=>candidates.map(id=>{
    const customer=person(db(),id);
    return customer&&!customer.deleted?button('<strong>'+esc(customer.name)+'</strong><small>'+esc(customer.locality)+'</small>',
      'pick-payment-customer','choice outline',id):'';
  });
  announce(l('Record payment'),()=>[amount?money(amount):'',t(sharmas?'Which Sharma ji?':'Which customer?')].filter(Boolean).join(' · '),
    {controls:false,choices,followUp:true});
}
function choosePaymentCustomer(id){
  if(draft?.kind!=='payment-customer'||!draft.candidates.includes(id)||!activeCustomers().some(customer=>customer.id===id))return;
  const {date,month,amount}=draft;
  draft={kind:'payment',customer:id,date,month,amount};
  if(date&&amount!==null)reviewPayment(true);else renderPayment();
}
function renderPayment(error='') {
  const customer=person(db(),draft.customer);
  const balance=bill(db(),customer.id,draft.month).balance;
  announce(l('Record payment'),()=>customer.name+' · '+t('{0} unpaid for {1}',money(Math.max(0,balance)),draft.month)+'.'+(error?' '+error:''),
    {speak:false,error:Boolean(error),controls:false,summary:()=>'<div class="field-grid">'+
      '<label class="field"> '+t('Received amount (₹)')+'<input id="payment-amount" type="number" inputmode="numeric" min="1" step="1" value="'+esc(draft.amount)+'"></label>'+
      '<label class="field"> '+t('Payment date')+'<input id="payment-date" type="date" min="'+draft.month+'-01" max="'+today()+'" value="'+esc(draft.date)+'"></label>'+
      '</div><div class="actions">'+button('Review payment','review-payment','primary')+'</div>'});
  $('#payment-amount')?.focus({preventScroll:true});
}
function reviewPayment(fromDraft=false) {
  if(!fromDraft){
    draft.amount=$('#payment-amount').valueAsNumber;
    draft.date=$('#payment-date').value;
  }
  try {
    if(!draft.date.startsWith(draft.month+'-')) throw Error('Choose a payment date within the selected billing month.');
    apply(db(),draft);
    const customer=person(db(),draft.customer);
    const before=bill(db(),customer.id,draft.month).balance;
    draft.expected=state.version;
    draft.ready=true;
    announce(l('Confirm payment'),l('{0} received from {1} on {2}. Unpaid amount: {3} → {4}.',money(draft.amount),customer.name,()=>dateLabel(draft.date),money(before),money(before-draft.amount)),
      {speak:false,controls:false});
    $('#assistant [data-act="confirm"]')?.focus({preventScroll:true});
  }catch(e){renderPayment(e.message);}
}
function unavailableReview(){
  clearDraft();
  announce(l('Review before saving'),l('This order is no longer available to review.'),{error:true,speak:false,controls:false});
}
function beginCustomer(name='',error='',locality=''){
  clearDraft();
  draft={kind:'customer-create',name:name.trim(),locality};
  if(draft.name&&draft.name.length<=60&&!error){showCustomerReview();return;}
  announce(l('Add customer'),l(error||'Enter a customer name.'),{speak:false,error:Boolean(error),controls:false,
    summary:()=>'<label class="field">'+t('Customer name')+'<input id="new-customer-name" autocomplete="name" maxlength="60" required aria-describedby="customer-name-help"'+(error?' aria-invalid="true"':'')+' value="'+esc(draft.name)+'"></label>'+
      '<p id="customer-name-help" class="fine"'+(error?' role="alert"':'')+'>'+t('Enter a customer name.')+'</p>'+
      '<label class="field">'+t('Location or area')+' <span class="fine">'+t('Optional')+'</span><input id="new-customer-area" maxlength="60" value="'+esc(draft.locality)+'"></label>'+
      '<div class="actions">'+button('Review customer','review-new-customer','primary')+'</div>'});
  $('#new-customer-name')?.focus({preventScroll:true});
}
function prepareCustomer(){
  if(draft?.kind!=='customer-create')return;
  const name=$('#new-customer-name').value.trim();
  const locality=$('#new-customer-area').value.trim();
  if(!name||name.length>60){beginCustomer(name,'Enter a customer name.',locality);return;}
  draft.name=name;
  draft.locality=locality;
  showCustomerReview();
}
function showCustomerReview(){
  ready(l('Review customer'),draft.locality?draft.name+' · '+draft.locality:draft.name,'','','',{controls:false});
}
function reviewCustomerDeletion(id){
  const customer=person(db(),id);
  if(!customer||customer.deleted)return;
  clearDraft();
  draft={kind:'customer-delete',customer:id};
  ready(l('Delete {0}?',customer.name),()=>customer.locality+' · '+t('Existing orders and payments will stay in your records.'),'','','',
    {primary:'Delete customer',controls:false});
}
function reviewAgain(){
  if(!draft)return;
  if(draft.kind==='status')return reviewDecision(draft.reviewId||draft.id);
  if(draft.kind==='delivery')return reviewDelivery(draft.id);
  if(draft.kind==='payment')return person(db(),draft.customer)?reviewPayment(true):unavailableReview();
  if(draft.kind==='customer-create')return beginCustomer(draft.name,'',draft.locality);
  if(draft.kind==='customer-delete')return reviewCustomerDeletion(draft.customer);
  if(draft.kind==='whatsapp-import')return showImportReview();
  if(draft.kind==='whatsapp-draft')return renderAnnouncement();
  if(draft.kind==='customer-phone')return person(db(),draft.customer)?showCustomerPhone(person(db(),draft.customer)):unavailableReview();
  refresh(false);
}
async function share(group) {
  const text=db().records.find(r=>r.group===group)?.message;
  if(!text)return;
  try{
    if(navigator.share)await navigator.share({text});
    else if(navigator.clipboard)await navigator.clipboard.writeText(text);
    else throw Error();
    if(!navigator.share)announce(l('Draft copied'),l('Paste the draft into WhatsApp when ready.'),{speak:false,controls:false,notice:true});
  }catch(e){
    if(e.name!=='AbortError')announce(l('Share draft'),l('Copy this draft into WhatsApp.'),{speak:false,controls:false,summary:()=>'<textarea aria-label="'+t('Editable WhatsApp draft')+'">'+esc(text)+'</textarea>'});
  }
}
function showAnnouncement(intent,date){
  const formatted=announcementDraft(intent,language(),preferences.kitchenName,date);
  draft={kind:'whatsapp-draft',message:formatted.message,announcement:intent.type,meta:formatted};
  renderAnnouncement();
}
function announcementNotes(meta){
  return [
    meta.date?t('Date mentioned: {0}.',dateLabel(meta.date,true)):'',
    meta.ambiguous?t('Check the dates in this message.'):'',
    meta.cutoff?t('Reply by {0}.',meta.cutoff):''
  ].filter(Boolean).join(' ');
}
function renderAnnouncement(error=''){
  const preview=()=>'<p id="announcement-notes" class="fine">'+esc(announcementNotes(draft.meta))+'</p>'+
    '<label class="field whatsapp-field">'+t('Announcement message')+'<textarea id="announcement-message" maxlength="2000" rows="6">'+esc(draft.message)+'</textarea></label>'+whatsappFeedback();
  const instruction=l('Review the message, then open WhatsApp to choose your group and send.');
  ready(l('Send this message?'),instruction,'',error?l(error):instruction,preview,
    {primary:'Yes, open WhatsApp',error:Boolean(error),speak:!error,controls:false,extraAction:()=>button('Copy','whatsapp-copy-draft','outline')});
}
function showImportReview(error=''){
  const prior=draft?.kind==='whatsapp-import'?draft.selectedKeys:null;
  whatsappExpanded=true;
  const base=today();
  const date=importDate||selectedDate();
  try{
    const rows=parseWhatsAppThread(pasted,db(),base,date);
    if(!rows.length){
      render();announce(l('Review replies'),l('Add at least one reply to review.'),{controls:false,error:true,speak:false,extraAction:()=>button('Edit excerpt','edit-import','outline')});return;
    }
    const selectedKeys=new Set(rows.filter(row=>row.kind&&(!prior||prior.has(row.key))).map(row=>row.key));
    draft={kind:'whatsapp-import',rows,selectedKeys};
    renderImport(error);
  }catch(e){
    clearDraft();render();announce(l('Review replies'),l(e.message),{controls:false,error:true,speak:false,extraAction:()=>button('Edit excerpt','edit-import','outline')});
  }
}
function renderImport(error=''){
  const hasProposals=draft.rows.some(row=>row.kind);
  const rows=()=>'<ul class="whatsapp-replies">'+draft.rows.map((row,index)=>{
    const fields=[row.customer?person(db(),row.customer)?.name:row.sender,row.date?dateLabel(row.date,true):'',row.meal?t(row.meal==='lunch'?'Lunch':'Dinner'):'',row.qty?row.qty+' '+t('meals'):''].filter(Boolean);
    const title=row.kind?t(row.kind==='accept'?'Confirm held order':'Add pending order'):t('Needs review');
    const rowTitle='<strong>'+esc(title)+'</strong>';
    const select=row.kind?'<label class="reply-choice"><input type="checkbox" data-import-key="'+row.key+'" aria-describedby="reply-'+index+'" '+(draft.selectedKeys.has(row.key)?'checked':'')+'>'+rowTitle+'</label>':rowTitle;
    return '<li class="whatsapp-reply">'+select+'<div id="reply-'+index+'"><p class="whatsapp-source">'+esc(row.source)+'</p>'+
      (fields.length?'<p>'+esc(fields.join(' · '))+'</p>':'')+(row.reason?'<p class="whatsapp-review-note">'+esc(t(row.reason))+'</p>':'')+'</div></li>';
  }).join('')+'</ul>';
  const options={speak:false,controls:false,error:Boolean(error),extraAction:()=>button('Edit excerpt','edit-import','outline')};
  if(hasProposals){
    const preview=()=>'<p class="fine">'+t('Select the replies you want to apply.')+'</p>'+rows();
    ready(l('Review replies'),l('Select the replies you want to apply.'),'',error?l(error):'',preview,{...options,primary:'Apply selected replies'});
  }else announce(l('Review replies'),l('No replies are ready. Check the lines below.'),{...options,summary:rows,note:error?l(error):''});
}
function showReminders(error=''){
  const month=draft.month;
  const period=()=>new Intl.DateTimeFormat(language()==='Hindi'?'hi-IN':'en-IN',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));
  const entries=()=>unpaidForClosedMonth(db(),month,today());
  const summary=()=>{
    const list=entries();
    const selected=list.find(row=>row.customer.id===draft.recipient);
    const monthField='<label class="field whatsapp-field">'+t('Closed billing month')+'<input id="reminder-month" type="month" max="'+lastClosedMonth(today())+'" value="'+esc(month)+'"></label>';
    if(draft.numberFor)return phoneField(person(db(),draft.numberFor));
    if(!list.length)return monthField+'<p class="empty whatsapp-field">'+t('No unpaid bills for this month.')+'</p>';
    if(!selected)return monthField+'<ul class="whatsapp-people">'+list.map(({customer,balance})=>
      '<li>'+button('<strong>'+esc(customer.name)+'</strong><small>'+esc(period()+' · '+money(balance))+'</small>','review-reminder','choice outline',customer.id)+'</li>'
    ).join('')+'</ul>';
    const {customer,balance}=selected;
    const message=reminderMessage(customer,balance,month,language(),preferences.kitchenName);
    const link=customer.phone?whatsappLink(message,'+'+customer.phone):null;
    return '<div class="confirmation-preview"><p><strong>'+esc(customer.name)+'</strong> · '+esc(customer.locality)+'</p>'+
      '<p>'+esc(period()+' · '+money(balance)+(link?' · +'+customer.phone:''))+'</p></div>'+
      '<label class="field whatsapp-field">'+t('Reminder message')+'<textarea id="reminder-message" readonly rows="5">'+esc(message)+'</textarea></label>'+
      '<div class="actions">'+(link?externalButton('Open reminder',link,'reminder-open'):button('Add number','customer-phone','primary',customer.id))+
      button('Copy reminder','whatsapp-copy-reminder','outline')+button('Back','reminder-list','subtle')+'</div>'+whatsappFeedback();
  };
  const heading=draft.numberFor?'WhatsApp phone number':'Payment reminders';
  const message=()=>draft.numberFor?person(db(),draft.numberFor)?.name??'':draft.recipient?period():t('Choose a customer to preview their reminder.');
  announce(l(heading),message,{speak:false,controls:false,summary,error:Boolean(error),note:error?l(error):''});
}
function phoneField(customer){
  return '<label class="field whatsapp-field">'+t('WhatsApp phone number')+'<input id="customer-whatsapp-phone" type="tel" autocomplete="tel" placeholder="+91" maxlength="30" value="'+esc(customer.phone?'+'+customer.phone:'')+'"></label>'+
    '<div class="actions">'+button('Save number','save-customer-phone','primary')+(draft.kind==='reminders'?button('Back','reminder-phone-back','outline'):'')+'</div>';
}
function showCustomerPhone(customer,error=''){
  if(draft?.kind==='reminders'){draft.numberFor=customer.id;showReminders(error);}
  else{
    draft={kind:'customer-phone',customer:customer.id};
    announce(l('WhatsApp phone number'),customer.name,{speak:false,controls:false,error:Boolean(error),note:error?l(error):'',summary:()=>phoneField(customer)});
  }
  $('#customer-whatsapp-phone')?.focus({preventScroll:true});
}
async function saveCustomerPhone(trigger){
  const editing=draft;
  const forReminder=draft?.kind==='reminders';
  const customer=person(db(),forReminder?draft.numberFor:draft?.customer);
  const input=$('#customer-whatsapp-phone');
  if(!customer||!input)return;
  const action={kind:'customer-phone',customer:customer.id,phone:input.value,expected:state.version};
  trigger.disabled=true;
  try{
    if(!forReminder){await commit(action);return;}
    state=await writeAction(action);
    if(draft===editing){draft.numberFor=null;showReminders();}
    else render();
  }catch(e){if(draft===editing)showCustomerPhone(customer,e.message);}
  finally{trigger.disabled=false;}
}
async function copyWhatsApp(message,target){
  if(!message)return;
  const feedback=$('#assistant .whatsapp-feedback')||$('#view .whatsapp-feedback');
  try{
    if(!navigator.clipboard?.writeText)throw Error();
    await navigator.clipboard.writeText(message);
    if(feedback)feedback.textContent=t('Copied');
  }catch{
    const input=target?$(target):null;
    input?.focus();input?.select();
    if(feedback)feedback.textContent=t('Select and copy the message manually.');
  }
}
let customDate='';
$('#command').addEventListener('submit',e=>{e.preventDefault();stopSpeech();$('#type-panel').open=false;handle(transcript.value);});
heard.addEventListener('input',()=>{if(recognition||talking||speechMode==='requesting')stopSpeech();});
$('#heard-form').addEventListener('submit',e=>{e.preventDefault();stopSpeech();handle(heard.value,{edited:true});});
$('#view').addEventListener('input',e=>{
  if(e.target.id==='inbox-message')pasted=e.target.value;
  if(active==='settings'&&['kitchenName','ownerName','area'].includes(e.target.name))profileDraft[e.target.name]=e.target.value;
  if(e.target.id==='customer-search'){customerQuery=e.target.value;const people=customerMatches();$('#customer-count').textContent=t('{0} customers',people.length);$('#customer-list').innerHTML=customerList(people);}
});
$('#assistant').addEventListener('input',e=>{
  if(e.target.id!=='announcement-message'||draft?.kind!=='whatsapp-draft')return;
  draft.message=e.target.value;
  draft.meta=announcementDraft({type:draft.announcement,message:draft.message},language(),preferences.kitchenName,today());
  $('#announcement-notes').textContent=announcementNotes(draft.meta);
});
$('#view').addEventListener('toggle',e=>{
  if(e.target.id==='profile-details')profileExpanded=e.target.open;
  if(e.target.id==='whatsapp-panel'&&e.target.isConnected)whatsappExpanded=e.target.open;
},true);
$('#view').addEventListener('submit',e=>{
  if(e.target.id!=='profile-form'||active!=='settings')return;
  e.preventDefault();
  const patch={kitchenName:trimProfile($('#profile-kitchen').value),ownerName:trimProfile($('#profile-owner').value),area:trimProfile($('#profile-area').value)};
  if(!patch.kitchenName){profileExpanded=true;settingsNotice='Enter a kitchen name.';settingsError=true;render();$('#profile-kitchen').focus();return;}
  if(savePreferences(patch)){profileDraft={...patch};profileExpanded=false;settingsNotice='Profile saved.';}
  render();$('#profile-details > summary')?.focus({preventScroll:true});
});
document.addEventListener('change',e=>{
  if(e.target.id==='readback-voice'&&active==='settings'){
    stopSpeech();
    const selected=e.target.value;
    if(!selected||rankedVoices().some(voice=>voiceId(voice)===selected)){
      savePreferences({readbackVoices:{...preferences.readbackVoices,[language()]:selected}});
      render();$('#readback-voice')?.focus({preventScroll:true});
    }
    return;
  }
  if(e.target.id==='whatsapp-import-date'){importDate=validDate(e.target.value)?e.target.value:'';return;}
  if(e.target.id==='reminder-month'&&draft?.kind==='reminders'){
    const month=e.target.value;
    if(!validDate(month+'-01')||month>lastClosedMonth(today())){showReminders('Choose a closed billing month.');return;}
    draft.month=month;draft.recipient=null;showReminders();return;
  }
  if(e.target.dataset?.importKey&&draft?.kind==='whatsapp-import'){
    const key=e.target.dataset.importKey;
    if(e.target.checked)draft.selectedKeys.add(key);else draft.selectedKeys.delete(key);
    return;
  }
  if(e.target.id==='language'||e.target.id==='profile-language'){
    stopSpeech();
    if(draft&&!draft.ready)pullFields();
    if(draft&&$('#whatsapp-draft'))draft.message=$('#whatsapp-draft').value;
    if(draft?.kind==='payment'&&!draft.ready&&$('#payment-amount')){draft.amount=$('#payment-amount').value;draft.date=$('#payment-date').value;}
    const next=e.target.value||$(e.target.id==='profile-language'?'#profile-language':'#language').value;
    if(['English','Hinglish','Hindi'].includes(next))savePreferences({language:next});
    render();if(dialogue)lastReply=resolve(dialogue.text);
    if(e.target.id==='profile-language')$('#profile-language')?.focus({preventScroll:true});
    return;
  }
  if(e.target.id==='bill-month'){stopSpeech();billMonth=e.target.value.match(/^\d{4}-\d{2}$/)?.[0]||'';render();}
  if(e.target.id==='work-date'&&validDate(e.target.value)){stopSpeech();customDate=e.target.value;render();}
  if(e.target.dataset.field==='customer'&&draft){pullFields();refresh(false);}
});
mic.addEventListener('click',startSpeech);
synth?.addEventListener?.('voiceschanged',refreshVoicePicker);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();});
window.addEventListener('pagehide',stopSpeech);
window.addEventListener('storage',e=>{
  if(e.key===workspaceKey){state=readKitchen();render();}
  if(e.key===preferenceKey){preferences=readPreferences();updateAppearance();if(!draft&&!pending)render();}
});
document.addEventListener('click',async e=>{
  const trigger=e.target.closest('[data-act]');
  if(!trigger)return;
  const {act,arg}=trigger.dataset;
  if(recognition||talking||speechMode==='requesting')stopSpeech();
  if(act.startsWith('setup-')){setupAction(act,arg);return;}
  if(act.startsWith('guide-')){await guideAction(act);return;}
  if(act==='try-sample'){await switchKitchen('sample');return;}
  if(act==='focus-first-mic'){
    if(active==='settings'){active='home';render();}
    mic.scrollIntoView({block:'center',behavior:'instant'});
    mic.focus({preventScroll:true});
    await startSpeech();
    return;
  }
  if(act==='open-saved-orders'){
    clearDraft();
    const day=validDate(arg)?arg:today();
    ordersFromHome=active==='home';
    active=day===today()?'today':'tomorrow';
    customDate=day===today()||day===addDays(today(),1)?'':day;
    deliveryFilter='all';
    render();window.scrollTo(0,0);$('#heading h1')?.focus({preventScroll:true});return;
  }
  if(act==='speak-back'){
    clearDraft();active='home';ordersFromHome=false;customDate='';deliveryFilter='all';
    updateHeard('');transcript.value='';$('#type-panel').open=false;
    render();window.scrollTo(0,0);$('#heading h1')?.focus({preventScroll:true});return;
  }
  if(act==='add-customer'){beginCustomer();return;}
  if(act==='add-query-customer'&&dialogue){beginCustomer(arg);return;}
  if(act==='query-customer'&&pendingCustomerQuery?.candidates.includes(arg)){
    const {date}=pendingCustomerQuery;
    pendingCustomerQuery=null;
    showKitchenQuery({kind:'customer-query',candidates:[arg]},date);return;
  }
  if(act==='review-new-customer'){prepareCustomer();return;}
  if(act==='settings-open'){
    if(active==='settings'||draft||pending||speechMode==='listening'||dialogue&&!dialogue.saved&&!dialogue.notice)return;
    settingsReturn=active;active='settings';profileDraft={kitchenName:preferences.kitchenName||t('Home Kitchen'),ownerName:preferences.ownerName,area:preferences.area};
    settingsNotice='';settingsError=false;resetArmed=false;profileExpanded=false;
    render();window.scrollTo(0,0);$('#heading h1')?.focus({preventScroll:true});void checkReadiness();return;
  }
  if(act==='settings-back'){
    if(active!=='settings'||resetPending||settingsUndoPending)return;
    active=settingsReturn;resetArmed=false;settingsNotice='';render();window.scrollTo(0,0);$('#settings-open')?.focus({preventScroll:true});return;
  }
  if(active==='settings'){
    if(act==='test-voice'){
      const sample='Hello! I’m Suvaak. Shall we see how many tiffins we need today?';
      say(t(sample),null,true);
      return;
    }
    if(act==='set-theme'&&['light','dark'].includes(arg)){
      savePreferences({theme:arg});render();$('#view [data-act="set-theme"][data-arg="'+arg+'"]')?.focus({preventScroll:true});return;
    }
    if(act==='toggle-readback'){
      savePreferences({voiceFeedback:!preferences.voiceFeedback});if(!preferences.voiceFeedback&&speechMessage.startsWith('Spoken'))idle();render();$('#view [data-act="toggle-readback"]')?.focus({preventScroll:true});return;
    }
    if(act==='toggle-follow-up'){
      savePreferences({followUpListen:!preferences.followUpListen});render();$('#view [data-act="toggle-follow-up"]')?.focus({preventScroll:true});return;
    }
    if(act==='check-readiness'){void checkReadiness();return;}
    if(act==='settings-undo'&&!resetPending&&!settingsUndoPending&&state.history.length){
      settingsUndoPending=true;trigger.disabled=true;
      try{await commit({kind:'undo'});settingsError=!dialogue?.saved;settingsNotice=dialogue?.saved?'Last change undone. Linked records restored.':'Could not undo the latest change.';}
      finally{settingsUndoPending=false;render();$('#settings-notice')?.scrollIntoView({block:'nearest'});}
      return;
    }
    if(act==='reset-arm'&&!resetPending&&!settingsUndoPending){settingsNotice='';openKitchenReset(arg==='fresh'?'fresh':'sample');return;}
    if(act==='reset-cancel'&&!resetPending){
      const mode=resetArmed;resetArmed=null;render();
      $(`#view [data-act="reset-arm"][data-arg="${mode}"]`)?.focus({preventScroll:true});return;
    }
    if(act==='reset-confirm'&&resetArmed){await switchKitchen(resetArmed,true);return;}
    return;
  }
  if(act==='dismiss'){dialogue=null;dateClarification=[];commandDate=null;queryAfterDate=null;pendingCustomerQuery=null;renderAssistant();mic.focus({preventScroll:true});return;}
  if(act==='example-command'&&Object.hasOwn(commandExamples,arg)){
    dateClarification=[];commandDate=null;queryAfterDate=null;
    await handle(t(commandExamples[arg]));return;
  }
  if(act==='standalone-date'&&dateClarification.includes(arg)){selectStandaloneDate(arg);return;}
  if(act==='undo'){await commit({kind:'undo'});return;}
  if(act==='home-day'){homeDay=arg;render();$('#heading [aria-pressed="true"]')?.focus({preventScroll:true});return;}
  if(act==='orders-back'){
    ordersFromHome=false;active='home';customDate='';deliveryFilter='all';
    render();window.scrollTo(0,0);$('#heading h1')?.focus({preventScroll:true});return;
  }
  if(act==='orders-day'||act==='review-orders'){
    if(act==='review-orders')ordersFromHome=true;
    active=act==='review-orders'?homeDay:arg;customDate='';deliveryFilter='all';
    render();window.scrollTo(0,0);if(act==='review-orders')$('#heading h1')?.focus({preventScroll:true});return;
  }
  if(act==='nav'||act==='open-bills'){
    ordersFromHome=false;
    active=act==='open-bills'||arg==='payments'?'bills':arg==='orders'||arg==='inbox'?homeDay:arg;
    customDate='';deliveryFilter='all';
    if(act==='open-bills')billMonth=arg;
    render();window.scrollTo(0,0);$(active==='home'?'#heading [aria-pressed="true"]':'#heading h1')?.focus({preventScroll:true});return;
  }
  if(act==='delivery-filter'){
    deliveryFilter=arg;
    $('#view').innerHTML=dashboard(selectedDate());
    $('#view .filter[aria-pressed="true"]')?.focus({preventScroll:true});
    return;
  }
  if(act==='deliver'){reviewDelivery(arg);return;}
  if(act==='payment'){
    clearDraft();
    const month=billMonth||today().slice(0,7);
    draft={kind:'payment',customer:arg,month,date:today().startsWith(month)?today():'',amount:''};
    renderPayment();return;
  }
  if(act==='pick-payment-customer'){choosePaymentCustomer(arg);return;}
  if(act==='review-payment'&&draft?.kind==='payment'){reviewPayment();return;}
  if(act==='review-again'){reviewAgain();return;}
  if(act==='replay'){say(lastReply);return;}
  if(act==='retry'){if(Recognition)startSpeech();else{transcript.value=lastInput;focusTranscript();}return;}
  if(act==='edit'){transcript.value=lastInput;focusTranscript();return;}
  if(act==='cancel'){clearDraft();announce(l('Draft discarded'),l('Your change was cancelled.'),{controls:false,notice:true,speak:false});return;}
  if(act==='announcement-retry'&&draft?.kind==='whatsapp-draft'){
    clearDraft();renderAssistant();updateHeard('');
    if(!Recognition)transcript.value='';
    await startSpeech();return;
  }
  if(act==='confirm'){await confirm(true);return;}
  if(act==='review'){reviewDecision(arg);return;}
  if(act==='decision'&&draft?.kind==='decision'){
    const {id}=draft;
    const row=db().records.find(r=>r.id===id);
    if(row){
      const rows=decisionRows(row);
      draft={kind:'status',id:row.group||id,reviewId:id,group:Boolean(row.group),status:arg};
      ready(l('Confirm order decision'),()=>decisionText(rows)+' '+t(arg==='confirmed'?'Approve this order?':'Decline this order?'),'');
    }
    return;
  }
  if(['accept','decline','release'].includes(act)){
    await commit({kind:'status',id:arg,group:true,status:act==='accept'?'confirmed':'declined'});return;
  }
  if(act==='share'){await share(arg);return;}
  if(act==='paste'){showImportReview();return;}
  if(act==='edit-import'){
    clearDraft();whatsappExpanded=true;render();$('#inbox-message')?.focus();return;
  }
  if(act==='whatsapp-open'){
    try{state=await writeAction({kind:'whatsapp-opened',id:arg});render();}catch{}
    return;
  }
  if(act==='whatsapp-copy-history'){await copyWhatsApp(db().whatsappDrafts?.find(entry=>entry.id===arg)?.message);return;}
  if(act==='whatsapp-copy-draft'){await copyWhatsApp(draft?.message,'#announcement-message');return;}
  if(act==='whatsapp-copy-reminder'){await copyWhatsApp($('#reminder-message')?.value,'#reminder-message');return;}
  if(act==='reminder-open')return;
  if(act==='review-reminder'&&draft?.kind==='reminders'){draft.recipient=arg;showReminders();return;}
  if(act==='reminder-list'&&draft?.kind==='reminders'){draft.recipient=null;showReminders();return;}
  if(act==='reminder-phone-back'&&draft?.kind==='reminders'){draft.numberFor=null;showReminders();return;}
  if(act==='customer-phone'){
    const customer=person(db(),arg);
    if(customer)showCustomerPhone(customer);return;
  }
  if(act==='customer-delete'){reviewCustomerDeletion(arg);return;}
  if(act==='save-customer-phone'&&['reminders','customer-phone'].includes(draft?.kind)){await saveCustomerPhone(trigger);return;}
  if(act==='customer'){
    draft=newDraft('revision',{customer:arg,meal:'lunch',date:addDays(today(),1)});
    refresh(false);return;
  }
  if(!draft)return;
  if(act==='edit-details'){
    if(draft.kind==='payment'){draft.ready=false;renderPayment();return;}
    if(draft.kind==='status'){reviewDecision(draft.reviewId||draft.id);return;}
    if($('#whatsapp-draft'))draft.message=$('#whatsapp-draft').value;
    draft.ready=false;announce(l('Edit proposed action'),l('Review your changes when ready.'),{speak:false,field:'all'});return;
  }
  if(act==='review-fields'){pullFields();refresh();return;}
  if(!draft.ready)pullFields();
  if(act==='pick-customer')draft.customer=arg;
  if(act==='pick-date'){draft.date=arg;draft.dateOptions=null;draft.plan=null;draft.selected=null;}
  if(act==='pick-direction')draft.direction=Number(arg);
  if(act==='scope')draft.scope=arg;
  if(act==='pick-qty')draft.qty=Number(arg);
  if(act==='plan')draft.plan=draft.options[Number(arg)];
  if(act==='pick-batch'){draft.preferred=arg;draft.plan=null;draft.selected=null;}
  if(act==='pick-meal'){draft.meal=arg;draft.preferred=null;draft.plan=null;draft.selected=null;}
  refresh();
});
idle();
render();

const setup=$('#welcome-setup');
const setupLanguages=['English','Hinglish','Hindi'], setupThemes=['light','dark'];
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let setupStep=0, setupClosing=false;

function localizeSetup(){
  updateAppearance();
  $('#welcome-setup [data-brand-name]').textContent=t('Suvaak');
  document.querySelectorAll('#welcome-setup [data-setup-copy]').forEach(node=>{node.textContent=t(node.dataset.setupCopy);});
  $('#setup-progress').textContent=t('{0} of {1}',setupStep+1,3);
  $('#setup-next').textContent=t(setupStep===2?'Continue':'Next');
  $('#setup-kitchen').placeholder=t('Home Kitchen');
  $('#setup-area').placeholder=t('e.g. Sector 14');
  for(const option of [...setupLanguages,...setupThemes]){
    $('#setup-'+option).setAttribute('aria-pressed',String(option===setupDraft.language||option===setupDraft.theme));
  }
}
function showSetupStep(step){
  setupStep=step;
  for(let i=0;i<3;i++){
    const slide=$('#setup-slide-'+i);
    slide.inert=i!==step;
    slide.dataset.position=i===step?'current':i<step?'before':'after';
  }
  $('#setup-form').dataset.step=step;
  $('#setup-back').hidden=step===0;
  setup.setAttribute('aria-labelledby','setup-title-'+step);
  localizeSetup();
  if(!setup.open)setup.showModal();
  $('#setup-title-'+step).focus({preventScroll:true});
}
function showSetup(fromLaunch=false){
  if(typeof setup?.showModal!=='function'||setup.open||guide.open)return;
  setup.dataset.fromLaunch=String(fromLaunch);
  setupDraft={language:preferences.language,theme:preferences.theme};
  $('#setup-kitchen').value=preferences.kitchenName;
  $('#setup-area').value=preferences.area;
  $('#setup-error').hidden=true;
  showSetupStep(0);
}
function finishSetup(skip=false){
  if(setupClosing)return;
  const patch={...setupDraft,kitchenName:trimProfile($('#setup-kitchen').value),area:trimProfile($('#setup-area').value)};
  if(!savePreferences(patch)){
    if(!skip){
      const error=$('#setup-error');
      error.hidden=false;
      error.textContent=t('Settings couldn’t be saved. Try again or skip to continue for this visit.');
      return;
    }
    preferences={...preferences,...patch};
  }
  setupDraft=null;
  if(active==='settings')profileDraft={...preferences,kitchenName:preferences.kitchenName||t('Home Kitchen')};
  settingsNotice='';settingsError=false;
  render();
  setupClosing=true;
  setup.dataset.closing='true';
  const finish=()=>{
    setup.close();
    delete setup.dataset.closing;
    setupClosing=false;
    try{localStorage.setItem(setupKey,'complete');}catch{}
    showGuide();
  };
  if(reducedMotion())finish();else setTimeout(finish,180);
}
function setupAction(action,arg){
  if(action==='setup-replay'){showSetup();return;}
  if(!setup.open||setupClosing)return;
  if(action==='setup-back'&&setupStep>0){showSetupStep(setupStep-1);return;}
  if(action==='setup-skip'){finishSetup(true);return;}
  if(setupStep===0&&action==='setup-language'&&setupLanguages.includes(arg))setupDraft.language=arg;
  else if(setupStep===1&&action==='setup-theme'&&setupThemes.includes(arg))setupDraft.theme=arg;
  else return;
  localizeSetup();
}

const guide=$('#welcome-guide');
const guideSteps=[
  ['#mic','Speak to Suvaak','Tap and speak in Hindi, Hinglish, or English to handle orders, updates, and WhatsApp messages.'],
  ['#home-overview','Today’s kitchen & orders','See today’s and tomorrow’s meal counts and urgent orders at a glance.'],
  [null,'Your workspace','Review orders and WhatsApp replies, find customers, or track monthly earnings.'],
  ['#settings-open','Profile & Settings','Switch language, turn on Dark Mode, or choose fresh or sample data anytime.']
];
let guideStep=0, guideReturn=null, guideFrame=0;

function placeGuide(reveal=false){
  if(!guide.open)return;
  const selector=guideSteps[guideStep][0];
  const mobileNav=$('#mobile-nav');
  const mobile=mobileNav.getClientRects().length>0;
  const target=selector?$(selector):(mobile?mobileNav:$('#nav'));
  if(!target?.getBoundingClientRect)return;
  const card=$('#guide-card');
  const width=window.innerWidth, height=window.innerHeight, gutter=12, gap=14;
  let box=target.getBoundingClientRect();
  const visibleBottom=selector&&mobile?mobileNav.getBoundingClientRect().top:height;
  if(reveal&&(box.top<gutter||box.bottom>visibleBottom-gutter)){
    if(selector)target.scrollIntoView({block:'center',behavior:'instant'});
    box=target.getBoundingClientRect();
  }
  const clamp=(value,min,max)=>Math.min(Math.max(min,max),Math.max(min,value));
  const left=clamp(box.left-4,4,width-4), right=clamp(box.right+4,left,width-4);
  const top=clamp(box.top-4,4,height-4), bottom=clamp(box.bottom+4,top,height-4);
  const {width:cardWidth,height:cardHeight}=card.getBoundingClientRect();
  let x=(left+right-cardWidth)/2, y=bottom+gap;
  if(!selector&&right+gap+cardWidth<=width-gutter){x=right+gap;y=top;}
  else if(y+cardHeight>height-gutter&&top-gap-cardHeight>=gutter)y=top-gap-cardHeight;
  else if(y+cardHeight>height-gutter&&left-gap-cardWidth>=gutter){x=left-gap-cardWidth;y=top;}
  else if(y+cardHeight>height-gutter&&right+gap+cardWidth<=width-gutter){x=right+gap;y=top;}
  for(const [name,value] of Object.entries({
    left,right,top,bottom,x:clamp(x,gutter,width-cardWidth-gutter),y:clamp(y,gutter,height-cardHeight-gutter)
  }))guide.style.setProperty('--guide-'+name,value+'px');
}
function queueGuidePosition(){
  if(guide.open&&!guideFrame)guideFrame=window.requestAnimationFrame(()=>{guideFrame=0;placeGuide();});
}
function renderGuide(){
  const [,title,description]=guideSteps[guideStep];
  const last=guideStep===guideSteps.length-1;
  $('#guide-card').innerHTML='<div class="guide-top"><span>'+t('{0} of {1}',guideStep+1,guideSteps.length)+'</span>'+
    button('Skip','guide-close','subtle')+'</div><h2 id="guide-title" tabindex="-1">'+t(title)+'</h2>'+
    '<p id="guide-description">'+t(description)+'</p><div class="guide-actions">'+(last?
      button('Start fresh (0 tiffins)','guide-fresh','primary')+button('Try sample kitchen','guide-sample','outline')+button('Done','guide-close','subtle'):
      button('Next','guide-next','primary'))+'</div>';
  if(!guide.open)guide.showModal();
  placeGuide(true);
  $('#guide-title')?.focus({preventScroll:true});
}
function showGuide(){
  if(typeof guide?.showModal!=='function'||guide.open)return;
  try{localStorage.setItem(guideKey,'seen');}catch{}
  guideReturn={tab:active,scroll:window.scrollY};
  guideStep=0;
  active='home';clearDraft();render();window.scrollTo(0,0);
  renderGuide();
}
function closeGuide(){
  if(!guide.open)return;
  guide.close();
  const previous=guideReturn;
  guideReturn=null;
  if(!previous)return;
  active=previous.tab;render();
  window.scrollTo(0,previous.scroll||0);
  const focus=active==='settings'?$('[data-act="setup-replay"]'):$('#heading [aria-pressed="true"]');
  focus?.focus({preventScroll:true});
}
async function guideAction(action){
  if(!guide.open)return;
  if(action==='guide-next'&&guideStep<guideSteps.length-1){guideStep++;renderGuide();return;}
  const last=guideStep===guideSteps.length-1;
  closeGuide();
  if(last&&action==='guide-sample')await switchKitchen('sample');
  if(last&&action==='guide-fresh'&&!kitchenIsEmpty(state)){
    settingsNotice='';
    openKitchenReset('fresh');
  }else if(last&&action==='guide-fresh'){
    active='home';render();
    window.scrollTo(0,0);
    $('#heading [aria-pressed="true"]')?.focus({preventScroll:true});
  }
}
$('#setup-form')?.addEventListener('submit',event=>{
  event.preventDefault();
  if(!setup.open||setupClosing)return;
  if(setupStep<2)showSetupStep(setupStep+1);else finishSetup();
});
setup?.addEventListener('cancel',event=>{event.preventDefault();finishSetup(true);});
guide?.addEventListener('cancel',event=>{event.preventDefault();closeGuide();});
window.addEventListener('resize',queueGuidePosition);
window.addEventListener('scroll',queueGuidePosition,{passive:true});
window.visualViewport?.addEventListener('resize',queueGuidePosition);
if(firstVisit&&typeof setup?.showModal==='function'){
  try{localStorage.setItem(setupKey,'pending');}catch{}
  setTimeout(()=>{if(active==='home'&&!draft&&!dialogue&&!pending&&speechMode==='idle')showSetup(true);},reducedMotion()?0:1000);
}
