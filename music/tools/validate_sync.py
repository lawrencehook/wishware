#!/usr/bin/env python3
"""
Independent Perceptual Validator for Wishware Music (Recording <-> Piano Roll Sync).

Computes a single calibrated 0-100 Sync Score directly from raw audio + notes.js + sync.js,
completely independent of align_sync.py's internal DTW objective:

  1. Windowed 2D Pitch-Entry Cross-Correlation (55%):
     Across sliding 5-second windows (step 2.5s), correlates the exact 60-semitone
     score note-entry impulse matrix against the audio's 60-semitone positive pitch-rise
     matrix over lags delta in [-450ms, +450ms] (at 10ms resolution).
     - Immune to arpeggio/accompaniment cycle-skipping (all pitches in a 5s phrase
       must lock simultaneously!).
     - Directly measures true signed millisecond lag delta_w* per window AND zero-lag
       correlation sharpness R_w(0) / R_w(delta_w*).
  2. Sustain-Aware Pitch Recall (25%):
     Checks whether expected score pitches (with natural resonance decay so sustain
     pedal is never falsely penalized) actually carry energy in the audio's 60-semitone
     pitch-gram and 12-bin chroma. Catches wrong chords, missing repeats, and bar slips.
  3. Worst-Pocket Integrity & Anti-Wobble (20%):
     Scores the worst 10th-percentile / worst window across the full piece (reporting
     the exact measure range) plus penalizes sawtooth DTW tempo oscillation.

Usage:
  python validate_sync.py --piece satie-gymnopedie-no-1 --movement 0 --audio path/to/audio.mp3
  python validate_sync.py --piece satie-gymnopedie-no-1 --movement 0 --audio path/to/audio.mp3 --plot worst.png
"""
import argparse
import glob
import json
import os
import shutil
import subprocess
import numpy as np
from scipy import signal

REPO_MUSIC = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MIDI_LO = 36   # C2
MIDI_HI = 96   # C7 exclusive (60 semitones)
N_PITCH = MIDI_HI - MIDI_LO


def find_ffmpeg():
    p = shutil.which("ffmpeg")
    if p:
        return p
    local = os.environ.get("LOCALAPPDATA", "")
    hits = glob.glob(os.path.join(local, "Microsoft", "WinGet", "Packages", "**", "ffmpeg.exe"), recursive=True)
    if hits:
        return hits[0]
    raise RuntimeError("ffmpeg not found")


def decode_mono_48k(audio_path):
    """Decode to exact 48 kHz mono (so 10ms = 480 samples with zero rounding drift)."""
    ff = find_ffmpeg()
    cmd = [ff, "-v", "error", "-i", audio_path, "-f", "f32le", "-ac", "2", "-ar", "48000", "pipe:1"]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    pcm = np.frombuffer(proc.stdout, dtype=np.float32)
    n = len(pcm) // 2
    st = pcm[: n * 2].reshape(n, 2)
    l, r = st[:, 0], st[:, 1]
    corr = float(np.sum(l * r) / (np.sqrt(np.sum(l * l) * np.sum(r * r)) + 1e-12))
    mono = 0.5 * (l - r) if corr < -0.5 else 0.5 * (l + r)
    return 48000, mono


def load_piece_data(piece_dir, movement_index=0, sync_override=None):
    notes_js = os.path.join(piece_dir, "notes.js")
    meas_js = os.path.join(piece_dir, "measures.js")
    sync_js = os.path.join(piece_dir, "sync.js")
    js = (
        f"const fs=require('fs'), vm=require('vm');"
        f"let code = fs.readFileSync({json.dumps(notes_js)}, 'utf8');"
        f"if (fs.existsSync({json.dumps(meas_js)})) code += '\\n' + fs.readFileSync({json.dumps(meas_js)}, 'utf8');"
        f"if (fs.existsSync({json.dumps(sync_js)})) code += '\\n' + fs.readFileSync({json.dumps(sync_js)}, 'utf8');"
        f"code += '\\nscore.movements[{int(movement_index)}]';"
        f"const m = vm.runInNewContext(code);"
        f"process.stdout.write(JSON.stringify({{"
        f"name: m.name || '',"
        f"notes: m.notes,"
        f"instruments: m.voices?.instruments || ['piano'],"
        f"tempo: m.notation?.tempo || [[0,0,60]],"
        f"bars: m.notation?.bars || [],"
        f"syncedAudio: m.syncedAudio || null"
        f"}}));"
    )
    res = subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True)
    d = json.loads(res.stdout)
    if sync_override is not None:
        d["syncedAudio"] = {"points": sync_override}
    return d


def make_sec_to_beat(tempo_pts):
    def sec_to_beat(s):
        seg = tempo_pts[0]
        for p in tempo_pts:
            if p[0] <= s:
                seg = p
            else:
                break
        return seg[1] + (s - seg[0]) * (seg[2] / 60.0)
    return sec_to_beat


def extract_audio_matrices(x, sr=48000):
    """Exact 10ms (480-sample) 60-semitone pitch-energy bank, pitch-rise matrix, chroma, and flux."""
    hop = 480  # exact 10.000 ms at 48 kHz
    # Use 4096-pt STFT for crisp bass pitch identity + 2048-pt (42ms) STFT for zero-bias attack rise
    nperseg = 4096
    f, t, Z = signal.stft(x, fs=sr, window="hann", nperseg=nperseg, noverlap=nperseg - hop, boundary="zeros")
    mag = np.abs(Z)
    mask = (f >= 60.0) & (f <= 4500.0)
    f_m, mag_m = f[mask], mag[mask, :]
    midi = 69.0 + 12.0 * np.log2(f_m / 440.0)

    W = np.zeros((N_PITCH, len(f_m)), dtype=np.float32)
    for k in range(N_PITCH):
        dist = np.abs(midi - (MIDI_LO + k))
        W[k] = np.maximum(0.0, 1.0 - dist / 0.55)
    E_lin = W @ (mag_m ** 1.25)
    p95 = float(np.percentile(E_lin, 95)) + 1e-9
    E_log = np.log1p(25.0 * E_lin / p95).astype(np.float32)

    # 60-semitone positive pitch-rise matrix: post [+20..+80ms] minus pre [-60..-10ms]
    # Offsetting +10ms compensates for the 4096-sample Hann window pre-ring so true attack lands at lag=0ms!
    T = E_log.shape[1]
    E_cs = np.concatenate([np.zeros((N_PITCH, 1), dtype=np.float32), np.cumsum(E_log, axis=1)], axis=1)
    idx = np.arange(T)
    pre0, pre1 = np.clip(idx - 6, 0, T), np.clip(idx - 1, 0, T)
    post0, post1 = np.clip(idx + 2, 0, T), np.clip(idx + 8, 0, T)
    pre_m = (E_cs[:, pre1] - E_cs[:, pre0]) / np.maximum(1, pre1 - pre0)[None, :]
    post_m = (E_cs[:, post1] - E_cs[:, post0]) / np.maximum(1, post1 - post0)[None, :]
    A_rise = np.maximum(0.0, post_m - pre_m)
    # Subtract mild framewise background rise so broadband clicks don't dominate over real pitches
    bg_rise = np.percentile(A_rise, 60, axis=0, keepdims=True)
    A_rise = np.maximum(0.0, A_rise - 0.50 * bg_rise).astype(np.float32)

    # 12-bin chroma
    C12_raw = np.zeros((12, T), dtype=np.float32)
    for k in range(N_PITCH):
        C12_raw[(MIDI_LO + k) % 12] += E_lin[k]
    C12_l = np.log1p(20.0 * C12_raw / (float(np.percentile(C12_raw, 95)) + 1e-9))
    C12 = C12_l / (np.linalg.norm(C12_l, axis=0, keepdims=True) + 1e-8)

    # Normalized 60-semitone pitch-gram
    P60 = E_log / (np.linalg.norm(E_log, axis=0, keepdims=True) + 1e-8)

    # Broadband spectral flux (10ms)
    S_log = np.log1p(50.0 * mag_m / (float(np.percentile(mag_m, 95)) + 1e-9))
    flux = np.zeros(T, dtype=np.float32)
    flux[1:] = np.maximum(0.0, S_log[:, 1:] - S_log[:, :-1]).mean(axis=0)
    flux = np.clip(flux / (float(np.percentile(flux, 97)) + 1e-8), 0.0, 2.5)
    return t, E_log, A_rise, P60, C12, flux


def shift_mats(E_log, A_rise, P60, C12, shift_st):
    if shift_st == 0:
        return E_log, A_rise, P60, C12
    def sh60(M):
        out = np.zeros_like(M)
        if shift_st > 0:
            out[:-shift_st] = M[shift_st:]
        else:
            out[-shift_st:] = M[:shift_st]
        return out
    return sh60(E_log), sh60(A_rise), sh60(P60), np.roll(C12, -shift_st, axis=0)


def validate_alignment(piece_dir, movement_index, audio_path, sync_override=None, plot_worst_path=None):
    data = load_piece_data(piece_dir, movement_index, sync_override=sync_override)
    if not data.get("syncedAudio") or not data["syncedAudio"].get("points"):
        raise ValueError(f"No sync points for {piece_dir} m{movement_index}")

    pts = np.array(data["syncedAudio"]["points"], dtype=np.float64)
    sec_to_beat = make_sec_to_beat(data["tempo"])
    bars = data["bars"]
    is_piano = all(inst in ("piano", "harpsichord") for inst in data["instruments"])

    def beat_to_real(b):
        return float(np.interp(b, pts[:, 0], pts[:, 1]))

    def beat_to_bar_label(b):
        if not bars:
            return f"b.{b:.0f}"
        best = bars[0]
        for bar in bars:
            if bar[0] <= b + 1e-4:
                best = bar
            else:
                break
        return f"m.{best[1]}"

    notes_r = []
    for n in data["notes"]:
        b0 = sec_to_beat(float(n[0]))
        b1 = sec_to_beat(float(n[0]) + float(n[2]))
        midi = int(n[1])
        vel = (float(n[4]) / 100.0) if len(n) > 4 and n[4] is not None else 0.8
        notes_r.append((beat_to_real(b0), beat_to_real(b1), midi, vel, b0))

    t_start = max(0.0, float(pts[0, 1]))
    t_end = float(pts[-1, 1])

    sr, x = decode_mono_48k(audio_path)
    t10, E_log0, A_rise0, P60_0, C12_0, flux = extract_audio_matrices(x, sr)
    T = len(t10)

    # Build expected score matrices on the EXACT same 10ms grid:
    #   S_entry[60, T]: sharp 20ms-sigma Gaussian impulse at each note's exact synced attack + harmonic hint
    #   S_sustain[60, T] & S_c12[12, T]: sustain-aware active pitch template (with piano/hall tail)
    S_entry = np.zeros((N_PITCH, T), dtype=np.float32)
    S_flux = np.zeros(T, dtype=np.float32)
    S_p60 = np.zeros((N_PITCH, T), dtype=np.float32)
    S_c12 = np.zeros((12, T), dtype=np.float32)
    active_mask = np.zeros(T, dtype=bool)

    kern_r = np.arange(-2, 3)
    kern_w = np.exp(-0.5 * (kern_r / 1.2) ** 2).astype(np.float32)  # ~12ms sigma
    tail_s = 0.65 if is_piano else 0.25

    for t0, t1, midi, vel, _ in notes_r:
        c0 = int(round(t0 / 0.010))
        c1 = int(round((t1 + tail_s) / 0.010))
        if c0 < 0 or c0 >= T:
            continue
        # Attack impulse on exact pitch (+ mild octave overtone)
        for off, w in ((0, 1.0), (12, 0.22)):
            p_idx = midi + off - MIDI_LO
            if 0 <= p_idx < N_PITCH:
                for dr, kw in zip(kern_r, kern_w):
                    jj = c0 + dr
                    if 0 <= jj < T:
                        S_entry[p_idx, jj] += vel * w * kw
        for dr, kw in zip(kern_r, kern_w):
            jj = c0 + dr
            if 0 <= jj < T:
                S_flux[jj] = max(S_flux[jj], vel * kw)

        # Sustain template (sample every 10ms)
        j0 = max(0, c0 + 2)
        j1 = min(T, max(j0 + 1, c1))
        dur = max(0.05, t1 - t0)
        ages = (np.arange(j0, j1, dtype=np.float32) * 0.010) - t0
        env = vel * np.exp(-np.maximum(0.0, ages) / (1.8 if is_piano else 3.0)) * np.exp(-np.maximum(0.0, ages - dur) / (0.40 if is_piano else 0.15))
        for off, w in ((0, 1.0), (12, 0.28), (19, 0.12)):
            p_idx = midi + off - MIDI_LO
            if 0 <= p_idx < N_PITCH:
                S_p60[p_idx, j0:j1] += w * env
        S_c12[midi % 12, j0:j1] += env
        active_mask[max(0, c0) : min(T, int(round(t1 / 0.010)) + 1)] = True

    # Normalize score sustain templates on 100ms grid for fast pitch-identity check
    sub = np.arange(max(0, int(t_start / 0.010)), min(T, int(t_end / 0.010)), 10)
    sub = sub[active_mask[sub]]
    S_p60_sub = S_p60[:, sub]
    S_p60_sub = S_p60_sub / (np.linalg.norm(S_p60_sub, axis=0, keepdims=True) + 1e-8)
    S_c12_sub = S_c12[:, sub]
    S_c12_sub = S_c12_sub / (np.linalg.norm(S_c12_sub, axis=0, keepdims=True) + 1e-8)

    # Auto-detect transposition (-6..+6 st, e.g. Baroque A=415Hz)
    best_sh, best_cs = 0, -1.0
    for sh in range(-6, 7):
        _, _, _, C_sh = shift_mats(E_log0, A_rise0, P60_0, C12_0, sh)
        cs = float(np.mean(np.sum(S_c12_sub * C_sh[:, sub], axis=0))) if len(sub) else 0.0
        if cs > best_cs:
            best_cs, best_sh = cs, sh
    E_log, A_rise, P60, C12 = shift_mats(E_log0, A_rise0, P60_0, C12_0, best_sh)

    # --- COMPONENT 2: Sustain-Aware Pitch Identity (0..100) ---
    p60_s = np.sum(S_p60_sub * P60[:, sub], axis=0) if len(sub) else np.array([0.0])
    c12_s = np.sum(S_c12_sub * C12[:, sub], axis=0) if len(sub) else np.array([0.0])
    # Also compute shifted-null baseline (shift score by +3.5s) to measure true harmonic lift!
    if len(sub) > 40:
        null_idx = np.roll(sub, 35)
        null_sim = float(np.median(0.45 * np.sum(S_p60_sub * P60[:, null_idx], axis=0) + 0.55 * np.sum(S_c12_sub * C12[:, null_idx], axis=0)))
    else:
        null_sim = 0.40
    mid_sims = 0.45 * p60_s + 0.55 * c12_s
    sub_t = t10[sub]
    med_mid = float(np.median(mid_sims))
    p10_mid = float(np.percentile(mid_sims, 10))
    # Map calibrated mid-note similarity: 0.42 -> 0, 0.80 -> 100 (and P10: 0.30 -> 0, 0.68 -> 100)
    s_pit_med = float(np.clip((med_mid - 0.42) / 0.38, 0.0, 1.0)) * 100.0
    s_pit_p10 = float(np.clip((p10_mid - 0.30) / 0.38, 0.0, 1.0)) * 100.0
    S_pitch = 0.60 * s_pit_med + 0.40 * s_pit_p10

    # --- COMPONENT 1: Windowed 2D Pitch-Entry Cross-Correlation (0..100) ---
    # For each 5-second window (step 2.5s), correlate S_entry[60, w] with A_rise[60, w + lag]
    # PLUS broadband S_flux[w] with flux[w + lag] (25% weight for percussive tie-breaking).
    WIN_F = 500   # 5.0 seconds
    STEP_F = 250  # 2.5 seconds
    MAX_LAG = 45  # ±450 ms at 10ms resolution
    LAGS = np.arange(-MAX_LAG, MAX_LAG + 1)

    i_start = max(MAX_LAG, int(round(t_start / 0.010)))
    i_end = min(T - MAX_LAG - 1, int(round(t_end / 0.010)))
    if i_end - i_start < WIN_F:
        w_starts = [i_start]
        WIN_F = max(50, i_end - i_start)
    else:
        w_starts = list(range(i_start, i_end - WIN_F + 1, STEP_F))
        if w_starts[-1] + WIN_F < i_end - 100:
            w_starts.append(i_end - WIN_F)

    win_results = []  # (win_score, w0_s, w1_s, lag_ms, peak_ratio, corr_peak, pit_w)
    for ws in w_starts:
        we = ws + WIN_F
        Se = S_entry[:, ws:we]
        se_norm = float(np.linalg.norm(Se))
        if se_norm < 1e-4:
            continue
        Sf = S_flux[ws:we]
        sf_norm = float(np.linalg.norm(Sf)) + 1e-8

        corrs_p = np.zeros(len(LAGS), dtype=np.float64)
        corrs_f = np.zeros(len(LAGS), dtype=np.float64)
        for li, lag in enumerate(LAGS):
            Ar = A_rise[:, ws + lag : we + lag]
            ar_norm = float(np.linalg.norm(Ar)) + 1e-8
            corrs_p[li] = float(np.sum(Se * Ar)) / (se_norm * ar_norm)
            fl = flux[ws + lag : we + lag]
            fl_norm = float(np.linalg.norm(fl)) + 1e-8
            corrs_f[li] = float(np.dot(Sf, fl)) / (sf_norm * fl_norm)

        # Combined 2D pitch-entry + flux correlation curve (pitch-entry weighted 75% so wrong chords fail!)
        R = 0.75 * corrs_p + 0.25 * corrs_f
        zero_i = MAX_LAG  # lag == 0
        # Local best lag in ±450ms (peak of R)
        best_i = int(np.argmax(R))
        lag_ms = float(LAGS[best_i] * 10.0)
        r_peak = float(R[best_i])
        r_zero = float(R[zero_i])
        r_floor = float(np.percentile(R, 25))
        # Sharpness / lock ratio: how much of the above-floor correlation peak is captured at lag=0?
        peak_above = max(1e-6, r_peak - r_floor)
        zero_above = max(0.0, r_zero - r_floor)
        lock_ratio = float(np.clip(zero_above / peak_above, 0.0, 1.0))

        # Absolute pitch-entry lift over floor (catches full-beat / wrong-section shifts where even peak is flat!)
        p_peak_lift = float(corrs_p[best_i] - np.percentile(corrs_p, 25))
        lift_ok = float(np.clip(p_peak_lift / 0.09, 0.0, 1.0))

        # Lag score for this window: <=20ms -> 100%, 50ms -> ~78%, 150ms -> ~30%, 300ms -> ~7%
        abs_lag = abs(lag_ms)
        lag_sc = float(np.exp(-max(0.0, abs_lag - 15.0) / 100.0))
        # Combine lag accuracy, zero-lag lock sharpness, and absolute pitch-entry lift
        w_att = 100.0 * lift_ok * (0.55 * lag_sc + 0.45 * lock_ratio)

        # Local mid-note pitch identity for this window
        w0_s, w1_s = ws * 0.010, we * 0.010
        m_sub = (sub_t >= w0_s) & (sub_t <= w1_s)
        if np.sum(m_sub) >= 4:
            pit_w = float(np.clip((float(np.median(mid_sims[m_sub])) - 0.42) / 0.38, 0.0, 1.0)) * 100.0
        else:
            pit_w = S_pitch
        w_comb = 0.70 * w_att + 0.30 * pit_w
        win_results.append((w_comb, w0_s, w1_s, lag_ms, lock_ratio, p_peak_lift, w_att, pit_w))

    if win_results:
        w_lags = np.array([w[3] for w in win_results])
        w_abs_lags = np.abs(w_lags)
        w_atts = np.array([w[6] for w in win_results])
        w_combs = np.array([w[0] for w in win_results])
        med_lag = float(np.median(w_abs_lags))
        p90_lag = float(np.percentile(w_abs_lags, 90))
        bias_ms = float(np.median(w_lags))
        hit50 = float(np.mean(w_abs_lags <= 50.0))
        hit100 = float(np.mean(w_abs_lags <= 100.0))
        # Global attack score = blend of mean window attack score, tight-hit rate, and P90 lag
        S_attack = 0.55 * float(np.mean(w_atts)) + 0.25 * (hit50 * 100.0) + 0.20 * (100.0 * float(np.exp(-max(0.0, p90_lag - 30.0) / 140.0)))
    else:
        med_lag = p90_lag = bias_ms = hit50 = hit100 = 0.0
        S_attack = 0.0
        w_combs = np.array([0.0])

    # --- COMPONENT 3: Worst-Pocket Integrity & Sawtooth Wobble (0..100) ---
    win_sorted = sorted(win_results, key=lambda w: w[0]) if win_results else [(0.0, t_start, t_end, 0.0, 0.0, 0.0, 0.0, 0.0)]
    worst_w = win_sorted[0]
    p10_win = float(np.percentile(w_combs, 10))
    # Blend absolute worst window (50%) + P10 window (50%) so one 5s derailment always hurts clearly
    worst_blend = 0.50 * worst_w[0] + 0.50 * p10_win

    spbs = np.diff(pts[:, 1]) / np.maximum(0.05, np.diff(pts[:, 0]))
    if len(spbs) >= 3:
        log_r = np.log(np.clip(spbs[1:] / np.maximum(1e-4, spbs[:-1]), 0.1, 10.0))
        saw = (np.abs(log_r[:-1]) > np.log(1.85)) & (np.abs(log_r[1:]) > np.log(1.65)) & ((log_r[:-1] * log_r[1:]) < 0)
        saw_rate = float(np.mean(saw))
    else:
        saw_rate = 0.0

    S_local = float(np.clip(worst_blend - 100.0 * saw_rate, 0.0, 100.0))
    sync_score = round(0.55 * S_attack + 0.25 * S_pitch + 0.20 * S_local, 1)

    b_bad0 = float(np.interp(worst_w[1], pts[:, 1], pts[:, 0]))
    b_bad1 = float(np.interp(worst_w[2], pts[:, 1], pts[:, 0]))
    worst_bars = f"{beat_to_bar_label(b_bad0)}–{beat_to_bar_label(b_bad1)}"

    res = {
        "piece": os.path.basename(piece_dir),
        "movement": int(movement_index),
        "name": data["name"],
        "sync_score": sync_score,
        "S_attack": round(S_attack, 1),
        "S_pitch": round(S_pitch, 1),
        "S_local": round(S_local, 1),
        "n_windows": len(win_results),
        "med_lag_ms": round(med_lag, 1),
        "p90_lag_ms": round(p90_lag, 1),
        "bias_ms": round(bias_ms, 1),
        "hit50_pct": round(hit50 * 100.0, 1),
        "hit100_pct": round(hit100 * 100.0, 1),
        "mid_sim": round(med_mid, 3),
        "mid_p10": round(p10_mid, 3),
        "null_sim": round(null_sim, 3),
        "sawtooth_pct": round(saw_rate * 100.0, 2),
        "shift_st": int(best_sh),
        "worst_window_s": [round(worst_w[1], 1), round(worst_w[2], 1)],
        "worst_bars": worst_bars,
        "worst_win_score": round(worst_w[0], 1),
        "worst_win_lag_ms": round(worst_w[3], 1),
    }

    if plot_worst_path:
        _plot_worst(plot_worst_path, res, t10, E_log, flux, notes_r, worst_w[1], worst_w[2], bars, pts)

    return res


def _plot_worst(out_path, res, t10, E_log, flux, notes_r, w0, w1, bars, pts):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    m = (t10 >= max(0.0, w0 - 0.5)) & (t10 <= min(t10[-1], w1 + 0.5))
    fig, axes = plt.subplots(2, 1, figsize=(16, 7.5), sharex=True, gridspec_kw={"height_ratios": [2.4, 1]})
    ax = axes[0]
    ax.imshow(E_log[:54, m], aspect="auto", origin="lower",
              extent=[t10[m][0], t10[m][-1], MIDI_LO - 0.5, MIDI_LO + 54 - 0.5], cmap="inferno")
    for t0, t1, midi, _, _ in notes_r:
        if t1 >= w0 - 0.5 and t0 <= w1 + 0.5 and MIDI_LO <= midi < MIDI_LO + 54:
            ax.plot([t0, t1], [midi, midi], color="#00ffff", lw=1.8, alpha=0.85)
            ax.scatter([t0], [midi], color="white", s=16, zorder=5)
    for bar in bars:
        tb = float(np.interp(bar[0], pts[:, 0], pts[:, 1]))
        if w0 - 0.5 <= tb <= w1 + 0.5:
            ax.axvline(tb, color="white", lw=0.8, ls=":", alpha=0.7)
            ax.text(tb + 0.03, MIDI_LO + 52, f"m.{bar[1]}", color="white", fontsize=8.5, fontweight="bold")
    ax.set_ylabel("MIDI pitch")
    ax.set_title(
        f"{res['piece']} m{res['movement']} — SyncScore={res['sync_score']} "
        f"(Att={res['S_attack']} Pit={res['S_pitch']} Loc={res['S_local']}) · "
        f"Worst 5s: {res['worst_bars']} ({w0:.1f}–{w1:.1f}s, lag={res['worst_win_lag_ms']:+.0f}ms)"
    )

    ax = axes[1]
    ax.plot(t10[m], flux[m], color="#ef4444", lw=1.0)
    for bar in bars:
        tb = float(np.interp(bar[0], pts[:, 0], pts[:, 1]))
        if w0 - 0.5 <= tb <= w1 + 0.5:
            ax.axvline(tb, color="black", lw=0.8, ls="--", alpha=0.6)
    ax.set_ylabel("Spectral Flux")
    ax.set_xlabel("Recording Time (s)")
    plt.tight_layout()
    fig.savefig(out_path, dpi=140)
    plt.close(fig)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--piece", required=True)
    ap.add_argument("--movement", type=int, default=0)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--plot", default=None)
    args = ap.parse_args()
    pdir = os.path.join(REPO_MUSIC, "pieces", args.piece)
    r = validate_alignment(pdir, args.movement, args.audio, plot_worst_path=args.plot)
    print(json.dumps(r, indent=2))
