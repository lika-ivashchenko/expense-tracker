const categoryColors = {
    food: '#e07a1f',
    transport: '#2a7de1',
    entertainment: '#b04fd0',
    health: '#1fa38a',
    shopping: '#d6457f',
    housing: '#6b7a8f',
    other: '#8a8a8a'
};

const ANIMATION_MS = 800;
const START_ANGLE = -Math.PI / 2;
const FULL_CIRCLE = Math.PI * 2;
const HOVER_SHIFT = 8;

function createPieChart(canvas, onHover) {
    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.min(cx, cy) - HOVER_SHIFT - 4;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

    let slices = [];
    let total = 0;
    let progress = 1;
    let hovered = -1;
    let frameId = 0;

    // Один кадр: очищення полотна й перемалювання секторів за поточним progress
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let start = START_ANGLE;

        slices.forEach((slice, i) => {
            const sweep = (slice.sum / total) * FULL_CIRCLE * progress;
            const mid = start + sweep / 2;
            const shift = i === hovered ? HOVER_SHIFT : 0;
            const x = cx + Math.cos(mid) * shift;
            const y = cy + Math.sin(mid) * shift;

            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.arc(x, y, radius, start, start + sweep);
            ctx.closePath();
            ctx.fillStyle = slice.color;
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();

            start += sweep;
        });
    }

    // Цикл анімації: зупиняється сам, коли progress досягає 1
    function play() {
        cancelAnimationFrame(frameId);

        if (reducedMotion.matches) {
            progress = 1;
            draw();
            return;
        }

        const startTime = performance.now();
        const tick = (now) => {
            const t = Math.min(Math.max((now - startTime) / ANIMATION_MS, 0), 1);
            progress = 1 - (1 - t) ** 3;
            draw();
            if (t < 1) frameId = requestAnimationFrame(tick);
        };
        frameId = requestAnimationFrame(tick);
    }

    function sliceAt(event) {
        const rect = canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * (canvas.width / rect.width) - cx;
        const y = (event.clientY - rect.top) * (canvas.height / rect.height) - cy;
        if (Math.hypot(x, y) > radius) return -1;

        const angle = (Math.atan2(y, x) - START_ANGLE + FULL_CIRCLE) % FULL_CIRCLE;
        let end = 0;
        return slices.findIndex(slice => (end += (slice.sum / total) * FULL_CIRCLE) > angle);
    }

    function setHovered(index) {
        if (index === hovered) return;
        hovered = index;
        draw();
        onHover(index >= 0 ? { ...slices[index], percent: (slices[index].sum / total) * 100 } : null);
    }

    function setData(next) {
        slices = next;
        total = next.reduce((sum, slice) => sum + slice.sum, 0);
        hovered = -1;
        onHover(null);
        play();
    }

    const onMove = (event) => {
        if (progress === 1) setHovered(sliceAt(event));
    };
    const onLeave = () => setHovered(-1);

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    return {
        setData,
        replay: () => setData(slices),
        destroy() {
            cancelAnimationFrame(frameId);
            canvas.removeEventListener('pointermove', onMove);
            canvas.removeEventListener('pointerleave', onLeave);
        }
    };
}
