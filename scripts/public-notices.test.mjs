import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const origin='https://descubra-sjdr.vercel.app';
let handler;
function request(method='POST', requestOrigin=origin){
  return new globalThis.Request('https://example.invalid/public-notices',{method,headers:{origin:requestOrigin}});
}
describe('public-notices PNCP adapter',()=>{
  beforeEach(async()=>{
    vi.resetModules();
    vi.stubGlobal('Deno',{serve:fn=>{handler=fn;}});
    vi.spyOn(console,'warn').mockImplementation(()=>{});
    await import('../supabase/functions/public-notices/index.ts');
  });
  afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
  it('treats 204 as a successful empty modality, not an unavailable source',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>new globalThis.Response(null,{status:204})));
    const r=await handler(request());
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({available:true,partial:false,items:[],source:'PNCP'});
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it('keeps valid results when other modalities fail, filters issuer and applies the bounded timeout',async()=>{
    const timer=vi.spyOn(globalThis,'setTimeout');
    vi.stubGlobal('fetch',vi.fn(async url=>{
      const mode=url.searchParams.get('codigoModalidadeContratacao');
      if(mode==='8') return new globalThis.Response('unavailable',{status:503});
      if(mode==='9') return new globalThis.Response(null,{status:204});
      return new globalThis.Response(JSON.stringify({data:[
        {orgaoEntidade:{cnpj:'17749896000109'},anoCompra:2026,sequencialCompra:11,numeroControlePNCP:'example-11',objetoCompra:'Publicação oficial'},
        {orgaoEntidade:{cnpj:'00000000000000'},anoCompra:2026,sequencialCompra:22,numeroControlePNCP:'excluded'}
      ]}));
    }));
    const r=await handler(request());
    const data=await r.json();
    expect(data).toMatchObject({available:true,partial:true,items:[{id:'example-11',url:'https://pncp.gov.br/app/editais/17749896000109/2026/11'}]});
    expect(timer.mock.calls.filter(call=>call[1]===15000)).toHaveLength(3);
  });
  it('reports total failure without inventing publications',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>new globalThis.Response('invalid',{status:200})));
    const r=await handler(request());
    expect(await r.json()).toMatchObject({available:false,partial:true,items:[]});
  });
  it('rejects an unrelated origin and does not fetch PNCP',async()=>{
    vi.stubGlobal('fetch',vi.fn());
    const r=await handler(request('POST','https://example.invalid'));
    expect(r.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
});
