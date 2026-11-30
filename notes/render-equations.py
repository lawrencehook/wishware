#!/usr/bin/env python3
"""Regenerate the checked-in MathML using latex2mathml 3.81.1."""
import json
from pathlib import Path
from xml.etree import ElementTree

from latex2mathml.converter import convert
from equations import DISPLAY_LATEX, WORKED_LATEX, equation_digest


def render(latex):
    mathml = convert(latex, display='block')
    root = ElementTree.fromstring(mathml)
    if '\\' in ''.join(root.itertext()):
        raise ValueError(f'Unconverted LaTeX: {latex}')
    return mathml


def render_set(equations):
    return {key: [render(latex) for latex in lines] for key, lines in equations.items()}


if __name__ == '__main__':
    output = Path(__file__).with_name('mathml.json')
    data = {'source': equation_digest(), 'display': render_set(DISPLAY_LATEX), 'worked': render_set(WORKED_LATEX)}
    output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
