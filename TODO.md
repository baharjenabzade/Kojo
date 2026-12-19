# Kojo to-do

## Research: AI suggestions
- [ ] Find the best recommendation systems for Kojo's AI place suggestions
  - [ ] Group recommendation (several people's tastes combined into one list)
  - [ ] Content-based vs. collaborative filtering vs. hybrid; which fits a small, new app
  - [ ] LLM-based ranking and explanations (how Kojo's agent picks and explains places)
  - [ ] Cold start: suggesting well with few votes and new users
  - [ ] Note what to borrow for `src/lib/recommend.ts`

## Research: Iranian sites to learn from
- [ ] Study how these sites recommend and present places, trips and products:
  - [ ] Flytoday (فلای‌تودی)
  - [ ] Alibaba (علی‌بابا)
  - [ ] Digikala (دیجی‌کالا)
  - [ ] Others in the same space (add as found)
- [ ] For each: how suggestions are shown, filters, reviews, photos, what feels useful or annoying

## Research: similar websites
- [ ] Find sites like Kojo in Persian (فارسی)
- [ ] Find sites like Kojo in English
- [ ] For each: link, what it does, what Kojo could learn or do differently

## Fixes
- [ ] Place data: Overpass (OSM place servers) is often down, so results are partial; add a second source (e.g. Neshan search API, key already on the server)
- [ ] Map speed: try Neshan's web map (served from Iran); needs a separate web key restricted to the site's domain
- [ ] Live site cold start: first page took ~10 s after idle; check the Netlify plan or keep the function warm
- [ ] Promo: `promo/kojo-promo.html` and `kojo-promo.mp4` still use the old logo
- [ ] Logo animation: the finger wave was lost when the logo became one traced shape; redraw the finger as its own path to bring it back

## Checks
- [ ] Confirm the live site (kojo-2czq.netlify.app) shows the latest commits
- [ ] Test the answer timer and Farsi pages with real friends on phones
- [ ] Delete local test groups from `data/kojo.db` (5V2DH3, NY7TCB, HMR435, KBRVVT, CMJVQX, XJRXEU, 7MGPER and later ones)

## Before turning it into a business
- [ ] Image rights: footer illustrations, swirl art and promo style came from supplied images; confirm commercial use is allowed
- [ ] Logo: check the OK-hand pin doesn't resemble an existing trademark
- [ ] Map and data licences: OSM attribution, light-use limits on public tile/search servers; paid map provider if traffic grows (Google Maps may not work in Iran)
- [ ] Business model: e.g. featured places, café partnerships, group bookings
