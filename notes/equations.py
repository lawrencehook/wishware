"""LaTeX for the display equations. Run render-equations.py after editing."""
import hashlib
import json

DISPLAY_LATEX = {
    'foundations/sets-maps': (r'f^{-1}(B)=\{x\in X:f(x)\in B\}',),
    'foundations/proof': (r'(P\Rightarrow Q)\iff(\neg Q\Rightarrow\neg P)',),
    'foundations/lean-proofs': (r'\mathit{hp}:P\quad\vdash\quad P\land P',),
    'foundations/lean-quantifiers': (r'\forall y:Y,\ \exists x:X,\ f(x)=y',),
    'foundations/lean-sets': (r'f^{-1}(A\cap B)=f^{-1}(A)\cap f^{-1}(B)',),
    'algebra/polynomials': (r'p(x)=(x-a)q(x)+p(a)',),
    'algebra/rings-fields': (r'F[x]/(p)\text{ is a field}', r'\Longleftrightarrow p\text{ is irreducible}'),
    'linear-algebra/spaces-maps': (r'\dim V=\dim\ker T+\dim\operatorname{im}T',),
    'linear-algebra/linear-systems': (r'Ax=b', r'x=x_0+z,\quad z\in\ker A'),
    'linear-algebra/eigenvalues': (r'Av=\lambda v,\quad v\ne 0', r'A=PDP^{-1}'),
    'linear-algebra/orthogonality': (r'A^{\mathsf T}A\hat{x}=A^{\mathsf T}b', r'A=U\Sigma V^{\mathsf T}'),
    'linear-algebra/conditioning': (r'\kappa_2(A)=\frac{\sigma_{\max}}{\sigma_{\min}}', r'\kappa_2(A^{\mathsf T}A)=\kappa_2(A)^2'),
    'linear-algebra/fitting-a-line': (r'\min_\beta\|y-X\beta\|_2^2',),
    'calculus/limits': (
        r'\forall\varepsilon>0\ \exists\delta>0:',
        r'0<|x-a|<\delta',
        r'\Rightarrow |f(x)-L|<\varepsilon',
    ),
    'calculus/derivatives': (r'f(a+h)=f(a)+f^{\prime}(a)h+o(h)',),
    'calculus/integrals': (r'\int_a^b f(x)\,dx=F(b)-F(a)',),
    'calculus/multivariable': (r'Df(x)[h]=\nabla f(x)\cdot h', r'H_{ij}=\frac{\partial^2 f}{\partial x_i\partial x_j}'),
    'calculus/optimization': (r'x_{k+1}=x_k-\eta\nabla f(x_k)',),
    'probability/conditioning': (r'P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}',),
    'probability/random-variables': (r'\operatorname{Var}(X)=\mathbb{E}[X^2]-\mathbb{E}[X]^2',),
    'probability/limits': (r'\frac{\sqrt n\,(\overline{X}_n-\mu)}{\sigma}\xrightarrow{d}\mathcal{N}(0,1)',),
    'statistics/estimation': (r'\operatorname{MSE}(\hat{\theta})=\operatorname{Var}(\hat{\theta})+\operatorname{Bias}(\hat{\theta})^2',),
    'statistics/inference': (r'\overline X\pm z_{1-\alpha/2}\frac{\sigma}{\sqrt n}',),
    'statistics/regression': (r'y=X\beta+\varepsilon', r'\hat{\beta}=(X^{\mathsf T}X)^{-1}X^{\mathsf T}y'),
    'statistics/from-fitting-to-prediction': (
        r'h_0=\frac{1}{n}+\frac{(x_0-\bar{x})^2}{S_{xx}}',
    ),
    'groups/basics': (r'|G|=[G:H]\,|H|',),
    'groups/quotients': (r'G/\ker\phi\cong\operatorname{im}\phi',),
    'groups/actions': (r'|\operatorname{Orb}(x)|=[G:\operatorname{Stab}(x)]',),
    'representations/basics': (r'\rho:G\to\operatorname{GL}(V)', r'\rho(gh)=\rho(g)\rho(h)'),
    'representations/characters': (r'\langle\chi,\psi\rangle=\frac{1}{|G|}\sum_{g\in G}\chi(g)\overline{\psi(g)}',),
    'representations/tensor-products': (r'\chi_{V\oplus W}=\chi_V+\chi_W', r'\chi_{V\otimes W}=\chi_V\chi_W'),
    'computer-science/data-structures': (r'\text{amortized cost}=\frac{\text{total cost}}{\text{operation count}}',),
    'computer-science/logic-circuits': (r'\neg(P\land Q)\equiv(\neg P\lor\neg Q)',),
    'computer-science/correctness': (r'\{P\}\ C\ \{Q\}',),
    'algorithms/asymptotics': (r'f\in O(g)\iff\exists c>0,\ n_0:', r'0\le f(n)\le cg(n)\quad\forall n\ge n_0'),
    'algorithms/sorting-search': (r'\left\lceil\log_2(n!)\right\rceil=\Omega(n\log n)',),
    'algorithms/graphs': (r'd[v]\gets\min(d[v],d[u]+w(u,v))',),
    'algorithms/dynamic-greedy': (r'D[a]=1+\min_{c\le a} D[a-c]', r'D[0]=0'),
    'computation/regular-languages': (r'L(A)=\{w\in\Sigma^*:\delta^*(q_0,w)\in F\}',),
    'computation/context-free': (r'S\longrightarrow(S)S\mid\varepsilon',),
    'computation/undecidability': (r'A\le_m B\iff\exists\text{ total computable }f:', r'x\in A\iff f(x)\in B'),
    'computation/complexity': (r'A\le_p B,\ B\in\mathrm{P}\ \Rightarrow\ A\in\mathrm{P}',),
    'real-analysis/completeness': (r'\forall\varepsilon>0\ \exists N\ \forall m,n\ge N:', r'|x_m-x_n|<\varepsilon'),
    'real-analysis/compactness': (r'd(Tx,Ty)\le q\,d(x,y)', r'0\le q<1'),
    'real-analysis/function-series': (r'f_n\to f\ \text{uniformly}', r'\Longleftrightarrow\sup_x|f_n(x)-f(x)|\to0'),
    'measure-theory/measurable-spaces': (r'\mu\!\left(\bigcup_n A_n\right)=\sum_n\mu(A_n)',),
    'measure-theory/integration': (r'\|f\|_p=\left(\int |f|^p\,d\mu\right)^{1/p}',),
    'measure-theory/convergence': (r'|f_n|\le g\in L^1,\quad f_n\to f\ \text{a.e.}', r'\Longrightarrow\int f_n\to\int f'),
    'complex-analysis/holomorphic': (r'u_x=v_y,\quad u_y=-v_x',),
    'complex-analysis/contours': (r'f(a)=\frac{1}{2\pi i}\oint_\gamma\frac{f(z)}{z-a}\,dz',),
    'complex-analysis/residues': (r'\oint_\gamma f(z)\,dz=2\pi i\sum_a\operatorname{Res}(f,a)',),
    'topology/spaces': (r'H(x,0)=f(x),\quad H(x,1)=g(x)',),
    'topology/fundamental-group': (r'\pi_1(S^1)\cong\mathbb{Z}', r'\pi_1(S^1\times S^1)\cong\mathbb{Z}^2'),
    'topology/coverings': (r'\pi_1(U\cup V)\cong\pi_1(U)*_{\pi_1(U\cap V)}\pi_1(V)',),
    'knots-braids/knots': (r'\text{knot group}=\pi_1(S^3\setminus K)',),
    'knots-braids/braids': (r'\sigma_i\sigma_{i+1}\sigma_i=\sigma_{i+1}\sigma_i\sigma_{i+1}', r'\sigma_i\sigma_j=\sigma_j\sigma_i\quad(|i-j|\ge2)'),
    'category-theory/categories': (r'(h\circ g)\circ f=h\circ(g\circ f)',),
    'category-theory/functors': (r'G(f)\circ\eta_X=\eta_Y\circ F(f)',),
    'category-theory/universal': (r'\operatorname{Hom}_{\mathcal D}(FX,Y)\cong\operatorname{Hom}_{\mathcal C}(X,UY)',),
    'probability/convergence': (
        r'L^p\Rightarrow\text{probability}\Rightarrow\text{distribution}',
        r'\text{almost surely}\ \Rightarrow\ \text{probability}',
    ),
    'probability/conditional-expectation': (r'\mathbb{E}[\mathbb{E}[X\mid\mathcal G]]=\mathbb{E}[X]',),
}

WORKED_LATEX = {
    'foundations/proof': (r'(2k+1)^2=2(2k^2+2k)+1',),
    'calculus/limits': (
        r'\delta=\min(1,\varepsilon/5)',
        r'|x^2-4|<5\delta\le\varepsilon',
    ),
    'probability/conditioning': (r'\frac{90}{90+495}=\frac{2}{13}\approx15.4\%',),
    'statistics/regression': (
        r'\hat y=\frac{7}{6}+\frac{1}{2}x',
        r'e=\left(-\frac{1}{6},\,\frac{1}{3},\,-\frac{1}{6}\right)',
    ),
    'statistics/from-fitting-to-prediction': (
        r'\hat y_0\pm 1.96\sigma\sqrt{h_0}',
        r'\hat y_0\pm 1.96\sigma\sqrt{1+h_0}',
    ),
    'linear-algebra/fitting-a-line': (
        r'\hat y=2+0.75x+0.08z',
        r'b_w=\frac{0.08}{\varepsilon},\quad b_x=0.75-b_w',
    ),
    'complex-analysis/residues': (
        r'\oint_{\gamma_1} f(z)\,dz=-\pi i',
        r'\oint_{\gamma_3} f(z)\,dz=0',
    ),
}

FORMULA_NOTES = {
    'algebra/rings-fields': 'Here F is a field and p is nonconstant.',
    'calculus/integrals': 'Here F is an antiderivative of f.',
    'linear-algebra/linear-systems': 'The solution-set description assumes a particular solution x₀ exists.',
    'linear-algebra/conditioning': 'These formulas assume A has full column rank.',
    'probability/conditioning': 'Both A and B must have positive probability.',
    'statistics/inference': 'This interval assumes independent normal observations with known σ.',
    'statistics/regression': 'The coefficient formula assumes X has full column rank.',
    'statistics/from-fitting-to-prediction': 'Use h₀ for the mean response and 1 + h₀ for a new response.',
    'groups/basics': 'Here H is a subgroup of a finite group G.',
    'computer-science/correctness': 'If C starts in a state satisfying P and terminates, its final state satisfies Q.',
    'algorithms/sorting-search': 'A lower bound on worst-case comparisons for comparison sorting.',
    'algorithms/dynamic-greedy': 'The minimum ranges over available coin values c with c ≤ a.',
    'real-analysis/completeness': 'The Cauchy criterion for a real sequence.',
    'measure-theory/measurable-spaces': 'The sets Aₙ are measurable and pairwise disjoint.',
    'measure-theory/integration': 'Here 1 ≤ p < ∞.',
    'complex-analysis/holomorphic': 'The Cauchy–Riemann equations for f = u + iv.',
    'complex-analysis/residues': 'Here γ is a positively oriented simple closed contour. Sum over its interior singularities.',
    'category-theory/functors': 'Naturality for a morphism f from X to Y.',
    'category-theory/universal': 'The bijection is natural in X and Y.',
}


def equation_digest():
    source = json.dumps([DISPLAY_LATEX, WORKED_LATEX], sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(source.encode('utf-8')).hexdigest()
