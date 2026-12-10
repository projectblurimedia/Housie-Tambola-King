-- 2026-12-10: Draw & Guess words (owner: "always repetitive words … give tougher words … painting,
-- singing"). 700 words (easy things, harder ones, actions, jobs, Indian food and festivals,
-- places, machines …). Each player's seen words are remembered (draw_seen): a turn's choices are words
-- none of the players have seen first, then the ones seen longest ago, never one already used in this game.

create table if not exists public.draw_seen (
  user_id uuid not null references auth.users (id) on delete cascade,
  word text not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, word)
);
create index if not exists draw_seen_word_idx on public.draw_seen (word, user_id);
alter table public.draw_seen enable row level security;
-- No client access: only the game functions read and write it.

create or replace function public._draw_words()
returns text[]
language sql immutable set search_path = ''
as $$ select array['apple','banana','cake','pizza','burger','donut','cookie','carrot','grapes','mango','watermelon','pineapple','corn','egg','cheese','bread','sandwich','coffee','tea','cat','dog','lion','tiger','elephant','monkey','giraffe','zebra','horse','cow','rabbit','snake','fish','shark','whale','dolphin','bird','owl','penguin','duck','chicken','frog','turtle','spider','butterfly','bee','ant','crab','octopus','camel','bear','car','bus','train','plane','ship','bicycle','rocket','helicopter','truck','boat','tractor','scooter','house','flower','sun','moon','star','cloud','rain','rainbow','mountain','river','beach','island','volcano','desert','forest','bridge','castle','tent','chair','table','bed','lamp','clock','phone','laptop','television','camera','guitar','drum','piano','umbrella','glasses','hat','shoe','sock','shirt','dress','crown','ring','key','lock','door','window','ladder','bucket','candle','book','pencil','scissors','ball','kite','balloon','gift','robot','ghost','dragon','unicorn','mermaid','pirate','king','queen','doctor','police','teacher','farmer','chef','astronaut','football','cricket','bat','tennis','bowling','swimming','running','dance','music','song','heart','smile','eye','nose','ear','hand','foot','tooth','brain','skeleton','snowman','fire','battery','magnet','anchor','compass','map','flag','trophy','medal','coin','money','toothbrush','comb','mirror','soap','towel','bathtub','sofa','fridge','oven','fan','spoon','fork','knife','plate','cup','bottle','jar','basket','headphones','microphone','keyboard','mouse','pumpkin','mushroom','cactus','leaf','sunflower','rose','ice cream','light bulb','ice cube','palm tree','roller coaster','ferris wheel','hot air balloon','fire truck','auto rickshaw','bullock cart','vacuum cleaner','washing machine','pressure cooker','frying pan','rolling pin','remote control','game controller','hard disk','pen drive','satellite dish','gulab jamun','pani puri','candy floss','hot dog','french fries','polar bear','coconut tree','banyan tree','traffic light','zebra crossing','speed breaker','petrol pump','bus stop','post box','street lamp','clock tower','snakes and ladders','spinning top','kite string','hula hoop','jump rope','bow and arrow','pencil box','alarm clock','treasure chest','piggy bank','credit card','cash register','shopping cart','haunted house','magic wand','crystal ball','cricket match','football match','painting','singing','dancing','cooking','sleeping','jumping','reading','writing','crying','laughing','sneezing','yawning','fishing','climbing','skating','surfing','skiing','boxing','cycling','driving','flying','shopping','praying','clapping','whistling','hugging','kissing','waving','digging','sweeping','ironing','knitting','sewing','juggling','diving','rowing','sailing','hiking','camping','gardening','baking','frying','stirring','pouring','drinking','eating','chewing','tasting','smelling','listening','shouting','whispering','snoring','dreaming','thinking','counting','texting','typing','drawing','sketching','photographing','filming','recording','drumming','fighting','wrestling','kicking','throwing','catching','batting','racing','chasing','hiding','searching','shivering','sweating','melting','freezing','boiling','exploding','sinking','floating','falling','crawling','tiptoeing','marching','saluting','bowing','kneeling','stretching','meditating','exercising','lifting','pushing','pulling','knocking','ringing','firefighter','nurse','pilot','soldier','prince','princess','ninja','wizard','witch','vampire','zombie','fairy','superhero','clown','magician','detective','scientist','dentist','barber','tailor','plumber','carpenter','painter','singer','dancer','photographer','postman','waiter','cowboy','knight','angel','alien','monster','giant','scarecrow','mummy','lighthouse','parachute','earthquake','tornado','hurricane','thunder','lightning','waterfall','avalanche','tsunami','eclipse','comet','galaxy','planet','asteroid','satellite','telescope','microscope','binoculars','fossil','dinosaur','pyramid','palace','temple','church','mosque','igloo','windmill','skyscraper','tunnel','railway','stadium','circus','museum','library','hospital','airport','harbour','prison','factory','farm','zoo','jungle','cave','valley','ocean','glacier','swamp','skateboard','surfboard','snowboard','trampoline','seesaw','swing','slide','carousel','submarine','spaceship','ambulance','bulldozer','crane','forklift','motorcycle','tricycle','canoe','yacht','sailboat','ferry','tram','taxi','limousine','fireworks','firecracker','lantern','diya','rangoli','kolam','garland','bangle','anklet','saree','turban','necklace','earring','bracelet','watch','sunglasses','raincoat','backpack','suitcase','wallet','purse','handbag','passport','ticket','certificate','confetti','toothpaste','shampoo','mug','broom','mop','refrigerator','microwave','toaster','blender','kettle','spatula','ladle','grater','sieve','chopsticks','teapot','cork','straw','napkin','tablecloth','printer','speaker','smartphone','charger','calculator','drone','joystick','router','antenna','violin','flute','trumpet','saxophone','harp','tabla','sitar','veena','harmonium','xylophone','accordion','bagpipes','tambourine','whistle','bell','gong','samosa','idli','dosa','vada','biryani','chapati','paratha','jalebi','ladoo','pakora','upma','pongal','halwa','kheer','lassi','chai','coconut','sugarcane','pomegranate','papaya','guava','jackfruit','lychee','cashew','peanut','popcorn','noodles','pasta','sushi','taco','pancake','waffle','cupcake','muffin','chocolate','lollipop','popsicle','milkshake','kangaroo','koala','panda','hippo','rhino','crocodile','peacock','parrot','flamingo','ostrich','eagle','vulture','squirrel','hedgehog','porcupine','jellyfish','starfish','seahorse','lobster','snail','caterpillar','dragonfly','mosquito','cockroach','scorpion','chameleon','gorilla','cheetah','leopard','wolf','fox','deer','moose','buffalo','goat','sheep','pig','donkey','mule','llama','lotus','tulip','bamboo','bonsai','vine','seed','acorn','pinecone','fingerprint','footprint','shadow','reflection','echo','heartbeat','muscle','tongue','eyebrow','moustache','beard','wig','tattoo','pimple','wrinkle','letterbox','mailbox','signboard','billboard','fountain','statue','tower','gate','fence','staircase','elevator','escalator','wheelchair','crutches','stretcher','puzzle','jigsaw','chess','carrom','ludo','dice','cards','domino','marble','frisbee','boomerang','slingshot','sword','shield','helmet','armour','cannon','catapult','blackboard','chalk','duster','eraser','sharpener','stapler','glue','paintbrush','easel','palette','crayon','notebook','diary','envelope','stamp','calendar','hourglass','sundial','safe','barcode','receipt','sandcastle','snowflake','icicle','puddle','fog','smoke','ash','lava','iceberg','cobweb','graveyard','coffin','broomstick','cauldron','potion','spell','wedding','birthday','party','picnic','exam','holiday','festival','marathon','olympics','concert','selfie'] $$;
revoke execute on function public._draw_words() from public, anon, authenticated;

-- The word of the turn that just ended counts as seen for everyone in the game.
create or replace function public._draw_mark_seen(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_word text;
begin
  select secret ->> 'word' into v_word from public.party_games where id = p_game and kind = 'draw';
  if v_word is null then
    return;
  end if;
  insert into public.draw_seen (user_id, word, seen_at)
  select pp.user_id, v_word, now() from public.party_players pp where pp.game_id = p_game
  on conflict (user_id, word) do update set seen_at = excluded.seen_at;
end;
$$;
revoke execute on function public._draw_mark_seen(uuid) from public, anon, authenticated;

create or replace function public._draw_turn(p_game uuid, p_idx int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order uuid[];
  v_n int;
  v_idx int := p_idx;
  v_drawer uuid;
  v_choices text[];
  v_k int;
begin
  -- Remember the word just drawn for everyone in the game (so it does not come back soon).
  perform public._draw_mark_seen(p_game);
  -- A new turn starts on an empty canvas (also after Play again, when turn numbers start over).
  delete from public.draw_ops where game_id = p_game;
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_order from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_order, 1), 0);
  if v_n < 2 or v_idx >= g.rounds * v_n then
    perform public._draw_finish(p_game);
    return;
  end if;
  v_drawer := v_order[(v_idx % v_n) + 1];
  v_k := least(5, greatest(1, coalesce((g.options ->> 'choices')::int, 3)));
  -- Words none of these players have seen come first (random), then the ones seen longest ago;
  -- never a word already used in this game.
  select array_agg(w) into v_choices from (
    select w.w from unnest(public._draw_words()) as w(w)
    left join lateral (select max(ds.seen_at) as s from public.draw_seen ds where ds.word = w.w and ds.user_id = any(v_order)) x on true
    where not (coalesce(g.state -> 'used', '[]'::jsonb) ? w.w)
    order by x.s nulls first, random()
    limit v_k) s;
  -- The drawer has now seen these choices.
  insert into public.draw_seen (user_id, word, seen_at)
  select v_drawer, c, now() from unnest(v_choices) c
  on conflict (user_id, word) do update set seen_at = excluded.seen_at;
  update public.party_secrets set role = null where game_id = p_game;
  insert into public.party_secrets (game_id, user_id, role)
  select p_game, u, case when u = v_drawer then 'choose:' || array_to_string(v_choices, '|') end from unnest(v_order) u
  on conflict (game_id, user_id) do update set role = excluded.role;
  update public.party_games
     set phase = 'choose', round_no = (v_idx / v_n) + 1, turn_no = v_idx,
         state = jsonb_build_object('drawer', v_drawer, 'turn', v_idx, 'turns', g.rounds * v_n, 'guessed', '[]'::jsonb,
                                    'points', '{}'::jsonb, 'ends', extract(epoch from now()) + 15,
                                    'used', coalesce(g.state -> 'used', '[]'::jsonb) || case when g.secret ? 'word' then jsonb_build_array(g.secret ->> 'word') else '[]'::jsonb end),
         secret = jsonb_build_object('choices', to_jsonb(v_choices)),
         deadline = now() + interval '15 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('drawer', v_drawer));
end;
$$;
revoke execute on function public._draw_turn(uuid, int) from public, anon, authenticated;
