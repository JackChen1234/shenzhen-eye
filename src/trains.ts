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

function createTrainDestTexture(line: '14' | '11', weathered: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0b0e12'
  ctx.fillRect(0, 0, 256, 64)
  if (!weathered) {
    ctx.fillStyle = line === '14' ? '#ffcf40' : '#ff6b9d'
    ctx.font = '700 26px "PingFang SC", "Inter", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(line === '14' ? '14 往沙田 Shatian' : '11 往碧头 Bitou', 128, 33)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Builds a realistic 4-car Shenzhen Metro train consist.
 * Line 14: Yellow livery (#F2C94C, GoA4 automated)
 * Line 11: Burgundy/Purple livery (#8C2D6B, Airport Express)
 */
function createMetroTrain(liveryHex: number, line: '14' | '11', weathered = false): THREE.Group {
  const train = new THREE.Group()
  const carLen = 11.6
  const carGap = 0.42
  const carW = 2.82
  const carH = 3.22
  const numCars = 4
  const totalLen = numCars * carLen + (numCars - 1) * carGap

  const bodyMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x5c605a : 0xe4e8ee,
    roughness: weathered ? 0.85 : 0.22,
    metalness: weathered ? 0.35 : 0.65,
  })

  const liveryMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x6b6038 : liveryHex,
    roughness: weathered ? 0.88 : 0.28,
    metalness: 0.28,
  })

  const roofMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x3b3f39 : 0x707a84,
    roughness: 0.6,
    metalness: 0.45,
  })

  const windowMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x181e1a : 0x2a3644,
    emissive: weathered ? 0x000000 : 0xffeed6,
    emissiveIntensity: weathered ? 0 : 0.48,
    roughness: 0.1,
    metalness: 0.35,
  })

  const doorGlassMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x161a18 : 0x222c38,
    emissive: weathered ? 0x000000 : 0xffe6c4,
    emissiveIntensity: weathered ? 0 : 0.35,
    roughness: 0.08,
    metalness: 0.4,
  })

  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x14181e,
    roughness: 0.4,
    metalness: 0.55,
  })

  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x343a42,
    roughness: 0.45,
    metalness: 0.82,
  })

  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8e8 })
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a })
  const destTex = createTrainDestTexture(line, weathered)
  const destMat = new THREE.MeshBasicMaterial({ map: destTex })

  for (let i = 0; i < numCars; i++) {
    const zCenter = -totalLen / 2 + carLen / 2 + i * (carLen + carGap)
    const car = new THREE.Group()
    car.position.z = zCenter

    // Main car body + contoured upper roof shoulder
    const body = new THREE.Mesh(new THREE.BoxGeometry(carW, carH, carLen), bodyMat)
    body.position.y = carH / 2 + 0.56
    car.add(body)

    const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.82, 0.22, carLen * 0.98), roofMat)
    roofCrown.position.y = carH + 0.66
    car.add(roofCrown)

    // Twin HVAC units on roof + Pantograph on car 1 & 2
    for (const hz of [-3.1, 3.1]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 2.4), roofMat)
      hvac.position.set(0, carH + 0.88, hz)
      car.add(hvac)
    }
    if (i === 1 || i === 2) {
      const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.2), darkFrameMat)
      pantoBase.position.set(0, carH + 0.84, 0)
      car.add(pantoBase)
      const pantoBow = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.14), darkFrameMat)
      pantoBow.position.set(0, carH + 1.22, 0)
      car.add(pantoBow)
    }

    // Signature waist & cantrail livery stripes + sliding doors + recessed cabin windows
    for (const side of [-1, 1]) {
      const sx = side * (carW / 2 + 0.01)
      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, carLen + 0.02), liveryMat)
      waist.position.set(sx, 1.28, 0)
      car.add(waist)

      const cantrail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, carLen + 0.02), liveryMat)
      cantrail.position.set(sx, 3.55, 0)
      car.add(cantrail)

      // 3 pairs of sliding passenger doors per side
      for (const dz of [-3.6, 0, 3.6]) {
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.02, 1.48), darkFrameMat)
        doorFrame.position.set(sx, 2.15, dz)
        car.add(doorFrame)

        for (const leaf of [-0.36, 0.36]) {
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.94, 0.68), bodyMat)
          door.position.set(sx + side * 0.005, 2.15, dz + leaf)
          car.add(door)

          const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.42), doorGlassMat)
          dWin.position.set(sx + side * 0.01, 2.48, dz + leaf)
          car.add(dWin)
        }
      }

      // 4 wide panoramic passenger windows between doors
      for (const wz of [-4.95, -1.8, 1.8, 4.95]) {
        const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.06, 1.56), darkFrameMat)
        wFrame.position.set(sx, 2.48, wz)
        car.add(wFrame)

        const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 1.46), windowMat)
        win.position.set(sx + side * 0.006, 2.48, wz)
        car.add(win)
      }
    }

    // Undercarriage equipment & 2 rail bogies with steel wheels per car
    const under = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.76, 0.42, carLen * 0.88), darkFrameMat)
    under.position.y = 0.36
    car.add(under)

    for (const bz of [-3.8, 3.8]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 1.8), darkFrameMat)
      bogie.position.set(0, 0.24, bz)
      car.add(bogie)

      for (const wz of [-0.62, 0.62]) {
        for (const wx of [-0.72, 0.72]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14), wheelMat)
          wheel.rotation.z = Math.PI / 2
          wheel.position.set(wx, 0.14, bz + wz)
          car.add(wheel)
        }
      }
    }

    // Flexible gangway bellows between cars
    if (i < numCars - 1) {
      const bellows = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.72, carH * 0.84, carGap + 0.14), darkFrameMat)
      bellows.position.set(0, carH / 2 + 0.52, carLen / 2 + carGap / 2)
      car.add(bellows)
    }

    // Aerodynamic sloped front/rear cab nose + LED destination board + headlamps
    if (i === 0 || i === numCars - 1) {
      const endSign = i === 0 ? -1 : 1
      const zEnd = endSign * (carLen / 2)

      // Tapered aerodynamic cab cowl
      const noseBody = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.96, 2.95, 0.85), bodyMat)
      noseBody.position.set(0, 2.02, zEnd + endSign * 0.38)
      car.add(noseBody)

      // Sloped panoramic dark windshield
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.88, 1.48, 0.16), darkFrameMat)
      windshield.position.set(0, 2.68, zEnd + endSign * 0.74)
      windshield.rotation.x = endSign * 0.16
      car.add(windshield)

      // Glowing LED destination matrix inside upper windshield
      const destBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.34), destMat)
      destBoard.position.set(0, 3.12, zEnd + endSign * 0.82)
      if (endSign < 0) destBoard.rotation.y = Math.PI
      car.add(destBoard)

      // Lower livery nose apron & coupler skirt
      const noseApron = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.98, 0.86, 0.92), liveryMat)
      noseApron.position.set(0, 1.05, zEnd + endSign * 0.42)
      car.add(noseApron)

      const skirt = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.86, 0.42, 0.45), darkFrameMat)
      skirt.position.set(0, 0.44, zEnd + endSign * 0.64)
      car.add(skirt)

      if (!weathered) {
        const lampMat = i === 0 ? headlightMat : taillightMat
        for (const lx of [-0.95, 0.95]) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.12), lampMat)
          lamp.position.set(lx, 1.46, zEnd + endSign * 0.86)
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
  const train14Mesh = createMetroTrain(0xf2c94c, '14', false)
  train14Mesh.rotation.y = Math.PI // Front (-Z local) faces +Z travel direction
  group2026.add(train14Mesh)

  // 2026 Line 11 (East Track, Burgundy #8C2D6B, traveling South -> North, -Z)
  const train11Mesh = createMetroTrain(0x8c2d6c, '11', false)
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
  const derelict = createMetroTrain(0xf2c94c, '14', true)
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
