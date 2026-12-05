-- PawKeep Austin waitlist.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

create table if not exists public.waitlist (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  email         text not null,
  zip           text not null check (zip ~ '^[0-9]{5}$'),
  pets          text not null check (pets in ('dog', 'cat', 'both')),
  yard_interest boolean not null default false,  -- ticked "weekly yard care at the founding price"
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  referrer      text,
  landing_path  text,
  user_agent    text
);

-- One row per email (case-insensitive). A repeat sign-up is ignored, not an error.
create unique index if not exists waitlist_email_key on public.waitlist (lower(email));

-- Lock the table: only the server (service role key, used by /api/waitlist) can read or write.
-- No policies are added, so the public anon key can do nothing here.
alter table public.waitlist enable row level security;

-- Numbers for the pitch: sign-ups by day and ad source.
create or replace view public.waitlist_summary
with (security_invoker = true) as
select
  date_trunc('day', created_at)::date      as day,
  coalesce(utm_source, '(direct)')        as source,
  coalesce(utm_campaign, '(none)')        as campaign,
  count(*)                                as signups,
  count(*) filter (where yard_interest)   as want_yard_care,
  count(*) filter (where pets <> 'cat')   as dog_homes,
  count(*) filter (where pets <> 'dog')   as cat_homes
from public.waitlist
group by 1, 2, 3
order by 1 desc, 4 desc;

-- Sign-ups by ZIP, to see which suburbs pull hardest.
create or replace view public.waitlist_by_zip
with (security_invoker = true) as
select zip, count(*) as signups, count(*) filter (where yard_interest) as want_yard_care
from public.waitlist
group by zip
order by signups desc;
