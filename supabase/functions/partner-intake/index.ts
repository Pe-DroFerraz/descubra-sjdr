// Public interest intake. No messages or payments are initiated here.
import { createClient } from 'jsr:@supabase/supabase-js@2.57.0';
import { createIntakeHandler } from './handler.ts';

Deno.serve(createIntakeHandler(async interest=>{
  const url=Deno.env.get('SUPABASE_URL');
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)return 'service_unavailable';
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  // One DB transaction serializes the rate check and insert. No unsafe fallback
  // when the required migration is missing or the RPC cannot be reached.
  const {data,error}=await db.rpc('submit_partner_interest',{
    p_contact_name:interest.contact_name,p_business_name:interest.business_name,
    p_email:interest.email,p_phone:interest.phone,p_message:interest.message,
    p_plan_slug:interest.plan_slug,p_consent:interest.consent,
  });
  if(error)return 'service_unavailable';
  if(data==='received'||data==='rate_limited'||data==='invalid_request')return data;
  return 'service_unavailable';
}));
