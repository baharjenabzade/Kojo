# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS, Next.js API routes as the backend, local SQLite (Node built-in `node:sqlite`) for groups, votes and saved places. Live session progress by short polling. Places and map from OpenStreetMap (Overpass, Nominatim, Leaflet tiles). Recommendation ranking and explanations by Claude (`claude-opus-5-5`) when `ANTHROPIC_API_KEY` is set; deterministic ranking otherwise. Chosen by the user from offered options.

## Users

Friends, families and small groups in a city who want to go somewhere together and lose time debating where. The host is usually on a laptop or phone; most participants arrive on a phone through an invitation link and must be able to join as a guest with a nickname.

## Product Purpose

Kojo helps a group discover real places in their city and decide together: a host creates an adventure, members answer a short questionnaire, an AI agent shortlists 10 real destinations, everyone swipes privately, and the place with the most votes wins. Success: a group reaches a decision in minutes, and every recommended place is real and verifiable.

## Positioning

City discovery plus a private, fixed-list group vote. The winner is computed from actual group votes, never from the AI's score. Ties go to a tie-breaker round.

## Operating Context

Default city: Tehran (map center and discovery searches). Groups form ad hoc via a share link or a 6-character join code. Voting happens independently on phones, often at the same time.

## Capabilities and Constraints

- Guest-first identity: a device-scoped user with a nickname. No passwords.
- Place facts come only from OpenStreetMap tags (name, category, address, opening_hours, website, phone, wheelchair, diet tags). OSM carries no ratings and rarely prices; Kojo must not show or filter by data it does not have.
- Photos only when OSM links a real Wikimedia Commons / Wikidata image; otherwise an illustrated category plate that is clearly not a photograph.
- Dietary and accessibility needs are hard group constraints, not preferences.
- All participants vote on the same stored list of 10.

## Brand Commitments

Name `kojo`, lowercase wordmark, compass-inspired mark with a star. Tagline "Explore more. Decide together." Theme (Dec 2026, matched to the owner's dashboard reference): light gray canvas #ECEEF2, white cards, coral accent #F2653F (deep #C4441F for text), charcoal #1F2430, red #E5484D for pass/closed/errors, green #1F8F55 for open/answered, soft sky #E8F1FB and coral tint #FFEDE6 panels; pill buttons and chips, 24-34px card radii. Font: Poppins for Latin, Vazirmatn for Persian. The first palette (Warm Paper, Forest, Deep Pine, Terracotta; Fraunces + Manrope) is retired. Personality: curious, adventurous, friendly, intelligent, playful, effortless.

## Evidence on Hand

- `assets/Whimsical Sunset Valley Adventure.png` — fantasy landscape (floating islands, waterfalls, sunset), hero art.
- `assets/Gemini_Generated_Image_j88io9j88io9j88i*.jpeg` — campfire group illustration (night), for reveal/onboarding.
- `assets/Gemini_Generated_Image_iya93riya93riya9.jpeg` — landing concept reference.
- `assets/Gemini_Generated_Image_8ikvu98ikvu98ikv.jpeg`, `..._orrwj7orrwj7orrw.jpeg` — logo concept references.
- `original-...webp` — dashboard structural reference.
No testimonials, user counts, ratings or press exist; none may be invented.

## Product Principles

1. Real places only: every fact on screen traces to a data source.
2. Votes decide, AI suggests.
3. Joining costs one nickname.
4. Private votes, visible progress.
5. Discovery first, fantasy as accent.

## Accessibility & Inclusion

WCAG 2.2 AA. Every swipe has visible Like / Pass buttons and keyboard shortcuts. Reduced-motion respected.
