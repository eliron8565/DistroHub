-- Rate limits for the OSPulse AI advisor. Safe to run more than once.
create table if not exists public.advisor_quota (
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, window_start)
);

-- RLS with no policies: browsers can neither read nor change this table.
alter table public.advisor_quota enable row level security;
revoke all on public.advisor_quota from public, anon, authenticated;

create or replace function public.advisor_take_quota(p_visitor text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
  v_minute timestamptz := date_trunc('minute', now());
  v_day timestamptz := date_trunc('day', now());
begin
  insert into public.advisor_quota as q values ('m:' || p_visitor, v_minute, 1)
    on conflict (bucket, window_start) do update set hits = q.hits + 1 returning hits into v_hits;
  if v_hits > 6 then return 'minute'; end if;

  insert into public.advisor_quota as q values ('d:' || p_visitor, v_day, 1)
    on conflict (bucket, window_start) do update set hits = q.hits + 1 returning hits into v_hits;
  if v_hits > 15 then return 'day'; end if;

  -- Ceiling for the whole site. OpenRouter's free quota is 50 requests a day and the bot uses up to 10.
  -- With 1,000 a day (after buying $10 of credit) this can be raised to about 900.
  insert into public.advisor_quota as q values ('site', v_day, 1)
    on conflict (bucket, window_start) do update set hits = q.hits + 1 returning hits into v_hits;
  if v_hits > 40 then return 'site'; end if;

  if random() < 0.02 then
    delete from public.advisor_quota where window_start < now() - interval '2 days';
  end if;
  return 'ok';
end;
$$;

revoke all on function public.advisor_take_quota(text) from public, anon, authenticated;
grant execute on function public.advisor_take_quota(text) to service_role;
