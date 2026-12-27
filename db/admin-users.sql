-- Auth inserts and the associated role assignment must succeed together.
create function sdo_private.provision_account() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  meta jsonb := new.raw_app_meta_data;
  requested text := meta->>'portal_role';
  assigned text := meta->>'portal_office';
begin
  -- app_metadata is supplied by the server. Never trust user_metadata.
  if not exists(select from sdo_private.operators where user_id::text=meta->>'portal_creator')
     or requested is null or requested not in ('public','frontdesk','records','staff')
     or new.email is null or exists(select from sdo_private.invites where email=lower(new.email))
  then raise insufficient_privilege using message='Administrator approval required'; end if;
  if requested='staff' and not exists(
    select from sdo_private.workspace w, jsonb_array_elements(w.body->'offices') o
    where o->>'id'=assigned
  ) then raise exception 'Unknown office'; end if;
  if requested<>'public' then
    insert into sdo_private.staff(user_id,role,office)
    values(new.id,requested,case when requested='staff' then assigned end);
  end if;
  return new;
end $$;
revoke all on function sdo_private.provision_account() from public,anon,authenticated;
create trigger portal_admin_provision after insert on auth.users
for each row execute function sdo_private.provision_account();
create or replace function public.sdo_gateway(actor_id uuid, mode text, args jsonb default '{}')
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
