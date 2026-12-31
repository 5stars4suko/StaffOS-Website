import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const assets=new Map([
 ['/','marketing.html'],['/features','marketing.html'],['/docs','marketing.html'],['/support','marketing.html'],['/faq','marketing.html'],['/changelog','marketing.html'],['/privacy','marketing.html'],['/terms','marketing.html'],['/status','marketing.html'],['/install','marketing.html'],['/dashboard','dashboard.html'],['/demo','dashboard.html'],
 ['/marketing.css','marketing.css'],['/marketing.js','marketing.js'],['/dashboard.css','dashboard.css'],['/dashboard.js','dashboard.js'],['/demo.js','demo.js'],['/brand-logo','brand-logo.png'],['/favicon.ico','brand-logo.png']
]);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png'};
const gatewayPath=(p,m)=>
 (m==='GET'&&['/auth/login','/auth/callback','/api/session','/api/guilds'].includes(p))||
 (m==='POST'&&p==='/api/logout')||
 (m==='GET'&&/^\/api\/guild\/\d{16,22}\/state$/.test(p))||
 (m==='POST'&&/^\/api\/guild\/\d{16,22}\/action$/.test(p));
function origin(value,label,{localHttp=false,privateHttp=false}={}){
 let u;try{u=new URL(value);}catch{throw Error(label+' must be an absolute HTTP(S) origin.');}
 if(u.username||u.password||u.pathname!=='/'||u.search||u.hash||!['http:','https:'].includes(u.protocol))throw Error(label+' must be an HTTP(S) origin without path, query or credentials.');
 if(u.protocol==='http:'&&!privateHttp&&!(localHttp&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw Error(label+' requires HTTPS outside local testing.');
 return u;
}
function publicLink(value,{discord=false}={}){
 if(!value)return null;let u;
 try{u=new URL(value);}catch{throw Error('Invalid public link.');}
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Public links must use HTTPS.');
 if(discord&&(!['discord.com','www.discord.com'].includes(u.hostname)||!['/oauth2/authorize','/api/oauth2/authorize','/application-directory','/discovery/applications'].some(p=>u.pathname===p||u.pathname.startsWith(p+'/'))))throw Error('DISCORD_ADD_URL must be an official Discord install link.');
 return u.href;
}
export function config(env=process.env){
 const port=Number(env.PORT||8080);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be 1–65535.');
 const publicOrigin=origin(env.PUBLIC_URL||'http://localhost:'+port,'PUBLIC_URL',{localHttp:true});
 const upstream=env.BOT_BACKEND_URL?origin(env.BOT_BACKEND_URL,'BOT_BACKEND_URL',{privateHttp:true}):null;
 if(upstream&&upstream.origin===publicOrigin.origin)throw Error('BOT_BACKEND_URL must point to the separate bot service, not back to this website.');
 let add=publicLink(env.DISCORD_ADD_URL,{discord:true});
 if(!add&&env.DISCORD_CLIENT_ID){
  if(!/^\d{16,22}$/.test(env.DISCORD_CLIENT_ID))throw Error('DISCORD_CLIENT_ID must be a Discord application ID.');
  add='https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,scope:'bot applications.commands',permissions:'0'});
 }
 return {port,publicOrigin,upstream,add,support:publicLink(env.SUPPORT_URL)};
}
export function parseRoute(raw){
 if(typeof raw!=='string'||!raw.startsWith('/')||raw.startsWith('//')||raw.includes('\\')||raw.includes('#'))return null;
 try{const u=new URL(raw,'http://local.invalid');if(u.origin!=='http://local.invalid'||u.pathname.includes('%')||raw.split('?')[0]!==u.pathname)return null;return u;}catch{return null;}
}
export function redirectLocation(raw,path){
 if(typeof raw!=='string')return null;
 if(path==='/auth/login'){
  try{const u=new URL(raw);if(u.origin==='https://discord.com'&&u.pathname==='/oauth2/authorize'&&!u.username&&!u.password)return u.href;}catch{}
 }
 if(path==='/auth/callback'&&(raw==='/'||raw==='/?signin=failed'))return raw==='/'?'/dashboard':'/dashboard?signin=failed';
 return null;
}
const maxBody=32768,maxResponse=16*1024*1024;
async function collect(req){
 if(Number(req.headers['content-length']||0)>maxBody)throw Object.assign(Error('Request is too large.'),{status:413});
 let n=0,parts=[];for await(const chunk of req){n+=Buffer.byteLength(chunk);if(n>maxBody)throw Object.assign(Error('Request is too large.'),{status:413});parts.push(Buffer.from(chunk));}return Buffer.concat(parts);
}
const allowedRequest=['cookie','origin','content-type','accept','x-staffos-csrf','x-staffos-request-id'];
export function forwardHeaders(headers,body,method){
 const result={};
 for(const key of allowedRequest)if(typeof headers[key]==='string')result[key]=headers[key];
 if(method==='POST')result['content-length']=String(body.length);
 return result;
}
export function upstreamRequest(url,{method='GET',headers={},body=Buffer.alloc(0)}={}){
 return new Promise((resolve,reject)=>{
  const transport=url.protocol==='https:'?https:http;
  const req=transport.request(url,{method,headers,timeout:25000},res=>{
   let n=0,parts=[];
   res.on('data',chunk=>{n+=chunk.length;if(n>maxResponse){res.destroy(Error('Response too large.'));return;}parts.push(chunk);});
   res.once('error',reject);
   res.once('end',()=>resolve({status:res.statusCode??502,headers:res.headers,body:Buffer.concat(parts)}));
  });
  req.once('timeout',()=>req.destroy(Error('Upstream timeout.')));req.once('error',reject);req.end(body);
 });
}
function securityHeaders(secure){
 return {'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",...(secure?{'Strict-Transport-Security':'max-age=31536000'}:{})};
}
export async function createWebsite(c,{request=upstreamRequest}={}){
 const files=new Map();for(const filename of new Set(assets.values()))files.set(filename,await fs.readFile(new URL('./public/'+filename,import.meta.url)));
 const secured=securityHeaders(c.publicOrigin.protocol==='https:');
 let pending=0;
 const handler=async(req,res)=>{
  for(const [k,v] of Object.entries(secured))res.setHeader(k,v);
  res.setHeader('Cache-Control','no-store');
  const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const path=parseRoute(req.url),m=req.method;
  if(!path)return json(400,{error:'Invalid route.'});
  try{
   if(m==='GET'&&path.pathname==='/site-config')return json(200,{addUrl:c.add,supportUrl:c.support,backendConfigured:!!c.upstream});
   if(m==='GET'&&path.pathname==='/health')return json(200,{ok:true});
   if(m==='GET'&&path.pathname==='/status-data'){
    if(!c.upstream)return json(200,{status:'unconfigured',checkedAt:new Date().toISOString()});
    try{const [h,r]=await Promise.all([request(new URL('/health',c.upstream)),request(new URL('/ready',c.upstream))]);const health=JSON.parse(h.body.toString());return json(200,{status:h.status===200&&r.status===200&&health.dashboardReady===true?'available':'degraded',checkedAt:new Date().toISOString()});}
    catch{return json(200,{status:'unreachable',checkedAt:new Date().toISOString()});}
   }
   if((m==='GET'||m==='HEAD')&&assets.has(path.pathname)){
    const filename=assets.get(path.pathname),body=files.get(filename),ext=filename.split('.').at(-1);
    res.writeHead(200,{'Content-Type':mime[ext],'Content-Length':body.length,'Cache-Control':ext==='html'?'no-store':'public, max-age=3600'});return res.end(m==='HEAD'?undefined:body);
   }
   if(!gatewayPath(path.pathname,m))return json(404,{error:'Page not found.'});
   if(m==='POST'&&req.headers.origin!==c.publicOrigin.origin)return json(403,{error:'Request origin could not be verified.'});
   if(!c.upstream){
    if(path.pathname==='/api/session')return json(200,{authenticated:false,dashboardReady:false,message:'The live bot backend is not configured. The public demo remains available.'});
    return json(503,{error:'The live StaffOS bot backend is not connected.'});
   }
   if(m==='POST'&&!String(req.headers['content-type']??'').toLowerCase().startsWith('application/json'))return json(415,{error:'Send JSON.'});
   if(pending>=80)return json(503,{error:'The gateway is busy. Please try again.'});
   const body=m==='POST'?await collect(req):Buffer.alloc(0);
   pending++;
   let result;
   try{result=await request(new URL(path.pathname+path.search,c.upstream),{method:m,headers:forwardHeaders(req.headers,body,m),body});}
   finally{pending--;}
   if(result.status>=300&&result.status<400){
    const destination=redirectLocation(result.headers.location,path.pathname);
    if(!destination)return json(502,{error:'Unexpected sign-in redirect.'});
    if(result.headers['set-cookie'])res.setHeader('Set-Cookie',result.headers['set-cookie']);
    res.writeHead(result.status,{Location:destination});return res.end();
   }
   if(result.headers['set-cookie'])res.setHeader('Set-Cookie',result.headers['set-cookie']);
   // Only JSON crosses this gateway. Never mount upstream HTML or arbitrary paths.
   if(!String(result.headers['content-type']??'').startsWith('application/json'))return json(502,{error:'Unexpected response from StaffOS backend.'});
   res.writeHead(result.status,{'Content-Type':'application/json; charset=utf-8'});return res.end(result.body);
  }catch(e){if(res.headersSent){res.destroy();return;}return json(e.status??502,{error:e.status?e.message:'Could not reach StaffOS. Check the bot service or try again.'});}
 };
 const server=http.createServer(handler);server.requestTimeout=30000;server.headersTimeout=15000;server.keepAliveTimeout=5000;return {server,handler};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const c=config();const {server}=await createWebsite(c);
 server.listen(c.port,'0.0.0.0',()=>console.log('StaffOS Website listening on '+c.port+' — '+(c.upstream?'backend gateway configured':'public/demo mode')));
 const stop=()=>server.close(()=>process.exit(0));process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
