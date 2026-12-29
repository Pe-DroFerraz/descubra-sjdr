-- A real separate connection, same normalized address.
set role service_role;
select public.submit_partner_interest('Pessoa','Empresa',' Race@Example.Invalid ','','','',true);
