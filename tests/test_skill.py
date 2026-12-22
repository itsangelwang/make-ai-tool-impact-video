import importlib.util
import json
import re
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import unittest.mock
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))


def module(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


validator = module("validate_package")
check_story = module("check_story")
beat_snap = module("beat_snap")
timeline_validator = module("audit_timeline")
deepgram_tts = module("deepgram_tts")
project_state = module("project_state")
fish_audio_tts = module("fish_audio_tts")
verify_video = module("verify_video")
build_captions = module("build_captions")
fit_timeline = module("fit_timeline_to_audio")
story_audio = module("generate_story_audio")
snapshot_version = module("snapshot_version")
split_takes = module("split_scene_takes")
retime_story = module("retime_story")
mix_audio = module("mix_story_audio")
prepare_sfx = module("prepare_sfx")


def package(task="turn meeting notes into a brief", audience="project manager"):
    types = ["pain-hook", "before-workflow", "ai-handoff", "after-workflow", "human-check", "next-action"]
    ends = [7, 17, 27, 39, 50, 60]
    start = 0
    scenes = []
    for i, (kind, end) in enumerate(zip(types, ends), 1):
        scenes.append({"id": f"s{i}", "type": kind, "purpose": f"explain {kind}", "start_sec": start, "end_sec": end, "headline": task, "visual": "a clear workflow change", "claim_ids": ["c1"]})
        start = end
    return {
        "schema_version": 1,
        "language": "en-US",
        "market": "US",
        "tool": {"name": "Example AI", "url": "https://example.com", "one_line_capability": "organizes input material"},
        "audience": audience,
        "task": task,
        "before_steps": ["Collect notes", "Sort each item", "Summarize by hand"],
        "friction": "copying the same facts again and again",
        "ai_change": "drafts a structured brief first",
        "after_steps": ["Upload the notes", "AI drafts the brief", "Check by hand"],
        "human_check": "check facts and owners",
        "readiness": "try-now",
        "next_action": "try it on one non-sensitive note",
        "narration": " ".join(["work"] * 120),
        "coverage": {"checked_at": "2026-10-21", "existing": [{"by": "official", "url": "https://example.com/launch", "shows": "feature overview"}], "our_angle": "one person finishing one real task", "decision": "make"},
        "scenes": scenes,
    }


def ledger():
    return {"claims": [{"id": "c1", "text": "The tool can organize input material", "level": "vendor-claim", "source_url": "https://example.com/docs", "source_type": "official", "accessed_at": "2026-08-17", "support": "official feature page", "boundary": "efficiency not measured independently"}]}


class PackageTests(unittest.TestCase):
    def test_meeting_notes(self):
        self.assertEqual(validator.validate(package(), ledger()), [])

    def test_resume_editing(self):
        self.assertEqual(validator.validate(package("tailor a resume to a job", "job seeker"), ledger()), [])

    def test_trip_planning(self):
        self.assertEqual(validator.validate(package("plan a weekend trip", "weekend traveler"), ledger()), [])

    def test_insufficient_sources_fail(self):
        self.assertTrue(validator.validate(package(), {"claims": []}))

    def test_waitlist_is_explicit(self):
        item = package()
        item["readiness"] = "watch"
        self.assertEqual(validator.validate(item, ledger()), [])

    def test_coverage_check_is_required_and_skip_stops(self):
        item = package()
        del item["coverage"]
        self.assertTrue(any("coverage" in e for e in validator.validate(item, ledger())))
        item = package()
        item["coverage"]["decision"] = "skip"
        self.assertTrue(any("skip" in e for e in validator.validate(item, ledger())))
        item = package()
        item["coverage"]["existing"] = [{"by": "someone", "url": ""}]
        self.assertTrue(any("existing 0" in e for e in validator.validate(item, ledger())))
        item = package()
        item["coverage"]["decision"] = "change-angle"
        self.assertEqual(validator.validate(item, ledger()), [])

    def test_bad_duration_fails(self):
        item = package()
        item["scenes"][-1]["end_sec"] = 70
        self.assertTrue(any("55-65" in e for e in validator.validate(item, ledger())))

    def test_duration_exception_allows_up_to_75_seconds(self):
        item = package()
        item["scenes"][-1]["end_sec"] = 70
        self.assertEqual(validator.validate(item, ledger(), "verified import flow needs stable holds"), [])
        item["scenes"][-1]["end_sec"] = 80
        self.assertTrue(any("55-75" in e for e in validator.validate(item, ledger(), "too long")))

    def test_brand_card_counts_toward_duration(self):
        item = package()
        item["scenes"][-1]["end_sec"] = 56.5
        item["brand"] = {"name": "ACEMODE", "slogan": "10x Faster. Reclaim Your Time.", "start_sec": 56.5, "end_sec": 60}
        self.assertEqual(validator.validate(item, ledger()), [])
        item["brand"]["start_sec"] = 57
        self.assertTrue(any("brand card must start" in e for e in validator.validate(item, ledger())))

    def test_caption_length_limit_depends_on_language(self):
        english = {"language": "en-US", "text": "Tomorrow's project meeting needs one clear prep brief"}
        self.assertFalse(verify_video.caption_too_long(english))
        english["text"] = " ".join(["word"] * 15)
        self.assertTrue(verify_video.caption_too_long(english))
        with self.assertRaises(ValueError):
            verify_video.caption_too_long({"language": "zh-CN", "text": "长" * 35})

    def test_videos_are_english_only(self):
        item = package()
        item["language"], item["market"] = "zh-CN", "CN"
        self.assertTrue(any("English-only" in e for e in validator.validate(item, ledger())))
        self.assertTrue(any("English-only" in e for e in timeline_validator.validate({"language": "zh-CN", "duration_sec": 60, "captions": []})))

    def test_english_market_package(self):
        item = package("build a meeting prep brief", "project manager")
        item["language"] = "en-US"
        item["market"] = "US"
        item["narration"] = " ".join(["work"] * 120)
        self.assertEqual(validator.validate(item, ledger()), [])

    def test_english_release_opening_fails(self):
        item = package()
        item["language"] = "en-US"
        item["market"] = "US"
        item["narration"] = "Introducing a new AI tool. " + " ".join(["work"] * 115)
        self.assertTrue(any("product release" in e for e in validator.validate(item, ledger())))


class StateAndUtilitiesTests(unittest.TestCase):
    def test_state_cannot_read_outside_project(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root / "project"
            project.mkdir()
            private = root / "private.txt"
            private.write_text("private")
            state = {"review": {"files": {"package": {
                "path": "../private.txt", "sha256": project_state.digest(private)
            }}}}
            ok, changed = project_state.integrity(state, project)
            self.assertFalse(ok)
            self.assertEqual(changed, ["package"])

    def test_atomic_state_write_replaces_symlink_not_target(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root / "project"
            project.mkdir()
            private = root / "private.txt"
            private.write_text("keep")
            (project / ".impact-video-state.json").symlink_to(private)
            project_state.write(project, {"stage": "draft"})
            self.assertEqual(private.read_text(), "keep")
            self.assertFalse((project / ".impact-video-state.json").is_symlink())

    def test_approval_invalidates_after_change(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            files = []
            for name in ("package", "claims", "story", "sources", "cover", "opening"):
                path = project / name
                path.write_text(name)
                files.extend([f"--{name}", str(path)])
            state = ROOT / "scripts" / "project_state.py"
            subprocess.run([sys.executable, state, "init", project], check=True, capture_output=True)
            subprocess.run([sys.executable, state, "review", project, *files, "--voice", "fish:en-sawyer"], check=True, capture_output=True)
            subprocess.run([sys.executable, state, "approve", project, "--by", "user"], check=True, capture_output=True)
            (project / "story").write_text("changed")
            result = subprocess.run([sys.executable, state, "status", project], capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertIn("review-invalidated", result.stdout)

    def approved_story_project(self, project: Path) -> Path:
        state = ROOT / "scripts" / "project_state.py"
        flags = []
        for name in ("package", "claims", "story", "sources", "cover", "opening"):
            path = project / (f"{name}.json" if name == "story" else name)
            path.write_text(name)
            flags.extend([f"--{name}", str(path)])
        story = {"scenes": [{"id": "s1", "headline": "Five old notes", "start_sec": 0, "end_sec": 6,
                             "beats": [{"at_sec": 1.2, "text": "Maya"}]}]}
        (project / "story.json").write_text(json.dumps(story))
        subprocess.run([sys.executable, state, "init", project], check=True, capture_output=True)
        subprocess.run([sys.executable, state, "review", project, *flags, "--voice", "fish:en-sawyer"], check=True, capture_output=True)
        subprocess.run([sys.executable, state, "approve", project, "--by", "user"], check=True, capture_output=True)
        return state

    def test_approval_survives_retiming_and_mix(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            state = self.approved_story_project(project)
            story = json.loads((project / "story.json").read_text())
            story["scenes"][0].update(start_sec=0, end_sec=7.4)
            story["scenes"][0]["beats"][0]["at_sec"] = 1.9
            story.update(audio="audio/mix.wav", sfx=True)
            (project / "story.json").write_text(json.dumps(story, indent=2))
            result = subprocess.run([sys.executable, state, "status", project, "--voice", "fish:en-sawyer"],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout)
            self.assertIn('"approved"', result.stdout)

    def test_approval_invalidates_on_meaning_or_voice_change(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            state = self.approved_story_project(project)
            result = subprocess.run([sys.executable, state, "status", project, "--voice", "fish:other"],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertIn("voice", result.stdout)
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            state = self.approved_story_project(project)
            story = json.loads((project / "story.json").read_text())
            story["scenes"][0]["headline"] = "Six old notes"
            (project / "story.json").write_text(json.dumps(story))
            result = subprocess.run([sys.executable, state, "status", project], capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertIn("review-invalidated", result.stdout)

    def test_review_state_uses_project_relative_paths(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            flags = []
            for name in ("package", "claims", "story", "sources", "cover", "opening"):
                path = project / name
                path.write_text(name)
                flags.extend([f"--{name}", str(path)])
            state_script = ROOT / "scripts" / "project_state.py"
            subprocess.run([sys.executable, state_script, "init", project], check=True, capture_output=True)
            subprocess.run([sys.executable, state_script, "review", project, *flags, "--voice", "fish:en-sawyer"], check=True, capture_output=True)
            state = json.loads((project / ".impact-video-state.json").read_text())
            self.assertEqual(state["review"]["files"]["package"]["path"], "package")
            self.assertNotIn(str(project), json.dumps(state))

    def test_openrouter_key_rejects_config_injection(self):
        tts_module = module("openrouter_tts")
        old = os.environ.get("OPENROUTER_API_KEY")
        os.environ["OPENROUTER_API_KEY"] = "sk-or-v1-validvalue1234567890\nheader = injected"
        try:
            with self.assertRaises(RuntimeError):
                tts_module.api_key_from_environment()
        finally:
            if old is None:
                os.environ.pop("OPENROUTER_API_KEY", None)
            else:
                os.environ["OPENROUTER_API_KEY"] = old

    def test_fish_key_rejects_config_injection(self):
        old = os.environ.get("FISH_AUDIO_API_KEY")
        os.environ["FISH_AUDIO_API_KEY"] = "valid-looking-fish-key-123456\nheader=injected"
        try:
            with self.assertRaises(RuntimeError):
                fish_audio_tts.secret_from_environment()
        finally:
            if old is None:
                os.environ.pop("FISH_AUDIO_API_KEY", None)
            else:
                os.environ["FISH_AUDIO_API_KEY"] = old

    def test_deepgram_key_rejects_header_injection(self):
        old = os.environ.get("DEEPGRAM_API_KEY")
        os.environ["DEEPGRAM_API_KEY"] = "valid-looking-deepgram-key-1234\nX-Injected: 1"
        try:
            with self.assertRaises(RuntimeError):
                deepgram_tts.api_key_from_environment()
        finally:
            if old is None:
                os.environ.pop("DEEPGRAM_API_KEY", None)
            else:
                os.environ["DEEPGRAM_API_KEY"] = old

    def test_fish_default_env_file_is_outside_skill(self):
        self.assertEqual(fish_audio_tts.DEFAULT_ENV_FILE.parts[0], "~")

    def test_fish_preset_supplies_voice_and_flags_override(self):
        def dry_run(*extra):
            result = subprocess.run([sys.executable, ROOT / "scripts" / "fish_audio_tts.py", "--text", "[excited] Hi.", "--output", "unused.mp3", "--env-file", "/nonexistent", "--dry-run", *extra], capture_output=True, text=True)
            return json.loads(result.stdout)
        preset = dry_run("--preset", "en-sawyer")
        self.assertTrue(preset["ok"] and preset["reference_id_present"])
        self.assertEqual(preset["model"], "drama-3")
        self.assertEqual(dry_run("--preset", "en-sawyer", "--model", "s2-pro")["model"], "s2-pro")
        self.assertIn("drama-3", fish_audio_tts.MODELS)

    def test_fish_env_loads_without_overriding_existing_values(self):
        old_key = os.environ.get("FISH_AUDIO_API_KEY")
        old_voice = os.environ.get("FISH_AUDIO_REFERENCE_ID")
        os.environ["FISH_AUDIO_API_KEY"] = "existing-key-value-1234567890"
        os.environ.pop("FISH_AUDIO_REFERENCE_ID", None)
        try:
            with tempfile.TemporaryDirectory() as tmp:
                env_file = Path(tmp) / ".env"
                env_file.write_text(
                    "FISH_AUDIO_API_KEY=file-key-value-1234567890\n"
                    "FISH_AUDIO_REFERENCE_ID=voice_12345678\n"
                )
                fish_audio_tts.load_env(env_file)
            self.assertEqual(os.environ["FISH_AUDIO_API_KEY"], "existing-key-value-1234567890")
            self.assertEqual(os.environ["FISH_AUDIO_REFERENCE_ID"], "voice_12345678")
        finally:
            if old_key is None:
                os.environ.pop("FISH_AUDIO_API_KEY", None)
            else:
                os.environ["FISH_AUDIO_API_KEY"] = old_key
            if old_voice is None:
                os.environ.pop("FISH_AUDIO_REFERENCE_ID", None)
            else:
                os.environ["FISH_AUDIO_REFERENCE_ID"] = old_voice

    def test_fish_dry_run_needs_no_api_key_and_writes_no_audio(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "sample.mp3"
            env = os.environ.copy()
            env.pop("FISH_AUDIO_API_KEY", None)
            result = subprocess.run(
                [
                    sys.executable,
                    ROOT / "scripts" / "fish_audio_tts.py",
                    "--text",
                    "A short voice test.",
                    "--output",
                    output,
                    "--reference-id",
                    "voice_12345678",
                    "--dry-run",
                ],
                capture_output=True,
                text=True,
                env=env,
            )
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertFalse(output.exists())

    def test_caption_pipeline_covers_duration(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            script = folder / "package.json"
            output = folder / "captions.json"
            script.write_text(json.dumps({"narration": "Sort the notes. Let the tool draft. Check it by hand."}))
            subprocess.run([sys.executable, ROOT / "scripts" / "caption_pipeline.py", "--script", script, "--duration-ms", "60000", "--output", output], check=True, capture_output=True)
            cues = json.loads(output.read_text())
            self.assertEqual(cues[0]["startMs"], 0)
            self.assertEqual(cues[-1]["endMs"], 60000)

    def test_generated_evidence_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            ledger_path = Path(tmp) / "sources.json"
            ledger_path.write_text(json.dumps({"assets": [{"path": "fake.png", "origin": "generated", "rights": "cleared", "role": "product-evidence", "attribution": "AI", "generated": True}]}))
            result = subprocess.run([sys.executable, ROOT / "scripts" / "validate_sources.py", ledger_path], capture_output=True)
            self.assertNotEqual(result.returncode, 0)

    def test_timeline_accepts_speakable_captions(self):
        data = {
            "language": "en-US",
            "duration_sec": 60,
            "captions": [
                {"start_sec": 0, "end_sec": 30, "text": " ".join(["work"] * 60)},
                {"start_sec": 32.2, "end_sec": 58, "text": " ".join(["done"] * 50)},
            ],
            "transitions": [
                {"start_sec": 30, "end_sec": 32.2, "label": "Next", "readable": True}
            ],
        }
        self.assertEqual(timeline_validator.validate(data), [])

    def test_timeline_rejects_fast_caption_and_overlap(self):
        data = {
            "language": "en-US",
            "duration_sec": 60,
            "captions": [{"start_sec": 0, "end_sec": 5, "text": " ".join(["word"] * 30)}],
            "transitions": [{"start_sec": 4, "end_sec": 5, "readable": True}],
        }
        errors = timeline_validator.validate(data)
        self.assertTrue(any("too fast" in error for error in errors))
        self.assertTrue(any("overlaps" in error for error in errors))
        self.assertTrue(any("at least 2" in error for error in errors))

    def test_timeline_defaults_to_english(self):
        data = {
            "duration_sec": 60,
            "captions": [{"start_sec": 0, "end_sec": 5, "text": " ".join(["word"] * 20)}],
        }
        self.assertTrue(any("words/s" in error for error in timeline_validator.validate(data)))

    def test_timeline_voice_may_add_tags_but_not_words(self):
        data = {
            "language": "en-US",
            "duration_sec": 60,
            "captions": [
                {"start_sec": 0, "end_sec": 25, "text": " ".join(["work"] * 55), "voice": "[excited] " + " ".join(["work"] * 55)},
                {"start_sec": 26.5, "end_sec": 58, "text": " ".join(["check"] * 55), "voice": "[calm] boom " + " ".join(["check"] * 55)},
            ],
        }
        errors = timeline_validator.validate(data)
        self.assertEqual(errors, ["caption 1 voice must match its text apart from [tags]"])

    def test_english_timeline(self):
        data = {
            "language": "en-US",
            "duration_sec": 60,
            "captions": [
                {"start_sec": 0, "end_sec": 25, "text": " ".join(["work"] * 55)},
                {"start_sec": 27.2, "end_sec": 58, "text": " ".join(["check"] * 55)},
            ],
            "transitions": [{"start_sec": 25, "end_sec": 27.2, "readable": True}],
        }
        self.assertEqual(timeline_validator.validate(data), [])

    def test_flux_url_and_key_safety(self):
        url = deepgram_tts.build_url("flux-hannah-en", 0.95, 1, "mp3")
        self.assertIn("/v2/speak?", url)
        self.assertIn("model=flux-hannah-en", url)
        self.assertNotIn("DEEPGRAM_API_KEY", url)



class SnapshotVersionTests(unittest.TestCase):
    def test_snapshots_number_up_and_skip_renders(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            (project / "script-package.json").write_text("{}")
            src = project / "video" / "src"
            (src / "components").mkdir(parents=True)
            (src / "timeline.json").write_text("{}")
            (src / "components" / "Shot.jsx").write_text("")
            (project / "video" / "renders").mkdir()
            (project / "video" / "renders" / "review-v1.mp4").write_text("")
            first, copied = snapshot_version.snapshot(project, "first review")
            second, _ = snapshot_version.snapshot(project)
            self.assertEqual((first.name, second.name), ("v1", "v2"))
            self.assertIn("video/src/timeline.json", copied)
            self.assertTrue((first / "video" / "src" / "components" / "Shot.jsx").is_file())
            self.assertFalse(any(p.suffix == ".mp4" for p in first.rglob("*")))
            self.assertEqual((first / "NOTE.txt").read_text().strip(), "first review")


class VerifyVideoToolTests(unittest.TestCase):
    def test_falls_back_to_remotion_bundled_ffmpeg(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            compositor = project / "node_modules" / "@remotion" / "compositor-test"
            compositor.mkdir(parents=True)
            for name in ("ffmpeg", "ffprobe"):
                (compositor / name).write_text("")
            video = project / "renders" / "final.mp4"
            video.parent.mkdir()
            with unittest.mock.patch.object(verify_video.shutil, "which", return_value=None):
                probe, mpeg, source = verify_video.find_tools(video)
            self.assertEqual(source, "remotion-bundled")
            self.assertEqual(Path(mpeg).parent, compositor.resolve())
            self.assertIn(str(compositor.resolve()), verify_video.tool_env(mpeg)["DYLD_LIBRARY_PATH"])

    def test_decode_names_encoders_for_bundled_ffmpeg(self):
        command = verify_video.decode_command("ffmpeg", Path("final.mp4"))
        self.assertEqual(command[-6:], ["-c:v", "rawvideo", "-c:a", "pcm_s16le", "-f", "null", "-"][-6:])
        self.assertIn("rawvideo", command)


class DropoutTests(unittest.TestCase):
    def test_parses_closed_and_open_silences(self):
        stderr = "[silencedetect] silence_start: 20.01\n[silencedetect] silence_end: 22.02 | silence_duration: 2.01\n" \
                 "[silencedetect] silence_start: 58.5\n"
        self.assertEqual(verify_video.parse_silences(stderr, 60.0), [(20.01, 22.02), (58.5, 60.0)])
        self.assertEqual(verify_video.parse_silences("", 60.0), [])

    def test_flags_only_long_empty_dark_runs(self):
        # A dark brand card still has bright text, so its brightest pixel is high.
        frames = [255] * 10 + [16] * 6 + [255] * 10 + [16] * 9 + [26] * 3 + [255]
        self.assertEqual(verify_video.black_runs(frames, 30.0, 40, 0.25), [(26 / 30, 38 / 30)])

    def test_skill_states_dropout_limits(self):
        limits = json.loads((ROOT / "scripts" / "limits.json").read_text())["dropout"]
        skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn(f"longer than {limits['silence_sec']} seconds", skill)
        self.assertIn(f"longer than {limits['black_sec']} seconds", skill)

    def test_reads_frame_rate(self):
        self.assertEqual(verify_video.frame_fps({"avg_frame_rate": "30/1"}), 30.0)
        self.assertEqual(verify_video.frame_fps({"avg_frame_rate": "0/0"}), 30.0)


class ExampleTests(unittest.TestCase):
    """Every folder in examples/ must pass all validators."""

    def test_examples_pass_validators(self):
        folders = sorted(path for path in (ROOT / "examples").iterdir() if path.is_dir())
        self.assertEqual([f.name for f in folders], ["en-meeting-brief"])
        for folder in folders:
            with self.subTest(example=folder.name):
                package_data = json.loads((folder / "script-package.json").read_text(encoding="utf-8"))
                ledger_data = json.loads((folder / "claim-ledger.json").read_text(encoding="utf-8"))
                self.assertEqual(validator.validate(package_data, ledger_data), [])
                timeline_data = json.loads((folder / "timeline.json").read_text(encoding="utf-8"))
                self.assertEqual(timeline_validator.validate(timeline_data), [])
                result = subprocess.run([sys.executable, ROOT / "scripts" / "validate_sources.py", folder / "source-ledger.json"], capture_output=True)
                self.assertEqual(result.returncode, 0)
                for cue in timeline_data["captions"]:
                    self.assertFalse(verify_video.caption_too_long({**cue, "language": timeline_data["language"]}))


class BuildCaptionsTests(unittest.TestCase):
    def test_examples_convert_via_cli(self):
        for name in ("en-meeting-brief",):
            with self.subTest(example=name), tempfile.TemporaryDirectory() as tmp:
                folder = ROOT / "examples" / name
                timeline = json.loads((folder / "timeline.json").read_text())
                output = Path(tmp) / "captions.json"
                result = subprocess.run([sys.executable, ROOT / "scripts" / "build_captions.py", folder / "timeline.json", "--script", folder / "script-package.json", "--output", output], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout), {"ok": True, "cues": len(timeline["captions"]), "output": str(output)})
                captions = json.loads(output.read_text())
                self.assertEqual(len(captions), len(timeline["captions"]))
                for source, converted in zip(timeline["captions"], captions):
                    self.assertEqual(converted, {"startMs": round(source["start_sec"] * 1000), "endMs": round(source["end_sec"] * 1000), "text": source["text"], "language": timeline["language"]})

    def test_highlights_rounding_and_normalization(self):
        timeline = {"language": "en-US", "captions": [{"start_sec": 0.1234, "end_sec": 1.2346, "text": "Hello, world!", "highlightCool": ["Hello"], "highlightWarm": ["world"]}]}
        result = build_captions.build_captions(timeline, {"narration": "Hello world\n"})
        self.assertEqual(result[0]["startMs"], 123)
        self.assertEqual(result[0]["endMs"], 1235)
        for key in ("highlightCool", "highlightWarm"):
            self.assertEqual(result[0][key], timeline["captions"][0][key])

    def test_invalid_highlights_fail_without_overwriting(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            timeline = folder / "timeline.json"
            output = folder / "captions.json"
            output.write_text("keep")
            for key in ("highlightCool", "highlightWarm"):
                for value in ("five old notes", None, 1, {}, ["valid", 1]):
                    with self.subTest(key=key, value=value):
                        timeline.write_text(json.dumps({"language": "en-US", "captions": [
                            {"start_sec": 0, "end_sec": 1, "text": "First cue"},
                            {"start_sec": 1, "end_sec": 2, "text": "five old notes", key: value},
                        ]}))
                        result = subprocess.run([sys.executable, ROOT / "scripts" / "build_captions.py", timeline], capture_output=True, text=True)
                        self.assertEqual(result.returncode, 1)
                        self.assertIn(f"caption 2 {key} must be a list of strings", result.stderr)
                        self.assertEqual(result.stdout, "")
                        self.assertEqual(output.read_text(), "keep")

    def test_mismatch_fails_without_overwriting(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            timeline = folder / "timeline.json"
            script = folder / "script.json"
            output = folder / "captions.json"
            timeline.write_text(json.dumps({"language": "en-US", "captions": [{"start_sec": 0, "end_sec": 1, "text": "abc"}]}))
            output.write_text("keep")
            for narration, location in (("axc", 2), ("ab", 3), ("abcd", 4)):
                with self.subTest(narration=narration):
                    script.write_text(json.dumps({"narration": narration}))
                    result = subprocess.run([sys.executable, ROOT / "scripts" / "build_captions.py", timeline, "--script", script], capture_output=True, text=True)
                    self.assertEqual(result.returncode, 1)
                    self.assertIn(f"narration mismatch at normalized character {location}", result.stderr)
                    self.assertEqual(output.read_text(), "keep")

    def test_brand_cue_keeps_flag_for_hidden_caption_bar(self):
        timeline = {"language": "en-US", "captions": [
            {"start_sec": 0, "end_sec": 2, "text": "Hello there."},
            {"start_sec": 2.1, "end_sec": 5, "text": "ACEMODE. 10x Faster. Reclaim Your Time.", "brand": True}]}
        cues = build_captions.build_captions(timeline)
        self.assertNotIn("brand", cues[0])
        self.assertTrue(cues[1]["brand"])

    def test_invalid_timing_rejected(self):
        for start, end in ((-1, 1), (1, 1), (0, float("nan")), (True, 1), (0, 0.0001)):
            with self.subTest(start=start, end=end), self.assertRaises(ValueError):
                build_captions.build_captions({"language": "en-US", "captions": [{"start_sec": start, "end_sec": end, "text": "hi"}]})


class FitTimelineTests(unittest.TestCase):
    def timeline(self):
        return {
            "language": "en-US",
            "captions": [
                {"start_sec": 0.3, "end_sec": 3.0, "text": "Three quotes. Two hundred chairs."},
                {"start_sec": 3.2, "end_sec": 6.0, "text": "Now paste them into ChatGPT."},
                {"start_sec": 7.6, "end_sec": 10.0, "text": "It builds a calculator."},
                {"start_sec": 0, "end_sec": 0, "text": "ACEMODE. 10x Faster. Reclaim Your Time.", "brand": True},
            ],
            "transitions": [{"start_sec": 6.1, "end_sec": 7.5, "label": "Hand off", "readable": True}],
        }

    def test_fits_measured_audio_and_keeps_transition_order(self):
        fitted = fit_timeline.fit(self.timeline(), [2.0, 4.5, 2.0, 3.6])
        caps, tr = fitted["captions"], fitted["transitions"][0]
        self.assertGreaterEqual(caps[1]["end_sec"] - caps[1]["start_sec"], 4.5)
        self.assertLess(caps[1]["end_sec"], tr["start_sec"])
        self.assertLess(tr["end_sec"], caps[2]["start_sec"])
        self.assertAlmostEqual(caps[3]["start_sec"], fitted["brand"]["start_sec"] + 0.1, places=2)
        self.assertLessEqual(fitted["brand"]["end_sec"] - fitted["brand"]["start_sec"], 4.0 + 1e-6)
        cue_errors = [e for e in timeline_validator.validate({**fitted, "duration_sec": 60}) if re.match(r"(caption|transition) \d", e)]
        self.assertEqual(cue_errors, [])

    def test_measured_cues_skip_the_planned_pause_check(self):
        data = {"duration_sec": 60, "language": "en-US", "captions": [
            {"start_sec": 0.3, "end_sec": 2.3, "text": "Then it loops, so it's open most of the time.", "audio_sec": 2.0}]}
        self.assertFalse([e for e in timeline_validator.validate(data) if "pause" in e])
        planned = {**data, "captions": [{k: v for k, v in data["captions"][0].items() if k != "audio_sec"}]}
        self.assertTrue([e for e in timeline_validator.validate(planned) if "pause" in e])

    def test_default_chapter_card_passes_the_audit(self):
        fitted = fit_timeline.fit(self.timeline(), [2.0, 2.5, 2.0, 3.6])
        tr = fitted["transitions"][0]
        self.assertGreaterEqual(tr["end_sec"] - tr["start_sec"], 2.0)

    def test_rejects_brand_line_longer_than_card(self):
        with self.assertRaises(ValueError):
            fit_timeline.fit(self.timeline(), [2.0, 2.0, 2.0, 4.5])

    def test_requires_one_audio_file_per_cue(self):
        with self.assertRaises(ValueError):
            fit_timeline.fit(self.timeline(), [2.0, 2.0])

    def test_fast_clip_keeps_caption_up_to_read(self):
        # a TTS clip much shorter than its words: the caption still stays up for words / 4.4 s
        fitted = fit_timeline.fit(self.timeline(), [0.6, 0.7, 0.5, 3.0])
        for cue in fitted["captions"][:3]:
            n = len(fit_timeline.WORD.findall(cue["text"]))
            self.assertGreaterEqual(cue["end_sec"] - cue["start_sec"], n / 4.4)
            self.assertLess(cue["audio_sec"], cue["end_sec"] - cue["start_sec"])
        cue_errors = [e for e in timeline_validator.validate({**fitted, "duration_sec": 60}) if "too fast" in e]
        self.assertEqual(cue_errors, [])


class StoryAudioTests(unittest.TestCase):
    def test_music_follows_events_and_stops_on_reveal(self):
        import wave
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "bgm.wav"
            story_audio.music({"drop": 1.0, "stop": 2.0, "boom": 3.2, "end": 4.0}, out)
            with wave.open(str(out)) as w:
                frames = w.readframes(w.getnframes())
                self.assertAlmostEqual(w.getnframes() / w.getframerate(), 4.0, places=2)
                rate = w.getframerate()
            silent = frames[int(2.2 * rate) * 2:int(2.8 * rate) * 2]
            self.assertEqual(set(silent), {0})

    def test_music_requires_end(self):
        with self.assertRaises(ValueError):
            story_audio.music({"drop": 1.0}, Path("unused.wav"))

    def test_sfx_set_matches_component_defaults(self):
        with tempfile.TemporaryDirectory() as tmp:
            story_audio.sfx(Path(tmp))
            names = {p.stem for p in Path(tmp).glob("*.wav")}
        self.assertTrue({"key-1", "key-2", "key-3", "pop", "swish", "coin", "notify", "stamp", "uhoh", "return", "tick", "typing", "callend"} <= names)


class ReadmeTests(unittest.TestCase):
    """READMEs (English + Chinese) state user-facing defaults; they must change when they change."""

    MODEL_NAMES = {"drama-3": "Drama 3", "s2.1-pro": "s2.1-pro", "s2-pro": "s2-pro", "s1": "s1"}

    def setUp(self):
        self.readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.readme_zh = (ROOT / "README.zh-CN.md").read_text(encoding="utf-8")
        self.both = (self.readme, self.readme_zh)

    def test_default_voice_matches_preset(self):
        preset = fish_audio_tts.PRESETS["en-sawyer"]
        for text in self.both:
            self.assertIn("Sawyer", text)
            self.assertIn(self.MODEL_NAMES[preset["model"]], text)
        self.assertIn(f"{preset['speed']}× speed", self.readme)
        self.assertIn(f"语速 {preset['speed']} 倍", self.readme_zh)
        market = (ROOT / "references" / "english-market.md").read_text(encoding="utf-8")
        self.assertIn(f"speed `{preset['speed']}`", market)

    def test_duration_matches_limits(self):
        limits = json.loads((ROOT / "scripts" / "limits.json").read_text())["duration_sec"]
        self.assertIn(f"{limits['min']}–{limits['max']} seconds", self.readme)
        self.assertIn(f"Up to {limits['extended_max']} seconds", self.readme)
        self.assertIn(f"{limits['min']}–{limits['max']} 秒", self.readme_zh)
        self.assertIn(f"最长 {limits['extended_max']} 秒", self.readme_zh)

    def test_default_brand_and_key_location(self):
        brand = (ROOT / "references" / "brand-system.md").read_text(encoding="utf-8")
        self.assertIn("`ACEMODE` (default)", brand)
        for text in self.both:
            self.assertIn("ACEMODE", text)
            self.assertIn(str(fish_audio_tts.DEFAULT_ENV_FILE), text)

    def test_social_titles_are_a_stated_output(self):
        skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("social-titles.md", skill)
        for text in self.both:
            self.assertIn("social-titles.md", text)

    def test_readmes_link_to_each_other(self):
        self.assertIn("(README.zh-CN.md)", self.readme)
        self.assertIn("(README.md)", self.readme_zh)


class LimitsConsistencyTests(unittest.TestCase):
    """Docs repeat key numbers for readers; they must match scripts/limits.json."""

    def docs(self):
        return {path: path.read_text(encoding="utf-8") for path in [ROOT / "SKILL.md", *sorted((ROOT / "references").glob("*.md"))]}

    def assert_ranges(self, pattern, expected):
        import re
        found = []
        for path, text in self.docs().items():
            for match in re.finditer(pattern, text):
                found.append((path.name, (int(match.group(1)), int(match.group(2)))))
        self.assertTrue(found, f"no matches for {pattern}")
        for name, value in found:
            self.assertEqual(value, expected, f"{name} disagrees with limits.json")

    def test_narration_ranges_match(self):
        limits = json.loads((ROOT / "scripts" / "limits.json").read_text())
        en = limits["narration"]["en"]
        self.assertEqual(set(limits["narration"]), {"en"})
        self.assert_ranges(r"(\d{2,3})–(\d{2,3}) (?:spoken English )?words(?! per)", (en["min"], en["max"]))

    def test_target_duration_matches(self):
        limits = json.loads((ROOT / "scripts" / "limits.json").read_text())["duration_sec"]
        self.assert_ranges(r"(\d{2})–(\d{2}) seconds?", (limits["min"], limits["max"]))


if __name__ == "__main__":
    unittest.main()


class StoryBeatTests(unittest.TestCase):
    TEMPLATE = ROOT / "assets" / "remotion-template"

    def story(self):
        return json.loads((self.TEMPLATE / "src" / "story.json").read_text(encoding="utf-8"))

    def test_template_story_uses_every_beat_and_passes(self):
        story = self.story()
        keys = {key for scene in story["scenes"] for key in scene}
        self.assertTrue({"new_feature", "shot", "roles", "checks", "plans", "flow", "fix", "replay", "send", "tryit"} <= keys)
        self.assertEqual(check_story.check(story, self.TEMPLATE / "public", check_story.icon_names()), [])

    def test_beat_mistakes_are_reported(self):
        story = self.story()
        scene = next(s for s in story["scenes"] if "shot" in s)
        scene["shot"]["src"] = "assets/missing.png"
        scene["shot"]["click"]["at_sec"] = 99
        scene["roles"]["you"]["icon"] = "rocket"
        errors = check_story.check(story, self.TEMPLATE / "public", check_story.icon_names())
        self.assertTrue(any("not found" in e for e in errors))
        self.assertTrue(any("click.at_sec" in e for e in errors))
        self.assertTrue(any("rocket" in e for e in errors))

    def test_dots_beats_count_as_changes_and_are_checked(self):
        story = self.story()
        self.assertEqual(story["cover"].get("part"), "Part 1")
        self.assertTrue(any(t.get("art") == "dot-tag" and t.get("art_from") and t.get("art_to") for t in story["transitions"]))
        keys = {key for scene in story["scenes"] for key in scene} | {key for scene in story["scenes"] for key in scene.get("shot", {})}
        self.assertTrue({"watch", "loupes", "pans"} <= keys)
        self.assertTrue({"bell", "tag", "chat", "cart", "home"} <= check_story.icon_names())
        # a scene held only by a watch calendar and its flags is not static
        watch = {"at_sec": 0.2, "title": "Price watch", "days": [{"w": "MON", "d": n} for n in range(1, 8)], "set_index": 0,
                 "checks_at_sec": 0.6, "flags": [{"index": 3, "label": "Sale ends", "at_sec": 3.5}, {"index": 6, "label": "Watch ends", "at_sec": 6.8}],
                 "ask": {"text": "?", "at_sec": 7.4}}
        scene = {"id": "w", "type": "next-action", "label": "Try it", "headline": "One dot", "start_sec": 0, "end_sec": 9, "watch": watch}
        self.assertEqual(check_story.check({"scenes": [scene]}, self.TEMPLATE / "public", check_story.icon_names()), [])
        # loupes and a tag drop count too
        times = check_story.change_times({"shot": {"loupes": [{"at_sec": 1.0, "until_sec": 3.0, "chat": {"name": "AI"}}]}, "hero": {"tag": {"at_sec": 0.5, "drop_sec": 2.0}}})
        self.assertTrue({1.0, 1.4, 3.0, 0.5, 2.0} <= {round(t, 2) for t in times})
        watch["flags"][0]["index"] = 12
        scene["shot"] = {"src": "assets/example-ui.svg", "source_width": 1600, "crop": {"x": 0, "y": 0, "w": 1600, "h": 500},
                         "loupes": [{"at_sec": 1.0}], "pans": [{"at_sec": 2.0, "crop": {"x": 0, "y": 0, "w": 800, "h": 800}}]}
        errors = " ".join(check_story.check({"scenes": [scene]}, self.TEMPLATE / "public", check_story.icon_names()))
        self.assertIn("watch.flags[0] requires label and an index", errors)
        self.assertIn("loupes[0] needs pieces", errors)
        self.assertIn("pans[0].crop must keep", errors)

    def test_reading_load_and_static_screens_are_flagged(self):
        story = self.story()
        scene = next(s for s in story["scenes"] if s["id"] == "s2")
        scene["headline"] = "A very long headline that keeps going and asks the viewer to read far too much text"
        scene["flow"] = scene["flow"][:2]
        story["transitions"] = []
        errors = check_story.check(story, self.TEMPLATE / "public", check_story.icon_names())
        self.assertTrue(any("words on screen" in e for e in errors))
        self.assertTrue(any("unchanged for" in e for e in errors))

    def test_neighboring_scenes_with_the_same_form_are_listed(self):
        story = self.story()
        flow = story["scenes"][1]["flow"]
        for scene in story["scenes"][4:6]:
            for key in check_story.BEATS:
                scene.pop(key, None)
            scene["flow"] = flow
        self.assertTrue(check_story.variety_notes(story))

    def test_before_to_after_needs_a_chapter_transition(self):
        story = self.story()
        story["scenes"][1]["type"], story["scenes"][2]["type"] = "before-workflow", "ai-handoff"
        story["transitions"] = []
        self.assertTrue(any("chapter transition" in e for e in check_story.transition_errors(story)))
        boundary = story["scenes"][2]["start_sec"]
        story["transitions"] = [{"start_sec": boundary - 1.4, "end_sec": boundary, "label": "Hand it over", "symbol": "→", "color": "#6857F5"}]
        self.assertEqual(check_story.transition_errors(story), [])

    def recording_story(self, public: Path) -> dict:
        (public / "assets").mkdir(parents=True)
        for name in ("rec.mov", "ui.png", "avatar.png"):
            (public / "assets" / name).write_bytes(b"x")
        shot = {"src": "assets/rec.mov", "source_width": 2000, "from_sec": 3, "rate": 0.75, "width": 1080,
                "hold_start_sec": 0.5, "crop": {"x": 0, "y": 0, "w": 1200, "h": 1000}, "evidence": "Maps|our recording",
                "masks": [{"style": "tile", "x": 10, "y": 10, "w": 100, "h": 100, "label": "Photo hidden", "until_sec": 3}, {"style": "bar", "x": 10, "y": 200, "w": 300, "h": 60}],
                "click": {"at_sec": 1, "x": 600, "y": 500, "fade": True},
                "alt": {"at_sec": 2, "src": "assets/rec.mov", "source_width": 2000, "from_sec": 20, "crop": {"x": 0, "y": 0, "w": 600, "h": 500}},
                "board": {"at_sec": 6, "title": "Right place?", "rows": [{"name": "Tool A", "marks": "xv-", "mark_at_sec": [6.3, 6.5, 6.7], "tally": "1 of 3", "tally_at_sec": 7}]}}
        return {"scenes": [
            {"id": "s1", "type": "pain-hook", "start_sec": 0, "end_sec": 7, "label": "Saturday", "headline": "Five stops",
             "stoplist": {"title": "Saturday", "avatar": "assets/avatar.png", "badge": "Realtor", "rows": [{"label": f"Stop {i}", "at_sec": 0.5 + i * 0.4} for i in range(5)],
                          "extra": {"label": "+ lunch?", "at_sec": 2.8}, "shuffle_at_sec": 3.6}},
            {"id": "s2", "type": "after-workflow", "start_sec": 7, "end_sec": 17, "label": "Test", "headline": "Same request", "shot": shot},
            {"id": "s3", "type": "human-check", "start_sec": 17, "end_sec": 23, "label": "Fix", "headline": "Exact addresses",
             "compare": {"img": "assets/ui.png", "img_width": 1000, "rows": [{"input": "Mueller", "at_sec": 0.2, "crop": {"x": 0, "y": 0, "w": 300}, "pin": {"x": 100, "y": 100}, "ok": False, "result": "Law firm"},
                                                                         {"input": "1 Main St", "at_sec": 1.6, "crop": {"x": 300, "y": 0, "w": 300}, "pin": {"x": 400, "y": 100}, "ok": True, "result": "Right"}],
                         "note": {"at_sec": 3.5, "text": "Check every pin"}, "stamp": {"at_sec": 5, "label": "TAP EVERY PIN"}}}]}

    def test_recordings_boards_lists_and_compares_pass(self):
        with tempfile.TemporaryDirectory() as tmp:
            story = self.recording_story(Path(tmp))
            icons = check_story.icon_names()
            self.assertEqual(check_story.check(story, Path(tmp), icons), [])
            s1, s2, s3 = story["scenes"]
            # the stop list replaces the default before-steps text, and its words count
            self.assertEqual(check_story.screen_words(s1, {"before_steps": ["one two three four five six seven eight nine ten"]}), 2 + 1 + 1 + 10 + 2)
            # the board hides the callout; its own words count
            self.assertGreaterEqual(check_story.screen_words(s2, story), check_story.words("Right place?", "Tool A", "1 of 3"))
            self.assertEqual(check_story.screen_words(s3, story), check_story.words("Fix", "Exact addresses", "Mueller", "Law firm", "1 Main St", "Right", "Check every pin", "TAP EVERY PIN"))
            self.assertIn("compare", check_story.main_form(s3))
            # without the recording playing, the same shot would sit still too long
            s2["shot"]["src"] = s2["shot"]["alt"]["src"] = "assets/ui.png"
            for key in ("from_sec", "rate", "hold_start_sec", "masks", "board"):
                s2["shot"].pop(key)
            self.assertTrue(any("unchanged for" in e for e in check_story.check(story, Path(tmp), icons)))

    def test_recording_mistakes_are_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            story = self.recording_story(Path(tmp))
            shot = story["scenes"][1]["shot"]
            shot["alt"]["crop"]["h"] = 900
            shot["masks"][0]["style"] = "pixelate"
            shot["board"]["rows"][0]["marks"] = "xy"
            shot["width"] = 1200
            story["scenes"][2]["compare"]["rows"][0].pop("ok")
            story["scenes"][0]["stoplist"]["rows"][0]["icon"] = "rocket"
            errors = "\n".join(check_story.check(story, Path(tmp), check_story.icon_names()))
            for part in ("alt.crop must have the same aspect", "style must be tile", "marks made of", "mark_at_sec", "shot.width", "ok (true/false)", "rocket"):
                self.assertIn(part, errors)

    def head_to_head_story(self, public: Path) -> dict:
        (public / "assets").mkdir(parents=True)
        for name in ("a.mov", "b.png", "crop.png"):
            (public / "assets" / name).write_bytes(b"x")
        pic = {"img": "assets/crop.png", "source_width": 1000, "crop": {"x": 0, "y": 0, "w": 500, "h": 400}}
        part = lambda tool, src: {"src": src, "source_width": 1000, "crop": {"x": 0, "y": 0, "w": 1000, "h": 600}, "evidence": f"{tool}|our test", "tag_color": "#6857F5"}
        return {"score": {"start_sec": 3, "end_sec": 20, "sides": [{"name": "A", "result": "0/4", "ok": False, "at_sec": 8}, {"name": "B", "result": "3/4", "ok": True, "at_sec": 12}]},
                "scenes": [
            {"id": "s1", "type": "pain-hook", "start_sec": 0, "end_sec": 4, "label": "Two AIs", "headline": "Same 5 stops",
             "duo": {"top": {**part("Tool A", "assets/a.mov"), "from_sec": 1}, "bottom": {**part("Tool B", "assets/b.png"), "enter_at_sec": 0.6, "marks": [{"kind": "pulse", "x": 100, "y": 100, "at_sec": 1.5}]}, "vs_at_sec": 1}},
            {"id": "s2", "type": "after-workflow", "start_sec": 4, "end_sec": 9, "label": "Round 1", "headline": "A plans a day",
             "collage": {"until_sec": 2.4, "evidence": "Tool A|our test", "items": [{**pic, "label": "Route", "icon": "route", "width": 500, "x": 0, "y": 0, "at_sec": 0.3},
                                                                       {**pic, "label": "Times", "icon": "clock", "width": 400, "x": 400, "y": 300, "at_sec": 1.0}]},
             "shot": {"src": "assets/b.png", "source_width": 1000, "crop": {"x": 0, "y": 0, "w": 1000, "h": 800}, "enter_at_sec": 2.5,
                      "marks": [{"kind": "x", "x": 200, "y": 300, "at_sec": 3}, {"kind": "ring", "x": 600, "y": 300, "r": 80, "label": "Real place", "at_sec": 3.5}],
                      "stamps": [{"label": "WRONG PLACE", "at_sec": 4, "color": "#E03A22"}]}},
            {"id": "s3", "type": "human-check", "start_sec": 9, "end_sec": 13, "label": "Good at",
             "columns": [{"title": "Tool A", "color": "#6857F5", "at_sec": 0.2, "items": [{**pic, "text": "Client prep", "at_sec": 0.6}]},
                         {"title": "Tool B", "color": "#1F9D63", "at_sec": 0.3, "items": [{**pic, "text": "No table", "warn": True, "at_sec": 1.2}, {**pic, "text": "Right pins", "kicker": "✓ PINS", "at_sec": 2.8}]}]},
            {"id": "s4", "type": "next-action", "start_sec": 13, "end_sec": 17, "label": "Verdict", "headline": "Pick by the job",
             "verdict": {"at_sec": 1.5, "title": "Our test · 4 tries", "jobs": [{**pic, "job": "ROUTE", "tool": "Tool B", "icon": "route", "color": "#1F9D63", "at_sec": 1.8}],
                         "chips": [{"kicker": "EITHER WAY", "text": "Tap every pin", "icon": "pin", "color": "#E8553A", "at_sec": 2.6}], "follow": {"text": "Follow", "at_sec": 3.4}}},
            {"id": "s5", "type": "ai-handoff", "start_sec": 17, "end_sec": 20, "label": "Who plans better?", "visual": "",
             "versus": {"at_sec": 0.2, "sides": [{"name": "Tool A", "img": "assets/b.png", "color": "#6857F5"}, {"name": "Tool B", "img": "assets/b.png", "color": "#1F9D63"}]},
             "stamps": [{"label": "4 OF 4", "at_sec": 1.6}]}]}

    def test_head_to_head_beats_pass_and_count(self):
        with tempfile.TemporaryDirectory() as tmp:
            story = self.head_to_head_story(Path(tmp))
            icons = check_story.icon_names()
            self.assertEqual(check_story.check(story, Path(tmp), icons) + check_story.score_errors(story), [])
            s1, s2, s3, s4, s5 = story["scenes"]
            # tool tags count; the collage fades before the shot, so only the wordier group counts
            self.assertEqual(check_story.screen_words(s1, story), check_story.words("Two AIs", "Same 5 stops", "Tool A", "Tool B"))
            self.assertEqual(check_story.screen_words(s2, story), check_story.words("Round 1", "A plans a day") + max(check_story.words("Tool A", "Route", "Times"), check_story.words("Real place", "WRONG PLACE")))
            self.assertEqual(check_story.screen_words(s3, story), check_story.words("Good at", "Tool A", "Tool B", "GOOD AT", "Client prep", "THE CATCH", "No table", "PINS", "Right pins"))
            self.assertIn("verdict", check_story.main_form(s4))
            self.assertIn(0.2 + 12 / 30, check_story.change_times(s5))
            # a playing recording in the duo, each collage crop, mark and stamp is a change
            self.assertTrue({0.6, 1, 1.5, 2, 3} <= set(check_story.change_times(s1)))
            self.assertTrue({0.3, 1.0, 2.4, 2.5, 3, 3.5, 4} <= set(check_story.change_times(s2)))
            # a screenshot sequence changes every frame, and times past the scene end are ignored
            seq = {"id": "q", "start_sec": 0, "end_sec": 3, "shot": {"src": "assets/b.png", "source_width": 1000, "crop": {"x": 0, "y": 0, "w": 1000, "h": 800},
                                                               "frames": ["assets/b.png"] * 30, "frame_sec": 0.5}}
            self.assertEqual([e for e in check_story.check({"scenes": [seq]}, Path(tmp), icons) if "unchanged" in e], [])

    def test_head_to_head_mistakes_are_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            story = self.head_to_head_story(Path(tmp))
            s1, s2, s3, s4, s5 = story["scenes"]
            s1["duo"]["top"].pop("evidence")
            s2["shot"]["marks"][0]["kind"] = "arrow"
            s2["collage"]["items"][0]["img"] = "assets/missing.png"
            s3["columns"][0]["items"][0].pop("img")
            s4["verdict"].pop("title")
            s4["verdict"]["jobs"][0]["icon"] = "rocket"
            s5["versus"]["sides"].pop()
            story["score"]["sides"][0]["at_sec"] = 30
            errors = "\n".join(check_story.check(story, Path(tmp), check_story.icon_names()) + check_story.score_errors(story))
            for part in ("duo.top requires evidence", "kind (x, ring or pulse)", "missing.png", "text-only cards", "verdict requires title", "rocket", "exactly two sides", "score.sides[0].at_sec"):
                self.assertIn(part, errors)

    def test_icon_names_match_component(self):
        self.assertTrue({"doc", "table", "user", "calendar", "slides"} <= check_story.icon_names())


class BeatSnapTests(unittest.TestCase):
    def test_cuts_snap_to_beats_and_hidden_scene_starts_are_skipped(self):
        story = {"scenes": [{"id": "s1", "start_sec": 0}, {"id": "s2", "start_sec": 5.12}, {"id": "s3", "start_sec": 17.5}, {"id": "s4", "start_sec": 21.25}],
                 "transitions": [{"label": "Round 1", "start_sec": 16.6, "end_sec": 18.8}], "brand": {"start_sec": 73.98}}
        rows = {row["what"]: row for row in beat_snap.snap(story, 0.5465, 16.6)}
        self.assertNotIn("scene s1", rows)
        self.assertNotIn("scene s3", rows)  # starts under the transition card
        self.assertTrue(rows["scene s2"]["ok"])
        self.assertEqual(rows["brand card"]["beat"], 105)
        self.assertTrue(rows["scene s4"]["ok"])  # 0.27 s off a beat: fine at the default 0.3 s
        self.assertFalse([r for r in beat_snap.snap(story, 0.5465, 16.6, max_nudge=0.2) if r["what"] == "scene s4"][0]["ok"])

    def test_ending_jump_is_whole_beats_and_lands_the_ending_on_the_brand(self):
        jump = beat_snap.ending_jump(brand_sec=50.0, anchor=16.0, track_anchor=10.0, track_ending=80.0, beat=0.5)
        self.assertEqual(jump["track_sec_at_brand"], 44.0)
        self.assertEqual(jump["jump_beats"], 72)
        self.assertTrue(jump["whole_bars"])
        self.assertAlmostEqual(jump["track_sec_at_brand"] + jump["ending_jump_sec"], 80.0)


class NarrationTakeTests(unittest.TestCase):
    def test_cuts_land_in_the_pause_nearest_each_sentence_end(self):
        log = "silence_start: 0\nsilence_end: 0.2\nsilence_start: 1.1\nsilence_end: 1.15\nsilence_start: 2.9\nsilence_end: 3.2\nsilence_start: 6.0\nsilence_end: 6.4\n"
        spans = split_takes.silences(log, 6.4)
        cuts = split_takes.boundaries(spans, 6.4, ["The call's over. Now, the email.", "Who promised what, and by when?"])
        self.assertAlmostEqual(cuts[0], 0.17, places=2)
        self.assertAlmostEqual(cuts[1], 3.05, places=2)  # the long pause, not the short breath at 1.1 s
        self.assertAlmostEqual(cuts[2], 6.08, places=2)

    def test_real_takes_cut_at_sentence_ends_not_colon_pauses(self):
        # Pause data measured from Fish Audio Sawyer takes on the ChatGPT GIF video, where the
        # character-share guess cut after "New in ChatGPT:" and inside "What worked:".
        cases = [
            (7.37, [(0.0, 0.22), (2.04, 2.44), (3.94, 4.32), (5.6, 5.88), (6.36, 6.5), (7.08, 7.36)],
             ["You doodled a mascot for your café.", "You want it waving on Instagram.", "New in ChatGPT: sketch to GIF."], [2.24, 4.13]),
            (15.15, [(0.0, 0.22), (0.66, 0.76), (1.26, 1.42), (2.28, 2.38), (3.28, 3.82), (4.32, 4.48), (5.8, 6.38), (7.0, 7.1), (7.68, 8.22),
                     (9.5, 9.86), (10.82, 11.34), (11.86, 11.98), (12.0, 12.34), (13.4, 13.54), (14.78, 15.14)],
             ["Watch the full loop.", "It loops back to OPEN for most of it.", "Post that, and customers think you're open.", "Fix it with an Edit note?",
              "The preview said CLOSED.", "The loop didn't.", "What worked: say CLOSED in every single frame."], [1.34, 3.55, 6.09, 7.95, 9.68, 11.08]),
            (11.23, [(0.0, 0.22), (0.68, 0.96), (2.7, 3.0), (5.12, 5.5), (7.36, 7.8), (8.36, 8.7), (9.54, 9.68), (10.92, 11.22)],
             ["The catch: it starts on OPEN and flips late.", "Then it loops, so it's OPEN most of the time.",
              "Post that, and customers think you're open.", "The fix: flip once, then hold on CLOSED."], [2.85, 5.31, 7.58]),
        ]
        for duration, spans, texts, want in cases:
            cuts = split_takes.boundaries(spans, duration, texts)[1:-1]
            for got, expected in zip(cuts, want):
                self.assertAlmostEqual(got, expected, delta=0.06, msg=texts)

    def test_long_pauses_are_shortened_without_touching_speech(self):
        import array
        rate = 1000
        tone = [5000, -5000] * 150  # 0.3 s of speech
        quiet = [0] * 600  # 0.6 s pause
        clip = array.array("h", [0] * 300 + tone + quiet + tone + [0] * 500)
        short = split_takes.shorten_pauses(clip, rate, max_pause=0.2)
        self.assertEqual(sum(1 for x in short if x), 2 * len(tone))  # every speech sample kept
        self.assertAlmostEqual(len(short) / rate, 0.04 + 0.3 + 0.2 + 0.3 + 0.14, delta=0.02)

    def test_too_few_pauses_is_an_error(self):
        with self.assertRaises(ValueError):
            split_takes.boundaries([(0, 0.2), (3.0, 3.4)], 3.4, ["One.", "Two.", "Three."])


class RetimeStoryTests(unittest.TestCase):
    def test_beats_follow_their_words(self):
        old = {"captions": [{"start_sec": 0.3, "end_sec": 4.0}, {"start_sec": 4.2, "end_sec": 8.0}], "duration_sec": 12.0}
        new = {"captions": [{"start_sec": 0.3, "end_sec": 3.0}, {"start_sec": 3.1, "end_sec": 6.0}], "duration_sec": 9.0,
               "brand": {"start_sec": 6.2, "end_sec": 9.0}}
        story = {"duration_sec": 12.0, "brand": {"start_sec": 8.4, "end_sec": 12.0},
                 "scenes": [{"id": "s1", "start_sec": 0.0, "end_sec": 4.1, "flow": [{"at_sec": 0.3}]},
                            {"id": "s2", "start_sec": 4.1, "end_sec": 8.4, "shot": {"click": {"at_sec": 0.1}}, "steps_at_sec": [3.9]}]}
        out = retime_story.retime(story, old, new)
        s1, s2 = out["scenes"]
        self.assertEqual(s1["flow"][0]["at_sec"], 0.3)
        self.assertAlmostEqual(s2["start_sec"], 3.05, places=2)
        self.assertAlmostEqual(s2["start_sec"] + s2["shot"]["click"]["at_sec"], 3.1, places=1)  # still on cue 2's first word
        self.assertAlmostEqual(s2["start_sec"] + s2["steps_at_sec"][0], 6.0, places=1)       # still on cue 2's end
        self.assertEqual(out["duration_sec"], 9.0)
        self.assertEqual(out["brand"]["start_sec"], 6.2)

    def test_reordering_is_rejected(self):
        old = {"captions": [{"start_sec": 0.3, "end_sec": 2.0}, {"start_sec": 2.2, "end_sec": 4.0}], "duration_sec": 5}
        new = {"captions": [{"start_sec": 3.0, "end_sec": 4.0}, {"start_sec": 0.3, "end_sec": 2.0}], "duration_sec": 5}
        with self.assertRaises(ValueError):
            retime_story.retime({"duration_sec": 5, "scenes": []}, old, new)


class MixStoryAudioTests(unittest.TestCase):
    SR = mix_audio.SR

    def test_music_ducks_under_speech_and_rises_in_gaps(self):
        import math
        tone = [0.3 * math.sin(2 * math.pi * 220 * k / self.SR) for k in range(self.SR)]
        music = [0.5] * (4 * self.SR)
        out = mix_audio.mix([(0.5, tone)], music, 4.0)
        during = sum(abs(out[k]) for k in range(int(0.9 * self.SR), int(1.1 * self.SR), 5))
        speech_only = sum(abs(tone[k - int(0.5 * self.SR)]) * 1 for k in range(int(0.9 * self.SR), int(1.1 * self.SR), 5))
        self.assertGreater(during, 0)
        gap = abs(out[int(3.5 * self.SR)])
        self.assertAlmostEqual(gap, 0.5 * 10 ** (-11 / 20), places=3)
        ducked = abs(out[int(1.0 * self.SR)] - mix_audio.mix([(0.5, tone)], [0.0] * (4 * self.SR), 4.0)[int(1.0 * self.SR)])
        self.assertAlmostEqual(ducked, 0.5 * 10 ** (-21 / 20), places=3)
        self.assertLess(max(abs(v) for v in out), 1.0)
        self.assertGreater(speech_only, 0)

    def test_ending_jump_plays_the_later_part_on_the_brand_card(self):
        music = [0.1] * (2 * self.SR) + [0.4] * (2 * self.SR)
        out = mix_audio.mix([], music, 2.0, ending_at=1.0, ending_jump=2.0, gap_db=0.0)
        self.assertAlmostEqual(out[int(0.5 * self.SR)], 0.1, places=3)
        self.assertAlmostEqual(out[int(1.5 * self.SR)], 0.4, places=3)

    def test_short_pauses_count_as_speech(self):
        self.assertEqual(mix_audio.speech_spans([0.0, 1.2, 3.0], [1.0, 1.0, 1.0]), [(0.0, 2.2), (3.0, 4.0)])

    def test_levels_envelope_shapes_the_music(self):
        levels = mix_audio.parse_levels("2:1, 0:0.5")
        self.assertEqual(levels, [(0.0, 0.5), (2.0, 1.0)])
        self.assertAlmostEqual(mix_audio.level_at(levels, 1.0), 0.75)
        self.assertEqual(mix_audio.level_at(levels, 9.0), 1.0)
        self.assertEqual(mix_audio.parse_levels(""), [])
        for bad in ("1-0.5", "1:2", "1:0.5,1:0.6"):
            with self.assertRaises(ValueError):
                mix_audio.parse_levels(bad)
        music = [0.4] * (3 * self.SR)
        flat = mix_audio.mix([], music, 3.0, gap_db=0.0)
        shaped = mix_audio.mix([], music, 3.0, gap_db=0.0, levels=levels)
        self.assertAlmostEqual(shaped[self.SR], flat[self.SR] * 0.75, places=3)
        self.assertAlmostEqual(shaped[int(2.5 * self.SR)], flat[int(2.5 * self.SR)], places=3)


class SoundEffectTests(unittest.TestCase):
    def test_spec_parsing_and_leveling(self):
        import array
        self.assertEqual(prepare_sfx.parse("pop=a/pop.mp3:0.03:0.45"), ("pop", Path("a/pop.mp3"), 0.03, 0.45))
        self.assertEqual(prepare_sfx.parse("swish=b.mp3"), ("swish", Path("b.mp3"), None, None))
        with self.assertRaises(ValueError):
            prepare_sfx.parse("../x=b.mp3")
        leveled = prepare_sfx.level(array.array("h", [1000] * 4800))
        self.assertAlmostEqual(max(leveled) / 32767, 10 ** (-3 / 20), places=2)
        self.assertLess(abs(leveled[-1]), 100)  # faded out, no click at the end

    def test_template_tags_clicks_and_filters_sounds(self):
        src = ROOT / "assets" / "remotion-template" / "src"
        beats = (src / "components" / "Beats.jsx").read_text(encoding="utf-8")
        self.assertEqual(beats.count('kind="click"'), 3)  # hang-up, product click, Send
        self.assertIn('name="callend"', beats)
        self.assertIn("SfxFilter.Provider", (src / "VerticalImpact.jsx").read_text(encoding="utf-8"))
        self.assertIn("typing.wav", (src / "components" / "Sfx.jsx").read_text(encoding="utf-8"))


class VideoPolishLessonTests(unittest.TestCase):
    """Problems the user had to fix by hand on the ChatGPT audio-upload video."""
    SRC = ROOT / "assets" / "remotion-template" / "src"

    def story(self):
        return json.loads((self.SRC / "story.json").read_text(encoding="utf-8"))

    def errors_for(self, scene_id, change):
        story = self.story()
        change(next(s for s in story["scenes"] if s["id"] == scene_id))
        return check_story.check(story, self.SRC.parent / "public", check_story.icon_names())

    def test_one_recording_look_everywhere(self):
        beats = (self.SRC / "components" / "Beats.jsx").read_text(encoding="utf-8")
        self.assertGreaterEqual(beats.count("<RecordingChip"), 5)  # call end, scrub, drag, replay, try-it
        self.assertGreaterEqual(beats.count("<Waveform"), 2)       # scrub and replay share one waveform

    def test_focus_frame_stays_inside_the_card(self):
        beats = (self.SRC / "components" / "Beats.jsx").read_text(encoding="utf-8")
        self.assertIn("Math.min(boxHeight - 4", beats)
        self.assertNotIn("left: -6, right: -6", beats)

    def test_boxed_step_cards_are_not_in_the_template(self):
        beats = (self.SRC / "components" / "Beats.jsx").read_text(encoding="utf-8")
        self.assertNotIn("NumberedSteps", beats)
        self.assertNotIn("StepArt", beats)

    def test_plan_table_must_say_whose_plans(self):
        errors = self.errors_for("s7", lambda s: s["plans"].pop("title"))
        self.assertTrue(any("whose plans" in e for e in errors))

    def test_try_it_needs_a_placeholder_file_and_separate_phases(self):
        self.assertTrue(any("placeholder" in e for e in self.errors_for("s7", lambda s: s["tryit"]["old"].pop("file"))))
        late = lambda s: s["tryit"]["old"].update(at_sec=s["tryit"]["consent"]["at_sec"] + 0.5)
        self.assertTrue(any("1 s after consent" in e for e in self.errors_for("s7", late)))

    def test_new_beats_count_toward_reading_load(self):
        story = self.story()
        scene = next(s for s in story["scenes"] if s["id"] == "s6")
        before = check_story.screen_words(scene, story)
        added = check_story.words("one two three four five six") - check_story.words(scene["replay"]["quote"])
        scene["replay"]["quote"] = "one two three four five six"
        self.assertEqual(check_story.screen_words(scene, story), before + added)

    TEMPLATE = ROOT / "assets" / "remotion-template"

    def story(self):
        return json.loads((self.TEMPLATE / "src" / "story.json").read_text(encoding="utf-8"))

    def test_gif_frames_strips_and_next_action_flow(self):
        story = self.story()
        public = self.TEMPLATE / "public"
        shot_scene = min((s for s in story["scenes"] if "shot" in s), key=lambda s: check_story.screen_words(s, story))
        src = shot_scene["shot"]["src"]
        shot_scene["shot"]["frames"] = [src, src, src]
        shot_scene["shot"]["frame_sec"] = 0.5
        shot_scene["strips"] = [{"at_sec": 0.5, "live": True, "segments": [{"label": "OPEN", "sec": 1.3, "tone": "warm"}, {"label": "CLOSED", "sec": 0.8, "tone": "ink"}]}]
        self.assertEqual(check_story.check(story, public, check_story.icon_names()), [])
        self.assertIn("strips", check_story.main_form(shot_scene))
        self.assertIn(0.5, check_story.change_times(shot_scene))
        self.assertGreater(check_story.screen_words(shot_scene, story), check_story.screen_words({**shot_scene, "strips": None}, story))
        shot_scene["shot"]["frames"] = ["assets/missing.png"]
        shot_scene["strips"][0]["segments"] = [{"label": "OPEN", "sec": 1.3}]
        errors = " ".join(check_story.check(story, public, check_story.icon_names()))
        self.assertIn("shot.frames needs at least two", errors)
        self.assertIn("strips[0] needs 2+ segments", errors)
        story = self.story()
        nxt = next(s for s in story["scenes"] if s["type"] == "next-action")
        nxt["flow"] = [{"icon": "doc", "label": "Try", "at_sec": 0.2}, {"icon": "doc", "label": "Check", "at_sec": 0.6}]
        self.assertTrue(any("no flow in the next-action" in e for e in check_story.check(story, public, check_story.icon_names())))

    def test_asset_replaces_default_step_cards(self):
        story = self.story()
        scene = {"id": "x", "type": "before-workflow", "label": "Before", "headline": "Old way", "start_sec": 0, "end_sec": 3}
        with_steps = check_story.screen_words(scene, story)
        self.assertLess(check_story.screen_words({**scene, "asset": "assets/example-ui.svg"}, story), with_steps)

    def test_real_mouse_click_is_the_documented_click(self):
        library = (ROOT / "references" / "sound-library.md").read_text(encoding="utf-8")
        self.assertIn("mouse-click-290204", library)


class PackagingTests(unittest.TestCase):
    """Designed covers, the feed-size check, the platform overlay and the post-copy template."""

    def test_template_registers_both_covers(self):
        root = (ROOT / "assets/remotion-template/src/Root.jsx").read_text(encoding="utf-8")
        package = json.loads((ROOT / "assets/remotion-template/package.json").read_text(encoding="utf-8"))
        self.assertIn('id="Cover"', root)
        self.assertIn('id="Cover34"', root)
        self.assertIn("height={1440}", root)
        self.assertIn("qa/cover-9x16.png", package["scripts"]["cover"])
        self.assertIn("qa/cover-3x4.png", package["scripts"]["cover"])

    def test_cover_check(self):
        check_story = module("check_story")
        story = json.loads((ROOT / "assets/remotion-template/src/story.json").read_text(encoding="utf-8"))
        public = ROOT / "assets/remotion-template/public"
        self.assertEqual(check_story.cover_errors(story, public), [])
        self.assertEqual(check_story.cover_errors({"duration_sec": 60}, public), [])
        bad = {"duration_sec": 60, "cover": {"headline": " ", "frame_sec": 61, "crop": {"x": 100, "y": 0, "w": 1000, "h": 900}, "logo": "assets/missing.png"}}
        errors = " ".join(check_story.cover_errors(bad, public))
        for part in ("headline", "frame_sec", "inside the 1080x1920", "logo"):
            self.assertIn(part, errors)

    def test_feed_preview_sizes_and_report(self):
        from PIL import Image
        feed = module("feed_preview")
        tall, card = Image.new("RGB", (1080, 1920), "white"), Image.new("RGB", (1080, 1440), "white")
        self.assertEqual(feed.ratio_of(tall), "9:16")
        self.assertEqual(feed.ratio_of(card), "3:4")
        self.assertIsNone(feed.ratio_of(Image.new("RGB", (1280, 720))))
        self.assertEqual(feed.crop_34(tall).size, (1080, 1440))
        self.assertAlmostEqual(feed.apparent_pt(155, 1080, 130), 18.66, places=1)
        self.assertEqual(feed.parse_cover("new=a/b.png@122"), ("new", Path("a/b.png"), 122.0))
        # A 9:16 cover alone also fills the Xiaohongshu slot; with a 3:4 cover it does not.
        alone = [row[1] for row in feed.plan([("a", tall, None)])]
        both = [row[1] for row in feed.plan([("a", tall, None), ("b", card, None)])]
        self.assertEqual(alone.count("Xiaohongshu feed"), 1)
        self.assertEqual([r for r in both if r == "Xiaohongshu feed"], ["Xiaohongshu feed"])
        self.assertIn("TOO SMALL", feed.report_line("a", "TikTok profile grid", 130, None, tall, 50))
        self.assertIn("(ok)", feed.report_line("a", "TikTok profile grid", 130, None, tall, 155))
        with tempfile.TemporaryDirectory() as tmp:
            cover = Path(tmp) / "c.png"
            Image.new("RGB", (1080, 1920), "white").save(cover)
            out = Path(tmp) / "sheet.png"
            self.assertEqual(feed.main([f"{cover}@155", "-o", str(out)]), 0)
            self.assertTrue(out.is_file())
            self.assertEqual(feed.main([f"{cover}@40", "-o", str(out)]), 1)

    def test_platform_overlay_flags_content_under_zones(self):
        from PIL import Image, ImageDraw
        overlay = module("platform_overlay")
        for zones in overlay.ZONES.values():
            for _, x0, y0, x1, y1 in zones:
                self.assertTrue(0 <= x0 < x1 <= 1080 and 0 <= y0 < y1 <= 1920)
        still = Image.new("RGB", (1080, 1920), "white")
        caption = ("c", 0, 1460, 900, 1780)
        self.assertEqual(overlay.busy_share(still, caption), 0.0)
        ImageDraw.Draw(still).rectangle((40, 1600, 860, 1760), fill="black")
        self.assertGreater(overlay.busy_share(still, caption), 0.2)
        with tempfile.TemporaryDirectory() as tmp:
            path, out = Path(tmp) / "s.png", Path(tmp) / "o.png"
            still.save(path)
            self.assertEqual(overlay.main([str(path), "-o", str(out)]), 0)
            self.assertTrue(out.is_file())

    def test_frame_sheet_samples_times_and_splits_sheets(self):
        sheet = module("frame_sheet")
        self.assertEqual(sheet.sample_times(25, 27, 0.5), [25, 25.5, 26, 26.5])
        self.assertEqual(sheet.sample_times(0, 0.95, 1), [0])
        for bad in ((0, 5, 0), (5, 5, 1), (-1, 5, 1)):
            with self.assertRaises(ValueError):
                sheet.sample_times(*bad)
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(sheet.main([str(Path(tmp) / "none.mp4"), "-o", str(Path(tmp) / "o.png")]), 2)

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "needs FFmpeg")
    def test_frame_sheet_shows_the_frame_at_each_time(self):
        from PIL import Image
        sheet = module("frame_sheet")
        with tempfile.TemporaryDirectory() as tmp:
            video, out = Path(tmp) / "v.mp4", Path(tmp) / "o.png"
            # 2 s of red, then 2 s of blue
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=red:s=270x480:r=30:d=2", "-f", "lavfi", "-i", "color=blue:s=270x480:r=30:d=2",
                            "-filter_complex", "[0][1]concat=n=2:v=1", "-pix_fmt", "yuv420p", str(video)], check=True)
            self.assertEqual(sheet.main([str(video), "-o", str(out), "--every", "0.5"]), 0)
            image = Image.open(out)
            for i in range(8):
                x = 8 + i % sheet.COLUMNS * (sheet.WIDTH + 8) + sheet.WIDTH // 2
                y = (image.height - 8) // 2 * (i // sheet.COLUMNS) + 8 + sheet.LABEL + 200
                red, _, blue = image.getpixel((x, y))
                self.assertEqual(red > blue, i < 4, f"frame {i}")
            self.assertEqual(sheet.main([str(video), "-o", str(out), "--every", "0.1"]), 0)
            self.assertTrue((Path(tmp) / "o-1.png").is_file() and (Path(tmp) / "o-2.png").is_file())

    def test_post_copy_template_has_every_block(self):
        template = (ROOT / "assets/social-titles-template.md").read_text(encoding="utf-8")
        for block in ("not for posting", "Title options", "YouTube Shorts", "TikTok", "Instagram Reels", "小红书", "抖音／视频号", "B站", "Platform settings"):
            self.assertIn(block, template)
        skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("assets/social-titles-template.md", skill)
        self.assertIn("references/packaging.md", skill)


class CaptionPlacementTests(unittest.TestCase):
    """Captions sit above the platforms' account/caption area; scene bodies fit above them."""

    def test_caption_bar_ends_above_platform_text(self):
        overlay = module("platform_overlay")
        source = (ROOT / "assets/remotion-template/src/TimedCaptions.jsx").read_text(encoding="utf-8")
        bottom = int(re.search(r"export const CAPTION_BOTTOM = (\d+);", source).group(1))
        caption_end = 1920 - bottom
        for platform, zones in overlay.ZONES.items():
            text_zone = [z for z in zones if z[0] in ("account & caption", "title & channel")][0]
            self.assertLessEqual(caption_end, text_zone[2], platform)
        self.assertIn("maxWidth:820", source)

    def test_layout_check_matches_limits(self):
        limits = json.loads((ROOT / "scripts/limits.json").read_text(encoding="utf-8"))
        script = (ROOT / "assets/remotion-template/check-layout.mjs").read_text(encoding="utf-8")
        package = json.loads((ROOT / "assets/remotion-template/package.json").read_text(encoding="utf-8"))
        default = float(re.search(r": (0\.\d+); // same as body_fit_min", script).group(1))
        self.assertEqual(default, limits["body_fit_min"])
        self.assertEqual(package["scripts"]["layout"], "node check-layout.mjs")
        skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn(f"--min-fit {limits['body_fit_min']}", skill)
        self.assertIn("[layout]", (ROOT / "assets/remotion-template/src/VerticalImpact.jsx").read_text(encoding="utf-8"))


class DeliveryGateTests(unittest.TestCase):
    """Uncleared assets block delivery; captions cannot outlast the video."""

    def run_sources(self, rights, *flags):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "sources.json"
            path.write_text(json.dumps({"assets": [{"path": "assets/ui.png", "origin": "screenshot", "rights": rights, "role": "product-evidence", "attribution": "Example"}]}))
            result = subprocess.run([sys.executable, ROOT / "scripts" / "validate_sources.py", *flags, path], capture_output=True, text=True)
            return result.returncode, json.loads(result.stdout)

    def test_preview_warns_and_delivery_fails_on_uncleared_assets(self):
        code, report = self.run_sources("unknown")
        self.assertEqual((code, report["mode"], report["publication_blockers"]), (0, "preview", ["assets/ui.png"]))
        self.assertIn("warning", report)
        code, report = self.run_sources("unknown", "--delivery")
        self.assertEqual(code, 1)
        self.assertIn("not cleared for publication: assets/ui.png", report["errors"])
        code, report = self.run_sources("cleared", "--delivery")
        self.assertEqual((code, report["errors"], report["publication_blockers"]), (0, [], []))

    def test_captions_must_end_with_the_video(self):
        cues = [{"startMs": 0, "endMs": 2000, "text": "Five old notes", "language": "en-US"},
                {"startMs": 2000, "endMs": 60020, "text": "One brief", "language": "en-US"}]
        self.assertEqual(verify_video.caption_errors(cues, 60.0), [])  # within one frame
        cues[-1]["endMs"] = 62500
        errors = verify_video.caption_errors(cues, 60.0)
        self.assertTrue(any("after the video ends" in e for e in errors))
        self.assertEqual(verify_video.caption_errors(cues, None), [])  # video not measured
        self.assertTrue(any("invalid caption timing" in e for e in verify_video.caption_errors([{"startMs": 5, "endMs": 5, "text": "x", "language": "en-US"}], 60.0)))


class LimitPeaksTests(unittest.TestCase):
    def test_peaks_stay_under_ceiling_and_quiet_parts_keep_level(self):
        import array
        import limit_peaks
        rate = 48000
        quiet = [int(3000 * ((i % 40) / 20 - 1)) for i in range(rate // 10)]
        loud = [32000 if i % 2 else -32000 for i in range(200)]
        mono = quiet + loud + quiet
        stereo = array.array("h", [v for v in mono for _ in (0, 1)])
        out = limit_peaks.limit_samples(stereo, 2, rate, -2.3)
        ceiling = 32768 * 10 ** (-2.3 / 20)
        self.assertLessEqual(max(abs(v) for v in out), ceiling + 1)
        # The first quiet stretch is untouched (look-ahead is only 2 ms).
        self.assertEqual(list(out[:2000]), list(stereo[:2000]))
