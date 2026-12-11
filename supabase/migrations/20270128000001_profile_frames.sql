-- 2026-12-11 (owner): premium profile rings (photo frames, the owner's 18 picks F01 … F32).
-- The ring is kept with the avatar ("a5|F01"), so every existing room / party / chat / winner
-- function already sends it to every phone with no other change. Admin only for now, like the
-- other premium looks. Purely visual.

alter table public.profiles drop constraint profiles_avatar_key_check;
alter table public.profiles add constraint profiles_avatar_key_check
  check (avatar_key ~ '^a[0-9]{1,2}(\|F[0-9]{2})?$');

-- Wear a ring (null / '' = none). Only the rings in the Store; only the admin while nothing is sold.
create or replace function public.set_my_frame(p_frame text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_frame text := nullif(btrim(coalesce(p_frame, '')), '');
begin
  if v_frame is not null then
    if not exists (select 1 from public.profiles where id = v_uid and role = 'admin') then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.store_items where code = v_frame and kind = 'frame' and built) then
      raise exception 'INVALID_FRAME' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = split_part(avatar_key, '|', 1) || coalesce('|' || v_frame, ''),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;
revoke execute on function public.set_my_frame(text) from public, anon;
grant execute on function public.set_my_frame(text) to authenticated;

-- Changing the photo keeps the ring.
create or replace function public.update_my_profile(
  p_display_name text default null, p_avatar_key text default null, p_language public.app_language default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_name text := public._clean_name(p_display_name);
  v_old text;
  v_at timestamptz;
begin
  -- The app may send the key with its ring ('a5|F01'): only the photo part is checked and changed.
  p_avatar_key := nullif(split_part(coalesce(p_avatar_key, ''), '|', 1), '');
  if p_avatar_key is not null and p_avatar_key !~ '^a([1-9]|[1-4][0-9]|50)$' then
    raise exception 'INVALID_AVATAR' using errcode = 'P0001';
  end if;
  select display_name, name_changed_at into v_old, v_at from public.profiles where id = v_uid for update;
  if v_name is not null and v_name is distinct from v_old then
    if v_at is not null and v_at > now() - interval '24 hours' then
      raise exception 'NAME_CHANGE_TOO_SOON' using errcode = 'P0001';
    end if;
  else
    v_name := null;
  end if;
  update public.profiles
     set display_name = coalesce(v_name, display_name),
         name_changed_at = case when v_name is not null then now() else name_changed_at end,
         avatar_key = case when p_avatar_key is null then avatar_key
                           else p_avatar_key || coalesce(nullif('|' || split_part(avatar_key, '|', 2), '|'), '') end,
         language = coalesce(p_language, language),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;

-- The 18 rings are drawn in the app now.
update public.store_items s set built = true, item_key = v.code, name_te = v.te, sort = 2000 + v.n
  from (select code, te, row_number() over () n from (values
('F01', 'బంగారు కిరీటం'),
  ('F03', 'జ్వాల'),
  ('F04', 'వజ్రం'),
  ('F11', 'నక్షత్రాల వలయం'),
  ('F13', 'మంచు కిరీటం'),
  ('F14', 'గెలాక్సీ'),
  ('F16', 'రోజ్ గోల్డ్ హృదయం'),
  ('F19', 'సూర్య కిరణాలు'),
  ('F21', 'రాజ రెక్కలు'),
  ('F22', 'బంగారు విజయ మాల'),
  ('F23', 'విరిసిన కమలం'),
  ('F25', 'కెంపు కిరీటం'),
  ('F26', 'పచ్చ కిరీటం'),
  ('F27', 'పిడుగు'),
  ('F28', 'చంద్రుడు & తారలు'),
  ('F29', 'సీతాకోకచిలుక'),
  ('F31', 'ఫీనిక్స్'),
  ('F32', 'ఇంద్రధనుస్సు వలయం')
  ) x(code, te)) v
 where s.code = v.code;
