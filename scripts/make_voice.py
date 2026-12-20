import json
import math
import os
import re
import shutil
import subprocess
import wave
from pathlib import Path

ROOT = Path("/root/projeler/short-lab")
PLAN = ROOT / "film/plan.ts"
OUT_WAV = ROOT / "public/audio/voice.wav"
OUT_AMP = ROOT / "public/audio/voice_amp.json"

def extract_text_from_plan(path: Path) -> str:
    txt = path.read_text(encoding="utf-8")
    # WORDS dizisini yakalamaya çalış
    m = re.search(r"export const WORDS\s*=\s*\[(.*?)\];", txt, re.S)
    if m:
        words = re.findall(r'"([^"]+)"|\'([^\']+)\'', m.group(1))
        flat = [a or b for a, b in words]
        if flat:
            return " ".join(flat)
    return "Bugün mutfakta işler hiç göründüğü gibi değil."

def synth_wav(text: str, out_wav: Path) -> None:
    tmp_raw = out_wav.with_suffix(".raw.wav")
    if shutil.which("espeak-ng"):
        subprocess.run(
            ["espeak-ng", "-v", "tr", "-s", "165", "-w", str(tmp_raw), text],
            check=True,
        )
    else:
        raise RuntimeError("espeak-ng bulunamadı; önce apk add espeak-ng kurun.")

    if shutil.which("ffmpeg"):
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(tmp_raw),
                "-ac", "1", "-ar", "44100", "-sample_fmt", "s16",
                str(out_wav),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        tmp_raw.unlink(missing_ok=True)
    else:
        tmp_raw.replace(out_wav)

def compute_amplitude_envelope(wav_path: Path, fps: int = 30) -> dict:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        n_ch = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        pcm = wf.readframes(n_frames)

    if sampwidth != 2:
        raise RuntimeError(f"Desteklenmeyen sample width: {sampwidth}")

    import struct
    samples = struct.unpack("<" + "h" * (len(pcm) // 2), pcm)
    if n_ch > 1:
        samples = samples[::n_ch]

    step = max(1, sr // fps)
    amps = []
    peak = 1.0
    raw_rms = []
    for i in range(0, len(samples), step):
        chunk = samples[i:i + step]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk))
        raw_rms.append(rms)
        if rms > peak:
            peak = rms

    # Hafif yumuşatma (0..1 arası)
    prev = 0.0
    for r in raw_rms:
        norm = min(1.0, (r / peak) ** 0.75)
        val = prev * 0.35 + norm * 0.65
        amps.append(round(val, 3))
        prev = val

    return {
        "fps": fps,
        "durationSec": round(len(samples) / sr, 3),
        "amps": amps,
    }

def main():
    text = extract_text_from_plan(PLAN)
    print("Metin:", text)
    synth_wav(text, OUT_WAV)
    env = compute_amplitude_envelope(OUT_WAV, fps=30)
    OUT_AMP.write_text(json.dumps(env), encoding="utf-8")
    print(f"Üretildi: {OUT_WAV} ({env['durationSec']} sn, {len(env['amps'])} kare)")

if __name__ == "__main__":
    main()
