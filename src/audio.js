// Web Audio API 合成泊車感應器「咇咇」雷達聲、倒車提示音、指揮燈滴答聲及碰撞聲效
export class ParkingAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.beepTimer = 0;
    this.blinkerTimer = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.ctx = new AudioCtx();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.init();
    return this.enabled;
  }

  playTone(freq, duration, type = 'sine', gainVal = 0.08) {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playGearShift() {
    this.init();
    this.playTone(260, 0.06, 'triangle', 0.1);
  }

  playCollision() {
    this.init();
    if (!this.enabled || !this.ctx) return;
    this.playTone(115, 0.22, 'sawtooth', 0.18);
    setTimeout(() => this.playTone(82, 0.25, 'square', 0.14), 50);
  }

  playSuccess() {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.12), idx * 110);
    });
  }

  update(dt, minSensorDist, gear, blinkerActive) {
    if (!this.enabled || !this.ctx) return;

    // 指揮燈滴答聲
    if (blinkerActive) {
      this.blinkerTimer -= dt;
      if (this.blinkerTimer <= 0) {
        this.playTone(780, 0.025, 'square', 0.03);
        this.blinkerTimer = 0.45;
      }
    } else {
      this.blinkerTimer = 0;
    }

    // 泊車雷達聲 (在 R 波或 D 波慢速接近障礙物 < 1.6m 時觸發)
    if ((gear === 'R' || gear === 'D') && minSensorDist < 1.55) {
      this.beepTimer -= dt;
      if (this.beepTimer <= 0) {
        if (minSensorDist < 0.26) {
          // 極近距離長鳴音
          this.playTone(1350, 0.13, 'sine', 0.09);
          this.beepTimer = 0.12;
        } else {
          // 距離越近，咇咇越密
          const interval = Math.max(0.16, Math.min(0.85, minSensorDist * 0.52));
          this.playTone(1250, 0.075, 'sine', 0.075);
          this.beepTimer = interval;
        }
      }
    } else {
      this.beepTimer = 0.05;
    }
  }
}
