const PRIZES = [
    '🍜 Voucher Traktir Bakmi / Boba (S&K: Kalo dompet aman 😂)',
    '🎟️ 1x Tiket Bebas Minta Tolong (Berlaku 24 Jam!)',
    '🌟 Doa Terbaik: Sehat, Kaya Raya, & Bahagia Selalu!',
    '📸 Screenshot Kupon Ini: Tukar dengan 1x Es Krim Gratis!'
];

export function initScratchCard(canvasEl, prizeEl, onReveal) {
    const ctx = canvasEl.getContext('2d');
    let isDrawing = false;
    let revealed = false;
    let totalDistance = 0;
    let lastPoint = null;
    let lastPrizeIndex = -1;
    let lastWidth = 0;

    function pickPrize() {
        let index = Math.floor(Math.random() * PRIZES.length);
        if (PRIZES.length > 1 && index === lastPrizeIndex) {
            index = (index + 1 + Math.floor(Math.random() * (PRIZES.length - 1))) % PRIZES.length;
        }
        lastPrizeIndex = index;
        prizeEl.textContent = PRIZES[index];
    }

    function drawFoil() {
        const container = canvasEl.parentElement || canvasEl;
        const rect = container.getBoundingClientRect();
        const width = Math.max(240, Math.round(rect.width || 300));
        const height = Math.max(140, Math.round(rect.height || 152));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        lastWidth = width;
        canvasEl.width = Math.round(width * dpr);
        canvasEl.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = 'source-over';

        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#E9C98E');
        grad.addColorStop(0.5, '#F6DFB1');
        grad.addColorStop(1, '#CFA059');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Subtle diagonal champagne shimmer bands
        ctx.save();
        ctx.fillStyle = 'rgba(255, 250, 240, 0.22)';
        for (let x = -height; x < width + height; x += 36) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 14, 0);
            ctx.lineTo(x - height * 0.55 + 14, height);
            ctx.lineTo(x - height * 0.55, height);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = '#241712';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Gosok untuk buka kupon', width / 2, height / 2 - 10);

        ctx.fillStyle = 'rgba(36, 23, 18, 0.72)';
        ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Usap pakai jari atau kursor', width / 2, height / 2 + 12);

        revealed = false;
        totalDistance = 0;
        lastPoint = null;
        canvasEl.style.transition = 'none';
        canvasEl.style.opacity = '1';
        canvasEl.style.pointerEvents = 'auto';
        canvasEl.removeAttribute('aria-hidden');
        canvasEl.tabIndex = 0;
    }

    function reveal() {
        if (revealed) return;
        revealed = true;
        isDrawing = false;
        lastPoint = null;
        canvasEl.style.transition = 'opacity 0.45s ease';
        canvasEl.style.opacity = '0';
        canvasEl.style.pointerEvents = 'none';
        canvasEl.setAttribute('aria-hidden', 'true');
        canvasEl.tabIndex = -1;
        if (onReveal) onReveal();
    }

    function scratchAt(clientX, clientY) {
        if (revealed) return;
        const rect = canvasEl.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 44;

        ctx.beginPath();
        if (lastPoint) {
            ctx.moveTo(lastPoint.x, lastPoint.y);
            ctx.lineTo(x, y);
            totalDistance += Math.hypot(x - lastPoint.x, y - lastPoint.y);
        } else {
            ctx.moveTo(x, y);
            ctx.lineTo(x + 0.1, y + 0.1);
            totalDistance += 22;
        }
        ctx.stroke();

        lastPoint = { x, y };

        const threshold = Math.max(360, lastWidth * 1.45);
        if (totalDistance >= threshold) {
            reveal();
        }
    }

    canvasEl.addEventListener('pointerdown', (e) => {
        if (revealed) return;
        isDrawing = true;
        lastPoint = null;
        canvasEl.setPointerCapture?.(e.pointerId);
        scratchAt(e.clientX, e.clientY);
    });

    canvasEl.addEventListener('pointermove', (e) => {
        if (!isDrawing || revealed) return;
        scratchAt(e.clientX, e.clientY);
    });

    const endStroke = () => {
        isDrawing = false;
        lastPoint = null;
    };

    canvasEl.addEventListener('pointerup', endStroke);
    canvasEl.addEventListener('pointercancel', endStroke);
    window.addEventListener('pointerup', endStroke);

    canvasEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            reveal();
        }
    });

    function reset() {
        pickPrize();
        drawFoil();
    }

    pickPrize();
    requestAnimationFrame(drawFoil);

    const observerTarget = canvasEl.parentElement || canvasEl;
    if (typeof window.ResizeObserver === 'function') {
        const ro = new ResizeObserver((entries) => {
            if (revealed) return;
            for (const entry of entries) {
                const nextWidth = Math.round(entry.contentRect.width);
                if (nextWidth > 0 && Math.abs(nextWidth - lastWidth) > 2) {
                    drawFoil();
                }
            }
        });
        ro.observe(observerTarget);
    } else {
        window.addEventListener('resize', () => {
            if (revealed) return;
            const nextWidth = Math.round(observerTarget.getBoundingClientRect().width);
            if (nextWidth > 0 && Math.abs(nextWidth - lastWidth) > 2) {
                drawFoil();
            }
        });
    }

    return { reset, reveal };
}
