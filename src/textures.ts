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
 * Architectural wall tile / enamel panel texture + normalMap (2026 clean porcelain/enamel panels, 2126 weathered patina).
 */
export function createWallTileTextures(weathered = false) {
  const size = 512
  const [c, ctx] = makeCanvas(size, size)
  const [nc, nctx] = makeCanvas(size, size)
  const rand = seededRandom(weathered ? 9926 : 1026)

  ctx.fillStyle = weathered ? '#6f6c64' : '#e8ecf0'
  ctx.fillRect(0, 0, size, size)

  nctx.fillStyle = 'rgb(128, 128, 255)'
  nctx.fillRect(0, 0, size, size)

  // Subtle ceramic/enamel micro-grain
  for (let i = 0; i < 600; i++) {
    const y = rand() * size
    const alpha = weathered ? 0.1 : 0.03
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(40,45,50,${alpha})`
    ctx.fillRect(0, y, size, 1 + rand() * 2)
  }

  // Architectural rectangular wall tile / panel grid (4 cols x 8 rows)
  const cols = 4
  const rows = 8
  const cw = size / cols
  const rh = size / rows
  ctx.strokeStyle = weathered ? 'rgba(32,36,28,0.55)' : 'rgba(160,168,176,0.55)'
  ctx.lineWidth = weathered ? 3 : 2
  for (let i = 0; i <= cols; i++) {
    const x = i * cw
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke()
    nctx.fillStyle = 'rgb(96, 128, 255)'
    nctx.fillRect(Math.max(0, x - 2), 0, 2, size)
    nctx.fillStyle = 'rgb(160, 128, 255)'
    nctx.fillRect(x, 0, 2, size)
  }
  for (let j = 0; j <= rows; j++) {
    const y = j * rh
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke()
    nctx.fillStyle = 'rgb(128, 96, 255)'
    nctx.fillRect(0, Math.max(0, y - 2), size, 2)
    nctx.fillStyle = 'rgb(128, 160, 255)'
    nctx.fillRect(0, y, size, 2)
  }

  if (weathered) {
    // Rust & rain streaks
    for (let i = 0; i < 48; i++) {
      const x = rand() * size
      const y = rand() * size
      const w = 8 + rand() * 32
      const h = 40 + rand() * 120
      const g = ctx.createLinearGradient(x, y, x, y + h)
      const isMoss = rand() > 0.62
      g.addColorStop(0, isMoss ? 'rgba(58,84,48,0.48)' : 'rgba(122,72,42,0.5)')
      g.addColorStop(1, 'rgba(80,60,45,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, y, w, h)
    }
  }

  return {
    map: toTexture(c, 6, 2, true),
    normalMap: toTexture(nc, 6, 2, false),
  }
}

export function createSteelTexture(weathered = false): THREE.CanvasTexture {
  return createWallTileTextures(weathered).map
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
 * Platform LED arrival board texture for Lines 2/8, 10, 11, 14.
 */
export function createPlatformBoardTexture(line: '14' | '11' | '2' | '10', weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 192)
  const meta: Record<string, { accent: string; fg: string; title: string; sub: string; eta: string }> = {
    '14': {
      accent: '#f2c94c',
      fg: '#151515',
      title: '14号线  往 沙田方向',
      sub: 'LINE 14  TO SHATIAN  ·  GoA4 AUTOMATED',
      eta: '本次列车 进站中   ·   下班 02:30',
    },
    '11': {
      accent: '#9c3678',
      fg: '#ffffff',
      title: '11号线  往 机场北 / 碧头',
      sub: 'LINE 11  AIRPORT EXPRESS  ·  TO BITOU',
      eta: '本次列车 01:15   ·   下班 04:00',
    },
    '2': {
      accent: '#d96b27',
      fg: '#ffffff',
      title: '2/8号线  往 赤湾 / 小梅沙',
      sub: 'LINE 2/8  TO CHIWAN / XIAOMEISHA',
      eta: '本次列车 00:50   ·   下班 03:20',
    },
    '10': {
      accent: '#e95d88',
      fg: '#ffffff',
      title: '10号线  往 福田口岸 / 双拥街',
      sub: 'LINE 10  TO FUTIAN CHECKPOINT / SHUANGYONG ST',
      eta: '本次列车 01:05   ·   下班 03:45',
    },
  }
  const m = meta[line]

  ctx.fillStyle = weathered ? '#171a18' : '#0c1117'
  ctx.fillRect(0, 0, 768, 192)

  ctx.fillStyle = weathered ? '#484a42' : m.accent
  ctx.fillRect(0, 0, 18, 192)

  if (!weathered) {
    ctx.fillStyle = m.accent
    ctx.beginPath()
    ctx.roundRect(40, 38, 84, 58, 10)
    ctx.fill()
    ctx.fillStyle = m.fg
    ctx.font = '700 34px "Inter", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(line === '2' ? '2/8' : line, 82, 68)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#f5f7fa'
    ctx.font = '700 34px "PingFang SC", "Noto Sans SC", sans-serif'
    ctx.fillText(m.title, 146, 66)

    ctx.fillStyle = '#9db0c4'
    ctx.font = '500 22px "Inter", sans-serif'
    ctx.fillText(m.sub, 146, 104)

    ctx.fillStyle = '#5ef2a0'
    ctx.font = '600 24px "PingFang SC", monospace'
    ctx.fillText(m.eta, 42, 156)
  } else {
    ctx.fillStyle = 'rgba(120, 130, 115, 0.25)'
    ctx.font = '600 30px "PingFang SC", sans-serif'
    ctx.fillText(`${line}号线  [信号中断]`, 48, 86)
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
 * Platform Screen Door (PSD) continuous route-map fascia for Lines 2/8, 10, 11, 14.
 */
export function createPSDHeaderTexture(line: '14' | '11' | '2' | '10', weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 128)
  const config: Record<string, { accent: string; title: string; stations: string[] }> = {
    '14': {
      accent: '#f2c94c',
      title: '14号线 · 岗厦北 Gangxia North',
      stations: ['岗厦北', '黄木岗', '罗湖北', '布吉', '石芽岭', '大运', '锦龙', '沙田'],
    },
    '11': {
      accent: '#8f2d6c',
      title: '11号线 · 岗厦北 Gangxia North',
      stations: ['碧头', '松岗', '沙井', '机场', '宝安', '前海湾', '车公庙', '福田', '岗厦北'],
    },
    '2': {
      accent: '#d96b27',
      title: '2/8号线 · 岗厦北 Gangxia North',
      stations: ['赤湾', '世界之窗', '福田', '市民中心', '岗厦北', '华强北', '大剧院', '小梅沙'],
    },
    '10': {
      accent: '#e95d88',
      title: '10号线 · 岗厦北 Gangxia North',
      stations: ['福田口岸', '福民', '岗厦', '岗厦北', '莲花村', '冬瓜岭', '华为', '双拥街'],
    },
  }
  const cfg = config[line]

  ctx.fillStyle = weathered ? '#252824' : '#f4f5f7'
  ctx.fillRect(0, 0, 1024, 128)

  ctx.fillStyle = weathered ? '#4e5045' : cfg.accent
  ctx.fillRect(0, 0, 1024, 24)

  if (!weathered) {
    ctx.fillStyle = cfg.accent
    ctx.fillRect(48, 72, 928, 6)

    cfg.stations.forEach((name, idx) => {
      const x = 68 + (idx / (cfg.stations.length - 1)) * 888
      const isCurrent = name === '岗厦北'
      ctx.beginPath()
      ctx.arc(x, 75, isCurrent ? 11 : 7, 0, Math.PI * 2)
      ctx.fillStyle = isCurrent ? '#e63946' : '#ffffff'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = isCurrent ? '#ffffff' : cfg.accent
      ctx.stroke()

      ctx.fillStyle = isCurrent ? '#11161c' : '#3a424d'
      ctx.font = isCurrent ? '700 20px "PingFang SC", sans-serif' : '500 17px "PingFang SC", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(name, x, 108)
    })

    ctx.textAlign = 'left'
    ctx.fillStyle = '#182028'
    ctx.font = '700 22px "PingFang SC", sans-serif'
    ctx.fillText(cfg.title, 48, 52)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

/**
 * Detailed Line Entrance Portal Totem / Header (每条地铁线入口详情牌: 线路徽章、方向、楼层、首末班车).
 */
export function createLineEntranceTotemTexture(
  line: '14' | '11' | '2' | '10',
  weathered = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 768)
  const info: Record<
    string,
    { accent: string; fg: string; name: string; en: string; level: string; dirs: string[]; hours: string }
  > = {
    '14': {
      accent: '#f2c94c',
      fg: '#151515',
      name: '14号线',
      en: 'LINE 14 · GoA4 AUTOMATED',
      level: 'B2F 站台（下行步梯/扶梯）',
      dirs: ['往 沙田 Shatian', '途经：黄木岗 · 布吉 · 大运'],
      hours: '首末班：06:00 — 23:30',
    },
    '11': {
      accent: '#7b265c',
      fg: '#ffffff',
      name: '11号线',
      en: 'LINE 11 · AIRPORT EXPRESS',
      level: 'B2F 站台（下行步梯/扶梯）',
      dirs: ['往 机场北 / 碧头 Bitou', '商务车厢 · 30分钟直达机场'],
      hours: '首末班：06:15 — 23:45',
    },
    '2': {
      accent: '#d96b27',
      fg: '#ffffff',
      name: '2/8号线',
      en: 'LINE 2/8 · EAST CONCOURSE',
      level: 'B1F 东区直达站台',
      dirs: ['往 赤湾 Chiwan', '往 小梅沙 Xiaomeisha'],
      hours: '首末班：06:10 — 23:35',
    },
    '10': {
      accent: '#e95d88',
      fg: '#ffffff',
      name: '10号线',
      en: 'LINE 10 · B3F DEEP PLATFORM',
      level: 'B3F 站台（B2F节点下行换乘）',
      dirs: ['往 福田口岸 Futian Checkpoint', '往 双拥街 Shuangyong St'],
      hours: '首末班：06:15 — 23:30',
    },
  }
  const m = info[line]

  ctx.fillStyle = weathered ? '#1e221e' : '#121a22'
  ctx.fillRect(0, 0, 512, 768)

  // Signature line-colored top banner
  ctx.fillStyle = weathered ? '#3a3f3a' : m.accent
  ctx.fillRect(0, 0, 512, 196)

  ctx.textAlign = 'center'
  ctx.fillStyle = weathered ? '#9ca298' : m.fg
  ctx.font = '800 84px "PingFang SC", "Inter", sans-serif'
  ctx.fillText(m.name, 256, 108)

  ctx.font = '600 24px "Inter", sans-serif'
  ctx.fillText(m.en, 256, 162)

  // Level & direction details
  ctx.textAlign = 'left'
  ctx.fillStyle = weathered ? '#7c847a' : m.accent
  ctx.font = '700 28px "PingFang SC", sans-serif'
  ctx.fillText(m.level, 36, 272)

  ctx.fillStyle = weathered ? '#8e948a' : '#f4f6f8'
  ctx.font = '600 32px "PingFang SC", sans-serif'
  ctx.fillText(m.dirs[0], 36, 366)
  ctx.font = '500 26px "PingFang SC", sans-serif'
  ctx.fillStyle = weathered ? '#687066' : '#c0cddb'
  ctx.fillText(m.dirs[1], 36, 424)

  // Divider & timetable
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fillRect(36, 490, 440, 3)

  ctx.fillStyle = weathered ? '#7c847a' : '#5ef2a0'
  ctx.font = '600 26px "PingFang SC", monospace'
  ctx.fillText(m.hours, 36, 558)

  ctx.fillStyle = weathered ? '#60665e' : '#9fb0c2'
  ctx.font = '500 22px "PingFang SC", sans-serif'
  ctx.fillText('无障碍直梯 · 卫生间 · 客服中心', 36, 624)
  ctx.fillText('GANGXIA NORTH SUPER HUB', 36, 686)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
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
 * Self-service Ticket Vending Machine (TVM) touchscreen UI texture.
 */
export function createTVMScreenTexture(weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = weathered ? '#111512' : '#0f2338'
  ctx.fillRect(0, 0, 256, 256)
  if (!weathered) {
    ctx.fillStyle = '#1b4978'
    ctx.fillRect(0, 0, 256, 42)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 18px "PingFang SC", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('深圳地铁 · 自助购票', 128, 27)

    // Route grid buttons
    const cols = ['#d96b27', '#e95d88', '#7b265c', '#f2c94c', '#2b9348', '#0096c7']
    for (let i = 0; i < 6; i++) {
      const bx = 20 + (i % 3) * 76
      const by = 64 + Math.floor(i / 3) * 62
      ctx.fillStyle = cols[i]
      ctx.beginPath()
      ctx.roundRect(bx, by, 64, 46, 8)
      ctx.fill()
      ctx.fillStyle = i === 3 ? '#111' : '#fff'
      ctx.font = '700 15px "Inter", sans-serif'
      ctx.fillText(['2', '10', '11', '14', '1', '5'][i] + '号线', bx + 32, by + 28)
    }

    // QR Pay prompt bar
    ctx.fillStyle = '#143250'
    ctx.fillRect(20, 196, 216, 40)
    ctx.fillStyle = '#5ef2a0'
    ctx.font = '600 14px "PingFang SC", sans-serif'
    ctx.fillText('请点击线路或扫码购票', 128, 221)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Illuminated glass-front drink & snack vending cabinet texture.
 */
export function createVendingTexture(weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512)
  ctx.fillStyle = weathered ? '#1b1f1c' : '#e8edf2'
  ctx.fillRect(0, 0, 256, 512)

  // 5 illuminated shelves of colorful bottles/cans
  const bottleColors = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#e9c46a', '#8ac926']
  for (let row = 0; row < 5; row++) {
    const sy = 36 + row * 82
    ctx.fillStyle = weathered ? '#282c28' : '#ffffff'
    ctx.fillRect(16, sy, 224, 66)
    ctx.fillStyle = weathered ? '#383d38' : '#b8c4d0'
    ctx.fillRect(16, sy + 64, 224, 6)

    for (let col = 0; col < 6; col++) {
      const bx = 26 + col * 35
      ctx.fillStyle = weathered ? '#484d46' : bottleColors[(row * 3 + col) % bottleColors.length]
      ctx.beginPath()
      ctx.roundRect(bx, sy + 14, 22, 46, 5)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.fillRect(bx + 4, sy + 20, 5, 30)
    }
  }
  // Pickup bin at bottom
  ctx.fillStyle = '#14181c'
  ctx.fillRect(24, 446, 208, 44)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Shenzhen Metro Network Map Wall (深圳地铁线网图).
 */
export function createMetroMapTexture(weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512)
  ctx.fillStyle = weathered ? '#1e221e' : '#f4f6f8'
  ctx.fillRect(0, 0, 1024, 512)

  // Header
  ctx.fillStyle = weathered ? '#2c322c' : '#141e28'
  ctx.fillRect(0, 0, 1024, 64)
  ctx.fillStyle = weathered ? '#8e948a' : '#ffffff'
  ctx.font = '700 28px "PingFang SC", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('深圳地铁运营线路图  SHENZHEN METRO NETWORK MAP', 32, 42)

  if (!weathered) {
    // Stylized schematic metro lines intersecting at Gangxia North (center)
    const lines: { color: string; pts: [number, number][] }[] = [
      { color: '#2b9348', pts: [[80, 380], [340, 380], [512, 340], [760, 340], [940, 290]] }, // Line 1
      { color: '#d96b27', pts: [[90, 300], [320, 260], [512, 260], [760, 260], [940, 220]] }, // Line 2/8
      { color: '#e95d88', pts: [[420, 470], [470, 360], [512, 260], [560, 160], [640, 90]] }, // Line 10
      { color: '#7b265c', pts: [[70, 180], [260, 220], [512, 260], [680, 290]] }, // Line 11
      { color: '#f2c94c', pts: [[512, 260], [650, 210], [820, 140], [950, 110]] }, // Line 14
    ]
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const l of lines) {
      ctx.strokeStyle = l.color
      ctx.lineWidth = 10
      ctx.beginPath()
      l.pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
      ctx.stroke()
    }
    // Highlight Gangxia North hub
    ctx.beginPath()
    ctx.arc(512, 260, 18, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = '#e63946'
    ctx.stroke()

    ctx.fillStyle = '#141e28'
    ctx.font = '700 22px "PingFang SC", sans-serif'
    ctx.fillText('您在这里：岗厦北站', 538, 246)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Commercial shopfront fascia sign texture for City Hub West & East corridors.
 */
export function createShopSignTexture(
  name: string,
  sub: string,
  bgHex: string,
  accentHex: string,
  weathered = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128)
  ctx.fillStyle = weathered ? '#202420' : bgHex
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = weathered ? '#484c44' : accentHex
  ctx.fillRect(0, 0, 14, 128)

  ctx.textAlign = 'center'
  ctx.fillStyle = weathered ? '#8a9086' : '#ffffff'
  ctx.font = '700 38px "PingFang SC", sans-serif'
  ctx.fillText(name, 260, 56)

  ctx.fillStyle = weathered ? '#60665e' : accentHex
  ctx.font = '500 18px "Inter", sans-serif'
  ctx.fillText(sub, 260, 94)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const texLoader = new THREE.TextureLoader()

/**
 * Loads an AI-generated Makoto-Shinkai anime artwork from public/art/*.webp.
 */
export function loadArtTexture(filename: string): THREE.Texture {
  const tex = texLoader.load(`${import.meta.env.BASE_URL}art/${filename}`)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Loads a real-photo PBR / architectural texture extracted from Wikimedia Commons Gangxia North photos.
 */
export function loadRealTexture(
  filename: string,
  { repeat = 1, isColor = true }: { repeat?: number; isColor?: boolean } = {}
): THREE.Texture {
  const tex = texLoader.load(`${import.meta.env.BASE_URL}real/${filename}`)
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  if (repeat > 1) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat, repeat)
  }
  return tex
}

/**
 * Real speckled grey polished granite PBR material set extracted directly from
 * Wikimedia Commons Gangxia North platform photography (CC BY-SA 4.0).
 */
export function createRealGranitePBR(repeat = 26) {
  return {
    map: loadRealTexture('granite_albedo.webp', { repeat, isColor: true }),
    normalMap: loadRealTexture('granite_normal.webp', { repeat, isColor: false }),
    roughnessMap: loadRealTexture('granite_rough.webp', { repeat, isColor: false }),
  }
}

/**
 * Unified Gangxia North architectural ceiling texture: crisp white diagonal diamond-truss
 * beams floating over a deep pitch-black structural plenum with recessed round LED spotlights
 * (matches real Wikimedia Gangxia North platform & concourse photography).
 */
export function createDiamondTrussCeilingTexture(weathered = false): THREE.CanvasTexture {
  const size = 512
  const [c, ctx] = makeCanvas(size, size)

  // Deep pitch-black structural plenum void
  ctx.fillStyle = weathered ? '#1b1f1b' : '#0b0e14'
  ctx.fillRect(0, 0, size, size)

  // Subtle dark mechanical ducts inside the black plenum
  ctx.strokeStyle = weathered ? 'rgba(60,68,58,0.22)' : 'rgba(34,42,56,0.35)'
  ctx.lineWidth = 10
  for (let i = 0; i < size; i += 128) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, size)
    ctx.stroke()
  }

  // Recessed round LED spotlights inside diamond cells
  if (!weathered) {
    for (const [lx, ly] of [
      [128, 128],
      [384, 384],
    ]) {
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 36)
      glow.addColorStop(0, 'rgba(255,255,255,0.95)')
      glow.addColorStop(0.35, 'rgba(225,240,255,0.45)')
      glow.addColorStop(1, 'rgba(225,240,255,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(lx, ly, 36, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Crisp white diagonal diamond-truss aluminum ribs (45-degree + 135-degree + cross ribs)
  const drawGrid = (color: string, width: number, offset: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    const step = 128
    for (let k = -size; k <= size * 2; k += step) {
      ctx.beginPath()
      ctx.moveTo(k + offset, 0)
      ctx.lineTo(k + size + offset, size)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(k + offset, size)
      ctx.lineTo(k + size + offset, 0)
      ctx.stroke()
    }
  }
  // Soft shadow lip + crisp white front flange
  drawGrid(weathered ? '#454840' : '#9aa4b2', 18, 3)
  drawGrid(weathered ? '#6a6e62' : '#f2f5fa', 12, 0)

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Authentic Shenzhen Metro curved yellow PSD floor decal: "下车通道 请勿站人 Keep Clear!"
 * (matching Wikimedia Line 10 / Line 14 platform photography).
 */
export function createKeepClearDecalTexture(weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192)
  ctx.clearRect(0, 0, 512, 192)

  ctx.fillStyle = weathered ? 'rgba(130,115,52,0.68)' : '#f2c324'
  ctx.beginPath()
  ctx.roundRect(14, 18, 484, 156, 78)
  ctx.fill()

  ctx.strokeStyle = weathered ? '#484222' : '#181c22'
  ctx.lineWidth = 6
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = weathered ? '#2c2a1c' : '#15181e'
  ctx.font = '800 44px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('下车通道  请勿站人', 256, 92)
  ctx.font = '700 28px "Inter", sans-serif'
  ctx.fillText('KEEP CLEAR · ALIGHTING ZONE', 256, 138)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * High-resolution 1024x512 anime-illustrated backlit advertising billboard (地铁灯箱广告牌).
 * When `artFile` is provided, composites the AI Makoto-Shinkai illustration underneath
 * crisp Chinese editorial typography and a recessed lightbox perimeter shadow.
 */
export function createBillboardTexture(
  headline: string,
  subline: string,
  c1: string,
  c2: string,
  weathered = false,
  artFile?: string
): THREE.CanvasTexture {
  const w = 1024
  const h = 512
  const [c, ctx] = makeCanvas(w, h)
  const rand = seededRandom(headline.charCodeAt(0) * 137 + headline.length * 31)

  const drawOverlayAndFrame = (hasArt: boolean) => {
    if (hasArt) {
      // Soft dark gradient scrim on left side so editorial Chinese title pops cleanly over artwork
      const scrim = ctx.createLinearGradient(0, 0, w * 0.72, 0)
      scrim.addColorStop(0, weathered ? 'rgba(14,18,15,0.84)' : 'rgba(10,18,32,0.72)')
      scrim.addColorStop(0.65, weathered ? 'rgba(14,18,15,0.52)' : 'rgba(10,18,32,0.22)')
      scrim.addColorStop(1, 'rgba(10,18,32,0)')
      ctx.fillStyle = scrim
      ctx.fillRect(0, 0, w, h)
    }

    // Editorial typography block (left side)
    ctx.fillStyle = weathered ? '#585c52' : '#f2c94c'
    ctx.fillRect(54, 140, 74, 6)

    ctx.textAlign = 'left'
    ctx.fillStyle = weathered ? '#9ca298' : '#ffffff'
    ctx.font = '700 58px "PingFang SC", "Noto Serif SC", "Microsoft YaHei", sans-serif'
    ctx.fillText(headline, 54, 220)

    ctx.fillStyle = weathered ? '#72786e' : 'rgba(255,248,236,0.92)'
    ctx.font = '500 25px "Inter", "PingFang SC", sans-serif'
    ctx.fillText(subline, 54, 276)

    // Bottom editorial badge bar
    ctx.fillStyle = weathered ? 'rgba(16,20,16,0.72)' : 'rgba(10, 16, 26, 0.62)'
    ctx.fillRect(0, h - 68, w, 68)
    ctx.fillStyle = weathered ? '#7c847a' : '#f2c94c'
    ctx.font = '600 21px "Inter", "PingFang SC", sans-serif'
    ctx.fillText('SHENZHEN METRO · GANGXIA NORTH HUB  |  深圳之眼', 54, h - 26)

    if (weathered) {
      // Century-old muted patina veil
      ctx.fillStyle = 'rgba(28, 36, 30, 0.45)'
      ctx.fillRect(0, 0, w, h)
    }

    // Lightbox inner perimeter shadow (simulates recessed metal frame + uneven LED backlight)
    const vTop = ctx.createLinearGradient(0, 0, 0, h)
    vTop.addColorStop(0, 'rgba(10,14,18,0.44)')
    vTop.addColorStop(0.08, 'rgba(10,14,18,0)')
    vTop.addColorStop(0.92, 'rgba(10,14,18,0)')
    vTop.addColorStop(1, 'rgba(10,14,18,0.46)')
    ctx.fillStyle = vTop
    ctx.fillRect(0, 0, w, h)

    const vSide = ctx.createLinearGradient(0, 0, w, 0)
    vSide.addColorStop(0, 'rgba(10,14,18,0.34)')
    vSide.addColorStop(0.05, 'rgba(10,14,18,0)')
    vSide.addColorStop(0.95, 'rgba(10,14,18,0)')
    vSide.addColorStop(1, 'rgba(10,14,18,0.34)')
    ctx.fillStyle = vSide
    ctx.fillRect(0, 0, w, h)
  }

  // Fallback gradient while WebP image loads
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, weathered ? '#222622' : c1)
  g.addColorStop(1, weathered ? '#181c18' : c2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  drawOverlayAndFrame(false)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8

  if (artFile) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(img, 0, 0, w, h)
      drawOverlayAndFrame(true)
      tex.needsUpdate = true
    }
    img.src = `${import.meta.env.BASE_URL}art/${artFile}`
  }

  return tex
}

/**
 * Authentic yellow tactile blind-paving texture (盲道) with raised bar/dot normalMap & scuff wear.
 */
export function createTactileTextures(weathered = false) {
  const size = 256
  const [c, ctx] = makeCanvas(size, size)
  const [nc, nctx] = makeCanvas(size, size)
  const rand = seededRandom(weathered ? 3311 : 3322)

  ctx.fillStyle = weathered ? '#6e6438' : '#ebb82a'
  ctx.fillRect(0, 0, size, size)

  nctx.fillStyle = 'rgb(128, 128, 255)'
  nctx.fillRect(0, 0, size, size)

  // 4 parallel raised directional ribs per tile
  const ribs = 4
  const step = size / ribs
  for (let i = 0; i < ribs; i++) {
    const ry = i * step + step * 0.24
    const rh = step * 0.44
    ctx.fillStyle = weathered ? '#7c7140' : '#f7ca44'
    ctx.fillRect(8, ry, size - 16, rh)

    // Raised bevel normal
    nctx.fillStyle = 'rgb(128, 196, 255)'
    nctx.fillRect(8, ry, size - 16, 4)
    nctx.fillStyle = 'rgb(128, 60, 255)'
    nctx.fillRect(8, ry + rh - 4, size - 16, 4)
  }

  // Tile seam & subtle pedestrian scuff patina
  ctx.strokeStyle = 'rgba(85, 62, 16, 0.48)'
  ctx.lineWidth = 3
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3)
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,45,15,0.08)'
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 4, 2)
  }

  return {
    map: toTexture(c, 16, 1, true),
    normalMap: toTexture(nc, 16, 1, false),
  }
}

/**
 * Shenzhen Metro floor wayfinding transfer decal (地面彩色导向地贴).
 */
export function createFloorDecalTexture(
  line: '14' | '11' | '2' | '10',
  label: string,
  sub: string,
  weathered = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160)
  const palette: Record<string, { bg: string; fg: string }> = {
    '14': { bg: '#f2c94c', fg: '#16181a' },
    '11': { bg: '#7b265c', fg: '#ffffff' },
    '2': { bg: '#d96b27', fg: '#ffffff' },
    '10': { bg: '#e95d88', fg: '#ffffff' },
  }
  const col = palette[line]

  ctx.fillStyle = weathered ? '#383d38' : col.bg
  ctx.beginPath()
  ctx.roundRect(6, 6, 500, 148, 22)
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,255,255,0.75)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(14, 14, 484, 132, 16)
  ctx.stroke()

  ctx.fillStyle = weathered ? '#8e948a' : col.fg
  ctx.textAlign = 'left'
  ctx.font = '700 44px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(label, 38, 76)

  ctx.font = '600 22px "Inter", sans-serif'
  ctx.fillText(sub, 38, 120)

  // Bold right-pointing arrow
  ctx.beginPath()
  ctx.moveTo(410, 52)
  ctx.lineTo(462, 80)
  ctx.lineTo(410, 108)
  ctx.lineTo(424, 80)
  ctx.closePath()
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Shenzhen Metro dual-stream classification trash bin front label (可回收物 / 其他垃圾).
 */
export function createTrashBinLabelTexture(recyclable: boolean, weathered = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 384)
  const accent = recyclable ? '#1d6fb8' : '#555d66'
  ctx.fillStyle = weathered ? '#2b302c' : '#e6eaee'
  ctx.fillRect(0, 0, 256, 384)

  // Colored top header band
  ctx.fillStyle = weathered ? '#383f3a' : accent
  ctx.fillRect(0, 0, 256, 118)

  ctx.textAlign = 'center'
  ctx.fillStyle = weathered ? '#9ca298' : '#ffffff'
  ctx.font = '700 34px "PingFang SC", sans-serif'
  ctx.fillText(recyclable ? '可回收物' : '其他垃圾', 128, 56)

  ctx.font = '600 18px "Inter", sans-serif'
  ctx.fillText(recyclable ? 'RECYCLABLE' : 'OTHER WASTE', 128, 92)

  // Stylized graphic icon in center
  ctx.strokeStyle = weathered ? '#646c64' : accent
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(128, 232, 54, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = weathered ? '#646c64' : accent
  ctx.font = '700 44px "Inter", sans-serif'
  ctx.fillText(recyclable ? '♻' : '✕', 128, 248)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Soft radial Contact Ambient Occlusion (接触阴影) texture to ground columns & props.
 */
export function createContactAOTexture(): THREE.CanvasTexture {
  const size = 128
  const [c, ctx] = makeCanvas(size, size)
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62)
  g.addColorStop(0, 'rgba(12, 18, 28, 0.44)')
  g.addColorStop(0.55, 'rgba(12, 18, 28, 0.18)')
  g.addColorStop(1, 'rgba(12, 18, 28, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(c)
  return tex
}

/**
 * Suspended / wall-mounted directional wayfinding sign (地铁导向指示牌).
 */
export function createDirectionalSignTexture(
  title: string,
  sub: string,
  badges: string[],
  weathered = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 160)
  ctx.fillStyle = weathered ? '#1f2420' : '#121a22'
  ctx.fillRect(0, 0, 768, 160)

  ctx.fillStyle = weathered ? '#55584a' : '#f2c94c'
  ctx.fillRect(0, 0, 768, 6)

  const badgeColors: Record<string, { bg: string; fg: string }> = {
    '1': { bg: '#2b9348', fg: '#fff' },
    '2': { bg: '#d96b27', fg: '#fff' },
    '10': { bg: '#e95d88', fg: '#fff' },
    '11': { bg: '#7b265c', fg: '#fff' },
    '14': { bg: '#f2c94c', fg: '#151515' },
  }

  let bx = 28
  for (const b of badges) {
    const col = badgeColors[b] || { bg: '#3b82f6', fg: '#fff' }
    ctx.fillStyle = weathered ? '#3a3f3a' : col.bg
    ctx.beginPath()
    ctx.roundRect(bx, 48, 56, 56, 10)
    ctx.fill()
    ctx.fillStyle = weathered ? '#8e948a' : col.fg
    ctx.font = '700 28px "Inter", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(b, bx + 28, 77)
    bx += 68
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = weathered ? '#9ca298' : '#ffffff'
  ctx.font = '700 34px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(title, bx + 12, 66)

  ctx.fillStyle = weathered ? '#6f756b' : '#9fb3c8'
  ctx.font = '500 20px "Inter", sans-serif'
  ctx.fillText(sub, bx + 12, 114)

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
 * Sky dome gradient canvas for the 9m skylight view (2026 Makoto-Shinkai 16:30 golden-cobalt sky vs 2126 humid haze).
 */
export function createSkyTexture(era: '2026' | '2126'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  if (era === '2026') {
    g.addColorStop(0.0, '#0f479e')
    g.addColorStop(0.32, '#2d7cd6')
    g.addColorStop(0.62, '#86c2f0')
    g.addColorStop(0.84, '#fbd098')
    g.addColorStop(1.0, '#ffba75')
  } else {
    g.addColorStop(0.0, '#2c5f6e')
    g.addColorStop(0.35, '#598d8b')
    g.addColorStop(0.68, '#a8c2a6')
    g.addColorStop(0.88, '#e3d0a0')
    g.addColorStop(1.0, '#f3dfa8')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)

  // Sunlit cumulus clouds with warm golden undersides
  const rand = seededRandom(era === '2026' ? 777 : 888)
  for (let i = 0; i < 34; i++) {
    const cx = rand() * 512
    const cy = 50 + rand() * 290
    const rx = 38 + rand() * 98
    const ry = 12 + rand() * 30
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx)
    cg.addColorStop(0, era === '2026' ? 'rgba(255,252,244,0.68)' : 'rgba(240,245,225,0.42)')
    cg.addColorStop(0.6, era === '2026' ? 'rgba(255,228,190,0.28)' : 'rgba(220,232,212,0.18)')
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
