(() => {
    'use strict';

    window.createNotesLessonPlot = (canvas, paint) => {
        const context = typeof CanvasRenderingContext2D === 'undefined' ? null : canvas.getContext('2d');
        if (!context) return () => {};

        function redraw() {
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
            paint(context, width, height);
        }

        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(redraw).observe(canvas);
        else window.addEventListener('resize', redraw);
        new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        return redraw;
    };
})();
