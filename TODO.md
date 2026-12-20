# Kojo to-do

## Research: AI suggestions
- [x] Find the best recommendation systems for Kojo's AI place suggestions
  - [x] Group recommendation (several people's tastes combined into one list)
  - [x] Content-based vs. collaborative filtering vs. hybrid; which fits a small, new app
  - [x] LLM-based ranking and explanations (how Kojo's agent picks and explains places)
  - [x] Cold start: suggesting well with few votes and new users
  - [x] Note what to borrow for `src/lib/recommend.ts`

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

## AI next steps
- [x] "What matters most?" chips in the quiz
- [x] Exploration slot: one new kind of place in each shortlist
- [ ] Tour guide input (fixed tag list)
- [ ] Learn the scoring weights from `rec_log` once real feedback exists
- [ ] Test the Claude rerank step with a real `ANTHROPIC_API_KEY`
- [ ] Show the fair meeting point on the map

## Fixes
- [x] Place data: Kojo's own OSM place index (Tehran + Shiraz), done locally
  - [ ] Run `scripts/build-places.mts` once against Turso so the live site uses it
- [ ] Map speed: try Neshan's web map (served from Iran); needs a separate web key restricted to the site's domain (blocked: Neshan refuses non-Iranian servers)
- [ ] Live site cold start: first page took ~10 s after idle; check the Netlify plan or keep the function warm
- [ ] Promo: `promo/kojo-promo.html` and `kojo-promo.mp4` still use the old logo
- [x] Logo animation: the finger wave was lost when the logo became one traced shape; redraw the finger as its own path to bring it back

## Checks
- [ ] Confirm the live site (kojo-2czq.netlify.app) shows the latest commits
- [ ] Test the answer timer and Farsi pages with real friends on phones
- [ ] Delete local test groups from `data/kojo.db` (5V2DH3, NY7TCB, HMR435, KBRVVT, CMJVQX, XJRXEU, 7MGPER and later ones)

## Before turning it into a business
- [ ] Image rights: footer illustrations, swirl art and promo style came from supplied images; confirm commercial use is allowed
- [ ] Logo: check the OK-hand pin doesn't resemble an existing trademark
- [ ] Map and data licences: OSM attribution, light-use limits on public tile/search servers; paid map provider if traffic grows (Google Maps may not work in Iran)
- [ ] Business model: e.g. featured places, café partnerships, group bookings
