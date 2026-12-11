-- Every theme pack brings its own name badge (owner, 2026-12-11): G40–G53, same order as the packs.
-- Built but hidden as single Store items (shown inside their pack), so set_my_badge accepts them.
insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, active, sort) values
  ('G40', 'badge', 'G40', 'Sweetheart badge', 'స్వీట్‌హార్ట్ బ్యాడ్జ్', 29, true, false, 3100),
  ('G41', 'badge', 'G41', 'Kiss Queen badge', 'కిస్ క్వీన్ బ్యాడ్జ్', 29, true, false, 3101),
  ('G42', 'badge', 'G42', 'Royal Majesty badge', 'రాజ మహిమ బ్యాడ్జ్', 29, true, false, 3102),
  ('G43', 'badge', 'G43', 'Ice Cool badge', 'ఐస్ కూల్ బ్యాడ్జ్', 29, true, false, 3103),
  ('G44', 'badge', 'G44', 'Star Gazer badge', 'స్టార్ గేజర్ బ్యాడ్జ్', 29, true, false, 3104),
  ('G45', 'badge', 'G45', 'Old School badge', 'పాత కాలం బ్యాడ్జ్', 29, true, false, 3105),
  ('G46', 'badge', 'G46', 'Dark Diamond badge', 'డార్క్ డైమండ్ బ్యాడ్జ్', 29, true, false, 3106),
  ('G47', 'badge', 'G47', 'Iron Will badge', 'ఉక్కు సంకల్పం బ్యాడ్జ్', 29, true, false, 3107),
  ('G48', 'badge', 'G48', 'Black Rose badge', 'నల్ల గులాబీ బ్యాడ్జ్', 29, true, false, 3108),
  ('G49', 'badge', 'G49', 'Diwali Star badge', 'దీపావళి స్టార్ బ్యాడ్జ్', 29, true, false, 3109),
  ('G50', 'badge', 'G50', 'Moonlight badge', 'వెన్నెల బ్యాడ్జ్', 29, true, false, 3110),
  ('G51', 'badge', 'G51', 'Social Butterfly badge', 'సోషల్ సీతాకోకచిలుక బ్యాడ్జ్', 29, true, false, 3111),
  ('G52', 'badge', 'G52', 'Phoenix badge', 'ఫీనిక్స్ బ్యాడ్జ్', 29, true, false, 3112),
  ('G53', 'badge', 'G53', 'Neon Rider badge', 'నియాన్ రైడర్ బ్యాడ్జ్', 29, true, false, 3113)
on conflict (code) do update set kind = excluded.kind, item_key = excluded.item_key, name = excluded.name,
  name_te = excluded.name_te, built = true, active = false, sort = excluded.sort;
