import type { VehicleType } from './types';

export class GameAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous procedural vehicle engine synth nodes
  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineRunning = false;

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } else {
      this.stopEngine();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sr; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  public updateEngine(active: boolean, vehicleType: VehicleType | null, speedRatio: number, accelerating: boolean): void {
    if (!this.enabled || !active || !vehicleType) {
      if (this.engineRunning) this.stopEngine();
      return;
    }

    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.engineRunning) {
      this.startEngineNodes(vehicleType);
    }

    if (!this.engineOscMain || !this.engineOscSub || !this.engineFilter || !this.engineGain) return;

    const now = this.ctx.currentTime;
    const clampedSpeed = Math.min(1.15, Math.max(0, speedRatio));
    const throttleBoost = accelerating ? 1.18 : 1.0;

    let baseFreq = 58;
    let maxFreq = 165;
    let filterMin = 210;
    let filterMax = 880;
    let targetVol = 0.085;

    if (vehicleType === 'sports_bike') {
      baseFreq = 92;
      maxFreq = 290;
      filterMin = 320;
      filterMax = 1450;
      targetVol = 0.075;
    } else if (vehicleType === 'ghost_bike') {
      baseFreq = 68;
      maxFreq = 215;
      filterMin = 240;
      filterMax = 1100;
      targetVol = 0.095;
    } else if (vehicleType === 'hover_bike') {
      baseFreq = 135;
      maxFreq = 360;
      filterMin = 480;
      filterMax = 2100;
      targetVol = 0.065;
    } else if (vehicleType === 'scorpio') {
      baseFreq = 50;
      maxFreq = 148;
      filterMin = 180;
      filterMax = 760;
      targetVol = 0.09;
    } else if (vehicleType === 'auto_rickshaw') {
      baseFreq = 76;
      maxFreq = 210;
      filterMin = 280;
      filterMax = 1050;
      targetVol = 0.08;
    } else if (vehicleType === 'helicopter') {
      baseFreq = 44;
      maxFreq = 112;
      filterMin = 160;
      filterMax = 680;
      targetVol = 0.095;
    }

    const freq = (baseFreq + (maxFreq - baseFreq) * clampedSpeed) * throttleBoost;
    const subRatio = vehicleType === 'hover_bike' ? 1.5 : 0.5;
    const cutoff = filterMin + (filterMax - filterMin) * clampedSpeed * (accelerating ? 1.15 : 0.9);
    const vol = targetVol * (0.65 + 0.55 * clampedSpeed) * (accelerating ? 1.2 : 0.9);

    this.engineOscMain.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineOscSub.frequency.setTargetAtTime(freq * subRatio, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.08);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
  }

  private startEngineNodes(vehicleType: VehicleType): void {
    if (!this.ctx) return;
    const oscMain = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscMain.type = vehicleType === 'hover_bike' ? 'sine' : 'sawtooth';
    oscSub.type = vehicleType === 'hover_bike' ? 'triangle' : 'triangle';
    filter.type = 'lowpass';
    filter.Q.value = vehicleType === 'hover_bike' ? 3.2 : 1.6;
    gain.gain.value = 0.001;

    oscMain.connect(filter);
    oscSub.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    oscMain.start();
    oscSub.start();

    this.engineOscMain = oscMain;
    this.engineOscSub = oscSub;
    this.engineFilter = filter;
    this.engineGain = gain;
    this.engineRunning = true;
  }

  public stopEngine(): void {
    if (!this.engineRunning) return;
    try {
      this.engineOscMain?.stop();
      this.engineOscSub?.stop();
      this.engineOscMain?.disconnect();
      this.engineOscSub?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // Ignore already stopped
    }
    this.engineOscMain = null;
    this.engineOscSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineRunning = false;
  }

  public playFootstep(inWater: boolean, running: boolean): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = inWater ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(inWater ? 950 : running ? 420 : 320, now);

    const gain = this.ctx.createGain();
    const vol = inWater ? 0.14 : running ? 0.09 : 0.055;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (inWater ? 0.16 : 0.065));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + (inWater ? 0.18 : 0.08));
  }

  public playJump(boosted: boolean): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(boosted ? 240 : 170, now);
    osc.frequency.exponentialRampToValueAtTime(boosted ? 620 : 340, now + 0.18);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(boosted ? 0.14 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playPunch(hitProp: boolean): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.14);

    if (hitProp) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
      const hitGain = this.ctx.createGain();
      hitGain.gain.setValueAtTime(0.24, now + 0.03);
      hitGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(hitGain);
      hitGain.connect(this.ctx.destination);
      osc.start(now + 0.03);
      osc.stop(now + 0.19);
    }
  }

  public playSplash(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.34);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.38);
  }

  public playKeypadTone(digit: string): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const freqMap: Record<string, number> = {
      '1': 697,
      '2': 740,
      '3': 784,
      '4': 831,
      '5': 880,
      '6': 932,
      '7': 988,
      '8': 1047,
      '9': 1109,
      '0': 659,
      '*': 587,
      '#': 1175,
    };
    const freq = freqMap[digit] ?? 784;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playCheatChime(success: boolean): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = success ? [523.25, 659.25, 783.99, 1046.5] : [300, 220];
    notes.forEach((n, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = success ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(n, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playDoorClunk(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playGunshot(isPlayer: boolean): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;

    // Sharp ballistic crack (filtered noise burst)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = isPlayer ? 0.9 : 1.4;
    filter.frequency.setValueAtTime(isPlayer ? 1350 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.13);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isPlayer ? 0.28 : 0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.15);

    // Low punchy AK-M chamber thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isPlayer ? 175 : 130, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isPlayer ? 0.22 : 0.1, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(oGain);
    oGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playReload(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [
      [0, 320],
      [0.24, 520],
      [0.42, 680],
    ].forEach(([offset, freq]) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + offset);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.055, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  }

  public playPickup(kind: 'akm' | 'medkit'): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = kind === 'akm' ? [440, 587.33, 880] : [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  public playHitMarker(killed: boolean): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(killed ? 980 : 1240, now);
    osc.frequency.exponentialRampToValueAtTime(killed ? 1560 : 880, now + (killed ? 0.14 : 0.055));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(killed ? 0.15 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (killed ? 0.16 : 0.065));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (killed ? 0.17 : 0.07));
  }

  public playHeal(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [392, 523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playPlayerHurt(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playCoinChime(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playNitroBoost(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + 0.42);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.58);
  }

  public dispose(): void {
    this.stopEngine();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
