-- Run once in the SQL Editor of a dedicated Supabase project. Safe to re-run.
begin;
create table if not exists public.portfolio_revisions(
 id bigint generated always as identity primary key,
 content jsonb not null check (jsonb_typeof(content)='object'),
 created_at timestamptz not null default now()
);
create table if not exists public.contact_messages(
 id uuid primary key default gen_random_uuid(),
 name text not null, email text not null, subject text not null, message text not null,
 created_at timestamptz not null default now(), is_read boolean not null default false,
 mail_status text not null default 'pending' check(mail_status in ('pending','sent','failed','unconfigured'))
);
create index if not exists inbox_time on public.contact_messages(created_at desc);
create table if not exists public.analytics_events(
 id bigint generated always as identity primary key, created_at timestamptz not null default now(),
 visitor text not null, event text not null, path text not null, target text not null default '',
 referrer text not null, country text not null, city text not null, device text not null, os text not null, browser text not null
);
create index if not exists events_time on public.analytics_events(created_at desc);
create table if not exists public.portfolio_limits (
 key_hash text primary key, expires_at timestamptz not null, hits int not null
);
create index if not exists rate_expiry on public.portfolio_limits(expires_at);
create table if not exists public.portfolio_sessions(
 token_hash text primary key, expires_at timestamptz not null
);
create table if not exists public.portfolio_audit(
 id bigint generated always as identity primary key, action text not null, created_at timestamptz not null default now()
);
alter table public.portfolio_revisions enable row level security;
alter table public.contact_messages enable row level security;
alter table public.analytics_events enable row level security;
alter table public.portfolio_limits enable row level security;
alter table public.portfolio_sessions enable row level security;
alter table public.portfolio_audit enable row level security;
-- Deny all client access. The server exposes validated, published data explicitly.
revoke all on public.portfolio_revisions,public.contact_messages,public.analytics_events,public.portfolio_limits,public.portfolio_sessions,public.portfolio_audit from public,anon,authenticated;
grant select,insert,update,delete on public.portfolio_revisions,public.contact_messages,public.analytics_events,public.portfolio_limits,public.portfolio_sessions,public.portfolio_audit to service_role;
grant usage,select on sequence public.portfolio_revisions_id_seq,public.analytics_events_id_seq,public.portfolio_audit_id_seq to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('portfolio-assets','portfolio-assets',false,4194304,array['image/webp','application/pdf'])
 on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.portfolio_allow(p_key text,p_limit int,p_seconds int)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.portfolio_limits as limits(key_hash,expires_at,hits) values(p_key,now()+make_interval(secs=>p_seconds),1)
 on conflict(key_hash) do update set hits=case when limits.expires_at<=now() then 1 else limits.hits+1 end,
 expires_at=case when limits.expires_at<=now() then excluded.expires_at else limits.expires_at end
 returning hits into n;
 if random()<0.03 then
  delete from public.portfolio_limits where expires_at<now();
  delete from public.portfolio_sessions where expires_at<now();
  delete from public.analytics_events where created_at<now()-interval '90 days';
 end if;
 return n<=p_limit;
end;
$$;

create or replace function public.portfolio_publish(p_content jsonb,p_expected bigint)
returns bigint language plpgsql security invoker set search_path='' as $$
declare new_id bigint;
begin
 lock table public.portfolio_revisions in share row exclusive mode;
 if coalesce((select max(id) from public.portfolio_revisions),0)<>p_expected then return -1; end if;
 insert into public.portfolio_revisions(content) values(p_content) returning id into new_id;
 insert into public.portfolio_audit(action) values('Published revision '||new_id);
 delete from public.portfolio_revisions where id in (select id from public.portfolio_revisions order by id desc offset 20);
 return new_id;
end;
$$;

create or replace function public.portfolio_stats(p_days int)
returns jsonb language sql stable security invoker set search_path='' as $$
with bounds as (select (now() at time zone 'Asia/Kolkata')::date as today,least(greatest(p_days,1),90) as days),
e as materialized (
 select a.*,(created_at at time zone 'Asia/Kolkata')::date as day from public.analytics_events a,bounds b
 where created_at>=((b.today-b.days+1)::timestamp at time zone 'Asia/Kolkata')
),
series as (
 select b.today-i as day,count(e.id) as views,count(distinct e.visitor) as visitors
 from bounds b cross join lateral generate_series(0,b.days-1) as g(i)
 left join e on e.day=b.today-i and e.event='view' group by b.today-i
),
groups as (
 select k,label,count(*) as count from e cross join lateral
 (values ('Pages',path),('Devices',device),('Browsers',browser),('Operating systems',os),('Sources',referrer),('Countries',country),('Cities',city),('Events',event),('Project opens',target)) t(k,label)
 where (event='view' and k not in ('Events','Project opens')) or k='Events' or (event='project' and k='Project opens' and target<>'')
 group by k,label
),
ranked as (select *,row_number() over(partition by k order by count desc,label) n from groups),
by_key as (select k,jsonb_agg(jsonb_build_object('label',label,'count',count) order by n) as items from ranked where n<=12 group by k)
select jsonb_build_object(
 'views',count(*) filter(where event='view'),'visitors',count(distinct visitor) filter(where event='view'),
 'downloads',count(*) filter(where event='download'),'contacts',count(*) filter(where event='contact'),'projects',count(*) filter(where event='project'),
 'series',(select jsonb_agg(to_jsonb(s) order by day) from series s),
 'breakdowns',coalesce((select jsonb_object_agg(k,items) from by_key),'{}'::jsonb),
 'recent',coalesce((select jsonb_agg(to_jsonb(r) order by created_at desc) from (select created_at,event,path,device,country,city,target from e order by created_at desc limit 50) r),'[]'::jsonb)
) from e;
$$;
revoke execute on function public.portfolio_allow(text,int,int),public.portfolio_publish(jsonb,bigint),public.portfolio_stats(int) from public,anon,authenticated;
grant execute on function public.portfolio_allow(text,int,int),public.portfolio_publish(jsonb,bigint),public.portfolio_stats(int) to service_role;
commit;
