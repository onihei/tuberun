/**
 * 全SE/BGMをWeb Audioでリアルタイム合成するエンジン。音声ファイル不要。
 * unlock() はユーザージェスチャー内で呼ぶこと（ようこそ画面の「入室」）。
 */

export type SeKey =
  | 'ui-click'
  | 'swipe'
  | 'orb'
  | 'near-miss'
  | 'crash'
  | 'count'
  | 'go'
  | 'zone'
  | 'record'

export type BgmKey = 'title' | 'game'

// Aマイナーペンタトニック（半音オフセット）
const PENTA = [0, 3, 5, 7, 10]
const A1 = 55
const A2 = 110
const A3 = 220
const A4 = 440

const semi = (base: number, n: number): number => base * Math.pow(2, n / 12)

class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private seBus: GainNode | null = null
  private bgmBus: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private unlocked = false
  private unlocking: Promise<void> | null = null

  private bgmTimer: ReturnType<typeof setInterval> | null = null
  private bgmStep = 0
  private nextNoteTime = 0
  private currentBgm: BgmKey | null = null
  private intensity = 0.3

  unlock(): Promise<void> {
    if (this.unlocked) return Promise.resolve()
    if (this.unlocking) return this.unlocking
    this.unlocking = this.doUnlock().finally(() => {
      this.unlocking = null
    })
    return this.unlocking
  }

  private async doUnlock(): Promise<void> {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctor) {
      this.unlocked = true
      return
    }
    const ctx = new Ctor()
    this.ctx = ctx
    if (ctx.state === 'suspended') await ctx.resume()

    this.master = ctx.createGain()
    this.master.gain.value = 0.9
    this.master.connect(ctx.destination)
    this.seBus = ctx.createGain()
    this.seBus.gain.value = 0.8
    this.seBus.connect(this.master)
    this.bgmBus = ctx.createGain()
    this.bgmBus.gain.value = 0.42
    this.bgmBus.connect(this.master)

    // ホワイトノイズ1秒分（ハイハット/クラッシュ等で使い回す）
    const len = ctx.sampleRate
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    this.noiseBuffer = buf

    // iOS unlock: 無音バッファを即時再生
    const silent = ctx.createBuffer(1, 1, 22050)
    const src = ctx.createBufferSource()
    src.buffer = silent
    src.connect(ctx.destination)
    src.start()

    this.unlocked = true
  }

  get isUnlocked(): boolean {
    return this.unlocked
  }

  setIntensity(v: number): void {
    this.intensity = Math.max(0, Math.min(1, v))
  }

  // ---- 合成プリミティブ ----

  private tone(opts: {
    time: number
    dur: number
    freq: number
    freqEnd?: number
    type?: OscillatorType
    gain?: number
    attack?: number
    dest?: AudioNode
    filterFreq?: number
    filterQ?: number
  }): void {
    const ctx = this.ctx
    if (!ctx) return
    const {
      time,
      dur,
      freq,
      freqEnd,
      type = 'sine',
      gain = 0.3,
      attack = 0.004,
      dest = this.seBus!,
      filterFreq,
      filterQ = 1,
    } = opts
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, time)
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), time + dur)
    }
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(gain, time + attack)
    g.gain.exponentialRampToValueAtTime(0.001, time + dur)
    let head: AudioNode = osc
    if (filterFreq !== undefined) {
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(filterFreq, time)
      f.Q.value = filterQ
      head.connect(f)
      head = f
    }
    head.connect(g)
    g.connect(dest)
    osc.start(time)
    osc.stop(time + dur + 0.05)
  }

  private noise(opts: {
    time: number
    dur: number
    gain?: number
    filterType?: BiquadFilterType
    freq?: number
    freqEnd?: number
    q?: number
    dest?: AudioNode
  }): void {
    const ctx = this.ctx
    if (!ctx || !this.noiseBuffer) return
    const {
      time,
      dur,
      gain = 0.3,
      filterType = 'bandpass',
      freq = 2000,
      freqEnd,
      q = 1,
      dest = this.seBus!,
    } = opts
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.loop = true
    const f = ctx.createBiquadFilter()
    f.type = filterType
    f.frequency.setValueAtTime(freq, time)
    if (freqEnd !== undefined) {
      f.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), time + dur)
    }
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(gain, time + 0.005)
    g.gain.exponentialRampToValueAtTime(0.001, time + dur)
    src.connect(f)
    f.connect(g)
    g.connect(dest)
    src.start(time)
    src.stop(time + dur + 0.05)
  }

  // ---- SE ----

  playSe(key: SeKey, param = 0): void {
    const ctx = this.ctx
    if (!ctx) return
    // iOSのバックグラウンド復帰等で suspended になっていたら復帰させる
    if (ctx.state !== 'running') void ctx.resume()
    const t = ctx.currentTime
    switch (key) {
      case 'ui-click':
        this.tone({ time: t, dur: 0.07, freq: 880, freqEnd: 660, type: 'square', gain: 0.12 })
        break
      case 'swipe':
        this.noise({ time: t, dur: 0.11, gain: 0.18, freq: 600, freqEnd: 2800, q: 2.5 })
        break
      case 'orb': {
        // コンボでペンタトニックを駆け上がる
        const step = Math.min(Math.floor(param), 9)
        const f = semi(523.25, PENTA[step % 5] + 12 * Math.floor(step / 5))
        this.tone({ time: t, dur: 0.12, freq: f, type: 'triangle', gain: 0.22 })
        this.tone({ time: t, dur: 0.1, freq: f * 2, type: 'sine', gain: 0.08 })
        break
      }
      case 'near-miss':
        this.tone({ time: t, dur: 0.09, freq: 220, freqEnd: 1400, type: 'sawtooth', gain: 0.14, filterFreq: 2600, filterQ: 3 })
        this.noise({ time: t, dur: 0.05, gain: 0.1, freq: 5000, q: 1 })
        break
      case 'crash':
        this.noise({ time: t, dur: 0.5, gain: 0.5, filterType: 'lowpass', freq: 3500, freqEnd: 180, q: 0.8 })
        this.tone({ time: t, dur: 0.55, freq: 130, freqEnd: 28, type: 'sine', gain: 0.6 })
        this.tone({ time: t + 0.02, dur: 0.3, freq: 90, freqEnd: 40, type: 'square', gain: 0.18, filterFreq: 400 })
        break
      case 'count':
        this.tone({ time: t, dur: 0.1, freq: 660, type: 'square', gain: 0.14 })
        break
      case 'go':
        this.tone({ time: t, dur: 0.3, freq: 880, type: 'square', gain: 0.16 })
        this.tone({ time: t, dur: 0.3, freq: 1320, type: 'square', gain: 0.1 })
        break
      case 'zone':
        this.tone({ time: t, dur: 0.16, freq: 1046.5, type: 'triangle', gain: 0.2 })
        this.tone({ time: t + 0.1, dur: 0.3, freq: 1568, type: 'triangle', gain: 0.2 })
        break
      case 'record': {
        const notes = [523.25, 659.25, 784, 1046.5]
        notes.forEach((f, i) => {
          this.tone({ time: t + i * 0.09, dur: 0.22, freq: f, type: 'triangle', gain: 0.2 })
        })
        break
      }
    }
  }

  // ---- BGM（先読みステップシーケンサー）----

  startBgm(key: BgmKey): void {
    const ctx = this.ctx
    if (!ctx) return
    if (ctx.state !== 'running') void ctx.resume()
    if (this.currentBgm === key && this.bgmTimer) return
    this.stopBgm(0.15)
    this.currentBgm = key
    this.bgmStep = 0
    this.nextNoteTime = ctx.currentTime + 0.06
    if (this.bgmBus) {
      this.bgmBus.gain.cancelScheduledValues(ctx.currentTime)
      this.bgmBus.gain.setValueAtTime(0, ctx.currentTime)
      this.bgmBus.gain.linearRampToValueAtTime(0.42, ctx.currentTime + 0.8)
    }
    this.bgmTimer = setInterval(() => this.scheduleAhead(), 25)
  }

  stopBgm(fadeSec = 0.5): void {
    const ctx = this.ctx
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer)
      this.bgmTimer = null
    }
    this.currentBgm = null
    if (ctx && this.bgmBus) {
      const g = this.bgmBus.gain
      g.cancelScheduledValues(ctx.currentTime)
      g.setValueAtTime(g.value, ctx.currentTime)
      g.linearRampToValueAtTime(0.0001, ctx.currentTime + fadeSec)
    }
  }

  private stepDuration(key: BgmKey): number {
    // game: 132BPM 16分 / title: 84BPM 8分
    return key === 'game' ? 60 / 132 / 4 : 60 / 84 / 2
  }

  private scheduleAhead(): void {
    const ctx = this.ctx
    const key = this.currentBgm
    if (!ctx || !key) return
    // タブ凍結などで遅れたぶんを過去時刻に一斉スケジュールしない
    if (this.nextNoteTime < ctx.currentTime - 0.1) {
      this.nextNoteTime = ctx.currentTime
    }
    while (this.nextNoteTime < ctx.currentTime + 0.12) {
      this.scheduleStep(key, this.bgmStep, this.nextNoteTime)
      this.bgmStep++
      this.nextNoteTime += this.stepDuration(key)
    }
  }

  private scheduleStep(key: BgmKey, step: number, t: number): void {
    if (key === 'title') this.scheduleTitleStep(step, t)
    else this.scheduleGameStep(step, t)
  }

  private scheduleTitleStep(step: number, t: number): void {
    const bus = this.bgmBus!
    const s16 = step % 16 // 2小節ループ（8分×16）
    // パッド: 小節頭でコード（Am ↔ F）
    if (s16 === 0 || s16 === 8) {
      const chord = s16 === 0 ? [0, 3, 7] : [-4, 0, 3] // Am / F
      for (const n of chord) {
        const f = semi(A2, n)
        this.tone({ time: t, dur: 2.6, freq: f, type: 'sawtooth', gain: 0.05, attack: 0.5, dest: bus, filterFreq: 700 })
        this.tone({ time: t, dur: 2.6, freq: f * 1.005, type: 'sawtooth', gain: 0.04, attack: 0.5, dest: bus, filterFreq: 600 })
      }
    }
    // アルペジオ
    const arp = [0, 7, 12, 10, 7, 15, 12, 7]
    this.tone({ time: t, dur: 0.25, freq: semi(A3, arp[step % 8]), type: 'triangle', gain: 0.06, dest: bus })
    // 静かなハット
    if (step % 2 === 0) {
      this.noise({ time: t, dur: 0.03, gain: 0.03, filterType: 'highpass', freq: 9000, dest: bus })
    }
  }

  private scheduleGameStep(step: number, t: number): void {
    const bus = this.bgmBus!
    const s = step % 16
    const bar = Math.floor(step / 16)
    const hot = this.intensity

    // キック（4つ打ち）
    if (s % 4 === 0) {
      this.tone({ time: t, dur: 0.13, freq: 120, freqEnd: 42, type: 'sine', gain: 0.5, dest: bus })
    }
    // ハット（裏拍、高intensityで16分）
    if (s % 4 === 2 || (hot > 0.6 && s % 2 === 1)) {
      this.noise({ time: t, dur: 0.035, gain: 0.07 + hot * 0.05, filterType: 'highpass', freq: 8000, dest: bus })
    }
    // クラップ
    if (hot > 0.35 && (s === 4 || s === 12)) {
      this.noise({ time: t, dur: 0.09, gain: 0.1, freq: 1900, q: 1.5, dest: bus })
    }
    // ベース（16分、4小節でパターン回転）
    const bassPattern = [0, -1, 0, -1, 3, -1, 0, -1, 5, -1, 3, -1, 0, -1, 10, 7]
    const note = bassPattern[(s + bar * 2) % 16]
    if (note >= 0) {
      this.tone({
        time: t,
        dur: 0.12,
        freq: semi(A1, note),
        type: 'sawtooth',
        gain: 0.3,
        dest: bus,
        filterFreq: 320 + hot * 2400,
        filterQ: 7,
      })
    }
    // リードアルペジオ（intensityで追加）
    if (hot > 0.45 && s % 2 === 0) {
      const lead = [0, 3, 7, 10, 12, 10, 7, 3]
      this.tone({
        time: t,
        dur: 0.1,
        freq: semi(A4, lead[(s / 2 + bar) % 8]),
        type: 'square',
        gain: 0.045 + hot * 0.03,
        dest: bus,
        filterFreq: 3000,
      })
    }
  }
}

export const audio = new AudioEngine()
