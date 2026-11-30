"""Markup for the regression uncertainty simulator."""

PREDICTION_TOPIC = 'statistics/from-fitting-to-prediction'


def prediction_lesson():
    return '''<section id="prediction-lesson" class="content-section fit-lesson">
<h2>Draw a sample, then predict one response</h2>
<p>Every sample comes from the line 2 + 0.75x with independent normal noise. The simulator supplies the noise standard deviation σ. Move the prediction point to see how much the mean and new-response intervals widen near the edges.</p>
<div id="prediction-interactive" hidden>
<fieldset class="fit-controls prediction-controls"><legend>Simulation controls</legend>
<div class="fit-control"><label for="prediction-size">Sample size</label><output id="prediction-n" for="prediction-size"></output>
<input id="prediction-size" type="range" min="5" max="65" step="5" value="15"></div>
<div class="fit-control"><label for="prediction-noise">Noise σ</label><output id="prediction-sigma" for="prediction-noise"></output>
<input id="prediction-noise" type="range" min="0.1" max="1.5" step="0.05" value="0.4"></div>
<div class="fit-control"><label for="prediction-target">Prediction point x₀</label><output id="prediction-x" for="prediction-target"></output>
<input id="prediction-target" type="range" min="-2" max="2" step="0.1" value="0"></div>
<button id="prediction-resample" type="button">Draw new sample</button>
</fieldset>
<figure class="fit-figure"><canvas role="img" aria-label="A fitted regression line and its pointwise confidence and prediction intervals. The values at the selected point are listed below."></canvas>
<figcaption><ul class="fit-legend"><li class="fit-observed">Sample observations</li><li class="fit-baseline">Fitted line</li><li class="prediction-mean-key">Mean response interval</li><li class="prediction-new-key">New observation interval</li><li class="prediction-next-key">New observation</li></ul></figcaption></figure>
<div class="prediction-intervals">
<div class="prediction-mean"><h3>95% confidence interval for the mean</h3><p id="prediction-mean-interval"></p><p class="prediction-width">Width <span id="prediction-mean-width"></span></p></div>
<div class="prediction-new"><h3>95% prediction interval for a new observation</h3><p id="prediction-new-interval"></p><p class="prediction-width">Width <span id="prediction-new-width"></span></p></div>
</div>
<p id="prediction-outcome" class="prediction-outcome" role="status"></p>
</div>
</section>'''
