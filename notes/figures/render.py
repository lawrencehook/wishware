#!/usr/bin/env python3
"""Regenerate the Notes diagrams with Pillow."""
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
WIDTH, HEIGHT = 640, 380
SCALE = 2
PALETTES = {
    'light': ('#ffffff', '#213630', '#72827a', '#08766b', '#a44928', '#e7f4ef', '#f9ede5'),
    'dark': ('#242a27', '#edf4ef', '#9daea5', '#70d8ca', '#ffb48e', '#253f38', '#46352d'),
}


def font(size):
    for path in ('C:/Windows/Fonts/segoeui.ttf', 'DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(path, size * SCALE)
        except OSError:
            pass
    return ImageFont.load_default(size * SCALE)


class Plot:
    def __init__(self, palette):
        background, self.ink, self.axis, self.teal, self.rust, self.band, self.window = palette
        self.image = Image.new('RGB', (WIDTH * SCALE, HEIGHT * SCALE), background)
        self.draw = ImageDraw.Draw(self.image)

    def line(self, points, color, width=2):
        self.draw.line([(x * SCALE, y * SCALE) for x, y in points], fill=color, width=width * SCALE)

    def bounds(self, p, q):
        return tuple(value * SCALE for value in (*p, *q))

    def circle(self, point, radius, color, *, filled=False):
        x, y = point
        rect = self.bounds((x - radius, y - radius), (x + radius, y + radius))
        self.draw.ellipse(rect, fill=color if filled else None, outline=color, width=3 * SCALE)

    def shade(self, p, q, color):
        self.draw.rectangle(self.bounds(p, q), fill=color)

    def label(self, p, text, color=None, anchor='lm', size=24):
        self.draw.text(tuple(v * SCALE for v in p), text, font=font(size), fill=color or self.ink, anchor=anchor)

    def arrow(self, p, q, color, width=3):
        from math import atan2
        angle = atan2(q[1] - p[1], q[0] - p[0])
        tip = 12
        self.line([p, q], color, width)
        for side in (-.6, .6):
            wing = (q[0] - tip * cos(angle + side), q[1] - tip * sin(angle + side))
            self.line([wing, q], color, width)

    def save(self, name, theme):
        self.image.save(ROOT / f'{name}-{theme}.png', optimize=True)


def limit(plot):
    def point(x, y):
        return (88 + (x - 1.4) * 365, 317 - (y - 2) * 65)

    plot.shade(point(1.4, 5), point(2.67, 3), plot.band)
    plot.shade(point(1.8, 6.2), point(2.2, 5), plot.window)
    plot.shade(point(1.8, 3), point(2.2, 2), plot.window)
    for y in (3, 5):
        plot.line([point(1.4, y), point(2.67, y)], plot.axis, 1)
        plot.label((75, point(1.4, y)[1]), str(y), anchor='rm')
    for x in (1.8, 2.2):
        plot.line([point(x, 2), point(x, 6.2)], plot.rust, 1)
        plot.label((point(x, 2)[0], 343), str(x), anchor='mm')
    plot.arrow(point(1.4, 2), point(2.77, 2), plot.axis, 2)
    plot.arrow(point(1.4, 2), point(1.4, 6.45), plot.axis, 2)
    plot.label((605, 317), 'x')
    plot.label((75, point(1.4, 4)[1]), '4', anchor='rm')
    plot.label((point(2, 2)[0], 343), '2', anchor='mm')
    plot.line([point(x / 100, (x / 100) ** 2) for x in range(145, 250)], plot.teal, 4)
    plot.circle(point(2, 4), 5, plot.teal, filled=True)
    plot.label((523, 93), 'y = x²', plot.teal)


def projection(plot):
    def point(x, y):
        return (125 + 112 * x, 289 - 112 * y)

    plot.arrow(point(-.35, 0), point(3.5, 0), plot.axis, 2)
    plot.arrow(point(0, -.35), point(0, 2.28), plot.axis, 2)
    plot.label(point(3.6, 0), 'x')
    plot.label(point(0, 2.43), 'y', anchor='mm')
    plot.line([point(-.33, -.33), point(2.2, 2.2)], plot.teal, 3)
    plot.label(point(2.3, 2.05), 'y = x', plot.teal)
    plot.arrow(point(0, 0), point(2, 0), plot.ink)
    plot.arrow(point(0, 0), point(1, 1), plot.teal)
    plot.arrow(point(1, 1), point(2, 0), plot.rust)
    plot.line([point(1.12, 1.12), point(1.24, 1), point(1.12, .88)], plot.rust)
    plot.label(point(.95, 1.28), 'p = (1, 1)', plot.teal, 'mm')
    plot.label(point(2.09, -.23), 'b = (2, 0)', plot.ink)
    plot.label(point(1.63, .80), 'b − p', plot.rust)


def regression(plot):
    def point(x, y):
        return (132 + 167 * x, 309 - 112 * (y - .7))

    plot.arrow(point(-.24, .7), point(2.68, .7), plot.axis, 2)
    plot.arrow(point(-.24, .7), point(-.24, 2.8), plot.axis, 2)
    plot.label(point(2.75, .7), 'x')
    plot.label(point(-.24, 2.97), 'y', anchor='mm')
    for x in (0, 1, 2):
        plot.line([point(x, .66), point(x, .74)], plot.axis)
        plot.label(point(x, .47), str(x), anchor='mm')
    for y in (1, 2):
        plot.line([point(-.28, y), point(-.20, y)], plot.axis)
        plot.label(point(-.35, y), str(y), anchor='rm')
    fitted = lambda x: 7 / 6 + x / 2
    plot.line([point(-.2, fitted(-.2)), point(2.55, fitted(2.55))], plot.teal, 3)
    for x, y in ((0, 1), (1, 2), (2, 2)):
        plot.line([point(x, fitted(x)), point(x, y)], plot.rust, 4)
        plot.circle(point(x, y), 5, plot.ink, filled=True)
    plot.label((340, 71), 'fitted line', plot.teal)


def residues(plot):
    center = (288, 187)
    plot.arrow((70, 187), (566, 187), plot.axis, 2)
    plot.arrow((288, 355), (288, 21), plot.axis, 2)
    plot.label((577, 187), 'Re')
    plot.label((301, 25), 'Im')
    plot.circle(center, 144, plot.teal)
    plot.circle(center, 48, plot.rust)
    plot.label((434, 67), 'r = 3', plot.teal)
    plot.label((342, 137), 'r = 1', plot.rust)
    for radius, color in ((144, plot.teal), (48, plot.rust)):
        angle = .73 * pi
        p = (center[0] + radius * cos(angle - .15), center[1] - radius * sin(angle - .15))
        q = (center[0] + radius * cos(angle), center[1] - radius * sin(angle))
        plot.arrow(p, q, color)
    for x, label in ((288, '0'), (384, '2')):
        plot.circle((x, 187), 6, plot.ink, filled=True)
        plot.label((x + 10, 208), label)


if __name__ == '__main__':
    for theme, palette in PALETTES.items():
        for render in (limit, projection, regression, residues):
            plot = Plot(palette)
            render(plot)
            plot.save(render.__name__, theme)
