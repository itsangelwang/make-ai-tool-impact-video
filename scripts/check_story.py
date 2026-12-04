#!/usr/bin/env python3
"""Check story.json before rendering: beats (shots, icons, timings), reading load per
screen, how long a screen stays unchanged, and variety between neighboring scenes."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from limits import LIMITS

VIDEO_EXT = (".mov", ".mp4", ".webm")
ICON_FILE = Path(__file__).resolve().parent.parent / "assets" / "remotion-template" / "src" / "components" / "Icon.jsx"
# Scene types whose `visual` text the template shows in a box (an empty visual hides the box).
VISUAL_BOX = {"human-check", "next-action", "ai-handoff"}
BEATS = ("call_end", "toast", "new_feature", "versus", "duo", "collage", "columns", "verdict", "stoplist", "shot", "compare", "flow", "scrub", "roles", "checks", "access", "plans", "fix", "replay", "send", "tryit", "strips", "watch", "hero")


def icon_names(icon_file: Path = ICON_FILE) -> set[str]:
    return set(re.findall(r"^\s{2}([a-z]+):\s*<>", icon_file.read_text(encoding="utf-8"), flags=re.MULTILINE))


def words(*texts) -> int:
    return sum(len(re.findall(r"[\w’'%$:-]+", str(t))) for t in texts if t)


def is_video(src) -> bool:
    return str(src or "").lower().endswith(VIDEO_EXT)


def board_texts(board: dict) -> list:
    texts = [board.get("title"), board.get("note")]
    for row in board.get("rows", []):
        texts += [row.get("name"), row.get("sub"), row.get("tally"), row.get("tally_note")]
    return texts


def stoplist_texts(stoplist: dict) -> list:
    texts = [stoplist.get("title"), stoplist.get("subtitle"), stoplist.get("badge"), (stoplist.get("extra") or {}).get("label")]
    return texts + [row.get("label") for row in stoplist.get("rows", [])]


def compare_texts(compare: dict) -> list:
    texts = [(compare.get("note") or {}).get("text"), (compare.get("stamp") or {}).get("label")]
    for row in compare.get("rows", []):
        texts += [row.get("input"), row.get("result")]
    return texts


def compare_kit_texts(scene: dict) -> list:
    """Words in the head-to-head beats: versus tiles, duo tags, collage chips, good-at/catch
    columns, the verdict, and stamps or labeled marks on a shot."""
    texts = []
    for side in (scene.get("versus") or {}).get("sides", []):
        texts += [side.get("name"), side.get("sub")]
    duo = scene.get("duo") or {}
    for key in ("top", "bottom"):
        part = duo.get(key) or {}
        texts += [str(part.get("evidence") or "").split("|")[0]] + [m.get("label") for m in part.get("marks", [])]
    collage = scene.get("collage") or {}
    texts.append(str(collage.get("evidence") or "").split("|")[0])
    for item in collage.get("items", []):
        texts += [item.get("label"), item.get("note")]
    for column in scene.get("columns") or []:
        texts.append(column.get("title"))
        for item in column.get("items", []):
            texts += [item.get("kicker") or ("THE CATCH" if item.get("warn") else "GOOD AT"), item.get("text"), item.get("sub")]
    verdict = scene.get("verdict") or {}
    texts.append(verdict.get("title"))
    for side in verdict.get("sides") or []:
        texts += [side.get("name"), side.get("sub"), side.get("result"), side.get("note"), side.get("badge") or ("OUR PICK" if side.get("winner") else None)]
    for job in verdict.get("jobs") or []:
        texts += [job.get("job"), job.get("tool")]
    for chip in verdict.get("chips") or []:
        texts += [chip.get("kicker"), chip.get("text")]
    texts.append((verdict.get("follow") or {}).get("text"))
    shot = scene.get("shot") or {}
    texts += [st.get("label") for st in (scene.get("stamps") or []) + shot.get("stamps", [])]
    texts += [m.get("label") for m in shot.get("marks", [])]
    return texts


def screen_words(scene: dict, story: dict) -> int:
    """Authored words a viewer may read at once in this scene, excluding captions and real UI.
    A pain-hook's opening beats fade out when its new-feature card appears, so only the larger
    of the two groups counts."""
    collage = scene.get("collage") or {}
    if collage.get("until_sec") is not None and scene.get("shot"):
        # the collage leaves before the shot comes in, so only the wordier group is on screen
        alone = words(*compare_kit_texts({"collage": collage}))
        rest = screen_words({**scene, "collage": None, "label": None, "headline": None}, story)
        return words(scene.get("label"), scene.get("headline")) + max(alone, rest)
    feature = scene.get("new_feature") or {}
    phone = bool((scene.get("toast") or {}).get("phone"))
    if feature and (scene.get("type") == "pain-hook" or phone):
        # the beats under the card fade and blur when it appears (a phone row takes its flow with it)
        name = [] if feature.get("hide_title") else [feature.get("name"), feature.get("accent")]
        card = words(feature.get("date"), *name, feature.get("capability"), *[i.get("label") for i in feature.get("items", [])])
        rest = screen_words({**scene, "new_feature": None, "label": None, "headline": None}, story)
        return words(scene.get("label"), scene.get("headline")) + max(card, rest)
    texts = [scene.get("label"), scene.get("headline"), scene.get("new_tag")]
    if scene.get("type") in VISUAL_BOX and not (scene.get("type") == "ai-handoff" and scene.get("shot")):
        texts.append(scene.get("visual"))
    feature = scene.get("new_feature") or {}
    texts += [feature.get("date"), feature.get("name"), feature.get("accent"), feature.get("capability")]
    texts += [item.get("label") for item in feature.get("items", [])]
    shot = scene.get("shot") or {}
    callout = shot.get("callout") or {}
    if shot.get("callouts"):
        # callouts replace each other: only the wordiest one is on screen
        callout = max(shot["callouts"], key=lambda c: words(c.get("title"), c.get("note")))
    texts += [(shot.get("stamp") or {}).get("label"), (shot.get("summary") or {}).get("text")]
    # shot.board slides over the whole screenshot, hiding the callout inside it
    texts += board_texts(shot["board"]) if shot.get("board") else []
    callout_texts = [callout.get("title"), callout.get("note")] if not shot.get("board") or words(callout.get("title"), callout.get("note")) > words(*board_texts(shot["board"])) else []
    loupes = loupe_texts(shot)
    starts = [l["at_sec"] for l in shot.get("loupes", []) if isinstance(l.get("at_sec"), (int, float))]
    if starts and isinstance(callout.get("until_sec"), (int, float)) and callout["until_sec"] <= min(starts):
        # the callout leaves before the first loupe: only the wordier of the two is on screen
        callout_texts, loupes = (callout_texts, []) if words(*callout_texts) >= words(*loupes) else ([], loupes)
    texts += callout_texts + loupes
    texts += stoplist_texts(scene["stoplist"]) if scene.get("stoplist") else []
    texts += compare_texts(scene["compare"]) if scene.get("compare") else []
    texts += compare_kit_texts(scene)
    texts += watch_texts(scene.get("watch") or {})
    tag = (scene.get("hero") or {}).get("tag") or {}
    texts += [tag.get("label"), tag.get("from"), tag.get("to"), tag.get("save")]
    texts += [item.get("label") for item in scene.get("flow", [])]
    roles = scene.get("roles") or {}
    texts += [(roles.get("you") or {}).get("label"), (roles.get("ai") or {}).get("name")]
    texts += [out.get("label") for out in (roles.get("ai") or {}).get("outputs", [])]
    texts += [item.get("label") for item in scene.get("checks", [])]
    access = scene.get("access") or {}
    texts += [access.get("label")] + [plan.get("name") for plan in access.get("plans", [])]
    fix = scene.get("fix") or {}
    texts += [fix.get("label"), fix.get("wrong"), fix.get("right")]
    texts.append((scene.get("scrub") or {}).get("ask"))
    toast = scene.get("toast") or {}
    texts += [toast.get("title"), toast.get("note")]
    call = scene.get("call_end") or {}
    texts += ["Call ended"] + [name[:1] for name in call.get("people", [])] if call else []
    replay = scene.get("replay") or {}
    texts += [replay.get("quote"), replay.get("who"), (scene.get("send") or {}).get("label")]
    for strip in scene.get("strips") or []:
        texts.append(strip.get("label"))
        texts += [f"{s.get('label')} {s.get('sec')} s" for s in strip.get("segments", []) if s.get("label")]
    plans = scene.get("plans") or {}
    texts += [plans.get("title"), plans.get("feature")] + [plan.get("name") for plan in plans.get("plans", [])]
    custom = any(scene.get(key) for key in ("duo", "collage", "columns", "verdict", "stoplist", "compare", "shot", "flow", "scrub", "fix", "replay", "plans", "tryit", "asset", "strips", "call_end", "toast", "watch", "hero"))
    if scene.get("type") in {"pain-hook", "before-workflow"} and not custom:
        texts += story.get("before_steps", []) if scene.get("type") == "before-workflow" or not feature else []
    if scene.get("type") == "after-workflow" and not custom:
        texts += story.get("after_steps", [])
    tryit = scene.get("tryit") or {}
    # the two phases replace each other, so only the wordier one is on screen at once
    phase = max(words((tryit.get("consent") or {}).get("ask"), (tryit.get("consent") or {}).get("yes")),
                words((tryit.get("old") or {}).get("file"), "Ask ChatGPT") if tryit.get("old") else 0) if tryit else 0
    return words(*texts) + phase


def watch_texts(watch: dict) -> list:
    """The watch calendar's words; phase2 swaps the title and checks label, so only the wordier pair counts."""
    if not watch:
        return []
    first = [watch.get("title"), watch.get("checks_label")]
    phase2 = watch.get("phase2") or {}
    second = [phase2.get("title"), phase2.get("checks_label") or watch.get("checks_label")] if phase2 else []
    texts = first if words(*first) >= words(*second) else second
    labels = [watch.get("set_label", "Set")] if watch.get("set_index") is not None else []
    labels += ["Today"] if watch.get("today_index") is not None else []
    # the day tiles ("THU 3") read as one calendar picture, not as text, so they are not counted
    return texts + labels + [f.get("label") for f in watch.get("flags", [])] + [(watch.get("ask") or {}).get("text")]


def loupe_texts(shot: dict) -> list:
    """Loupes replace each other: only the wordiest label (and chat name) counts."""
    best = []
    for loupe in shot.get("loupes", []):
        texts = [loupe.get("label"), (loupe.get("chat") or {}).get("name")]
        if words(*texts) > words(*best):
            best = texts
    return best


def playing_times(shot: dict, end: float = 60.0) -> list[float]:
    """A playing recording keeps changing: count every second it plays (still before
    hold_start_sec, still after freeze_at_sec)."""
    num = lambda v: isinstance(v, (int, float))
    if not is_video(shot.get("src")):
        return []
    start = shot.get("hold_start_sec", 0) if num(shot.get("hold_start_sec")) else 0
    stop = shot["freeze_at_sec"] if num(shot.get("freeze_at_sec")) else end
    return [start + n for n in range(int(max(0, stop - start)) + 1)] + ([stop] if stop < end else [])


def compare_kit_times(scene: dict) -> list[float]:
    """Change times of the head-to-head beats (seconds from the scene start)."""
    num = lambda v: isinstance(v, (int, float))
    times = []
    versus = scene.get("versus") or {}
    if num(versus.get("at_sec")):
        times += [versus["at_sec"], versus["at_sec"] + 12 / 30]  # tiles slide in, VS pops
    duo = scene.get("duo") or {}
    if num(duo.get("vs_at_sec")):
        times.append(duo["vs_at_sec"])
    for key in ("top", "bottom"):
        part = duo.get(key) or {}
        enter = part.get("enter_at_sec", 0) if num(part.get("enter_at_sec")) else 0
        times += [enter] + [enter + t for t in playing_times(part)]
        alt = part.get("alt") or {}
        if num(alt.get("at_sec")):
            times.append(alt["at_sec"])
        times += [m["at_sec"] for m in part.get("marks", []) if num(m.get("at_sec"))]
    collage = scene.get("collage") or {}
    for item in collage.get("items", []):
        if num(item.get("at_sec")):
            times += [item["at_sec"], item["at_sec"] + 6 / 30]  # crop lands, label chip pops
    if num(collage.get("until_sec")):
        times.append(collage["until_sec"])
    for column in scene.get("columns") or []:
        times += [column["at_sec"]] if num(column.get("at_sec")) else []
        times += [item["at_sec"] for item in column.get("items", []) if num(item.get("at_sec"))]
    verdict = scene.get("verdict") or {}
    if num(verdict.get("at_sec")):
        times += [verdict["at_sec"]] + ([verdict["at_sec"] + 22 / 30] if any(s.get("winner") for s in verdict.get("sides") or []) else [])
    for key in ("jobs", "chips"):
        times += [item["at_sec"] for item in verdict.get(key) or [] if num(item.get("at_sec"))]
    times += [verdict["follow"]["at_sec"]] if num((verdict.get("follow") or {}).get("at_sec")) else []
    shot = scene.get("shot") or {}
    for item in (scene.get("stamps") or []) + shot.get("stamps", []) + shot.get("marks", []):
        times += [item[k] for k in ("at_sec", "until_sec") if num(item.get(k))]
    if num(shot.get("enter_at_sec")):
        times.append(shot["enter_at_sec"])
    return times


def watch_times(watch: dict) -> list[float]:
    """The watch calendar: tiles pop in turn, then the checks, today, each flag, the ask and the phase2 flip."""
    num = lambda v: isinstance(v, (int, float))
    if not num(watch.get("at_sec")):
        return []
    at = watch["at_sec"]
    times = [at] + [at + (4 + 2 * i) / 30 for i in range(len(watch.get("days", [])))] + [at + 8 / 30]
    times += [watch[k] for k in ("checks_at_sec", "today_at_sec") if num(watch.get(k))]
    times += [f["at_sec"] for f in watch.get("flags", []) if num(f.get("at_sec"))]
    for key in ("ask", "phase2"):
        if num((watch.get(key) or {}).get("at_sec")):
            times.append(watch[key]["at_sec"])
    return times


def change_times(scene: dict) -> list[float]:
    """Seconds (from scene start) at which something new appears on screen."""
    times = [0.0]
    for key in ("new_feature", "roles", "access", "fix", "scrub", "toast", "call_end"):
        item = scene.get(key)
        if isinstance(item, dict) and isinstance(item.get("at_sec"), (int, float)):
            times.append(item["at_sec"])
    feature = scene.get("new_feature") or {}
    if feature.get("entry") and isinstance(feature.get("at_sec"), (int, float)):
        times += [feature["at_sec"] + 14 / 30, feature["at_sec"] + 26 / 30]  # the entry shot slides in, then its ring
    scrub = scene.get("scrub") or {}
    if isinstance(scrub.get("at_sec"), (int, float)):
        # The playhead keeps jumping for six moves of 22 frames each.
        times += [scrub["at_sec"] + (8 + 22 * n) / 30 for n in range(1, 7)]
    if isinstance(scrub.get("ask_at_sec"), (int, float)):
        times.append(scrub["ask_at_sec"])
    call = scene.get("call_end") or {}
    if isinstance(call.get("end_at_sec"), (int, float)):
        times += [call["end_at_sec"], call["end_at_sec"] + 16 / 30]
    fix = scene.get("fix") or {}
    if isinstance(fix.get("at_sec"), (int, float)):
        times.append(fix["at_sec"] + 24 / 30)  # the right value pops in
    shot = scene.get("shot") or {}
    for key in ("click", "reveal", "stamp", "callout", "summary", "zoom", "drag", "type", "wait"):
        if isinstance((shot.get(key) or {}).get("at_sec"), (int, float)):
            times.append(shot[key]["at_sec"])
    for key in ("drag", "type", "wait", "zoom"):  # these keep moving until they finish
        item = shot.get(key) or {}
        if isinstance(item.get("at_sec"), (int, float)):
            times.append(item["at_sec"] + item.get("frames", 30) / 30)
    num = lambda v: isinstance(v, (int, float))
    # A playing recording keeps changing: count every second it plays (still before
    # hold_start_sec, still after freeze_at_sec), and the alt clip from its switch onward.
    end = 60.0
    times += playing_times(shot, end)
    alt = shot.get("alt") or {}
    if num(alt.get("at_sec")):
        times += [alt["at_sec"]] + ([alt["at_sec"] + n for n in range(1, int(end))] if is_video(alt.get("src")) else [])
    for mask in shot.get("masks", []):
        times += [mask[k] for k in ("from_sec", "until_sec") if num(mask.get(k))]
    board = shot.get("board") or {}
    if num(board.get("at_sec")):
        times.append(board["at_sec"])
        for row in board.get("rows", []):
            times += [t for t in row.get("mark_at_sec", []) if num(t)] + ([row["tally_at_sec"]] if num(row.get("tally_at_sec")) else [])
    stoplist = scene.get("stoplist") or {}
    if stoplist:
        times.append(stoplist.get("avatar_at_sec", 0.2) if stoplist.get("avatar") else 0)
        times += [row["at_sec"] for row in stoplist.get("rows", []) if num(row.get("at_sec"))]
        if num((stoplist.get("extra") or {}).get("at_sec")):
            times.append(stoplist["extra"]["at_sec"])
        if num(stoplist.get("shuffle_at_sec")):
            times += [stoplist["shuffle_at_sec"], stoplist["shuffle_at_sec"] + 4 / 30]  # rows hop, "?" pops
    compare = scene.get("compare") or {}
    for row in compare.get("rows", []):
        if num(row.get("at_sec")):
            times += [row["at_sec"], row["at_sec"] + 18 / 30]  # the input, then where its pin landed
    for key in ("note", "stamp"):
        if num((compare.get(key) or {}).get("at_sec")):
            times.append(compare[key]["at_sec"])
    frames, frame_sec = shot.get("frames") or [], shot.get("frame_sec")
    if len(frames) > 1 and isinstance(frame_sec, (int, float)) and frame_sec > 0:
        # a looping GIF or a screenshot sequence keeps moving: every frame is a visible change
        times += [n * frame_sec for n in range(1, int(60 / frame_sec) + 1)]
    times += compare_kit_times(scene)
    for loupe in shot.get("loupes", []):
        if num(loupe.get("at_sec")):
            times.append(loupe["at_sec"])
            if loupe.get("chat") and loupe["chat"].get("side") != "right":
                times.append(loupe["at_sec"] + 12 / 30)  # "typing" dots, then the reply bubble
        if num(loupe.get("until_sec")):
            times.append(loupe["until_sec"])
    for pan in shot.get("pans", []):
        if num(pan.get("at_sec")):
            times += [pan["at_sec"], pan["at_sec"] + pan.get("frames", 24) / 30]
    times += [c["at_sec"] for c in shot.get("callouts", []) if num(c.get("at_sec"))]
    times += [c["until_sec"] for c in shot.get("callouts", []) if num(c.get("until_sec"))]
    times += watch_times(scene.get("watch") or {})
    tag = (scene.get("hero") or {}).get("tag") or {}
    times += [tag[k] for k in ("at_sec", "drop_sec") if num(tag.get(k))]
    times += [s["at_sec"] for s in scene.get("strips") or [] if isinstance(s.get("at_sec"), (int, float))]
    times += [band["at_sec"] for band in shot.get("focus", []) if isinstance(band.get("at_sec"), (int, float))]
    times += [item["at_sec"] for item in scene.get("flow", []) if isinstance(item.get("at_sec"), (int, float))]
    times += [t for t in scene.get("steps_at_sec", []) if isinstance(t, (int, float))]
    if isinstance(scene.get("checks_at_sec"), (int, float)):
        times.append(scene["checks_at_sec"])
    replay = scene.get("replay") or {}
    times += [replay[k] for k in ("at_sec", "jump_sec", "replay_sec") if num(replay.get(k))]
    if num(replay.get("jump_sec")):
        times.append(replay["jump_sec"] + 8 / 30)  # the quote pops in
    send = scene.get("send") or {}
    if num(send.get("at_sec")):
        times += [max(0.0, send["at_sec"] - 1), send["at_sec"]]
    plans = scene.get("plans") or {}
    if num(plans.get("at_sec")):
        times += [plans["at_sec"] + (6 + 5 * i) / 30 for i in range(len(plans.get("plans", [])))]
    tryit = scene.get("tryit") or {}
    consent, old = tryit.get("consent") or {}, tryit.get("old") or {}
    if num(consent.get("at_sec")):
        times += [consent["at_sec"] + f / 30 for f in (0, 4, 14, 22)]
    if num(old.get("at_sec")):
        times += [old["at_sec"] + f / 30 for f in (2, 4, 26)]
    return sorted(times)


def main_form(scene: dict) -> str:
    present = []
    for key in BEATS:
        if scene.get(key):
            parts = [sub for sub in ("frames", "zoom", "drag", "type", "click", "focus", "callout", "stamp", "board", "alt") if key == "shot" and scene["shot"].get(sub)]
            present.append(f"{key}({','.join(parts)})" if parts else key)
    return "+".join(present) or scene.get("type", "?")


def shot_errors(sid: str, shot: dict, crop: dict, length: float, public_dir: Path, errors: list, timed) -> None:
    """Recording playback, the alt switch, masks, the full-bleed width and the tally board."""
    num = lambda v: isinstance(v, (int, float))
    if not num(shot.get("width", 936)) or not 600 <= shot.get("width", 936) <= 1080:
        errors.append(f"{sid}.shot.width must be 600-1080 frame pixels (1080 = full bleed)")
    video_keys = [k for k in ("from_sec", "rate", "hold_start_sec", "freeze_at_sec") if k in shot]
    if video_keys and not is_video(shot.get("src")):
        errors.append(f"{sid}.shot.{video_keys[0]} needs a .mov/.mp4/.webm src")
    if "from_sec" in shot and (not num(shot["from_sec"]) or shot["from_sec"] < 0):
        errors.append(f"{sid}.shot.from_sec must be seconds into the recording")
    if "rate" in shot and (not num(shot["rate"]) or not 0.25 <= shot["rate"] <= 4):
        errors.append(f"{sid}.shot.rate must be 0.25-4")
    for key in ("hold_start_sec", "freeze_at_sec"):
        if key in shot:
            timed(f"{sid}.shot", shot, length, keys=(key,))
    if num(shot.get("hold_start_sec")) and num(shot.get("freeze_at_sec")) and shot["freeze_at_sec"] <= shot["hold_start_sec"]:
        errors.append(f"{sid}.shot.freeze_at_sec must come after hold_start_sec")
    alt = shot.get("alt")
    if alt is not None:
        timed(f"{sid}.shot.alt", alt, length)
        ac = (alt or {}).get("crop") or {}
        if not alt.get("src") or not num(alt.get("source_width")):
            errors.append(f"{sid}.shot.alt requires src and source_width")
        elif not (public_dir / alt["src"]).is_file():
            errors.append(f"{sid}.shot.alt.src not found under public/: {alt['src']}")
        if not all(num(ac.get(k)) for k in "xywh") or ac.get("w", 0) <= 0 or ac.get("h", 0) <= 0:
            errors.append(f"{sid}.shot.alt.crop requires numeric x, y, and positive w, h")
        elif crop.get("h") and abs(ac["w"] / ac["h"] - crop["w"] / crop["h"]) > 0.03 * crop["w"] / crop["h"]:
            errors.append(f"{sid}.shot.alt.crop must have the same aspect ratio as shot.crop")
    for index, mask in enumerate(shot.get("masks", [])):
        where = f"{sid}.shot.masks[{index}]"
        if not all(num(mask.get(k)) for k in "xywh") or mask.get("w", 0) <= 0 or mask.get("h", 0) <= 0:
            errors.append(f"{where} requires x, y and positive w, h in source pixels")
        if mask.get("style", "blur") not in ("tile", "bar", "blur"):
            errors.append(f"{where}.style must be tile, bar or blur")
        for key in ("from_sec", "until_sec"):
            if key in mask and (not num(mask[key]) or not 0 <= mask[key] <= length):
                errors.append(f"{where}.{key} must be seconds inside the scene")
    board = shot.get("board")
    if board is not None:
        timed(f"{sid}.shot.board", board, length)
        rows = (board or {}).get("rows") or []
        if not board.get("title") or not 1 <= len(rows) <= 3:
            errors.append(f"{sid}.shot.board requires title and 1-3 rows")
        for index, row in enumerate(rows):
            where = f"{sid}.shot.board.rows[{index}]"
            marks, mark_at = str(row.get("marks", "")), row.get("mark_at_sec") or []
            if not row.get("name") or not marks or set(marks) - set("xv-"):
                errors.append(f"{where} requires name and marks made of x (wrong), v (right) and - (blank)")
            if len(mark_at) != len(marks) or not all(num(t) and 0 <= t < length for t in mark_at):
                errors.append(f"{where}.mark_at_sec needs one time inside the scene per mark")
            timed(where, row, length, keys=("tally_at_sec",))


def compare_kit_errors(sid: str, scene: dict, length: float, public_dir: Path, errors: list, timed, icon) -> None:
    """Head-to-head beats: versus, duo, collage, columns, verdict, scene stamps, shot marks/stamps."""
    num = lambda v: isinstance(v, (int, float))

    def picture(where: str, item: dict, need_crop: bool = True) -> None:
        if not item.get("img") and not item.get("src"):
            errors.append(f"{where} requires img (a real crop of the tool's screen)")
            return
        src = item.get("img") or item.get("src")
        if not (public_dir / str(src)).is_file():
            errors.append(f"{where} image not found under public/: {src}")
        crop = item.get("crop") or {}
        if need_crop and (not num(item.get("source_width")) or not all(num(crop.get(k)) for k in "xyw") or crop.get("w", 0) <= 0):
            errors.append(f"{where} requires source_width and crop {{x, y, w}} in source pixels")

    def marks(where: str, items) -> None:
        for index, mark in enumerate(items or []):
            timed(f"{where}.marks[{index}]", mark, length)
            if mark.get("kind") not in ("x", "ring", "pulse") or not num(mark.get("x")) or not num(mark.get("y")):
                errors.append(f"{where}.marks[{index}] requires kind (x, ring or pulse) and x, y in source pixels")
            if "until_sec" in mark and (not num(mark["until_sec"]) or not 0 < mark["until_sec"] <= length):
                errors.append(f"{where}.marks[{index}].until_sec must be inside the scene")

    def stamps(where: str, items) -> None:
        for index, stamp in enumerate(items or []):
            timed(f"{where}.stamps[{index}]", stamp, length)
            if not stamp.get("label"):
                errors.append(f"{where}.stamps[{index}] requires label")

    shot = scene.get("shot") or {}
    marks(f"{sid}.shot", shot.get("marks"))
    stamps(f"{sid}.shot", shot.get("stamps"))
    stamps(sid, scene.get("stamps"))
    if "enter_at_sec" in shot:
        timed(f"{sid}.shot", shot, length, keys=("enter_at_sec",))
    versus = scene.get("versus")
    if versus is not None:
        timed(f"{sid}.versus", versus, length)
        sides = (versus or {}).get("sides") or []
        if len(sides) != 2:
            errors.append(f"{sid}.versus needs exactly two sides")
        for index, side in enumerate(sides):
            if not side.get("name"):
                errors.append(f"{sid}.versus.sides[{index}] requires name")
            picture(f"{sid}.versus.sides[{index}]", side, need_crop=False)
    duo = scene.get("duo")
    if duo is not None:
        for key in ("top", "bottom"):
            part = (duo or {}).get(key)
            where = f"{sid}.duo.{key}"
            if not isinstance(part, dict):
                errors.append(f"{where} is required (a shot of each tool's own screen)")
                continue
            if not part.get("evidence"):
                errors.append(f"{where} requires evidence (the tool tag, e.g. 'ChatGPT|our test')")
            picture(where, part)
            if "enter_at_sec" in part:
                timed(where, part, length, keys=("enter_at_sec",))
            marks(where, part.get("marks"))
        if "vs_at_sec" in (duo or {}):
            timed(f"{sid}.duo", duo, length, keys=("vs_at_sec",))
    collage = scene.get("collage")
    if collage is not None:
        items = (collage or {}).get("items") or []
        if not 1 <= len(items) <= 4:
            errors.append(f"{sid}.collage needs 1-4 items")
        for index, item in enumerate(items):
            where = f"{sid}.collage.items[{index}]"
            timed(where, item, length)
            if not item.get("label") or not num(item.get("width")) or not num(item.get("x")) or not num(item.get("y")):
                errors.append(f"{where} requires label, width, x and y")
            if item.get("icon") is not None:
                icon(where, item["icon"])
            picture(where, item)
        if "until_sec" in (collage or {}):
            timed(f"{sid}.collage", collage, length, keys=("until_sec",))
    columns = scene.get("columns")
    if columns is not None:
        if not isinstance(columns, list) or len(columns) != 2:
            errors.append(f"{sid}.columns needs two columns (one per tool)")
        for ci, column in enumerate(columns if isinstance(columns, list) else []):
            where = f"{sid}.columns[{ci}]"
            timed(where, column, length)
            if not column.get("title") or not 1 <= len(column.get("items") or []) <= 3:
                errors.append(f"{where} requires title and 1-3 items")
            for index, item in enumerate(column.get("items") or []):
                timed(f"{where}.items[{index}]", item, length)
                if not item.get("text"):
                    errors.append(f"{where}.items[{index}] requires text")
                if not item.get("img"):
                    errors.append(f"{where}.items[{index}] requires img: text-only cards read as unclear")
                else:
                    picture(f"{where}.items[{index}]", item)
    verdict = scene.get("verdict")
    if verdict is not None:
        timed(f"{sid}.verdict", verdict, length)
        verdict = verdict or {}
        if not verdict.get("title"):
            errors.append(f"{sid}.verdict requires title (say the test's scope, e.g. 'Our test · 1 city · 4 tries each')")
        for index, side in enumerate(verdict.get("sides") or []):
            if not side.get("name") or not side.get("result") or not isinstance(side.get("ok"), bool):
                errors.append(f"{sid}.verdict.sides[{index}] requires name, result and ok (true/false)")
        for index, job in enumerate(verdict.get("jobs") or []):
            where = f"{sid}.verdict.jobs[{index}]"
            timed(where, job, length)
            if not job.get("job") or not job.get("tool"):
                errors.append(f"{where} requires job and tool")
            icon(where, job.get("icon"))
            picture(where, job)
        for index, chip in enumerate(verdict.get("chips") or []):
            timed(f"{sid}.verdict.chips[{index}]", chip, length)
            icon(f"{sid}.verdict.chips[{index}]", chip.get("icon"))
            if not chip.get("text"):
                errors.append(f"{sid}.verdict.chips[{index}] requires text")
        if verdict.get("follow") is not None:
            timed(f"{sid}.verdict.follow", verdict["follow"], length)
        if not verdict.get("sides") and not verdict.get("jobs") and not verdict.get("chips"):
            errors.append(f"{sid}.verdict needs sides, jobs or chips")


def score_errors(story: dict) -> list[str]:
    """story.score: the small running score in the label row (absolute seconds)."""
    score = story.get("score")
    if score is None:
        return []
    num = lambda v: isinstance(v, (int, float))
    errors = []
    start, end = score.get("start_sec"), score.get("end_sec")
    if not num(start) or not num(end) or end <= start:
        return ["score requires start_sec < end_sec (seconds in the whole video)"]
    sides = score.get("sides") or []
    if len(sides) != 2:
        errors.append("score needs exactly two sides")
    for index, side in enumerate(sides):
        if not side.get("name") or not side.get("result") or not isinstance(side.get("ok"), bool):
            errors.append(f"score.sides[{index}] requires name, result and ok (true/false)")
        if not num(side.get("at_sec")) or not start <= side["at_sec"] < end:
            errors.append(f"score.sides[{index}].at_sec must be between score.start_sec and end_sec")
    return errors


def check(story: dict, public_dir: Path, icons: set[str]) -> list[str]:
    errors: list[str] = []

    def icon(where: str, name) -> None:
        if name not in icons:
            errors.append(f"{where}: unknown icon {name!r}; use one of {sorted(icons)}")

    def timed(where: str, item, scene_len: float, keys=("at_sec",)) -> None:
        if not isinstance(item, dict):
            errors.append(f"{where} must be an object")
            return
        for key in keys:
            value = item.get(key)
            if not isinstance(value, (int, float)) or not 0 <= value < scene_len:
                errors.append(f"{where}.{key} must be seconds from the scene start, inside the scene")

    for scene in story.get("scenes", []):
        sid = scene.get("id", "?")
        length = float(scene.get("end_sec", 0)) - float(scene.get("start_sec", 0))
        feature = scene.get("new_feature")
        if feature is not None:
            timed(f"{sid}.new_feature", feature, length)
            if isinstance(feature, dict):
                if not feature.get("name"):
                    errors.append(f"{sid}.new_feature requires name")
                for item in feature.get("items", []):
                    icon(f"{sid}.new_feature.items", item.get("icon"))
        shot = scene.get("shot")
        if shot is not None:
            crop = shot.get("crop") or {}
            if not shot.get("src") or not isinstance(shot.get("source_width"), (int, float)):
                errors.append(f"{sid}.shot requires src and source_width")
            elif not (public_dir / shot["src"]).is_file():
                errors.append(f"{sid}.shot.src not found under public/: {shot['src']}")
            if not all(isinstance(crop.get(k), (int, float)) for k in "xywh") or crop.get("w", 0) <= 0 or crop.get("h", 0) <= 0:
                errors.append(f"{sid}.shot.crop requires numeric x, y, and positive w, h")
            elif isinstance(shot.get("source_width"), (int, float)) and crop["x"] + crop["w"] > shot["source_width"]:
                errors.append(f"{sid}.shot.crop extends past source_width")
            if "frames" in shot:
                frames = shot.get("frames")
                if not isinstance(frames, list) or len(frames) < 2:
                    errors.append(f"{sid}.shot.frames needs at least two images (the real GIF frames)")
                else:
                    for src in frames:
                        if not (public_dir / str(src)).is_file():
                            errors.append(f"{sid}.shot.frames image not found under public/: {src}")
                if not isinstance(shot.get("frame_sec"), (int, float)) or shot.get("frame_sec", 0) <= 0:
                    errors.append(f"{sid}.shot.frame_sec must be the GIF's own seconds per frame")
            for beat in ("click", "reveal", "stamp", "callout", "summary", "zoom", "drag", "type", "wait"):
                if beat in shot:
                    timed(f"{sid}.shot.{beat}", shot[beat], length)
            zoom = shot.get("zoom") or {}
            start_crop = zoom.get("from") or {}
            if zoom and crop.get("h") and start_crop.get("h") and abs(start_crop.get("w", 0) / start_crop["h"] - crop["w"] / crop["h"]) > 0.03 * crop["w"] / crop["h"]:
                errors.append(f"{sid}.shot.zoom.from must have the same aspect ratio as shot.crop")
            for beat in ("drag", "type"):
                region = (shot.get(beat) or {}).get("region")
                if beat in shot and region is not None and not all(isinstance(region.get(k), (int, float)) for k in "xywh"):
                    errors.append(f"{sid}.shot.{beat}.region requires x, y, w, h in source pixels")
            for index, band in enumerate(shot.get("focus", [])):
                timed(f"{sid}.shot.focus[{index}]", band, length)
                if not isinstance(band.get("y"), (int, float)) or not isinstance(band.get("h"), (int, float)) or band.get("h", 0) <= 0:
                    errors.append(f"{sid}.shot.focus[{index}] requires source y and positive h")
            shot_errors(sid, shot, crop, length, public_dir, errors, timed)
        compare_kit_errors(sid, scene, length, public_dir, errors, timed, icon)
        stoplist = scene.get("stoplist")
        if stoplist is not None:
            rows = (stoplist or {}).get("rows") or []
            if not stoplist.get("title") or not 1 <= len(rows) <= 6:
                errors.append(f"{sid}.stoplist requires title and 1-6 rows")
            for index, row in enumerate(rows):
                timed(f"{sid}.stoplist.rows[{index}]", row, length)
                if not row.get("label"):
                    errors.append(f"{sid}.stoplist.rows[{index}] requires label")
                if row.get("icon") is not None:
                    icon(f"{sid}.stoplist.rows[{index}]", row["icon"])
            if stoplist.get("avatar") and not (public_dir / stoplist["avatar"]).is_file():
                errors.append(f"{sid}.stoplist.avatar not found under public/: {stoplist['avatar']}")
            if stoplist.get("extra") is not None:
                timed(f"{sid}.stoplist.extra", stoplist["extra"], length)
                if stoplist["extra"].get("icon") is not None:
                    icon(f"{sid}.stoplist.extra", stoplist["extra"]["icon"])
            for key in ("avatar_at_sec", "shuffle_at_sec"):
                if key in stoplist:
                    timed(f"{sid}.stoplist", stoplist, length, keys=(key,))
        compare = scene.get("compare")
        if compare is not None:
            rows = (compare or {}).get("rows") or []
            if not compare.get("img") or not isinstance(compare.get("img_width"), (int, float)):
                errors.append(f"{sid}.compare requires img and img_width")
            elif not (public_dir / compare["img"]).is_file():
                errors.append(f"{sid}.compare.img not found under public/: {compare['img']}")
            if not 1 <= len(rows) <= 3:
                errors.append(f"{sid}.compare needs 1-3 rows")
            for index, row in enumerate(rows):
                timed(f"{sid}.compare.rows[{index}]", row, length)
                rc, pin = row.get("crop") or {}, row.get("pin") or {}
                if not row.get("input") or not row.get("result") or not isinstance(row.get("ok"), bool):
                    errors.append(f"{sid}.compare.rows[{index}] requires input, result and ok (true/false)")
                if not all(isinstance(rc.get(k), (int, float)) for k in "xyw") or rc.get("w", 0) <= 0 or not all(isinstance(pin.get(k), (int, float)) for k in "xy"):
                    errors.append(f"{sid}.compare.rows[{index}] requires crop {{x, y, w}} and pin {{x, y}} in img pixels")
            for key in ("note", "stamp"):
                if compare.get(key) is not None:
                    timed(f"{sid}.compare.{key}", compare[key], length)
        strips = scene.get("strips")
        if strips is not None:
            if not isinstance(strips, list) or not 1 <= len(strips) <= 2:
                errors.append(f"{sid}.strips needs 1-2 strips")
            else:
                for index, strip in enumerate(strips):
                    timed(f"{sid}.strips[{index}]", strip, length)
                    segments = strip.get("segments") or []
                    if len(segments) < 2 or not all(isinstance(s.get("sec"), (int, float)) and s["sec"] > 0 for s in segments):
                        errors.append(f"{sid}.strips[{index}] needs 2+ segments, each with sec > 0")
        flow = scene.get("flow")
        if flow is not None and scene.get("type") == "next-action":
            errors.append(f"{sid}: no flow in the next-action scene; the user rejected boxed icon cards for next steps. Animate a concrete moment (tryit, plans, real UI) or leave it to the narration")
        if flow is not None:
            if not isinstance(flow, list) or not 2 <= len(flow) <= 4:
                errors.append(f"{sid}.flow needs 2-4 items")
            else:
                for index, item in enumerate(flow):
                    timed(f"{sid}.flow[{index}]", item, length)
                    icon(f"{sid}.flow", item.get("icon"))
                    if words(item.get("label")) > 2:
                        errors.append(f"{sid}.flow[{index}].label should be 1-2 words")
        scrub = scene.get("scrub")
        if scrub is not None:
            timed(f"{sid}.scrub", scrub, length)
            if "ask_at_sec" in scrub:
                timed(f"{sid}.scrub", scrub, length, keys=("ask_at_sec",))
        call = scene.get("call_end")
        if call is not None:
            timed(f"{sid}.call_end", call, length, keys=("at_sec", "end_at_sec"))
            if not call.get("file") or len(call.get("people", [])) != 2:
                errors.append(f"{sid}.call_end requires file and two people")
        toast = scene.get("toast")
        if toast is not None:
            timed(f"{sid}.toast", toast, length)
            icon(f"{sid}.toast", toast.get("icon"))
            if not toast.get("title"):
                errors.append(f"{sid}.toast requires title")
        fix = scene.get("fix")
        if fix is not None:
            timed(f"{sid}.fix", fix, length)
            if not fix.get("wrong") or not fix.get("right"):
                errors.append(f"{sid}.fix requires wrong and right")
        roles = scene.get("roles")
        if roles is not None:
            timed(f"{sid}.roles", roles, length)
            icon(f"{sid}.roles.you", (roles.get("you") or {}).get("icon"))
            for out in (roles.get("ai") or {}).get("outputs", []):
                icon(f"{sid}.roles.ai.outputs", out.get("icon"))
        if "checks" in scene:
            timed(sid, scene, length, keys=("checks_at_sec",))
            for item in scene["checks"]:
                icon(f"{sid}.checks", item.get("icon"))
            if len(scene["checks"]) > 3:
                errors.append(f"{sid}.checks shows at most three items")
        plans = scene.get("plans")
        if plans is not None:
            timed(f"{sid}.plans", plans, length)
            if not plans.get("title") or not plans.get("feature") or not plans.get("plans"):
                errors.append(f"{sid}.plans requires title (whose plans, e.g. 'ChatGPT plans'), feature and plans")
            icon(f"{sid}.plans", plans.get("icon", "mic"))
        replay = scene.get("replay")
        if replay is not None:
            timed(f"{sid}.replay", replay, length, keys=("at_sec", "jump_sec") + (("replay_sec",) if "replay_sec" in replay else ()))
            if not replay.get("file") or not replay.get("quote"):
                errors.append(f"{sid}.replay requires file and quote")
        send = scene.get("send")
        if send is not None:
            timed(f"{sid}.send", send, length)
        tryit = scene.get("tryit")
        if tryit is not None:
            consent, old = (tryit or {}).get("consent"), (tryit or {}).get("old")
            if not consent or not old:
                errors.append(f"{sid}.tryit requires consent and old")
            else:
                timed(f"{sid}.tryit.consent", consent, length)
                timed(f"{sid}.tryit.old", old, length)
                if len(consent.get("people", [])) != 2 or not consent.get("ask") or not consent.get("yes"):
                    errors.append(f"{sid}.tryit.consent requires two people, ask and yes")
                if not old.get("file"):
                    errors.append(f"{sid}.tryit.old requires file (use a placeholder name such as old-call-xxx.mp3)")
                elif isinstance(old.get("at_sec"), (int, float)) and isinstance(consent.get("at_sec"), (int, float)) and old["at_sec"] - consent["at_sec"] < 1.0:
                    errors.append(f"{sid}.tryit.old must start at least 1 s after consent")
        watch = scene.get("watch")
        if watch is not None:
            timed(f"{sid}.watch", watch, length)
            days = (watch or {}).get("days") or []
            if not 3 <= len(days) <= 10:
                errors.append(f"{sid}.watch needs 3-10 days ({{w, d}} tiles)")
            for key in ("set_index", "today_index"):
                if key in watch and not (isinstance(watch[key], int) and 0 <= watch[key] < len(days)):
                    errors.append(f"{sid}.watch.{key} must point at one of the days")
            for key in ("checks_at_sec", "today_at_sec"):
                if key in watch:
                    timed(f"{sid}.watch", watch, length, keys=(key,))
            for index, flag in enumerate(watch.get("flags", [])):
                timed(f"{sid}.watch.flags[{index}]", flag, length)
                if not (isinstance(flag.get("index"), int) and 0 <= flag["index"] < len(days)) or not flag.get("label"):
                    errors.append(f"{sid}.watch.flags[{index}] requires label and an index into days")
            for key in ("ask", "phase2"):
                if watch.get(key) is not None:
                    timed(f"{sid}.watch.{key}", watch[key], length)
                    logo = watch[key].get("logo")
                    if logo and not (public_dir / logo).is_file():
                        errors.append(f"{sid}.watch.{key}.logo not found under public/: {logo}")
        hero = scene.get("hero")
        if hero is not None:
            if not hero.get("src") or not (public_dir / hero["src"]).is_file():
                errors.append(f"{sid}.hero.src not found under public/: {hero.get('src')}")
            if hero.get("tag") is not None:
                timed(f"{sid}.hero.tag", hero["tag"], length, keys=("at_sec", "drop_sec"))
                if not hero["tag"].get("from") or not hero["tag"].get("to"):
                    errors.append(f"{sid}.hero.tag requires from and to")
        for index, loupe in enumerate((shot or {}).get("loupes", [])):
            timed(f"{sid}.shot.loupes[{index}]", loupe, length)
            pieces = loupe.get("pieces") or []
            if not pieces or not all(all(isinstance(pc.get(k), (int, float)) for k in "xywh") for pc in pieces):
                errors.append(f"{sid}.shot.loupes[{index}] needs pieces [{{x, y, w, h}}] in source pixels")
            chat = loupe.get("chat") or {}
            if chat.get("avatar") and not (public_dir / chat["avatar"]).is_file():
                errors.append(f"{sid}.shot.loupes[{index}].chat.avatar not found under public/: {chat['avatar']}")
        for index, pan in enumerate((shot or {}).get("pans", [])):
            timed(f"{sid}.shot.pans[{index}]", pan, length)
            pc, crop0 = pan.get("crop") or {}, (shot or {}).get("crop") or {}
            if not all(isinstance(pc.get(k), (int, float)) for k in "xywh") or pc.get("h", 0) <= 0:
                errors.append(f"{sid}.shot.pans[{index}].crop requires x, y, w, h")
            elif crop0.get("h") and abs(pc["w"] / pc["h"] - crop0["w"] / crop0["h"]) > 0.03 * crop0["w"] / crop0["h"]:
                errors.append(f"{sid}.shot.pans[{index}].crop must keep shot.crop's aspect ratio")
        for index, callout in enumerate((shot or {}).get("callouts", [])):
            timed(f"{sid}.shot.callouts[{index}]", callout, length)
        access = scene.get("access")
        if access is not None:
            timed(f"{sid}.access", access, length)
            if not access.get("plans"):
                errors.append(f"{sid}.access requires plans")
        if "steps_at_sec" in scene:
            for value in scene["steps_at_sec"]:
                if not isinstance(value, (int, float)) or not 0 <= value < length:
                    errors.append(f"{sid}.steps_at_sec values must be inside the scene")

        count = screen_words(scene, story)
        if count > LIMITS["screen_words_max"]:
            errors.append(f"{sid}: {count} words on screen (max {LIMITS['screen_words_max']}); cut text or split it into beats")
        start = float(scene.get("start_sec", 0))
        cards = [float(t["start_sec"]) - start for t in story.get("transitions", []) if 0 < float(t.get("start_sec", -1)) - start < length]
        times = sorted(t for t in change_times(scene) + cards if t < length) + [length]
        gaps = [later - earlier for earlier, later in zip(times, times[1:])]
        if gaps and max(gaps) > LIMITS["static_hold_max_sec"] + 0.01:
            errors.append(f"{sid}: screen stays unchanged for {max(gaps):.1f}s (max {LIMITS['static_hold_max_sec']}); add a beat or shorten the scene")
    return errors


def cover_errors(story: dict, public_dir: Path) -> list[str]:
    """The designed cover (story.cover) needs a headline, a moment inside the video and a crop
    inside the 1080x1920 frame. Without story.cover the template falls back to a frame grab."""
    cover = story.get("cover")
    if cover is None:
        return []
    if not isinstance(cover, dict):
        return ["cover must be an object"]
    errors = []
    if not str(cover.get("headline", "")).strip():
        errors.append("cover.headline is required: the one promise the cover makes")
    duration = float(story.get("duration_sec", 0) or 0)
    at = cover.get("frame_sec", 2)
    if not isinstance(at, (int, float)) or not 0 <= at < duration:
        errors.append("cover.frame_sec must be a moment inside the video")
    crop = cover.get("crop")
    if crop is not None:
        if not all(isinstance(crop.get(k), (int, float)) for k in ("x", "y", "w", "h")) or crop["w"] <= 0 or crop["h"] <= 0:
            errors.append("cover.crop requires numeric x, y and positive w, h")
        elif crop["x"] < 0 or crop["y"] < 0 or crop["x"] + crop["w"] > 1080 or crop["y"] + crop["h"] > 1920:
            errors.append("cover.crop must stay inside the 1080x1920 frame")
    if cover.get("logo") and not (public_dir / cover["logo"]).is_file():
        errors.append(f"cover.logo not found under public/: {cover['logo']}")
    return errors


CHAPTER_CHANGES = {("before-workflow", "ai-handoff"), ("before-workflow", "after-workflow"), ("after-workflow", "human-check"), ("ai-handoff", "human-check")}


def transition_errors(story: dict) -> list[str]:
    """Before -> after needs a readable chapter transition at the boundary; two chapter
    cards in a row must not look the same."""
    errors, scenes, cards = [], story.get("scenes", []), story.get("transitions", [])
    for a, b in zip(scenes, scenes[1:]):
        if a.get("type") == "before-workflow" and b.get("type") in {"ai-handoff", "after-workflow"}:
            boundary = float(b.get("start_sec", 0))
            if not any(float(t.get("start_sec", -9)) - 0.01 <= boundary <= float(t.get("end_sec", -9)) + 0.01 for t in cards):
                errors.append(f"{a.get('id')} -> {b.get('id')}: add a readable chapter transition that ends at {boundary:g}s (before -> after)")
    for a, b in zip(cards, cards[1:]):
        if a.get("label") == b.get("label") or (a.get("color") == b.get("color") and a.get("symbol") == b.get("symbol")):
            errors.append(f"transitions at {a.get('start_sec')}s and {b.get('start_sec')}s look the same; change color, symbol, or wording")
    return errors


def variety_notes(story: dict) -> list[str]:
    scenes = story.get("scenes", [])
    return [
        f"{a.get('id')} and {b.get('id')} use the same form ({main_form(a)}); vary the visual"
        for a, b in zip(scenes, scenes[1:]) if main_form(a) == main_form(b)
    ]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("story", type=Path, help="video/src/story.json")
    args = parser.parse_args()
    story = json.loads(args.story.read_text(encoding="utf-8"))
    public = args.story.resolve().parent.parent / "public"
    errors = check(story, public, icon_names()) + transition_errors(story) + cover_errors(story, public) + score_errors(story)
    report = {"ok": not errors, "errors": errors, "variety": variety_notes(story),
              "screen_words": {s.get("id"): screen_words(s, story) for s in story.get("scenes", [])}}
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
