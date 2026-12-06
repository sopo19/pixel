/**
 * Gentle synthesized Web Audio API sound effects for kids.
 * Works completely offline without external audio files.
 */
(function () {
  const STORAGE_KEY = 'pixel_world_sound_enabled';
  let ctx = null;
  let enabled = true;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch (_) {
    enabled = true;
  }
  let lastTickTime = 0;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({
    freq = 440,
    endFreq = null,
    duration = 0.12,
    type = 'sine',
    volume = 0.12,
    delay = 0,
  }) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.PixelAudio = {
    isEnabled() {
      return enabled;
    },

    setEnabled(next) {
      enabled = Boolean(next);
      try {
        localStorage.setItem(STORAGE_KEY, String(enabled));
      } catch (_) {}
      if (enabled) {
        this.click();
      }
    },

    click() {
      playTone({ freq: 520, endFreq: 680, duration: 0.07, type: 'triangle', volume: 0.08 });
    },

    zoom(stepIndex) {
      const base = 330 + stepIndex * 90;
      playTone({ freq: base, endFreq: base * 1.35, duration: 0.14, type: 'sine', volume: 0.11 });
    },

    zoomOut() {
      playTone({ freq: 480, endFreq: 300, duration: 0.13, type: 'sine', volume: 0.09 });
    },

    tick() {
      const now = performance.now();
      if (now - lastTickTime < 45) return;
      lastTickTime = now;
      playTone({ freq: 620, duration: 0.035, type: 'sine', volume: 0.04 });
    },

    paint(pitchOffset = 0) {
      const freq = 420 + (pitchOffset % 6) * 45;
      playTone({ freq, endFreq: freq * 1.15, duration: 0.08, type: 'triangle', volume: 0.09 });
    },

    erase() {
      playTone({ freq: 340, endFreq: 210, duration: 0.09, type: 'sine', volume: 0.08 });
    },

    clear() {
      playTone({ freq: 440, endFreq: 240, duration: 0.18, type: 'triangle', volume: 0.1 });
    },

    success() {
      playTone({ freq: 523.25, duration: 0.12, type: 'triangle', volume: 0.12, delay: 0 });
      playTone({ freq: 659.25, duration: 0.14, type: 'triangle', volume: 0.12, delay: 0.09 });
      playTone({ freq: 783.99, duration: 0.22, type: 'triangle', volume: 0.13, delay: 0.18 });
    },

    hint() {
      playTone({ freq: 330, endFreq: 270, duration: 0.16, type: 'sine', volume: 0.09, delay: 0 });
      playTone({ freq: 270, endFreq: 240, duration: 0.18, type: 'sine', volume: 0.08, delay: 0.12 });
    },

    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone({
          freq: n,
          duration: idx === notes.length - 1 ? 0.42 : 0.14,
          type: 'triangle',
          volume: 0.13,
          delay: idx * 0.11,
        });
      });
    },
  };
})();
