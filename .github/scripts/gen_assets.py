#!/usr/bin/env python3
"""Generate high-resolution PNG artwork and stereo 44.1kHz WAV soundtracks for PeakChaos."""
import math
import os
import wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = os.path.join("app", "src", "main", "assets", "media")
os.makedirs(OUT_DIR, exist_ok=True)

SR = 44100


def write_wav(filename, left, right):
    path = os.path.join(OUT_DIR, filename)
    l = np.clip(left, -0.95, 0.95)
    r = np.clip(right, -0.95, 0.95)
    interleaved = np.empty((l.size + r.size,), dtype=np.int16)
    interleaved[0::2] = (l * 32767).astype(np.int16)
    interleaved[1::2] = (r * 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())
    print(f"Generated {path} ({os.path.getsize(path) // 1024} KB)")


def synth_track(filename, bpm, scale_hz, bass_pattern, lead_pattern, dur=24.0, aggressive=False):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    step_dur = 60.0 / bpm / 2.0  # eighth notes
    step = (t / step_dur).astype(np.int64)
    step_t = t - step * step_dur

    # Bass synth
    b_idx = step % len(bass_pattern)
    b_freq = np.array([scale_hz[i] * 0.5 for i in bass_pattern])[b_idx]
    b_phase = np.cumsum(2.0 * np.pi * b_freq / SR)
    b_env = np.exp(-step_t * (9.0 if aggressive else 6.0))
    bass = (0.65 * np.sin(b_phase) + 0.35 * np.tanh(2.2 * np.sin(b_phase * 2.0))) * b_env * 0.36

    # Lead arpeggio / melody
    l_idx = step % len(lead_pattern)
    l_freq = np.array([scale_hz[i] for i in lead_pattern])[l_idx]
    l_phase = np.cumsum(2.0 * np.pi * l_freq / SR)
    l_env = np.exp(-step_t * (7.0 if aggressive else 5.0))
    lead_wave = np.tanh(2.5 * np.sin(l_phase)) if aggressive else (0.7 * np.sin(l_phase) + 0.3 * np.sin(l_phase * 2.0))
    lead = lead_wave * l_env * 0.22

    # Lush pad chord
    pad = (np.sin(2 * np.pi * scale_hz[0] * t) + np.sin(2 * np.pi * scale_hz[2] * t) + np.sin(2 * np.pi * scale_hz[4] * t)) * 0.06

    # Kick on beats 0, 2, 4, 6; Snare on 2, 6; Hi-hat every step
    beat_pos = step % 8
    kick_mask = (beat_pos == 0) | (beat_pos == 4) | (aggressive & (beat_pos == 3))
    kick_f = 135.0 * np.exp(-step_t * 28.0) + 42.0
    kick = np.where(kick_mask, np.sin(2 * np.pi * kick_f * step_t) * np.exp(-step_t * 16.0) * 0.48, 0.0)

    rng = np.random.default_rng(42)
    noise = rng.uniform(-1.0, 1.0, n)
    snare_mask = (beat_pos == 2) | (beat_pos == 6)
    snare = np.where(snare_mask, noise * np.exp(-step_t * 22.0) * (0.28 if aggressive else 0.18), 0.0)
    hat = noise * np.exp(-step_t * 65.0) * 0.08

    # Stereo spread with slight lead delay on right channel
    delay_samples = int(0.018 * SR)
    lead_r = np.roll(lead, delay_samples) * 0.85
    left = bass + lead + pad + kick + snare + hat
    right = bass + lead_r + pad * 0.9 + kick + snare + hat * 0.9

    # Seamless crossfade loop ends
    fade = int(0.08 * SR)
    ramp = np.linspace(0.0, 1.0, fade)
    left[:fade] *= ramp
    left[-fade:] *= ramp[::-1]
    right[:fade] *= ramp
    right[-fade:] *= ramp[::-1]
    write_wav(filename, left, right)


def make_gradient(w, h, top_rgb, bot_rgb):
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    for c in range(3):
        arr[:, :, c] = np.linspace(top_rgb[c], bot_rgb[c], h, dtype=np.uint8)[:, None]
    return Image.fromarray(arr, "RGB")


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))


def draw_portrait(name, coat_hex, stand_hex, accent_hex, hat_kind):
    W, H = 512, 512
    img = make_gradient(W, H, (15, 23, 42), hex_rgb(stand_hex))
    draw = ImageDraw.Draw(img, "RGBA")

    # Speed lines & aura glow
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    sc = hex_rgb(stand_hex)
    ac = hex_rgb(accent_hex)
    gd.ellipse([70, 60, 442, 440], fill=(sc[0], sc[1], sc[2], 140))
    gd.ellipse([130, 120, 382, 390], fill=(ac[0], ac[1], ac[2], 130))
    glow = glow.filter(ImageFilter.GaussianBlur(28))
    img = Image.alpha_composite(img.convert("RGBA"), glow)
    draw = ImageDraw.Draw(img, "RGBA")

    # Radial manga action lines
    for i in range(28):
        ang = (i / 28.0) * math.pi * 2
        x1, y1 = 256 + math.cos(ang) * 150, 256 + math.sin(ang) * 150
        x2, y2 = 256 + math.cos(ang) * 320, 256 + math.sin(ang) * 320
        draw.line([(x1, y1), (x2, y2)], fill=(255, 255, 255, 45), width=3)

    # Stand spirit silhouette behind right shoulder
    draw.rounded_rectangle([250, 110, 420, 430], radius=36, fill=(sc[0], sc[1], sc[2], 190), outline=(ac[0], ac[1], ac[2], 230), width=4)
    draw.ellipse([288, 46, 382, 140], fill=(sc[0], sc[1], sc[2], 215))
    draw.rectangle([310, 82, 360, 94], fill=(255, 255, 255, 230))

    # Fighter foreground bust
    cc = hex_rgb(coat_hex)
    draw.rounded_rectangle([95, 240, 345, 520], radius=48, fill=(cc[0], cc[1], cc[2], 255), outline=(255, 255, 255, 90), width=4)
    draw.polygon([(170, 240), (220, 310), (270, 240)], fill=(ac[0], ac[1], ac[2], 255))
    draw.ellipse([145, 105, 295, 255], fill=(245, 203, 167, 255))
    # Eyes
    draw.rectangle([185, 168, 212, 180], fill=(15, 23, 42, 255))
    draw.rectangle([235, 168, 262, 180], fill=(15, 23, 42, 255))
    draw.rectangle([194, 171, 204, 177], fill=(ac[0], ac[1], ac[2], 255))
    draw.rectangle([244, 171, 254, 177], fill=(ac[0], ac[1], ac[2], 255))
    # Hat / Hair
    if hat_kind == "tall":
        draw.rectangle([168, 24, 272, 130], fill=(226, 232, 240, 255))
    else:
        draw.rounded_rectangle([138, 82, 305, 142], radius=22, fill=(ac[0], ac[1], ac[2], 255))

    path = os.path.join(OUT_DIR, f"char_{name}.png")
    img.convert("RGB").save(path, "PNG", optimize=True)
    print(f"Generated {path}")


def draw_stage(filename, top_hex, bot_hex, glow_hex):
    W, H = 1280, 720
    img = make_gradient(W, H, hex_rgb(top_hex), hex_rgb(bot_hex)).convert("RGBA")
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gc = hex_rgb(glow_hex)
    gd.ellipse([820, 60, 1100, 340], fill=(gc[0], gc[1], gc[2], 170))
    glow = glow.filter(ImageFilter.GaussianBlur(30))
    img = Image.alpha_composite(img, glow)
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse([880, 110, 1040, 270], fill=(254, 243, 199, 235))
    # Skyline silhouettes
    rng = np.random.default_rng(abs(hash(filename)) % 10000)
    for i in range(16):
        bw = 90
        bx = i * 82
        bh = int(rng.integers(140, 340))
        d.rectangle([bx, H - bh - 120, bx + bw - 6, H - 120], fill=(10, 15, 28, 225))
        for wy in range(H - bh - 100, H - 140, 36):
            for wx in range(bx + 14, bx + bw - 22, 24):
                if rng.random() < 0.45:
                    d.rectangle([wx, wy, wx + 10, wy + 16], fill=(gc[0], gc[1], gc[2], 140))
    d.rectangle([0, H - 120, W, H], fill=(15, 23, 42, 255))
    d.line([(0, H - 120), (W, H - 120)], fill=(gc[0], gc[1], gc[2], 255), width=5)
    path = os.path.join(OUT_DIR, filename)
    img.convert("RGB").save(path, "PNG", optimize=True)
    print(f"Generated {path}")


def draw_hub_banner(filename, c1, c2, shape):
    W, H = 800, 360
    img = make_gradient(W, H, hex_rgb(c1), hex_rgb(c2)).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    for k in range(5):
        r = 60 + k * 45
        d.ellipse([540 - r, 180 - r, 540 + r, 180 + r], outline=(255, 255, 255, 35), width=3)
    if shape == "party":
        for i, col in enumerate([(34, 211, 238), (244, 63, 94), (16, 185, 129), (245, 158, 11)]):
            d.ellipse([440 + i * 68, 130 + (i % 2) * 30, 500 + i * 68, 190 + (i % 2) * 30], fill=col + (240,), outline=(255, 255, 255, 220), width=4)
    elif shape == "climb":
        d.polygon([(380, 360), (580, 70), (780, 360)], fill=(30, 41, 59, 230))
        d.ellipse([520, 120, 620, 220], fill=(71, 85, 105, 255))
    elif shape == "mashup":
        d.rounded_rectangle([430, 110, 680, 230], radius=26, fill=(245, 158, 11, 235), outline=(255, 255, 255, 210), width=4)
        d.ellipse([470, 210, 520, 260], fill=(15, 23, 42, 255))
        d.ellipse([590, 210, 640, 260], fill=(15, 23, 42, 255))
    elif shape == "jojo":
        d.rounded_rectangle([470, 60, 650, 300], radius=28, fill=(168, 85, 247, 215), outline=(251, 191, 36, 255), width=5)
    else:
        d.rounded_rectangle([460, 70, 680, 290], radius=24, fill=(30, 41, 59, 220), outline=(34, 211, 238, 220), width=4)
    path = os.path.join(OUT_DIR, filename)
    img.convert("RGB").save(path, "PNG", optimize=True)
    print(f"Generated {path}")


def main():
    # 1. Fighter PNG Portraits
    draw_portrait("jotaro", "#312e81", "#a855f7", "#38bdf8", "cap")
    draw_portrait("dio", "#eab308", "#f59e0b", "#ef4444", "band")
    draw_portrait("kakyoin", "#10b981", "#22c55e", "#34d399", "hair")
    draw_portrait("polnareff", "#475569", "#94a3b8", "#38bdf8", "tall")
    draw_portrait("avdol", "#dc2626", "#f97316", "#fbbf24", "hood")
    draw_portrait("joseph", "#a16207", "#ec4899", "#fbbf24", "fedora")

    # 2. High-Res Stage PNGs
    draw_stage("stage_cairo.png", "#1e1b4b", "#090d16", "#f59e0b")
    draw_stage("stage_desert.png", "#7c2d12", "#1c1917", "#fbbf24")
    draw_stage("stage_train.png", "#0f172a", "#020617", "#22d3ee")
    draw_stage("stage_mansion.png", "#450a0a", "#090d16", "#ec4899")

    # 3. Hub Banner PNGs
    draw_hub_banner("card_party.png", "#1e1b4b", "#831843", "party")
    draw_hub_banner("card_climb.png", "#1e293b", "#78350f", "climb")
    draw_hub_banner("card_mashup.png", "#0f172a", "#0e7490", "mashup")
    draw_hub_banner("card_jojo.png", "#3b0764", "#1e1b4b", "jojo")
    draw_hub_banner("card_chess.png", "#064e3b", "#0f172a", "chess")
    draw_hub_banner("card_vault.png", "#312e81", "#0f172a", "vault")

    # 4. Real Stereo 44.1kHz Background Music WAV Tracks
    minor_scale = [220.0, 246.9, 261.6, 293.7, 329.6, 349.2, 392.0, 440.0]
    synth_track("bgm_hub.wav", 108, minor_scale, [0, 0, 4, 4, 5, 5, 3, 2], [0, 2, 4, 7, 4, 2, 5, 4], dur=26.0, aggressive=False)
    synth_track("bgm_battle.wav", 142, minor_scale, [0, 0, 7, 0, 5, 5, 6, 4], [0, 4, 5, 7, 6, 5, 4, 2], dur=28.0, aggressive=True)
    synth_track("bgm_party.wav", 128, [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3], [0, 2, 4, 2, 3, 5, 4, 1], [0, 2, 4, 5, 7, 5, 4, 2], dur=24.0, aggressive=False)
    synth_track("bgm_climb.wav", 96, minor_scale, [0, 0, 3, 3, 5, 5, 4, 4], [4, 2, 0, 2, 5, 4, 3, 2], dur=24.0, aggressive=False)


if __name__ == "__main__":
    main()
