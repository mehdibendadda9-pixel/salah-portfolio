const PASSWORD_ITERATIONS=12000;
const THROTTLE_WINDOW_MS=15*60*1000;
const MAX_FAILED_ATTEMPTS=5;
const MAX_RESET_REQUESTS=3;
const SESSION_TTL_MS=60*60*1000;
const ADMIN_EMAIL_FALLBACK='salahbouddat1000@gmail.com';

function props_(){return PropertiesService.getScriptProperties()}
function secret_(name){
  const v=props_().getProperty(name);
  if(!v)throw new Error('Missing Script Property: '+name);
  return v;
}
function cfg_(){
  return {
    sheetId:secret_('SHEET_ID'),
    adminKey:secret_('ADMIN_KEY'),
    adminEmail:props_().getProperty('ADMIN_EMAIL')||ADMIN_EMAIL_FALLBACK,
    hashPepper:secret_('HASH_PEPPER')
  };
}
function ss(){return SpreadsheetApp.openById(cfg_().sheetId)}
function json(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}
function now(){return new Date().toISOString()}
function id(p){return p+Utilities.getUuid().replace(/-/g,'').slice(0,12)}
function getSite_(){return 'https://salah-portfolio-eta.vercel.app'}
function text_(v,max){
  const s=String(v==null?'':v).trim();
  return s.length>max?s.slice(0,max):s;
}
function email_(v){
  const s=String(v||'').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)&&s.length<=254?s:'';
}
function cell_(v){
  const s=String(v==null?'':v).trim();
  return /^[=+\-@]/.test(s)?"'"+s:s;
}
function safeEq_(a,b){
  a=String(a==null?'':a);b=String(b==null?'':b);
  let diff=a.length^b.length;
  const n=Math.max(a.length,b.length);
  for(let i=0;i<n;i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);
  return diff===0;
}
function hex_(bytes){
  return bytes.map(function(b){return(b<0?b+256:b).toString(16).padStart(2,'0')}).join('');
}
function digest_(value){
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(value),Utilities.Charset.UTF_8));
}
function derive_(value,salt,iterations){
  let data=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,cfg_().hashPepper+'|'+salt+'|'+String(value),Utilities.Charset.UTF_8);
  for(let i=1;i<iterations;i++){
    data=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,cfg_().hashPepper+'|'+salt+'|'+hex_(data),Utilities.Charset.UTF_8);
  }
  return hex_(data);
}
function hashSecret_(value){
  const salt=Utilities.getUuid().replace(/-/g,'').slice(0,24);
  return 'v2$'+PASSWORD_ITERATIONS+'$'+salt+'$'+derive_(value,salt,PASSWORD_ITERATIONS);
}
function verifyHash_(value,stored){
  const p=String(stored||'').split('$');
  if(p.length!==4||p[0]!=='v2')return false;
  const iterations=Math.max(1000,Math.min(50000,Number(p[1])||0));
  if(!p[2]||!p[3])return false;
  return safeEq_(derive_(value,p[2],iterations),p[3]);
}
function isV2Hash_(v){return /^v2\$\d+\$[^$]+\$[0-9a-f]+$/i.test(String(v||''))}
function randomDigits_(n){
  let out='';
  while(out.length<n)out+=Utilities.getUuid().replace(/\D/g,'');
  return out.slice(0,n);
}
function throttleKey_(kind,identifier){
  return 'THROTTLE_'+digest_(kind+'|'+String(identifier||'').toLowerCase()+'|'+cfg_().hashPepper).slice(0,32);
}
function throttle_(kind,identifier,limit){
  const key=throttleKey_(kind,identifier),props=props_(),lock=LockService.getScriptLock();
  lock.tryLock(3000);
  try{
    const raw=props.getProperty(key);
    if(!raw)return false;
    const rec=JSON.parse(raw);
    if(Date.now()-Number(rec.firstAt)>THROTTLE_WINDOW_MS){props.deleteProperty(key);return false}
    return Number(rec.count)>=limit;
  }finally{try{lock.releaseLock()}catch(e){}}
}
function failThrottle_(kind,identifier){
  const key=throttleKey_(kind,identifier),props=props_(),lock=LockService.getScriptLock();
  lock.tryLock(3000);
  try{
    const raw=props.getProperty(key);
    const rec=raw?JSON.parse(raw):{count:0,firstAt:Date.now()};
    if(Date.now()-Number(rec.firstAt)>THROTTLE_WINDOW_MS){rec.count=0;rec.firstAt=Date.now()}
    rec.count++;
    props.setProperty(key,JSON.stringify(rec));
    return rec.count;
  }finally{try{lock.releaseLock()}catch(e){}}
}
function clearThrottle_(kind,identifier){props_().deleteProperty(throttleKey_(kind,identifier))}
function ensureHeaders_(sh,headers){
  if(sh.getLastRow()===0){sh.appendRow(headers);return}
  const current=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),headers.length)).getValues()[0].map(String);
  headers.forEach(function(h,i){if(current[i]!==h)sh.getRange(1,i+1).setValue(h)});
}
function setup(){
  const s=ss();
  const defs=[
    ['Partners',['id','name','email','phone','type','experience','status','code','legacyToken','passwordHash','createdAt','resetCodeHash','resetExpires','sessionHash','sessionExpires']],
    ['Referrals',['id','partnerId','partnerName','clientName','clientEmail','clientPhone','need','status','amount','commission','createdAt','updatedAt']],
    ['Applications',['id','name','email','phone','type','experience','status','createdAt','partnerId']]
  ];
  defs.forEach(function(pair){const sh=s.getSheetByName(pair[0])||s.insertSheet(pair[0]);ensureHeaders_(sh,pair[1])});
  const p=s.getSheetByName('Partners');
  if(p.getLastRow()>1)p.getRange(2,9,p.getLastRow()-1,1).clearContent();
  return s;
}
function findPartnerByEmail(email){
  const v=ss().getSheetByName('Partners').getDataRange().getValues(),target=String(email||'').trim().toLowerCase();
  for(let i=1;i<v.length;i++){
    if(String(v[i][2]).trim().toLowerCase()===target){
      return {id:v[i][0],name:v[i][1],email:v[i][2],phone:v[i][3],type:v[i][4],experience:v[i][5],status:v[i][6],code:v[i][7],passwordHash:v[i][9],createdAt:v[i][10],resetCodeHash:v[i][11]||'',resetExpires:v[i][12]||'',sessionHash:v[i][13]||'',sessionExpires:v[i][14]||'',row:i+1};
    }
  }
  return null;
}
function findPartnerByCode(code){
  const v=ss().getSheetByName('Partners').getDataRange().getValues(),target=String(code||'').trim().toUpperCase();
  for(let i=1;i<v.length;i++)if(String(v[i][7]).trim().toUpperCase()===target)return {id:v[i][0],name:v[i][1],email:v[i][2],status:v[i][6],code:v[i][7],row:i+1};
  return null;
}
function findPartnerBySession_(sessionToken){
  const token=String(sessionToken||'').trim();
  if(token.length<20)return null;
  const v=ss().getSheetByName('Partners').getDataRange().getValues();
  for(let i=1;i<v.length;i++){
    if(!v[i][13]||!v[i][14]||new Date(v[i][14]).getTime()<Date.now())continue;
    if(verifyHash_(token,v[i][13]))return {id:v[i][0],name:v[i][1],email:v[i][2],status:v[i][6],code:v[i][7],row:i+1};
  }
  return null;
}
function issueSession_(p){
  const token=Utilities.getUuid()+Utilities.getUuid().replace(/-/g,''),expires=new Date(Date.now()+SESSION_TTL_MS).toISOString();
  ss().getSheetByName('Partners').getRange(p.row,14,1,2).setValues([[hashSecret_(token),expires]]);
  return {token:token,expires:expires};
}
function clearSession_(p){if(p)ss().getSheetByName('Partners').getRange(p.row,14,1,2).clearContent()}
function validRegistration_(d){
  return text_(d.name,120)&&email_(d.email)&&text_(d.phone,40)&&text_(d.type,60)&&String(d.password||'').length>=8&&String(d.password||'').length<=128;
}
function validClient_(d){
  return text_(d.clientName,120)&&text_(d.need,1000)&&(!d.clientEmail||email_(d.clientEmail))&&(!d.clientPhone||text_(d.clientPhone,40));
}
function queueEmail_(to,subject,html,textBody){
  const props=props_();
  const key='MAILQ_'+Utilities.getUuid().replace(/-/g,'');
  props.setProperty(key,JSON.stringify({
    to:String(to||''),
    subject:String(subject||''),
    html:String(html||''),
    text:String(textBody||''),
    createdAt:now(),
    attempts:0
  }));
}

function sendHtml_(to,subject,html,textBody){
  queueEmail_(to,subject,html,textBody);
}

function processMailQueue(){
  const props=props_();
  const all=props.getProperties();
  const keys=Object.keys(all).filter(function(k){
    return k.indexOf('MAILQ_')===0;
  });

  for(let i=0;i<Math.min(keys.length,3);i++){
    const key=keys[i];

    try{
      const job=JSON.parse(all[key]);

      if(!job.to||!job.subject){
        props.deleteProperty(key);
        continue;
      }

      MailApp.sendEmail({
        to:job.to,
        subject:job.subject,
        htmlBody:job.html,
        body:job.text
      });

      props.deleteProperty(key);

    }catch(err){
      try{
        const job=JSON.parse(all[key]);
        job.attempts=(Number(job.attempts)||0)+1;

        if(job.attempts>=3){
          props.deleteProperty(key);
        }else{
          props.setProperty(key,JSON.stringify(job));
        }
      }catch(e){
        props.deleteProperty(key);
      }
    }
  }
}

function installMailQueue(){
  const triggers=ScriptApp.getProjectTriggers();
  const exists=triggers.some(function(t){
    return t.getHandlerFunction()==='processMailQueue';
  });

  if(!exists){
    ScriptApp.newTrigger('processMailQueue')
      .timeBased()
      .everyMinutes(1)
      .create();
  }

  setup();
  return 'Mail queue installed.';
}
function esc_(v){
  return String(v==null?'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function emailShell_(eyebrow,title,intro,body,ctaText,ctaUrl){
  const cta=ctaText&&ctaUrl?'<a href="'+esc_(ctaUrl)+'" style="display:inline-block;background:#a8b59b;color:#111714;text-decoration:none;font-weight:800;padding:13px 20px;border-radius:999px;">'+esc_(ctaText)+' ↗</a>':'';
  return '<!doctype html><html><body style="margin:0;padding:0;background:#0f0b08;font-family:Arial,Helvetica,sans-serif;color:#eee9df;"><div style="max-width:680px;margin:36px auto;background:#17110d;border:1px solid #493b30;"><div style="height:4px;background:#a8b59b;"></div><div style="padding:28px 30px;border-bottom:1px solid #352a22;"><b style="font-size:20px;">SALAH BOUDDAT<span style="color:#a8b59b;">.</span></b><div style="font-size:10px;letter-spacing:.18em;color:#8f887f;margin-top:3px;">PORTFOLIO · PARTNER SYSTEM</div></div><div style="padding:34px 30px;"><div style="font-size:10px;letter-spacing:.18em;color:#a8b59b;font-weight:700;">'+esc_(eyebrow)+'</div><h1 style="font-size:36px;line-height:1.05;margin:14px 0 12px;color:#f4efe6;">'+esc_(title)+'</h1><p style="font-size:15px;line-height:1.7;color:#bcb5ab;margin:0 0 24px;">'+intro+'</p>'+body+(cta?'<div style="margin-top:28px;">'+cta+'</div>':'')+'</div><div style="padding:18px 30px;border-top:1px solid #352a22;color:#746d64;font-size:11px;">Salah Iddine BOUDDAT · Partner Program<br>Automated message.</div></div></body></html>';
}
function infoRows_(rows){
  return '<div style="border:1px solid #3b3028;background:#211913;">'+rows.map(function(r){return '<div style="padding:12px 14px;border-bottom:1px solid #332820;"><span style="display:block;font-size:10px;color:#8f887f;letter-spacing:.12em;text-transform:uppercase;">'+esc_(r[0])+'</span><strong style="display:block;color:#eee9df;font-size:14px;margin-top:4px;">'+esc_(r[1])+'</strong></div>';}).join('')+'</div>';
}
function register(d){
  if(!validRegistration_(d))return json({ok:false,error:'Please complete all required fields. Passwords must be 8–128 characters.'});
  const email=email_(d.email);
  if(findPartnerByEmail(email))return json({ok:false,error:'An account already exists for this email. Use Login instead.'});
  const created=now(),partnerId=id('p_'),code='S'+randomDigits_(6),p=ss().getSheetByName('Partners');
  p.appendRow([cell_(partnerId),cell_(text_(d.name,120)),cell_(email),cell_(text_(d.phone,40)),cell_(text_(d.type,60)),cell_(''),cell_('Pending'),cell_(code),cell_(''),cell_(''),cell_(created),cell_(''),cell_(''),cell_(''),cell_('')]);
  ss().getSheetByName('Applications').appendRow([cell_(id('reg_')),cell_(text_(d.name,120)),cell_(email),cell_(text_(d.phone,40)),cell_(text_(d.type,60)),cell_(''),cell_('Pending'),cell_(created),cell_(partnerId)]);
  const adminMessage='New partner registration.\\nName: '+text_(d.name,120)+'\\nEmail: '+email+'\\nPhone: '+text_(d.phone,40)+'\\nType: '+text_(d.type,60)+'\\nPartner code: '+code+'\\nStatus: Pending\\nRegistered: '+created;
  const adminHtml=emailShell_('NEW PARTNER','Pending partner registration','A new partner account is waiting for approval.',infoRows_([['Name',d.name],['Email',email],['Phone / WhatsApp',d.phone],['Partner type',d.type],['Partner code',code],['Registered',created]]),'Open admin dashboard',getSite_()+'/partner-admin.html');
  sendHtml_(cfg_().adminEmail,'New partner registration — '+text_(d.name,120),adminHtml,adminMessage);
  const welcome='Welcome '+text_(d.name,120)+'!\\n\\nYour partner registration was received and is pending approval.\\n\\nPartner code: '+code+'\\n\\nYou will be able to log in after approval.\\n\\n— Salah Iddine BOUDDAT';
  const welcomeHtml=emailShell_('PARTNER REGISTRATION','Your registration is received','Your account is pending approval. You will be able to sign in once it is approved.',infoRows_([['Partner code',code],['Status','Pending approval']]));
  sendHtml_(email,'Partner registration received — '+code,welcomeHtml,welcome);
  return json({ok:true,status:'Pending',message:'Registration received. Your account is pending approval.'});
}
function requestPasswordReset(d){
  const email=email_(d.email);
  if(!email)return json({ok:true,message:'If an account exists for this email, a recovery code has been sent.'});
  if(throttle_('recovery-request',email,MAX_RESET_REQUESTS))return json({ok:true,message:'If an account exists for this email, a recovery code has been sent. Please try again later.'});
  const p=findPartnerByEmail(email);
  if(!p)return json({ok:true,message:'If an account exists for this email, a recovery code has been sent.'});
  failThrottle_('recovery-request',email);
  const code=randomDigits_(6),expires=new Date(Date.now()+15*60*1000).toISOString();
  ss().getSheetByName('Partners').getRange(p.row,12,1,2).setValues([[cell_(hashSecret_(code)),expires]]);
  const resetText='Your password recovery code is: '+code+'\\n\\nThis code expires in 15 minutes.\\n\\n— Salah Iddine BOUDDAT';
  const resetHtml=emailShell_('SECURITY','Password recovery','We received a request to reset the password for your partner account.','<div style="text-align:center;border:1px solid #536055;background:#1a211c;padding:24px;"><div style="font-size:10px;letter-spacing:.16em;color:#9ca79e;">YOUR RECOVERY CODE</div><div style="font-size:38px;letter-spacing:.18em;font-weight:900;color:#a8b59b;margin-top:10px;">'+esc_(code)+'</div><div style="font-size:12px;color:#aaa39a;margin-top:8px;">Valid for 15 minutes</div></div>');
  sendHtml_(email,'Partner password recovery — Salah Iddine BOUDDAT',resetHtml,resetText);
  return json({ok:true,message:'If an account exists for this email, a recovery code has been sent.'});
}
function resetPassword(d){
  const email=email_(d.email),code=text_(d.code,12),password=String(d.password||'');
  if(!email||!/^[0-9]{6}$/.test(code)||password.length<8||password.length>128)return json({ok:false,error:'Invalid or incomplete recovery request.'});
  if(throttle_('recovery',email,MAX_FAILED_ATTEMPTS))return json({ok:false,error:'Too many recovery attempts. Please request a new code later.'});
  const p=findPartnerByEmail(email);
  if(!p||!p.resetCodeHash||!p.resetExpires)return json({ok:false,error:'Invalid or expired recovery code.'});
  if(new Date(p.resetExpires).getTime()<Date.now())return json({ok:false,error:'This recovery code has expired. Request a new one.'});
  if(!verifyHash_(code,p.resetCodeHash)){const n=failThrottle_('recovery',email);return json({ok:false,error:n>=MAX_FAILED_ATTEMPTS?'Too many recovery attempts. Please request a new code later.':'Invalid or expired recovery code.'})}
  ss().getSheetByName('Partners').getRange(p.row,10,1,5).setValues([[cell_(hashSecret_(password)),p.createdAt,cell_(''),cell_(''),cell_('')]]); 
  clearThrottle_('recovery',email);clearThrottle_('recovery-request',email);
  return json({ok:true,message:'Password updated successfully. You can now log in.'});
}
function login(d){
  const email=email_(d.email),password=String(d.password||'');
  if(!email||!password)return json({ok:false,error:'Enter a valid email and password.'});
  if(throttle_('login',email,MAX_FAILED_ATTEMPTS))return json({ok:false,error:'Too many failed login attempts. Please try again later.'});
  const p=findPartnerByEmail(email);
  if(!p){failThrottle_('login',email);return json({ok:false,error:'Invalid email or password.'})}
  if(p.status==='Pending')return json({ok:false,error:'Your partner registration is pending approval.'});
  if(p.status!=='Approved')return json({ok:false,error:'Invalid email or password.'});
  if(!isV2Hash_(p.passwordHash))return json({ok:false,error:'Password security was upgraded. Use Forgot your password to set a new password.'});
  if(!verifyHash_(password,p.passwordHash)){const n=failThrottle_('login',email);return json({ok:false,error:n>=MAX_FAILED_ATTEMPTS?'Too many failed login attempts. Please try again later.':'Invalid email or password.'})}
  clearThrottle_('login',email);
  const session=issueSession_(p);
  return json({ok:true,sessionToken:session.token,expiresAt:session.expires,code:p.code,dashboard:getSite_()+'/partner-dashboard.html'});
}
function partner(sessionToken){
  const p=findPartnerBySession_(sessionToken);
  if(!p||p.status!=='Approved')return json({ok:false,error:'Invalid or expired session.'});
  const rs=ss().getSheetByName('Referrals').getDataRange().getValues().slice(1).filter(function(r){return r[1]===p.id});
  const validated=rs.filter(function(r){return r[7]==='Worked'});
  return json({ok:true,partner:{name:p.name,code:p.code},stats:{leads:rs.length,validated:validated.length,commission:validated.reduce(function(a,r){return a+Number(r[9]||0)},0)},referrals:rs.map(function(r){return{clientName:r[3],need:r[6],status:r[7],commission:Number(r[9]||0)}})});
}
function referral(d){
  const p=findPartnerBySession_(d.sessionToken);
  if(!p||p.status!=='Approved')return json({ok:false,error:'Invalid or expired session.'});
  if(!validClient_(d))return json({ok:false,error:'Please enter a valid client name and need.'});
  const clientEmail=d.clientEmail?email_(d.clientEmail):'';
  if(d.clientEmail&&!clientEmail)return json({ok:false,error:'Enter a valid client email.'});
  const sh=ss().getSheetByName('Referrals'),created=now(),name=text_(d.clientName,120),need=text_(d.need,1000),phone=text_(d.clientPhone,40);
  sh.appendRow([cell_(id('ref_')),cell_(p.id),cell_(p.name),cell_(name),cell_(clientEmail),cell_(phone),cell_(need),cell_('Pending'),0,0,cell_(created),cell_(created)]);
  sendHtml_(cfg_().adminEmail,'New referred client — '+name,emailShell_('NEW REFERRAL','A client was referred to you','A partner has sent a new potential client through the referral system.',infoRows_([['Partner',p.name+' · '+p.code],['Client',name],['Email',clientEmail||'Not provided'],['Phone / WhatsApp',phone||'Not provided'],['Need',need]]),'Open admin dashboard',getSite_()+'/partner-admin.html'),'Partner: '+p.name+' ('+p.code+')\\nClient: '+name+'\\nEmail: '+clientEmail+'\\nPhone: '+phone+'\\nNeed: '+need);
  return json({ok:true});
}
function clientLead(d){
  const ref=text_(d.ref,40),p=findPartnerByCode(ref);
  if(!p||p.status!=='Approved')return json({ok:false,error:'Invalid referral link'});
  if(!validClient_(d))return json({ok:false,error:'Please enter a valid name and project need.'});
  const clientEmail=email_(d.clientEmail);
  if(!clientEmail)return json({ok:false,error:'Enter a valid email address.'});
  const sh=ss().getSheetByName('Referrals'),created=now(),name=text_(d.clientName,120),need=text_(d.need,1000),phone=text_(d.clientPhone,40);
  sh.appendRow([cell_(id('ref_')),cell_(p.id),cell_(p.name),cell_(name),cell_(clientEmail),cell_(phone),cell_(need),cell_('Pending'),0,0,cell_(created),cell_(created)]);
  sendHtml_(cfg_().adminEmail,'New referred client — '+name,emailShell_('NEW REFERRAL','A client was referred to you','A partner has sent a new potential client through the referral system.',infoRows_([['Partner',p.name+' · '+p.code],['Client',name],['Email',clientEmail],['Phone / WhatsApp',phone||'Not provided'],['Need',need]]),'Open admin dashboard',getSite_()+'/partner-admin.html'),'Partner: '+p.name+' ('+p.code+')\\nClient: '+name+'\\nEmail: '+clientEmail+'\\nPhone: '+phone+'\\nNeed: '+need);
  return json({ok:true});
}
function requireAdmin_(d){return safeEq_(String(d.adminKey||''),cfg_().adminKey)}
function admin(d){
  if(!requireAdmin_(d))return json({ok:false,error:'Unauthorized'});
  const a=ss().getSheetByName('Applications').getDataRange().getValues().slice(1).filter(function(r){return r[6]==='Pending'}).map(function(r){return{id:r[0],name:r[1],email:r[2],phone:r[3],type:r[4],experience:r[5],partnerId:r[8]||''}});
  const rr=ss().getSheetByName('Referrals').getDataRange().getValues().slice(1).map(function(r){return{id:r[0],partner:r[2],clientName:r[3],need:r[6],status:r[7],amount:Number(r[8]||0)}});
  return json({ok:true,applications:a,referrals:rr});
}
function application(d){
  if(!requireAdmin_(d))return json({ok:false,error:'Unauthorized'});
  const status=['Approved','Rejected'].indexOf(String(d.status))>=0?String(d.status):'';
  if(!status)return json({ok:false,error:'Invalid application status.'});
  const sh=ss().getSheetByName('Applications'),v=sh.getDataRange().getValues();
  for(let i=1;i<v.length;i++){
    if(safeEq_(v[i][0],d.id)){
      sh.getRange(i+1,7).setValue(cell_(status));
      const partnerId=v[i][8];
      if(partnerId){
        const psh=ss().getSheetByName('Partners'),pv=psh.getDataRange().getValues();
        for(let j=1;j<pv.length;j++)if(safeEq_(pv[j][0],partnerId)){psh.getRange(j+1,7).setValue(cell_(status));break}
      }
      return json({ok:true});
    }
  }
  return json({ok:false,error:'Application not found'});
}
function referralStatus(d){
  if(!requireAdmin_(d))return json({ok:false,error:'Unauthorized'});
  const allowed=['Pending','Contacted','Worked','Not worked'],status=allowed.indexOf(String(d.status))>=0?String(d.status):'',amount=Number(d.amount||0);
  if(!status||!Number.isFinite(amount)||amount<0||amount>100000000)return json({ok:false,error:'Invalid referral update.'});
  const sh=ss().getSheetByName('Referrals'),v=sh.getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(safeEq_(v[i][0],d.id)){
    const comm=status==='Worked'?amount*.2:0;
    sh.getRange(i+1,8,1,5).setValues([[cell_(status),amount,comm,v[i][10],now()]]);
    return json({ok:true});
  }
  return json({ok:false,error:'Referral not found'});
}
function doGet(){
  try{setup();return json({ok:true,service:'partner-portal',admin:'POST only'})}
  catch(err){return json({ok:false,error:'Service configuration error.'})}
}
function doPost(e){
  try{
    setup();
    let d={};
    try{d=JSON.parse(e&&e.postData&&e.postData.contents||'{}')}catch(x){return json({ok:false,error:'Invalid request'})}
    switch(String(d.action||'')){
      case 'register':return register(d);
      case 'login':return login(d);
      case 'request-reset':return requestPasswordReset(d);
      case 'reset-password':return resetPassword(d);
      case 'partner':return partner(d.sessionToken);
      case 'referral':return referral(d);
      case 'client-lead':return clientLead(d);
      case 'admin':return admin(d);
      case 'application':return application(d);
      case 'referral-status':return referralStatus(d);
      case 'logout':{const p=findPartnerBySession_(d.sessionToken);if(p)clearSession_(p);return json({ok:true})}
      default:return json({ok:false,error:'Unknown action'});
    }
  }catch(err){return json({ok:false,error:'Request could not be processed.'})}
}
function bootstrapSecurity_(){
  const p=props_();
  if(!p.getProperty('HASH_PEPPER'))p.setProperty('HASH_PEPPER',Utilities.getUuid()+Utilities.getUuid());
  if(!p.getProperty('ADMIN_EMAIL'))p.setProperty('ADMIN_EMAIL',ADMIN_EMAIL_FALLBACK);
  if(!p.getProperty('SHEET_ID')||!p.getProperty('ADMIN_KEY'))throw new Error('Set SHEET_ID and ADMIN_KEY in Script Properties before use.');
}
