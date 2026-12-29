import { describe, expect, it, vi } from 'vitest';
import { createIntakeHandler } from '../supabase/functions/partner-intake/handler.ts';
const origin='https://descubra-sjdr.vercel.app';
const valid={contact_name:' Pessoa Teste ',business_name:' Negócio Teste ',email:' OWNER@EXAMPLE.INVALID ',phone:'',message:'',plan_slug:'basico',website:'',consent:true};
function request(value=valid,overrides={}){
  return new globalThis.Request('https://example.invalid/partner-intake',{
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(value),...overrides,
  });
}
describe('partner intake public boundary',()=>{
  it('normalizes volunteered data and handles affirmative DB result',async()=>{
    const submit=vi.fn(async()=> 'received');
    const r=await createIntakeHandler(submit)(request());
    expect(r.status).toBe(202);
    expect(await r.json()).toEqual({received:true});
    expect(submit).toHaveBeenCalledWith({contact_name:'Pessoa Teste',business_name:'Negócio Teste',email:'owner@example.invalid',phone:'',message:'',plan_slug:'basico',consent:true});
  });
  it.each([null,undefined,0,{},'x',' '.repeat(201)])('rejects malformed or nonempty honeypot %p before any write',async website=>{
    const submit=vi.fn();
    expect((await createIntakeHandler(submit)(request({...valid,website}))).status).toBe(400);
    expect(submit).not.toHaveBeenCalled();
  });
  it('rejects missing consent and invalid mail before any write',async()=>{
    const submit=vi.fn();
    for(const v of [{...valid,consent:false},{...valid,email:'invalid'}]){
      expect((await createIntakeHandler(submit)(request(v))).status).toBe(400);
    }
    expect(submit).not.toHaveBeenCalled();
  });
  it('rejects oversized UTF-8 in an untrusted stream before a write',async()=>{
    const submit=vi.fn();
    const body=new globalThis.ReadableStream({start(c){
      const encoder=new globalThis.TextEncoder();
      c.enqueue(encoder.encode('é'.repeat(2100)));c.close();
    }});
    const r=await createIntakeHandler(submit)(request(valid,{body,duplex:'half'}));
    expect(r.status).toBe(413);
    expect(submit).not.toHaveBeenCalled();
  });
  it('rejects invalid origin, path masquerading as origin and other methods',async()=>{
    const submit=vi.fn(),handler=createIntakeHandler(submit);
    for(const o of ['https://other.invalid',origin+'/arbitrary','https://descubra-sjdr-abc-pedroeferraz-1272s-projects.vercel.app:444']){
      expect((await handler(request(valid,{headers:{origin:o,'content-type':'application/json'}}))).status).toBe(403);
    }
    expect((await handler(request(valid,{method:'GET',body:undefined}))).status).toBe(405);
    expect(submit).not.toHaveBeenCalled();
  });
  it('allows a verified preview-origin preflight without invoking DB',async()=>{
    const submit=vi.fn(),o='https://descubra-sjdr-abc-pedroeferraz-1272s-projects.vercel.app';
    const r=await createIntakeHandler(submit)(request(valid,{method:'OPTIONS',body:undefined,headers:{origin:o}}));
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-origin')).toBe(o);
    expect(submit).not.toHaveBeenCalled();
  });
  it.each([['rate_limited',429],['invalid_request',400],['service_unavailable',503],['unexpected',503]])('fails closed for %s',async (result,status)=>{
    const r=await createIntakeHandler(vi.fn(async()=>result))(request());
    expect(r.status).toBe(status);
    expect((await r.json()).received).toBeUndefined();
  });
  it('does not leak unexpected private exception details',async()=>{
    const r=await createIntakeHandler(async()=>{throw new Error('private detail');})(request());
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({error:'service_unavailable'});
  });
});
