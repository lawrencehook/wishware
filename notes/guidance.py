"""Optional reading aids keyed by topic URL."""

FIGURES = {
    'calculus/limits': (
        'limit',
        'The input window and output band',
        'The graph of y = x² passes through (2, 4). Between x = 1.8 and x = 2.2, it stays between y = 3 and y = 5.',
        'For ε = 1, the choice δ = 0.2 keeps the curve in the shaded output band throughout the input window.',
    ),
    'linear-algebra/orthogonality': (
        'projection',
        'The residual meets the line at a right angle',
        'The vector b ends at (2, 0). Its projection p ends at (1, 1) on y = x. The arrow from p to b is perpendicular to that line.',
        'The projection of b onto y = x is p = (1, 1). The residual b − p is perpendicular to the line.',
    ),
    'statistics/regression': (
        'regression',
        'Residuals measure vertical differences',
        'Three data points lie below, above, and below their fitted line in order of increasing x. Vertical segments connect the points to their fitted values.',
        'For the worked example, the residuals at x = 0, 1, and 2 are −1/6, 1/3, and −1/6.',
    ),
    'complex-analysis/residues': (
        'residues',
        'Two contours around the same pair of poles',
        'Two counterclockwise circles are centered at zero. The radius-one circle encloses only the pole at zero. The radius-three circle also encloses the pole at two.',
        'Only the pole at zero contributes on the smaller contour. Both residues contribute and cancel on the larger contour.',
    ),
}

COMPARISONS = {
    'foundations/proof': (
        'Choosing a proof technique',
        ('Technique', 'When it helps', 'First move'),
        [
            ('Direct proof', 'The hypotheses already give useful quantities or identities.', 'Write down what the hypotheses give you.'),
            ('Contrapositive', 'The negated conclusion gives you a more concrete starting point.', 'For P ⇒ Q, assume ¬Q and aim for ¬P.'),
            ('Contradiction', 'A proposed failure would force incompatible conditions.', 'Assume the claim fails and look for an impossibility.'),
            ('Induction', 'The claim is indexed by a natural number and the next case uses an earlier case.', 'Prove the first case, then state exactly what you may assume in the step.'),
        ],
    ),
    'measure-theory/convergence': (
        'Choosing a convergence theorem',
        ('Result', 'What to check', 'What you get'),
        [
            ('Monotone convergence', 'The nonnegative fₙ increase pointwise to f.', '∫fₙ increases to ∫f, possibly ∞.'),
            ('Dominated convergence', 'The fₙ converge almost everywhere and one integrable g bounds every |fₙ|.', '∫|fₙ−f| → 0, so ∫fₙ → ∫f.'),
            ('Fatou’s lemma', 'Every fₙ is nonnegative and measurable.', 'A lower bound: ∫liminf fₙ ≤ liminf ∫fₙ.'),
        ],
    ),
    'probability/convergence': (
        'Comparing modes of convergence',
        ('Mode', 'What to track', 'How to check it'),
        [
            ('Almost surely', 'The path at a fixed outcome ω.', 'The set of outcomes where Xₙ(ω) fails to approach X(ω) has probability zero.'),
            ('In probability', 'The chance of exceeding a fixed error tolerance.', 'For each ε > 0, P(|Xₙ−X| > ε) → 0.'),
            ('In Lᵖ', 'The average size of the pth-power error.', 'For Xₙ, X ∈ Lᵖ, check E|Xₙ−X|ᵖ → 0.'),
            ('In distribution', 'The laws of Xₙ and X.', 'Check their distribution functions at continuity points of the limiting one.'),
        ],
    ),
}

PATH_PRACTICE = {
    'From informal proofs to Lean': {
        'foundations/proof': (1, 'Prove a formula for the sum of the first n integers.'),
        'foundations/lean-proofs': (2, 'Build a nested conjunction from a single assumption.'),
        'foundations/lean-quantifiers': (2, 'Choose a witness to prove surjectivity.'),
        'foundations/lean-induction': (1, 'Explain why Lean accepts the base case.'),
    },
    'From geometry to fitting data': {
        'linear-algebra/spaces-maps': (1, 'Find a kernel basis and use rank–nullity.'),
        'linear-algebra/orthogonality': (1, 'Project a vector onto a line.'),
        'statistics/regression': (2, 'Explain why residuals sum to zero.'),
    },
    'From limits to integration': {
        'real-analysis/completeness': (2, 'Turn convergence into a Cauchy estimate.'),
        'real-analysis/function-series': (1, 'Find where pointwise and uniform convergence diverge.'),
        'measure-theory/integration': (1, 'Find which Lᵖ spaces contain a singular function.'),
        'measure-theory/convergence': (3, 'Choose which theorem lets you pass a limit through an integral.'),
    },
}

PROOF_SKETCHES = {
    'linear-algebra/spaces-maps': {
        'Rank–nullity': [
            'Choose a basis of ker T and extend it to a basis of V. The images of the added vectors span im T because T sends the original kernel basis vectors to zero.',
            'Those images are independent. If a linear combination of the added vectors maps to zero, it lies in the kernel. Express it in the kernel basis and compare coordinates in the extended basis. All the added coefficients must vanish.',
            'The extended basis therefore has dim ker T original vectors and dim im T added vectors.',
        ],
    },
    'groups/quotients': {
        'First isomorphism theorem': [
            'Write K = ker φ. The equality φ(g) = φ(h) holds exactly when φ(h⁻¹g) = e, or equivalently when h⁻¹g ∈ K. This is precisely the condition gK = hK.',
            'So the rule gK ↦ φ(g) is well-defined and injective. It reaches every element of im φ by definition, and φ(gh) = φ(g)φ(h) makes it a homomorphism.',
        ],
    },
    'probability/limits': {
        'Chebyshev inequality': [
            'Write A = {|X−E[X]|≥t}. On A the squared deviation is at least t². Off A the squared deviation is nonnegative.',
            'Taking expectations gives Var(X) ≥ t²P(A). Divide by t² to obtain the bound.',
        ],
    },
    'real-analysis/compactness': {
        'Banach fixed-point theorem': [
            'Contraction gives d(xₖ, xₖ₊₁) ≤ qᵏd(x₀, x₁). To bound the distance from xₙ to any later iterate, sum these distances by the triangle inequality.',
            'The geometric tail is bounded by qⁿd(x₀, x₁)/(1−q). The iterates are Cauchy and completeness supplies a limit. Taking the later iterate to the limit gives the stated error bound.',
            'The map is continuous by contraction, so the limit is a fixed point. If there were two fixed points, their distance would be at most q times itself, forcing it to be zero.',
        ],
    },
    'measure-theory/convergence': {
        'Dominated convergence': [
            'The pointwise limit satisfies |f| ≤ g almost everywhere. Set hₙ = |fₙ−f|. Then 0 ≤ hₙ ≤ 2g and hₙ → 0 almost everywhere.',
            'Apply Fatou’s lemma to 2g−hₙ. The resulting inequality is ∫2g ≤ ∫2g−limsup ∫hₙ. Since ∫2g is finite, this forces ∫hₙ → 0.',
        ],
    },
}

LEAN_EXAMPLES = {
    'foundations/lean-proofs': (
        'lean-proofs.lean',
        'Use one assumption twice',
        [
            'In the first proof, intro hp changes an implication into the goal P ∧ P with hp : P in the context.',
            'And.intro takes two proofs. Supply hp for each, then exact closes the goal. The second proof expresses the same argument directly as a function.',
        ],
    ),
    'foundations/lean-quantifiers': (
        'lean-quantifiers.lean',
        'Prove and disprove surjectivity',
        [
            'For Bool.not, introduce the target y and split into its two possible values. For each target, supply the opposite Boolean and prove the resulting equality by computation.',
            'For Nat.succ, assume surjectivity as h. Applying h to 0 gives a witness x and a proof hx that x.succ = 0. The two sides have different natural-number constructors, so this equality is impossible.',
        ],
    ),
    'foundations/lean-induction': (
        'lean-induction.lean',
        'Appending one entry increases the count by one',
        [
            'The empty-list case computes directly. In the nonempty case, induction gives ih for the tail with the same x.',
            'The change line unfolds the outer part of the computation. Rewriting countEntries (tail ++ [x]) with ih makes the two sides identical.',
        ],
    ),
}

LEAN_READING = {
    'foundations/lean-proofs': [
        ('Propositions and Proofs · Theorem Proving in Lean', 'https://lean-lang.org/theorem_proving_in_lean4/Propositions-and-Proofs/'),
        ('Learn Lean · editors and practice resources', 'https://lean-lang.org/learn/'),
    ],
    'foundations/lean-quantifiers': [
        ('Quantifiers and Equality · Theorem Proving in Lean', 'https://lean-lang.org/theorem_proving_in_lean4/Quantifiers-and-Equality/'),
    ],
    'foundations/lean-induction': [
        ('Inductive Types · Theorem Proving in Lean', 'https://lean-lang.org/theorem_proving_in_lean4/Inductive-Types/'),
        ('Tactics · Theorem Proving in Lean', 'https://lean-lang.org/theorem_proving_in_lean4/Tactics/'),
    ],
}
