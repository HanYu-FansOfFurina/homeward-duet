(() => {
  const { high, low } = window.Echoes;
  const chords = [[48, 55, 64], [46, 53, 62], [43, 50, 58], [48, 55, 63]];
  // Identical footsteps on either side of the bridge. The finale reunites
  // both lines and resolves the seven-note song from the plain.
  const bridge = {
    bars: [[48,55,64],[46,53,62],[45,52,60],[41,48,57],[43,50,59],[48,55,64]],
    upper: [72,76, 77,74,77, 76,72, 69,72,77, 79,74,71, 74,72],
    lower: [62,58, 57,53,58, 60,57, 53,57,60, 59,55,50, 55,60],
  };
  const reunion = {
    bars: [[48,55,64],[46,53,62],[45,52,60],[41,48,57],[43,50,62],[43,50,59],[48,55,64]],
    upper: [72,76, 77,74,77, 76,72, 76,79,81, 79,74, 72,71,74,79, 76,72],
    lower: [62,58, 57,53,58, 60,57, 60,64,65, 62,59, 55,55,59,62, 60,60],
  };
  function forestVoices(chapter, mark) {
    const [beat, action] = chapter.entries[mark];
    const score = chapter.duet ? reunion : bridge;
    const together = action === "chord" || (chapter.duet && beat >= 10.5);
    const lowPart = chapter.mirror || (chapter.duet && action === "interact");
    if (action === "chord") return [76,60];
    return [together || !lowPart ? score.upper[mark] : null, together || lowPart ? score.lower[mark] : null];
  }
  const calm = [
    { harmony: [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 62]], melody: [72, 76, 79, 76, 74, 76, 72, 69] },
    { harmony: [[45, 52, 60], [41, 48, 55], [48, 55, 62], [43, 50, 58]], melody: [62, 58, 67, 65, 62, 64, 60, 58] },
    { harmony: [[45, 52, 62], [46, 53, 62], [43, 50, 59], [45, 52, 60]], melody: [69, 70, 74, 72, 67, 69, 62, 64] },
    { harmony: [[41, 48, 56], [43, 50, 58], [46, 53, 61], [45, 52, 60]], melody: [65, 68, 70, 67, 65, 61, 64, 60] },
    { harmony: [[48, 55, 64], [46, 53, 62], [43, 50, 58], [48, 55, 63]], melody: [72, 76, 74, 70, 67, 74, 60, 72] },
  ];
  const windScore = [
    { chord: [48, 55, 62, 64], line: [[0, 72, 1.4], [2, 76, 0.9], [3, 79, 0.8]] },
    { chord: [46, 53, 60, 62], line: [[0, 77, 1.7], [2.5, 74, 1.2]] },
    { chord: [45, 52, 60, 67], line: [[0.5, 72, 1.2], [2, 69, 0.7], [3.25, 72, 0.7]] },
    { chord: [41, 48, 55, 64], line: [[0, 76, 1.3], [2, 74, 0.7], [3, 72, 0.8]] },
    { chord: [48, 55, 62, 64], line: [[0, 79, 1.6], [2, 81, 0.8], [3, 84, 0.8]] },
    { chord: [46, 53, 60, 62], line: [[0, 82, 1.7], [2, 77, 1.5]] },
    { chord: [43, 50, 57, 62], line: [[0.5, 74, 1.4], [2.25, 77, 0.7], [3.25, 79, 0.7]] },
    { chord: [41, 48, 55, 64], line: [[0, 76, 2], [2.75, 72, 0.9]] },
    { chord: [45, 52, 60, 67], line: [[0, 81, 1], [1.5, 79, 0.8], [3, 76, 0.9]] },
    { chord: [41, 48, 55, 64], line: [[0, 77, 1.6], [2, 76, 1.2]] },
    { chord: [46, 53, 60, 62], line: [[0, 74, 1.5], [2, 70, 1.1]] },
    { chord: [48, 55, 62, 64], line: [[0, 72, 2.4], [3, 67, 0.7]] },
  ];
  // The first four pitches voice the chord. The rest form a four-beat melody.
  const scores = [
    { bpm: 86, lead: "piano", answer: "flute", pattern: [0, 2, 3], rows: windScore },
    { bpm: 72, lead: "glass", answer: "flute", pattern: [0, 1.5, 2, 3.5], rows: [
      [38,45,53,60, 74,77,81,79], [34,41,50,57, 77,74,72], [41,48,57,64, 69,72,76,77], [36,43,52,62, 76,74,67],
      [38,45,53,60, 69,74,77,81], [43,50,58,65, 82,81,79], [34,41,50,60, 77,74,72,69], [36,43,53,62, 67,72,74],
    ] },
    { bpm: 102, lead: "lute", answer: "reed", pattern: [0, 0.75, 1.5, 2.5, 3], rows: [
      [38,45,53,62, 69,70,74,76,77], [39,46,55,62, 75,74,70,67], [38,45,53,60, 65,69,74,72,69], [33,40,52,61, 70,69,64,73],
      [38,45,53,62, 74,77,81,82,81], [43,50,58,65, 79,77,74,70], [39,46,55,62, 67,70,75,74,70], [33,40,52,61, 69,64,69,73],
    ] },
    { bpm: 110, lead: "reed", answer: "piano", pattern: [0, 1, 1.5, 3], rows: [
      [41,48,56,63, 65,68,72,75], [37,44,53,60, 73,72,68], [32,39,51,60, 63,68,72,75], [39,46,55,62, 74,70,67],
      [41,48,56,63, 72,75,77,80], [37,44,53,60, 77,73,72], [34,41,53,61, 70,73,77,68], [36,43,52,58, 67,64,60],
    ] },
    { bpm: 78, lead: "flute", answer: "glass", pattern: [0, 1.5, 2.5, 3], rows: [
      [36,43,52,62, 72,76,79,74], [34,41,50,60, 77,74,72], [33,40,48,55, 69,72,76,79], [29,36,45,55, 76,74,72],
      [36,43,51,58, 72,75,79,74], [34,41,50,60, 77,74,70], [31,38,46,53, 67,70,74,77], [36,43,52,62, 76,74,72],
    ] },
  ];
  const windInstruments = {
    glass: { partials: [1,0.08,0.36,0.05,0.18,0.01,0.07], sustain: 0.33, pan: -0.34 },
    lute: { partials: [1,0.64,0.16,0.25,0.19,0.08,0.04,0.09], sustain: 0.19, pan: -0.18 },
    reed: { partials: [1,0.09,0.39,0.11,0.12,0.03,0.04], sustain: 0.58, pan: 0.17 },
    air: { partials: [1,0.19,0.08,0.04], sustain: 0.85, pan: 0.36 },
    bass: { partials: [1, 0.43, 0.22, 0.09, 0.04], sustain: 0.61, pan: 0 },
    piano: { partials: [1, 0.28, 0.41, 0.16, 0.07, 0.04, 0.08], sustain: 0.28, pan: -0.22 },
    pluck: { partials: [1, 0.54, 0.19, 0.08, 0.15, 0.06], sustain: 0.23, pan: 0.31 },
    flute: { partials: [1, 0.12, 0.24, 0.04, 0.017], sustain: 0.74, pan: 0.22 },
    strings: { partials: [1, 0.61, 0.37, 0.26, 0.14, 0.11, 0.07, 0.05], sustain: 0.77, pan: -0.29 },
    bells: { partials: [1, 0.08, 0.02, 0.61, 0.13, 0.10], sustain: 0.25, pan: 0.11 },
  };
  const drumVoices = {
    snare: { type: "bandpass", hz: 1850, q: 0.72, tail: 0.153 },
    hat: { type: "highpass", hz: 6300, q: 0.72, tail: 0.044 },
    openHat: { type: "highpass", hz: 6900, q: 0.71, tail: 0.17 },
    shaker: { type: "bandpass", hz: 5150, q: 0.7, tail: 0.079 },
    clap: { type: "bandpass", hz: 1280, q: 1.45, tail: 0.119 },
  };
  const chaseScore = [
    { harmony: 0, lead: [72, 76, 79, 74], reply: [79, 84] },
    { harmony: 1, lead: [77, 74, 72, 74], reply: [77, 82] },
    { harmony: 3, lead: [76, 79, 81, 79], reply: [84, 81] },
    { harmony: 6, lead: [74, 77, 79, 77], reply: [82, 86] },
    { harmony: 2, lead: [76, 72, 69, 72], reply: [79, 81] },
    { harmony: 1, lead: [77, 79, 82, 77], reply: [86, 84] },
    { harmony: 0, lead: [79, 76, 84, 72], reply: [88, 84] },
  ];
  const finaleScore = [
    ...chaseScore.slice(0, 6),
    { harmony: 8, lead: [81, 79, 72, 69], reply: [76, 72] },
    { harmony: 9, lead: [69, 72, 77, 79], reply: [77, 84] },
    { harmony: 10, lead: [82, 77, 79, 74], reply: [86, 82] },
    { harmony: 6, lead: [79, 82, 86, 84], reply: [86, 89] },
    { harmony: 2, lead: [81, 84, 88, 84], reply: [91, 88] },
    { harmony: 1, lead: [82, 86, 89, 86], reply: [89, 91] },
    { harmony: 6, lead: [86, 89, 91, 86], reply: [93, 91] },
    { harmony: 11, lead: [84, 79, 76, 72], reply: [88, 84] },
  ];

  class Sound {
    constructor() {
      this.context = null;
      this.master = null;
      this.scene = null;
      this.music = null;
      this.windWaves = new Map();
      this.drumNoise = null;
      this.transport = new Set();
      this.volume = 0.65;
      this.muted = false;
    }

    unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!this.context && Audio) {
        this.context = new Audio();
        this.master = this.context.createGain();
        this.scene = this.context.createGain();
        this.scene.connect(this.master);
        this.master.connect(this.context.destination);
        this.level();
      }
      if (this.context?.state === "suspended") this.context.resume().catch(() => {});
    }

    now() {
      return this.context?.state === "running" ? this.context.currentTime : null;
    }

    level() {
      if (!this.master) return;
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.63, this.context.currentTime, 0.02);
    }

    fadeScene(volume, duration) {
      if (!this.scene) return;
      const now = this.context.currentTime;
      const gain = this.scene.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else {
        const current = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(current, now);
      }
      if (duration > 0) gain.linearRampToValueAtTime(volume, now + duration);
      else gain.setValueAtTime(volume, now);
    }

    note(midi, time, duration, volume, type = "sine", queued = false, attack = 0.012, destination = this.scene) {
      if (!this.context || !this.master || time === null) return;
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      const start = Math.max(time, this.context.currentTime);
      const instrument = windInstruments[type];
      if (instrument) {
        if (!this.windWaves.has(type)) {
          const partials = Float32Array.from([0, ...instrument.partials]);
          this.windWaves.set(type, this.context.createPeriodicWave(new Float32Array(partials.length), partials));
        }
        oscillator.setPeriodicWave(this.windWaves.get(type));
      } else oscillator.type = type;
      oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      if (type === "lute" || type === "flute" || type === "reed") {
        oscillator.detune.setValueAtTime(type === "lute" ? 19 : -13, start);
        oscillator.detune.linearRampToValueAtTime(1, start + 0.04);
        if (type !== "lute") {
          for (let t = 0.16; t < duration; t += 0.05) {
            oscillator.detune.linearRampToValueAtTime(6 * Math.sin(t * 30), start + t);
          }
        }
      }
      const rise = Math.min(attack, duration / 2);
      envelope.gain.setValueAtTime(0.0001, start);
      if (destination === this.scene) envelope.gain.exponentialRampToValueAtTime(volume, start + rise);
      else envelope.gain.linearRampToValueAtTime(volume, start + rise);
      if (instrument) {
        envelope.gain.exponentialRampToValueAtTime(volume * instrument.sustain, start + rise + (duration - rise) * 0.41);
      }
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      const pan = instrument?.pan && this.context.createStereoPanner ? this.context.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = instrument.pan;
        envelope.connect(pan).connect(destination);
      } else envelope.connect(destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.025);
      if (queued) this.transport.add(oscillator);
      oscillator.onended = () => {
        this.transport.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
        if (pan) pan.disconnect();
      };
    }

    kick(time, volume) {
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      const start = Math.max(time, this.context.currentTime);
      oscillator.frequency.setValueAtTime(119, start);
      oscillator.frequency.exponentialRampToValueAtTime(49, start + 0.083);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.178);
      oscillator.connect(envelope).connect(this.scene);
      this.transport.add(oscillator);
      oscillator.start(start);
      oscillator.stop(start + 0.195);
      oscillator.onended = () => {
        this.transport.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
    }

    drum(kind, time, volume, queued = true, destination = this.scene) {
      const { type, hz, q, tail } = drumVoices[kind];
      const context = this.context;
      if (!this.drumNoise) {
        this.drumNoise = context.createBuffer(1, Math.floor(context.sampleRate * 0.46), context.sampleRate);
        const samples = this.drumNoise.getChannelData(0);
        let seed = 7573;
        for (let i = 0; i < samples.length; i += 1) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = seed / 2147483648 - 1;
        }
      }
      const start = Math.max(time, context.currentTime);
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      source.buffer = this.drumNoise;
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = q;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + tail);
      source.connect(filter).connect(envelope).connect(destination);
      if (queued) this.transport.add(source);
      source.start(start, time * 11 % 0.25);
      source.stop(start + tail + 0.01);
      source.onended = () => {
        this.transport.delete(source);
        source.disconnect();
        filter.disconnect();
        envelope.disconnect();
      };
    }

    stopTransport() {
      for (const node of this.transport) node.stop();
      this.transport.clear();
    }

    startMusic(chapter) {
      const now = this.now();
      if (now === null) return;
      const region = chapter.theme === "dawn" ? 4 : chapter.region;
      const shadow = chapter.theme === "shadow";
      if (this.music?.region === region && this.music.shadow === shadow) return;
      this.stopMusic();
      const ctx = this.context;
      const bus = (to, value) => {
        const node = ctx.createGain();
        node.gain.value = value;
        node.connect(to);
        return node;
      };
      const gain = bus(this.master, 0);
      const motion = bus(gain, 0);
      const reply = bus(gain, 0);
      const lead = bus(gain, 1);
      const score = scores[region];
      const pulse = 60 / (shadow ? 66 : score.bpm);
      // A short, decorrelated stereo tail for the melodic voices.
      const reverb = ctx.createConvolver();
      const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * (region === 1 ? 2.1 : 1.24)), ctx.sampleRate);
      let seed = 751;
      for (let ch = 0; ch < 2; ch++) {
        const samples = impulse.getChannelData(ch);
        for (let i = Math.floor(ctx.sampleRate * 0.025); i < samples.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = (seed / 2147483648 - 1) * (1 - i / samples.length) ** 3;
        }
      }
      reverb.buffer = impulse;
      lead.connect(reverb);
      reply.connect(reverb);
      reverb.connect(bus(gain, 0.32));
      // Two filtered reflections, with no return into the rhythm or effects buses.
      for (const [offset, level, pan] of [[0.75,0.22,0.56],[1.5,0.10,-0.54]]) {
        const delay = ctx.createDelay(2);
        delay.delayTime.value = pulse * offset;
        const filter = ctx.createBiquadFilter();
        filter.frequency.value = 1750;
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = pan;
        lead.connect(delay).connect(filter).connect(stereo).connect(bus(gain, level));
      }
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.9, now + 0.48);
      this.music = { gain, motion, reply, lead, region, score, shadow, pulse, nextBar: now + 0.06, bar: 0 };
      this.queueMusic();
    }

    stopMusic() {
      if (!this.music) return;
      const { gain } = this.music;
      const now = this.context.currentTime;
      const current = gain.gain.value;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(current, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.29);
      setTimeout(() => gain.disconnect(), 420);
      this.music = null;
    }

    mixMusic(moving, answered, quiet) {
      const music = this.music;
      if (!music) return;
      const now = this.context.currentTime;
      const target = (bus, value, fade) => {
        if (bus.target === value) return;
        bus.target = value;
        bus.gain.setTargetAtTime(value, now, fade);
      };
      target(music.motion, moving && !quiet ? 1 : 0, moving ? 0.17 : 0.64);
      target(music.reply, answered ? 1 : 0, 0.46);
      target(music.lead, quiet ? 0.44 : 1, 0.16);
    }

    queueMusic() {
      const music = this.music;
      const now = this.now();
      if (!music || now === null || music.nextBar > now + 0.22) return;
      const { score, pulse, gain, motion, reply, lead, region } = music;
      if (music.nextBar < now - 0.09) music.nextBar = now + 0.04;
      const start = music.nextBar;
      const row = score.rows[music.shadow ? 4 + music.bar % 4 : music.bar % score.rows.length];
      const chord = row.chord ?? row.slice(0, 4);
      const line = row.line ?? row.slice(4).map((pitch, i) => {
        const beat = score.pattern[i];
        return [beat, pitch, (i + 5 < row.length ? score.pattern[i+1] : 4) - beat + 0.34];
      });
      const play = (pitch, beat, len, vol, voice, bus, attack = 0.012) =>
        this.note(pitch, start + beat * pulse, len * pulse, vol, voice, false, attack, bus);
      chord.forEach((pitch,i) => {
        play(pitch, i * 0.055, 4.6, 0.069 - i * 0.009, i % 2 ? "air" : "strings", gain, 0.36);
      });
      play(chord[0] - (region ? 0 : 12), 0, 2.7, 0.068, "bass", gain, 0.08);
      for (const [beat, pitch, length] of line) {
        play(music.shadow ? pitch - 12 : pitch, beat, length, 0.14, music.shadow ? "reed" : score.lead, lead, region === 4 ? 0.07 : 0.014);
        if (beat === 0) play(pitch + 12, beat, 0.6, 0.026, "bells", lead);
      }
      // The answering voice picks up the phrase in the opposite register.
      const order = music.bar % 2 ? [3,2,1] : [1,2,3];
      [0.5, 2.25, 3.5].forEach((beat,i) => {
        play(chord[order[i]] + (region === 4 ? 24 : 12), beat, 1.3, 0.077, score.answer, reply, 0.06);
      });
      const pattern = [[1,2,1,3],[2,3,2,1],[0,2,1,2],[0,1,0,2],[1,3,1,2]][region];
      pattern.forEach((part, i) => {
        const beat = i + (region === 2 && i % 2 ? 0.25 : 0.5);
        play(chord[part] + 12, beat, region === 1 ? 1.2 : 0.64, 0.071, region === 1 ? "piano" : "pluck", motion);
        if (region !== 1) this.drum(region === 3 && i % 2 ? "clap" : "shaker", start + beat * pulse, 0.068, false, motion);
      });
      if (region === 3 || region === 2) {
        for (const beat of [0,1.5,3]) play(chord[0], beat, 0.5, 0.14, "bass", motion);
      }
      music.bar += 1;
      music.nextBar += 4 * pulse;
    }

    tom(pitch, time, volume) {
      this.note(pitch, time, 0.17, volume, "sine", true, 0.008);
      this.note(pitch + 19, time, 0.068, volume * 0.26, "triangle", true, 0.004);
    }

    windBeat(index, time, chapter) {
      const bar = Math.floor(index / 4);
      const step = Math.round((index % 4) * 2);
      const finale = chapter.id === "plain-reprise";
      const score = finale ? finaleScore : chaseScore;
      const phrase = score[bar % score.length];
      const chord = windScore[phrase.harmony].chord;
      const pulse = 60 / chapter.bpm;
      const mark = chapter.entries.find(([beat]) => beat === index);
      const switchCue = chapter.entries.find(([beat, action]) =>
        action === "interact" && index >= beat - 0.5 && index <= beat);
      const descent = finale && index > 19;
      const well = finale && index >= 24 && index < 29;
      const crossing = finale && index >= 29 && index < 44.5;
      const coda = finale && index > 46;
      if (switchCue) {
        if (mark) {
          this.drum("clap", time, 0.29);
          const pitch = switchCue[2] === "bridge" ? 85 : 78;
          this.note(pitch, time, 0.24, 0.22, "bells", true, 0.006);
          this.note(55, time, 0.27, 0.068, "bass", true);
        }
        return;
      }
      if (well) {
        if (step === 0 || index === 27.5) {
          chord.forEach((pitch, i) => this.note(pitch, time + i * 0.033, pulse * 2.3, 0.075 - i * 0.012, "strings", true, 0.24));
        }
        if (step % 2 === 0) this.note(phrase.lead[step / 2], time, pulse * 0.9, 0.099, "piano", true);
        if (step === 2 || step === 6) this.tom(step === 2 ? 43 : 38, time, 0.14);
        if (step === 3 || step === 7) {
          this.note(phrase.reply[step === 3 ? 0 : 1], time, pulse * 1.14, 0.105, "bells", true);
          this.drum("shaker", time + pulse * 0.25, 0.10);
        }
        return;
      }

      if (step === 0 || step === 4 || mark) this.kick(time, step === 0 ? 0.29 : mark ? 0.245 : 0.211);
      if (step === 2 || step === 6) {
        this.drum("snare", time, descent ? 0.31 : 0.245);
        this.note(50, time, 0.082, 0.092, "triangle", true, 0.006);
      }
      if (step % 2 || bar > 0) this.drum(step === 7 ? "openHat" : "hat", time, step % 2 ? 0.105 : 0.052);
      if ((descent || bar > 1) && [3, 7].includes(step)) {
        this.drum("shaker", time + pulse * 0.25, descent ? 0.16 : 0.095);
      }
      if (step === 0 || step === 3 || step === 4 || step === 6 || descent && step === 7) {
        const bass = chord[step === 3 || step === 6 ? 1 : 0] - 12;
        this.note(bass, time + 0.012, pulse * (step === 0 ? 1.20 : 0.52), 0.165, "bass", true, 0.015);
      }
      if (step % 2 === 0) {
        this.note(phrase.lead[step / 2], time + 0.018, pulse * 0.71, 0.119, "piano", true, 0.015);
        if (coda && step <= 4) this.note(phrase.lead[step / 2] - 12, time + 0.037, pulse * 0.84, 0.065, "strings", true, 0.075);
      } else if (step === 1 || step === 5 || descent) {
        this.note(chord[(step + 1) / 2 % 4] + 12, time + 0.004, pulse * 0.45, 0.087, "pluck", true, 0.01);
      }
      if (step === 0 && bar > 0) {
        for (const note of chord.slice(1)) this.note(note, time, pulse * 3.77, descent ? 0.069 : 0.053, "strings", true, 0.22);
      }
      if (bar > 0 && (step === 3 || step === 7)) {
        this.note(phrase.reply[step === 3 ? 0 : 1], time + 0.018, pulse * 0.82, descent ? 0.084 : 0.058, "flute", true, 0.086);
      }
      if (crossing && [1, 5, 7].includes(step)) {
        this.tom((index < 37.5 ? [48, 43, 45] : [53, 48, 43])[[1, 5, 7].indexOf(step)], time + pulse * 0.25, 0.12);
        this.note(chord[step === 7 ? 1 : 2], time + pulse * 0.25, pulse * 0.33, 0.064, "pluck", true);
      }
      if (coda && step === 7) this.kick(time + pulse * 0.25, 0.15);
      if (mark) this.note(82, time, 0.13, 0.125, "bells", true, 0.007);
    }

    beat(index, time, chapter, streak = 0) {
      // Leave the marker itself clear. The second voice answers on empty offbeats.
      if (streak >= 3 && index % 1 === 0.5 && index < chapter.length - 1
          && !chapter.entries.some(([beat, action]) => beat === index || (beat === index + 0.5 && action !== "jump"))) {
        const bar = Math.floor(index / 4);
        const chord = chapter.run === "forest"
          ? (chapter.duet ? reunion : bridge).bars[bar]
          : chapter.level === 0
          ? windScore[(chapter.id === "plain-reprise" ? finaleScore : chaseScore)[bar].harmony].chord
          : calm[chapter.region].harmony[bar % 4];
        const pitch = chord[1 + (bar % 2)] + 12;
        this.note(pitch, time, 45 / chapter.bpm, 0.063, "glass", true);
        if (streak >= 6) this.note(pitch - 12, time, 66 / chapter.bpm, 0.042, "air", true, 0.08);
      }
      if (chapter.run === "forest") {
        this.forestBeat(index, time, chapter);
        return;
      }
      if (chapter.run) {
        this.regionalBeat(index, time, chapter);
        return;
      }
      if (chapter.pursuit) {
        this.windBeat(index, time, chapter);
        return;
      }
      const bar = Math.floor(index / 4);
      const notes = chords[bar % chords.length];
      const phase = index % 4;
      const integer = Number.isInteger(index);
      this.note(integer ? 94 : 101, time, 0.047, integer ? 0.042 : 0.025, "triangle", true);
      if (integer) {
        const kick = phase % 2 === 0;
        this.note(kick ? 40 : 61, time, kick ? 0.13 : 0.07, kick ? 0.23 : 0.11, kick ? "sine" : "triangle", true);
        this.note(notes[phase % notes.length] - 12, time + 0.016, 0.24, 0.085, "triangle", true);
      }
      const motifIndex = chapter.entries.findIndex(([beat]) => beat === index);
      if (motifIndex >= 0) {
        const pitches = chapter.mirror ? low : high;
        this.note(pitches[motifIndex % pitches.length], time, 0.19, 0.075, "triangle", true);
        if (chapter.duet) this.note(low[motifIndex % low.length], time, 0.29, 0.064, "sine", true);
      }
    }

    regionalBeat(index, time, chapter) {
      const pulse = 60 / chapter.bpm;
      const phase = index % 4;
      const { harmony, melody } = calm[chapter.region];
      const chord = harmony[Math.floor(index / 4) % harmony.length];
      const lake = chapter.run === "lake";
      const sand = chapter.run === "sand";
      if (phase === 0) {
        for (const pitch of chord) this.note(pitch, time, pulse * 3.3, lake ? 0.05 : 0.035, "strings", true, 0.17);
      }
      if (Number.isInteger(index)) {
        this.note(chord[phase % chord.length] - 12, time, pulse * 0.65, lake ? 0.125 : 0.16, "bass", true);
        if (phase % 2 === 0) this.kick(time, lake ? 0.16 : 0.21);
        else if (!lake) this.drum(sand ? "shaker" : "snare", time, sand ? 0.15 : 0.19);
      } else if (!lake) this.drum("hat", time, 0.06);
      const mark = chapter.entries.findIndex(([beat]) => beat === index);
      if (mark < 0) return;
      const [, action, role] = chapter.entries[mark];
      const pitch = melody[mark % melody.length];
      if (action === "interact") {
        this.note(pitch + (lake ? 12 : 0), time, pulse, 0.18, "bells", true, 0.023);
        if (role === "vent") this.drum("clap", time, 0.25);
      } else {
        this.kick(time, 0.23);
        this.note(pitch, time, pulse * 0.7, 0.13, lake ? "flute" : sand ? "pluck" : "piano", true, 0.01);
        if (role === "climb") this.tom(chord[0], time + pulse * 0.5, 0.17);
      }
    }

    forestBeat(index, time, chapter) {
      const pulse = 60 / chapter.bpm;
      const phase = index % 4;
      const score = chapter.duet ? reunion : bridge;
      const chord = score.bars[Math.floor(index / 4)];
      if (!chord || (chapter.duet && index > 25)) return;
      const shadow = chapter.mirror;
      const mark = chapter.entries.findIndex(([beat]) => beat === index);
      if (phase === 0) {
        chord.forEach((pitch, voice) => this.note(pitch, time + voice * 0.028,
          pulse * 4.4, 0.062, shadow ? "air" : "strings", true, 0.13));
      }
      if (Number.isInteger(index)) {
        this.note(chord[phase === 2 ? 1 : 0] - 12, time, pulse * 0.89, 0.14, "bass", true);
        if (phase % 2 === 1) this.drum("snare", time, 0.17);
        if (phase === 0 || phase === 2) this.kick(time, 0.17);
      } else this.drum("hat", time, shadow ? 0.051 : 0.075);
      if (chapter.duet && index >= 10 && index < 24 && mark < 0 && phase % 1) {
        const step = [0,1,2,1][Math.floor(phase)];
        this.note(chord[step] + 12, time, pulse * 0.92, 0.075, "lute", true);
      }
      if (mark < 0) return;
      const action = chapter.entries[mark][1];
      if (action === "interact") this.drum("clap", time, 0.25);
      else this.kick(time, 0.25);
      const [upper, lower] = forestVoices(chapter, mark);
      if (upper) this.riverNote(upper, time, pulse * 1.65, 0.165, "piano", pulse * 0.75);
      if (lower) this.riverNote(lower, time, pulse * 1.32, 0.163, "reed", pulse * 0.75);
    }

    forestHit(chapter, mark) {
      const time = this.now();
      if (time === null || chapter.entries[mark][1] === "chord") return;
      const [upper, lower] = forestVoices(chapter, mark);
      if (upper) this.note(upper + 12, time, 0.32, 0.109, "glass", true);
      if (lower) this.note(lower, time, 0.36, 0.142, "pluck", true);
    }

    grove(kind) {
      const now = this.now();
      if (now === null) return;
      const pitches = {
        catch: [67,74,79], lift: [72,79,84,88], shoot: [76,79,83], save: [72,79],
        jade: [67,76], violet: [62,70], swap: [84,79,74,67,72], pad: [65,72], twin: [60,67,72,76,79,84],
      }[kind];
      pitches.forEach((pitch,i) => {
        const t = now + i * (kind === "twin" ? .088 : .045);
        this.note(pitch,t,.54,.108,i%2 ? "piano" : "glass",true);
        if (kind === "swap" || kind === "twin") this.note(pitch-12,t+.08,.81,.07,"air",true,.055);
      });
    }

    motion(kind) {
      const time = this.now();
      if (time === null) return;
      if (kind === "launch") this.note(67, time, 0.095, 0.062, "sine");
      if (kind === "double") this.note(79, time, 0.15, 0.069, "pluck");
      if (kind === "land") this.note(43, time, 0.07, 0.075, "sine");
      if (kind === "dash") {
        this.note(76, time, 0.08, 0.056, "triangle");
        this.note(64, time + 0.032, 0.115, 0.07, "sine");
      }
    }

    action(type, index = 0, chord = false, shadow = false) {
      const time = this.now();
      if (type === "jump") {
        const theme = shadow ? low : high;
        this.note(chord ? 76 : theme[index % theme.length], time, 0.34, 0.19, "triangle", true);
      }
      if (type === "interact") this.note(chord ? 60 : low[index % low.length], time, 0.46, 0.25, "sine", true);
    }

    windHit(mark, perfect, switchHit = false) {
      const time = this.now();
      const pitch = high[mark % high.length];
      this.note(pitch, time, 0.19, 0.14, "triangle", true, 0.005);
      if (switchHit && time !== null) this.note(55, time + 0.016, 0.39, 0.15, "sine", true, 0.009);
      if (perfect && time !== null) this.note(pitch + 12, time + 0.023, 0.22, 0.089, "sine", true, 0.006);
    }

    windClear() {
      const time = this.now();
      if (time === null) return;
      [48, 67, 72, 76].forEach((pitch, i) => this.note(pitch, time + i * 0.04, 0.95, 0.096, "sine", true, 0.025));
    }



    harmony(final) {
      const time = this.now();
      if (time === null) return;
      [48, 55, 64, 72, 79].forEach((note, i) => {
        this.note(note, time + i * (final ? 0.056 : 0.012), final ? 2.4 : 0.63, 0.09,
          i < 3 ? "air" : "piano", true, 0.024);
      });
    }

    rabbit() {
      const time = this.now();
      if (time === null) return;
      this.note(low[0], time, 0.25, 0.14, "triangle");
      this.note(low[1], time + 0.23, 0.4, 0.15, "triangle");
    }

    plainMelody(index) {
      const now = this.now();
      if (now === null) return;
      const song = [72, 76, 79, 81, 79, 74, 72];
      if (index !== undefined) {
        this.note(song[index], now, 0.66, 0.16, "bells");
        return;
      }
      song.forEach((pitch, i) => {
        const start = now + i * 0.21;
        this.note(pitch, start, i === 6 ? 1.1 : 0.39, 0.13, "bells", true);
        this.note(pitch - 12, start + 0.105, 0.47, 0.09, "flute", true);
      });
    }

    // A soft reflection across the stereo field, gated with the scene on retries.
    riverNote(pitch, time, length, volume, instrument, delay = 0.34) {
      this.note(pitch, time, length, volume, instrument, true, instrument === "piano" ? 0.008 : 0.032);
      this.note(pitch, time + delay, length * 1.35, volume * 0.23,
        instrument === "piano" ? "air" : "strings", true, 0.095);
    }

    riverPhrase(cue) {
      const time = this.now();
      if (time === null) return;
      const play = (pitch, offset, length, volume, instrument) =>
        this.riverNote(pitch, time + offset, length, volume, instrument);
      if (cue === "call") {
        play(high[0], 0, 0.57, 0.14, "piano");
        play(high[1], 0.3, 0.94, 0.13, "piano");
      } else if (cue === "answer") {
        play(low[0], 0, 0.82, 0.14, "reed");
        play(low[1], 0.46, 0.47, 0.13, "reed");
      } else if (cue === "together") {
        [72, 76, 79, 74, 72].forEach((pitch, i) => {
          const offset = [0, 0.26, 0.52, 0.95, 1.26][i];
          play(pitch, offset, i === 4 ? 1.6 : 0.85, 0.12, "piano");
          play([55, 60, 64, 59, 60][i], offset + 0.03, i === 4 ? 1.8 : 0.74, 0.105, "reed");
        });
      }
    }

    memory(index) {
      const time = this.now();
      if (time === null) return;
      this.note(high[index], time, 0.72, 0.12, "glass");
      this.note(low[0], time + 0.26, 0.82, 0.14, "reed");
      this.note(low[1], time + 0.72, 0.47, 0.12, "reed");
    }

    crumble(fell) {
      const time = this.now();
      if (time === null) return;
      this.note(fell ? 34 : 48, time, fell ? 0.24 : 0.075, fell ? 0.15 : 0.075, "triangle");
      this.note(fell ? 29 : 43, time + 0.038, fell ? 0.15 : 0.06, 0.055, "sine");
    }

    spring() {
      const time = this.now();
      if (time === null) return;
      this.note(61, time, 0.12, 0.12, "triangle", false, 0.005);
      this.note(73, time + 0.044, 0.2, 0.11, "sine", false, 0.007);
    }

    pendulum(highSide) {
      const time = this.now();
      if (time === null) return;
      const pitch = highSide ? 76 : 72;
      this.note(pitch, time, 0.32, 0.054, "sine");
      this.note(pitch + 12, time, 0.11, 0.029, "triangle");
    }

    miss(soft) {
      const time = this.now();
      if (time === null) return;
      this.note(soft ? 55 : 49, time, 0.16, 0.12, "triangle");
      this.note(soft ? 53 : 48, time + 0.14, 0.28, 0.13, "sine");
    }
  }

  window.Echoes.Sound = Sound;
})();
