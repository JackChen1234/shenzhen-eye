import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Soundscape } from './audio'
import { FirstPersonController } from './controls'
import { buildFermatDome } from './dome'
import { sampleFloor } from './geometry'
import { buildOvergrowth } from './overgrowth'
import { buildStation } from './station'
import { TimeWarpCompositor } from './timeWarp'
import { buildTrains } from './trains'
import { StationUI } from './ui'

async function init() {
  const canvas = document.querySelector('canvas') as HTMLCanvasElement
  const params = new URLSearchParams(window.location.search)
  const startIn2126 = params.get('year') === '2126'

  let targetAge = startIn2126 ? 1 : 0
  let currentAge = targetAge
  let lastZone: import('./geometry').StationZone = 'b1f'

  const sound = new Soundscape()

  // Renderer setup (WebGL2 with ACES Filmic tone mapping + soft shadows + IBL)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(dpr)
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.92
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  // Image-Based Lighting (IBL): start with RoomEnvironment, then upgrade 2026 reflections
  // with real Wikimedia Gangxia North atrium panorama once loaded
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const fallbackEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.12, 260)

  const ui = new StationUI({
    onInteract: () => sound.start(currentAge),
    onToggleTime: () => toggleEra(),
    onToggleCrouch: () => controller.toggleCrouch(),
    onToggleMute: () => {
      const next = !sound.isMuted()
      sound.setMuted(next)
      return next
    },
    onRestart: () => controller.reset(),
    onJoystick: (nx, ny) => controller.setJoystick(nx, ny),
  })

  const controller = new FirstPersonController(canvas, {
    onInteract: () => sound.start(currentAge),
    onStep: (inWater2126) => sound.playFootstep(currentAge, inWater2126),
    onToggleTime: () => toggleEra(),
    onToggleMute: () => {
      const next = !sound.isMuted()
      sound.setMuted(next)
    },
    onTogglePerf: () => ui.togglePerf(),
    onToggleHelp: () => ui.toggleHelp(),
    onPointerLockChange: (locked) => ui.setPointerLocked(locked),
  })

  function toggleEra() {
    targetAge = targetAge < 0.5 ? 1 : 0
    sound.playTimeWarp(targetAge > 0.5)
  }

  // Progressive build with smooth UI status feedback
  ui.setProgress(18, '正在构建 2026 费马螺旋穹顶与 9 米天窗…')
  await new Promise((r) => requestAnimationFrame(r))

  const scene2026 = new THREE.Scene()
  scene2026.background = new THREE.Color(0x9bc4e6)
  scene2026.fog = new THREE.FogExp2(0xeaf0f5, 0.0042)
  scene2026.environment = fallbackEnvTex
  scene2026.environmentIntensity = 0.52

  // Async upgrade to real Gangxia North atrium reflection map (glass tunnels & glossy columns reflect the real dome)
  new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}real/atrium_env.webp`, (pano) => {
    pano.mapping = THREE.EquirectangularReflectionMapping
    pano.colorSpace = THREE.SRGBColorSpace
    const realEnv = pmrem.fromEquirectangular(pano).texture
    scene2026.environment = realEnv
    pano.dispose()
    pmrem.dispose()
  })

  const dome2026 = buildFermatDome('2026')
  scene2026.add(dome2026.group)
  const station2026 = buildStation('2026')
  scene2026.add(station2026.group)

  ui.setProgress(52, '正在构建 2126 百年时空与亚热带生态…')
  await new Promise((r) => requestAnimationFrame(r))

  const scene2126 = new THREE.Scene()
  scene2126.background = new THREE.Color(0x7ca296)
  scene2126.fog = new THREE.FogExp2(0x88a496, 0.0135)
  scene2126.environment = fallbackEnvTex
  scene2126.environmentIntensity = 0.35

  const dome2126 = buildFermatDome('2126')
  scene2126.add(dome2126.group)
  const station2126 = buildStation('2126')
  scene2126.add(station2126.group)
  const overgrowth = buildOvergrowth()
  scene2126.add(overgrowth.group)

  ui.setProgress(82, '正在调度 14 号线与 11 号线列车…')
  await new Promise((r) => requestAnimationFrame(r))

  const trains = buildTrains()
  scene2026.add(trains.group2026)
  scene2126.add(trains.group2126)

  const compositor = new TimeWarpCompositor(
    Math.floor(window.innerWidth * dpr),
    Math.floor(window.innerHeight * dpr),
    renderer,
    scene2026,
    camera
  )

  window.addEventListener('resize', () => {
    const w = window.innerWidth
    const h = window.innerHeight
    const curDpr = Math.min(window.devicePixelRatio || 1, 2)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(curDpr)
    renderer.setSize(w, h)
    compositor.resize(Math.floor(w * curDpr), Math.floor(h * curDpr))
  })

  ui.setProgress(100, '岗厦北枢纽就绪 · SHENZHEN EYE READY')
  ui.updateEra(currentAge, false)
  ui.setZoneLabel('b1f', currentAge)
  setTimeout(() => ui.markReady(), 220)

  const clock = new THREE.Clock()
  let elapsed = 0

  function animate() {
    requestAnimationFrame(animate)
    const dt = Math.min(0.05, clock.getDelta())
    elapsed += dt

    // Smooth 2.2-second century transition (2026 <-> 2126)
    const diff = targetAge - currentAge
    const transitioning = Math.abs(diff) > 0.001
    if (transitioning) {
      const step = Math.sign(diff) * (dt / 2.2)
      currentAge = Math.abs(step) >= Math.abs(diff) ? targetAge : currentAge + step
      ui.updateEra(currentAge, Math.abs(targetAge - currentAge) > 0.001)
    }

    controller.update(dt, camera)

    const floorInfo = sampleFloor(controller.pos.x, controller.pos.z, controller.pos.y)
    if (floorInfo.zone !== lastZone || transitioning) {
      lastZone = floorInfo.zone
      ui.setZoneLabel(floorInfo.zone, currentAge)
    }

    dome2026.update(elapsed)
    dome2126.update(elapsed)
    station2026.update(elapsed)
    station2126.update(elapsed)
    overgrowth.update(elapsed)
    const trainTelemetry = trains.update(dt, elapsed)

    sound.update(currentAge, controller.pos, controller.yaw, trainTelemetry)

    // Smoothly adapt exposure for 2026 bright sunlight vs 2126 moody shade
    renderer.toneMappingExposure = 1.08 - currentAge * 0.08
    compositor.render(renderer, scene2026, scene2126, camera, currentAge, elapsed)
    ui.updatePerf(dt, renderer)
  }

  animate()
}

void init()
