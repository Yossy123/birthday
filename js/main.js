import { BirthdayJukebox, playPopSound } from './audio.js';
import { initScratchCard } from './scratch.js';

const WISH_TEXT =
    'Semoga di usia yang baru ini selalu diberikan kesehatan, rezeki yang lancar, kebahagiaan yang melimpah, dan semua impian serta cita-citanya segera tercapai. Terus jadi pribadi yang keren, seru, dan ceria! 🎉✨';

const CONFETTI_COLORS = ['#FFB84D', '#FF6B8B', '#52D6A4', '#FFF8F0', '#C4A1FF'];

const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function fireConfetti() {
    if (typeof window.confetti !== 'function') return;
    window.confetti({
        particleCount: 90,
        spread: 72,
        origin: { y: 0.62 },
        colors: CONFETTI_COLORS,
        disableForReducedMotion: true
    });
}

function fireMegaConfetti() {
    if (typeof window.confetti !== 'function') return;
    window.confetti({
        particleCount: 70,
        angle: 60,
        spread: 58,
        origin: { x: 0, y: 0.65 },
        colors: CONFETTI_COLORS,
        disableForReducedMotion: true
    });
    window.confetti({
        particleCount: 70,
        angle: 120,
        spread: 58,
        origin: { x: 1, y: 0.65 },
        colors: CONFETTI_COLORS,
        disableForReducedMotion: true
    });
}

// Safe runaway button manager (reparents to body so blur/overflow never clips fixed pos)
const runawayState = new WeakMap();
const activeRunaways = new Set();

function getViewportBox() {
    const vv = window.visualViewport;
    if (vv) {
        return {
            left: vv.offsetLeft,
            top: vv.offsetTop,
            width: vv.width,
            height: vv.height
        };
    }
    return {
        left: 0,
        top: 0,
        width: window.innerWidth,
        height: window.innerHeight
    };
}

function rectsOverlap(a, b) {
    return !(
        a.right <= b.left ||
        a.left >= b.right ||
        a.bottom <= b.top ||
        a.top >= b.bottom
    );
}

function moveButtonSafely(btn, avoidEl) {
    if (!runawayState.has(btn)) {
        const rect = btn.getBoundingClientRect();
        const spacer = document.createElement('span');
        spacer.className = 'runaway-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        spacer.style.width = `${rect.width}px`;
        spacer.style.height = `${rect.height}px`;

        btn.parentNode.replaceChild(spacer, btn);
        document.body.appendChild(btn);
        runawayState.set(btn, { spacer });
        activeRunaways.add(btn);

        btn.classList.add('btn-runaway');
        btn.style.left = `${Math.round(rect.left)}px`;
        btn.style.top = `${Math.round(rect.top)}px`;
        void btn.offsetWidth;
    }

    const vp = getViewportBox();
    const pad = 16;
    const btnWidth = btn.offsetWidth;
    const btnHeight = btn.offsetHeight;
    const minX = vp.left + pad;
    const minY = vp.top + pad;
    const maxX = Math.max(minX, vp.left + vp.width - btnWidth - pad);
    const maxY = Math.max(minY, vp.top + vp.height - btnHeight - pad);

    let avoidRect = null;
    if (avoidEl) {
        const r = avoidEl.getBoundingClientRect();
        avoidRect = {
            left: r.left - 14,
            top: r.top - 14,
            right: r.right + 14,
            bottom: r.bottom + 14
        };
    }

    let bestX = minX;
    let bestY = minY;
    let bestDist = -1;

    for (let i = 0; i < 18; i++) {
        const candX = minX + Math.random() * (maxX - minX);
        const candY = minY + Math.random() * (maxY - minY);
        const candRect = {
            left: candX,
            top: candY,
            right: candX + btnWidth,
            bottom: candY + btnHeight
        };

        if (!avoidRect || !rectsOverlap(candRect, avoidRect)) {
            bestX = candX;
            bestY = candY;
            break;
        }

        const avoidCx = (avoidRect.left + avoidRect.right) / 2;
        const avoidCy = (avoidRect.top + avoidRect.bottom) / 2;
        const candCx = candX + btnWidth / 2;
        const candCy = candY + btnHeight / 2;
        const dist = Math.hypot(candCx - avoidCx, candCy - avoidCy);
        if (dist > bestDist) {
            bestDist = dist;
            bestX = candX;
            bestY = candY;
        }
    }

    btn.style.left = `${Math.round(bestX)}px`;
    btn.style.top = `${Math.round(bestY)}px`;
}

function restoreRunawayButton(btn) {
    const state = runawayState.get(btn);
    if (!state) return;

    activeRunaways.delete(btn);
    runawayState.delete(btn);

    btn.classList.remove('btn-runaway');
    btn.style.left = '';
    btn.style.top = '';
    btn.style.transform = '';

    if (state.spacer.parentNode) {
        state.spacer.parentNode.replaceChild(btn, state.spacer);
    }
}

function clampDetachedButtons() {
    if (activeRunaways.size === 0) return;
    const vp = getViewportBox();
    const pad = 16;

    activeRunaways.forEach((btn) => {
        const minX = vp.left + pad;
        const minY = vp.top + pad;
        const maxX = Math.max(minX, vp.left + vp.width - btn.offsetWidth - pad);
        const maxY = Math.max(minY, vp.top + vp.height - btn.offsetHeight - pad);

        const curLeft = parseFloat(btn.style.left) || minX;
        const curTop = parseFloat(btn.style.top) || minY;

        btn.style.left = `${Math.round(Math.min(maxX, Math.max(minX, curLeft)))}px`;
        btn.style.top = `${Math.round(Math.min(maxY, Math.max(minY, curTop)))}px`;
    });
}

window.addEventListener('resize', clampDetachedButtons);
window.visualViewport?.addEventListener('resize', clampDetachedButtons);

// 1. Typewriter Effect (emoji-safe code point iteration)
let typeTimer = null;
function startTypewriter() {
    const el = document.getElementById('typewriter-text');
    clearInterval(typeTimer);

    if (prefersReducedMotion()) {
        el.textContent = WISH_TEXT;
        el.classList.remove('is-typing');
        return;
    }

    const chars = Array.from(WISH_TEXT);
    el.textContent = '';
    el.classList.add('is-typing');
    let i = 0;

    typeTimer = setInterval(() => {
        el.textContent += chars[i];
        i++;
        if (i >= chars.length) {
            clearInterval(typeTimer);
            typeTimer = null;
            el.classList.remove('is-typing');
        }
    }, 24);
}

// 2. Stage 1: Gatekeeper Prank
const skipBtn = document.getElementById('btn-skip');
const readyBtn = document.getElementById('btn-ready');
const giftBox = document.getElementById('gift-box');
const introSubtitle = document.getElementById('intro-subtitle');

let skipCount = 0;
let lastSkipDodgeAt = 0;
const skipLabels = [
    'Salah pencet woy! 😜',
    'Tetep harus nambah umur!',
    'Tombol ini cuma pajangan 😂',
    'Klik Buka kejutan aja plis 🙏'
];

function dodgeSkipButton() {
    if (skipCount >= skipLabels.length) {
        skipBtn.textContent = 'Oke aku siap!';
        restoreRunawayButton(skipBtn);
        return;
    }
    const now = performance.now();
    if (now - lastSkipDodgeAt < 280) return;
    lastSkipDodgeAt = now;
    skipBtn.textContent = skipLabels[skipCount];
    introSubtitle.textContent = 'Eits, gak bisa kabur dari ulang tahun! 🎂';
    moveButtonSafely(skipBtn, readyBtn);
    const scale = Math.max(0.88, 1 - skipCount * 0.03);
    skipBtn.style.transform = `scale(${scale})`;
    playPopSound(480);
    skipCount++;
}

skipBtn.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && skipCount < skipLabels.length) {
        dodgeSkipButton();
    }
});

skipBtn.addEventListener('click', () => {
    if (performance.now() - lastSkipDodgeAt < 280) return;
    if (skipCount < skipLabels.length) {
        dodgeSkipButton();
    } else {
        enterCelebration();
    }
});

// 3. Jukebox Setup
const PLAY_ICON_SVG = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13l10-6.5z"/>
    </svg>
`;
const PAUSE_ICON_SVG = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="6" y="5" width="4.5" height="14" rx="1.2"/>
        <rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/>
    </svg>
`;

const jukeboxBar = document.getElementById('jukebox-bar');
const playMusicBtn = document.getElementById('btn-play-music');
const modeLabel = document.getElementById('jukebox-mode-label');
const classicModeBtn = document.getElementById('btn-mode-classic');
const eightBitModeBtn = document.getElementById('btn-mode-8bit');

const jukebox = new BirthdayJukebox((playing, mode) => {
    jukeboxBar.classList.toggle('is-playing', playing);
    playMusicBtn.setAttribute('aria-pressed', String(playing));
    playMusicBtn.setAttribute(
        'aria-label',
        playing ? 'Jeda lagu Happy Birthday' : 'Putar lagu Happy Birthday'
    );
    playMusicBtn.innerHTML = `${playing ? PAUSE_ICON_SVG : PLAY_ICON_SVG}<span>${playing ? 'Jeda' : 'Putar'}</span>`;

    const is8Bit = mode === '8bit';
    modeLabel.textContent = is8Bit ? '8-bit chiptune' : 'Classic synth';
    classicModeBtn.classList.toggle('is-active', !is8Bit);
    classicModeBtn.setAttribute('aria-pressed', String(!is8Bit));
    eightBitModeBtn.classList.toggle('is-active', is8Bit);
    eightBitModeBtn.setAttribute('aria-pressed', String(is8Bit));
});

playMusicBtn.addEventListener('click', () => jukebox.toggle());
classicModeBtn.addEventListener('click', () => jukebox.setMode('classic'));
eightBitModeBtn.addEventListener('click', () => jukebox.setMode('8bit'));

// Enter Stage 2 (Celebration Stationery)
let entered = false;
function enterCelebration() {
    if (entered) return;
    entered = true;

    const intro = document.getElementById('intro-screen');
    const dashboard = document.getElementById('dashboard');
    restoreRunawayButton(skipBtn);

    // Unlock and schedule Web Audio synchronously inside user gesture (required on mobile Safari)
    jukebox.play(0.36);

    const delayMs = prefersReducedMotion() ? 0 : 320;
    if (delayMs > 0) {
        intro.classList.add('is-leaving');
    }

    setTimeout(() => {
        intro.hidden = true;
        dashboard.hidden = false;
        window.scrollTo({ top: 0 });
        fireMegaConfetti();
        startTypewriter();
        initScratch();
    }, delayMs);
}

readyBtn.addEventListener('click', enterCelebration);
giftBox.addEventListener('click', enterCelebration);

// 4. Interactive Cake & Mic Candle Blowing
let candlesOut = false;
let stopActiveMic = null;
const cakeStage = document.getElementById('cake-stage');
const cakeEl = document.getElementById('cake-interactive');
const cakeStatus = document.getElementById('cake-status');
const micBlowBtn = document.getElementById('btn-mic-blow');
const micLabel = micBlowBtn.querySelector('span');

function syncCandleState(out) {
    candlesOut = out;
    cakeStage.dataset.candles = out ? 'out' : 'lit';
    document.body.classList.toggle('candles-out', out);
}

function toggleCandles(forceOut = false) {
    if (!candlesOut || forceOut) {
        if (candlesOut) return;
        syncCandleState(true);
        cakeStatus.textContent = 'Yeay! Make a wish dulu ya. Ketuk kue buat nyalain lagi.';
        playPopSound(680);
        fireConfetti();
    } else {
        syncCandleState(false);
        cakeStatus.textContent = 'Lilin nyala lagi! Ketuk kue atau tiup ke mic.';
    }
}

cakeEl.addEventListener('click', () => toggleCandles(false));

micBlowBtn.addEventListener('click', async () => {
    if (stopActiveMic) {
        stopActiveMic();
        if (!candlesOut) {
            cakeStatus.textContent = 'Ketuk kue atau tiup ke mic buat matiin lilin.';
        }
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        cakeStatus.textContent = 'Mic tidak didukung di browser ini — ketuk kuenya aja ya.';
        return;
    }

    try {
        micLabel.textContent = 'Tiup sekarang...';
        micBlowBtn.setAttribute('aria-pressed', 'true');
        cakeStatus.textContent = 'Silakan tiup ke arah mic... (ketuk lagi untuk batal)';

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const mic = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        mic.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        let active = true;
        let rafId = null;

        const cleanup = () => {
            if (!active) return;
            active = false;
            clearTimeout(timeoutId);
            if (rafId) cancelAnimationFrame(rafId);
            stream.getTracks().forEach(t => t.stop());
            ctx.close().catch(() => {});
            stopActiveMic = null;
            micLabel.textContent = 'Tiup lewat mic';
            micBlowBtn.setAttribute('aria-pressed', 'false');
        };

        const timeoutId = setTimeout(() => {
            if (active) {
                cleanup();
                if (!candlesOut) {
                    cakeStatus.textContent = 'Belum ketiup nih, coba ketuk kuenya aja.';
                }
            }
        }, 6000);

        stopActiveMic = cleanup;

        const checkBlow = () => {
            if (!active) return;
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / data.length;
            if (avg > 45) {
                toggleCandles(true);
                cleanup();
                return;
            }
            rafId = requestAnimationFrame(checkBlow);
        };

        checkBlow();
    } catch (err) {
        stopActiveMic = null;
        micLabel.textContent = 'Tiup lewat mic';
        micBlowBtn.setAttribute('aria-pressed', 'false');
        cakeStatus.textContent = 'Izin mic ditolak — ketuk kuenya aja buat tiup lilin.';
    }
});

// 5. Scratch Card (initialized when dashboard becomes visible)
let scratchApi = null;
function initScratch() {
    if (scratchApi) return;
    scratchApi = initScratchCard(
        document.getElementById('scratch-canvas'),
        document.getElementById('scratch-prize'),
        () => {
            playPopSound(720);
            fireConfetti();
        }
    );
    document.getElementById('btn-reset-scratch').addEventListener('click', () => {
        scratchApi.reset();
        playPopSound(520);
    });
}

// 6. Runaway "Traktiran" Prank
const traktirBtn = document.getElementById('btn-traktir');
const doaBtn = document.getElementById('btn-doa');
const jokeStatus = document.getElementById('joke-status');

let traktirDodges = 0;
let lastTraktirDodgeAt = 0;
const traktirMsgs = [
    'Eits, masa ditagih beneran? 🏃‍♂️💨',
    'Tombolnya lagi mode hemat dompet 😅',
    'Wlee, gak kena! Coba lagi dong 😜',
    'Lari terus dari kenyataan 😂',
    'Masih dikejar juga? Salut sih 🤣'
];

function dodgeTraktir() {
    if (traktirDodges >= traktirMsgs.length) return false;
    const now = performance.now();
    if (now - lastTraktirDodgeAt < 280) return false;
    lastTraktirDodgeAt = now;
    jokeStatus.textContent = traktirMsgs[traktirDodges];
    traktirDodges++;
    moveButtonSafely(traktirBtn, doaBtn);
    playPopSound(600);
    return true;
}

traktirBtn.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && traktirDodges < traktirMsgs.length) {
        dodgeTraktir();
    }
});

traktirBtn.addEventListener('click', () => {
    if (performance.now() - lastTraktirDodgeAt < 280) return;
    if (traktirDodges < traktirMsgs.length) {
        dodgeTraktir();
        return;
    }
    restoreRunawayButton(traktirBtn);
    traktirBtn.textContent = 'Fix traktir! 🍜✅';
    jokeStatus.textContent = 'Sah! Screenshot layar ini buat bukti tagih traktiran. 📸';
    fireMegaConfetti();
});

doaBtn.addEventListener('click', () => {
    restoreRunawayButton(traktirBtn);
    jokeStatus.textContent = 'Cieee baik hati! Tapi kalo mau nraktir tetep diterima kok. ✨';
    fireMegaConfetti();
    playPopSound(750);
});

// 7. Hero Buttons & Interactive Edge Balloons
document.getElementById('btn-celebrate').addEventListener('click', () => {
    fireMegaConfetti();
    playPopSound(660);
});

document.getElementById('btn-retype').addEventListener('click', startTypewriter);

const popMessages = ['Dor! 🎈', 'Meletus! ✨', 'Yeay! 🎉', 'HBD! 🎂', 'Lucu kan? 😜'];
document.querySelectorAll('.balloon').forEach((balloon) => {
    balloon.addEventListener('click', (e) => {
        playPopSound(440);
        const toast = document.createElement('div');
        toast.className = 'pop-toast';
        toast.textContent = popMessages[Math.floor(Math.random() * popMessages.length)];

        let x = e.clientX;
        let y = e.clientY;
        if (x === 0 && y === 0) {
            const rect = balloon.getBoundingClientRect();
            x = rect.left + rect.width / 2;
            y = rect.top + rect.height / 2;
        }

        const safeX = Math.min(Math.max(60, x), Math.max(60, window.innerWidth - 60));
        const safeY = Math.min(Math.max(48, y), Math.max(48, window.innerHeight - 48));

        toast.style.left = `${Math.round(safeX)}px`;
        toast.style.top = `${Math.round(safeY)}px`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 850);

        balloon.style.visibility = 'hidden';
        setTimeout(() => {
            balloon.style.visibility = 'visible';
        }, 3500);
    });
});
