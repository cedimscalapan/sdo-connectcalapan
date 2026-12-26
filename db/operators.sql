create schema sdo_private;
revoke all on schema sdo_private from public, anon, authenticated;
create table sdo_private.operators(user_id uuid primary key references auth.users on delete cascade);
create table sdo_private.invites(email text primary key);
alter table sdo_private.invites enable row level security;
create table sdo_private.workspace (
 singleton boolean primary key default true check(singleton),
 revision bigint not null default 0,
 body jsonb not null
);
insert into sdo_private.workspace(body) values
('{"seq":0,"apptSeq":1,"docSeq":1,"offices":[],"people":[],"appointments":[],"visits":[],"documents":[],"surveys":[],"tasks":[],"partners":[],"holidays":[],"notifications":[],"audit":[]}');
create table sdo_private.commits (
 operation uuid primary key, actor uuid not null, revision bigint unique not null,
 saved_at timestamptz not null default now()
);
alter table sdo_private.workspace enable row level security;
alter table sdo_private.operators enable row level security;
alter table sdo_private.commits enable row level security;

create function public.sdo_records(expected bigint default null, operation_id uuid default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid();
 current_row sdo_private.workspace;
 k text;
begin
 if not exists(select from sdo_private.operators where user_id=uid) then
  delete from sdo_private.invites where email=(select lower(email) from auth.users where id=uid and email_confirmed_at is not null and confirmation_sent_at is not null and not is_anonymous);
  if not found then raise insufficient_privilege using message='Operator access required'; end if;
  insert into sdo_private.operators values(uid);
 end if;
 if expected is null then
  select * into strict current_row from sdo_private.workspace;
  return jsonb_build_object('revision',current_row.revision,'state',current_row.body);
 end if;
 select * into strict current_row from sdo_private.workspace for update;
 if exists(select from sdo_private.commits where operation=operation_id and actor=uid and revision=expected+1) then
  return to_jsonb(expected+1);
 end if;
 if expected<>current_row.revision then return '-1'::jsonb; end if;
 foreach k in array array['offices','people','appointments','visits','documents','surveys','tasks','partners','holidays','notifications','audit'] loop
  if jsonb_typeof(payload->k) is distinct from 'array' then raise exception 'Invalid collection %', k; end if;
  if exists(select from jsonb_array_elements(payload->k) r group by coalesce(r->>'id',r->>'date','')
    having count(*)>1 or coalesce(r->>'id',r->>'date','')='') then raise exception 'Invalid key %', k; end if;
 end loop;
 foreach k in array array['seq','apptSeq','docSeq'] loop
  if jsonb_typeof(payload->k) is distinct from 'number' or (payload->>k)::bigint < (current_row.body->>k)::bigint then raise exception 'Invalid counter'; end if;
 end loop;
 update sdo_private.workspace set body=payload, revision=expected+1;
 insert into sdo_private.commits(operation,actor,revision) values(operation_id,uid,expected+1);
 return to_jsonb(expected+1);
end $$;
revoke all on function public.sdo_records(bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.sdo_records(bigint,uuid,jsonb) to authenticated;
