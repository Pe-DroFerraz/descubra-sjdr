// Request boundary is independently testable without a database or external send.
type Interest = {
  contact_name:string;business_name:string;email:string;phone:string;
  message:string;plan_slug:string;consent:true;
};
type IntakeResult = 'received' | 'rate_limited' | 'invalid_request' | 'service_unavailable';
type Submit = (interest:Interest)=>Promise<IntakeResult>;
const allowedOrigins = new Set([
  'https://descubra-sjdr.vercel.app',
  'https://descubra-sjdr-pedroeferraz-1272s-projects.vercel.app',
]);
const limit = 4000;
const json = (data:unknown, status=200, origin?:string) => new Response(JSON.stringify(data), {
  status, headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'Vary':'Origin',...(origin?{'Access-Control-Allow-Origin':origin}:{}),
  },
});
function originAllowed(origin:string) {
  if(allowedOrigins.has(origin))return true;
  try {
    const u=new URL(origin);
    return u.origin===origin && u.protocol==='https:' && u.port==='' &&
      /^descubra-sjdr-[a-z0-9]+-pedroeferraz-1272s-projects\.vercel\.app$/.test(u.hostname);
  } catch{return false;}
}
const text=(v:unknown,max:number)=>typeof v==='string'&&[...v.trim()].length<=max?v.trim():null;
class TooLarge extends Error {}
async function boundedJson(req:Request):Promise<unknown> {
  const length=req.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))throw new TooLarge();
  if(!req.body)throw new Error('missing body');
  const reader=req.body.getReader();
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,raw='';
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>limit){void reader.cancel().catch(()=>{});throw new TooLarge();}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    return JSON.parse(raw);
  } finally {reader.releaseLock();}
}
export function createIntakeHandler(submit:Submit){
  return async(req:Request):Promise<Response>=>{
    const origin=req.headers.get('origin')??'';
    if(!originAllowed(origin))return json({error:'origin_not_allowed'},403);
    const headers={
      'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info',
      'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Max-Age':'3600','Vary':'Origin',
    };
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(req.method!=='POST')return json({error:'method_not_allowed'},405,origin);
    if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
      return json({error:'invalid_request'},400,origin);
    let body:Record<string,unknown>;
    try {
      const value=await boundedJson(req);
      if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('bad request');
      body=value as Record<string,unknown>;
    } catch(e){return e instanceof TooLarge?json({error:'payload_too_large'},413,origin):json({error:'invalid_request'},400,origin);}
    const contact=text(body.contact_name,120),business=text(body.business_name,160);
    const email=text(body.email,254)?.toLowerCase(),phone=text(body.phone,30);
    const message=text(body.message,1000),plan=text(body.plan_slug,100);
    if(body.website!==''||body.consent!==true||!contact||[...contact].length<2||!business||[...business].length<2||
      !email||[...email].length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||
      phone===null||message===null||plan===null)return json({error:'invalid_request'},400,origin);
    let result:IntakeResult;
    try {result=await submit({contact_name:contact,business_name:business,email,phone,message,plan_slug:plan,consent:true});}
    catch {return json({error:'service_unavailable'},503,origin);}
    if(result==='received')return json({received:true},202,origin);
    if(result==='rate_limited')return json({error:'rate_limited'},429,origin);
    if(result==='invalid_request')return json({error:'invalid_request'},400,origin);
    return json({error:'service_unavailable'},503,origin);
  };
}
