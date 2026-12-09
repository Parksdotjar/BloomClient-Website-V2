import { randomUUID } from 'node:crypto';
import { fromNodeHeaders } from 'better-auth/node';
import { forms, contact, visible, validate } from './partner-application-schema.mjs';

export function createPartnerApplications({ database, auth, replayOwner, siteOrigin, siteOrigins = [siteOrigin] }) {
 database.exec('CREATE TABLE IF NOT EXISTS partner_applications (id TEXT PRIMARY KEY, type TEXT NOT NULL, created_at INTEGER NOT NULL, answers TEXT NOT NULL)');
 const insert=database.prepare('INSERT INTO partner_applications VALUES (?,?,?,?)');
 const recent=new Map();
 const send=(res,status,data)=>{const body=JSON.stringify(data); res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(body);};
 return { async handle(req,res,path) {
  if (path!=='/v1/account/partner-applications' && path!=='/v1/owner/partner-applications') return false;
  try {
   if(path.startsWith('/v1/owner/')) {
    if(req.method!=='GET') {send(res,405,{error:'Method not allowed'});return true;}
    const session=await auth.api.getSession({headers:fromNodeHeaders(req.headers)});
    if(!session || !replayOwner.authorized(session)) {send(res,403,{error:'Verified owner sign-in required'});return true;}
    const params=new URL(req.url || path,'http://localhost').searchParams;const type=params.get('type')||'';const offset=Math.max(0,Math.min(1000000,Number.parseInt(params.get('offset')||'0',10)||0));
    if(type && !Object.hasOwn(forms,type)){send(res,400,{error:'Invalid filter'});return true;}
    const rows=type ? database.prepare('SELECT id,type,created_at,answers FROM partner_applications WHERE type=? ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?').all(type,offset) : database.prepare('SELECT id,type,created_at,answers FROM partner_applications ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?').all(offset);
    send(res,200,{hasMore:rows.length>50,applications:rows.slice(0,50).map(row=>({id:row.id,type:row.type,createdAt:row.created_at,answers:JSON.parse(row.answers)}))});return true;
   }
   if(req.method!=='POST') {send(res,405,{error:'Method not allowed'});return true;}
   if(!siteOrigins.includes(req.headers.origin) || !/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) {send(res,403,{error:'Invalid request'});return true;}
   const ip=req.socket?.remoteAddress || 'unknown'; const now=Date.now();
   for(const [key,times] of recent) if(!times.some(t=>now-t<3600000)) recent.delete(key);
   const times=(recent.get(ip)||[]).filter(t=>now-t<3600000); if(times.length>=100){send(res,429,{error:'Too many applications. Please try again later.'});return true;} times.push(now);recent.set(ip,times);
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>32768){send(res,413,{error:'Application is too large.'});return true;}chunks.push(chunk);}
   let input;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{send(res,400,{error:'Invalid application.'});return true;}
   if(!input || typeof input!=='object' || Array.isArray(input)){send(res,400,{error:'Invalid application.'});return true;}
   const error=validate(input.type,input.answers,input.confirmed);if(error){send(res,400,{error});return true;}
   const clean={};for(const [key,,kind,,,] of [...forms[input.type],...contact]){const field=[...forms[input.type],...contact].find(x=>x[0]===key);if(!visible(field[4],input.answers) || (['loader','loaderOther','modpack'].includes(key)&&!visible('setup',input.answers)))continue;const value=input.answers[key];if(kind==='checks'||kind==='profiles')clean[key]=value;else if(typeof value==='string'&&value.trim())clean[key]=value.trim();}
   insert.run(randomUUID(),input.type,now,JSON.stringify(clean));send(res,201,{ok:true});return true;
  } catch(error) { console.error('partner application error',error);send(res,500,{error:'Applications are temporarily unavailable.'});return true; }
 }};
}
