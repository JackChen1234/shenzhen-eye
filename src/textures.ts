import * as THREE from 'three'
import { seededRandom } from './geometry'

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

function toTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 8
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Polished warm-beige granite floor slabs for 2026 Gangxia North concourse,
 * with procedural roughnessMap and normalMap for tile seams.
 */
export function createTerrazzoTextures(weathered = false) {
  const size = 512
  const [c, ctx] = makeCanvas(size, size)
  const [rc, rctx] = makeCanvas(size, size)
  const [nc, nctx] = makeCanvas(size, size)
  const rand = seededRandom(weathered ? 2126 : 2026)

  // Warm light-beige granite base in 2026 (real Gangxia North concourse tone)
  ctx.fillStyle = weathered ? '#686b63' : '#e6e1d7'
  ctx.fillRect(0, 0, size, size)

  rctx.fillStyle = weathered ? '#b8b8b8' : '#323232'
  rctx.fillRect(0, 0, size, size)

  // Flat neutral normal (128, 128, 255)
  nctx.fillStyle = 'rgb(128, 128, 255)'
  nctx.fillRect(0, 0, size, size)

  // Subtle granite mineral flecks
  const flecks = weathered ? 2200 : 3200
  for (let i = 0; i < flecks; i++) {
    const x = rand() * size
    const y = rand() * size
    const r = 0.7 + rand() * 2.1
    const v = weathered ? 60 + Math.floor(rand() * 75) : 185 + Math.floor(rand() * 58)
    ctx.fillStyle = `rgba(${v + 4},${v},${v - 8},0.42)`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Tile grid (4x4 large architectural slabs) with beveled normal seams
  const step = size / 4
  ctx.strokeStyle = weathered ? 'rgba(32,38,28,0.65)' : 'rgba(156,150,140,0.48)'
  ctx.lineWidth = weathered ? 3 : 2
  rctx.strokeStyle = '#dcdcdc'
  rctx.lineWidth = 3
  for (let i = 0; i <= 4; i++) {
    const p = i * step
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke()
    rctx.beginPath(); rctx.moveTo(p, 0); rctx.lineTo(p, size); rctx.stroke()
    rctx.beginPath(); rctx.moveTo(0, p); rctx.lineTo(size, p); rctx.stroke()

    // Normal bevel edges along tile seams
    nctx.fillStyle = 'rgb(96, 128, 255)'
    nctx.fillRect(Math.max(0, p - 2), 0, 2, size)
    nctx.fillStyle = 'rgb(160, 128, 255)'
    nctx.fillRect(p, 0, 2, size)
    nctx.fillStyle = 'rgb(128, 96, 255)'
    nctx.fillRect(0, Math.max(0, p - 2), size, 2)
    nctx.fillStyle = 'rgb(128, 160, 255)'
    nctx.fillRect(0, p, size, 2)
  }

  if (weathered) {
    // Moss seams & cracks for 2126
    for (let i = 0; i < 45; i++) {
      const x = rand() * size
      const y = rand() * size
      const rad = 14 + rand() * 44
      const g = ctx.createRadialGradient(x, y, 2, x, y, rad)
      g.addColorStop(0, 'rgba(52, 86, 44, 0.55)')
      g.addColorStop(1, 'rgba(52, 86, 44, 0)')
      ctx.fillStyle = g
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)

      const rg = rctx.createRadialGradient(x, y, 2, x, y, rad)
      rg.addColorStop(0, 'rgba(235,235,235,0.7)')
      rg.addColorStop(1, 'rgba(235,235,235,0)')
      rctx.fillStyle = rg
      rctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }

    // Cracks
    ctx.strokeStyle = 'rgba(26, 28, 22, 0.65)'
    ctx.lineWidth = 1.5
    for (let i = 0; i < 16; i++) {
      let cx = rand() * size
      let cy = rand() * size
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      for (let s = 0; s < 6; s++) {
        cx += (rand() - 0.5) * 48
        cy += (rand() - 0.5) * 48
        ctx.lineTo(cx, cy)
      }
      ctx.stroke()
    }
  }

  return {
    map: toTexture(c, 10, 10, true),
    roughnessMap: toTexture(rc, 10, 10, false),
    normalMap: toTexture(nc, 10, 10, false),
  }
}

/**
 * Architectural steel / concrete wall texture (clean white in 2026, oxidized patina in 2126).
 */
export function createSteelTexture(weathered = false): THREE.CanvasTexture {
  const size = 256
  const [c, ctx] = makeCanvas(size, size)
  const rand = seededRandom(weathered ? 9926 : 1026)

  ctx.fillStyle = weathered ? '#6f6c64' : '#eceef0'
  ctx.fillRect(0, 0, size, size)

  // Fine brushed grain
  for (let i = 0; i < 400; i++) {
    const y = rand() * size
    const alpha = weathered ? 0.12 : 0.04
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(40,45,50,${alpha})`
    ctx.fillRect(0, y, size, 1 + rand() * 2)
  }

  if (weathered) {
    // Rust & rain streaks
    for (let i = 0; i < 38; i++) {
      const x = rand() * size
      const y = rand() * size
      const w = 6 + rand() * 26
      const h = 30 + rand() * 90
      const g = ctx.createLinearGradient(x, y, x, y + h)
      const isMoss = rand() > 0.62
      g.addColorStop(0, isMoss ? 'rgba(58,84,48,0.45)' : 'rgba(122,72,42,0.5)')
      g.addColorStop(1, 'rgba(80,60,45,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, y, w, h)
    }
  }

  return toTexture(c, 2, 2, true)
}

/**
 * Shenzhen Metro Gangxia North Station wayfinding overhead sign canvas.
 */
export function createStationSignTexture(weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256)

  // Deep slate-charcoal transit header panel
  ctx.fillStyle = weathered ? '#232824' : '#141c24'
  ctx.fillRect(0, 0, 1024, 256)

  // Subtle top accent bar
  ctx.fillStyle = weathered ? '#6e5e32' : '#f2c94c'
  ctx.fillRect(0, 0, 1024, 8)

  // Shenzhen Metro 4-line badges: 2/8 (Orange), 10 (Pink), 11 (Burgundy), 14 (Yellow)
  const badges = [
    { label: '2', color: '#d96b27', text: '#fff' },
    { label: '10', color: '#e95d88', text: '#fff' },
    { label: '11', color: '#7b265c', text: '#fff' },
    { label: '14', color: '#f2c94c', text: '#1a1a1a' },
  ]

  let bx = 46
  for (const b of badges) {
    ctx.fillStyle = b.color
    ctx.beginPath()
    ctx.roundRect(bx, 68, 72, 72, 14)
    ctx.fill()
    ctx.fillStyle = b.text
    ctx.font = '700 36px "Inter", "PingFang SC", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(b.label, bx + 36, 106)
    bx += 86
  }

  // Station Name
  ctx.textAlign = 'left'
  ctx.fillStyle = weathered ? '#aeb4ab' : '#f6f8fa'
  ctx.font = '700 66px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('岗厦北站 · 深圳之眼', 415, 104)

  ctx.fillStyle = weathered ? '#7c847a' : '#a8b7c7'
  ctx.font = '500 28px "Inter", sans-serif'
  ctx.fillText('GANGXIA NORTH HUB  ·  SHENZHEN EYE', 418, 168)

  // Direction arrows
  ctx.fillStyle = weathered ? '#8e8462' : '#f2c94c'
  ctx.font = '600 22px "PingFang SC", sans-serif'
  ctx.fillText('← 14号线 沙田 / 岗厦北   |   11号线 碧头 / 机场北 →', 418, 214)

  if (weathered) {
    // Grime & moss streaks over the old sign
    const rand = seededRandom(5512)
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rand() > 0.4 ? 'rgba(36, 52, 30, 0.32)' : 'rgba(18, 20, 18, 0.38)'
      ctx.fillRect(rand() * 1024, rand() * 256, 12 + rand() * 64, 18 + rand() * 90)
    }
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * B2F Platform LED arrival board texture (Line 14 Yellow or Line 11 Burgundy).
 */
export function createPlatformBoardTexture(line: '14' | '11', weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 192)
  const is14 = line === '14'
  const accent = is14 ? '#f2c94c' : '#9c3678'

  ctx.fillStyle = weathered ? '#171a18' : '#0c1117'
  ctx.fillRect(0, 0, 768, 192)

  ctx.fillStyle = weathered ? '#484a42' : accent
  ctx.fillRect(0, 0, 18, 192)

  if (!weathered) {
    // Line badge
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.roundRect(40, 38, 84, 58, 10)
    ctx.fill()
    ctx.fillStyle = is14 ? '#151515' : '#ffffff'
    ctx.font = '700 34px "Inter", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(line, 82, 68)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#f5f7fa'
    ctx.font = '700 34px "PingFang SC", "Noto Sans SC", sans-serif'
    ctx.fillText(is14 ? '14号线  往 沙田方向' : '11号线  往 机场北 / 碧头', 146, 66)

    ctx.fillStyle = '#9db0c4'
    ctx.font = '500 22px "Inter", sans-serif'
    ctx.fillText(is14 ? 'LINE 14  TO SHATIAN  ·  GoA4 AUTOMATED' : 'LINE 11  AIRPORT EXPRESS  ·  TO BITOU', 146, 104)

    // Live ETA LED
    ctx.fillStyle = '#5ef2a0'
    ctx.font = '600 24px "PingFang SC", monospace'
    ctx.fillText(is14 ? '本次列车 进站中   ·   下班 02:30' : '本次列车 01:15   ·   下班 04:00', 42, 156)
  } else {
    // Dark cracked screen with faint dead pixels
    ctx.fillStyle = 'rgba(120, 130, 115, 0.25)'
    ctx.font = '600 30px "PingFang SC", sans-serif'
    ctx.fillText(is14 ? '14号线  [信号中断]' : '11号线  [已停运]', 48, 86)
    ctx.strokeStyle = 'rgba(200,220,210,0.18)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(420, 0); ctx.lineTo(510, 96); ctx.lineTo(475, 192)
    ctx.moveTo(510, 96); ctx.lineTo(660, 145)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Platform Screen Door (PSD) continuous route-map fascia for Line 14 & Line 11.
 */
export function createPSDHeaderTexture(line: '14' | '11', weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 128)
  const is14 = line === '14'
  const accent = is14 ? '#f2c94c' : '#8f2d6c'

  ctx.fillStyle = weathered ? '#252824' : '#f4f5f7'
  ctx.fillRect(0, 0, 1024, 128)

  // Colored line stripe along top
  ctx.fillStyle = weathered ? '#4e5045' : accent
  ctx.fillRect(0, 0, 1024, 24)

  if (!weathered) {
    // Route line bar with station dots
    ctx.fillStyle = accent
    ctx.fillRect(48, 72, 928, 6)

    const stations = is14
      ? ['岗厦北', '黄木岗', '罗湖北', '布吉', '石芽岭', '大运', '锦龙', '沙田']
      : ['碧头', '松岗', '沙井', '机场', '宝安', '前海湾', '车公庙', '福田', '岗厦北']

    stations.forEach((name, idx) => {
      const x = 68 + (idx / (stations.length - 1)) * 888
      const isCurrent = name === '岗厦北'
      ctx.beginPath()
      ctx.arc(x, 75, isCurrent ? 11 : 7, 0, Math.PI * 2)
      ctx.fillStyle = isCurrent ? '#e63946' : '#ffffff'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = isCurrent ? '#ffffff' : accent
      ctx.stroke()

      ctx.fillStyle = isCurrent ? '#11161c' : '#3a424d'
      ctx.font = isCurrent ? '700 20px "PingFang SC", sans-serif' : '500 17px "PingFang SC", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(name, x, 108)
    })

    // Line title
    ctx.textAlign = 'left'
    ctx.fillStyle = '#182028'
    ctx.font = '700 22px "PingFang SC", sans-serif'
    ctx.fillText(is14 ? '14号线 · 岗厦北 Gangxia North' : '11号线 · 岗厦北 Gangxia North', 48, 52)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

/**
 * Customer Service Center (客服中心) & City Hub commercial signage.
 */
export function createServiceSignTexture(label: string, sub: string, weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128)
  ctx.fillStyle = weathered ? '#202420' : '#131b24'
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = weathered ? '#52584a' : '#f2c94c'
  ctx.fillRect(0, 118, 512, 10)

  ctx.textAlign = 'center'
  ctx.fillStyle = weathered ? '#8e948a' : '#ffffff'
  ctx.font = '700 40px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(label, 256, 58)

  ctx.fillStyle = weathered ? '#687066' : '#a8b7c7'
  ctx.font = '500 18px "Inter", sans-serif'
  ctx.fillText(sub, 256, 94)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Seamless procedural multi-octave value noise texture for the Time-Front erosion shader.
 */
export function createErosionNoiseTexture(): THREE.DataTexture {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const rand = seededRandom(20262126)

  // Generate tileable base grids at multiple octaves
  const makeGrid = (n: number) => {
    const g = new Float32Array(n * n)
    for (let i = 0; i < g.length; i++) g[i] = rand()
    return g
  }

  const sampleGrid = (g: Float32Array, n: number, u: number, v: number) => {
    const x = u * n
    const y = v * n
    const x0 = Math.floor(x) % n
    const y0 = Math.floor(y) % n
    const x1 = (x0 + 1) % n
    const y1 = (y0 + 1) % n
    const fx = x - Math.floor(x)
    const fy = y - Math.floor(y)
    const sx = fx * fx * (3 - 2 * fx)
    const sy = fy * fy * (3 - 2 * fy)
    const v00 = g[y0 * n + x0]
    const v10 = g[y0 * n + x1]
    const v01 = g[y1 * n + x0]
    const v11 = g[y1 * n + x1]
    return (v00 * (1 - sx) + v10 * sx) * (1 - sy) + (v01 * (1 - sx) + v11 * sx) * sy
  }

  const g1 = makeGrid(8)
  const g2 = makeGrid(16)
  const g3 = makeGrid(32)
  const g4 = makeGrid(64)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const fbm =
        sampleGrid(g1, 8, u, v) * 0.5 +
        sampleGrid(g2, 16, u, v) * 0.25 +
        sampleGrid(g3, 32, u, v) * 0.15 +
        sampleGrid(g4, 64, u, v) * 0.1
      const val = Math.max(0, Math.min(255, Math.floor(fbm * 255)))
      const idx = (y * size + x) * 4
      data[idx] = val
      data[idx + 1] = val
      data[idx + 2] = val
      data[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

/**
 * Sky dome gradient canvas for the 9m skylight view (2026 crisp golden-blue vs 2126 warm humid haze).
 */
export function createSkyTexture(era: '2026' | '2126'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  if (era === '2026') {
    g.addColorStop(0.0, '#1e5fa8')
    g.addColorStop(0.35, '#4b90d1')
    g.addColorStop(0.65, '#9cc4e8')
    g.addColorStop(0.85, '#f2d3a8')
    g.addColorStop(1.0, '#ffe3be')
  } else {
    g.addColorStop(0.0, '#2c5f6e')
    g.addColorStop(0.35, '#598d8b')
    g.addColorStop(0.68, '#a8c2a6')
    g.addColorStop(0.88, '#e3d0a0')
    g.addColorStop(1.0, '#f3dfa8')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)

  // Soft sunlit clouds
  const rand = seededRandom(era === '2026' ? 777 : 888)
  for (let i = 0; i < 28; i++) {
    const cx = rand() * 512
    const cy = 60 + rand() * 280
    const rx = 35 + rand() * 95
    const ry = 10 + rand() * 26
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx)
    cg.addColorStop(0, era === '2026' ? 'rgba(255,250,240,0.42)' : 'rgba(240,245,225,0.38)')
    cg.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = cg
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1, ry / rx)
    ctx.beginPath()
    ctx.arc(0, 0, rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
