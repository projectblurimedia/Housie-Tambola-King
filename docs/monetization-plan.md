# Monetisation plan (saved 2026-12-10 — NOT built yet)

Owner's rule: **nothing here is built, released or updated until the Play review has passed and
the owner says "go".** Then everything below goes into ONE native build (Google sign-in + Play
Billing + AdMob), tested on Internal testing first.

Golden rule: sell only looks and convenience — **never anything that helps win** (no extra
tickets, no buying coins, no better odds). Coins can never be bought or cashed out.

## AdMob (account projectblurimedia@gmail.com)

App ID (Android): `ca-app-pub-6323984638407793~1277610886`

| Unit | ID | Where |
|---|---|---|
| home_banner (Banner) | `ca-app-pub-6323984638407793/6351195357` | Bottom of Home |
| lists_banner (Banner) | `ca-app-pub-6323984638407793/9999951278` | Join Room list, My rooms, party game pages |
| between_games (Interstitial) | `ca-app-pub-6323984638407793/1262520206` | After a game ends, before the next lobby (cap: once every 3 games / 10 min) |
| coins_reward (Rewarded, 100 coins) | `ca-app-pub-6323984638407793/6047943028` | Profile → Coins: "Watch an ad → coins" |
| list_native (Native advanced) | **to create** | "Sponsored" cards inside lists, drawn like the list's own cards (same as NearbyU) |

IDs are not secret. Until the build is released the app uses Google's test IDs.
Never ads during a live Housie game, number calling, check rounds or winner cards. Premium /
Remove-ads buyers see no banners, interstitials or sponsored cards (rewarded stays, it is opt-in).

### Daily rewarded ads (owner, 2026-12-10)
- Up to **5 ads a day** per player; coins grow each time: **50 → 100 → 150 → 200 → 250**
  (all 5 = **750 coins a day**). The coins are the player's own (normal coin_ledger entries).
- The server gives the coins (AdMob server-side verification callback → Supabase function), never
  the phone; the day resets at midnight India time; the amounts and the daily limit come from the
  admin site.

### Sponsored cards in lists (like NearbyU)
- Copy NearbyU's pattern: `user-app/src/utils/sponsored.tsx` (withSponsored / sponsoredAware /
  SponsoredSlot), `components/SponsoredCard.tsx` (native ad drawn like the list card, "Sponsored"
  tag), `hooks/useGoogleAds.ts` (settings from the server, SDK started only when an ad may show).
- Lists: public rooms, My rooms, Join Room, party public games / Your games, game history.
- Placement from the admin: first card after N items, then one every M items (0 = only one);
  lists with fewer than 2 items get none.

### Admin site: Ads page (fully customisable, like NearbyU's admin-web GoogleAdsCard / AdsPages)
- Master switch + test mode (test IDs).
- Each ad unit: on/off + its unit ID (editable).
- Banners: which screens.
- Interstitial: on/off, every N games, minimum minutes between.
- Sponsored cards: on/off, first position, repeat every N items, which lists.
- Rewarded: on/off, ads per day, coins per ad (50 / 100 / 150 / 200 / 250 editable), daily reset.
- Settings live in the database (app_settings / ad_settings) → the app reads them (no update needed).

## Purchases (Google Play Billing)
- Payments profile: created, BillDesk video KYC submitted (waiting for verification, 2026-12-10).
- Recommended: RevenueCat (free up to ~$2.5k/month) → webhook → Supabase `entitlements`; or our own
  Edge Function with the Google Play Developer API (owner to decide).
- Server is the authority: an item unlocks only after the purchase is verified; refunds /
  cancellations remove it.
- One-time items first (themes, ticket designs, strike styles, board designs, avatar frames,
  Remove ads); Premium subscription later (₹49 / month, ₹399 / year). The owner picks the designs
  from the premium design gallery: https://claude.ai/artifact/6X1kwDxdUNSrXAZd3ekPMo. Everything free today stays free.
- **Owner's picks (2026-12-10, round 3 = 112 items; gallery round 4 adds drawn frames / card backs and Snakes, dice, Ashta Chamma, Spy designs — the list may still grow):**
  - App themes (19): A01 Royal Gold, A02 Diwali Night, A04 Rose Gold, A05 Emerald Palace, A06 Sunset Mehndi, A07 Ocean Pearl, A10 Sandalwood, A12 Sakura, A13 Midnight Sapphire, A14 Ruby Night, A15 Lavender Dream, A17 Golden Hour, A20 Cyber Purple, A21 Chocolate Truffle, A23 Monsoon, A25 Indigo Silk, A26 Black Diamond, A27 Cherry Cola, A29 Galaxy Swirl.
  - Ticket sets, each ticket with its own matching strike (13): T01 Gold Foil, T11 Ice Crystal, T12 Galaxy, T13 Valentine, T17 Sunflower, T24 Ruby Royal, T34 Sapphire Crystal, T36 Amethyst, T38 Butterfly Garden, T41 Cherry Blossom, T49 Lava, T54 Pink Diamond, T60 Nebula.
  - Photo frames (8, drawn ornaments — no emojis): F01 Gold Crown, F03 Flame, F04 Diamond, F11 Star Halo, F13 Ice Crown, F14 Galaxy, F16 Rose Gold Heart, F19 Sun Rays.
  - Name badges (15): G01 Housie King, G02 Tambola Queen, G03 Lucky Star, G06 Legend, G07 Full House Boss, G08 Diamond Player, G09 Fast Fingers, G10 Lucky Charm, G12 Party Star, G13 Number Ninja, G14 Golden Touch, G15 Royal, G16 Rockstar, G17 Cool Player, G18 Superstar.
  - Winner celebrations (16): W01–W16 (Fireworks, Gold Coin Rain, Rose Petals, Diya Lights, Confetti Cannon, Lightning, Crown Drop, Peacock Dance, Balloon Party, Star Shower, Treasure Chest, Love Hearts, Rocket Launch, Holi Colours, Golden Rain, Butterflies).
  - Business boards (12): B06–B17 (Royal Marble, Mumbai Neon, Gold Bullion, Sapphire Glass, Emerald Club, Rose Gold, Desert Bazaar, Kerala Backwaters, Cyber Grid, Vintage Map, Midnight Skyline, Candy City).
  - Show card backs (12, drawn medallions — no emojis): K01 Royal Red, K03 Gold Foil, K04 Neon, K05 Peacock, K06 Black Gold, K07 Ruby Mandala, K08 Galaxy, K09 Diamond, K11 Sapphire, K12 Rose Gold, K13 Tiger, K14 Sunburst.
  - Draw & Guess (10): R01 Glitter Brush, R02 Neon Brush, R05 Chalkboard, R07 Fire Brush, R08 Galaxy Paper, R09 Gold Ink, R10 Sparkle Pink, R11 Blueprint, R12 Marker on Kraft, R14 Ice Brush.
  - Bundles (7): X01 Remove ads forever, X02 All themes pack, X03 All ticket sets pack, X04 Party boards pack, X05 Premium monthly, X06 Premium yearly, X07 Style pack.
  - Still to pick from (round 4): Snakes & Ladders boards N01–N12, dice D01–D12, Ashta Chamma boards C01–C10, Find the Spy cards P01–P10, extra frames F21–F32, card backs K15–K22. Not wanted: caller balls, chat bubbles.
- Where: Profile → Store; 🔒 + price on premium items in every picker; small gold crown on Home;
  an occasional soft "new themes" card after a game (never a blocking pop-up).

### Admin site: Store
- Products (name, kind, what it unlocks, on/off, "new" badge) — prices are set in Play Console.
- Purchases log + refunds, search by player; grant / remove an item or Premium by hand.
- Simple revenue view from our own log (full reports stay in Play Console / AdMob).

## After "go"
1. One build: Google sign-in + Play Billing + AdMob (+ bump versionCode).
2. Internal testing → create the products in Play Console with our IDs → tester purchases.
3. App content: Contains ads = Yes; Data safety (ads, purchases, Google sign-in).
4. Production release.
