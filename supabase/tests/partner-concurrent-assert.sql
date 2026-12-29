do $$ begin
  if (select count(*) from public.leads where contact='race@example.invalid' and consent_at is not null) <> 2 then
    raise exception 'concurrent intake must record exactly two consented leads';
  end if;
end $$;
