-- Run in the original Lovable Cloud SQL editor. Preserve all demo data.
begin;
do $lockdown$
declare
  target text;
  policy_name text;
  routine regprocedure;
  secured integer := 0;
begin
  foreach target in array array[
    'demo_offices',
    'demo_people',
    'demo_appointments',
    'demo_visits',
    'demo_documents',
    'demo_surveys',
    'demo_tasks',
    'demo_partners',
    'demo_holidays',
    'demo_notifications',
    'demo_audit',
    'demo_sync_meta',
    'demo_sync_receipts'
  ] loop
    if to_regclass(format('public.%I', target)) is null then continue; end if;
    execute format('alter table public.%I enable row level security', target);
    execute format('revoke all privileges on table public.%I from public, anon, authenticated', target);
    for policy_name in
      select policyname from pg_policies
      where schemaname='public' and tablename=target
        and policyname in (target || '_access','demo_meta_read','demo_meta_update',
                           'demo_receipts_read','demo_receipts_insert')
    loop
      execute format('drop policy %I on public.%I', policy_name, target);
    end loop;
    if has_table_privilege('anon',format('public.%I',target),'SELECT,INSERT,UPDATE,DELETE')
       or has_table_privilege('authenticated',format('public.%I',target),'SELECT,INSERT,UPDATE,DELETE') then
      raise exception 'Unexpected inherited access on %',target;
    end if;
    secured := secured + 1;
  end loop;
  if secured=0 then raise exception 'No legacy tables found. Check the project.'; end if;
  for routine in select oid::regprocedure from pg_proc
    where pronamespace='public'::regnamespace and proname in ('demo_snapshot','demo_commit') and prokind='f'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated',routine);
  end loop;
  raise notice 'Secured % legacy tables',secured;
end $lockdown$;
commit;

select tablename,rowsecurity,
  has_table_privilege('anon',format('public.%I',tablename),'SELECT,INSERT,UPDATE,DELETE') as guest_access,
  has_table_privilege('authenticated',format('public.%I',tablename),'SELECT,INSERT,UPDATE,DELETE') as user_access
from pg_tables where schemaname='public' and tablename in ('demo_offices', 'demo_people', 'demo_appointments', 'demo_visits', 'demo_documents', 'demo_surveys', 'demo_tasks', 'demo_partners', 'demo_holidays', 'demo_notifications', 'demo_audit', 'demo_sync_meta', 'demo_sync_receipts')
order by tablename;
