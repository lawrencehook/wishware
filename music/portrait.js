// Shared crisp hairline piano-roll bar renderer for composer pages.
const DARK_PORTRAIT_COLORS = ['#e9ce80', '#7cc7ba', '#d9a8c1', '#9cb2eb', '#e8a17b', '#b5c888', '#d1b2ff'];
const LIGHT_PORTRAIT_COLORS = ['#8f6a14', '#1a7566', '#9e3e6e', '#3655b0', '#b55427', '#4c6e20', '#7044b5'];

function portrait(canvas, data, featured) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !data || !data.parts) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(w * scale), th = Math.round(h * scale);
    if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);

    let lo = Infinity, hi = -Infinity;
    for (const [, ...part] of data.parts) {
        for (const note of part) {
            for (let k = 2; k < note.length; k++) {
                if (note[k] < lo) lo = note[k];
                if (note[k] > hi) hi = note[k];
            }
        }
    }
    if (!Number.isFinite(lo)) return;

    const isLight = document.documentElement.dataset.theme === 'light';
    const palette = isLight ? LIGHT_PORTRAIT_COLORS : DARK_PORTRAIT_COLORS;
    const padX = featured ? 3 : 2;
    const padY = featured ? 5 : 3;
    const innerW = Math.max(1, w - padX * 2);
    const innerH = Math.max(1, h - padY * 2);
    const pitchSpan = Math.max(14, hi - lo);
    const span = Math.max(1, data.span || 1);
    const noteH = featured ? 2.1 : 1.5;

    ctx.globalAlpha = 0.84;
    for (const [color, ...part] of data.parts) {
        ctx.fillStyle = palette[color % palette.length];
        for (const [tick, length, ...pitches] of part) {
            const x = padX + (tick / span) * innerW;
            const nw = Math.max(featured ? 2.4 : 1.6, ((length || 0.25) / span) * innerW);
            for (const pitch of pitches) {
                const normY = 1 - (pitch - lo) / pitchSpan;
                const y = padY + normY * (innerH - noteH);
                ctx.fillRect(x, y, nw, noteH);
            }
        }
    }
    ctx.globalAlpha = 1;
}
