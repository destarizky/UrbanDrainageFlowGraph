import json
import subprocess
import wave
from pathlib import Path
import numpy as np

SAMPLE_RATE = 44100


def midi_to_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def lowpass_simple(sig: np.ndarray, alpha: float = 0.06) -> np.ndarray:
    """Fast single-pole IIR low-pass filter using numpy vectorized chunk/loop fallback."""
    out = np.empty_like(sig)
    y = 0.0
    for i in range(len(sig)):
        y += alpha * (sig[i] - y)
        out[i] = y
    return out


def generate_bgm(duration_sec: float, out_mp3: Path):
    n_samples = int(SAMPLE_RATE * duration_sec)
    t = np.linspace(0.0, duration_sec, n_samples, endpoint=False)

    # Calm modern ambient/tech chord progression (Am -> F -> C -> G) in soft mid-low register
    chords = [
        [45, 52, 57, 60, 64],  # Am7 add / voicing
        [41, 48, 53, 57, 60],  # Fmaj7-ish
        [48, 55, 60, 64, 67],  # Cmaj
        [43, 50, 55, 59, 62],  # G
    ]
    chord_len_sec = 8.0
    fade_cross = 1.5

    pad_l = np.zeros(n_samples, dtype=np.float64)
    pad_r = np.zeros(n_samples, dtype=np.float64)

    n_chords = int(np.ceil(duration_sec / chord_len_sec)) + 1
    for c_idx in range(n_chords):
        chord = chords[c_idx % len(chords)]
        start_s = c_idx * chord_len_sec - fade_cross * 0.5
        end_s = (c_idx + 1) * chord_len_sec + fade_cross * 0.5

        i0 = max(0, int(start_s * SAMPLE_RATE))
        i1 = min(n_samples, int(end_s * SAMPLE_RATE))
        if i1 <= i0:
            continue

        seg_t = t[i0:i1] - max(0.0, start_s)
        seg_dur = (i1 - i0) / SAMPLE_RATE

        # Smooth cosine crossfade envelope
        env = np.ones(i1 - i0, dtype=np.float64)
        fade_n = min(int(fade_cross * SAMPLE_RATE), (i1 - i0) // 2)
        if fade_n > 0:
            ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))
            env[:fade_n] *= ramp
            env[-fade_n:] *= ramp[::-1]

        seg_l = np.zeros(i1 - i0, dtype=np.float64)
        seg_r = np.zeros(i1 - i0, dtype=np.float64)

        for n_i, midi in enumerate(chord):
            hz = midi_to_hz(midi)
            # Gentle detuned sine + soft triangle-like overtone
            detune = 0.35 if n_i % 2 == 0 else -0.35
            weight = 0.22 if n_i == 0 else 0.14 / (1.0 + 0.12 * n_i)
            wave_l = np.sin(2 * np.pi * (hz + detune) * t[i0:i1]) + 0.18 * np.sin(
                2 * np.pi * (2 * hz) * t[i0:i1]
            )
            wave_r = np.sin(2 * np.pi * (hz - detune) * t[i0:i1]) + 0.18 * np.sin(
                2 * np.pi * (2 * hz) * t[i0:i1] + 0.4
            )
            # Subtle slow stereo motion
            lfo = 0.85 + 0.15 * np.sin(2 * np.pi * (0.09 + 0.02 * n_i) * t[i0:i1] + n_i)
            seg_l += weight * wave_l * lfo
            seg_r += weight * wave_r * (1.7 - lfo)

        pad_l[i0:i1] += seg_l * env
        pad_r[i0:i1] += seg_r * env

    # Subtle ambient pulse (soft muted heartbeat-like synth pluck every 0.75s)
    pulse_interval = 0.75  # 80 BPM feel
    n_pulses = int(np.ceil(duration_sec / pulse_interval))
    pulse_notes = [57, 60, 64, 60, 53, 57, 60, 55]
    pulse_l = np.zeros(n_samples, dtype=np.float64)
    pulse_r = np.zeros(n_samples, dtype=np.float64)

    for p_idx in range(n_pulses):
        start_s = p_idx * pulse_interval
        i0 = int(start_s * SAMPLE_RATE)
        dur_p = 0.55
        i1 = min(n_samples, i0 + int(dur_p * SAMPLE_RATE))
        if i1 <= i0:
            continue
        pt = np.linspace(0, (i1 - i0) / SAMPLE_RATE, i1 - i0, endpoint=False)
        chord_idx = int(start_s / chord_len_sec) % len(chords)
        note = pulse_notes[p_idx % len(pulse_notes)]
        # Keep pulse gentle and consonant with current chord
        if p_idx % 4 == 0:
            note = chords[chord_idx][0] + 12
        hz = midi_to_hz(note)
        env = np.exp(-pt * 6.5) * (1.0 - np.exp(-pt * 60.0))
        sig = 0.08 * np.sin(2 * np.pi * hz * pt) * env
        pan = 0.4 + 0.2 * np.sin(p_idx * 0.9)
        pulse_l[i0:i1] += sig * (1.0 - pan * 0.5)
        pulse_r[i0:i1] += sig * (0.5 + pan * 0.5)

    mix_l = pad_l + pulse_l
    mix_r = pad_r + pulse_r

    # Soft low-pass shimmer using moving average kernel via FFT-like convolution or simple smooth
    # Use a short Hann window convolution for warm ambient tone (fast in numpy)
    kernel_size = 21
    kernel = np.hanning(kernel_size)
    kernel /= kernel.sum()
    mix_l = np.convolve(mix_l, kernel, mode="same")
    mix_r = np.convolve(mix_r, kernel, mode="same")

    # Gentle fade-in (1.5s) and fade-out (2.5s)
    fade_in_n = min(int(1.5 * SAMPLE_RATE), n_samples)
    fade_out_n = min(int(2.5 * SAMPLE_RATE), n_samples)
    if fade_in_n > 0:
        mix_l[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n) ** 1.4
        mix_r[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n) ** 1.4
    if fade_out_n > 0:
        mix_l[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n) ** 1.5
        mix_r[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n) ** 1.5

    # Normalize cleanly to -6 dBFS peak so Remotion volume={0.14} sits nicely under narration
    peak = max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r)), 1e-6)
    target = 0.55
    mix_l = np.clip(mix_l / peak * target, -1.0, 1.0)
    mix_r = np.clip(mix_r / peak * target, -1.0, 1.0)

    stereo = np.empty((n_samples, 2), dtype=np.int16)
    stereo[:, 0] = (mix_l * 32767.0).astype(np.int16)
    stereo[:, 1] = (mix_r * 32767.0).astype(np.int16)

    wav_path = out_mp3.with_suffix(".wav")
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(stereo.tobytes())

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(wav_path),
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "192k",
        str(out_mp3),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wav_path.unlink(missing_ok=True)
    print(f"Generated BGM: {out_mp3} ({duration_sec:.2f}s)")


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    manifest_path = root / "src" / "data" / "timeline.json"
    if manifest_path.exists():
        with open(manifest_path, "r", encoding="utf-8") as f:
            manifest = json.load(f)
        duration = float(manifest["totalDurationSec"])
    else:
        duration = 60.0

    out_mp3 = root / "public" / "audio" / "bgm.mp3"
    generate_bgm(duration, out_mp3)
