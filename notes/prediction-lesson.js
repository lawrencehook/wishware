(() => {
    'use strict';

    const lesson = document.getElementById('prediction-lesson');
    if (!lesson) return;
    const get = id => lesson.querySelector('#prediction-' + id);
    const size = get('size');
    const noise = get('noise');
    const target = get('target');
    const canvas = lesson.querySelector('canvas');
    const figure = canvas.parentElement;
    const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
    const critical = 1.959963984540054;
    const trueMean = x => 2 + 0.75 * x;
    const grid = Array.from({ length: 65 }, (_, i) => -2 + i / 16);
    const legend = Object.fromEntries(['fit-observed', 'fit-baseline', 'prediction-mean-key', 'prediction-new-key', 'prediction-next-key']
        .map(name => [name, lesson.querySelector('.' + name)]));
    let errors;
    let futureError;
    let sample;
    const redraw = window.createNotesLessonPlot(canvas, draw);

    function normal() {
        const radius = Math.sqrt(-2 * Math.log(1 - Math.random()));
        return radius * Math.cos(2 * Math.PI * Math.random());
    }

    function resample() {
        // Keep these noise draws when sliders move, so the controls can show
        // the effect of changing a setting before drawing a fresh sample.
        errors = Array.from({ length: Number(size.max) }, normal);
        futureError = normal();
        update();
    }

    function update() {
        const n = Number(size.value);
        const sigma = Number(noise.value);
        const x0 = Number(target.value);
        // The training design is evenly spaced from -2 to 2, so its mean is 0.
        const observations = errors.slice(0, n).map((error, i) => {
            const x = -2 + 4 * i / (n - 1);
            return { x, y: trueMean(x) + sigma * error };
        });
        const sxx = observations.reduce((sum, point) => sum + point.x ** 2, 0);
        const intercept = observations.reduce((sum, point) => sum + point.y, 0) / n;
        const slope = observations.reduce((sum, point) => sum + point.x * point.y, 0) / sxx;
        function intervals(x) {
            const fit = intercept + slope * x;
            const leverage = 1 / n + x * x / sxx;
            const meanHalf = critical * sigma * Math.sqrt(leverage);
            const newHalf = critical * sigma * Math.sqrt(1 + leverage);
            return { x, fit, meanHalf, newHalf };
        }

        const next = trueMean(x0) + sigma * futureError;
        const chosen = intervals(x0);
        sample = { observations, next, chosen, curve: grid.map(intervals) };
        get('n').value = String(n);
        get('sigma').value = number.format(sigma);
        get('x').value = number.format(x0);
        const formatInterval = half => '[' + number.format(chosen.fit - half) + ', ' + number.format(chosen.fit + half) + ']';
        get('mean-interval').textContent = formatInterval(chosen.meanHalf);
        get('new-interval').textContent = formatInterval(chosen.newHalf);
        get('mean-width').textContent = number.format(2 * chosen.meanHalf);
        get('new-width').textContent = number.format(2 * chosen.newHalf);
        const meanCovered = Math.abs(trueMean(x0) - chosen.fit) <= chosen.meanHalf;
        const covered = Math.abs(next - chosen.fit) <= chosen.newHalf;
        get('outcome').textContent = 'At x₀ = ' + number.format(x0) + ', the true mean is ' + number.format(trueMean(x0))
            + ' and falls ' + (meanCovered ? 'inside' : 'outside') + ' the confidence interval. The new response is '
            + number.format(next) + ' and falls ' + (covered ? 'inside' : 'outside') + ' the prediction interval.';
        redraw();
    }

    function draw(context, width, height) {
        if (!sample) return;
        const { observations, next, chosen, curve } = sample;
        const allY = [next, ...observations.map(point => point.y),
            ...curve.flatMap(point => [point.fit - point.newHalf, point.fit + point.newHalf])];
        const low = Math.min(-1, Math.floor(Math.min(...allY)));
        const high = Math.max(5, Math.ceil(Math.max(...allY)));
        const left = 37;
        const right = width - 18;
        const top = 20;
        const bottom = height - 31;
        const px = x => left + (x + 2) * (right - left) / 4;
        const py = y => bottom - (y - low) * (bottom - top) / (high - low);
        const color = name => getComputedStyle(legend[name]).color;
        const figureStyle = getComputedStyle(figure);

        context.font = '12px system-ui, sans-serif';
        context.textBaseline = 'middle';
        context.textAlign = 'right';
        context.lineWidth = 1;
        context.strokeStyle = figureStyle.borderTopColor;
        context.fillStyle = figureStyle.color;
        const tickStep = Math.ceil((high - low) / 6);
        for (let tick = low; tick <= high; tick += tickStep) {
            context.beginPath();
            context.moveTo(left, py(tick));
            context.lineTo(right, py(tick));
            context.stroke();
            context.fillText(String(tick), left - 7, py(tick));
        }
        context.textAlign = 'center';
        for (const tick of [-2, -1, 0, 1, 2]) context.fillText(String(tick).replace('-', '−'), px(tick), height - 13);
        context.fillText('x', right + 10, bottom - 6);
        context.fillText('y', left - 7, 7);

        function band(half, name, opacity) {
            context.beginPath();
            context.moveTo(px(curve[0].x), py(curve[0].fit + curve[0][half]));
            for (const point of curve.slice(1)) context.lineTo(px(point.x), py(point.fit + point[half]));
            for (let i = curve.length - 1; i >= 0; i--) {
                const point = curve[i];
                context.lineTo(px(point.x), py(point.fit - point[half]));
            }
            context.closePath();
            context.fillStyle = color(name);
            context.globalAlpha = opacity;
            context.fill();
            context.globalAlpha = 1;
        }

        band('newHalf', 'prediction-new-key', 0.19);
        band('meanHalf', 'prediction-mean-key', 0.34);
        context.strokeStyle = figureStyle.color;
        context.setLineDash([3, 4]);
        context.beginPath();
        context.moveTo(px(chosen.x), top);
        context.lineTo(px(chosen.x), bottom);
        context.stroke();
        context.setLineDash([]);
        context.strokeStyle = color('fit-baseline');
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(px(curve[0].x), py(curve[0].fit));
        context.lineTo(px(curve.at(-1).x), py(curve.at(-1).fit));
        context.stroke();
        context.fillStyle = color('fit-observed');
        for (const point of observations) {
            context.beginPath();
            context.arc(px(point.x), py(point.y), 3, 0, Math.PI * 2);
            context.fill();
        }
        context.fillStyle = color('prediction-next-key');
        context.beginPath();
        context.moveTo(px(chosen.x), py(next) - 5);
        context.lineTo(px(chosen.x) + 5, py(next));
        context.lineTo(px(chosen.x), py(next) + 5);
        context.lineTo(px(chosen.x) - 5, py(next));
        context.closePath();
        context.fill();
    }

    for (const control of [size, noise, target]) control.addEventListener('input', update);
    get('resample').addEventListener('click', resample);
    get('interactive').hidden = false;
    resample();
})();
