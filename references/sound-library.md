# Sound library

Recorded sound effects and music the user has previewed and approved. All are from Pixabay under the Pixabay Content License (free for commercial use, no attribution). Do not commit the audio files to this repository: the license does not allow redistributing them as standalone files. Download each one into the project (with the user's permission), record it in `<project-dir>/sfx-source/SOURCE.md`, and convert it with `scripts/prepare_sfx.py`.

| Template name | Used for | Sound (page) | Cut (s) |
|---|---|---|---|
| `return`, `key-2` | Every mouse click: send button, hang-up | Mouse click by MatthewVakaliuk73627 — https://pixabay.com/sound-effects/film-special-effects-mouse-click-290204/ | 0.03–0.20 (press and release) |
| `swish` | Scene and card transitions, push-ins, file drag | Thin Swoosh by Universfield — https://pixabay.com/sound-effects/film-special-effects-thin-swoosh-352756/ | 0.08–1.12 |
| `pop` | Icons, chips and cards appearing | UI Pop Sound — https://pixabay.com/sound-effects/film-special-effects-ui-pop-sound-316482/ | 0.03–0.45 |
| `typing` | Visible typing (plays only for the typing span) | Keyboard Typing Sound Effect — https://pixabay.com/sound-effects/film-special-effects-keyboard-typing-sound-effect-335503/ | 0.40–3.45 |
| `callend` | A call ending | End Call — https://pixabay.com/sound-effects/household-end-call-120633/ | whole clip |
| `stamp` | A stamp landing | Stamp — https://pixabay.com/sound-effects/film-special-effects-stamp-81635/ | 0.05–0.28 (first hit) |
| `whoosh` | Beat-synced scene cuts, stage swaps, chapter and brand cards | Simple Whoosh by DRAGON-STUDIO — https://pixabay.com/sound-effects/film-special-effects-simple-whoosh-382724/ | 0.03–0.45 (peak about 0.12 s in) |
| `tick` | Row highlights, scrubbing | Soft UI Pop – light, minimal click by humordome — https://pixabay.com/sound-effects/technology-soft-ui-pop-light-minimal-click-451232/ | 0.00–0.28 (first click) |

Use `tick` for one highlight at a time. Fired in a quick run (a tick per marker mark on a frame grid, a tick per plan row) it reads as an odd "ding ding"; the user rejected that on the ChatGPT GIF video. Give a run of marks one sound, or none.

The synthesized click is the fallback only; the user asked for a real recorded click. Rejected as odd-sounding: Positive Notification, Traditional Stamp, UI Checkbox Tick, and the synthesized swish, pop, coin, stamp, tick and uh-oh.

```bash
python3 <skill-dir>/scripts/prepare_sfx.py --out <project-dir>/video/public/audio/sfx \
  swish=<project-dir>/sfx-source/swoosh.mp3:0.08:1.12 pop=<project-dir>/sfx-source/pop.mp3:0.03:0.45
```

Music used so far: "Corporate Upbeat" by NastelBom (https://pixabay.com/music/upbeat-corporate-upbeat-323642/): light 16 s intro, full energy from 0:16, breakdown 1:04–1:20, ending at 1:52–1:54; 2 s bars. Starting it at 0:00 puts the full-energy entry on a handoff about 16 s in; `--ending-jump 60` lands its ending on a brand card near 50 s.

"Product - Product Launch" by Monume (https://pixabay.com/music/old-school-funk-product-product-launch-603962/, no Content ID notice): old-school funk, about 109.8 BPM (bar ≈ 2.19 s), groove from 0:08 (avoid 0:00–0:08: its hits have silent gaps), ending from about 1:20. Picked for the Google Vids product-ad video; start it around 0:10.3 so a downbeat lands on a chapter card 16 s in, and jump a whole number of bars to reach 1:20 under the brand card.

Rejected: "Dance Upbeat Pop" by Kulakovka for a product-ad explainer (wrong style, felt off the beat); the Soft Notification chime by Universfield (https://pixabay.com/sound-effects/film-special-effects-soft-notification-131438/), first on a feature-card title and again on a feature card and a phone price-alert toast (dots part 1, 2026-12): the user heard it as an unnatural "ding" every time. A result, message or notification appearing now plays the soft `pop`; the template no longer plays `coin` or `notify`.
