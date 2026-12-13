---
version: 1
slug: "src-app"
primary_target: "src/app"
related_targets: []
---

Scope: the whole Kojo web app (landing, dashboard, explore, place, adventure flow, vote, results, saved, adventures, activity). Modes: landing = Persuade; every other route = Operate.
Audience/job: groups picking a real place in Tehran; members arrive on phones via a link.
Constraints: real OSM data only; no ratings/prices invented; votes decide the winner.

## Direction contract

THESIS: A curated window onto the city that a group decides through together. Refuses the SaaS card-grid dashboard and the dating-app swipe clone; the swipe deck reads as a field guide being sorted, steered by a compass.
OWN-WORLD: Warm Paper ground, a large White sheet container (28px radius) holding asymmetric panels; Deep Pine fields for the night moments (vote deck, reveal); Forest Green actions; Terracotta only for pass, live dots and the compass star; sage and sand tints for chips; Fraunces display at large optical sizes, Manrope UI; fantasy illustration only in hero, loading, empty states and reveal.
STORY: Visitor learns Kojo = discover + decide together, creates or joins an adventure, answers six quick questions, swipes ten real places, sees the group's winner with directions.
FIRST VIEWPORT: Landing: left 5/12 headline "Your city has more to offer." with Start an adventure (primary) and Join a group; right 7/12 the sunset-valley illustration in a rounded plate with a live mini swipe card floating over its lower-left edge. Dashboard: top nav pill bar; left 7/12 illustrated city hero with active-adventure card; right 5/12 assistant panel.
FORM: pinned brief world, dashboard structure from the supplied reference. seed: none (pinned) "Use the uploaded dashboard reference image as the primary structural inspiration" / palette and Fraunces + Manrope given in the brief.
Signature interaction: the vote card drag turns a compass needle toward Like or Pass; release springs.
Motion grammar: one spring (stiffness 380, damping 32) for cards; 180ms ease-out for state; reduced motion = instant.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
