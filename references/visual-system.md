# Vertical motion system

Build natively at 1080×1920 and 30 fps. Use a warm near-white background, near-black text, one cool accent, and one warm accent. Avoid branded imitation, glassmorphism, neon HUDs, generic particles, and decorative zooms. A very slow push (about 3% over a scene) with a faint handheld sway is fine: it keeps frames alive without pulling attention.

## Reusable scenes

- `pain-hook`: tangible backlog, repetitive clicks, or scattered inputs; reveal the payoff within three seconds.
- `before-workflow`: stack 2–3 manual steps and make the bottleneck visible.
- `ai-handoff`: compress or route the stack into the tool; distinguish real UI from explanatory graphics.
- `after-workflow`: show the changed order and fewer handoffs, without unsupported clocks or multipliers.
- `before-after`: compare the same task and person, not unrelated stock imagery.
- `human-check`: pause motion and foreground the approval, correction, privacy, or judgment step.
- `next-action`: resolve into one reversible experiment and readiness label.

## Every screen: reading load, pacing, and variety

Check every scene, not only the whole video. Render a still at each scene's busiest moment and read it at phone size.

- **One idea per screen.** Keep authored on-screen text (label, headline, card and beat labels; captions and real UI excluded) at or under 18 words per scene. If a screen needs more, split it into beats that appear one at a time, in sync with the words that name them.
- **Animate instead of writing.** Turn a list into a `flow` of icons (not in the next-action scene), a changed value into a `fix` (strike and replace), a long screenshot into `focus` bands that light one row at a time, a "find it in the recording" step into a `scrub`. Hide the human-check and next-action text boxes by leaving `visual` empty when beats already carry the point.
- **Show the real thing, not a word for it.** When a screen can show what the thing actually looks like, simulate it instead of writing its name in a box: a phone lock screen filling with notifications for "too much news", a channel card with real thumbnails and a pointer clicking Follow for "follow us", the real product UI for a feature. Use text only for what a picture cannot carry.
- **No cheap icons in place of words.** Do not swap text for emoji, clip-art, or a row of generic icons in boxes; they look cheap and still need reading. Icons are fine when they are simple line drawings with one stroke width and the video's colors, and better when they move (a stopwatch hand that turns, a check that draws itself). If no good picture exists, leave the point to the narration.
- **Composition reads top to bottom.** Each screen reads in one order: what this screen is about (eyebrow or headline) at the top, the one thing to look at in the middle, the caption at the bottom. Give the screen one visual focus and no competing headings: when reusing footage from another video, crop out its own headline, labels and captions so only this screen's set remains, and zoom so the action fills the frame instead of floating in empty space.
- **Open fast.** The first frame must already show the situation, and something new should appear within the first second; the first seconds must show what the cover promised. The cover itself is designed separately (`story.cover`, see [packaging.md](packaging.md)), not taken from a frame.
- **Keep the screen moving, but readable.** Something visible should change at least every 4 seconds; a scene that sits still longer loses the viewer. Keep each new state up for at least 1.2 seconds so it can be read.
- **Vary the form.** Mix real UI, icon flows, audio scrubbing, corrections, role strips, focus bands, stamps, and chips. Do not use the same form in two neighboring scenes.
- **One color per object.** Icons in the same row must not share a color. The template gives each kind of object a fixed color for the whole video (recording teal, table violet, email amber, date pink, person blue, document green); keep it when the object reappears so the viewer can follow it. Override with `palette.objects` or an item's `color`.
- **Calm, harmonious color.** Light tinted backgrounds, white cards, one phase accent per screen, and object colors only on icons. Avoid muddy browns and olive, neon on neon, red text on a coral background, and more than three saturated colors on one screen.
- **Layered type, not all bold.** Use four levels: an eyebrow (small spaced capitals with a colored dot), one headline (semibold, about 700, with one key word in the accent color via `*word*`), labels (medium, 500–600), and notes (regular, 400–450, muted). Only one element per screen gets the heaviest weight (800+), usually a single display word; captions stay at 600 with only emphasized words heavier. Check that the font really has these weights on the rendering machine: when the named font is missing, the browser falls back to another one and every weight can look the same heavy black. The template puts the system font (SF Pro on a Mac) first for English for this reason. Look at a still and ask whether you can tell headline, label and note apart at a glance; if not, step the weights down.
- **No lonely words.** Never leave one word alone on a line in a headline, card, or caption. The template balances headline and caption lines automatically; rewrite a headline if it still breaks badly.
- **Nothing covers anything.** No element may hide another element's text or the detail it points at. Put callouts beside or above their target without covering it or a column header, put stamps in empty corners, keep content above the caption zone, and make sure the incoming scene fully covers the outgoing one during a transition. Check stills in the middle of every transition as well as in the middle of every scene.
- **Each phase looks different.** The template themes scenes by phase: the problem (pain, before) on coral with a red-orange accent, what AI changes (handoff, after) on lavender with violet, the person's job (human check) on light blue with blue (the person color), and the try-it on mint with green. Chapter-card gradients run from a light tint to a deep, saturated tone of the same color; never darken a warm color toward brown. The eyebrow, headline accent, a large faint phase word in the background, and the progress-bar segment all take the phase color. Match each chapter card's `color` to the phase it opens. Override with `palette.phases`.
- **Transitions between phases.** Every scene change gets a short entrance (about 0.4 s) that cycles slide, circle wipe, and rise; set a scene's `enter` (`slide`, `wipe`, `rise`, `none`) to choose one. A phase change (before → AI handoff or after, after → human check) gets a readable full-frame chapter card from `story.transitions` (timing in "Scene rhythm" in [pacing-and-review.md](pacing-and-review.md)). Give each card `kicker` (a 1–2 word tag such as "NOW" or "YOUR TURN") and, whenever the phase change has a cause, `from` and `to` icon lists so the card shows the handoff (three notes become one table; a table becomes a date and a person to check) over a gradient background. Use at most two or three chapter cards, each with its own color and symbol; `check_story.py` requires one between before and after.
- **Progress bar.** The template draws a thin chapter progress bar at the top (one segment per scene, hidden on the brand card). Set `"progress": false` in story.json only when the platform already shows one.

- **Color carries meaning.** Give each color one job for the whole video and say it in one sentence (for example: purple is the AI result and the current step, coral is the problem or what to check, everything else is neutral). Never color items by position, so that step ① and step ③ come out the same orange for no reason. Tint backgrounds a little toward a palette color, never toward grey, which reads muddy; texture or grain must not darken the frame.
- **Step chips are a stepper.** When a row of chips names the steps of a workflow, the current step is filled in the accent color, finished steps turn white with a ✓ in place of their number, and later steps stay pale. A "Before" chip uses the problem color while the old way plays, then goes pale.

`scripts/check_story.py` enforces the word limit and the 4-second rule (both in `scripts/limits.json`) and lists neighboring scenes that share a form.

## Look made by a person, not by AI

Viewers tune out what looks machine-made. Check every screen for these tells and replace them:

- **Words:** marketing lines such as "turns new tools into real productivity". Write what a person would say out loud, with a little attitude ("And somehow, a new AI tool every day").
- **Pictures:** sparkle ✦ icons for "AI" (the small "✦ AI-generated" disclosure badge is the one exception), glowing logos, abstract funnels and arrows-into-boxes diagrams, perfect symmetry everywhere. Show real content instead: a real screen, a frame from the actual result, our own earlier video playing in a phone.
- **Placeholders:** grey bars standing in for text. Put real, readable specifics: names, times, amounts ("Re: Q4 numbers?", "Recording 30:12").
- **Type:** cute or decorative fonts (serif italics, handwriting) clash with a clean bold sans; set a key word apart by color only.
- **People:** do not draw people in code; dot eyes, big heads and block bodies look childish. Use a professional illustration set (Humaaans by Pablo Stanley is CC0), recolor its clothes to the palette, and record the source. People must be physically sensible: hands attached, nothing floating, faces not hidden behind props, no chair legs poking out under a desk.
- **Human touch:** circle the one result that matters with a marker stroke, as a person would; add soft grain and the slow push above.

## Marks, comparisons and reused footage

- **Marker marks never cross text.** A circle is a true ellipse drawn outside the words with a little wobble and an overlapping finish; mark a block of text with one stroke down its left side instead of a circle.
- **Before → after as picture-in-picture.** When the old way and the new result both come from footage, shrink the "before" into a corner card that keeps playing (about 0.5 s to shrink, about 1 s held, labeled BEFORE) while the result fills the frame beneath it. It keeps the comparison visible without a strike-out, and it differs from the sideways push used between chapters. The corner card must not cover a headline.
- **Crop out the source video's own chrome.** When reusing our earlier videos, cut away their captions, progress bars and transition frames (check the last half second of every segment); clip the bottom of a crop when the source caption would show.
- **Name the feature and show the payoff.** An example from footage names the new feature in the narration ("with ChatGPT's new audio uploads") and ends on its most striking result (a live calculator, a drafted email), not on the first table it produces.

## Story beats in story.json

The template turns these optional scene fields into the beats proven in the first English video. Times (`at_sec`) are seconds from the scene start; place them on the matching narration words after fitting the timeline to the audio. Run `scripts/check_story.py <project-dir>/video/src/story.json` before rendering.

- `new_feature` (pain hook): `{at_sec, date, name, accent, capability, items: [{icon, label}]}`. The pain stack yields to a card naming what is new, its official date, and up to three objects it produces.
- `new_tag`: short text such as `"New in ChatGPT"` shown as a NEW pill under the scene label.
- `shot`: a real screenshot region, `{src, source_width, crop: {x, y, w, h}, evidence, click, reveal, stamp, callout}`. Coordinates are source pixels. `click: {at_sec, x, y}` moves the cursor to the control and presses it; `reveal: {at_sec, frames}` wipes the result in; `stamp: {at_sec, label}` marks the new capability; `callout: {at_sec, x, y, title, note, until_sec}` points at the detail to check, with (x, y) just above it; set `until_sec` so it leaves when the focus moves on. Crop so product text reaches about 40 px. `evidence` is a tool tag, `"Tool|note"`: the tool's name in a white pill with an accent dot, then a short muted note ("ChatGPT · GPT-6|our test, Nov 24"). `callout.color` overrides the warm fill (green for a right answer); `click.fade: true` fades the pointer out after the click so it does not sit on the result.
- `shot.width`: display width in frame pixels (default 936). Use `1080` for recordings: the shot fills the frame edge to edge with square corners, the stamp stays on screen, and shot scenes leave less room under the shot (see "Recordings fill the frame" below). Crop the recording to about 1.2 (w/h) so it fills the space between the headline and the captions.
- Recordings in `shot`: a `.mov`/`.mp4`/`.webm` `src` plays as video. `from_sec` is where in the recording to start, `rate` the speed (slow a drag to 0.75, speed a long answer up to about 2), `hold_start_sec` keeps the first frame still while the narration sets it up, and `freeze_at_sec` stops on the moment that matters. `alt: {at_sec, src, source_width, crop, from_sec, rate}` fades to a second clip or image at `at_sec` with a crop of the same aspect ratio, e.g. the real result right after a click; prefer a real recording of that click to a synthetic one.
- `shot.masks`: `[{x, y, w, h, from_sec, until_sec, style}]` in source pixels and scene seconds. `style: "tile"` is a solid card (`fill`, `radius`, optional `label` such as "Photo hidden" with `font`), `"bar"` a grey text bar on `bg` that stands in for a name, address or phone number (`bar_w`), anything else a blur. What to mask is in "Mask people, not places" below.
- `shot.board`: `{at_sec, title, note, rows: [{name, sub, marks, mark_at_sec, tally, tally_note, tally_at_sec}]}`, a tally card that slides up over the recording once the evidence is seen. `marks` is a string of `x` (wrong), `v` (right) and `-` (blank), one per try, each popping in at its own `mark_at_sec`; `tally` ("3 of 4") and `tally_note` ("1 came back blank") follow. Use it for repeated tries of the same request across tools; keep the title a plain question ("Is 'Mueller' in the right place?") and name each tool the way a first-time viewer knows it ("Google Maps' AI", sub "Ask Maps"). It counts toward the 18 words, so keep rows to a name, a sub and a tally.
- `compare`: `{img, img_width, rows: [{input, at_sec, crop: {x, y, w}, pin: {x, y}, ok, result}], note: {at_sec, text}, stamp: {at_sec, label}}`, "what you type → where it lands" rows: the typed input in a field, an arrow, and a square crop of the real result with a pulsing ring on `pin`, then a ✓/✗ result chip. Use it to show why one input works and another fails (a name vs an exact address); `note` adds one short caveat.
- `stoplist`: `{title, subtitle, avatar, badge, avatar_at_sec, rows: [{label, at_sec, icon, color}], extra: {label, at_sec, icon}, shuffle_at_sec}`, a to-do or stop list that builds itself in a pain hook: the person's avatar and role badge pop in, rows slide in on the words that name them, `extra` adds one more item ("+ lunch?"), and at `shuffle_at_sec` the rows hop and a "?" pops ("Best order?"). Row icons default to `home`. With `new_feature`, the list fades back when the feature card arrives.
- `new_feature.items[].img`: a thumbnail of the real output instead of the icon; `new_feature.highlight_at_sec` (with `highlight_index`, default the last item) rings the item the video is about and dims the rest.
- `roles`: `{at_sec, you: {icon, label}, ai: {name, outputs: [{icon, label}]}}`. One action from the person, outputs ticking off for the AI.
- `checks` with `checks_at_sec`: up to three `{icon, label}` items the person verifies.
- `plans`: `{at_sec, title, feature, icon, plans: [{name, on}]}` from the official source. Reads like a pricing table: `title` says whose plans ("ChatGPT plans"), `feature` heads the ✓/✕ column ("Audio uploads"), and included rows tick in turn. Prefer it to `access`, whose colored chips did not say what was included where.
- `access`: `{at_sec, label, plans: [{name, on}]}`, the older chip row; unavailable plans are struck through.
- `flow`: 2–4 `{icon, label, at_sec}` tiles with arrows, each appearing at its own time; labels are 1–2 words. Use it for a short sequence when no real UI can show it, never in the `next-action` scene: the user rejected boxed icon cards for next steps, and `check_story.py` fails on it there.
- `call_end`: `{at_sec, people: [name, name], timer, end_at_sec, file}` a generic video call (not any real product): two people, a running timer, a hang-up click at `end_at_sec`, then the saved recording slides out. Opens a story that starts from a meeting.
- `toast`: `{at_sec, icon, title, note, until_sec}` a system-style notification that slides down. Open with one so the first frame already shows the situation ("Call ended · Recording saved") and the first seconds move fast.
- `fix`: `{at_sec, label, wrong, right}`. The wrong value is struck through and the right one pops in.
- `scrub`: `{at_sec, length, file, ask, ask_at_sec}`. The recording's waveform player whose playhead jumps back and forth; `ask` pops above it (e.g. "Who said Thursday?"); `file` hangs the recording chip under it.
- `replay` and `send` (human check against the source): `replay: {at_sec, jump_sec, replay_sec, file, length, who, quote, marker}` shows the same recording player; at `jump_sec` the playhead jumps to the moment `who` said `quote`, and at `replay_sec` it rewinds there again. `send: {at_sec, label}` is a button the cursor clicks once the check is done. Put `jump_sec` on the narration that names the quote, and `send.at_sec` on "send". Use them instead of "Replay → Send" icon tiles.
- `tryit` (next action): `{consent: {at_sec, people: [a, b], ask, yes}, old: {at_sec, file, length}}`. The opening's call window returns small: one person asks (`"OK to record?"`), the other agrees (`"Sure!"`), and the recording dot starts; then the window slides away and the cursor drags an earlier recording into a ChatGPT-style box. `old.file` is a placeholder (`old-call-xxx.mp3`, length `xx:xx`), never a realistic name. Start `old` at least 1 s after `consent`.
- `shot.zoom`: `{at_sec, frames, from}` starts on a wide crop of the whole result (same aspect ratio as `crop`) and pushes in, so viewers see everything the tool produced before the detail. `shot.summary` (`{at_sec, text, until_sec}`) is a dark pill over the bottom of the shot; avoid it: the user read dark summary pills as captions. Use a callout, a stamp or the narration instead.
- `shot.drag`: `{at_sec, frames, from, to, file, region, mask}` carries a file card in with the pointer and reveals the real attachment (`region`) on drop.
- `shot.type`: `{at_sec, frames, region, lines, mask}` uncovers the real typed text left to right, line by line, with a caret and key sounds.
- `shot.click` now hovers first (hand pointer and a glow), presses, and ripples; `shot.wait`: `{at_sec, frames}` shows neutral progress dots (never an imitation of the product's own loading screen).
- Build a product interaction as one flow, the way a person works: open → drag the file in → type the request → hover and click → wait → result in full → push in to the detail.
- `shot.frames` and `shot.frame_sec`: play a generated GIF (or any short loop) inside its real UI. `frames` is the list of real screenshots, each with one real GIF frame in its player, and `frame_sec` the GIF's own seconds per frame, so the loop plays at its true speed; every other `shot` beat (click, stamp, callout, focus) still works on top. The same fields play a screenshot sequence the agent captured in its own browser (see "Screenshot sequence" in [hands-on-test.md](hands-on-test.md)); the frames loop, so keep the scene shorter than the sequence.
- `strips`: `[{at_sec, label, live, segments: [{label, sec, tone}]}]`, one or two bars that show how long each state lasts in one loop ("OPEN 1.3 s | CLOSED 0.8 s"); `tone` is `warm`, `cool`, `ink` or `muted`. Place it under a `shot.frames` loop and set `live` so a playhead follows the same clock. Two strips (before, after) make a fix measurable.
- `shot.marks`: `[{kind, x, y, r, label, color, at_sec, until_sec}]` in source pixels, drawn on the recording. `x` pops a red cross badge on a wrong result (a pin in the wrong place); `ring` draws a slowly turning dashed circle with a label ("Real Mueller") where the right answer is; `pulse` loops rings on a control the viewer should notice. Use `x` + `ring` together so a mistake is loud and its fix is visible in one frame.
- `shot.stamps`: `[{at_sec, until_sec, label, color, style}]` extra stamps on the shot ("WRONG PLACE" in red, then "4 OF 4 TRIES"); `until_sec` lets one stamp make room for the next. `shot.stamp` hides itself once a `board` slides up.
- `shot.tag_color`: fills the tool tag with the tool's own color (white text), so each tool keeps one color through a comparison. `shot.enter_at_sec`: the shot slides up at that moment instead of being there from the start (e.g. after a collage leaves).
- Scene `stamps` (`[{at_sec, label, color, style}]`, placed with `style`), `paper` and `accent`: a stamp on any scene, and a scene background and accent that override the scene type's (the progress bar follows `accent`). Give each tool's round its own paper tint and accent.
- `versus`: `{at_sec, sides: [{name, sub, img, color}, {…}]}`. Two tool tiles slide in from the sides and a VS badge pops between them. The tile picture must show the tool's own screen (its input box, its AI panel), not just a map both tools share, or viewers do not see two AIs.
- `duo`: `{top, bottom, vs_at_sec, vs_top}`, two real recordings stacked full width with a VS badge on the divider: the stronger version of `versus`. `top` and `bottom` are shot objects (src, crop, `from_sec`, `freeze_at_sec`, `alt`, `masks`, `marks`) plus `evidence` (the tool tag, required), `tag_color`, `band` (the strip's background) and `enter_at_sec`. Show each tool's entry point and the same request typed into it.
- `collage`: `{evidence, until_sec, height, items: [{label, icon, color, note, img, source_width, crop, width, x, y, rotate, masks, at_sec}]}`, "what the answer contains": up to four crops of the tool's real answer drop in like photos pinned to a board, each with a colored label chip (Route / Times / Lunch) on the word that names it. `x`, `y`, `width` place each crop in frame pixels inside the content area; overlap them a little and tilt them a degree or two. With `until_sec` and a `shot` (with `enter_at_sec`), the collage lifts away and the recording comes in; only the wordier of the two counts toward the 18 words.
- `columns`: two `[{title, color, at_sec, items: [{kicker, text, sub, warn, img, source_width, crop, masks, pin, at_sec}]}]` columns, one per tool, each card a ✓ GOOD AT (or, with `warn`, a yellow ⚠ THE CATCH) with a small real crop; `pin` pulses a red ring on the crop. Every card needs a picture: the user found the text-only version unclear. `kicker` overrides the label. Keep it to one or two cards per tool: it counts toward the 18 words like everything else.
- `verdict`: `{at_sec, title, sides, jobs, chips, follow}`. Either `sides` (`[{name, sub, result, note, ok, color, winner, badge}]`, the winner lifted with its badge, default OUR PICK), or no sides and `jobs` (`[{job, tool, icon, color, img, source_width, crop, pin, at_sec}]`): one row per task, a real crop of that task's result → the tool to use. Then `chips` (`[{kicker, text, icon, color, at_sec}]`) for takeaways and `follow: {at_sec, text}` for the follow pill. `title` states the test's scope ("Our test · 1 city · 4 tries each").
- `story.score`: `{start_sec, end_sec, sides: [{name, color, result, ok, at_sec}]}` in whole-video seconds: a small running score in the label row, top right ("ChatGPT ? vs ? Ask Maps"); each side flips to ✓/✗ and its result when its round is decided. Keep it small and white so it never looks like a caption.
- `shot.focus`: `[{at_sec, y, h}]` source-pixel bands; everything else in the screenshot dims so one row is read at a time.
- `steps_at_sec`: times at which before/after step cards appear, instead of all at once.

Set `"sfx": true` in story.json after generating `public/audio/sfx` with `generate_story_audio.py sfx`; each beat then plays its matching swish, pop, stamp, or return. Icons come from `components/Icon.jsx`; add a new icon there rather than inlining SVG in a scene.

Write a custom scene component only for a beat these fields cannot express, such as a bespoke object handoff, and reuse the components in `components/Beats.jsx` inside it. `public/assets/example-ui.svg` is placeholder UI for the template; never ship it in a video.

## Lessons from the ChatGPT audio-upload video

The user asked for each of these; build them in from the start.

- **One object, one look.** Whatever the story follows (a recording, a file, a document) looks the same every time it appears: the same chip, icon, color, name and length, and the same waveform for audio. `RecordingChip` and the shared waveform do this for recordings in `call_end`, `scrub`, `shot.drag` (set `drag.length`), `replay` and `tryit`. Viewers should be able to tell it is one recording from the opening to the end.
- **Highlights stay whole.** A focus frame keeps all four sides visible, including on a screenshot's first or last row; the template keeps it inside the card. Crop so the last highlighted row ends inside the crop with a little margin.
- **Show the check, not its name.** For "verify before you act", animate the act (jump to the moment in the source, show what was said, correct the value, then click the action) rather than tiles labeled "Replay" and "Send".
- **Say whose plans.** A plan table names the product's plans and the feature, e.g. "ChatGPT plans" with an "Audio uploads" column. Show only plans the official source names (see [fact-rules.md](fact-rules.md)).
- **No boxed text-and-icon cards for next steps.** The user rejected cards holding an icon, a number and a label, and cards with mini illustrations, as ugly and confusing. Animate a concrete moment with objects the viewer has already seen (`tryit`), or leave the step to the narration.
- **Placeholders for illustrative things.** A file, name or number that only illustrates (not evidence) uses an obvious placeholder such as `xxx`, so it cannot be mistaken for a real one. Keep fictional company names generic; check that they do not match a well-known brand.
- **Nothing jumps.** An element that appears later keeps its space from the start, so the rest of the layout does not shift when it arrives.

## Lessons from the Google Vids video

- **Make an upgrade visible, not just stated.** Pair three proofs: a value bar (Before 8 s, grey → Since Nov 5 15 s, accent, source line under it), the real UI showing the new value (zoom and circle a label such as "720p · 0:15"), and a progress bar under the playing result with a red marker at the old limit that pops "Old max: 8 s" when playback passes it, ideally before the payoff (she only speaks after 8 s). Keep the marker label hidden until it is crossed; a faint pre-label reads as noise.
- **Annotate the real UI instead of describing it.** To explain a prompt, color-highlight its words on the real screenshot (orange "Who" on "A woman", blue "Where" on "crowded subway train"), labels just above the words and outside the crop so they never sit on toolbar buttons, and give the spoken line its own speech bubble. Crop to the text lines only. A generic white pill with an icon and a phrase looks like a search box; avoid it.
- **Warnings are stamps, not chips.** Stamp "FAKE FEATURE" in the warm color on the AI frame (with the recorded stamp sound) where it covers neither the evidence nor the AI label.
- **Number parallel options.** Two old ways get numbered, color-coded headers at the same height ("1 · SHOOT IT", "2 · AI VIDEO APPS") so a viewer sees two separate paths, not one long scene.
- **Make the product unmistakable.** Put the product's icon and full name ("Google Vids") on the feature card title and on every recording's evidence label, in ink at about 28 px, not small grey caps. When no official asset is available, an icon cropped from your own recording of the product is acceptable for identification; record it in `source-ledger.json`.
- **Label every generated clip.** Burn a small "✦ AI-generated" badge (English only) into the corner of every AI-generated clip, every inset and every card thumbnail of one, so the video is disclosed even if the platform checkbox is not ticked; the cover inherits it. Put the badge where stamps and circles will not cover it.
- **Open with a breath.** Leave at least 0.6 s after the hook line and cut the picture inside that pause, so "No camera shot this ad." and "You sell headphones." do not run together.
- **Don't leave a card empty.** Bring a card's first row in within about 0.5 s of the card; show its proof (clips) after the rows, not before.

## Lessons from the GPT-6 map video

The user asked for each of these in review; build them in from the start.

- **Recordings fill the frame.** A screen recording is the evidence, so show it big: `shot.width: 1080`, cropped to the part that matters, not a small card floating in empty space. Hide what the template would otherwise draw over it.
- **Explanations must not look like captions.** Text that explains the screen sits on or beside the UI as a callout, a tool tag, a stamp, a board or a compare row, never as a dark pill or bar near the caption zone: the user read dark summary pills as a second caption. The source line is a tool tag (`"Tool|note"`), not grey capitals.
- **Mask people, not places.** Hide only people (faces, photos of people, a person's name) and a named real business's identity (its name, address, phone, logo, its own photos). Leave maps, streets, buildings and other environment photos visible; blurring them looks odd and hides the evidence. Use solid masks (`tile`, `bar`), which cannot leak the way a light blur does, and check them frame by frame in the real render: a recording scrolls, so a mask sized on one frame can leave a strip of the photo showing a second later. Extend the mask or split it in time (`from_sec`, `until_sec`) until every frame is covered.
- **No jumps in the story.** Each scene follows from the last: name what a tool is the first time it appears ("Ask Maps, Google Maps' own AI"), and make a handoff a visible action (click the real "Open in Google Maps" button, then show what it opened) instead of cutting to the next app. When a step is missing, record it rather than bridging it with a label.
- **Comparing two tools (v6–v8 of the same video).** Make both tools read as AI from the first shot: show each one's own entry (`duo`: the same request typed into each). Break each answer into its parts on the words that name them (`collage`), so "route, times, even lunch" is seen, not just said. Make a mistake loud: a red ✗ on the wrong result, a ring on the right place and a stamp (`shot.marks`, `shot.stamps`). Keep a small running score (`story.score`). End on which tool to use for which job, each with a picture (`verdict.jobs`), not on a single winner; state the test's scope in the verdict title and show what the losing tool does well (`columns`), or the video reads as too absolute. The tests behind these numbers are in "Comparing tools" in [hands-on-test.md](hands-on-test.md).
- **One Remotion render at a time.** Never run two renders or stills at once, not even a cover still beside the final render: the second one killed the first render's browser. Wait for one to finish (or stop it) before starting the next. Recordings render slowly; use `--timeout 240000 --concurrency 2` and run the render in the background.

## Motion grammar

Give every transition a cause: stack, sort, compress, hand off, verify, or complete. Change hierarchy, scale, density, direction, or media every 2–4 seconds while preserving at least 1.2 seconds for important reading. Animate in the order task object → explanatory label → evidence → caption. Use one primary movement per beat.

Shape rhythm in waves rather than giving every scene the same pace. Accelerate repetitive operations such as opening, importing, searching, and sorting; slow down when showing the result, decision, evidence, or responsibility boundary. Carry a document, task, prompt, summary, or checkmark from one scene into the next so the downstream scene visibly receives the upstream output.

Use zoom only to direct attention to a consequential detail: the selected import file, the relevant product result, the unfinished task inside a summary, the source sentence used for verification, or the final output replacing a stack of inputs. Pair the zoom with a state change or highlighted evidence; avoid decorative push-ins that do not clarify the workflow.

Readable chapter transitions and caption timing around them follow "Scene rhythm" and "Caption behavior" in [pacing-and-review.md](pacing-and-review.md); shorter overlays are only for nonverbal action handoffs.

Render captions once at composition root. The platforms draw over the video: top tabs and search (about the first 200 px), a button column on the right (about x 900–1080, y 860–1720), and the account name and post text above the bottom bar (about y 1460–1790). The template keeps clear of them: the progress bar and the scene label start below 190 px, the caption bar hugs its text (at most 820 wide, centred) and ends at y 1450, and the scene body sits between the headline and the captions. Keep key details out of the right-hand column too. Check stills with `scripts/platform_overlay.py`, which lays approximate YouTube Shorts, TikTok and Instagram Reels interfaces over them.

When a scene's body is taller than the room above the captions, the template scales the whole body down by one factor, measured at the scene's tallest moment, so nothing slides under the captions and nothing changes size mid-scene. Run `npm run layout -- --min-fit 0.85` (the value is `body_fit_min` in `scripts/limits.json`) before every review: it lists each scene's scale and fails when a body had to shrink below 85%. Then the scene holds too much; drop a beat, a row or a card, or split the scene, instead of accepting smaller type.

## Show the work, not only the labels

When a workflow step describes a visible human action, prefer an embodied demonstration over a list of text cards. Keep the same person, task object, and workspace continuous while showing the action itself: opening files, moving the cursor, searching, highlighting, copying, dragging, checking, or approving.

For a three-step manual workflow, default to three consecutive beats in one stable scene:

1. Show the person performing the first action on the task object.
2. Move or zoom to the exact information being found or changed.
3. Show the result being transferred into the next artifact.

Use short on-screen labels to clarify the action, but do not make labels the primary evidence that the action occurred. Animate the causal objects: documents open, highlights appear, selected content moves, and the summary fills. Preserve enough screen time to understand each action before advancing.

Use an abstract workflow only when a literal action cannot be shown clearly, would falsely imply access to a real product, or lacks legally usable visual evidence. An abstract workflow must still be immediately understandable without relying on its labels:

- Give every step a recognizable icon or miniature task object, such as a document, folder, search lens, highlight marker, clipboard, calendar, person, check mark, warning, or approval button.
- Animate the actual verb: a file opens, a lens scans, a marker highlights, selected text moves, cards merge, a person checks, or a status changes.
- Preserve the task object across steps so the viewer can follow what changed. Do not replace the object with unrelated icons at every stage.
- Use direction, spacing, scale, and color to distinguish input, processing, output, and human responsibility.
- Keep labels short and secondary. If the diagram only makes sense after reading all the text, redesign it.
- Avoid static checklists, generic boxes connected by arrows, decorative particles, or icons that do not participate in the action.

Prefer one clear action per beat. For a three-step abstract workflow, show three short animated beats rather than placing all steps on screen at once.

## Reconstruct real interaction when evidence permits

Use this evidence ladder for any visible product operation:

1. Cleared real screen recording or official product demo.
2. Cleared real screenshot animated with truthful cursor, crop, zoom, and state changes.
3. A clearly labeled, faithful reconstruction of the real interaction environment based on verified UI behavior.
4. An abstract workflow only when the first three options are unavailable or would imply unsupported access.

For a reconstructed interaction, preserve the product's recognizable information architecture without copying protected brand assets beyond cleared evidence. Show the surrounding workspace, the control being clicked, the resulting menu or modal, and the next state. Do not replace `Settings → Import → Choose files` with three static cards. Animate the cursor clicking Settings, reveal Import inside the settings surface, open a file picker, select concrete files, confirm the action, and show the imported result.

Treat a click as a causal event with five visible phases: cursor approaches, target reacts, click feedback appears, the old state yields, and the new state enters. Hold the new state long enough to understand the relationship. For prompts, show typing, a clearly visible Send click, immediate button feedback, a short processing state, and the resulting view entering slowly enough to connect cause and effect.

Use camera-scale motion as attention guidance. Push in toward the clicked control, selected file, generated result, unfinished item, or verification sentence; then settle gently to a stable scale. Avoid constant zooming. Every push-in must answer “what should the viewer inspect now?”

## UI sound as causal feedback

Sound effects follow "Sound effects" in [pacing-and-review.md](pacing-and-review.md) and the approved sounds in [sound-library.md](sound-library.md).

## Establish the task before the actions

Before showing a sequence of clicks, searches, or copy-and-paste actions, establish the concrete task those actions are meant to complete. Show the deadline or trigger, the desired deliverable, and two or three pieces of information the person needs. For example: tomorrow's meeting → one-page preparation summary → previous decisions, unfinished tasks, and owners.

The viewer should understand both “what is the person doing?” and “what are they trying to finish?” before the manual workflow accelerates. Keep the goal visible through a stable artifact, such as an empty summary page, checklist, calendar event, application form, itinerary, or draft. Let later actions visibly fill or complete that artifact.

## Product identity and workflow continuity

Use official original logo and wordmark assets with their native proportions and colors. Do not substitute an asterisk, emoji, generic typeface, or the video accent color for a product identity. Record the source and rights status separately from factual UI evidence. Narrative mentions can use the video font; branded headers, avatars, and identity labels use the real mark. Preserve user-supplied brand spelling and tagline exactly.

Build input, output, human edits, verification, and export from one shared example data model. Show enough substantive input to justify the output; use honest scrolling and page counts rather than padding with repeated text. Keep draft/completed, sent/approved, and scheduled/performed distinct throughout.

Before and after must show who performs the work: manually read, decide, and type versus AI drafting and organizing, followed by human review. Prove each important feature through a visible action: reopen a saved artifact, ask for a change on the same document, type a direct edit, show saving, and carry that edit into the export. Do not rely on a badge or headline as feature evidence.

UI typing uses character entry and a caret. Captions reveal short semantic word groups with a stable final hold; they are not an editor typing simulation. Copy/paste must show selection, contextual menu or shortcut, and the full transferred payload; rewriting must show actual new typing. Anchor zoom to the pointer or target in the same coordinate system. Stop camera motion while people read the result.

For mobile, show one question per page and distinguish section headings through hierarchy, spacing, icons, and background blocks. Never draw outlines over the text. Use a separate transition before explaining a product distinction. Prefer an animated same-document interaction over a dense competitor table. Verify competitor AI features before claiming a difference.

## Introduce the tool or new feature

Give the product promise its own visual beat; a small badge is not enough. When the narration first names the tool or new feature (see "Introduce what is new" in [story-contract.md](story-contract.md)):

- Dim and soften the pain scene (about 15–20% opacity with a light blur) so the task stays visible behind the introduction.
- Raise one feature card in the cool accent with a short spring and a single ring burst, synced to the product name. Contents, revealed top to bottom: a "NEW" label and the official announcement date (only when new), the product or feature name as the largest text, one plain-language capability line, two to four capability objects as icon tiles that pop in one by one, and one line connecting it to this task's object ("3 quotes → 1 paste").
- Lead the card with the tool's real logo or app icon. During research, look for it in the official brand, press-kit, or media page, and record its source and usage terms in `source-ledger.json`. Use the same mark everywhere the product identity appears (feature card, AI reply avatar, chat header, cover), at native proportions and colors, and follow the vendor's brand rules (clear space, no recoloring, no implied endorsement). Fall back to the name set in the video font only when no official asset exists or its terms do not permit this use, and say so in the review. Keep the card inside the caption-safe area and hold it until the scene ends.
- Sound: one swish on entry and a soft pop per tile. Skip the chime on the name: the user heard it as an odd "ding" on the Vids upgrade card.

Where the newness shows after this card follows "Introduce what is new" in [story-contract.md](story-contract.md): a short rotated "NEW in <product>" stamp on the first real AI result, a small "NEW" tag where a second new capability is requested, and the rollout or access status as concrete plan, region or platform chips in the next-action scene. Never put a "NEW" mark on illustration-only UI.

## Collaboration, persistence, and navigation

For collaborative AI documents, demonstrate access and causality: share the document, choose verified editing permissions, show the invited person entering, send a human request, then show the AI revision on that same document. Do not imply automatic team access or unsolicited continuous AI edits. Verify the actual product interaction before reconstructing it.

Show the selected input as one example, not a mandatory route. When supported, briefly show alternatives such as existing conversation or a file with large recognizable objects. Avoid a small-print disclaimer.

Use a thin, unlabeled segmented progress bar when chapter titles already exist. Align segment lengths to real chapter durations; avoid duplicate headings. Keep official wordmarks and product descriptors on one line with preserved proportions, and do not describe a custom descriptor as an official logo.

Explain an important boundary through a readable action and result, not tiny footnotes. If the same-document workspace is the distinction, show saving, reopening, a requested revision and a direct human edit rather than claiming that competing editors lack AI.

## Make each screen easy to follow

Learned from review of the first English video; apply to every scene.

- One focal point at a time. If a viewer could ask "where do I look?", remove or defer an element. Do not show a real screenshot, a summary card, and an explainer graphic that say the same thing at once.
- Stack a consequential change as one column, top to bottom: cause (what the person typed or clicked) → effect (what the product showed, as a tight crop of the real UI) → why (one explainer, such as a break-even bar). Reveal each block when the narration reaches it.
- Prefer one visual explainer over arithmetic. A labeled threshold ("C is cheaper below $1,030") with a marker for the typed value explains a flip better than equations.
- Fill empty space with explanation, not decoration: a "who did what" strip (You: 1 paste → AI: table ✓ chart ✓), a callout on the exact detail, or the next object in the story.
- Never repeat the caption as on-screen text. Late scenes (human check, next action) should use icons and small actions — an envelope sent and a stamped reply, checkmark tiles, keycaps, plan chips — rather than sentences.
- Show differences as aligned rows. Compare options in a grid with one row per rule (price, shipping, discount) so the differences line up.
- Replace generic transition cards with an object handoff that performs the step (quotes flying into the chat box; a field typing the number that decides).
- Label any graphic you draw on or near real product UI as "Illustration" (loading states, emails, stamps) so it is never mistaken for a screenshot. Typed-value animations must reveal the exact values in the screenshot.
- Crop screenshots to the region being discussed and scale them to mobile-readable text (about 40 px or larger) instead of shrinking a whole window.

## Reusable Remotion motion components

Use the prop-driven building blocks in `<skill-dir>/assets/remotion-template/src/components/`; `ComponentsDemo` shows an eight-second English example at 1080×1920, 30 fps. They use only React and Remotion and derive all motion from frame numbers. Frames are local to the enclosing Sequence; coordinates are unscaled parent pixels.

- **Cursor**: use for a visible click or navigation. Pass `path={[{frame: 0, x: 700, y: 900}, {frame: 50, x: 280, y: 750}, {frame: 84, x: 280, y: 750}]}` and `clicks={[60]}`. Points must have strictly increasing frames; movement eases between points and holds at the endpoints. Hold the pointer on the target during the click. Customize `size`, `color`, `rippleColor`, and `clickTiming` as needed. Call `getClickState(frame, 60, clickTiming)` for the target and its old/new content: bind `targetActive` to hover styling, `targetScale` to button depression, and `oldOpacity` / `newOpacity` to the outgoing/incoming views. The cursor renders press feedback and the ripple. Default timing is approach → target reaction (10 frames before press) → press/ripple (6 frames) → old exit (8 frames) → new entry (12 frames); hold the new state for reading. Pass identical timing to the helper and cursor. The caller supplies the truthful UI states rather than the pointer inventing them.
- **TypingText**: use inside an editor or input, never as narration captions. Pass `text`, `startFrame`, and `charactersPerSecond`; customize `blinkFrames` (full blink period), `caretColor`, `showCaret`, and `style`. Text enters by Unicode code point; the caret remains frame-synchronized after typing finishes. Size the input to fit the completed text.
- **FocusZoom**: use to inspect a consequential result. Wrap both the interface and Cursor in it, pass `target={{x: 540, y: 1120}}`, `startFrame`, `durationInFrames`, and final `scale`. `destination` defaults to viewport center; `width` / `height` default to composition dimensions. The transform eases to the final position and then holds exactly. Coordinates must belong to this same wrapper, including any interface offsets. Keep result text readable and within safe margins after zooming.
- **ProgressBar**: use outside FocusZoom at composition root. Pass `durationsInFrames` in chapter order, using actual chapter durations, and optional `startFrame`. Segment widths are proportional to duration, and each fills during its own chapter. Customize `height`, `top`, `inset`, `gap`, `color`, `trackColor`, or `style`; keep it thin and unlabeled. Defaults respect the 72 px horizontal / 120 px vertical safe margins.

- **Shot**: show a tight crop of a real screenshot or recording. Pass `src` (under `public/`), `sourceWidth`, `crop={{x, y, w, h}}` in source pixels, and display `width`; map a source point to the frame with `left + (sx - crop.x) * width / crop.w`. For a recording also `fromSec`, `rate`, `holdStartSec`, `freezeAtSec`, `alt` and `masks` (see `shot` above).
- **Pop** / **Burst** (`Emphasis.jsx`): spring a callout, sticker, or chip into place at a frame; draw one expanding ring when a tool or result appears. Use them on consequential details only.
- **Icon**: line icons for task objects (`paste`, `table`, `chart`, `truck`, `percent`, `lock`, `doc`, `sliders`, `mail`). Prefer icon tiles over sentences in late scenes.
- **Sfx** / **Taps**: play a sound from `public/audio/sfx` at a frame, or varied key clicks for visible typing. Generate the default set with `scripts/generate_story_audio.py sfx`.
- `FullFrameTransition` and `BrandEnding` are exported from `VerticalImpact.jsx` for custom compositions. `ToolkitPreview` renders the icons and emphasis components for layout checks.

Render `ComponentsDemo` at frames 0 (opening), 62 (press/ripple), and 210 (settled result) for layout checks. Also inspect the intermediate states when changing timing; stills alone cannot establish motion quality. Use the components for verified product evidence or clearly identified illustrative UI, not as proof of unsupported product behavior.
