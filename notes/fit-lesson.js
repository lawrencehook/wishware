(() => {
    'use strict';

    const lesson = document.getElementById('fitting-lesson');
    if (!lesson) return;
    const interactive = lesson.querySelector('#fit-interactive');
    const duplicate = lesson.querySelector('#fit-duplicate');
    const separation = lesson.querySelector('#fit-separation');
    const steps = lesson.querySelector('#fit-steps');
    const rows = [...lesson.querySelectorAll('[data-fit-data] tbody tr')];
    const data = rows.map(row => [...row.cells].slice(0, 3).map(cell => Number(cell.textContent)));
    const x = data.map(([input]) => input);
    const y = data.map(([, response]) => response);
    const z = data.map(([, , direction]) => direction);
    const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
    const mean = y.reduce((sum, value) => sum + value, 0) / y.length;
    const xx = dot(x, x);
    const zz = dot(z, z);
    const slope = dot(x, y) / xx;
    const zSlope = dot(z, y) / zz;
    const baseline = x.map(value => mean + slope * value);
    const format = new Intl.NumberFormat('en', { maximumFractionDigits: 5 });

    function fit(includeDuplicate, epsilon, iterations) {
        // For these centered, orthogonal x and z, the QR triangular factor has
        // diagonal entries sqrt(xx), epsilon * sqrt(zz), and off-diagonal sqrt(xx).
        const w = includeDuplicate ? x.map((value, i) => value + epsilon * z[i]) : null;
        const betaW = includeDuplicate ? zSlope / epsilon : 0;
        const qr = includeDuplicate ? baseline.map((value, i) => value + zSlope * z[i]) : baseline;
        const extraNorm = epsilon * epsilon * zz;
        const largest = includeDuplicate ? (2 * xx + extraNorm + Math.hypot(extraNorm, 2 * xx)) / 2 : xx;
        // The product of the two eigenvalues is the determinant. Dividing avoids
        // subtracting nearly equal numbers when calculating the small eigenvalue.
        const smallest = includeDuplicate ? xx * extraNorm / largest : xx;
        const stepSize = 0.8 / largest;
        let gradientX = 0;
        let gradientW = 0;
        for (let step = 0; step < iterations; step++) {
            const error = x.map((value, i) => mean + gradientX * value + (w ? gradientW * w[i] : 0) - y[i]);
            gradientX -= stepSize * dot(x, error);
            if (w) gradientW -= stepSize * dot(w, error);
        }
        const gradient = x.map((value, i) => mean + gradientX * value + (w ? gradientW * w[i] : 0));
        const squaredError = gradient.reduce((sum, value, i) => sum + (value - y[i]) ** 2, 0);
        return {
            qr, gradient, betaW, squaredError,
            betaX: slope - betaW,
            condition: Math.sqrt(largest / smallest),
            shift: Math.max(...qr.map((value, i) => Math.abs(value - baseline[i]))),
        };
    }

    const canvas = lesson.querySelector('canvas');
    const figure = canvas.parentElement;
    const context = typeof CanvasRenderingContext2D === 'undefined' ? null : canvas.getContext('2d');
    const legend = Object.fromEntries(['observed', 'baseline', 'qr', 'gradient']
        .map(name => [name, lesson.querySelector('.fit-' + name)]));
    let result;

    function draw() {
        if (!context || !result) return;
        const { width, height } = canvas.getBoundingClientRect();
        if (!width || !height) return;
        const scale = window.devicePixelRatio || 1;
        const backingWidth = Math.round(width * scale);
        const backingHeight = Math.round(height * scale);
        if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
            canvas.width = backingWidth;
            canvas.height = backingHeight;
        }
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, width, height);

        const left = 34;
        const right = width - 18;
        const top = 26;
        const bottom = height - 32;
        const xPixel = value => left + (value - x[0]) * (right - left) / (x.at(-1) - x[0]);
        const yPixel = value => bottom - value * (bottom - top) / 4;
        const color = name => getComputedStyle(legend[name]).color;
        const figureStyle = getComputedStyle(figure);
        context.font = '12px system-ui, sans-serif';
        context.textBaseline = 'middle';
        context.textAlign = 'right';
        context.strokeStyle = figureStyle.borderTopColor;
        context.fillStyle = figureStyle.color;
        context.lineWidth = 1;
        for (let tick = 0; tick <= 4; tick++) {
            context.beginPath();
            context.moveTo(left, yPixel(tick));
            context.lineTo(right, yPixel(tick));
            context.stroke();
            context.fillText(String(tick), left - 8, yPixel(tick));
        }
        context.textAlign = 'center';
        for (const value of x) context.fillText(String(value).replace('-', '−'), xPixel(value), height - 15);
        context.fillText('x', right + 10, bottom - 7);
        context.fillText('y', left - 8, top - 15);

        function trace(values, name, dash = []) {
            context.strokeStyle = color(name);
            context.lineWidth = 2.5;
            context.setLineDash(dash);
            context.beginPath();
            context.moveTo(xPixel(x[0]), yPixel(values[0]));
            for (let i = 1; i < x.length; i++) context.lineTo(xPixel(x[i]), yPixel(values[i]));
            context.stroke();
            context.setLineDash([]);
        }

        if (duplicate.checked) trace(result.qr, 'qr');
        trace(baseline, 'baseline');
        trace(result.gradient, 'gradient', [5, 4]);
        context.fillStyle = color('observed');
        y.forEach((value, i) => {
            context.beginPath();
            context.arc(xPixel(x[i]), yPixel(value), 3.6, 0, 2 * Math.PI);
            context.fill();
        });
    }

    function update() {
        const enabled = duplicate.checked;
        const epsilon = 10 ** Number(separation.value);
        separation.disabled = !enabled;
        lesson.querySelector('#fit-epsilon').value = enabled ? 'ε = ' + format.format(epsilon) : 'Off';
        lesson.querySelector('#fit-iterations').value = steps.value;
        lesson.querySelector('#fit-extra-metric').hidden = !enabled;
        legend.qr.hidden = !enabled;
        result = fit(enabled, epsilon, Number(steps.value));
        for (const [id, value] of [
            ['fit-beta-x', result.betaX], ['fit-beta-w', result.betaW],
            ['fit-condition', result.condition], ['fit-shift', result.shift], ['fit-sse', result.squaredError],
        ]) {
            lesson.querySelector('#' + id).textContent = format.format(value);
        }
        rows.forEach((row, i) => {
            row.cells[3].textContent = format.format(result.qr[i]);
            row.cells[4].textContent = format.format(result.gradient[i]);
        });
        draw();
    }

    for (const cell of lesson.querySelectorAll('[data-fit-data] [hidden]')) cell.hidden = false;
    interactive.hidden = false;
    duplicate.addEventListener('change', update);
    separation.addEventListener('input', update);
    steps.addEventListener('input', update);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(draw).observe(canvas);
    else window.addEventListener('resize', draw);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    update();
})();
