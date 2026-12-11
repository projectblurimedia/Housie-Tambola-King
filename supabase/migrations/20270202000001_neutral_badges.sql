-- No gendered name badges (owner, 2026-12-11): Housie King (G01) and Tambola Queen (G02) are removed,
-- Housie Pro (G19) and Tambola Star (G20) take their place; the Kisses pack badge becomes Sweet Kiss.
update public.store_items set built = false, active = false where code in ('G01', 'G02');
update public.profiles
   set avatar_key = regexp_replace(avatar_key, '\|G0[12]$', ''), updated_at = now()
 where avatar_key ~ '\|G0[12]$';

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, active, sort) values
  ('G19', 'badge', 'G19', 'Housie Pro', 'హౌసీ ప్రో', 29, true, true, 1),
  ('G20', 'badge', 'G20', 'Tambola Star', 'తంబోలా స్టార్', 29, true, true, 2)
on conflict (code) do update set kind = excluded.kind, item_key = excluded.item_key, name = excluded.name,
  name_te = excluded.name_te, built = true, active = true;

update public.store_items set name = 'Sweet Kiss badge', name_te = 'స్వీట్ కిస్ బ్యాడ్జ్' where code = 'G41';
