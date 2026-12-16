import * as THREE from 'three'
import { SPAWN, resolveMovement, sampleFloor } from './geometry'

export interface ControlsCallbacks {
  onInteract: () => void
  onStep: (inWater2126: boolean) => void
  onToggleTime: () => void
  onToggleMute: () => void
  onTogglePerf: () => void
  onToggleHelp: () => void
  onPointerLockChange: (locked: boolean) => void
}

const EYE_STAND = 1.66
const EYE_CROUCH = 1.02
const WALK_SPEED = 4.6
const SPRINT_SPEED = 7.4
const CROUCH_SPEED = 2.6

/**
 * First-person exploration controller supporting:
 * - Desktop: WASD / Arrow keys, Shift sprint, C crouch, Pointer Lock mouse look (+ drag fallback)
 * - Mobile / Touch: Virtual analog joystick (move + outer-ring sprint) + touch-drag look
 * - Smooth B1F <-> Ramp <-> B2F vertical interpolation & realistic head-bob footsteps
 */
export class FirstPersonController {
  public pos = new THREE.Vector3(SPAWN.x, SPAWN.y, SPAWN.z)
  public yaw = SPAWN.yaw
  public pitch = SPAWN.pitch
  public crouched = false
  public locked = false

  private keys = new Set<string>()
  private joyX = 0
  private joyY = 0
  private eyeHeight = EYE_STAND
  private bobPhase = 0
  private stepAccum = 0
  private floorY = SPAWN.y
  private inWater2126 = false

  // Drag look state (for touch or unlocked desktop drag)
  private dragging = false
  private dragPointerId = -1
  private lastDragX = 0
  private lastDragY = 0

  constructor(private canvas: HTMLCanvasElement, private cb: ControlsCallbacks) {
    this.bindDesktop()
    this.bindTouchLook()
  }

  reset() {
    this.pos.set(SPAWN.x, SPAWN.y, SPAWN.z)
    this.yaw = SPAWN.yaw
    this.pitch = SPAWN.pitch
    this.crouched = false
    this.eyeHeight = EYE_STAND
    this.floorY = SPAWN.y
    this.bobPhase = 0
    this.stepAccum = 0
  }

  setJoystick(nx: number, ny: number) {
    this.joyX = nx
    this.joyY = ny
  }

  toggleCrouch(): boolean {
    this.crouched = !this.crouched
    return this.crouched
  }

  private bindDesktop() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return
      const code = e.code
      this.keys.add(code)
      this.cb.onInteract()

      if (code === 'KeyT') this.cb.onToggleTime()
      else if (code === 'KeyC') this.toggleCrouch()
      else if (code === 'KeyR') this.reset()
      else if (code === 'KeyM') this.cb.onToggleMute()
      else if (code === 'KeyP') this.cb.onTogglePerf()
      else if (code === 'KeyH') this.cb.onToggleHelp()
    })

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code)
    })

    window.addEventListener('blur', () => {
      this.keys.clear()
      this.joyX = 0
      this.joyY = 0
    })

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas
      this.cb.onPointerLockChange(this.locked)
    })

    this.canvas.addEventListener('click', () => {
      this.cb.onInteract()
      const isTouch = window.matchMedia('(pointer: coarse)').matches
      if (!isTouch && !this.locked && this.canvas.requestPointerLock) {
        try {
          void this.canvas.requestPointerLock()
        } catch {
          // Fallback to drag look if pointer lock is unavailable
        }
      }
    })

    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return
      this.yaw -= e.movementX * 0.0021
      this.pitch = Math.max(-1.32, Math.min(1.42, this.pitch - e.movementY * 0.0021))
    })
  }

  private bindTouchLook() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.cb.onInteract()
      if (this.locked) return
      if (this.dragPointerId !== -1) return
      this.dragging = true
      this.dragPointerId = e.pointerId
      this.lastDragX = e.clientX
      this.lastDragY = e.clientY
      this.canvas.setPointerCapture(e.pointerId)
    })

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging || e.pointerId !== this.dragPointerId) return
      const dx = e.clientX - this.lastDragX
      const dy = e.clientY - this.lastDragY
      this.lastDragX = e.clientX
      this.lastDragY = e.clientY
      const sens = e.pointerType === 'touch' ? 0.0044 : 0.0032
      this.yaw -= dx * sens
      this.pitch = Math.max(-1.32, Math.min(1.42, this.pitch - dy * sens))
    })

    const endDrag = (e: PointerEvent) => {
      if (e.pointerId === this.dragPointerId) {
        this.dragging = false
        this.dragPointerId = -1
      }
    }
    this.canvas.addEventListener('pointerup', endDrag)
    this.canvas.addEventListener('pointercancel', endDrag)
  }

  update(dt: number, camera: THREE.PerspectiveCamera) {
    // Combine keyboard + virtual joystick movement in camera XZ plane
    let fwd = 0
    let strafe = 0
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1

    fwd -= this.joyY // joystick up is negative Y
    strafe += this.joyX

    const inputMag = Math.min(1, Math.hypot(fwd, strafe))
    const sprinting =
      !this.crouched &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || Math.hypot(this.joyX, this.joyY) > 0.88)

    const speed = this.crouched ? CROUCH_SPEED : sprinting ? SPRINT_SPEED : WALK_SPEED

    if (inputMag > 0.04) {
      const nf = fwd / Math.max(1, Math.hypot(fwd, strafe))
      const ns = strafe / Math.max(1, Math.hypot(fwd, strafe))

      const sinY = Math.sin(this.yaw)
      const cosY = Math.cos(this.yaw)
      // Forward vector is (-sinY, -cosY), Right vector is (cosY, -sinY)
      const moveX = (-sinY * nf + cosY * ns) * speed * dt
      const moveZ = (-cosY * nf - sinY * ns) * speed * dt

      const resolved = resolveMovement(
        this.pos.x + moveX,
        this.pos.z + moveZ,
        this.pos.x,
        this.pos.z,
        this.floorY
      )
      const movedDist = Math.hypot(resolved.x - this.pos.x, resolved.z - this.pos.z)
      this.pos.x = resolved.x
      this.pos.z = resolved.z
      this.floorY = resolved.floor.y
      this.inWater2126 = resolved.floor.inWater2126

      // Walking head-bob & footstep cadence
      this.bobPhase += movedDist * 2.5
      this.stepAccum += movedDist
      const stride = this.crouched ? 1.45 : sprinting ? 2.15 : 1.75
      if (this.stepAccum >= stride) {
        this.stepAccum -= stride
        this.cb.onStep(this.inWater2126)
      }
    } else {
      const sample = sampleFloor(this.pos.x, this.pos.z, this.floorY)
      this.floorY = sample.y
      this.inWater2126 = sample.inWater2126
    }

    // Smooth vertical height & crouch interpolation
    const targetEye = this.crouched ? EYE_CROUCH : EYE_STAND
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 10)
    this.pos.y += (this.floorY - this.pos.y) * Math.min(1, dt * 14)

    const bobY = inputMag > 0.04 ? Math.sin(this.bobPhase * 2) * 0.036 : 0

    camera.position.set(this.pos.x, this.pos.y + this.eyeHeight + bobY, this.pos.z)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = this.yaw
    camera.rotation.x = this.pitch
  }
}
