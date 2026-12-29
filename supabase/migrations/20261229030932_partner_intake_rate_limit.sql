-- Prepared for isolated review only. Deploy the RPC before the corresponding
-- Edge Function; retain the old Edge version for rollback. No data rewritten.
begin;
create index leads_contact_recent_idx
  on public.leads (lower(btrim(contact)), created_at desc);

create function public.submit_partner_interest(
  p_contact_name text, p_business_name text, p_email text,
  p_phone text, p_message text, p_plan_slug text, p_consent boolean
) returns text
language plpgsql volatile security invoker set search_path = ''
as $$
declare
  canonical_email text := lower(btrim(p_email));
  intake_time timestamptz;
  recent_count integer;
begin
  if p_consent is distinct from true
      or p_contact_name is null or char_length(btrim(p_contact_name)) not between 2 and 120
      or p_business_name is null or char_length(btrim(p_business_name)) not between 2 and 160
      or canonical_email is null or char_length(canonical_email) > 254
      or canonical_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
      or p_phone is null or char_length(btrim(p_phone)) > 30
      or p_message is null or char_length(btrim(p_message)) > 1000
      or p_plan_slug is null or char_length(btrim(p_plan_slug)) > 100
  then return 'invalid_request';
  end if;
  -- PostgREST invokes this VOLATILE function in READ COMMITTED. Explicitly
  -- reject other isolation levels instead of counting a stale snapshot.
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'partner intake requires read committed' using errcode='25000';
  end if;
  -- Serialize submissions for the same normalized email across workers.
  -- Hash collisions only serialize unrelated submissions; they don't mix records.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('sjdr-partner-intake:' || canonical_email, 0)
  );
  intake_time := pg_catalog.clock_timestamp();
  select count(*) into recent_count
  from (select 1 from public.leads
    where lower(btrim(contact))=canonical_email
      and created_at >= intake_time - interval '24 hours'
    limit 2) as recent;
  if recent_count >= 2 then return 'rate_limited'; end if;
  insert into public.leads
    (name,contact,contact_name,phone,message,plan_slug,consent_at,stage,created_at)
  values (btrim(p_business_name), canonical_email,btrim(p_contact_name),
    nullif(btrim(p_phone),''),nullif(btrim(p_message),''),
    nullif(btrim(p_plan_slug),''),intake_time,'prospect',intake_time);
  return 'received';
end;
$$;
revoke all on function public.submit_partner_interest(text,text,text,text,text,text,boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_partner_interest(text,text,text,text,text,text,boolean)
  to service_role;
comment on function public.submit_partner_interest(text,text,text,text,text,text,boolean)
  is 'Service-role-only public form write: per-normalized-email transaction lock and two submissions per rolling 24h. Does not prevent distributed spam, send messages or charge payments.';
commit;
