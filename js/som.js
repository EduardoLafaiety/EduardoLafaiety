// Faixa original "Sinal verde". O relógio da Web Audio mantém o ritmo durante a rolagem.
(() => {
  'use strict';

  const step = 60 / 102 / 4;
  const hz = note => 440 * 2 ** ((note - 69) / 12);
  let ctx, master, chip, lead, noise, timer, fadeTimer;
  let active = false, tick = 0, next = 0;

  // Baixo e vozes dos acordes, em notas MIDI.
  const harmony = [
    [42, 57, 61, 64, 68], // F#m9
    [38, 54, 57, 61, 64], // Dmaj9
    [45, 52, 56, 59, 61], // Amaj9
    [40, 56, 59, 64, 66], // Eadd9
    [42, 57, 61, 64, 68],
    [38, 54, 57, 61, 64],
    [35, 54, 57, 61, 62], // Bm9
    [37, 53, 56, 59, 61]  // C#7
  ];
  // [semicolcheia, nota, duração]. A segunda frase responde à primeira.
  const tune = [
    [[0, 73, 3], [4, 68, 1], [6, 69, 3], [10, 66, 4]],
    [[3, 64, 1], [4, 66, 2], [8, 69, 3], [12, 73, 2]],
    [[0, 71, 2], [3, 69, 3], [8, 68, 1], [10, 64, 4]],
    [[2, 66, 3], [6, 68, 1], [8, 71, 4], [14, 68, 1]],
    [[0, 69, 2], [3, 73, 2], [6, 76, 4], [12, 73, 2]],
    [[0, 69, 4], [6, 66, 2], [10, 64, 2], [13, 61, 2]],
    [[0, 62, 3], [4, 66, 1], [6, 69, 2], [10, 73, 2], [13, 71, 2]],
    [[0, 68, 4], [6, 65, 2], [10, 61, 3], [14, 68, 1]]
  ];

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    chip = ctx.createBiquadFilter();
    chip.type = 'lowpass';
    chip.frequency.value = 2450;
    chip.Q.value = 0.4;
    chip.connect(master);

    lead = ctx.createGain();
    lead.connect(chip);
    const echo = ctx.createDelay();
    echo.delayTime.value = step * 3;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    lead.connect(echo).connect(wet).connect(chip);
    wet.connect(echo);

    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  function play(source, bus, time, duration, volume, attack, sustain) {
    const env = ctx.createGain();
    const gain = env.gain;
    gain.setValueAtTime(0, time);
    gain.linearRampToValueAtTime(volume, time + attack);
    gain.exponentialRampToValueAtTime(volume * sustain, time + duration * 0.78);
    gain.exponentialRampToValueAtTime(0.00001, time + duration);
    source.connect(env).connect(bus);
    source.start(time);
    source.stop(time + duration + 0.005);
  }

  function note(key, time, duration, volume, shape = 'square', bus = chip, endKey) {
    const osc = ctx.createOscillator();
    osc.type = shape;
    osc.frequency.value = hz(key);
    if (endKey != null) {
      osc.frequency.setValueAtTime(hz(key), time);
      osc.frequency.exponentialRampToValueAtTime(hz(endKey), time + duration * 0.65);
    }
    play(osc, bus, time, duration, volume, 0.006, 0.44);
  }

  function percussion(time, snare) {
    const hit = ctx.createBufferSource();
    hit.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = snare ? 1350 : 6600;
    filter.connect(master);
    play(hit, filter, time, snare ? 0.16 : 0.07, snare ? 0.085 : 0.035, 0.001, 0.02);
    if (snare) note(53, time, 0.097, 0.055, 'triangle', chip, 47);
  }

  function sequence(i, time) {
    const beat = i % 16;
    const bar = Math.floor(i / 16);
    const part = Math.floor(bar / 8);
    const phrase = bar % 8;
    const [root, ...chord] = harmony[phrase];
    const bridge = part === 2 && phrase < 4;
    if (beat % 2) time += 0.016;

    if ([0, 6, 10].includes(beat)) {
      chord.forEach((key, j) => {
        note(key, time + j * 0.014, step * (beat ? 2.7 : 5), 0.021, 'triangle');
      });
    }
    if ([0, 3, 6, 8, 11, 14].includes(beat)) {
      const key = root + (beat === 3 || beat === 11 ? 12 : beat === 6 ? 7 : 0);
      const length = step * (beat % 8 === 0 ? 2.6 : 1.5);
      note(key, time, length, 0.155, 'triangle');
      note(key + 12, time, length, 0.022);
    }
    if (bridge) {
      note(chord[[0, 1, 3, 2][beat % 4]] + 12, time, step, 0.023, 'square', lead);
    } else {
      for (const [start, key, length] of tune[phrase]) {
        if (beat !== start) continue;
        note(key, time, step * length, 0.048, 'square', lead);
        if (part === 1 || part === 3) {
          note(key + 12, time, step * length, 0.021, 'triangle', lead);
        }
      }
    }
    if (beat === 0 || beat === 8 || (!bridge && beat === (bar % 2 ? 11 : 6))) {
      note(51, time, 0.19, 0.17, 'sine', master, 29);
    }
    if (beat === 4 || beat === 12) percussion(time, true);
    if (beat % 4 === 2 || (part === 3 && beat === 15)) percussion(time, false);
  }

  function schedule() {
    const now = ctx.currentTime;
    if (next < now) next = now + 0.025;
    while (next < now + 0.16) {
      sequence(tick, next);
      tick = (tick + 1) % (32 * 16);
      next += step;
    }
  }

  function sync() {
    if (!ctx) return;
    clearInterval(timer);
    clearTimeout(fadeTimer);
    const audible = active && !document.hidden;
    master.gain.setTargetAtTime(audible ? 0.52 : 0, ctx.currentTime, 0.022);
    if (audible) {
      ctx.resume().catch(() => {});
      schedule();
      timer = setInterval(schedule, 45);
    } else if (document.hidden) {
      ctx.suspend().catch(() => {});
    } else {
      fadeTimer = setTimeout(() => ctx.suspend().catch(() => {}), 135);
    }
  }

  document.addEventListener('visibilitychange', sync);
  window.Radio8 = {
    get active() { return active; },
    toggle() {
      try {
        if (!ctx) setup();
        active = !active;
        sync();
      } catch {
        active = false;
      }
      return active;
    },
    fx(event) {
      if (!active || document.hidden) return;
      const time = ctx.currentTime + 0.01;
      if (event === 'horn') {
        [59, 64].forEach(key => note(key, time, 0.19, 0.062));
        return;
      }
      const motif = { select: [76, 81], start: [54, 61, 66], arrive: [69, 73, 76, 81] }[event];
      if (!Array.isArray(motif)) return;
      motif.forEach((key, i) => note(key, time + i * 0.073, 0.14, 0.072, 'square', lead));
    }
  };
})();
