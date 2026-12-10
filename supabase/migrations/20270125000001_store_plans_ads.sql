-- 2026-12-10 (owner): Store. Every premium look with its price, editable in the admin site.
-- Nothing is sold yet: the app's Profile → Store shows the items and prices ("Coming soon"); only
-- admins can use them (preview). Plans (Remove ads / Premium) and ad settings are PLANNED only —
-- saved here so the admin can prepare them; the app does not use them until the store opens.

create table public.store_items (
  code text primary key,
  kind text not null check (kind in ('theme', 'ticket', 'celebration', 'snakes', 'chamma', 'showBack', 'spyCard', 'biz', 'draw', 'frame', 'badge', 'bundle')),
  item_key text,
  name text not null,
  name_te text,
  price_inr int not null default 49 check (price_inr between 0 and 100000),
  sale_price_inr int check (sale_price_inr is null or sale_price_inr between 0 and 100000),
  badge text check (badge in ('new', 'hot', 'sale')),
  active boolean not null default true,
  built boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.store_items enable row level security;
create policy store_items_read on public.store_items for select to authenticated using (true);
grant select on public.store_items to authenticated;

create table public.store_plans (
  code text primary key,
  name text not null,
  period text not null check (period in ('once', 'month', 'year')),
  price_inr int not null check (price_inr between 0 and 100000),
  perks text not null default '',
  active boolean not null default false,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.store_plans enable row level security;
create policy store_plans_read on public.store_plans for select to authenticated using (true);
grant select on public.store_plans to authenticated;

create table public.ad_settings (
  id int primary key default 1 check (id = 1),
  settings jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.ad_settings enable row level security;
-- No client access: admins read / write through the admin RPCs below.

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, sort) values
  ('A01', 'theme', 'royalGold', 'Royal Gold', 'రాయల్ గోల్డ్', 49, true, 1),
  ('A02', 'theme', 'diwaliNight', 'Diwali Night', 'దీపావళి రాత్రి', 49, true, 2),
  ('A04', 'theme', 'roseGold', 'Rose Gold', 'రోజ్ గోల్డ్', 49, true, 3),
  ('A05', 'theme', 'emeraldPalace', 'Emerald Palace', 'పచ్చల మహల్', 49, true, 4),
  ('A06', 'theme', 'sunsetMehndi', 'Sunset Mehndi', 'సూర్యాస్తమయ మెహందీ', 49, true, 5),
  ('A07', 'theme', 'oceanPearl', 'Ocean Pearl', 'సముద్ర ముత్యం', 49, true, 6),
  ('A10', 'theme', 'sandalwood', 'Sandalwood', 'చందనం', 49, true, 7),
  ('A12', 'theme', 'sakura', 'Sakura', 'సకురా', 49, true, 8),
  ('A13', 'theme', 'midnightSapphire', 'Midnight Sapphire', 'అర్ధరాత్రి నీలం', 49, true, 9),
  ('A14', 'theme', 'rubyNight', 'Ruby Night', 'కెంపు రాత్రి', 49, true, 10),
  ('A15', 'theme', 'lavenderDream', 'Lavender Dream', 'లావెండర్ కల', 49, true, 11),
  ('A17', 'theme', 'goldenHour', 'Golden Hour', 'బంగారు సంధ్య', 49, true, 12),
  ('A20', 'theme', 'cyberPurple', 'Cyber Purple', 'సైబర్ పర్పుల్', 49, true, 13),
  ('A21', 'theme', 'chocolateTruffle', 'Chocolate Truffle', 'చాక్లెట్ ట్రఫుల్', 49, true, 14),
  ('A23', 'theme', 'monsoon', 'Monsoon', 'వర్షాకాలం', 49, true, 15),
  ('A25', 'theme', 'indigoSilk', 'Indigo Silk', 'నీలి పట్టు', 49, true, 16),
  ('A26', 'theme', 'blackDiamond', 'Black Diamond', 'నల్ల వజ్రం', 49, true, 17),
  ('A27', 'theme', 'cherryCola', 'Cherry Cola', 'చెర్రీ కోలా', 49, true, 18),
  ('A29', 'theme', 'galaxySwirl', 'Galaxy Swirl', 'గెలాక్సీ సుడి', 49, true, 19),
  ('T01', 'ticket', 'goldFoil', 'Gold Foil', 'బంగారు రేకు', 49, true, 20),
  ('T11', 'ticket', 'iceCrystal', 'Ice Crystal', 'మంచు స్ఫటికం', 49, true, 21),
  ('T12', 'ticket', 'galaxy', 'Galaxy', 'గెలాక్సీ', 49, true, 22),
  ('T13', 'ticket', 'valentine', 'Valentine', 'వాలెంటైన్', 49, true, 23),
  ('T17', 'ticket', 'sunflower', 'Sunflower', 'పొద్దుతిరుగుడు', 49, true, 24),
  ('T24', 'ticket', 'rubyRoyal', 'Ruby Royal', 'రాయల్ కెంపు', 49, true, 25),
  ('T31', 'ticket', 'diamondDust', 'Diamond Dust', 'వజ్రాల పొడి', 49, true, 26),
  ('T32', 'ticket', 'blackGold', 'Black Gold', 'నలుపు బంగారం', 49, true, 27),
  ('T33', 'ticket', 'roseQuartz', 'Rose Quartz', 'రోజ్ క్వార్ట్జ్', 49, true, 28),
  ('T34', 'ticket', 'sapphireCrystal', 'Sapphire Crystal', 'నీలమణి స్ఫటికం', 49, true, 29),
  ('T35', 'ticket', 'emeraldJewel', 'Emerald Jewel', 'పచ్చ రత్నం', 49, true, 30),
  ('T36', 'ticket', 'amethyst', 'Amethyst', 'అమెథిస్ట్', 49, true, 31),
  ('T38', 'ticket', 'butterflyGarden', 'Butterfly Garden', 'సీతాకోకచిలుకల తోట', 49, true, 32),
  ('T39', 'ticket', 'goldenDiya', 'Golden Diya', 'బంగారు దీపం', 49, true, 33),
  ('T41', 'ticket', 'cherryBlossom', 'Cherry Blossom', 'చెర్రీ పూలు', 49, true, 34),
  ('T46', 'ticket', 'peacockEye', 'Peacock Eye', 'నెమలి కన్ను', 49, true, 35),
  ('T49', 'ticket', 'lava', 'Lava', 'లావా', 49, true, 36),
  ('T50', 'ticket', 'oceanPearl', 'Ocean Pearl', 'సముద్ర ముత్యం', 49, true, 37),
  ('T51', 'ticket', 'mintIce', 'Mint Ice', 'మింట్ ఐస్', 49, true, 38),
  ('T54', 'ticket', 'pinkDiamond', 'Pink Diamond', 'గులాబీ వజ్రం', 49, true, 39),
  ('T59', 'ticket', 'silverMoon', 'Silver Moon', 'వెండి చంద్రుడు', 49, true, 40),
  ('T60', 'ticket', 'nebula', 'Nebula', 'నెబ్యులా', 49, true, 41),
  ('W01', 'celebration', 'fireworks', 'Fireworks', 'బాణసంచా', 49, true, 42),
  ('W02', 'celebration', 'coinRain', 'Gold Coin Rain', 'బంగారు నాణేల వాన', 49, true, 43),
  ('W03', 'celebration', 'rosePetals', 'Rose Petals', 'గులాబీ రేకులు', 49, true, 44),
  ('W04', 'celebration', 'diyaLights', 'Diya Lights', 'దీపాల వెలుగు', 49, true, 45),
  ('W05', 'celebration', 'confettiCannon', 'Confetti Cannon', 'కాన్ఫెట్టి ఫిరంగి', 49, true, 46),
  ('W06', 'celebration', 'lightning', 'Lightning', 'మెరుపులు', 49, true, 47),
  ('W07', 'celebration', 'crownDrop', 'Crown Drop', 'కిరీటం', 49, true, 48),
  ('W08', 'celebration', 'peacockDance', 'Peacock Dance', 'నెమలి నాట్యం', 49, true, 49),
  ('W09', 'celebration', 'balloonParty', 'Balloon Party', 'బెలూన్ల పార్టీ', 49, true, 50),
  ('W10', 'celebration', 'starShower', 'Star Shower', 'నక్షత్రాల వాన', 49, true, 51),
  ('W11', 'celebration', 'treasureChest', 'Treasure Chest', 'నిధి పెట్టె', 49, true, 52),
  ('W12', 'celebration', 'loveHearts', 'Love Hearts', 'ప్రేమ హృదయాలు', 49, true, 53),
  ('W13', 'celebration', 'rocketLaunch', 'Rocket Launch', 'రాకెట్లు', 49, true, 54),
  ('W14', 'celebration', 'holiColours', 'Holi Colours', 'హోలీ రంగులు', 49, true, 55),
  ('W15', 'celebration', 'goldenRain', 'Golden Rain', 'బంగారు వాన', 49, true, 56),
  ('W16', 'celebration', 'butterflies', 'Butterflies', 'సీతాకోకచిలుకలు', 49, true, 57),
  ('N01', 'snakes', '9', 'Royal Palace', 'రాజ మహల్', 49, true, 58),
  ('N02', 'snakes', '10', 'Jungle Safari', 'అడవి సఫారీ', 49, true, 59),
  ('N03', 'snakes', '11', 'Space Galaxy', 'అంతరిక్షం', 49, true, 60),
  ('N04', 'snakes', '12', 'Candy Land', 'మిఠాయి లోకం', 49, true, 61),
  ('N06', 'snakes', '13', 'Deep Ocean', 'లోతైన సముద్రం', 49, true, 62),
  ('N07', 'snakes', '14', 'Neon Night', 'నియాన్ రాత్రి', 49, true, 63),
  ('N08', 'snakes', '15', 'Cherry Blossom', 'చెర్రీ పూలు', 49, true, 64),
  ('N09', 'snakes', '16', 'Desert Oasis', 'ఎడారి ఒయాసిస్', 49, true, 65),
  ('N10', 'snakes', '17', 'Ice Kingdom', 'మంచు రాజ్యం', 49, true, 66),
  ('N11', 'snakes', '18', 'Lava World', 'లావా లోకం', 49, true, 67),
  ('N12', 'snakes', '19', 'Rainbow Kingdom', 'ఇంద్రధనుస్సు రాజ్యం', 49, true, 68),
  ('C01', 'chamma', '1', 'White Marble', 'తెల్ల పాలరాయి', 49, true, 69),
  ('C02', 'chamma', '2', 'Rosewood & Gold', 'రోజ్‌వుడ్ & బంగారం', 49, true, 70),
  ('C03', 'chamma', '3', 'Chalk on Slate', 'పలకపై సుద్ద', 49, true, 71),
  ('C04', 'chamma', '4', 'Royal Velvet', 'రాజ వెల్వెట్', 49, true, 72),
  ('C05', 'chamma', '5', 'Brass Plate', 'ఇత్తడి పళ్ళెం', 49, true, 73),
  ('C06', 'chamma', '6', 'Jade Temple', 'పచ్చ ఆలయం', 49, true, 74),
  ('C07', 'chamma', '7', 'Kolam Floor', 'ముగ్గు నేల', 49, true, 75),
  ('C08', 'chamma', '8', 'Ivory Inlay', 'దంతపు పొదిక', 49, true, 76),
  ('C09', 'chamma', '9', 'Sandstone', 'ఇసుకరాయి', 49, true, 77),
  ('C10', 'chamma', '10', 'Neon Arcade', 'నియాన్ ఆర్కేడ్', 49, true, 78),
  ('K01', 'showBack', 'royalRed', 'Royal Red', 'రాయల్ ఎరుపు', 29, true, 79),
  ('K03', 'showBack', 'goldFoil', 'Gold Foil', 'బంగారు రేకు', 29, true, 80),
  ('K04', 'showBack', 'neon', 'Neon', 'నియాన్', 29, true, 81),
  ('K05', 'showBack', 'peacock', 'Peacock', 'నెమలి', 29, true, 82),
  ('K06', 'showBack', 'blackGold', 'Black Gold', 'నలుపు బంగారం', 29, true, 83),
  ('K07', 'showBack', 'rubyMandala', 'Ruby Mandala', 'కెంపు మండలం', 29, true, 84),
  ('K08', 'showBack', 'galaxy', 'Galaxy', 'పాలపుంత', 29, true, 85),
  ('K09', 'showBack', 'diamond', 'Diamond', 'వజ్రం', 29, true, 86),
  ('K11', 'showBack', 'sapphire', 'Sapphire', 'నీలమణి', 29, true, 87),
  ('K12', 'showBack', 'roseGold', 'Rose Gold', 'రోజ్ గోల్డ్', 29, true, 88),
  ('K13', 'showBack', 'tiger', 'Tiger', 'పులి', 29, true, 89),
  ('K14', 'showBack', 'sunburst', 'Sunburst', 'సూర్యకాంతి', 29, true, 90),
  ('K15', 'showBack', 'emeraldLattice', 'Emerald Lattice', 'పచ్చ జాలి', 29, true, 91),
  ('K16', 'showBack', 'royalPurple', 'Royal Purple', 'రాజ ఊదా', 29, true, 92),
  ('K17', 'showBack', 'midnightMoon', 'Midnight Moon', 'అర్ధరాత్రి చంద్రుడు', 29, true, 93),
  ('K18', 'showBack', 'phoenixFire', 'Phoenix Fire', 'ఫీనిక్స్ అగ్ని', 29, true, 94),
  ('K19', 'showBack', 'pearlWhite', 'Pearl White', 'ముత్యపు తెలుపు', 29, true, 95),
  ('K20', 'showBack', 'kolam', 'Kolam', 'ముగ్గు', 29, true, 96),
  ('K21', 'showBack', 'iceCrystal', 'Ice Crystal', 'మంచు స్ఫటికం', 29, true, 97),
  ('K22', 'showBack', 'jadeDragon', 'Jade Dragon', 'పచ్చ డ్రాగన్', 29, true, 98),
  ('P01', 'spyCard', 'topSecret', 'Top Secret File', 'టాప్ సీక్రెట్ ఫైల్', 29, true, 99),
  ('P02', 'spyCard', 'goldEnvelope', 'Gold Envelope', 'బంగారు కవరు', 29, true, 100),
  ('P03', 'spyCard', 'agentId', 'Agent ID', 'ఏజెంట్ ఐడీ', 29, true, 101),
  ('P04', 'spyCard', 'noirAgent', 'Noir Agent', 'నల్ల ఏజెంట్', 29, true, 102),
  ('P06', 'spyCard', 'fingerprint', 'Fingerprint', 'వేలిముద్ర', 29, true, 103),
  ('P07', 'spyCard', 'royalScroll', 'Royal Scroll', 'రాజ పత్రం', 29, true, 104),
  ('P08', 'spyCard', 'neonEye', 'Neon Eye', 'నియాన్ కన్ను', 29, true, 105),
  ('P09', 'spyCard', 'steelVault', 'Steel Vault', 'ఉక్కు లాకర్', 29, true, 106),
  ('P10', 'spyCard', 'maharajaSeal', 'Maharaja Seal', 'మహారాజ ముద్ర', 29, true, 107),
  ('F01', 'frame', null, 'Gold Crown', null, 29, false, 108),
  ('F03', 'frame', null, 'Flame', null, 29, false, 109),
  ('F04', 'frame', null, 'Diamond', null, 29, false, 110),
  ('F11', 'frame', null, 'Star Halo', null, 29, false, 111),
  ('F13', 'frame', null, 'Ice Crown', null, 29, false, 112),
  ('F14', 'frame', null, 'Galaxy', null, 29, false, 113),
  ('F16', 'frame', null, 'Rose Gold Heart', null, 29, false, 114),
  ('F19', 'frame', null, 'Sun Rays', null, 29, false, 115),
  ('F21', 'frame', null, 'Royal Wings', null, 29, false, 116),
  ('F22', 'frame', null, 'Golden Laurel', null, 29, false, 117),
  ('F23', 'frame', null, 'Lotus Bloom', null, 29, false, 118),
  ('F25', 'frame', null, 'Ruby Crown', null, 29, false, 119),
  ('F26', 'frame', null, 'Emerald Crown', null, 29, false, 120),
  ('F27', 'frame', null, 'Thunder', null, 29, false, 121),
  ('F28', 'frame', null, 'Moon & Stars', null, 29, false, 122),
  ('F29', 'frame', null, 'Butterfly', null, 29, false, 123),
  ('F31', 'frame', null, 'Phoenix', null, 29, false, 124),
  ('F32', 'frame', null, 'Rainbow Halo', null, 29, false, 125),
  ('G01', 'badge', null, 'Housie King', null, 29, false, 126),
  ('G02', 'badge', null, 'Tambola Queen', null, 29, false, 127),
  ('G03', 'badge', null, 'Lucky Star', null, 29, false, 128),
  ('G06', 'badge', null, 'Legend', null, 29, false, 129),
  ('G07', 'badge', null, 'Full House Boss', null, 29, false, 130),
  ('G08', 'badge', null, 'Diamond Player', null, 29, false, 131),
  ('G09', 'badge', null, 'Fast Fingers', null, 29, false, 132),
  ('G10', 'badge', null, 'Lucky Charm', null, 29, false, 133),
  ('G11', 'badge', null, 'Champion', null, 29, false, 134),
  ('G12', 'badge', null, 'Party Star', null, 29, false, 135),
  ('G13', 'badge', null, 'Number Ninja', null, 29, false, 136),
  ('G14', 'badge', null, 'Golden Touch', null, 29, false, 137),
  ('G15', 'badge', null, 'Royal', null, 29, false, 138),
  ('G16', 'badge', null, 'Rockstar', null, 29, false, 139),
  ('G17', 'badge', null, 'Cool Player', null, 29, false, 140),
  ('G18', 'badge', null, 'Superstar', null, 29, false, 141),
  ('B06', 'biz', '1', 'Royal Marble', 'రాయల్ పాలరాయి', 49, true, 142),
  ('B07', 'biz', '2', 'Mumbai Neon', 'ముంబై నియాన్', 49, true, 143),
  ('B08', 'biz', '3', 'Gold Bullion', 'బంగారు కడ్డీలు', 49, true, 144),
  ('B09', 'biz', '4', 'Sapphire Glass', 'నీలమణి గాజు', 49, true, 145),
  ('B10', 'biz', '5', 'Emerald Club', 'పచ్చ క్లబ్', 49, true, 146),
  ('B11', 'biz', '6', 'Rose Gold', 'రోజ్ గోల్డ్', 49, true, 147),
  ('B12', 'biz', '7', 'Desert Bazaar', 'ఎడారి బజార్', 49, true, 148),
  ('B13', 'biz', '8', 'Kerala Backwaters', 'కేరళ బ్యాక్‌వాటర్స్', 49, true, 149),
  ('B14', 'biz', '9', 'Cyber Grid', 'సైబర్ గ్రిడ్', 49, true, 150),
  ('B15', 'biz', '10', 'Vintage Map', 'పాత పటం', 49, true, 151),
  ('B16', 'biz', '11', 'Midnight Skyline', 'అర్ధరాత్రి నగరం', 49, true, 152),
  ('B17', 'biz', '12', 'Candy City', 'క్యాండీ నగరం', 49, true, 153),
  ('R01', 'draw', '1', 'Glitter Brush', 'మెరుపు బ్రష్', 29, true, 154),
  ('R02', 'draw', '2', 'Neon Brush', 'నియాన్ బ్రష్', 29, true, 155),
  ('R05', 'draw', '3', 'Chalkboard', 'సుద్ద బోర్డు', 29, true, 156),
  ('R07', 'draw', '4', 'Fire Brush', 'నిప్పు బ్రష్', 29, true, 157),
  ('R08', 'draw', '5', 'Galaxy Paper', 'పాలపుంత కాగితం', 29, true, 158),
  ('R09', 'draw', '6', 'Gold Ink', 'బంగారు సిరా', 29, true, 159),
  ('R10', 'draw', '7', 'Sparkle Pink', 'మెరుపు గులాబీ', 29, true, 160),
  ('R11', 'draw', '8', 'Blueprint', 'బ్లూప్రింట్', 29, true, 161),
  ('R12', 'draw', '9', 'Marker on Kraft', 'గోధుమ కాగితంపై మార్కర్', 29, true, 162),
  ('R14', 'draw', '10', 'Ice Brush', 'మంచు బ్రష్', 29, true, 163),
  ('X02', 'bundle', null, 'All themes pack', null, 199, false, 164),
  ('X03', 'bundle', null, 'All ticket sets pack', null, 199, false, 165),
  ('X04', 'bundle', null, 'Party boards pack', null, 199, false, 166),
  ('X07', 'bundle', null, 'Style pack', null, 149, false, 167);

insert into public.store_plans (code, name, period, price_inr, perks, sort) values
  ('X01', 'Remove ads forever', 'once', 149, 'No banners, no full-screen ads, no sponsored cards.', 1),
  ('X05', 'Premium monthly', 'month', 49, 'Every premium look + no ads, while active.', 2),
  ('X06', 'Premium yearly', 'year', 399, 'Every premium look + no ads, while active.', 3);

-- The planned ad set-up (docs/monetization-plan.md). Not used by the app yet.
insert into public.ad_settings (settings) values (jsonb_build_object(
  'enabled', false,
  'testMode', true,
  'units', jsonb_build_array(
    jsonb_build_object('key', 'home_banner', 'type', 'banner', 'unitId', 'ca-app-pub-6323984638407793/6351195357', 'where', 'Bottom of Home', 'on', true),
    jsonb_build_object('key', 'lists_banner', 'type', 'banner', 'unitId', 'ca-app-pub-6323984638407793/9999951278', 'where', 'Join Room list, My rooms, party game pages', 'on', true),
    jsonb_build_object('key', 'between_games', 'type', 'interstitial', 'unitId', 'ca-app-pub-6323984638407793/1262520206', 'where', 'After a game ends, before the next lobby', 'on', true),
    jsonb_build_object('key', 'coins_reward', 'type', 'rewarded', 'unitId', 'ca-app-pub-6323984638407793/6047943028', 'where', 'Profile → Coins: watch an ad for coins', 'on', true),
    jsonb_build_object('key', 'list_native', 'type', 'native', 'unitId', '', 'where', 'Sponsored cards inside lists', 'on', false)),
  'interstitial', jsonb_build_object('everyGames', 3, 'minMinutes', 10),
  'sponsored', jsonb_build_object('firstAfter', 3, 'repeatEvery', 6),
  'rewarded', jsonb_build_object('perDay', 5, 'coins', jsonb_build_array(50, 100, 150, 200, 250))));

-- Admin: everything for the Store / Plans / Ads pages.
create or replace function public.admin_get_store()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'kind', kind, 'key', item_key, 'name', name, 'nameTe', name_te, 'price', price_inr,
                         'salePrice', sale_price_inr, 'badge', badge, 'active', active, 'built', built, 'sort', sort, 'updatedAt', updated_at) order by sort)
                       from public.store_items), '[]'::jsonb),
    'plans', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'period', period, 'price', price_inr, 'perks', perks,
                         'active', active, 'sort', sort) order by sort) from public.store_plans), '[]'::jsonb),
    'ads', (select settings from public.ad_settings where id = 1));
end;
$$;

create or replace function public.admin_set_store_item(p_code text, p_name text, p_name_te text, p_price int, p_sale_price int, p_badge text, p_active boolean, p_sort int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  if coalesce(p_price, -1) not between 0 and 100000 or (p_sale_price is not null and p_sale_price not between 0 and 100000)
     or (p_badge is not null and p_badge not in ('new', 'hot', 'sale')) or length(btrim(coalesce(p_name, ''))) not between 1 and 60 or length(coalesce(p_name_te, '')) > 80 then
    raise exception 'INVALID_STORE_ITEM' using errcode = 'P0001';
  end if;
  update public.store_items
     set name = btrim(p_name), name_te = nullif(btrim(coalesce(p_name_te, '')), ''), price_inr = p_price, sale_price_inr = p_sale_price, badge = p_badge,
         active = coalesce(p_active, active), sort = coalesce(p_sort, sort), updated_at = now()
   where code = p_code;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details)
  values (v_admin, 'store.item', p_code, jsonb_build_object('name', p_name, 'price', p_price, 'sale', p_sale_price, 'badge', p_badge, 'active', p_active));
end;
$$;

create or replace function public.admin_set_store_plan(p_code text, p_name text, p_price int, p_perks text, p_active boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  if coalesce(p_price, -1) not between 0 and 100000 or length(btrim(coalesce(p_name, ''))) not between 1 and 60 then
    raise exception 'INVALID_STORE_ITEM' using errcode = 'P0001';
  end if;
  update public.store_plans
     set name = btrim(p_name), price_inr = p_price, perks = left(coalesce(p_perks, ''), 300),
         active = coalesce(p_active, active), updated_at = now()
   where code = p_code;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details)
  values (v_admin, 'store.plan', p_code, jsonb_build_object('name', p_name, 'price', p_price, 'active', p_active));
end;
$$;

create or replace function public.admin_set_ad_settings(p_settings jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' or length(p_settings::text) > 20000 then
    raise exception 'INVALID_AD_SETTINGS' using errcode = 'P0001';
  end if;
  update public.ad_settings set settings = p_settings, updated_at = now() where id = 1;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'ads.settings', 'ad_settings', p_settings);
end;
$$;

revoke execute on function public.admin_get_store(), public.admin_set_store_item(text, text, text, int, int, text, boolean, int),
  public.admin_set_store_plan(text, text, int, text, boolean), public.admin_set_ad_settings(jsonb) from public, anon;
grant execute on function public.admin_get_store(), public.admin_set_store_item(text, text, text, int, int, text, boolean, int),
  public.admin_set_store_plan(text, text, int, text, boolean), public.admin_set_ad_settings(jsonb) to authenticated;
