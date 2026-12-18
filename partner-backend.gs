const SHEET_ID='PASTE_GOOGLE_SHEET_ID_HERE';
const ADMIN_KEY='CHANGE_THIS_ADMIN_KEY';
const EMAIL='salahbouddat7@gmail.com';

function ss(){return SpreadsheetApp.openById(SHEET_ID)}
function setup(){const s=ss();[['Partners',['id','name','email','phone','type','experience','status','code','token','passwordHash','createdAt','resetCodeHash','resetExpires']],['Referrals',['id','partnerId','partnerName','clientName','clientEmail','clientPhone','need','status','amount','commission','createdAt','updatedAt']],['Applications',['id','name','email','phone','type','experience','status','createdAt']]].forEach(([n,h])=>{let sh=s.getSheetByName(n)||s.insertSheet(n);if(sh.getLastRow()===0){sh.appendRow(h);return}if(n==='Partners'&&sh.getLastColumn()===10&&String(sh.getRange(1,10).getValue())==='createdAt'){sh.insertColumnBefore(10)}const heads=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),h.length)).getValues()[0].map(String);h.forEach((x,i)=>{if(heads[i]!==x)sh.getRange(1,i+1).setValue(x)})})}
function json(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}
function now(){return new Date().toISOString()}
function id(p){return p+Utilities.getUuid().slice(0,8)}
function getSite_(){return 'https://salah-portfolio-eta.vercel.app'}
function hashPassword_(password){
  const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(password),Utilities.Charset.UTF_8);
  return bytes.map(b=>(b<0?b+256:b).toString(16).padStart(2,'0')).join('');
}

function doGet(e){
  setup();
  const a=e.parameter.action||'';
  if(a==='partner')return partner(e.parameter.token);
  if(a==='admin')return admin(e.parameter.key);
  return json({ok:true,service:'partner-portal'});
}

function doPost(e){
  setup();
  let d={};
  try{d=JSON.parse(e.postData.contents||'{}')}catch(x){return json({ok:false,error:'Invalid request'})}
  if(d.action==='register')return register(d);
  if(d.action==='login')return login(d);
  if(d.action==='request-reset')return requestPasswordReset(d);
  if(d.action==='reset-password')return resetPassword(d);
  if(d.action==='referral')return referral(d);
  if(d.action==='client-lead')return clientLead(d);
  if(d.adminKey!==ADMIN_KEY)return json({ok:false,error:'Unauthorized'});
  if(d.action==='application')return application(d);
  if(d.action==='referral-status')return referralStatus(d);
  return json({ok:false,error:'Unknown action'});
}

function register(d){
  if(!d.name||!d.email||!d.phone||!d.type||!d.password)return json({ok:false,error:'Please complete all required fields, including a password.'});
  if(String(d.password).length<8)return json({ok:false,error:'Password must be at least 8 characters.'});
  const existing=findPartnerByEmail(d.email);
  if(existing)return json({ok:false,error:'An account already exists for this email. Use Login instead.'});

  const partnerId=id('p_');
  const code='S'+Math.random().toString(36).slice(2,8).toUpperCase();
  const token=Utilities.getUuid();
  const created=now();
  const p=ss().getSheetByName('Partners');
  p.appendRow([partnerId,d.name,d.email,d.phone,d.type,'','Approved',code,token,hashPassword_(d.password),created,'','']);

  const a=ss().getSheetByName('Applications');
  a.appendRow([id('reg_'),d.name,d.email,d.phone,d.type,'','Registered',created]);

  const dashboard=getSite_()+'/partner-dashboard.html?ref='+encodeURIComponent(code)+'&token='+encodeURIComponent(token);
  const adminMessage='New partner registration.\\n\\nName: '+d.name+'\\nEmail: '+d.email+'\\nPhone: '+d.phone+'\\nType: '+d.type+'\\nPartner code: '+code+'\\nRegistered: '+created+'\\n\\nDashboard: '+dashboard;
  MailApp.sendEmail(EMAIL,'New partner registration — '+d.name,adminMessage);

  const welcome='Welcome '+d.name+'!\\n\\nYour partner account is now active.\\n\\nPartner code: '+code+'\\nDashboard: '+dashboard+'\\n\\nShare your referral link from the dashboard. You earn 20% on completed and paid projects attributed to you.\\n\\n— Salah Iddine BOUDDAT';
  MailApp.sendEmail(d.email,'Your partner account is ready — '+code,welcome);

  return json({ok:true,code:code,dashboard:dashboard});
}

function requestPasswordReset(d){
  const email=String(d.email||'').trim().toLowerCase();
  if(!email)return json({ok:false,error:'Enter your email address.'});
  const p=findPartnerByEmail(email);
  if(!p)return json({ok:true,message:'If an account exists for this email, a recovery code has been sent.'});
  const code=String(Math.floor(100000+Math.random()*900000));
  const expires=new Date(Date.now()+15*60*1000).toISOString();
  const sh=ss().getSheetByName('Partners');
  sh.getRange(p.row,12,1,2).setValues([[hashPassword_(code),expires]]);
  MailApp.sendEmail(p.email,'Partner password recovery — Salah Iddine BOUDDAT',
    'Your password recovery code is: '+code+'\\n\\nThis code expires in 15 minutes.\\n\\nIf you did not request this, you can ignore this email.\\n\\n— Salah Iddine BOUDDAT');
  return json({ok:true,message:'If an account exists for this email, a recovery code has been sent.'});
}

function resetPassword(d){
  const email=String(d.email||'').trim().toLowerCase();
  const code=String(d.code||'').trim();
  const password=String(d.password||'');
  if(!email||!code||!password)return json({ok:false,error:'Complete all recovery fields.'});
  if(password.length<8)return json({ok:false,error:'Password must be at least 8 characters.'});
  const p=findPartnerByEmail(email);
  if(!p||!p.resetCodeHash||!p.resetExpires)return json({ok:false,error:'Invalid or expired recovery code.'});
  if(new Date(p.resetExpires).getTime()<Date.now())return json({ok:false,error:'This recovery code has expired. Request a new one.'});
  if(hashPassword_(code)!==p.resetCodeHash)return json({ok:false,error:'Invalid or expired recovery code.'});
  const sh=ss().getSheetByName('Partners');
  sh.getRange(p.row,10,1,4).setValues([[hashPassword_(password),p.createdAt,'','']]);
  return json({ok:true,message:'Password updated successfully. You can now log in.'});
}

function login(d){
  if(!d.email||!d.password)return json({ok:false,error:'Enter your email and password.'});
  const p=findPartnerByEmail(d.email);
  if(!p||p.status!=='Approved')return json({ok:false,error:'Invalid email or password.'});
  if(!p.passwordHash)return json({ok:false,error:'This account was created before password login was enabled. Please register again with a new email or ask Salah to reset your account.'});
  if(hashPassword_(d.password)!==p.passwordHash)return json({ok:false,error:'Invalid email or password.'});
  const dashboard=getSite_()+'/partner-dashboard.html?ref='+encodeURIComponent(p.code)+'&token='+encodeURIComponent(p.token);
  return json({ok:true,dashboard:dashboard});
}

function findPartnerByEmail(email){
  const v=ss().getSheetByName('Partners').getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(String(v[i][2]).toLowerCase()===String(email).toLowerCase())return{id:v[i][0],name:v[i][1],email:v[i][2],phone:v[i][3],type:v[i][4],status:v[i][6],code:v[i][7],token:v[i][8],passwordHash:v[i][9],createdAt:v[i][10],resetCodeHash:v[i][11]||'',resetExpires:v[i][12]||'',row:i+1};
  return null;
}
function findPartnerByEmailAndCode(email,code){
  const p=findPartnerByEmail(email);
  if(p&&String(p.code).toUpperCase()===String(code).toUpperCase()&&p.status==='Approved')return p;
  return null;
}
function findPartner(token){
  const v=ss().getSheetByName('Partners').getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(v[i][8]===token)return{id:v[i][0],name:v[i][1],email:v[i][2],status:v[i][6],code:v[i][7],token:v[i][8]};
  return null;
}
function findPartnerByCode(code){
  const v=ss().getSheetByName('Partners').getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(v[i][7]===code)return{id:v[i][0],name:v[i][1],email:v[i][2],status:v[i][6],code:v[i][7],token:v[i][8]};
  return null;
}

function partner(token){
  const p=findPartner(token);
  if(!p)return json({ok:false,error:'Invalid partner token'});
  const rs=ss().getSheetByName('Referrals').getDataRange().getValues().slice(1).filter(r=>r[1]===p.id);
  const validated=rs.filter(r=>r[7]==='Worked');
  return json({ok:true,partner:{name:p.name,code:p.code},stats:{leads:rs.length,validated:validated.length,commission:validated.reduce((a,r)=>a+Number(r[9]||0),0)},referrals:rs.map(r=>({clientName:r[3],need:r[6],status:r[7],commission:Number(r[9]||0)}))});
}

function referral(d){
  const p=findPartner(d.token);
  if(!p||p.status!=='Approved')return json({ok:false,error:'Invalid partner'});
  const sh=ss().getSheetByName('Referrals');
  sh.appendRow([id('ref_'),p.id,p.name,d.clientName,d.clientEmail||'',d.clientPhone||'',d.need,'Pending',0,0,now(),now()]);
  MailApp.sendEmail(EMAIL,'New referred client — '+d.clientName,'Partner: '+p.name+' ('+p.code+')\\nClient: '+d.clientName+'\\nEmail: '+(d.clientEmail||'')+'\\nPhone: '+(d.clientPhone||'')+'\\nNeed: '+d.need);
  return json({ok:true});
}

function clientLead(d){
  const p=findPartnerByCode(d.ref);
  if(!p||p.status!=='Approved')return json({ok:false,error:'Invalid referral link'});
  const sh=ss().getSheetByName('Referrals');
  sh.appendRow([id('ref_'),p.id,p.name,d.clientName,d.clientEmail||'',d.clientPhone||'',d.need,'Pending',0,0,now(),now()]);
  MailApp.sendEmail(EMAIL,'New referred client — '+d.clientName,'Partner: '+p.name+' ('+p.code+')\\nClient: '+d.clientName+'\\nEmail: '+(d.clientEmail||'')+'\\nPhone: '+(d.clientPhone||'')+'\\nNeed: '+d.need);
  return json({ok:true});
}

function referralStatus(d){
  const sh=ss().getSheetByName('Referrals'),v=sh.getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(v[i][0]===d.id){
    const amount=Number(d.amount||0),comm=d.status==='Worked'?amount*.2:0;
    sh.getRange(i+1,8,1,5).setValues([[d.status,amount,comm,v[i][10],now()]]);
    return json({ok:true});
  }
  return json({ok:false,error:'Referral not found'});
}

function admin(key){
  if(key!==ADMIN_KEY)return json({ok:false,error:'Unauthorized'});
  const a=ss().getSheetByName('Applications').getDataRange().getValues().slice(1).filter(r=>r[6]==='Pending').map(r=>({id:r[0],name:r[1],email:r[2],phone:r[3],type:r[4],experience:r[5]}));
  const rr=ss().getSheetByName('Referrals').getDataRange().getValues().slice(1).map(r=>({id:r[0],partner:r[2],clientName:r[3],need:r[6],status:r[7],amount:r[8]}));
  return json({ok:true,applications:a,referrals:rr});
}

function application(d){
  const sh=ss().getSheetByName('Applications'),v=sh.getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(v[i][0]===d.id){sh.getRange(i+1,7).setValue(d.status);return json({ok:true})}
  return json({ok:false,error:'Application not found'});
}