import * as THREE from 'three'
import { ATRIUM_RADIUS, DOME_BASE_Y, DOME_TOP_Y, SKYLIGHT_RADIUS, SUN_POS, seededRandom } from './geometry'
import { createContactAOTexture, createSkyTexture, loadArtTexture } from './textures'

/**
 * Height of the "Shenzhen Eye" funnel ceiling at radius `r`.
 * The real atrium (48m × 51.2m, column-free) reads as a white vortex: nearly flat
 * near the perimeter, then sweeping steeply upward into the 9m circular oculus.
 */
export function domeHeightAt(r: number): number {
  const t = Math.max(0, Math.min(1, (r - SKYLIGHT_RADIUS) / (ATRIUM_RADIUS - SKYLIGHT_RADIUS)))
  // Concave funnel: steep near the oculus, flattening toward the perimeter.
  const funnel = Math.pow(1 - t, 2.1)
  return DOME_BASE_Y + (DOME_TOP_Y - DOME_BASE_Y) * funnel
}

export interface DomeBuildResult {
  group: THREE.Group
  update: (elapsed: number) => void
}

/** Pushes one ribbon (top edge + bottom edge strip) into flat arrays. */
function pushRibbon(
  pos: number[],
  idx: number[],
  top: THREE.Vector3[],
  depthAt: (i: number) => number
) {
  const base = pos.length / 3
  for (let i = 0; i < top.length; i++) {
    const p = top[i]
    const d = depthAt(i)
    pos.push(p.x, p.y, p.z, p.x, p.y - d, p.z)
  }
  for (let i = 0; i < top.length - 1; i++) {
    const a = base + i * 2
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
}

/**
 * Builds the Gangxia North "Shenzhen Eye" ceiling:
 * - Two opposing Fermat-spiral families of slender white aluminum louver fins
 *   (the "tens of thousands of lines" converging into the eye), merged into one mesh.
 * - An opaque white ceiling shell behind the fins, so daylight only enters via the oculus.
 * - The 9m glazed oculus with radial mullions, a white light-well throat and LED halo.
 * - Sculpted white trumpet columns at the atrium perimeter (the centre stays column-free).
 * - Futian CBD towers visible when looking straight up through the oculus.
 */
export function buildFermatDome(era: '2026' | '2126'): DomeBuildResult {
  const is2126 = era === '2126'
  const group = new THREE.Group()
  const rand = seededRandom(is2126 ? 42126 : 42026)

  const finMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x77776c : 0xd2d6dc,
    roughness: is2126 ? 0.85 : 0.48,
    metalness: is2126 ? 0.2 : 0.16,
    side: THREE.DoubleSide,
  })

  // Recessed shadow-gap ceiling shell behind the spiral ribs so the Fermat lattice pops cleanly
  const shellMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x4c4f47 : 0x6b737d,
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
  })

  const whiteMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x6e6d63 : 0xdde1e6,
    roughness: is2126 ? 0.88 : 0.42,
    metalness: 0.1,
  })

  // 1. Sky dome (AI Makoto-Shinkai cumulus sky in 2026; humid subtropical haze in 2126)
  const skyMap = is2126 ? createSkyTexture('2126') : loadArtTexture('sky_2026.webp')
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(140, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ map: skyMap, side: THREE.BackSide, depthWrite: false, fog: false })
  )
  sky.position.y = DOME_TOP_Y - 2
  sky.renderOrder = -1
  group.add(sky)

  // 2. Futian CBD skyline around the sunken plaza (seen when gazing up through the eye)
  const towerMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5d6b62 : 0x8fa6ba,
    roughness: is2126 ? 0.9 : 0.18,
    metalness: is2126 ? 0.1 : 0.75,
    fog: false,
  })
  const towers: [number, number, number, number][] = [
    // angle, distance, height, width
    [0.4, 70, 190, 18], // Ping An–like supertall
    [1.3, 55, 110, 16],
    [2.1, 62, 140, 20],
    [2.9, 48, 85, 22],
    [3.6, 66, 125, 17],
    [4.3, 52, 95, 24],
    [5.0, 72, 160, 19],
    [5.7, 58, 105, 21],
  ]
  for (const [a, d, h, w] of towers) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerMat)
    tower.position.set(Math.cos(a) * d, DOME_TOP_Y + h / 2 - 1, Math.sin(a) * d)
    tower.rotation.y = a
    group.add(tower)
    if (is2126) {
      // Vegetated crowns on the century-old towers
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(w * 0.7, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.9, fog: false })
      )
      crown.position.set(tower.position.x, DOME_TOP_Y + h - 1, tower.position.z)
      crown.scale.y = 0.45
      group.add(crown)
    }
  }

  // 3. Opaque ceiling shell (segmented so 2126 can lose panels to decay)
  const r0 = SKYLIGHT_RADIUS
  const r1 = ATRIUM_RADIUS + 0.6
  {
    const pos: number[] = []
    const idx: number[] = []
    const bands = 28
    const segs = 96
    const shellLift = 0.04
    for (let b = 0; b < bands; b++) {
      const ra = r0 + ((r1 - r0) * b) / bands
      const rb = r0 + ((r1 - r0) * (b + 1)) / bands
      const ya = domeHeightAt(ra) + shellLift
      const yb = domeHeightAt(rb) + shellLift
      for (let s = 0; s < segs; s++) {
        if (is2126 && b < 18 && rand() < 0.16) continue
        const t0 = (s / segs) * Math.PI * 2
        const t1 = ((s + 1) / segs) * Math.PI * 2
        const v = pos.length / 3
        pos.push(
          Math.cos(t0) * ra, ya, Math.sin(t0) * ra,
          Math.cos(t1) * ra, ya, Math.sin(t1) * ra,
          Math.cos(t1) * rb, yb, Math.sin(t1) * rb,
          Math.cos(t0) * rb, yb, Math.sin(t0) * rb
        )
        idx.push(v, v + 1, v + 2, v, v + 2, v + 3)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const shell = new THREE.Mesh(geo, shellMat)
    shell.castShadow = true
    shell.receiveShadow = true
    group.add(shell)
  }

  // 4. Dense Fermat-spiral louver fins (two opposing families -> diamond lattice)
  {
    const pos: number[] = []
    const idx: number[] = []
    const arms = is2126 ? 64 : 72
    const steps = 64
    const sweep = Math.PI * 0.95
    for (const dir of [-1, 1]) {
      for (let i = 0; i < arms; i++) {
        if (is2126 && rand() < 0.22) continue // fallen fins
        const base = (i / arms) * Math.PI * 2
        const pts: THREE.Vector3[] = []
        // In 2126 some fins hang broken partway along their length
        const endU = is2126 && rand() < 0.3 ? 0.35 + rand() * 0.5 : 1
        for (let s = 0; s <= steps; s++) {
          const u = (s / steps) * endU
          const r = r0 + (r1 - r0) * u
          // Fermat spiral: angle grows with r² so lines tighten toward the eye
          const f = (r * r - r0 * r0) / (r1 * r1 - r0 * r0)
          const a = base + dir * sweep * Math.sqrt(f)
          pts.push(new THREE.Vector3(Math.cos(a) * r, domeHeightAt(r) - 0.02, Math.sin(a) * r))
        }
        // Fins are shallower at the eye and deeper at the perimeter
        pushRibbon(pos, idx, pts, (k) => 0.22 + 0.48 * (k / steps))
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const fins = new THREE.Mesh(geo, finMat)
    fins.castShadow = true
    fins.receiveShadow = true
    group.add(fins)
  }

  // 5. Concentric ring beams that the fins frame into
  for (const r of [7.5, 12, 17.5, ATRIUM_RADIUS + 0.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 6, 128), whiteMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = domeHeightAt(r) - 0.62
    group.add(ring)
  }

  // 6. The 9m oculus: white throat, glazed cap with mullions, LED halo
  const throat = new THREE.Mesh(
    new THREE.CylinderGeometry(SKYLIGHT_RADIUS, SKYLIGHT_RADIUS, 1.6, 64, 1, true),
    new THREE.MeshStandardMaterial({ color: is2126 ? 0x5a5a50 : 0xffffff, roughness: 0.6, side: THREE.DoubleSide })
  )
  throat.position.y = DOME_TOP_Y + 0.8
  throat.castShadow = true
  group.add(throat)

  const oculusLip = new THREE.Mesh(new THREE.TorusGeometry(SKYLIGHT_RADIUS, 0.18, 10, 96), whiteMat)
  oculusLip.rotation.x = Math.PI / 2
  oculusLip.position.y = DOME_TOP_Y
  group.add(oculusLip)

  if (!is2126) {
    const capGlass = new THREE.Mesh(
      new THREE.CircleGeometry(SKYLIGHT_RADIUS, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf6ff,
        roughness: 0.05,
        transmission: 0,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
    capGlass.rotation.x = -Math.PI / 2
    capGlass.position.y = DOME_TOP_Y + 1.6
    group.add(capGlass)
  }

  // Radial mullions + inner ring of the glazed cap (partly collapsed in 2126)
  const mullionMat = new THREE.MeshStandardMaterial({ color: is2126 ? 0x3f3f38 : 0xdfe3e6, roughness: 0.4, metalness: 0.6 })
  for (let i = 0; i < 16; i++) {
    if (is2126 && rand() < 0.35) continue
    const a = (i / 16) * Math.PI
    const bar = new THREE.Mesh(new THREE.BoxGeometry(SKYLIGHT_RADIUS * 2, 0.08, 0.1), mullionMat)
    bar.position.y = DOME_TOP_Y + 1.6
    bar.rotation.y = a
    bar.castShadow = true
    group.add(bar)
  }
  for (const rr of [SKYLIGHT_RADIUS * 0.4, SKYLIGHT_RADIUS * 0.75]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.06, 6, 64), mullionMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = DOME_TOP_Y + 1.6
    ring.castShadow = true
    group.add(ring)
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(SKYLIGHT_RADIUS - 0.05, 0.06, 8, 96),
    new THREE.MeshBasicMaterial({ color: is2126 ? 0x4a5245 : 0xfff6e6 })
  )
  halo.rotation.x = Math.PI / 2
  halo.position.y = DOME_TOP_Y - 0.15
  group.add(halo)

  // 7. Sculpted white trumpet columns flaring into the ceiling at the atrium perimeter
  const colCount = 8
  const colR = ATRIUM_RADIUS - 1.6
  const ceilAtCol = domeHeightAt(colR) - 0.3
  const profile: THREE.Vector2[] = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const y = t * ceilAtCol
    // Slim shaft, then an elegant trumpet flare in the top third
    const flare = Math.pow(Math.max(0, (t - 0.55) / 0.45), 2.4)
    profile.push(new THREE.Vector2(0.62 + flare * 2.6, y))
  }
  const colGeo = new THREE.LatheGeometry(profile, 40)
  const aoTex = createContactAOTexture()
  const colAOMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  })
  for (let i = 0; i < colCount; i++) {
    const a = ((i + 0.5) / colCount) * Math.PI * 2
    const cx = Math.cos(a) * colR
    const cz = Math.sin(a) * colR
    const col = new THREE.Mesh(colGeo, whiteMat)
    col.position.set(cx, 0, cz)
    col.castShadow = true
    col.receiveShadow = true
    group.add(col)

    // Grounding Contact AO shadow ring at column base
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), colAOMat)
    ao.rotation.x = -Math.PI / 2
    ao.position.set(cx, 0.006, cz)
    group.add(ao)
  }

  // 8. Soft golden-hour volumetric shaft aligned with the 16:30 sun through the oculus
  const sunDir = new THREE.Vector3(SUN_POS.x, SUN_POS.y, SUN_POS.z).normalize()
  const beamLen = 28
  const beamGeo = new THREE.CylinderGeometry(SKYLIGHT_RADIUS * 0.94, SKYLIGHT_RADIUS * 1.25, beamLen, 48, 1, true)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(is2126 ? 0xcfe8b0 : 0xffd596) },
      uIntensity: { value: is2126 ? 0.16 : 0.095 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float facing = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.55);
        float fade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float motes = 0.84 + 0.16 * sin(vUv.x * 50.0 + uTime * 0.3);
        gl_FragColor = vec4(uColor, facing * fade * motes * uIntensity);
      }
    `,
  })
  const beam = new THREE.Mesh(beamGeo, beamMat)
  const top = new THREE.Vector3(0, DOME_TOP_Y + 1.2, 0)
  beam.position.copy(top).addScaledVector(sunDir, -beamLen / 2)
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sunDir)
  group.add(beam)

  // Subtle sunlit Tyndall dust motes dancing inside the 2026 golden sunbeam (anime atmosphere)
  let moteMat: THREE.ShaderMaterial | null = null
  if (!is2126) {
    const moteCount = 140
    const mPos = new Float32Array(moteCount * 3)
    const mPhase = new Float32Array(moteCount)
    for (let i = 0; i < moteCount; i++) {
      const a = rand() * Math.PI * 2
      const r = rand() * 8.5
      mPos[i * 3] = Math.cos(a) * r - 2.5
      mPos[i * 3 + 1] = 1.0 + rand() * 14.0
      mPos[i * 3 + 2] = Math.sin(a) * r + 2.0
      mPhase[i] = rand() * Math.PI * 2
    }
    const mGeo = new THREE.BufferGeometry()
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3))
    mGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1))
    moteMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.35 + aPhase) * 0.35;
          p.x += cos(uTime * 0.25 + aPhase) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(18.0 / -mv.z, 1.5, 4.5);
          vAlpha = 0.22 + 0.32 * sin(uTime * 1.4 + aPhase);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(1.0, 0.9, 0.68, smoothstep(0.5, 0.05, d) * vAlpha);
        }
      `,
    })
    group.add(new THREE.Points(mGeo, moteMat))
  }

  return {
    group,
    update(elapsed: number) {
      beamMat.uniforms.uTime.value = elapsed
      if (moteMat) moteMat.uniforms.uTime.value = elapsed
    },
  }
}
