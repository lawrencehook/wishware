"""The interactive fitting lesson and its readable static dataset."""

FITTING_TOPIC = 'linear-algebra/fitting-a-line'

OBSERVATIONS = (
    (-2, '0.58', 1),
    (-1, '1.09', -2),
    (0, '2.16', 2),
    (1, '2.59', -2),
    (2, '3.58', 1),
)


def fitting_lesson():
    rows = ''.join(
        f'<tr><th scope="row">{x}</th><td>{y}</td><td>{z}</td><td hidden></td><td hidden></td></tr>'
        for x, y, z in OBSERVATIONS
    )
    return f'''<section id="fitting-lesson" class="content-section fit-lesson">
<h2>Fit the same five observations</h2>
<p>The single-predictor fit gives a straight line. Add a second predictor w = x + εz and lower ε to see what happens when two columns of the design matrix nearly agree.</p>
<div id="fit-interactive" hidden>
<fieldset class="fit-controls"><legend>Fit controls</legend>
<label class="fit-toggle"><input id="fit-duplicate" type="checkbox"> Add a nearly duplicate predictor</label>
<div class="fit-control"><label for="fit-separation">Predictor separation</label><output id="fit-epsilon" for="fit-separation"></output>
<input id="fit-separation" type="range" min="-4" max="0" step="0.25" value="-1" disabled></div>
<div class="fit-control"><label for="fit-steps">Gradient descent steps</label><output id="fit-iterations" for="fit-steps"></output>
<input id="fit-steps" type="range" min="0" max="200" value="1"></div>
</fieldset>
<figure class="fit-figure"><canvas role="img" aria-label="Observed values, the one-predictor fitted line, QR fitted values, and gradient descent values. The table below lists the values."></canvas>
<figcaption><ul class="fit-legend"><li class="fit-observed">Observations</li><li class="fit-baseline">One-predictor line</li><li class="fit-qr" hidden>Two-predictor QR</li><li class="fit-gradient">Gradient descent</li></ul></figcaption></figure>
<dl class="fit-metrics">
<div><dt>QR coefficient for x</dt><dd id="fit-beta-x"></dd></div>
<div id="fit-extra-metric" hidden><dt>QR coefficient for w</dt><dd id="fit-beta-w"></dd></div>
<div><dt>Predictor condition number</dt><dd id="fit-condition"></dd></div>
<div><dt>Maximum QR change from the line</dt><dd id="fit-shift"></dd></div>
<div><dt>Gradient descent residual sum of squares</dt><dd id="fit-sse"></dd></div>
</dl>
</div>
<details class="fit-table"><summary>Show the data</summary>
<table data-fit-data><thead><tr><th scope="col">x</th><th scope="col">Observed y</th><th scope="col">z</th><th scope="col" hidden>QR fit</th><th scope="col" hidden>Gradient fit</th></tr></thead>
<tbody>{rows}</tbody></table></details>
</section>'''
