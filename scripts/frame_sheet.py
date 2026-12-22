#!/usr/bin/env python3
"""Sample a rendered review at a fixed step and lay the frames out in reading order, each with its time.

Usage:
  python3 frame_sheet.py renders/review-v1.mp4 -o qa/frames.png                      # whole video, every second
  python3 frame_sheet.py renders/review-v1.mp4 -o qa/middle.png --from 25 --to 34 --every 0.5

Use it on scenes check_story.py and check-layout.mjs cannot read (custom components). Two
neighboring frames that show different states mean the first state was up for about one step:
at --every 0.5, a state that must be read (at least 1.2 s) has to fill three frames or more.
Every frame is sought on its own, so the printed time is the real one; a low-fps filter over
a screen recording can be seconds off. Long ranges are split into several sheets.
"""
from __future__ import annotations

import argparse
import io
import subprocess  # nosec B404
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from verify_video import find_tools, tool_env

COLUMNS, PER_SHEET, WIDTH, LABEL = 6, 30, 300, 34


def sample_times(start: float, end: float, every: float) -> list[float]:
    """start, start+every, ... strictly before end."""
    if every <= 0 or start < 0 or end <= start:
        raise ValueError("need --every above 0 and --to later than --from")
    count = int((end - start) / every - 1e-6) + 1
    return [round(start + i * every, 3) for i in range(count)]


def duration_of(ffprobe: str, video: Path) -> float:
    result = subprocess.run([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration:format=duration",  # nosec B603
                             "-of", "csv=p=0", str(video)], capture_output=True, text=True, check=True, env=tool_env(ffprobe))
    values = [float(v) for v in result.stdout.replace(",", "\n").split() if v.replace(".", "", 1).isdigit()]
    if not values:
        raise ValueError("cannot read the video's duration")
    return values[0]


def grab(ffmpeg: str, video: Path, t: float) -> Image.Image:
    result = subprocess.run([ffmpeg, "-v", "error", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1",  # nosec B603
                             "-vf", f"scale={WIDTH}:-2", "-c:v", "png", "-f", "image2pipe", "-"], capture_output=True, env=tool_env(ffmpeg))
    if result.returncode or not result.stdout:
        raise ValueError(f"no frame at {t:.2f}s")
    return Image.open(io.BytesIO(result.stdout)).convert("RGB")


def build_sheet(frames: list[tuple[float, Image.Image]]) -> Image.Image:
    try:
        font = ImageFont.load_default(size=24)
    except TypeError:  # Pillow older than 10.1
        font = ImageFont.load_default()
    height = max(image.height for _, image in frames) + LABEL
    rows = (len(frames) + COLUMNS - 1) // COLUMNS
    sheet = Image.new("RGB", (COLUMNS * (WIDTH + 8) + 8, rows * (height + 8) + 8), "white")
    draw = ImageDraw.Draw(sheet)
    for i, (t, image) in enumerate(frames):
        x, y = 8 + i % COLUMNS * (WIDTH + 8), 8 + i // COLUMNS * (height + 8)
        draw.text((x, y), f"{t:.2f}s", fill="black", font=font)
        sheet.paste(image, (x, y + LABEL))
    return sheet


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("video", type=Path)
    parser.add_argument("-o", "--output", type=Path, required=True)
    parser.add_argument("--from", dest="start", type=float, default=0.0)
    parser.add_argument("--to", dest="end", type=float, help="default: the end of the video")
    parser.add_argument("--every", type=float, default=1.0, help="seconds between frames (default 1)")
    args = parser.parse_args(argv)
    if not args.video.is_file():
        print(f"Missing video: {args.video}", file=sys.stderr)
        return 2
    ffprobe, ffmpeg, _ = find_tools(args.video)
    if not ffmpeg:
        print("FFmpeg is needed to read the video.", file=sys.stderr)
        return 2
    try:
        length = duration_of(ffprobe, args.video)
        times = sample_times(args.start, min(args.end or length, length - 0.05), args.every)
        with ThreadPoolExecutor(4) as pool:
            frames = list(zip(times, pool.map(lambda t: grab(ffmpeg, args.video, t), times)))
    except (ValueError, subprocess.CalledProcessError) as error:
        print(f"Cannot sample {args.video.name}: {error}", file=sys.stderr)
        return 2
    args.output.parent.mkdir(parents=True, exist_ok=True)
    groups = [frames[i:i + PER_SHEET] for i in range(0, len(frames), PER_SHEET)]
    for n, group in enumerate(groups, 1):
        path = args.output if len(groups) == 1 else args.output.with_stem(f"{args.output.stem}-{n}")
        build_sheet(group).save(path)
        print(f"{path}: {group[0][0]:.2f}s to {group[-1][0]:.2f}s, {len(group)} frames")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
