import type { WebGLRenderer } from 'three'

export interface UIHooks {
  onToggleTime: () => void
  onToggleCrouch: () => boolean
  onToggleMute: () => boolean
  onRestart: () => void
  onJoystick: (nx: number, ny: number) => void
  onInteract: () => void
}

/**
 * Manages the bilingual Shenzhen Metro HUD, loading screen, era indicator,
 * live FPS sparkline monitor, desktop guide, and mobile touch controls.
 */
export class StationUI {
  private yearEl = document.getElementById('year')!
  private eraEl = document.getElementById('era')!
  private destEl = document.getElementById('destination')!
  private crossBtn = document.getElementById('cross') as HTMLButtonElement
  private mobileCrossBtn = document.getElementById('mobileCross') as HTMLButtonElement
  private returnHint = document.getElementById('returnHint') as HTMLButtonElement
  private progressEl = document.getElementById('loadBar')!
  private statusEl = document.getElementById('status')!

  // Perf monitor elements
  private perfFpsEl = document.getElementById('perfFps')!
  private perfFrameEl = document.getElementById('perfFrame')!
  private perfDrawsEl = document.getElementById('perfDraws')!
  private perfTrisEl = document.getElementById('perfTris')!
  private perfResEl = document.getElementById('perfRes')!
  private perfLine = document.getElementById('perfLine')!
  private perfFill = document.getElementById('perfFill')!

  private fpsHistory: number[] = []
  private perfVisible = false
  private helpVisible = true
  private perfTimer = 0
  private frameCount = 0
  private frameMsAccum = 0

  constructor(private hooks: UIHooks) {
    this.detectMobile()
    this.bindButtons()
    this.bindJoystick()
    this.updateEra(0, false)
  }

  private detectMobile() {
    const isCoarse =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0
    if (isCoarse) {
      document.body.classList.add('mobile')
    }
  }

  private bindButtons() {
    this.crossBtn.addEventListener('click', () => {
      this.hooks.onInteract()
      this.hooks.onToggleTime()
    })
    this.mobileCrossBtn.addEventListener('click', () => {
      this.hooks.onInteract()
      this.hooks.onToggleTime()
    })
    this.returnHint.addEventListener('click', () => {
      this.hooks.onInteract()
      this.hooks.onToggleTime()
    })

    const btnCrouch = document.getElementById('btnCrouch') as HTMLButtonElement
    btnCrouch.addEventListener('click', () => {
      this.hooks.onInteract()
      const crouched = this.hooks.onToggleCrouch()
      btnCrouch.setAttribute('aria-pressed', String(crouched))
    })

    const btnMute = document.getElementById('btnMute') as HTMLButtonElement
    btnMute.addEventListener('click', () => {
      this.hooks.onInteract()
      const muted = this.hooks.onToggleMute()
      btnMute.setAttribute('aria-pressed', String(muted))
    })

    const btnRestart = document.getElementById('btnRestart') as HTMLButtonElement
    btnRestart.addEventListener('click', () => {
      this.hooks.onInteract()
      this.hooks.onRestart()
    })

    const btnPerf = document.getElementById('btnPerf') as HTMLButtonElement
    btnPerf.addEventListener('click', () => {
      this.hooks.onInteract()
      const on = this.togglePerf()
      btnPerf.setAttribute('aria-pressed', String(on))
    })
  }

  private bindJoystick() {
    const stick = document.getElementById('stick')!
    const knob = document.getElementById('stickKnob')!
    let activeId = -1
    const maxR = 34

    const updateStick = (clientX: number, clientY: number) => {
      const rect = stick.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      let dx = clientX - cx
      let dy = clientY - cy
      const dist = Math.hypot(dx, dy)
      if (dist > maxR) {
        dx = (dx / dist) * maxR
        dy = (dy / dist) * maxR
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`
      this.hooks.onJoystick(dx / maxR, dy / maxR)
    }

    stick.addEventListener('pointerdown', (e) => {
      e.stopPropagation()
      this.hooks.onInteract()
      activeId = e.pointerId
      stick.classList.add('active')
      stick.setPointerCapture(e.pointerId)
      updateStick(e.clientX, e.clientY)
    })

    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId) return
      e.stopPropagation()
      updateStick(e.clientX, e.clientY)
    })

    const release = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return
      activeId = -1
      stick.classList.remove('active')
      knob.style.transform = 'translate(0px, 0px)'
      this.hooks.onJoystick(0, 0)
    }
    stick.addEventListener('pointerup', release)
    stick.addEventListener('pointercancel', release)
  }

  setProgress(pct: number, label: string) {
    this.progressEl.style.width = `${Math.round(pct)}%`
    this.statusEl.textContent = label
  }

  markReady() {
    this.crossBtn.disabled = false
    this.mobileCrossBtn.hidden = false
    document.body.classList.add('ready')
  }

  setPointerLocked(locked: boolean) {
    document.body.classList.toggle('locked', locked)
  }

  setZoneLabel(zone: import('./geometry').StationZone, age: number) {
    const labels: Record<import('./geometry').StationZone, string> = {
      b1f: 'B1F 深圳之眼 · 费马螺旋中庭',
      'b1f-line2': 'B1F 东区 · 2/8号线站台 (赤湾/小梅沙)',
      'b1f-west': 'B1F 西区 · 深圳之眼商业街',
      ramp: 'B1F ↔ B2F 换乘步梯 / 扶梯',
      b2f: 'B2F 玻璃隧道 · 14号线 / 11号线站台',
      'ramp-b3f': 'B2F ↔ B3F 10号线换乘通道',
      b3f: 'B3F 深层站台 · 10号线 (福田口岸/双拥街)',
    }
    const levelText = labels[zone]
    this.eraEl.textContent = age > 0.5 ? `百年回响 · ${levelText}` : levelText
  }

  updateEra(age: number, transitioning: boolean) {
    const year = Math.round(2026 + age * 100)
    this.yearEl.textContent = String(year)
    document.body.classList.toggle('future', age > 0.5)
    document.body.classList.toggle('transitioning', transitioning)

    const targetFuture = age < 0.5
    this.destEl.textContent = targetFuture ? '穿越至 2126' : '返回 2026'
    this.mobileCrossBtn.textContent = targetFuture ? '穿越 2126' : '返回 2026'
    this.returnHint.classList.toggle('show', age > 0.85 && !transitioning)
  }

  togglePerf(): boolean {
    this.perfVisible = !this.perfVisible
    document.body.classList.toggle('perf', this.perfVisible)
    return this.perfVisible
  }

  toggleHelp() {
    this.helpVisible = !this.helpVisible
    document.body.classList.toggle('help', this.helpVisible)
  }

  updatePerf(dt: number, renderer: WebGLRenderer) {
    if (!this.perfVisible) return
    this.frameCount++
    this.frameMsAccum += dt * 1000
    this.perfTimer += dt

    if (this.perfTimer >= 0.25) {
      const fps = Math.round(this.frameCount / this.perfTimer)
      const ms = this.frameMsAccum / Math.max(1, this.frameCount)
      this.perfFpsEl.textContent = `${fps} FPS`
      this.perfFrameEl.textContent = `${ms.toFixed(1)} ms`
      this.perfDrawsEl.textContent = String(renderer.info.render.calls)
      this.perfTrisEl.textContent = `${(renderer.info.render.triangles / 1000).toFixed(1)}k`
      this.perfResEl.textContent = `${renderer.domElement.width}×${renderer.domElement.height}`

      this.fpsHistory.push(Math.min(120, fps))
      if (this.fpsHistory.length > 44) this.fpsHistory.shift()

      const pts = this.fpsHistory
        .map((v, i) => {
          const x = (i / 43) * 172
          const y = 26 - (Math.min(90, v) / 90) * 24
          return `${x.toFixed(1)},${y.toFixed(1)}`
        })
        .join(' ')
      this.perfLine.setAttribute('points', pts)
      this.perfFill.setAttribute('points', `0,26 ${pts} 172,26`)

      this.perfTimer = 0
      this.frameCount = 0
      this.frameMsAccum = 0
    }
  }
}
