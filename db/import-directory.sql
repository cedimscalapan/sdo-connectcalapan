with catalog as (
 select o.*,row_number() over(partition by floor order by code)-1 as pos,
 (select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'minutes',15,'requirements','[]'::jsonb,'keywords','[]'::jsonb)) from public.services s where s.office_id=o.id and s.archived_at is null) services_json,
 (select min(opens_at) from public.services where office_id=o.id) opening,
 (select max(closes_at) from public.services where office_id=o.id) closing
 from public.offices o where archived_at is null
)
update sdo_private.workspace set body=jsonb_set(body,'{offices}',(select jsonb_agg(jsonb_build_object(
'id',code,'name',name,'room','','floor',floor,'way',coalesce(directions,''),'head','','phone','','email','',
'open',left(opening::text,5),'close',left(closing::text,5),'services',coalesce(services_json,'[]'::jsonb),
'map',jsonb_build_object('x',10+135*(pos%3),'y',10+110*(pos/3),'w',120,'h',95)) order by code='records' desc,code) from catalog))
where revision=0 and body->'offices'='[]'::jsonb;
