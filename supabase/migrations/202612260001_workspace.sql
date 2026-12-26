-- One bounded workspace aggregate, normalized child tables, optimistic concurrency.
-- Run through Supabase migrations. Never use a service-role key in the web app.
create table public.workspaces (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 0,
 account_id uuid not null default gen_random_uuid(),
 unique(user_id, account_id)
);
alter table public.workspaces enable row level security;
create policy workspace_read on public.workspaces for select to authenticated using(auth.uid()=user_id);
revoke all on public.workspaces from anon, authenticated;
grant select on public.workspaces to authenticated;

create table public.imports (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, "accountId" uuid not null, fingerprint text not null, status text not null check(status in ('preview','committed')), "createdAt" timestamptz not null, "expiresAt" timestamptz not null, rows jsonb not null, unique(user_id,id));
alter table public.imports enable row level security;
create policy owner_read on public.imports for select to authenticated using(auth.uid()=user_id);
revoke all on public.imports from anon, authenticated;
grant select on public.imports to authenticated;

create table public.transactions (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, "accountId" uuid not null, "importId" uuid not null, "rowNumber" integer not null, date date not null, description text not null, "amountPaise" bigint not null check("amountPaise">0), direction text not null check(direction in ('debit','credit')), category text not null, fingerprint text not null, unique(user_id,id));
alter table public.transactions enable row level security;
create policy owner_read on public.transactions for select to authenticated using(auth.uid()=user_id);
revoke all on public.transactions from anon, authenticated;
grant select on public.transactions to authenticated;

create table public.quests (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, "insightId" text not null, evidence jsonb not null, title text not null, "templateVersion" text not null, status text not null check(status in ('active','completed','abandoned')), version integer not null, "createdAt" timestamptz not null, "completedAt" timestamptz, unique(user_id,id));
alter table public.quests enable row level security;
create policy owner_read on public.quests for select to authenticated using(auth.uid()=user_id);
revoke all on public.quests from anon, authenticated;
grant select on public.quests to authenticated;

create table public.quest_check_ins (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, "questId" uuid not null, action text not null, "createdAt" timestamptz not null, unique(user_id,id));
alter table public.quest_check_ins enable row level security;
create policy owner_read on public.quest_check_ins for select to authenticated using(auth.uid()=user_id);
revoke all on public.quest_check_ins from anon, authenticated;
grant select on public.quest_check_ins to authenticated;

create table public.savings_entries (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, "questId" uuid not null, "checkInId" uuid not null, "amountPaise" bigint not null check("amountPaise">0), basis text not null check(basis='user_reported'), period text not null check(period in ('one_off','monthly')), "createdAt" timestamptz not null, unique(user_id,id));
alter table public.savings_entries enable row level security;
create policy owner_read on public.savings_entries for select to authenticated using(auth.uid()=user_id);
revoke all on public.savings_entries from anon, authenticated;
grant select on public.savings_entries to authenticated;

create table public.reward_entries (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, "questId" uuid not null, "awardKey" text not null, xp integer not null check(xp>0), "createdAt" timestamptz not null, unique(user_id,"awardKey"), unique(user_id,id));
alter table public.reward_entries enable row level security;
create policy owner_read on public.reward_entries for select to authenticated using(auth.uid()=user_id);
revoke all on public.reward_entries from anon, authenticated;
grant select on public.reward_entries to authenticated;

create table public.audit_events (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, action text not null, "entityId" text not null, "requestId" uuid not null, "createdAt" timestamptz not null, unique(user_id,id));
alter table public.audit_events enable row level security;
create policy owner_read on public.audit_events for select to authenticated using(auth.uid()=user_id);
revoke all on public.audit_events from anon, authenticated;
grant select on public.audit_events to authenticated;

create table public.ai_runs (user_id uuid not null references public.workspaces(user_id) on delete cascade, id uuid primary key, model text not null, "promptVersion" text not null, "inputVersion" text not null, outcome text not null, "durationMs" integer not null, "createdAt" timestamptz not null, unique(user_id,id));
alter table public.ai_runs enable row level security;
create policy owner_read on public.ai_runs for select to authenticated using(auth.uid()=user_id);
revoke all on public.ai_runs from anon, authenticated;
grant select on public.ai_runs to authenticated;
alter table public.transactions add foreign key (user_id,"importId") references public.imports(user_id,id) deferrable initially deferred;
alter table public.quest_check_ins add foreign key (user_id,"questId") references public.quests(user_id,id) deferrable initially deferred;
alter table public.savings_entries add foreign key (user_id,"questId") references public.quests(user_id,id) deferrable initially deferred;
alter table public.savings_entries add foreign key (user_id,"checkInId") references public.quest_check_ins(user_id,id) deferrable initially deferred;
alter table public.reward_entries add foreign key (user_id,"questId") references public.quests(user_id,id) deferrable initially deferred;
alter table public.imports add foreign key (user_id,"accountId") references public.workspaces(user_id,account_id) deferrable initially deferred;
alter table public.transactions add foreign key (user_id,"accountId") references public.workspaces(user_id,account_id) deferrable initially deferred;
create index transaction_owner_date on public.transactions(user_id,date);
create index quest_owner_status on public.quests(user_id,status);
create unique index committed_file on public.imports(user_id,"accountId",fingerprint) where status='committed';
create or replace function public.read_workspace() returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; begin
 if auth.uid() is null then raise exception 'UNAUTHENTICATED'; end if;
 select jsonb_build_object('revision',revision,'accountId',account_id) into result from public.workspaces where user_id=auth.uid();
 if result is null then return null; end if;
result := result || jsonb_build_object('imports',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.imports t where user_id=auth.uid()));
result := result || jsonb_build_object('transactions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.transactions t where user_id=auth.uid()));
result := result || jsonb_build_object('quests',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.quests t where user_id=auth.uid()));
result := result || jsonb_build_object('checkIns',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.quest_check_ins t where user_id=auth.uid()));
result := result || jsonb_build_object('savings',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.savings_entries t where user_id=auth.uid()));
result := result || jsonb_build_object('rewards',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.reward_entries t where user_id=auth.uid()));
result := result || jsonb_build_object('audit',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.audit_events t where user_id=auth.uid()));
result := result || jsonb_build_object('aiRuns',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.ai_runs t where user_id=auth.uid()));
return result; end $$;
create or replace function public.save_workspace(state jsonb, expected_revision integer) returns void language plpgsql security definer set search_path='' as $$
declare owner uuid := auth.uid(); current_revision integer; begin
 if owner is null then raise exception 'UNAUTHENTICATED'; end if;
 if jsonb_array_length(state->'transactions')>10000 then raise exception 'WORKSPACE_LIMIT'; end if;
 insert into public.workspaces(user_id,account_id) values(owner,(state->>'accountId')::uuid) on conflict(user_id) do nothing;
 select revision into current_revision from public.workspaces where user_id=owner for update;
 if current_revision<>expected_revision then raise exception 'CONFLICT'; end if;
 -- Lock + replacement is deliberately bounded; all writes commit or roll back together.
delete from public.ai_runs where user_id=owner;
delete from public.audit_events where user_id=owner;
delete from public.reward_entries where user_id=owner;
delete from public.savings_entries where user_id=owner;
delete from public.quest_check_ins where user_id=owner;
delete from public.quests where user_id=owner;
delete from public.transactions where user_id=owner;
delete from public.imports where user_id=owner;
insert into public.imports select * from jsonb_populate_recordset(null::public.imports, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'imports')), '[]'::jsonb));
insert into public.transactions select * from jsonb_populate_recordset(null::public.transactions, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'transactions')), '[]'::jsonb));
insert into public.quests select * from jsonb_populate_recordset(null::public.quests, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'quests')), '[]'::jsonb));
insert into public.quest_check_ins select * from jsonb_populate_recordset(null::public.quest_check_ins, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'checkIns')), '[]'::jsonb));
insert into public.savings_entries select * from jsonb_populate_recordset(null::public.savings_entries, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'savings')), '[]'::jsonb));
insert into public.reward_entries select * from jsonb_populate_recordset(null::public.reward_entries, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'rewards')), '[]'::jsonb));
insert into public.audit_events select * from jsonb_populate_recordset(null::public.audit_events, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'audit')), '[]'::jsonb));
insert into public.ai_runs select * from jsonb_populate_recordset(null::public.ai_runs, coalesce((select jsonb_agg(value || jsonb_build_object('user_id',owner)) from jsonb_array_elements(state->'aiRuns')), '[]'::jsonb));
update public.workspaces set revision=revision+1 where user_id=owner;
end $$;
create or replace function public.clear_workspace() returns void language plpgsql security definer set search_path='' as $$
begin if auth.uid() is null then raise exception 'UNAUTHENTICATED'; end if;
delete from public.workspaces where user_id=auth.uid(); end $$;
revoke all on function public.read_workspace(), public.save_workspace(jsonb,integer), public.clear_workspace() from public, anon;
grant execute on function public.read_workspace(), public.save_workspace(jsonb,integer), public.clear_workspace() to authenticated;
