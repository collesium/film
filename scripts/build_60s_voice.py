import argparse
import json
import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path("/root/projeler/short-lab")
PLAN = ROOT / "film/story_60s.json"
OUT_WAV = ROOT / "public/audio/voice.wav"
OUT_AMP = ROOT / "public/audio/voice_amp.json"

def fit_to_60s(src_wav: Path, dst_wav: Path, target_sec: float = 60.0) -> None:
    dst_wav.parent.mkdir(parents=True, exist_ok=True)
    tmp_norm = dst_wav.with_suffix(".norm.wav")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src_wav),
            "-ac", "1", "-ar", "44100", "-sample_fmt", "s16",
            str(tmp_norm),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    with wave.open(str(tmp_norm), "rb") as wf:
        sr = wf.getframerate()
        dur = wf.getnframes() / sr

    if dur < target_sec - 0.5:
        pad = target_sec - dur
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(tmp_norm),
                "-af", f"apad=pad_dur={pad:.3f}",
                "-t", f"{target_sec:.3f}",
                str(dst_wav),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
    else:
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(tmp_norm),
                "-t", f"{target_sec:.3f}",
                str(dst_wav),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
    tmp_norm.unlink(missing_ok=True)

def build_amp(wav_path: Path, fps: int = 30) -> dict:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        n_ch = wf.getnchannels()
        pcm = wf.readframes(n_frames)
    samples = struct.unpack("<" + "h" * (len(pcm) // 2), pcm)
    if n_ch > 1:
        samples = samples[::n_ch]
    step = max(1, sr // fps)
    raw = []
    peak = 1.0
    for i in range(0, len(samples), step):
        chunk = samples[i : i + step]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk))
        raw.append(rms)
        if rms > peak:
            peak = rms
    amps = []
    prev = 0.0
    for r in raw:
        norm = min(1.0, (r / peak) ** 0.7)
        val = prev * 0.25 + norm * 0.75
        amps.append(round(val, 3))
        prev = val
    return {
        "engine": "voicestudio-or-alpine-60s",
        "fps": fps,
        "durationSec": round(len(samples) / sr, 3),
        "amps": amps,
    }

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--input-wav", type=Path, default=None)
    args = ap.parse_args()

    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    target_sec = float(plan.get("durationSec", 60))
    fps = int(plan.get("fps", 30))

    if args.input_wav and args.input_wav.exists():
        fit_to_60s(args.input_wav, OUT_WAV, target_sec)
    else:
        if not shutil.which("espeak-ng"):
            raise RuntimeError("espeak-ng bulunamadı.")
        parts_dir = ROOT / "public/audio/.parts_60s"
        parts_dir.mkdir(parents=True, exist_ok=True)
        concat_txt = parts_dir / "list.txt"
        lines = []
        for idx, sc in enumerate(plan["scenes"]):
            seg_len = float(sc["end"]) - float(sc["start"])
            raw_p = parts_dir / f"s{idx:02d}_raw.wav"
            fit_p = parts_dir / f"s{idx:02d}_fit.wav"
            subprocess.run(
                ["espeak-ng", "-v", "tr", "-s", "138", "-w", str(raw_p), sc["narration"]],
                check=True,
            )
            fit_to_60s(raw_p, fit_p, seg_len)
            lines.append(f"file '{fit_p.resolve()}'")
        concat_txt.write_text("\n".join(lines) + "\n", encoding="utf-8")
        merged = parts_dir / "merged.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-c", "copy", str(merged)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        fit_to_60s(merged, OUT_WAV, target_sec)
        shutil.rmtree(parts_dir, ignore_errors=True)

    env = build_amp(OUT_WAV, fps=fps)
    OUT_AMP.write_text(json.dumps(env), encoding="utf-8")
    print(f"OK: {OUT_WAV} ({env['durationSec']}s, {len(env['amps'])} frames)")

if __name__ == "__main__":
    main()
