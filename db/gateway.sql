-- Only the authenticated edge handler may read the full workspace.
revoke execute on function public.sdo_records(bigint,uuid,jsonb) from authenticated,anon,public;
create table sdo_private.staff (
 user_id uuid primary key references auth.users on delete cascade,
 role text not null check(role in ('frontdesk','staff','records')),
 office text, check ((role='staff')=(office is not null))
);
alter table sdo_private.staff enable row level security;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('sdo-files','sdo-files',false,5242880,array['application/pdf','image/jpeg','image/png']);

create function public.sdo_gateway(actor_id uuid, mode text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 identity_email text;
 access_role text:='public';
 assigned text;
 w sdo_private.workspace;
 target uuid;
begin
 if actor_id is not null then
  select lower(email) into strict identity_email from auth.users where id=actor_id and email_confirmed_at is not null and not is_anonymous and deleted_at is null;
  delete from sdo_private.invites where email=identity_email and exists(select from auth.users where id=actor_id and confirmation_sent_at is not null);
  if found then insert into sdo_private.operators values(actor_id) on conflict do nothing; end if;
  if exists(select from sdo_private.operators where user_id=actor_id) then access_role:='admin';
  else
   select role,office into access_role,assigned from sdo_private.staff where user_id=actor_id;
   access_role:=coalesce(access_role,'public');
  end if;
 end if;
 if mode='read' then
  select * into strict w from sdo_private.workspace;
  return jsonb_build_object('state',w.body,'revision',w.revision,'role',access_role,'officeId',assigned,'email',identity_email);
 end if;
 if actor_id is null then raise insufficient_privilege; end if;
 if mode='save' then
  if access_role is distinct from args->>'role' or assigned is distinct from args->>'officeId' then raise insufficient_privilege; end if;
  update sdo_private.workspace set body=args->'state',revision=revision+1 where revision=(args->>'revision')::bigint returning * into w;
  if not found then return '-1'::jsonb; end if;
  insert into sdo_private.commits(operation,actor,revision) values((args->>'operation')::uuid,actor_id,w.revision);
  return to_jsonb(w.revision);
 end if;
 if access_role <> 'admin' then raise insufficient_privilege; end if;
 if mode='assign' then
  select id into strict target from auth.users where lower(email)=lower(trim(args->>'email')) and email_confirmed_at is not null and not is_anonymous and deleted_at is null;
  if exists(select from sdo_private.operators where user_id=target) then raise insufficient_privilege; end if;
  if args->>'role'='staff' and not exists(select from sdo_private.workspace w1, jsonb_array_elements(w1.body->'offices') o where o->>'id'=args->>'officeId') then raise exception 'Unknown office'; end if;
  delete from sdo_private.staff where user_id=target;
  if args->>'role'<>'public' then
   insert into sdo_private.staff values(target,args->>'role',case when args->>'role'='staff' then args->>'officeId' end);
  end if;
 elsif mode<>'list' then raise insufficient_privilege; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('email',u.email,'role',s.role,'officeId',s.office)) from sdo_private.staff s join auth.users u on u.id=s.user_id),'[]');
end $$;
revoke all on function public.sdo_gateway(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.sdo_gateway(uuid,text,jsonb) to service_role;
