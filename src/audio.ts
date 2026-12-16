import { seededRandom } from './geometry'
import type { TrainTelemetry } from './trains'

/**
 * 100% Procedural Web Audio API Soundscape for Shenzhen Gangxia North Station.
 * - 2026 layer: Concourse HVAC ambience, stereo-panned Doppler train rumble & rail harmonics,
 *   and Shenzhen Metro-inspired pentatonic arrival chime.
 * - 2126 layer: Subtropical breeze through the open 9m skylight, echoing water droplets,
 *   and soft distant cicada/birdsong harmonics.
 * - Footsteps: Terrazzo click (2026) vs shallow rainwater splash (2126).
 * - Time-warp transition: Harmonic resonant swell + filtered wind sweep.
 */
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private bus2026?: GainNode
  private bus2126?: GainNode
  private trainGain?: GainNode
  private trainPan?: StereoPannerNode
  private noiseBuf?: AudioBuffer
  private muted = false
  private nextDripAt = 0
  private nextBirdAt = 0

  start(initialAge: number) {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = (this.ctx = new AudioCtx())
    const master = (this.master = ctx.createGain())
    master.gain.value = this.muted ? 0 : 0.28
    master.connect(ctx.destination)

    this.bus2026 = ctx.createGain()
    this.bus2026.gain.value = 1 - initialAge
    this.bus2026.connect(master)

    this.bus2126 = ctx.createGain()
    this.bus2126.gain.value = initialAge
    this.bus2126.connect(master)

    // Reusable 5-second seeded white noise buffer
    const buf = (this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate))
    const data = buf.getChannelData(0)
    const rand = seededRandom(755)
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1

    // 2026: Soft underground concourse air-handling & architectural hum
    this.addWindLayer(120, 0.42, 0.08, 22, this.bus2026)
    this.addWindLayer(680, 0.07, 0.14, 140, this.bus2026)
    this.addHum(50, 0.025, this.bus2026)
    this.addHum(100.3, 0.014, this.bus2026)

    // 2026: Spatialized B2F Metro Train Rumble (Line 14 & 11)
    this.trainGain = ctx.createGain()
    this.trainGain.gain.value = 0
    this.trainPan = ctx.createStereoPanner()
    this.trainGain.connect(this.trainPan).connect(this.bus2026)
    this.addWindLayer(78, 1.35, 0.16, 10, this.trainGain, 0.85)
    this.addWindLayer(290, 0.48, 0.24, 30, this.trainGain, 0.9)
    this.addWindLayer(1150, 0.14, 0.12, 85, this.trainGain, 1.1)

    // 2126: Warm subtropical breeze through the open 9m skylight
    this.addWindLayer(240, 0.46, 0.065, 85, this.bus2126)
    this.addWindLayer(1380, 0.12, 0.15, 360, this.bus2126)
    this.addWindLayer(5200, 0.03, 0.22, 700, this.bus2126)

    this.nextDripAt = ctx.currentTime + 1.2
    this.nextBirdAt = ctx.currentTime + 2.8
  }

  private addWindLayer(
    freq: number,
    vol: number,
    lfoRate: number,
    lfoDepth: number,
    dest: AudioNode,
    q = 1.3
  ) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf!
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q

    const lfo = ctx.createOscillator()
    lfo.frequency.value = lfoRate
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = lfoDepth
    lfo.connect(lfoGain).connect(filter.frequency)
    lfo.start()

    const gain = ctx.createGain()
    gain.gain.value = vol
    src.connect(filter).connect(gain).connect(dest)
    src.start(0, (lfoRate * 17) % 4)
  }

  private addHum(freq: number, vol: number, dest: AudioNode) {
    const ctx = this.ctx!
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    const g = ctx.createGain()
    g.gain.value = vol
    osc.connect(g).connect(dest)
    osc.start()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.28, this.ctx.currentTime, 0.06)
    }
  }

  isMuted(): boolean {
    return this.muted
  }

  /**
   * Plays a gentle Shenzhen Metro-inspired pentatonic station arrival chime.
   */
  playArrivalChime() {
    if (!this.ctx || !this.bus2026 || this.muted) return
    const ctx = this.ctx
    const now = ctx.currentTime
    // Warm ascending pentatonic motif (C5, E5, G5, C6)
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.22
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.085, t + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.72)
      osc.connect(g).connect(this.bus2026!)
      osc.start(t)
      osc.stop(t + 0.75)
    })
  }

  /**
   * Plays a procedural footstep (crisp terrazzo in 2026, rainwater puddle in 2126).
   */
  playFootstep(age: number, inWater2126: boolean) {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const isWet = age > 0.5 && inWater2126

    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const filter = ctx.createBiquadFilter()
    filter.type = isWet ? 'bandpass' : 'lowpass'
    filter.frequency.value = isWet ? 1400 + Math.random() * 550 : 620 + Math.random() * 220
    filter.Q.value = isWet ? 1.8 : 0.9

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(isWet ? 0.14 : 0.09, now + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0008, now + (isWet ? 0.16 : 0.075))

    src.connect(filter).connect(g).connect(this.master)
    src.start(now, Math.random() * 3.5, 0.2)
  }

  /**
   * Plays a cinematic temporal swell when crossing between 2026 and 2126.
   */
  playTimeWarp(toFuture: boolean) {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return
    const ctx = this.ctx
    const now = ctx.currentTime

    // Sweeping filtered air burst
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 2.4
    filter.frequency.setValueAtTime(toFuture ? 180 : 1800, now)
    filter.frequency.exponentialRampToValueAtTime(toFuture ? 2200 : 210, now + 1.5)
    filter.frequency.exponentialRampToValueAtTime(340, now + 2.2)

    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.001, now)
    ng.gain.linearRampToValueAtTime(0.32, now + 0.55)
    ng.gain.exponentialRampToValueAtTime(0.001, now + 2.2)
    src.connect(filter).connect(ng).connect(this.master)
    src.start(now, 0.5, 2.3)

    // Warm resonant harmonic fifth chord
    const freqs = toFuture ? [196, 293.66, 440] : [220, 329.63, 493.88]
    for (const f of freqs) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, now)
      osc.frequency.exponentialRampToValueAtTime(toFuture ? f * 0.92 : f * 1.06, now + 2.0)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0005, now)
      g.gain.linearRampToValueAtTime(0.06, now + 0.45)
      g.gain.exponentialRampToValueAtTime(0.0005, now + 2.1)
      osc.connect(g).connect(this.master)
      osc.start(now)
      osc.stop(now + 2.15)
    }
  }

  private triggerWaterDrip() {
    if (!this.ctx || !this.bus2126) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const baseF = 1100 + Math.random() * 900
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(baseF, now)
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.65, now + 0.065)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0005, now)
    g.gain.linearRampToValueAtTime(0.055, now + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0004, now + 0.11)

    osc.connect(g).connect(this.bus2126)
    osc.start(now)
    osc.stop(now + 0.12)
  }

  private triggerBirdCall() {
    if (!this.ctx || !this.bus2126) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const f0 = 2400 + Math.random() * 900
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.16
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f0, t)
      osc.frequency.exponentialRampToValueAtTime(f0 * (i === 0 ? 1.28 : 0.88), t + 0.11)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0004, t)
      g.gain.linearRampToValueAtTime(0.028, t + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0004, t + 0.13)
      osc.connect(g).connect(this.bus2126)
      osc.start(t)
      osc.stop(t + 0.14)
    }
  }

  update(
    age: number,
    playerPos: { x: number; y: number; z: number },
    playerYaw: number,
    trains: { line14: TrainTelemetry; line11: TrainTelemetry }
  ) {
    if (!this.ctx || !this.bus2026 || !this.bus2126 || !this.trainGain || !this.trainPan) return
    const now = this.ctx.currentTime

    // Smooth era crossfade
    this.bus2026.gain.setTargetAtTime(1 - age, now, 0.08)
    this.bus2126.gain.setTargetAtTime(age, now, 0.08)

    // 2026 train spatialized rumble & arrival chime
    if (age < 0.7) {
      if (trains.line14.arrivedJustNow || trains.line11.arrivedJustNow) {
        this.playArrivalChime()
      }

      const d14 = Math.hypot(trains.line14.x - playerPos.x, trains.line14.z - playerPos.z)
      const d11 = Math.hypot(trains.line11.x - playerPos.x, trains.line11.z - playerPos.z)
      const nearest = d14 < d11 ? trains.line14 : trains.line11
      const dist = Math.min(d14, d11)

      const prox = Math.max(0, 1 - dist / 65)
      const speedFactor = Math.min(1, nearest.speed / 16)
      const vol = prox * prox * (0.12 + 0.88 * speedFactor) * 0.9
      this.trainGain.gain.setTargetAtTime(vol, now, 0.08)

      // Compute stereo pan relative to player's facing direction
      const dx = nearest.x - playerPos.x
      const dz = nearest.z - playerPos.z
      const rightX = Math.cos(playerYaw)
      const rightZ = -Math.sin(playerYaw)
      const pan = Math.max(-0.9, Math.min(0.9, (dx * rightX + dz * rightZ) / Math.max(4, dist)))
      this.trainPan.pan.setTargetAtTime(pan, now, 0.08)
    } else {
      this.trainGain.gain.setTargetAtTime(0, now, 0.1)
    }

    // 2126 procedural water droplets & distant subtropical birds
    if (age > 0.35 && !this.muted) {
      if (now >= this.nextDripAt) {
        this.triggerWaterDrip()
        this.nextDripAt = now + 0.9 + Math.random() * 2.4
      }
      if (now >= this.nextBirdAt) {
        this.triggerBirdCall()
        this.nextBirdAt = now + 4.5 + Math.random() * 7.5
      }
    }
  }
}
