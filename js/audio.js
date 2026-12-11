let sharedAudioCtx = null;

function getAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
        try {
            sharedAudioCtx = new AudioCtx();
        } catch (e) {
            return null;
        }
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

export function playPopSound(freq = 520) {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.08);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    } catch (e) { /* ignore */ }
}

const MELODY_NOTES = [
    { freq: 261.63, dur: 0.25 }, { freq: 261.63, dur: 0.25 }, { freq: 293.66, dur: 0.5 },
    { freq: 261.63, dur: 0.5 }, { freq: 349.23, dur: 0.5 }, { freq: 329.63, dur: 0.9 },

    { freq: 261.63, dur: 0.25 }, { freq: 261.63, dur: 0.25 }, { freq: 293.66, dur: 0.5 },
    { freq: 261.63, dur: 0.5 }, { freq: 392.00, dur: 0.5 }, { freq: 349.23, dur: 0.9 },

    { freq: 261.63, dur: 0.25 }, { freq: 261.63, dur: 0.25 }, { freq: 523.25, dur: 0.5 },
    { freq: 440.00, dur: 0.5 }, { freq: 349.23, dur: 0.5 }, { freq: 329.63, dur: 0.5 }, { freq: 293.66, dur: 0.8 },

    { freq: 466.16, dur: 0.25 }, { freq: 466.16, dur: 0.25 }, { freq: 440.00, dur: 0.5 },
    { freq: 349.23, dur: 0.5 }, { freq: 392.00, dur: 0.5 }, { freq: 349.23, dur: 1.0 }
];

export class BirthdayJukebox {
    constructor(onStateChange) {
        this.isPlaying = false;
        this.mode = 'classic'; // 'classic' | '8bit'
        this.activeNodes = [];
        this.timerId = null;
        this.onStateChange = onStateChange;
    }

    setMode(mode) {
        if (this.mode === mode) return;
        this.mode = mode;
        if (this.isPlaying) {
            this.stop();
            this.play();
        } else {
            this.onStateChange(this.isPlaying, this.mode);
        }
    }

    toggle() {
        if (this.isPlaying) {
            this.stop();
        } else {
            this.play();
        }
    }

    play(delaySec = 0.08) {
        const ctx = getAudioContext();
        if (!ctx) return;

        this.stop();
        this.isPlaying = true;
        this.onStateChange(true, this.mode);

        const isArcade = this.mode === '8bit';
        const tempoMult = isArcade ? 0.8 : 1.0;
        const attackSec = isArcade ? 0.01 : 0.02;
        const peakGain = isArcade ? 0.075 : 0.16;
        const startOffset = Math.max(0.02, delaySec);

        let time = ctx.currentTime + startOffset;
        let totalSec = startOffset;

        MELODY_NOTES.forEach(note => {
            const dur = note.dur * tempoMult;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = isArcade ? 'square' : 'triangle';
            osc.frequency.setValueAtTime(note.freq, time);

            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(peakGain, time + attackSec);
            gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(time);
            osc.stop(time + dur + 0.01);
            this.activeNodes.push(osc);

            const step = dur + 0.04;
            time += step;
            totalSec += step;
        });

        this.timerId = setTimeout(() => {
            this.isPlaying = false;
            this.activeNodes = [];
            this.timerId = null;
            this.onStateChange(false, this.mode);
        }, totalSec * 1000);
    }

    stop() {
        if (this.timerId) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        this.activeNodes.forEach(osc => {
            try { osc.stop(); } catch (e) { /* already stopped */ }
        });
        this.activeNodes = [];
        if (this.isPlaying) {
            this.isPlaying = false;
            this.onStateChange(false, this.mode);
        }
    }
}
