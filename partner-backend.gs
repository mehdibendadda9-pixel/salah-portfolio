const PASSWORD_ITERATIONS=12000;
const THROTTLE_WINDOW_MS=15*60*1000;
const MAX_FAILED_ATTEMPTS=5;
const MAX_RESET_REQUESTS=3;
const SESSION_TTL_MS=60*60*1000;
const RESET_TTL_MS=15*60*1000;
const REFERRAL_COMMISSION_RATE=0.15;
const ADMIN_EMAIL_FALLBACK='salahbouddat1000@gmail.com';
const DEFAULT_SHEET_ID='15XF0237jqkQz0LQP7VnTv4QwpqlUY1Zl6LphaglxS-g';

function doGet(){return json_({ok:true,service:'lume-partner-client-portal',admin:'POST only',commissionRate:REFERRAL_COMMISSION_RATE});}
function doPost(e){try{const body=JSON.parse((e&&e.postData&&e.postData.contents)||'{}');switch(String(body.action||'')){case 'register':return json_(partnerRegister_(body));case 'login':return json_(partnerLogin_(body));case 'requestReset':return json_(requestReset_(body));case 'resetPassword':return json_(resetPassword_(body));case 'referralStatus':return json_(referralStatus_(body));case 'createReferral':return json_(createReferral_(body));case 'clientRegister':return json_(clientRegister_(body));case 'clientLogin':return json_(clientLogin_(body));case 'clientQuote':return json_(clientQuote_(body));default:return json_({ok:false,error:'Unknown action.'});}}catch(err){console.error(err);return json_({ok:false,error:'Request could not be processed.'});}}
function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function props_(){return PropertiesService.getScriptProperties();}
function secret_(name){return props_().getProperty(name)||'';}
function sheetId_(){return secret_('SHEET_ID')||DEFAULT_SHEET_ID;}
function pepper_(){return secret_('HASH_PEPPER')||ScriptApp.getScriptId();}
function now_(){return new Date().toISOString();}
function id_(){return Utilities.getUuid().replace(/-/g,'');}
function normalizeEmail_(v){return String(v||'').trim().toLowerCase();}
function clean_(v,max){return String(v||'').trim().slice(0,max||1000);}
function safeText_(v,max){return clean_(v,max).replace(/[<>]/g,'');}
function validEmail_(e){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);}
function randomCode_(n){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<n;i++)s+=chars[Math.floor(Math.random()*chars.length)];return s;}
function randomDigits_(n){let s='';for(let i=0;i<n;i++)s+=Math.floor(Math.random()*10);return s;}
function bytesToHex_(bytes){return bytes.map(b=>('0'+(b<0?b+256:b).toString(16)).slice(-2)).join('');}
function sha256_(str){return bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(str),Utilities.Charset.UTF_8));}
function hashSecret_(password,salt){const pepper=pepper_();let h=sha256_(pepper+'|'+salt+'|'+String(password));for(let i=1;i<PASSWORD_ITERATIONS;i++)h=sha256_(h+'|'+pepper+'|'+salt);return 'v2$'+salt+'$'+h;}
function verifySecret_(password,stored){const parts=String(stored||'').split('$');if(parts.length!==3||parts[0]!=='v2')return false;return safeEq_(hashSecret_(password,parts[1]),stored);}
function safeEq_(a,b){a=String(a||'');b=String(b||'');let diff=a.length^b.length,n=Math.max(a.length,b.length);for(let i=0;i<n;i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0;}
function throttleKey_(kind,id){return 'THR_'+kind+'_'+sha256_(String(id||''));}
function readThrottle_(kind,id){const p=props_(),k=throttleKey_(kind,id),raw=p.getProperty(k);if(!raw)return {count:0,start:Date.now()};try{const x=JSON.parse(raw);if(Date.now()-Number(x.start||0)>THROTTLE_WINDOW_MS){p.deleteProperty(k);return {count:0,start:Date.now()};}return x}catch(e){return {count:0,start:Date.now()};}}
function blocked_(kind,id,max){return Number(readThrottle_(kind,id).count||0)>=max;}
function failure_(kind,id){const p=props_(),k=throttleKey_(kind,id),x=readThrottle_(kind,id);x.count=Number(x.count||0)+1;p.setProperty(k,JSON.stringify(x));}
function clearThrottle_(kind,id){props_().deleteProperty(throttleKey_(kind,id));}

function getOrCreateSheet_(name,headers){
  const ss=SpreadsheetApp.openById(sheetId_());let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);
  const have=sh.getLastColumn()?sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String):[];
  if(!have.length){sh.getRange(1,1,1,headers.length).setValues([headers]);}
  else{const missing=headers.filter(h=>have.indexOf(h)<0);if(missing.length)sh.getRange(1,have.length+1,1,missing.length).setValues([missing]);}
  return sh;
}
function setup(){
  getOrCreateSheet_('Partners',['id','name','email','phone','type','experience','status','code','legacyToken','passwordHash','createdAt','resetCodeHash','resetExpires','sessionHash','sessionExpires']);
  getOrCreateSheet_('Referrals',['id','partnerId','partnerCode','clientName','clientEmail','service','projectValue','status','notes','createdAt','commission']);
  getOrCreateSheet_('Applications',['id','name','email','phone','type','experience','status','createdAt']);
  getOrCreateSheet_('Clients',['id','name','email','phone','passwordHash','createdAt','resetCodeHash','resetExpires','sessionHash','sessionExpires']);
  getOrCreateSheet_('QuoteRequests',['id','clientId','clientName','email','service','brief','status','createdAt']);
  installMailQueue();return 'LUME sheets and mail queue are ready.';
}
function installMailQueue(){const exists=ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='processMailQueue');if(!exists)ScriptApp.newTrigger('processMailQueue').timeBased().everyMinutes(1).create();return 'Mail queue trigger ready.';}
function headers_(sh){const lc=sh.getLastColumn();return lc?sh.getRange(1,1,1,lc).getValues()[0].map(String):[];}
function objects_(sh){const lc=sh.getLastColumn(),lr=sh.getLastRow();if(!lc||lr<2)return [];const h=headers_(sh),v=sh.getRange(2,1,lr-1,lc).getValues();return v.map((row,i)=>{const o={_row:i+2};h.forEach((k,j)=>o[k]=row[j]);return o});}
function row_(sh,obj){return headers_(sh).map(k=>obj[k]===undefined?'':obj[k]);}
function saveFields_(sh,row,fields){const h=headers_(sh),values=sh.getRange(row,1,1,h.length).getValues()[0];Object.keys(fields).forEach(k=>{const i=h.indexOf(k);if(i>=0)values[i]=fields[k]});sh.getRange(row,1,1,h.length).setValues([values]);}
function findBy_(sheet,field,value){
  const needle=String(value||'').trim();
  if(!needle)return null;
  const h=headers_(sheet),col=h.indexOf(field)+1,lr=sheet.getLastRow();
  if(col<1||lr<2)return null;
  const cell=sheet.getRange(2,col,lr-1,1).createTextFinder(needle).matchCase(false).matchEntireCell(true).findNext();
  if(!cell)return null;
  const row=sheet.getRange(cell.getRow(),1,1,h.length).getValues()[0],o={_row:cell.getRow()};
  h.forEach((k,i)=>o[k]=row[i]);
  return o;
}
function issueSession_(sh,row){const token=Utilities.getUuid()+'_'+Utilities.getUuid(),expires=Date.now()+SESSION_TTL_MS;saveFields_(sh,row,{sessionHash:sha256_(token),sessionExpires:expires});return token;}
function findPartnerSession_(token){if(!token)return null;const sh=getOrCreateSheet_('Partners',['id']);return objects_(sh).find(x=>x.sessionHash&&safeEq_(sha256_(token),x.sessionHash)&&Number(x.sessionExpires||0)>Date.now())||null;}
function findClientSession_(token){if(!token)return null;const sh=getOrCreateSheet_('Clients',['id']);return objects_(sh).find(x=>x.sessionHash&&safeEq_(sha256_(token),x.sessionHash)&&Number(x.sessionExpires||0)>Date.now())||null;}
function validatePassword_(p){return String(p||'').length>=8;}
function credentials_(d){const email=normalizeEmail_(d.email),password=String(d.password||'');if(!validEmail_(email))return {ok:false,error:'Enter a valid email address.'};if(!validatePassword_(password))return {ok:false,error:'Password must be at least 8 characters.'};return {ok:true,email,password};}

function partnerRegister_(d){
  const v=credentials_(d);if(!v.ok)return v;const name=safeText_(d.name,120);if(!name)return {ok:false,error:'Name is required.'};
  const sh=getOrCreateSheet_('Partners',['id','name','email','phone','type','experience','status','code','legacyToken','passwordHash','createdAt','resetCodeHash','resetExpires','sessionHash','sessionExpires']);
  if(findBy_(sh,'email',v.email))return {ok:false,error:'An account with that email already exists.'};
  const partner={id:id_(),name:name,email:v.email,phone:safeText_(d.phone,40),type:'Partner',experience:'',status:'Active',code:'LUME-'+randomCode_(7),passwordHash:hashSecret_(v.password,randomCode_(16)),createdAt:now_()};
  sh.appendRow(row_(sh,partner));const token=issueSession_(sh,sh.getLastRow());return {ok:true,token:token,name:name,code:partner.code};
}
function partnerLogin_(d){
  const v=credentials_(d);if(!v.ok)return v;if(blocked_('partner-login',v.email,MAX_FAILED_ATTEMPTS))return {ok:false,error:'Too many attempts. Try again later.'};
  const sh=getOrCreateSheet_('Partners',['id','email','passwordHash']);const hit=findBy_(sh,'email',v.email);
  if(!hit||String(hit.status||'Active')==='Disabled'||!verifySecret_(v.password,hit.passwordHash)){failure_('partner-login',v.email);return {ok:false,error:'Email or password is incorrect.'};}
  clearThrottle_('partner-login',v.email);return {ok:true,token:issueSession_(sh,hit._row),name:hit.name,code:hit.code};
}
function requestReset_(d){
  const email=normalizeEmail_(d.email);if(!validEmail_(email))return {ok:false,error:'Enter a valid email address.'};if(blocked_('reset',email,MAX_RESET_REQUESTS))return {ok:false,error:'Too many recovery requests. Try again later.'};
  failure_('reset',email);const partnerSh=getOrCreateSheet_('Partners',['id','email','resetCodeHash','resetExpires']),clientSh=getOrCreateSheet_('Clients',['id','email','resetCodeHash','resetExpires']);
  let sh=partnerSh,hit=findBy_(partnerSh,'email',email);if(!hit){sh=clientSh;hit=findBy_(clientSh,'email',email);}
  if(hit){const code=randomDigits_(6);saveFields_(sh,hit._row,{resetCodeHash:sha256_(code+'|'+pepper_()),resetExpires:Date.now()+RESET_TTL_MS});queueEmail_(email,'LUME STUDIO recovery code','<p>Your LUME STUDIO recovery code is <strong>'+code+'</strong>.</p><p>It expires in 15 minutes.</p>','Your LUME STUDIO recovery code is '+code+'. It expires in 15 minutes.');}
  return {ok:true,message:'If the account exists, a recovery code has been queued.'};
}
function resetPassword_(d){
  const email=normalizeEmail_(d.email),code=String(d.code||''),password=String(d.password||'');if(!validEmail_(email)||code.length!==6||!validatePassword_(password))return {ok:false,error:'Invalid recovery details.'};
  const partnerSh=getOrCreateSheet_('Partners',['id','email','resetCodeHash','resetExpires','passwordHash']),clientSh=getOrCreateSheet_('Clients',['id','email','resetCodeHash','resetExpires','passwordHash']);
  let sh=partnerSh,hit=findBy_(partnerSh,'email',email);if(!hit){sh=clientSh;hit=findBy_(clientSh,'email',email);}
  if(!hit||Number(hit.resetExpires||0)<Date.now()||!safeEq_(sha256_(code+'|'+pepper_()),String(hit.resetCodeHash||'')))return {ok:false,error:'Invalid or expired recovery code.'};
  saveFields_(sh,hit._row,{passwordHash:hashSecret_(password,randomCode_(16)),resetCodeHash:'',resetExpires:''});clearThrottle_('reset',email);return {ok:true};
}
function referralStatus_(d){
  const p=findPartnerSession_(d.token);if(!p)return {ok:false,error:'Session expired. Sign in again.'};
  const sh=getOrCreateSheet_('Referrals',['id','partnerId','partnerCode','clientName','clientEmail','service','projectValue','status','notes','createdAt','commission']);
  const refs=objects_(sh).filter(x=>String(x.partnerId)===String(p.id)).map(x=>({clientName:x.clientName,service:x.service,status:x.status||'Pending',commission:Number(x.commission||0)?Number(x.commission).toFixed(2):'—',projectValue:x.projectValue||''}));
  return {ok:true,name:p.name,code:p.code,commissionRate:REFERRAL_COMMISSION_RATE,referrals:refs};
}
function createReferral_(d){
  const p=findPartnerSession_(d.token);if(!p)return {ok:false,error:'Session expired. Sign in again.'};
  const clientName=safeText_(d.clientName,120),clientEmail=normalizeEmail_(d.clientEmail),service=safeText_(d.service,120);if(!clientName||!validEmail_(clientEmail)||!service)return {ok:false,error:'Complete the client name, email and service.'};
  const raw=String(d.projectValue||'').replace(',','.'),value=raw?Number(raw):0;if(raw&&!isFinite(value))return {ok:false,error:'Project value must be numeric.'};
  const sh=getOrCreateSheet_('Referrals',['id','partnerId','partnerCode','clientName','clientEmail','service','projectValue','status','notes','createdAt','commission']);
  sh.appendRow(row_(sh,{id:id_(),partnerId:p.id,partnerCode:p.code,clientName:clientName,clientEmail:clientEmail,service:service,projectValue:value,status:'Pending',notes:'',createdAt:now_(),commission:0}));
  queueEmail_(ADMIN_EMAIL_FALLBACK,'New LUME partner referral','<p>New referral from <strong>'+safeText_(p.name,120)+'</strong> ('+safeText_(p.code,40)+').</p><p>'+clientName+' · '+clientEmail+' · '+service+'</p>','New referral from '+p.name+' ('+p.code+'): '+clientName+' · '+clientEmail+' · '+service);
  return {ok:true};
}
function clientRegister_(d){
  const v=credentials_(d);if(!v.ok)return v;const name=safeText_(d.name,120);if(!name)return {ok:false,error:'Name is required.'};
  const sh=getOrCreateSheet_('Clients',['id','name','email','phone','passwordHash','createdAt','resetCodeHash','resetExpires','sessionHash','sessionExpires']);if(findBy_(sh,'email',v.email))return {ok:false,error:'An account with that email already exists.'};
  const rec={id:id_(),name:name,email:v.email,phone:safeText_(d.phone,40),passwordHash:hashSecret_(v.password,randomCode_(16)),createdAt:now_()};sh.appendRow(row_(sh,rec));return {ok:true,token:issueSession_(sh,sh.getLastRow()),name:name};
}
function clientLogin_(d){
  const v=credentials_(d);if(!v.ok)return v;if(blocked_('client-login',v.email,MAX_FAILED_ATTEMPTS))return {ok:false,error:'Too many attempts. Try again later.'};
  const sh=getOrCreateSheet_('Clients',['id','email','passwordHash']);const hit=findBy_(sh,'email',v.email);if(!hit||!verifySecret_(v.password,hit.passwordHash)){failure_('client-login',v.email);return {ok:false,error:'Email or password is incorrect.'}}clearThrottle_('client-login',v.email);return {ok:true,token:issueSession_(sh,hit._row),name:hit.name};
}
function clientQuote_(d){
  const c=findClientSession_(d.token);if(!c)return {ok:false,error:'Session expired. Sign in again.'};const service=safeText_(d.service,120),brief=safeText_(d.brief,4000);if(!service||!brief)return {ok:false,error:'Choose a service and add a project brief.'};
  const sh=getOrCreateSheet_('QuoteRequests',['id','clientId','clientName','email','service','brief','status','createdAt']);sh.appendRow(row_(sh,{id:id_(),clientId:c.id,clientName:c.name,email:c.email,service:service,brief:brief,status:'New',createdAt:now_()}));
  queueEmail_(ADMIN_EMAIL_FALLBACK,'New LUME client quote request','<p><strong>'+safeText_(c.name,120)+'</strong> requested a private quote.</p><p>'+safeText_(service,120)+'</p><p>'+safeText_(brief,4000)+'</p>','New quote request from '+c.name+' — '+service+' — '+brief);return {ok:true};
}
function queueEmail_(to,subject,html,textBody){const p=props_(),key='MAILQ_'+id_();p.setProperty(key,JSON.stringify({to:String(to||''),subject:String(subject||''),html:String(html||''),text:String(textBody||''),createdAt:now_(),attempts:0}));}
function processMailQueue(){const p=props_(),all=p.getProperties(),keys=Object.keys(all).filter(k=>k.indexOf('MAILQ_')===0);keys.slice(0,3).forEach(k=>{try{const job=JSON.parse(all[k]);if(!job.to||!job.subject){p.deleteProperty(k);return}MailApp.sendEmail({to:job.to,subject:job.subject,htmlBody:job.html,body:job.text});p.deleteProperty(k);}catch(err){try{const job=JSON.parse(all[k]);job.attempts=Number(job.attempts||0)+1;if(job.attempts>=3)p.deleteProperty(k);else p.setProperty(k,JSON.stringify(job));}catch(e){p.deleteProperty(k);}}});}
