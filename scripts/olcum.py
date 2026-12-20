"""Film ölçümü: bir kısa filmin "nasıl çalıştığını" sayıyla ölçer (AI with CB'nin yöntemi, 18 Kas 2026).

Ölçülenler (her video için):
  - kesme sayısı / 10 sn, ortanca çekim süresi
  - kameranın hareket ettiği kare oranı, hız dağılımı (tam çözünürlükte piksel / kare, 30 fps)
  - en hızlı kesmesiz hareket (zıplama göstergesi)
  - kenar yoğunluğu (Canny, 540x960): kare başına çizgi zenginliği
  - parlaklık (Y ort.), gölge (Y %10), doygunluk (signalstats SATAVG ile aynı formül)

Kurulum (numpy gerekiyor):
  python3 -m venv <venv> && <venv>/bin/pip install numpy
Kullanım:
  <venv>/bin/python -I olcum.py video1.mp4 [video2.mp4 ...] [--json out.json] [--from S --to S]

Yöntem notları:
  - Kamera hareketi: 10 fps'de 216x384 gri karelerde Hann pencereli faz korelasyonu, alt piksel tepe.
    Karakter hareketi de görüntüyü değiştirir; faz korelasyonu baskın (genelde kamera) hareketi verir.
  - Kesme: ardışık iki örnek arasında histogram L1 farkı > 0.45 ve korelasyon tepesi < 0.06.
  - Kenar yoğunluğu CB'nin sayısıyla birebir aynı yöntem değil; sadece aynı araçla ölçülen
    videolar birbiriyle kıyaslanır.
"""
import json
import subprocess
import sys

import numpy as np

W, H, FPS = 216, 384, 10


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration",
         "-of", "json", path], capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    s = j["streams"][0]
    return int(s["width"]), int(s["height"]), float(j["format"]["duration"])


def frames(path, vf, w, h, ch, t0=None, t1=None):
    cmd = ["ffmpeg", "-v", "error"]
    if t0 is not None:
        cmd += ["-ss", str(t0)]
    cmd += ["-i", path]
    if t1 is not None:
        cmd += ["-t", str(t1 - (t0 or 0))]
    cmd += ["-vf", vf, "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(raw) // (w * h * ch)
    a = np.frombuffer(raw[: n * w * h * ch], np.uint8)
    return a.reshape(n, ch, h, w) if ch > 1 else a.reshape(n, h, w)


def phase_shift(a, b, win):
    fa = np.fft.rfft2((a - a.mean()) * win)
    fb = np.fft.rfft2((b - b.mean()) * win)
    r = fa * np.conj(fb)
    r /= np.abs(r) + 1e-9
    c = np.fft.irfft2(r, s=a.shape)
    i = int(np.argmax(c))
    py, px = divmod(i, c.shape[1])
    peak = float(c[py, px])

    def sub(cm, cp, c0):
        d = cm - 2 * c0 + cp
        return 0.0 if abs(d) < 1e-12 else 0.5 * (cm - cp) / d

    hy, wx = c.shape
    dy = py + sub(c[(py - 1) % hy, px], c[(py + 1) % hy, px], c[py, px])
    dx = px + sub(c[py, (px - 1) % wx], c[py, (px + 1) % wx], c[py, px])
    if dy > hy / 2:
        dy -= hy
    if dx > wx / 2:
        dx -= wx
    return dx, dy, peak


def measure(path, t0=None, t1=None):
    vw, vh, dur = probe(path)
    if t1 is None:
        t1 = dur
    span = t1 - (t0 or 0)
    g = frames(path, f"fps={FPS},scale={W}:{H},format=gray", W, H, 1, t0, t1).astype(np.float32)
    win = np.outer(np.hanning(H), np.hanning(W)).astype(np.float32)
    k = (vw / W) / (30.0 / FPS)  # small-frame shift per sample -> full-res px per 30 fps frame
    speeds, cuts = [], []
    hist = [np.histogram(f, bins=32, range=(0, 256))[0] / f.size for f in g]
    for i in range(1, len(g)):
        dx, dy, peak = phase_shift(g[i - 1], g[i], win)
        hd = float(np.abs(hist[i] - hist[i - 1]).sum())
        if hd > 0.45 and peak < 0.06:
            cuts.append(i / FPS)
            continue
        speeds.append(float(np.hypot(dx, dy)) * k)
    sp = np.array(speeds) if speeds else np.zeros(1)
    moving = sp > 1.0
    # run lengths of "still" (<1 px/frame) and "moving" stretches, smoothed over 0.3 s
    sm = np.convolve(moving.astype(float), np.ones(3) / 3, mode="same") > 0.5
    still_runs, move_runs, run, state = [], [], 0, sm[0] if len(sm) else False
    for m in sm:
        if m == state:
            run += 1
        else:
            (move_runs if state else still_runs).append(run / FPS)
            run, state = 1, m
    (move_runs if state else still_runs).append(run / FPS)
    bounds = [0.0] + cuts + [span]
    shots = np.diff(bounds)

    e = frames(path, "fps=1,scale=540:960,format=gray,edgedetect=low=0.1:high=0.3", 540, 960, 1, t0, t1)
    edge = (e > 127).mean(axis=(1, 2))

    y = frames(path, "fps=2,scale=270:480,format=yuv444p", 270, 480, 3, t0, t1).astype(np.float32)
    Y, U, V = y[:, 0], y[:, 1], y[:, 2]
    sat = np.sqrt((U - 128) ** 2 + (V - 128) ** 2).mean(axis=(1, 2))
    ylow = np.percentile(Y.reshape(len(Y), -1), 10, axis=1)

    return {
        "file": path.split("/")[-1],
        "sure_sn": round(span, 1),
        "kesme_10sn": round(len(cuts) / span * 10, 2),
        "kesme_zamanlari": [round(c + (t0 or 0), 1) for c in cuts],
        "ortanca_cekim_sn": round(float(np.median(shots)), 1),
        "kamera_hareketli_%": round(float(moving.mean()) * 100, 1),
        "dagilim_%": {  # share of non-cut samples per speed band (px / frame, full res)
            "<0.3": round(float((sp < 0.3).mean()) * 100, 1),
            "0.3-1": round(float(((sp >= 0.3) & (sp < 1)).mean()) * 100, 1),
            "1-3": round(float(((sp >= 1) & (sp < 3)).mean()) * 100, 1),
            "3-8": round(float(((sp >= 3) & (sp < 8)).mean()) * 100, 1),
            ">=8": round(float((sp >= 8).mean()) * 100, 1),
        },
        "durus_sn_ortanca": round(float(np.median(still_runs)) if still_runs else 0.0, 1),
        "hareket_sn_ortanca": round(float(np.median(move_runs)) if move_runs else 0.0, 1),
        "hiz_ortanca_px": round(float(np.median(sp[moving])) if moving.any() else 0.0, 1),
        "hiz_p90_px": round(float(np.percentile(sp, 90)), 1),
        "hiz_tepe_px": round(float(sp.max()), 1),
        "kenar_ort": round(float(edge.mean()), 3),
        "kenar_min": round(float(edge.min()), 3),
        "Y_ort": round(float(Y.mean()), 1),
        "Y_dusuk": round(float(ylow.mean()), 1),
        "doygunluk": round(float(sat.mean()), 1),
    }


def main(argv):
    out_json, t0, t1, paths = None, None, None, []
    it = iter(argv)
    for a in it:
        if a == "--json":
            out_json = next(it)
        elif a == "--from":
            t0 = float(next(it))
        elif a == "--to":
            t1 = float(next(it))
        else:
            paths.append(a)
    rows = []
    for p in paths:
        r = measure(p, t0, t1)
        rows.append(r)
        print(json.dumps({k: v for k, v in r.items() if k != "kesme_zamanlari"}, ensure_ascii=False), flush=True)
    if out_json:
        with open(out_json, "w") as f:
            json.dump(rows, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1:])
