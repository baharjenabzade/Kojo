# kojo promo — scene script for ChatGPT

How to use it:

1. Start a new chat. Paste **Prompt 1** first. It fixes the style and the two characters.
2. Then paste each scene prompt in order, in the same chat. ChatGPT then keeps the characters the same.
3. If a scene drifts (the wrong hair, extra colours, shading), reply with: *"Same scene, but match the character sheet exactly: thin black ink lines, flat white fills, only coral as an accent."*
4. To animate the images, upload each one to a video tool (for example Sora in ChatGPT). Paste that scene's **Motion** line as the prompt.

Format: square 1:1, 1080 × 1080. The full film runs about 18 seconds.

---

## Prompt 1 — style and characters (paste first)

> I'm making a short promo for **kojo**, an app that helps friends decide where to go together. Make a **character sheet** in this exact style, and keep it for every image I ask for next:
>
> **Style:** minimal hand-drawn ink line illustration. Thin, slightly wobbly black lines (#1f2430) on a warm off-white background (#fbfaf7). Flat white fills, no shading, no gradients, no texture. The only colour is coral (#f2653f), used as a small accent. Lots of empty space. The characters stand on a short hand-drawn ground line.
>
> **Characters:** two friends in their twenties, with tall slender bodies and small round heads. Their faces are only two dot eyes and a tiny curved mouth.
> - **The girl:** a long straight white coat outlined in ink, a small coral scarf, and dark hair with a side-swept fringe and a ponytail. Thin legs and small black shoes.
> - **The boy:** a solid black sweater, light trousers outlined in ink, and short dark hair with a side part. Thin legs and small black shoes.
>
> Show both characters front-on, standing side by side, on a plain background. Add no text.

---

## Scene 1 — "kojo?" (0–3 s)

> Same style and characters. The girl taps her chin while thinking. A white speech bubble outlined in ink comes from her, with the word **"kojo?"** in bold rounded sans-serif. The boy shrugs with both palms up. Three small question marks float above him; one of them is coral.
> Under the drawing, centred: small grey text **"Shirazi for 'where?'"** and, below it, large bold black text **"kojo?"**.

**Motion:** The girl's hand taps her chin twice. The speech bubble pops in with a small bounce. The boy shrugs, and the question marks pop in one by one. The lines wobble slightly, like a hand-drawn flip book at 12 frames per second.

---

## Scene 2 — "Cafés" (3–6 s)

> Same style and characters. A small round café table drawn in ink stands between them, with one coffee cup on it. The boy holds a steaming cup at his chest. The girl holds a phone with a coral screen and swipes on it. A small coral heart floats above her head.
> Under the drawing: small grey text **"Swipe, vote, go…"** and large bold black text **"Cafés"**.

**Motion:** Steam curls up from the boy's cup. The girl swipes with her thumb, and coral hearts float up and fade one after another. The lines wobble like a hand-drawn loop.

---

## Scene 3 — "Parks" (6–9 s)

> Same style and characters, on an empty background with no trees. The boy holds a string up toward a coral diamond-shaped kite flying top right, with a wavy ink tail. The girl points up at the kite with her mouth open in delight. Two tiny ink birds fly across the top.
> Under the drawing: small grey text **"Swipe, vote, go…"** and large bold black text **"Parks"**.

**Motion:** The kite sways in the wind and its tail ripples. The birds flap across the frame. The girl's pointing arm bobs a little.

---

## Scene 4 — "Board games" (9–12 s)

> Same style and characters. A simple table drawn in ink stands between them, with three small game pawns on it (coral, blue, yellow) and a white die. The boy throws both arms up and cheers with his mouth open. The girl claps.
> Under the drawing: small grey text **"Swipe, vote, go…"** and large bold black text **"Board games"**.

**Motion:** The die tumbles and bounces across the table, then lands on six, shown in coral dots. The boy jumps and cheers, and the girl claps fast.

---

## Scene 5 — "Decided." (12–15 s)

> Same style and characters. A big coral map pin with a small hand on top waving stands on the ground between them. It is the kojo logo, outlined in ink. Both friends jump with their arms up. Coral, yellow, blue and black paper confetti bursts in the air.
> Under the drawing: small grey text **"Find somewhere everyone wants to go."** and large bold coral text **"Decided."**.

**Motion:** The pin drops from the top and lands with a bounce, and a ripple spreads on the ground. The fingers on the pin wave. The friends jump twice while the confetti bursts and falls.

---

## Scene 6 — ending (15–18.5 s)

> A solid coral (#f2653f) background. In the centre is the white kojo logo: a map pin with a small waving hand on top. Under it, in large bold white rounded sans-serif: **"kojo?"**. Under that, in white: **"Less debating. More exploring."**. At the bottom is a dark pill-shaped button with white text: **"kojo-2czq.netlify.app"**. Flat, minimal, with no other elements.

**Motion:** A coral circle grows from the centre and fills the frame. The logo drops in and its fingers wave. "kojo?" fades up, followed by the tagline and then the link button.

---

## Tips

- AI image tools often misspell text. If a word comes out wrong, ask ChatGPT for the image **without any text**. Then add the words yourself in a video editor such as CapCut or Canva, using the font **Bricolage Grotesque**.
- ChatGPT draws its own version of the kojo logo. For the ending, use the real logo from `public/icon.svg`, or take the last frame of `kojo-promo.mp4`.
- For a Farsi version, ask: *"Same scene, but replace the words with Farsi: کوجو؟ / کافه‌ها / پارک‌ها / بازی‌های رومیزی / تصمیم گرفتیم."* Then check the Farsi text by eye, because the tools often break Persian lettering.
