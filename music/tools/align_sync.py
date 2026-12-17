#!/usr/bin/env python3
"""
Pure-Python Score-to-Recording Audio Aligner for Wishware Music (v2 — Waveform + 60-Semitone Pitch-Gram).

Takes a piece folder + movement index + real audio file (.ogg/.oga/.mp3/.flac/.wav):
  1. Synthesizes ideal 60-semitone pitch-gram (C2..B6), 12-bin chroma, AND multi-band note-onset
     impulse trains (all attacks + bass attacks) directly from notes.js (<0.15s, no browser needed)
  2. Decodes real audio via ffmpeg (auto-detecting & fixing inverted stereo polarity)
  3. Extracts 5ms (200 fps) multi-band waveform onset envelopes (broadband + HF transient + bass fundamental)
     alongside 60-semitone log-frequency pitch-gram & 12-bin chroma
  4. Auto-detects transposition (±6 st) & fine tuning (±40c)
  5. Runs 3-stage alignment:
       - Stage 1: 100ms Global DTW anchored tightly to detected acoustic music bounds
       - Stage 2: 20ms Banded DTW combining 60-semitone pitch-gram + 12-bin chroma + waveform onsets
       - Stage 3: 5ms Waveform-Transient + Exact-Pitch-Edge Viterbi Refiner on salient musical attacks
  6. Evaluates objective quality gates (pitch/chroma lock, 3x slope %, tempo spikes, waveform onset hit rate)
  7. Optionally renders visual QA + zoomed raw-waveform attack plots, converts to MP3, uploads to S3, writes sync.js
"""
import argparse
import glob
import json
import os
import shutil
import subprocess
import time
import numpy as np
from scipy import signal

REPO_MUSIC = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MIDI_LO = 36   # C2 (65.4 Hz)
MIDI_HI = 96   # C7 exclusive -> 60 semitones (C2..B6)
N_PITCH = MIDI_HI - MIDI_LO


def find_ffmpeg():
    p = shutil.which("ffmpeg")
    if p:
        return p
    local = os.environ.get("LOCALAPPDATA", "")
    hits = glob.glob(os.path.join(local, "Microsoft", "WinGet", "Packages", "**", "ffmpeg.exe"), recursive=True)
    if hits:
        return hits[0]
    raise RuntimeError("ffmpeg not found on PATH or WinGet packages")


def load_movement_score(piece_dir, movement_index=0):
    notes_js = os.path.join(piece_dir, "notes.js")
    meas_js = os.path.join(piece_dir, "measures.js")
    js = (
        f"const fs=require('fs'), vm=require('vm');"
        f"let code = fs.readFileSync({json.dumps(notes_js)}, 'utf8');"
        f"if (fs.existsSync({json.dumps(meas_js)})) code += '\\n' + fs.readFileSync({json.dumps(meas_js)}, 'utf8');"
        f"code += '\\nscore.movements[{int(movement_index)}]';"
        f"const m = vm.runInNewContext(code);"
        f"process.stdout.write(JSON.stringify({{"
        f"name: m.name || '',"
        f"notes: m.notes,"
        f"instruments: m.voices?.instruments || ['piano'],"
        f"tempo: m.notation?.tempo || [[0,0,60]],"
        f"bars: m.notation?.bars || []"
        f"}}));"
    )
    res = subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def load_audio_ffmpeg(audio_path, sr=44100):
    ff = find_ffmpeg()
    cmd = [ff, "-v", "error", "-i", audio_path, "-f", "f32le", "-ac", "2", "-ar", str(sr), "pipe:1"]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    pcm = np.frombuffer(proc.stdout, dtype=np.float32)
    n = len(pcm) // 2
    stereo = pcm[: n * 2].reshape(n, 2)
    l, r = stereo[:, 0], stereo[:, 1]
    corr = float(np.sum(l * r) / (np.sqrt(np.sum(l * l) * np.sum(r * r)) + 1e-12))
    invert_r = corr < -0.5
    mono = 0.5 * (l - r) if invert_r else 0.5 * (l + r)
    return sr, mono, invert_r, corr


def make_time_mappers(tempo_pts):
    def sec_to_beat(s):
        seg = tempo_pts[0]
        for p in tempo_pts:
            if p[0] <= s:
                seg = p
            else:
                break
        return seg[1] + (s - seg[0]) * (seg[2] / 60.0)

    def beat_to_sec(b):
        seg = tempo_pts[0]
        for p in tempo_pts:
            if p[1] <= b:
                seg = p
            else:
                break
        return seg[0] + (b - seg[1]) * (60.0 / seg[2])

    return sec_to_beat, beat_to_sec


def compute_waveform_onsets(x, sr, hop_s=0.005):
    """
    Extract crisp 5ms (200 fps) multi-band waveform onset strength envelopes directly from raw PCM:
      - env_broad_db: 15ms smoothed broadband RMS (dB rel to P90, clamped at -42 dB hall floor)
      - osf_broad:    positive half-wave derivative of broadband log-envelope (global note attacks)
      - osf_hf:       high-pass (>1400 Hz) transient onset strength (piano hammer / bow catch / consonants)
      - osf_bass:     low-band (65..260 Hz) fundamental onset strength (cello low strings / piano LH octaves)
    """
    hop = int(round(hop_s * sr))
    win = int(round(0.015 * sr))
    n_f = max(1, (len(x) - win) // hop + 1)
    t = (np.arange(n_f, dtype=np.float32) * hop + win * 0.5) / sr

    def fast_rms(sig):
        cs = np.concatenate([[0.0], np.cumsum(sig.astype(np.float64) ** 2)])
        i0 = np.arange(n_f) * hop
        return np.sqrt(np.maximum(0.0, (cs[i0 + win] - cs[i0]) / win) + 1e-12).astype(np.float32)

    # Filter bands cleanly with zero-phase sosfiltfilt
    sos_hf = signal.butter(4, 1400.0, btype="highpass", fs=sr, output="sos")
    sos_lo = signal.butter(4, [65.0, 260.0], btype="bandpass", fs=sr, output="sos")
    x_hf = signal.sosfiltfilt(sos_hf, x)
    x_lo = signal.sosfiltfilt(sos_lo, x)

    rms_b = fast_rms(x)
    rms_hf = fast_rms(x_hf)
    rms_lo = fast_rms(x_lo)

    p90_b = float(np.percentile(rms_b, 90)) + 1e-9
    env_broad_db = np.maximum(-42.0, 20.0 * np.log10(rms_b / p90_b + 1e-5))
    env_broad_db = np.convolve(np.pad(env_broad_db, (1, 1), mode="edge"), [0.25, 0.5, 0.25], mode="valid")

    def log_diff_osf(rms_arr, lag=3):
        p90 = float(np.percentile(rms_arr, 90)) + 1e-9
        # Log-compressed envelope so quiet and loud attacks have comparable peak heights
        lg = np.log1p(25.0 * rms_arr / p90)
        d = np.zeros_like(lg)
        d[lag:] = np.maximum(0.0, lg[lag:] - lg[:-lag])
        # Subtract local moving baseline (200ms) so sustained vibrato doesn't look like an onset
        k_base = max(5, int(round(0.20 / hop_s)))
        base = np.convolve(np.pad(d, (k_base // 2, k_base - 1 - k_base // 2), mode="edge"), np.ones(k_base) / k_base, mode="valid")
        d_clean = np.maximum(0.0, d - 0.55 * base)
        scale = float(np.percentile(d_clean, 97)) + 1e-8
        return np.clip(d_clean / scale, 0.0, 2.5).astype(np.float32)

    osf_broad = log_diff_osf(rms_b, lag=3)
    osf_hf = log_diff_osf(rms_hf, lag=2)
    osf_bass = log_diff_osf(rms_lo, lag=4)
    return t, env_broad_db, osf_broad, osf_hf, osf_bass


def synthesize_score_features(score_notes, instruments, hop_s=0.020):
    """Pure-Python 60-semitone pitch-gram + 12-bin chroma + waveform-matched onset impulse trains."""
    max_sec = max(n[0] + n[2] for n in score_notes)
    n_frames = int(np.ceil(max_sec / hop_s)) + 1
    t_s = np.arange(n_frames, dtype=np.float32) * hop_s
    is_piano = all(inst in ("piano", "harpsichord") for inst in instruments)
    is_organ = all(inst == "organ" for inst in instruments)

    pitches_all = [int(n[1]) for n in score_notes]
    bass_cutoff = float(np.percentile(pitches_all, 28))

    P60 = np.zeros((N_PITCH, n_frames), dtype=np.float32)
    C12 = np.zeros((12, n_frames), dtype=np.float32)
    onset_all = np.zeros(n_frames, dtype=np.float32)
    onset_bass = np.zeros(n_frames, dtype=np.float32)
    energy = np.zeros(n_frames, dtype=np.float32)

    for n in score_notes:
        s0, pitch, dur = float(n[0]), int(n[1]), float(n[2])
        vel = (float(n[4]) / 100.0) if len(n) > 4 and n[4] is not None else 0.82
        tail = 0.28 if is_piano else 0.20
        i0 = max(0, int(round(s0 / hop_s)))
        i1 = min(n_frames, max(i0 + 1, int(round((s0 + dur + tail) / hop_s))))
        ages = (np.arange(i0, i1, dtype=np.float32) * hop_s) - s0
        if is_piano:
            env = vel * np.exp(-np.maximum(0.0, ages) / 1.45) * np.exp(-np.maximum(0.0, ages - dur) / 0.16)
        else:
            env = vel * np.exp(-np.maximum(0.0, ages - dur) / 0.10)

        # Populate exact 60-semitone pitch-gram (fundamental + 2nd/3rd harmonics at exact octaves!)
        for sem_off, w in ((0, 1.0), (12, 0.34), (19, 0.18)):
            idx = pitch + sem_off - MIDI_LO
            if 0 <= idx < N_PITCH:
                P60[idx, i0:i1] += w * env

        pc = pitch % 12
        C12[pc, i0:i1] += env
        C12[(pc + 7) % 12, i0:i1] += 0.26 * env
        C12[(pc + 4) % 12, i0:i1] += 0.10 * env
        energy[i0:i1] += env

        # Crisp Gaussian onset pulse (~35ms FWHM) matching waveform onset strength envelope
        for dj in range(-1, 3):
            jj = i0 + dj
            if 0 <= jj < n_frames:
                gw = float(np.exp(-0.5 * (dj / 1.0) ** 2))
                onset_all[jj] += vel * gw
                if pitch <= bass_cutoff:
                    onset_bass[jj] += vel * gw

    sil = energy < 0.02

    def norm_mat(M, sil_mask):
        fm = np.mean(M, axis=0, keepdims=True) + 1e-9
        Ml = np.log1p(12.0 * M / fm)
        Mn = Ml / (np.linalg.norm(Ml, axis=0, keepdims=True) + 1e-8)
        Mn[:, sil_mask] = 0.0
        return Mn

    P60_n = norm_mat(P60, sil)
    C12_n = norm_mat(C12, sil)
    oa_n = np.clip(onset_all / (np.percentile(onset_all[onset_all > 0], 90) + 1e-8) if np.any(onset_all > 0) else onset_all, 0, 2.0)
    ob_n = np.clip(onset_bass / (np.percentile(onset_bass[onset_bass > 0], 90) + 1e-8) if np.any(onset_bass > 0) else onset_bass, 0, 2.0)

    # Combined DTW feature vector: zero out pitch/chroma during rests and carry full norm in is_sil
    # so DTW never parks a loud held chord inside a written score rest (or vice versa).
    w_p60, w_c12 = (0.28, 0.54) if is_organ else (0.52, 0.30)
    act = (~sil).astype(np.float32)[None, :]
    is_sil = sil.astype(np.float32)[None, :]
    feat = np.vstack([
        P60_n * np.sqrt(w_p60),
        C12_n * np.sqrt(w_c12),
        (oa_n * (~sil))[None, :] * np.sqrt(0.08),
        (ob_n * (~sil))[None, :] * np.sqrt(0.04),
        act * np.sqrt(0.06),
        is_sil * 1.0,
    ])
    feat = feat / (np.linalg.norm(feat, axis=0, keepdims=True) + 1e-8)
    return t_s, P60_n, C12_n, feat, max_sec


def compute_audio_pitch_and_features(x, sr, hop_s=0.020, nperseg=4096, tuning_cents=0.0, wf_data=None, is_organ=False):
    """Compute 60-semitone pitch-gram (C2..B6) + 12-bin chroma + synced waveform onset features."""
    hop = int(round(hop_s * sr))
    f, t, Z = signal.stft(x, fs=sr, window="hann", nperseg=nperseg, noverlap=nperseg - hop, boundary="zeros")
    mag = np.abs(Z) ** 1.35
    mask = (f >= 60.0) & (f <= 4200.0)
    f_m, mag_m = f[mask], mag[mask, :]
    midi = 69.0 + 12.0 * np.log2(f_m / (440.0 * (2.0 ** (tuning_cents / 1200.0))))

    # 60-semitone triangular filterbank (MIDI 36..95)
    W60 = np.zeros((N_PITCH, len(f_m)), dtype=np.float32)
    for k in range(N_PITCH):
        dist = np.abs(midi - (MIDI_LO + k))
        W60[k] = np.maximum(0.0, 1.0 - dist / 0.62)
    P60_raw = W60 @ mag_m

    # 12-bin chroma from 60-semitone pitch-gram (consistent tuning!)
    C12_raw = np.zeros((12, P60_raw.shape[1]), dtype=np.float32)
    for k in range(N_PITCH):
        C12_raw[(MIDI_LO + k) % 12] += P60_raw[k]

    rms_frame = np.sqrt(np.mean(mag_m ** 2, axis=0))
    p90 = float(np.percentile(rms_frame, 90)) + 1e-9
    sil = rms_frame < (p90 * 0.005)
    rms_db = np.maximum(-42.0, 20.0 * np.log10(rms_frame / p90 + 1e-5))
    rms_sm = np.convolve(np.pad(rms_db, (1, 1), mode="edge"), [0.25, 0.5, 0.25], mode="valid")

    def norm_mat(M, sil_mask):
        fm = np.mean(M, axis=0, keepdims=True) + 1e-9
        Ml = np.log1p(12.0 * M / fm)
        Mn = Ml / (np.linalg.norm(Ml, axis=0, keepdims=True) + 1e-8)
        Mn[:, sil_mask] = 0.0
        return Mn

    P60_n = norm_mat(P60_raw, sil)
    C12_n = norm_mat(C12_raw, sil)

    # Interpolate 5ms waveform onset envelopes onto this frame grid (local max in ±10ms)
    if wf_data is not None:
        t_wf, _, osf_b, osf_hf, osf_lo = wf_data
        osf_comb = np.clip(0.55 * osf_b + 0.45 * osf_hf, 0.0, 2.0)
        oa = np.interp(t, t_wf, osf_comb).astype(np.float32)
        ob = np.interp(t, t_wf, osf_lo).astype(np.float32)
    else:
        oa = np.zeros(len(t), dtype=np.float32)
        ob = np.zeros(len(t), dtype=np.float32)

    # Soft acoustic activity ramp (rel to P90): >=-14dB -> act=1.0; <=-28dB -> act=0.0 (is_sil=1.0)
    act = np.clip((rms_sm + 28.0) / 14.0, 0.0, 1.0)[None, :].astype(np.float32)
    is_sil = (1.0 - act)

    w_p60, w_c12 = (0.28, 0.54) if is_organ else (0.52, 0.30)
    feat = np.vstack([
        P60_n * (act * np.sqrt(w_p60)),
        C12_n * (act * np.sqrt(w_c12)),
        (oa[None, :] * act) * np.sqrt(0.08),
        (ob[None, :] * act) * np.sqrt(0.04),
        act * np.sqrt(0.06),
        is_sil * 1.0,
    ])
    feat = feat / (np.linalg.norm(feat, axis=0, keepdims=True) + 1e-8)
    return t, P60_n, C12_n, feat, rms_sm


def shift_pitch_features(P60, C12, feat, shift_st, is_organ=False):
    """Shift 60-semitone pitch-gram & 12-bin chroma by shift_st semitones."""
    if shift_st == 0:
        return P60, C12, feat
    P_sh = np.zeros_like(P60)
    if shift_st > 0:
        P_sh[:-shift_st] = P60[shift_st:]
    else:
        P_sh[-shift_st:] = P60[:shift_st]
    C_sh = np.roll(C12, -shift_st, axis=0)
    w_p60, w_c12 = (0.28, 0.54) if is_organ else (0.52, 0.30)
    F_sh = feat.copy()
    F_sh[:N_PITCH] = P_sh * np.sqrt(w_p60)
    F_sh[N_PITCH : N_PITCH + 12] = C_sh * np.sqrt(w_c12)
    F_sh = F_sh / (np.linalg.norm(F_sh, axis=0, keepdims=True) + 1e-8)
    return P_sh, C_sh, F_sh


def dtw_align(Fs, Fr, start_range=(0, 30), end_range=None, guide_j=None, band=None):
    """Fast vectorized numpy DTW with proper Manhattan-normalized step weights (slopes [1/3 .. 3])."""
    sim = Fs.T @ Fr
    dist = 1.0 - np.clip(sim, 0.0, 1.0)
    N, M = dist.shape
    D = np.full((N, M), np.inf, dtype=np.float64)
    P = np.zeros((N, M), dtype=np.int8)
    s0 = max(0, min(M - 1, int(start_range[0])))
    s1 = max(s0 + 1, min(M, int(start_range[1])))
    D[0, s0:s1] = dist[0, s0:s1]

    # Sakoe-Chiba style weights (>=1.0 per frame) prevent DTW from rushing through repeated unison bars
    # into an adjacent low-cost silence region while still tracking genuine 2x-3x tempo shifts AND
    # long fermatas / dramatic organ pauses (up to 8x hold via 5-frame and 8-frame horizontal steps).
    w_diag, w_2, w_3, w_5, w_8 = 1.0, 1.04, 1.12, 1.22, 1.32
    # Precompute row-wise prefix sums of dist for O(1) multi-frame horizontal hold costs
    dist_cs = np.concatenate([np.zeros((N, 1), dtype=np.float64), np.cumsum(dist, axis=1)], axis=1)
    for i in range(1, N):
        if guide_j is not None and band is not None:
            g = int(guide_j[i])
            j0 = max(1, g - band)
            j1 = min(M, g + band)
        else:
            j0, j1 = 1, M
        if j1 <= j0:
            continue
        L = j1 - j0
        d_row = dist[i, j0:j1]
        best_c = D[i - 1, j0 - 1 : j1 - 1] + w_diag * d_row
        best_p = np.zeros(L, dtype=np.int8)

        off2 = max(0, 2 - j0)
        if off2 < L:
            js, je = j0 + off2, j1
            c1 = np.full(L, np.inf)
            c1[off2:] = D[i - 1, js - 2 : je - 2] + w_2 * (dist_cs[i, js + 1 : je + 1] - dist_cs[i, js - 1 : je - 1])
            m1 = c1 < best_c
            best_c = np.where(m1, c1, best_c)
            best_p = np.where(m1, 1, best_p)

        if i >= 2:
            c2 = D[i - 2, j0 - 1 : j1 - 1] + w_2 * (d_row + dist[i - 1, j0:j1])
            m2 = c2 < best_c
            best_c = np.where(m2, c2, best_c)
            best_p = np.where(m2, 2, best_p)

        off3 = max(0, 3 - j0)
        if off3 < L:
            js, je = j0 + off3, j1
            c3 = np.full(L, np.inf)
            c3[off3:] = D[i - 1, js - 3 : je - 3] + w_3 * (dist_cs[i, js + 1 : je + 1] - dist_cs[i, js - 2 : je - 2])
            m3 = c3 < best_c
            best_c = np.where(m3, c3, best_c)
            best_p = np.where(m3, 3, best_p)

        if i >= 3:
            c4 = D[i - 3, j0 - 1 : j1 - 1] + w_3 * (d_row + dist[i - 1, j0:j1] + dist[i - 2, j0:j1])
            m4 = c4 < best_c
            best_c = np.where(m4, c4, best_c)
            best_p = np.where(m4, 4, best_p)

        off5 = max(0, 5 - j0)
        if off5 < L:
            js, je = j0 + off5, j1
            c5 = np.full(L, np.inf)
            c5[off5:] = D[i - 1, js - 5 : je - 5] + w_5 * (dist_cs[i, js + 1 : je + 1] - dist_cs[i, js - 4 : je - 4])
            m5 = c5 < best_c
            best_c = np.where(m5, c5, best_c)
            best_p = np.where(m5, 5, best_p)

        off8 = max(0, 8 - j0)
        if off8 < L:
            js, je = j0 + off8, j1
            c6 = np.full(L, np.inf)
            c6[off8:] = D[i - 1, js - 8 : je - 8] + w_8 * (dist_cs[i, js + 1 : je + 1] - dist_cs[i, js - 7 : je - 7])
            m6 = c6 < best_c
            best_c = np.where(m6, c6, best_c)
            best_p = np.where(m6, 6, best_p)

        D[i, j0:j1] = best_c
        P[i, j0:j1] = best_p

    if end_range is None:
        e0, e1 = max(0, M - 150), M
    else:
        e0 = max(0, min(M - 1, int(end_range[0])))
        e1 = max(e0 + 1, min(M, int(end_range[1])))
    j = e0 + int(np.argmin(D[N - 1, e0:e1]))
    i = N - 1
    path = [(i, j)]
    extreme_steps = 0
    while i > 0:
        st = P[i, j]
        if st in (3, 4, 5, 6):
            extreme_steps += 1
        if st == 0: i, j = i - 1, j - 1
        elif st == 1: i, j = i - 1, j - 2
        elif st == 2: i, j = i - 2, j - 1
        elif st == 3: i, j = i - 1, j - 3
        elif st == 4: i, j = i - 3, j - 1
        elif st == 5: i, j = i - 1, j - 5
        elif st == 6: i, j = i - 1, j - 8
        else: break
        if j < 0: j = 0
        path.append((i, j))
    path.reverse()
    path = np.array(path)
    mean_sim = float(np.mean(sim[path[:, 0], path[:, 1]]))
    max_slope_pct = extreme_steps / max(1, len(path)) * 100.0
    return path, mean_sim, max_slope_pct


def align_piece(piece_dir, movement_index, audio_path, plot_path=None, wf_plot_path=None):
    t_start = time.time()
    mov = load_movement_score(piece_dir, movement_index)
    score_notes = mov["notes"]
    instruments = mov["instruments"]
    tempo_pts = mov["tempo"]
    bars_pts = mov["bars"]
    sec_to_beat, beat_to_sec = make_time_mappers(tempo_pts)
    is_piano = all(inst in ("piano", "harpsichord") for inst in instruments)
    is_organ = all(inst == "organ" for inst in instruments)

    # 1. Decode real audio + extract 5ms multi-band waveform onset envelopes
    sr, x_r, invert_r, lr_corr = load_audio_ffmpeg(audio_path, sr=44100)
    real_dur = len(x_r) / sr
    hop_wf = 0.005  # 5ms (200 fps) raw waveform onset envelopes!
    wf_data = compute_waveform_onsets(x_r, sr, hop_s=hop_wf)
    t_wf, env_wf_db, osf_b, osf_hf, osf_lo = wf_data

    # Pure-Python 60-semitone pitch-gram + chroma + onset impulses from notes.js (20ms)
    hop20 = 0.020
    t_s20, P_s20, C_s20, F_s20, max_score_sec = synthesize_score_features(score_notes, instruments, hop_s=hop20)
    total_beats = sec_to_beat(max_score_sec)

    # 2. Detect exact acoustic music start & end from 5ms waveform envelope!
    for thresh in (-28.0, -34.0):
        act_m = env_wf_db > thresh
        act_run = np.convolve(act_m.astype(np.int32), np.ones(16, dtype=np.int32), mode="same") >= 12
        act_idx = np.where(act_run)[0]
        if len(act_idx):
            break
    t_mus_start = float(t_wf[act_idx[0]]) if len(act_idx) else 0.0
    t_mus_end = float(t_wf[act_idx[-1]]) if len(act_idx) else real_dur

    # Strip trailing live-concert applause (broadband high spectral flatness > 0.22 for >= 1.5s)
    # plus any preceding silence gap so DTW never stretches the final bars into audience clapping.
    tail_win_s = 0.25
    tail_scan_start = max(t_mus_start + 5.0, t_mus_end - max(25.0, 0.25 * (t_mus_end - t_mus_start)))
    if t_mus_end - tail_scan_start >= 3.0:
        step_n = int(round(tail_win_s * sr))
        n_tw = int((t_mus_end - tail_scan_start) / tail_win_s)
        flats = np.zeros(n_tw, dtype=np.float32)
        rdbs = np.zeros(n_tw, dtype=np.float32)
        p90_all = float(np.percentile(np.abs(x_r), 95)) + 1e-9
        win_h = np.hanning(step_n).astype(np.float32)
        f_tw = np.fft.rfftfreq(step_n, 1.0 / sr)
        f_mask = (f_tw >= 200.0) & (f_tw <= 4000.0)
        for ti in range(n_tw):
            i0 = int((tail_scan_start + ti * tail_win_s) * sr)
            seg = x_r[i0 : i0 + step_n]
            if len(seg) < step_n:
                break
            rms = float(np.sqrt(np.mean(seg * seg))) + 1e-9
            rdbs[ti] = 20.0 * np.log10(rms / p90_all + 1e-6)
            ps = (np.abs(np.fft.rfft(seg * win_h))[f_mask] ** 2) + 1e-18
            flats[ti] = float(np.exp(np.mean(np.log(ps))) / np.mean(ps))
        # Walk backwards from end if at least 6 contiguous/near-contiguous windows (1.5s) are applause
        end_i = n_tw - 1
        app_cnt = 0
        j = end_i
        while j >= 0 and (flats[j] > 0.20 or rdbs[j] < -32.0):
            if flats[j] > 0.22 and rdbs[j] >= -34.0:
                app_cnt += 1
            j -= 1
        if app_cnt >= 6 and j >= 0:
            # Land cleanly at the end of the last tonal chord decay (just past window j)
            t_mus_end = min(t_mus_end, tail_scan_start + (j + 2) * tail_win_s)

    # Tight ±0.35s start box prevents skipping bar 1 onto a repeated figure
    s_rng_100 = (max(0, int((t_mus_start - 0.30) / 0.10)), int((t_mus_start + 0.40) / 0.10) + 1)
    e_rng_100 = (max(0, int((t_mus_end - 3.0) / 0.10)), int((t_mus_end + 1.2) / 0.10) + 1)
    s_rng_20 = (max(0, int((t_mus_start - 0.30) / hop20)), int((t_mus_start + 0.40) / hop20) + 1)
    e_rng_20 = (max(0, int((t_mus_end - 3.0) / hop20)), int((t_mus_end + 1.2) / hop20) + 1)

    # Stage 1: Coarse 100ms transposition & fine-tuning scan
    t_r20_0, _, C_r20_0, _, _ = compute_audio_pitch_and_features(x_r, sr, hop_s=hop20, nperseg=4096, tuning_cents=0.0, wf_data=wf_data)
    Cs_100 = C_s20[:, ::5]
    Cr_100 = C_r20_0[:, ::5]

    best_sim, best_shift = -1.0, 0
    for sh in range(12):
        _, ms, _ = dtw_align(Cs_100, np.roll(Cr_100, -sh, axis=0), start_range=s_rng_100, end_range=e_rng_100)
        if ms > best_sim:
            best_sim, best_shift = ms, sh
    shift_signed = best_shift - 12 if best_shift > 6 else best_shift

    best_fine, best_cents = -1.0, 0
    for c_off in (-40, -20, 0, 20, 40):
        _, _, Cr_c, _, _ = compute_audio_pitch_and_features(x_r, sr, hop_s=hop20, nperseg=4096, tuning_cents=c_off)
        _, ms, _ = dtw_align(Cs_100, np.roll(Cr_c[:, ::5], -best_shift, axis=0), start_range=s_rng_100, end_range=e_rng_100)
        if ms > best_fine:
            best_fine, best_cents = ms, c_off

    # Stage 2: 20ms Banded DTW using FULL 60-semitone pitch-gram + 12-bin chroma + waveform onset envelopes!
    t_r20, P_r20, C_r20, F_r20, _ = compute_audio_pitch_and_features(x_r, sr, hop_s=hop20, nperseg=4096, tuning_cents=best_cents, wf_data=wf_data, is_organ=is_organ)
    P_r20_sh, C_r20_sh, F_r20_sh = shift_pitch_features(P_r20, C_r20, F_r20, shift_signed, is_organ=is_organ)

    path_c, _, _ = dtw_align(F_s20[:, ::5], F_r20_sh[:, ::5], start_range=s_rng_100, end_range=e_rng_100)
    tc_s = t_s20[::5][path_c[:, 0]]
    tc_r = t_r20[::5][path_c[:, 1]]
    guide_r20 = np.round(np.interp(t_s20, tc_s, tc_r) / hop20).astype(int)

    band_s = 14.0 if is_organ else 6.0
    path_20, _, max_slope_pct = dtw_align(
        F_s20, F_r20_sh, start_range=s_rng_20, end_range=e_rng_20, guide_j=guide_r20, band=int(round(band_s / hop20))
    )
    ts_p = t_s20[path_20[:, 0]]
    tr_p = t_r20[path_20[:, 1]]

    # Stage 3: 5ms Waveform-Transient + 60-Semitone Pitch-Edge Viterbi Refiner!
    # Also compute a 10ms 60-semitone pitch-gram for crisp pitch step edges
    hop10 = 0.010
    t_r10, P_r10, C_r10, _, _ = compute_audio_pitch_and_features(x_r, sr, hop_s=hop10, nperseg=2048, tuning_cents=best_cents)
    P_r10, C_r10, _ = shift_pitch_features(P_r10, C_r10, np.zeros((N_PITCH + 12, P_r10.shape[1]), dtype=np.float32), shift_signed)
    T10 = len(t_r10)
    Twf = len(t_wf)

    # Convert notes to beat intervals + identify bass threshold
    bn = [(round(sec_to_beat(n[0]), 4), round(sec_to_beat(n[0] + n[2]), 4), int(n[1])) for n in score_notes]
    bass_cutoff = float(np.percentile([x[2] for x in bn], 28))

    # Build 32nd-note (0.125-beat) exact 60-semitone score lookup so post-fermata rest edges (e.g. b=0.625) stay exact
    SUB = 8
    n_q = int(np.ceil(total_beats * SUB)) + SUB
    q_p60 = np.zeros((N_PITCH, n_q), dtype=np.float32)
    q_cnt = np.zeros(n_q, dtype=np.int32)
    for b0, b1, p in bn:
        q0 = max(0, int(round(b0 * SUB)))
        q1 = min(n_q, max(q0 + 1, int(round(b1 * SUB))))
        for off, w in ((0, 1.0), (12, 0.30), (19, 0.15)):
            idx = p + off - MIDI_LO
            if 0 <= idx < N_PITCH:
                q_p60[idx, q0:q1] += w
        q_cnt[q0:q1] += 1

    def score_p60_at(b):
        if b < 0.0 or b >= total_beats:
            return np.zeros(N_PITCH, dtype=np.float32), 0
        qi = int(np.clip(round(b * SUB), 0, n_q - 1))
        c = int(q_cnt[qi])
        if c == 0:
            return np.zeros(N_PITCH, dtype=np.float32), 0
        v = q_p60[:, qi]
        return v / (np.linalg.norm(v) + 1e-8), c

    # Index entering pitches by 0.125-beat slot
    entering_at = {}
    for b0, _, p in bn:
        kb = round(b0 * SUB) / float(SUB)
        entering_at.setdefault(kb, []).append(p)

    bar_beats = set(round(bar[0] * SUB) / float(SUB) for bar in bars_pts)
    raw_starts = sorted(entering_at.keys())
    cand_beats = sorted(set([0.0, round(total_beats * SUB) / float(SUB)] + list(bar_beats) + raw_starts))

    # Keep salient events: bar downbeats, rest edges, bass strikes, pitch contour changes
    events = []
    last_b = -99.0
    for b in cand_beats:
        v_prev, c_prev = score_p60_at(b - 0.06)
        v_next, c_next = score_p60_at(b + 0.06)
        ent = entering_at.get(b, [])
        has_bass = any(p <= bass_cutoff for p in ent)
        is_bar = b in bar_beats
        is_edge = (c_prev == 0 and c_next > 0) or (c_prev > 0 and c_next == 0)
        is_end = (b == 0.0 or b >= total_beats - 0.05)
        p_diff = float(np.linalg.norm(v_next - v_prev)) if (c_prev > 0 and c_next > 0) else 1.0
        min_step = 0.125 if (is_edge or is_bar or is_end) else (0.5 if (has_bass or p_diff > 0.50) else 1.0)
        if b - last_b < min_step and not (is_edge or is_bar or is_end):
            continue
        last_b = b
        if c_prev == 0 and c_next > 0:
            etype = "entry_from_rest"
        elif c_prev > 0 and c_next == 0:
            etype = "cut_to_rest"
        elif p_diff > 0.55:
            etype = "pitch_change"
        elif has_bass or len(ent) >= 2 or (is_piano and len(ent) >= 1):
            etype = "onset_accent"
        else:
            etype = "beat_anchor"
        ent_idx = sorted(set(p - MIDI_LO for p in ent if 0 <= p - MIDI_LO < N_PITCH))
        events.append({
            "beat": b, "etype": etype, "v_prev": v_prev, "c_prev": c_prev,
            "v_next": v_next, "c_next": c_next, "ent_idx": ent_idx,
            "has_bass": has_bass, "n_ent": len(ent), "is_bar": is_bar,
        })

    ev_beats = np.array([e["beat"] for e in events])
    ev_synth_s = np.array([beat_to_sec(b) for b in ev_beats])
    guide_sec = np.interp(ev_synth_s, ts_p, tr_p)
    global_spb = max(0.15, float(guide_sec[-1] - guide_sec[0]) / max(1.0, total_beats))

    # 5ms Viterbi grid: always use exact t_wf / t_r10 sample-accurate timestamps
    # (at 44.1kHz, 5ms hop rounds to 220 samples = 4.9887ms, which otherwise drifts +2.27 ms/sec!).
    actual_hop_wf = float(t_wf[1] - t_wf[0]) if Twf > 1 else hop_wf
    t_wf0 = float(t_wf[0]) if Twf > 0 else 0.0
    actual_hop10 = float(t_r10[1] - t_r10[0]) if T10 > 1 else hop10
    t_r10_0 = float(t_r10[0]) if T10 > 0 else 0.0

    # Prefix sums of 10ms 60-semitone pitch-gram for fast window means
    P_cs = np.concatenate([np.zeros((N_PITCH, 1), dtype=np.float64), np.cumsum(P_r10.astype(np.float64), axis=1)], axis=1)

    def mean_p60(wf_idx_arr, a_ms, b_ms):
        t_cand = t_wf[np.clip(wf_idx_arr, 0, Twf - 1)]
        base10 = np.round((t_cand - t_r10_0) / actual_hop10).astype(int)
        i0 = np.clip(base10 + int(round(a_ms / (actual_hop10 * 1000.0))), 0, T10)
        i1 = np.clip(base10 + int(round(b_ms / (actual_hop10 * 1000.0))), 0, T10)
        w = np.maximum(1, i1 - i0)
        m = (P_cs[:, i1] - P_cs[:, i0]) / w[None, :]
        return m / (np.linalg.norm(m, axis=0, keepdims=True) + 1e-8)

    def peak_wf(arr, idx_arr, lo=-1, hi=1):
        out = np.zeros(len(idx_arr), dtype=np.float64)
        for d in range(lo, hi + 1):
            out = np.maximum(out, arr[np.clip(idx_arr + d, 0, Twf - 1)])
        return out

    # Acoustic weighting: piano leans stronger on crisp HF/broadband waveform strikes; bowed strings/vocal lean stronger on 60-st pitch edges
    w_wf = 1.25 if is_piano else 0.75
    w_pitch = 1.05 if is_piano else 1.45

    # Estimate typical note-entry spacing to prevent Stage 3 from cycle-skipping across fast arpeggios/triplets
    raw_note_dts = np.diff(np.interp([beat_to_sec(b) for b in raw_starts], ts_p, tr_p))
    med_note_dt = float(np.median(raw_note_dts[raw_note_dts > 0.04])) if np.any(raw_note_dts > 0.04) else global_spb

    def run_viterbi_stage3(g_sec, half_w_sec, prior_weight=0.22):
        half_w = int(np.clip(round(half_w_sec / actual_hop_wf), 28, 72))
        offsets = np.arange(-half_w, half_w + 1)
        K_ev, G_ev = len(events), len(offsets)
        g_wf_idx = np.clip(np.round((g_sec - t_wf0) / actual_hop_wf).astype(int), 0, Twf - 36)
        if events[0]["beat"] <= 0.01 and g_sec[0] > t_mus_start + 0.22:
            g_wf_idx[0] = int(np.clip(round((t_mus_start + 0.22 - t_wf0) / actual_hop_wf), 0, Twf - 36))

        sigma_p = max(0.22, min(0.40, half_w_sec * 0.90))
        sc = np.zeros((K_ev, G_ev), dtype=np.float64)
        for k, ev in enumerate(events):
            cand = np.clip(g_wf_idx[k] + offsets, 0, Twf - 34)
            prior = -prior_weight * ((offsets * actual_hop_wf) / sigma_p) ** 2

            wf_b = peak_wf(osf_b, cand, -1, 1)
            wf_hf = peak_wf(osf_hf, cand, -1, 1)
            wf_lo = peak_wf(osf_lo, cand, -1, 2)
            wf_onset = 0.50 * wf_b + 0.50 * wf_hf + (0.45 * wf_lo if ev["has_bass"] else 0.0)

            if ev["etype"] == "entry_from_rest":
                pre_db = np.array([
                    float(np.mean(env_wf_db[max(0, j - 30) : j - 5])) if j >= 6 else -42.0
                    for j in cand
                ])
                post_db = np.array([np.mean(env_wf_db[j + 3 : min(Twf, j + 30)]) for j in cand])
                rise = np.clip((post_db - pre_db) / 14.0, -1.0, 2.5)
                at_edge = -1.0 * np.maximum(0.0, (pre_db - (post_db - 8.0)) / 7.0)
                p_post = ev["v_next"] @ mean_p60(cand, 20, 160)
                if k == 0:
                    mid_note_pen = -2.2 * np.maximum(0.0, (pre_db + 26.0) / 8.0)
                    sc[k] = 2.0 * rise + 1.4 * at_edge + mid_note_pen + 1.35 * p_post + 1.10 * wf_onset + 0.25 * prior
                else:
                    sc[k] = 1.75 * rise + at_edge + 1.15 * p_post + 0.75 * wf_onset + prior

            elif ev["etype"] == "cut_to_rest":
                pre_db = np.array([np.mean(env_wf_db[max(0, j - 30) : max(1, j - 4)]) for j in cand])
                post_db = np.array([np.mean(env_wf_db[j + 6 : min(Twf, j + 34)]) for j in cand])
                drop = np.clip((pre_db - post_db) / 14.0, -1.0, 2.0)
                sc[k] = 1.3 * drop + 0.7 * (ev["v_prev"] @ mean_p60(cand, -150, -20)) + prior

            elif ev["etype"] == "pitch_change":
                mp_pre = mean_p60(cand, -110, -15)
                mp_post = mean_p60(cand, 15, 120)
                edge_c = ((ev["v_prev"] @ mp_pre) - (ev["v_next"] @ mp_pre)) + ((ev["v_next"] @ mp_post) - (ev["v_prev"] @ mp_post))
                ent_jump = np.zeros(G_ev, dtype=np.float64)
                if ev["ent_idx"]:
                    for idx_p in ev["ent_idx"]:
                        ent_jump += mp_post[idx_p] - mp_pre[idx_p]
                    ent_jump /= len(ev["ent_idx"])
                sc[k] = w_pitch * (1.15 * edge_c + 1.10 * ent_jump + 0.45 * ((ev["v_prev"] @ mp_pre) + (ev["v_next"] @ mp_post))) + w_wf * wf_onset + prior

            elif ev["etype"] == "onset_accent":
                mp_pre = mean_p60(cand, -90, -15)
                mp_post = mean_p60(cand, 15, 110)
                ent_jump = np.zeros(G_ev, dtype=np.float64)
                if ev["ent_idx"]:
                    for idx_p in ev["ent_idx"]:
                        ent_jump += mp_post[idx_p] - mp_pre[idx_p]
                    ent_jump /= len(ev["ent_idx"])
                sc[k] = (w_wf * 1.15) * wf_onset + w_pitch * (0.95 * ent_jump + 0.55 * (ev["v_next"] @ mp_post)) + prior

            else:
                sc[k] = (w_wf * 0.65) * wf_onset + 1.2 * prior

        # Responsive ±2-beat local tempo + Cauchy/Huber rubato transition penalty:
        # penalizes small sawtooth jitter cleanly while allowing genuine ritardandi and pauses!
        V = np.full((K_ev, G_ev), -1e12, dtype=np.float64)
        BP = np.zeros((K_ev, G_ev), dtype=np.int32)
        V[0] = sc[0]
        c_huber = 0.36
        for k in range(1, K_ev):
            b_prev, b_cur = events[k - 1]["beat"], events[k]["beat"]
            db = b_cur - b_prev
            raw_dt = max(0.03, g_sec[k] - g_sec[k - 1])
            is_rest = (events[k - 1]["c_next"] == 0) or bool(events[k].get("is_caesura"))
            is_pickup_start = (k == 1 and events[0]["beat"] <= 0.01 and db <= 1.0)
            nom_dt = max(0.03, db * global_spb)
            b_mid = 0.5 * (b_prev + b_cur)
            b_w0 = max(0.0, b_mid - 2.0)
            b_w1 = min(total_beats, b_mid + 2.0)
            if b_w1 - b_w0 >= 0.5:
                t_w0 = float(np.interp(b_w0, ev_beats, g_sec))
                t_w1 = float(np.interp(b_w1, ev_beats, g_sec))
                local_spb = float(np.clip((t_w1 - t_w0) / (b_w1 - b_w0), global_spb * 0.35, global_spb * 2.60))
            else:
                local_spb = global_spb
            smooth_dt = max(0.03, db * local_spb)
            # On percussive keyboards (piano/harpsichord), Stage 2 DTW can wobble on pedaled chords so ±2-beat
            # smoothed tempo is much cleaner; on bowed strings / vocal polyphony, Stage 2's pitch-gram DTW tracks
            # slow expressive swells more accurately, so blend 50/50 with raw_dt.
            is_rubato_jump = (raw_dt > smooth_dt * 1.55) or (raw_dt < smooth_dt * 0.62) or is_rest
            if is_rest:
                exp_dt = raw_dt
            elif is_pickup_start:
                exp_dt = nom_dt
            elif is_rubato_jump:
                exp_dt = 0.65 * raw_dt + 0.35 * smooth_dt
            elif is_piano:
                exp_dt = smooth_dt
            else:
                exp_dt = 0.55 * raw_dt + 0.45 * smooth_dt
            t_prev = t_wf[np.clip(g_wf_idx[k - 1] + offsets, 0, Twf - 1)]
            t_cur = t_wf[np.clip(g_wf_idx[k] + offsets, 0, Twf - 1)]
            dt = t_cur[None, :] - t_prev[:, None]
            min_dt = max(0.020 * db, exp_dt * (0.32 if (is_rubato_jump or is_pickup_start) else 0.50))
            max_dt = max(exp_dt * (2.8 if (is_rubato_jump or is_pickup_start) else 2.15), exp_dt + (0.60 if (is_rubato_jump or is_pickup_start) else 0.32))
            valid = (dt >= min_dt) & (dt <= max_dt)
            ratio = np.clip(dt / max(0.03, exp_dt), 0.28, 3.8)
            w_sm = 0.55 if (is_pickup_start or is_rest) else (1.15 if is_rubato_jump else (2.1 if db <= 1.0 else 1.5))
            lr = np.log(ratio)
            # Cauchy-Huber: quadratic near 0, logarithmic saturation on big musical ritardandi
            trans = np.where(valid, -w_sm * (c_huber ** 2) * np.log1p((lr / c_huber) ** 2), -1e9)
            cand_v = V[k - 1][:, None] + trans
            best_p = np.argmax(cand_v, axis=0)
            V[k] = cand_v[best_p, np.arange(G_ev)] + sc[k]
            BP[k] = best_p

        best_g = np.zeros(K_ev, dtype=np.int32)
        best_g[K_ev - 1] = int(np.argmax(V[K_ev - 1]))
        for k in range(K_ev - 2, -1, -1):
            best_g[k] = BP[k + 1, best_g[k + 1]]
        return t_wf[np.clip(g_wf_idx + offsets[best_g], 0, Twf - 1)]

    # Pre-Stage-3 Unwritten Caesura / Section-Pause Snap:
    # When performers take a genuine silence/breath (>=280ms below -34 dB) between sections with no written rest
    # (e.g. Scherzo Fine || Trio a tempo), Stage 2 DTW can drift into the dead air and place the new section's
    # downbeat >1s early. Detect deep interior silence pockets, verify post-silence pitch match, and snap cleanly.
    bar_beat_set = {round(b[0] * 4) / 4.0 for b in bars_pts}
    sil_mask = env_wf_db <= -34.0
    in_s, s0_i = False, 0
    for fi in range(len(sil_mask)):
        if sil_mask[fi] and not in_s:
            in_s, s0_i = True, fi
        elif (not sil_mask[fi] or fi == len(sil_mask) - 1) and in_s:
            in_s = False
            s1_i = fi if not sil_mask[fi] else fi + 1
            t_s0, t_s1 = float(t_wf[s0_i]), float(t_wf[min(s1_i, Twf - 1)])
            if (t_s1 - t_s0) < 0.28 or t_s0 < guide_sec[0] + 1.0 or t_s1 > guide_sec[-1] - 1.0:
                continue
            cands = [
                k for k in range(1, len(events) - 1)
                if events[k]["c_next"] > 0 and (t_s0 - 0.35) <= guide_sec[k] < (t_s1 - 0.08)
            ]
            if not cands:
                continue
            # Skip if the score already has a written rest spanning this pocket
            if any(events[k - 1]["c_next"] == 0 for k in cands):
                continue
            p_post_sil = mean_p60(np.array([min(s1_i, Twf - 1)]), 20, 260)[:, 0]
            p_pre_sil = mean_p60(np.array([max(0, s0_i - 1)]), -240, -20)[:, 0]
            best_k, best_sc, best_post, best_pre = None, -1e9, 0.0, 0.0
            for k in cands:
                sp = float(events[k]["v_next"] @ p_post_sil)
                sr_pre = float(events[k]["v_next"] @ p_pre_sil)
                bar_bonus = 0.12 if (round(events[k]["beat"] * 4) / 4.0) in bar_beat_set else 0.0
                score_k = sp - 0.55 * sr_pre + bar_bonus
                if score_k > best_sc:
                    best_k, best_sc, best_post, best_pre = k, score_k, sp, sr_pre
            if best_k is not None and best_post >= 0.42 and best_post > best_pre + 0.06:
                events[best_k]["etype"] = "entry_from_rest"
                events[best_k]["is_caesura"] = True
                # Find next well-locked event after the silence so intermediate beats interpolate smoothly
                k_hi = best_k + 1
                while k_hi < len(events) - 1:
                    db_hi = ev_beats[k_hi] - ev_beats[best_k]
                    if guide_sec[k_hi] >= t_s1 + max(0.35, db_hi * global_spb * 0.55):
                        break
                    k_hi += 1
                b_lo, b_hi = ev_beats[best_k], ev_beats[k_hi]
                t_hi = max(t_s1 + 0.15, float(guide_sec[k_hi]))
                for kk in range(best_k, k_hi):
                    frac = (ev_beats[kk] - b_lo) / max(1e-6, b_hi - b_lo)
                    guide_sec[kk] = t_s1 + frac * (t_hi - t_s1)

    # Pass 1: Bounded Stage 3 search window (prevents arpeggio cycle-skipping on WTC1 / Moonlight / Pathetique!)
    half_w_pass1 = float(np.clip(min(0.32, max(0.18, 0.78 * med_note_dt)), 0.18, 0.34))
    snapped_sec = run_viterbi_stage3(guide_sec, half_w_pass1, prior_weight=0.22)

    # Stage 4: Closed-Loop 2D Polyphonic Pitch-Entry Lag Polish!
    # Reuses already-computed 10ms 60-semitone pitch-gram P_r10 to detect & fix any local 200-450ms
    # Stage 2 ritardando/pause pockets (e.g. Chopin transitions, Vivaldi pauses) in 5-second windows.
    idx10 = np.arange(T10)
    pre0, pre1 = np.clip(idx10 - 6, 0, T10), np.clip(idx10 - 1, 0, T10)
    post0, post1 = np.clip(idx10 + 2, 0, T10), np.clip(idx10 + 8, 0, T10)
    pre_m = (P_cs[:, pre1] - P_cs[:, pre0]) / np.maximum(1, pre1 - pre0)[None, :]
    post_m = (P_cs[:, post1] - P_cs[:, post0]) / np.maximum(1, post1 - post0)[None, :]
    A_rise10 = np.maximum(0.0, post_m - pre_m).astype(np.float32)
    A_rise10 = np.maximum(0.0, A_rise10 - 0.50 * np.percentile(A_rise10, 60, axis=0, keepdims=True)).astype(np.float32)

    S_ent10 = np.zeros((N_PITCH, T10), dtype=np.float32)
    kern_r = np.arange(-2, 3)
    kern_w = np.exp(-0.5 * (kern_r / 1.2) ** 2).astype(np.float32)
    for b0, _, p in bn:
        tr = float(np.interp(b0, ev_beats, snapped_sec))
        c0 = int(round((tr - t_r10_0) / actual_hop10))
        if c0 < 0 or c0 >= T10:
            continue
        for off, w in ((0, 1.0), (12, 0.20)):
            pi = p + off - MIDI_LO
            if 0 <= pi < N_PITCH:
                for dr, kw in zip(kern_r, kern_w):
                    jj = c0 + dr
                    if 0 <= jj < T10:
                        S_ent10[pi, jj] += w * kw

    WIN10, STEP10, MLAG10 = 500, 250, 44  # 5.0s window, 2.5s step, ±440ms
    LAGS10 = np.arange(-MLAG10, MLAG10 + 1)
    i_s10 = max(MLAG10, int(round((snapped_sec[0] - t_r10_0) / actual_hop10)))
    i_e10 = min(T10 - MLAG10 - 1, int(round((snapped_sec[-1] - t_r10_0) / actual_hop10)))
    if i_e10 - i_s10 >= WIN10:
        w_centers, w_shifts = [], []
        for ws in range(i_s10, i_e10 - WIN10 + 1, STEP10):
            we = ws + WIN10
            Se = S_ent10[:, ws:we]
            sn = float(np.linalg.norm(Se))
            if sn < 1e-4:
                continue
            cs = np.zeros(len(LAGS10), dtype=np.float64)
            for li, lg in enumerate(LAGS10):
                Ar = A_rise10[:, ws + lg : we + lg]
                cs[li] = float(np.sum(Se * Ar)) / (sn * (float(np.linalg.norm(Ar)) + 1e-8))
            bi = int(np.argmax(cs))
            lift = float(cs[bi] - np.percentile(cs, 25))
            gain = float(cs[bi] - cs[MLAG10])
            lag_s = float(LAGS10[bi] * actual_hop10)
            # Only apply local correction when pitch-entry correlation peak is unambiguous & beats lag=0 clearly
            min_lift = 0.055 if is_piano else 0.080
            min_gain = 0.018 if is_piano else 0.030
            if lift >= min_lift and gain >= min_gain and abs(lag_s) >= 0.045:
                w_shifts.append(lag_s)
            else:
                w_shifts.append(0.0)
            w_centers.append((ws + 0.5 * WIN10) * actual_hop10 + t_r10_0)

        if w_shifts and max(abs(x) for x in w_shifts) >= 0.05:
            # Smooth lag curve slightly and apply monotonically to snapped_sec, then re-snap tightly (±180ms)!
            wc = np.array(w_centers)
            ws_arr = np.array(w_shifts)
            ev_corr = np.interp(snapped_sec, wc, ws_arr, left=ws_arr[0], right=ws_arr[-1])
            guide_refined = snapped_sec + ev_corr
            # Guarantee strictly non-decreasing refined guide before Pass 2 snap
            for k in range(1, len(guide_refined)):
                if guide_refined[k] < guide_refined[k - 1] + 0.02:
                    guide_refined[k] = guide_refined[k - 1] + 0.02
            snapped_sec = run_viterbi_stage3(guide_refined, half_w_sec=0.18, prior_weight=0.30)

    # Measure final beat-level agreement on BOTH 12-bin chroma AND 60-semitone pitch-gram!
    b_eval = np.arange(0.0, total_beats, 1.0)
    s_eval = np.array([beat_to_sec(b) for b in b_eval])
    r_eval = np.interp(b_eval, ev_beats, snapped_sec)
    actual_hop20 = float(t_r20[1] - t_r20[0]) if len(t_r20) > 1 else hop20
    t_r20_0 = float(t_r20[0]) if len(t_r20) > 0 else 0.0
    c_sims, p_sims = [], []
    for ts_e, tr_e in zip(s_eval, r_eval):
        ks = int(np.clip(round(ts_e / hop20), 0, C_s20.shape[1] - 1))
        kr = int(np.clip(round((tr_e - t_r20_0) / actual_hop20), 0, C_r20_sh.shape[1] - 1))
        c_sims.append(float(np.dot(C_s20[:, ks], C_r20_sh[:, kr])))
        p_sims.append(float(np.dot(P_s20[:, ks], P_r20_sh[:, kr])))
    c_sims, p_sims = np.array(c_sims), np.array(p_sims)
    med_sim, p10_sim, p90_sim = float(np.median(c_sims)), float(np.percentile(c_sims, 10)), float(np.percentile(c_sims, 90))
    med_p60 = float(np.median(p_sims))

    # Measure objective waveform-onset alignment accuracy (distance to nearest acoustic onset peak in ±120ms!)
    osf_comb_5ms = 0.50 * osf_b + 0.50 * osf_hf
    pk_idx, _ = signal.find_peaks(osf_comb_5ms, height=0.22, distance=8)  # peaks >=40ms apart
    pk_times = t_wf[pk_idx]
    onset_errs_ms = []
    if len(pk_times) > 5:
        for k, ev in enumerate(events):
            if ev["etype"] in ("entry_from_rest", "pitch_change", "onset_accent"):
                d_near = float(np.min(np.abs(pk_times - snapped_sec[k]))) * 1000.0
                if d_near <= 160.0:
                    onset_errs_ms.append(d_near)
    med_onset_err_ms = float(np.median(onset_errs_ms)) if onset_errs_ms else 0.0
    within_40ms_pct = float(np.mean(np.array(onset_errs_ms) <= 40.0) * 100.0) if onset_errs_ms else 0.0

    # Prune colinear points within 14ms so sync.js stays compact while preserving 5ms attack precision
    pts_all = list(zip(ev_beats, snapped_sec))
    keep = [0]
    i0 = 0
    while i0 < len(pts_all) - 1:
        best_i = i0 + 1
        for i1 in range(i0 + 2, min(len(pts_all), i0 + 12)):
            b0, s0 = pts_all[i0]
            b1, s1 = pts_all[i1]
            max_err = max(
                abs(pts_all[m][1] - (s0 + (s1 - s0) * (pts_all[m][0] - b0) / max(1e-6, b1 - b0)))
                for m in range(i0 + 1, i1)
            )
            if max_err <= 0.014:
                best_i = i1
            else:
                break
        keep.append(best_i)
        i0 = best_i
    compact_pts = [[round(float(pts_all[k][0]), 3), round(float(pts_all[k][1]), 3)] for k in keep]

    c_arr = np.array(compact_pts)
    seg_bpms = 60.0 * np.diff(c_arr[:, 0]) / np.maximum(0.005, np.diff(c_arr[:, 1]))
    med_bpm = float(np.median(seg_bpms)) if len(seg_bpms) else 60.0
    tempo_spikes = int(np.sum((seg_bpms < med_bpm * 0.45) | (seg_bpms > med_bpm * 2.2)))

    active_real_dur = float(snapped_sec[-1] - snapped_sec[0])
    dur_ratio = active_real_dur / max(1.0, max_score_sec)
    is_mono = len(instruments) == 1 and instruments[0] not in ("piano", "harpsichord", "organ")
    med_thresh = 0.78 if is_mono else 0.83
    if med_sim >= med_thresh and p10_sim >= 0.70 and max_slope_pct < 6.0 and tempo_spikes <= 4:
        verdict = "PASS"
    elif med_sim >= (med_thresh - 0.05) and p10_sim >= 0.64 and max_slope_pct < 12.0:
        verdict = "WARN"
    else:
        verdict = "FAIL"

    elapsed = time.time() - t_start
    result = {
        "piece": os.path.basename(piece_dir),
        "movement": movement_index,
        "name": mov["name"],
        "score_sec": round(max_score_sec, 1),
        "real_dur_sec": round(real_dur, 1),
        "active_real_sec": round(active_real_dur, 1),
        "start_sec": round(float(snapped_sec[0]), 2),
        "end_sec": round(float(snapped_sec[-1]), 2),
        "dur_ratio": round(dur_ratio, 2),
        "shift_st": shift_signed,
        "tuning_cents": best_cents,
        "invert_right": invert_r,
        "lr_corr": round(lr_corr, 3),
        "med_sim": round(med_sim, 4),
        "med_p60": round(med_p60, 4),
        "p10_sim": round(p10_sim, 4),
        "p90_sim": round(p90_sim, 4),
        "max_slope_pct": round(max_slope_pct, 2),
        "tempo_spikes": tempo_spikes,
        "med_onset_err_ms": round(med_onset_err_ms, 1),
        "within_40ms_pct": round(within_40ms_pct, 1),
        "anchors": len(compact_pts),
        "elapsed_s": round(elapsed, 1),
        "verdict": verdict,
        "points": compact_pts,
    }

    if plot_path:
        _plot_verification(plot_path, result, t_r10, C_r10, t_wf, env_wf_db, events, snapped_sec, bars_pts, b_eval, c_sims)
    if wf_plot_path:
        _plot_waveform_zoom(wf_plot_path, result, x_r, sr, t_wf, osf_comb_5ms, osf_lo, events, snapped_sec, bars_pts)
    return result


def _plot_verification(plot_path, res, t_r10, C_r10, t_wf, env_wf_db, events, snapped_sec, bars_pts, b_eval, eval_sims):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import matplotlib.gridspec as gridspec

    BG, PANEL, GRID, FG, MUTED = "#0f1417", "#151c20", "#263138", "#e6ecea", "#94a3a0"
    plt.rcParams.update({
        "figure.facecolor": BG, "axes.facecolor": PANEL, "axes.edgecolor": GRID,
        "axes.labelcolor": FG, "text.color": FG, "xtick.color": MUTED, "ytick.color": MUTED,
        "grid.color": GRID, "grid.alpha": 0.45, "font.size": 8.8,
        "axes.titlesize": 10.2, "axes.titleweight": "bold",
    })
    T_end = min(t_r10[-1], res["end_sec"] + 2.0)
    T_start = max(0.0, res["start_sec"] - 1.0)
    span = T_end - T_start
    win = min(28.0, span / 3.0)
    w0, w1, w2 = T_start, T_start + max(0.0, (span - win) * 0.5), max(T_start, T_end - win)
    strips = [
        (f"Opening ({w0:.0f}–{w0+win:.0f}s)", w0, w0 + win),
        (f"Middle ({w1:.0f}–{w1+win:.0f}s)", w1, w1 + win),
        (f"Ending ({w2:.0f}–{w2+win:.0f}s)", w2, w2 + win),
    ]
    bar_beat_map = {round(b[0] * 4) / 4.0: b[1] for b in bars_pts}
    hop10 = 0.010

    fig = plt.figure(figsize=(15.0, 10.5), dpi=145)
    title = (
        f"{res['piece']} (m{res['movement']}: {res['name']}) — [{res['verdict']}] "
        f"chroma={res['med_sim']:.3f} · p60={res['med_p60']:.3f} · onsetErr={res['med_onset_err_ms']:.0f}ms "
        f"({res['within_40ms_pct']:.0f}% ≤40ms) · spikes={res['tempo_spikes']} · {res['elapsed_s']}s"
    )
    fig.suptitle(title, fontsize=12.0, fontweight="bold", y=0.98)
    gs = gridspec.GridSpec(4, 1, height_ratios=[1.1, 1.1, 1.1, 0.75], hspace=0.48, left=0.055, right=0.985, top=0.925, bottom=0.05)

    for idx, (stitle, a, b) in enumerate(strips):
        ax = fig.add_subplot(gs[idx, 0])
        i0, i1 = max(0, int(a / hop10)), min(len(t_r10), int(b / hop10))
        ax.imshow(C_r10[:, i0:i1], origin="lower", aspect="auto", cmap="viridis",
                  extent=[t_r10[i0], t_r10[i1 - 1], 0, 12], vmin=0.05, vmax=0.72)
        m_w = (t_wf >= a) & (t_wf <= b)
        rms_sc = np.clip((env_wf_db[m_w] + 42.0) / 42.0, 0.0, 1.0) * 11.2
        ax.plot(t_wf[m_w], rms_sc, color="#ffffff", lw=0.85, alpha=0.55)
        for k, ev in enumerate(events):
            ts = snapped_sec[k]
            if a <= ts <= b:
                bnum = bar_beat_map.get(round(ev["beat"] * 4) / 4.0)
                if ev["etype"] == "entry_from_rest":
                    ax.axvline(ts, color="#ff6b6b", lw=1.6, alpha=0.95)
                elif bnum is not None:
                    ax.axvline(ts, color="#5cc9b8", lw=1.1, alpha=0.85)
                    ax.text(ts + 0.06, 11.3, f"m.{bnum}", color="#5cc9b8", fontsize=7.2, fontweight="bold", va="top")
                elif ev["etype"] in ("pitch_change", "onset_accent"):
                    ax.axvline(ts, color="#e8a855", lw=0.65, alpha=0.45, ls=":")
        ax.set_yticks([0, 2, 4, 5, 7, 9, 11])
        ax.set_yticklabels(["C", "D", "E", "F", "G", "A", "B"], fontsize=7.5)
        ax.set_xlim(a, b)
        ax.set_title(stitle)

    ax4 = fig.add_subplot(gs[3, 0])
    ax4.plot(b_eval, eval_sims, color="#a493f2", lw=1.2)
    ax4.fill_between(b_eval, 0, eval_sims, color="#a493f2", alpha=0.18)
    ax4.axhline(res["med_sim"], color="#5cc9b8", ls="--", lw=1.0, label=f"Chroma Median = {res['med_sim']:.3f} (P10 = {res['p10_sim']:.3f} · 60-st Pitch = {res['med_p60']:.3f})")
    ax4.set_xlim(0, b_eval[-1])
    ax4.set_ylim(0.3, 1.02)
    ax4.set_xlabel("Score Beat (Full Piece)")
    ax4.set_ylabel("Chroma Sim")
    ax4.set_title("Full-Piece Harmonic Lock Confidence (60-Semitone Pitch-Gram + 5ms Waveform Onset DTW)")
    ax4.grid(True)
    ax4.legend(loc="lower left", facecolor="#1a2328", fontsize=8.2)
    fig.savefig(plot_path, facecolor=BG)
    plt.close(fig)


def _plot_waveform_zoom(wf_plot_path, res, x_r, sr, t_wf, osf_comb, osf_lo, events, snapped_sec, bars_pts):
    """Zoomed 12-second raw waveform + 5ms onset envelope with aligned score attack markers."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import matplotlib.gridspec as gridspec

    BG, PANEL, GRID, FG, MUTED = "#0f1417", "#151c20", "#263138", "#e6ecea", "#94a3a0"
    plt.rcParams.update({
        "figure.facecolor": BG, "axes.facecolor": PANEL, "axes.edgecolor": GRID,
        "axes.labelcolor": FG, "text.color": FG, "xtick.color": MUTED, "ytick.color": MUTED,
        "grid.color": GRID, "grid.alpha": 0.45, "font.size": 8.8,
        "axes.titlesize": 10.2, "axes.titleweight": "bold",
    })
    bar_beat_map = {round(b[0] * 4) / 4.0: b[1] for b in bars_pts}
    t0 = max(0.0, res["start_sec"] - 0.5)
    t1 = min(len(x_r) / sr, t0 + 13.0)
    tm0 = max(t1, (res["start_sec"] + res["end_sec"]) * 0.5 - 6.0)
    tm1 = min(len(x_r) / sr, tm0 + 13.0)

    fig = plt.figure(figsize=(15.0, 6.8), dpi=145)
    fig.suptitle(
        f"{res['piece']} — Raw Waveform & 5ms Onset Envelope Lock (median onset err = {res['med_onset_err_ms']:.0f} ms · {res['within_40ms_pct']:.0f}% within ±40 ms)",
        fontsize=12.5, fontweight="bold", y=0.975,
    )
    gs = gridspec.GridSpec(2, 1, hspace=0.45, left=0.055, right=0.985, top=0.89, bottom=0.08)
    for row, (label, a, b) in enumerate([("Opening 13s — Raw Waveform + Snapped Attacks", t0, t1), ("Mid-Piece 13s — Raw Waveform + Snapped Attacks", tm0, tm1)]):
        ax = fig.add_subplot(gs[row, 0])
        i0, i1 = int(a * sr), min(len(x_r), int(b * sr))
        # Downsample waveform envelope cleanly for plotting (2ms min/max)
        step = max(1, int(0.002 * sr))
        seg = x_r[i0:i1]
        n_b = len(seg) // step
        blk = seg[: n_b * step].reshape(n_b, step)
        tw = a + (np.arange(n_b) + 0.5) * step / sr
        vmax = float(np.percentile(np.abs(seg), 99.5)) + 1e-6
        ax.fill_between(tw, blk.min(axis=1) / vmax, blk.max(axis=1) / vmax, color="#4c7a82", alpha=0.55, label="Real audio waveform")
        mw = (t_wf >= a) & (t_wf <= b)
        ax.plot(t_wf[mw], np.clip(osf_comb[mw], 0, 1.5) * 0.62, color="#e8a855", lw=1.0, alpha=0.85, label="5ms HF+broadband onset env")
        ax.plot(t_wf[mw], -np.clip(osf_lo[mw], 0, 1.5) * 0.50, color="#a493f2", lw=0.9, alpha=0.75, label="5ms bass onset env (inverted)")
        for k, ev in enumerate(events):
            ts = snapped_sec[k]
            if a <= ts <= b:
                bnum = bar_beat_map.get(round(ev["beat"] * 4) / 4.0)
                if bnum is not None:
                    ax.axvline(ts, color="#5cc9b8", lw=1.35, alpha=0.92)
                    ax.text(ts + 0.04, 0.92, f"m.{bnum}", color="#5cc9b8", fontsize=7.8, fontweight="bold", va="top")
                elif ev["etype"] in ("entry_from_rest", "pitch_change", "onset_accent"):
                    ax.axvline(ts, color="#ff7f7f" if ev["has_bass"] else "#ffffff", lw=0.7, alpha=0.45, ls=":")
        ax.set_xlim(a, b)
        ax.set_ylim(-1.05, 1.05)
        ax.set_ylabel("Norm Amp")
        ax.set_title(label)
        if row == 0:
            ax.legend(loc="upper right", fontsize=7.8, facecolor="#1a2328", ncol=3)
        else:
            ax.set_xlabel("Real Audio Time (s)   [teal = bar downbeat · pink dotted = bass attack · white dotted = mid-bar attack]")
    fig.savefig(wf_plot_path, facecolor=BG)
    plt.close(fig)


def convert_to_mp3(src_audio, dst_mp3, invert_right=False, bitrate="160k"):
    ff = find_ffmpeg()
    cmd = [ff, "-y", "-v", "error", "-i", src_audio]
    if invert_right:
        cmd += ["-af", "pan=stereo|c0=c0|c1=-1*c1"]
    cmd += ["-c:a", "libmp3lame", "-b:a", bitrate, "-ar", "44100", "-ac", "2", dst_mp3]
    subprocess.run(cmd, check=True)
    return os.path.getsize(dst_mp3)


def upload_to_s3(local_mp3, s3_key, bucket="lawrencehook-public"):
    dest = f"s3://{bucket}/{s3_key}"
    aws_bin = shutil.which("aws") or "aws.cmd"
    subprocess.run([
        aws_bin, "s3", "cp", local_mp3, dest,
        "--content-type", "audio/mpeg",
        "--cache-control", "public, max-age=31536000, immutable",
    ], check=True)
    return f"https://{bucket}.s3.amazonaws.com/{s3_key}"


def write_sync_js(piece_dir, movement_index, payload):
    sync_path = os.path.join(piece_dir, "sync.js")
    entries = {}
    if os.path.exists(sync_path):
        txt = open(sync_path, "r", encoding="utf-8").read()
        for line in txt.splitlines():
            line = line.strip()
            if line.startswith("score.movements["):
                idx = int(line.split("[", 1)[1].split("]", 1)[0])
                entries[idx] = line
    entries[int(movement_index)] = (
        f"score.movements[{int(movement_index)}].syncedAudio = "
        + json.dumps(payload, separators=(",", ":"))
        + ";"
    )
    out = "\n".join(entries[k] for k in sorted(entries)) + "\n"
    with open(sync_path, "w", encoding="utf-8") as f:
        f.write(out)
    return sync_path, len(out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--piece", required=True)
    ap.add_argument("--movement", type=int, default=0)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--plot", default=None)
    ap.add_argument("--wf-plot", default=None)
    ap.add_argument("--out-json", default=None)
    args = ap.parse_args()

    pdir = os.path.join(REPO_MUSIC, "pieces", args.piece)
    res = align_piece(pdir, args.movement, args.audio, plot_path=args.plot, wf_plot_path=args.wf_plot)
    summary = {k: v for k, v in res.items() if k != "points"}
    print(json.dumps(summary, indent=2))
    if args.out_json:
        with open(args.out_json, "w", encoding="utf-8") as f:
            json.dump(res, f)
