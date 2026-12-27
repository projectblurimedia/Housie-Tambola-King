-- Colour Rush: at most 6 players round the table (owner, 2026-12-27; was 8).
create or replace function public._party_max(p_kind text)
returns integer language sql immutable set search_path = '' as $$
  select case p_kind when 'spy' then 12 when 'show' then 10 when 'ludo' then 4 when 'rush' then 6
                     when 'draw' then 12 when 'biz' then 6 else 4 end
$$;
