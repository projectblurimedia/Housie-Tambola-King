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
- **Owner's picks (2026-12-10, round 2; gallery round 3 adds more, the final list may grow):**
  - App themes (19): A01 Royal Gold, A02 Diwali Night, A04 Rose Gold, A05 Emerald Palace, A06 Sunset Mehndi, A07 Ocean Pearl, A10 Sandalwood, A12 Sakura, A13 Midnight Sapphire, A14 Ruby Night, A15 Lavender Dream, A17 Golden Hour, A20 Cyber Purple, A21 Chocolate Truffle, A23 Monsoon, A25 Indigo Silk, A26 Black Diamond, A27 Cherry Cola, A29 Galaxy Swirl.
  - Ticket sets, each ticket with its own matching strike (6): T01 Gold Foil, T11 Ice Crystal, T12 Galaxy, T13 Valentine, T17 Sunflower, T24 Ruby Royal.
  - Photo frames: F01 Gold Crown, F03 Flame, F04 Diamond. Name badges: G01 Housie King, G02 Tambola Queen, G03 Lucky Star, G06 Legend.
  - Winner celebrations: W01 Fireworks, W02 Gold Coin Rain, W03 Rose Petals, W04 Diya Lights, W05 Confetti Cannon, W06 Lightning.
  - Show card backs: K01 Royal Red, K03 Gold Foil, K04 Neon, K05 Peacock. Draw & Guess: R01 Glitter Brush, R02 Neon Brush, R05 Chalkboard.
  - Bundles: X01 Remove ads forever, X02 All themes pack, X03 All ticket sets pack, X04 Party boards pack, X05 Premium monthly, X06 Premium yearly.
  - Not wanted: Snakes & Ladders boards (already built), caller balls, dice, Ashta Chamma boards, Spy cards, chat bubbles. The first Business boards were not nice; redrawn as B06–B17 in round 3.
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
