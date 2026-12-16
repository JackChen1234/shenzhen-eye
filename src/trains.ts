import * as THREE from 'three'
import { B2F_Y, TRACK_11_X, TRACK_14_X } from './geometry'

export interface TrainTelemetry {
  x: number
  z: number
  speed: number // m/s
  arrivedJustNow: boolean
}

export interface TrainSystem {
  group2026: THREE.Group
  group2126: THREE.Group
  update: (dt: number, elapsed: number) => { line14: TrainTelemetry; line11: TrainTelemetry }
}

/**
 * Builds a sleek 4-car Shenzhen Metro train consist.
 * Line 14: Yellow livery (#F2C94C, GoA4 automated)
 * Line 11: Burgundy/Purple livery (#8C2D6B, Airport Express)
 */
function createMetroTrain(liveryHex: number, weathered = false): THREE.Group {
  const train = new THREE.Group()
  const carLen = 11.4
  const carGap = 0.45
  const carW = 2.75
  const carH = 3.25
  const numCars = 4
  const totalLen = numCars * carLen + (numCars - 1) * carGap

  const bodyMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x5c605a : 0xdde3ea,
    roughness: weathered ? 0.85 : 0.24,
    metalness: weathered ? 0.35 : 0.62,
  })

  const liveryMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x6b6038 : liveryHex,
    roughness: weathered ? 0.88 : 0.3,
    metalness: 0.25,
  })

  const roofMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x3b3f39 : 0x5c6670,
    roughness: 0.7,
    metalness: 0.4,
  })

  const windowMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x1a201c : 0xfff5dc,
    emissive: weathered ? 0x000000 : 0xffebd0,
    emissiveIntensity: weathered ? 0 : 0.72,
    roughness: 0.15,
    metalness: 0.2,
  })

  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.4,
    metalness: 0.5,
  })

  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 })
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b })

  for (let i = 0; i < numCars; i++) {
    const zCenter = -totalLen / 2 + carLen / 2 + i * (carLen + carGap)
    const car = new THREE.Group()
    car.position.z = zCenter

    // Main car body
    const body = new THREE.Mesh(new THREE.BoxGeometry(carW, carH, carLen), bodyMat)
    body.position.y = carH / 2 + 0.52
    car.add(body)

    // Signature horizontal livery band on both sides
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, carLen + 0.02), liveryMat)
      band.position.set(side * (carW / 2 + 0.01), 1.38, 0)
      car.add(band)

      // Upper accent pinstripe
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, carLen + 0.02), liveryMat)
      pin.position.set(side * (carW / 2 + 0.01), 3.42, 0)
      car.add(pin)

      // Illuminated cabin windows (4 bays per car)
      for (let w = 0; w < 4; w++) {
        const wz = -carLen / 2 + 1.55 + w * 2.75
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 1.85), windowMat)
        win.position.set(side * (carW / 2 + 0.015), 2.42, wz)
        car.add(win)
      }
    }

    // Roof fairing & HVAC pods
    const roof = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.84, 0.28, carLen * 0.94), roofMat)
    roof.position.y = carH + 0.64
    car.add(roof)

    // Undercarriage & bogies
    const under = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.78, 0.48, carLen * 0.9), darkFrameMat)
    under.position.y = 0.28
    car.add(under)

    // Flexible gangway bellows between cars
    if (i < numCars - 1) {
      const bellows = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.72, carH * 0.84, carGap + 0.14), darkFrameMat)
      bellows.position.set(0, carH / 2 + 0.48, carLen / 2 + carGap / 2)
      car.add(bellows)
    }

    // Aerodynamic front/rear cab masks, windshields, headlights & tail lights
    if (i === 0 || i === numCars - 1) {
      const endSign = i === 0 ? -1 : 1
      const zEnd = endSign * (carLen / 2 + 0.02)

      // Panoramic dark front mask
      const mask = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.92, 1.55, 0.16), darkFrameMat)
      mask.position.set(0, 2.45, zEnd)
      car.add(mask)

      // Livery nose bumper
      const nose = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.94, 0.72, 0.22), liveryMat)
      nose.position.set(0, 1.15, zEnd + endSign * 0.04)
      car.add(nose)

      if (!weathered) {
        const lampMat = i === 0 ? headlightMat : taillightMat
        for (const lx of [-0.9, 0.9]) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), lampMat)
          lamp.position.set(lx, 1.48, zEnd + endSign * 0.12)
          car.add(lamp)
        }
      }
    }

    train.add(car)
  }

  return train
}

interface TrainRunner {
  mesh: THREE.Group
  x: number
  dir: 1 | -1 // Travel direction along Z
  phase: number
  cycleDuration: number
  prevStopped: boolean
  z: number
  speed: number
}

/**
 * Computes smooth arrival -> station stop -> departure kinematics along Z in [-105, +105].
 */
function updateRunner(r: TrainRunner, dt: number): TrainTelemetry {
  r.phase = (r.phase + dt) % r.cycleDuration
  const t = r.phase

  // Cycle breakdown:
  // 0..9s   : Approach from -100*dir to 0 (decelerating smoothly)
  // 9..15.5s: Dwell at Gangxia North B2F station (z = 0)
  // 15.5..24.5s: Depart from 0 to +100*dir (accelerating smoothly)
  // 24.5..cycleDuration: Off-screen in deep tunnel
  const approachT = 9.0
  const dwellEnd = 15.5
  const departEnd = 24.5
  const dist = 102

  let prevZ = r.z
  let stopped = false

  if (t < approachT) {
    const u = t / approachT
    // Ease-out cubic deceleration to stop at z = 0
    const eased = 1 - Math.pow(1 - u, 3)
    r.z = -r.dir * dist * (1 - eased)
  } else if (t < dwellEnd) {
    r.z = 0
    stopped = true
  } else if (t < departEnd) {
    const u = (t - dwellEnd) / (departEnd - dwellEnd)
    // Ease-in cubic acceleration into tunnel
    const eased = Math.pow(u, 3)
    r.z = r.dir * dist * eased
  } else {
    r.z = r.dir * (dist + 25)
    prevZ = r.z
  }

  r.speed = dt > 0 ? Math.abs(r.z - prevZ) / dt : 0
  r.mesh.position.set(r.x, B2F_Y - 0.35, r.z)

  const arrivedJustNow = stopped && !r.prevStopped
  r.prevStopped = stopped

  return { x: r.x, z: r.z, speed: r.speed, arrivedJustNow }
}

export function buildTrains(): TrainSystem {
  const group2026 = new THREE.Group()
  const group2126 = new THREE.Group()

  // 2026 Line 14 (West Track, Yellow #F2C94C, traveling North -> South, +Z)
  const train14Mesh = createMetroTrain(0xf2c94c, false)
  train14Mesh.rotation.y = Math.PI // Front (-Z local) faces +Z travel direction
  group2026.add(train14Mesh)

  // 2026 Line 11 (East Track, Burgundy #8C2D6B, traveling South -> North, -Z)
  const train11Mesh = createMetroTrain(0x8c2d6c, false)
  group2026.add(train11Mesh)

  const runner14: TrainRunner = {
    mesh: train14Mesh,
    x: TRACK_14_X,
    dir: 1,
    phase: 3.5, // Arrives shortly after user spawns!
    cycleDuration: 30,
    prevStopped: false,
    z: -60,
    speed: 0,
  }

  const runner11: TrainRunner = {
    mesh: train11Mesh,
    x: TRACK_11_X,
    dir: -1,
    phase: 17.5, // Staggered schedule so trains glide past alternately
    cycleDuration: 34,
    prevStopped: false,
    z: 60,
    speed: 0,
  }

  // 2126 Derelict Line 14 Train resting silently inside the B2F glass tunnel
  const derelict = createMetroTrain(0xf2c94c, true)
  derelict.position.set(TRACK_14_X + 0.08, B2F_Y - 0.38, -4.5)
  derelict.rotation.z = 0.045 // Subtle century-old settlement tilt
  derelict.rotation.y = Math.PI + 0.012
  group2126.add(derelict)

  // Faintly pulsing amber emergency LED inside the derelict cab
  const emergencyLight = new THREE.PointLight(0xff9b38, 3.5, 9, 1.8)
  emergencyLight.position.set(TRACK_14_X, B2F_Y + 1.8, 11.5)
  group2126.add(emergencyLight)

  return {
    group2026,
    group2126,
    update(dt: number, elapsed: number) {
      const line14 = updateRunner(runner14, dt)
      const line11 = updateRunner(runner11, dt)

      // Subtle erratic flicker on the 2126 derelict emergency light
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 2.4) * Math.sin(elapsed * 7.3)
      emergencyLight.intensity = pulse > 0.35 ? 2.6 * pulse : 0.25

      return { line14, line11 }
    },
  }
}
