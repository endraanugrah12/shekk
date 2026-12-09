// ============================================================
// SHEKK — BẢN ĐỒ 4K (3840×2160) · SÂN GIỮA CỰC RỘNG + 10 ĐẢO BOSS
// Hỗ trợ Zoom / Kéo thả tự do mọi vị trí trên bản đồ
// ============================================================

export const SHEKK_10_ISLANDS_MAP_SRC = './assets/shekk-10-islands-map.jpg';
export const MAP_WIDTH = 3840;
export const MAP_HEIGHT = 2160;

// Sân Chánh Điện Tịnh Tâm ở giữa (đủ rộng cho 20+ người chơi đánh nhau cùng lúc)
export const CENTER_SANCTUARY = {
  id: 0,
  name: 'Chánh Điện Tịnh Tâm',
  nx: 0.500,
  ny: 0.525,
  rx: 0.185,
  ry: 0.145
};

// 10 đảo riêng biệt tương ứng 10 Boss trong assets/boss-catalog.js
export const BOSS_ISLANDS = [
  { tier: 1,  bossName: 'Huyền Thạch Hộ Vệ',      islandName: 'Đảo Thác Thủy Xa',     nx: 0.606, ny: 0.919, bridge: { nx: 0.592, ny: 0.725 } },
  { tier: 2,  bossName: 'Lôi Đình Bạch Hổ',       islandName: 'Đảo Võ Đài Cổ',        nx: 0.361, ny: 0.919, bridge: { nx: 0.398, ny: 0.725 } },
  { tier: 3,  bossName: 'Bích Lân Xà Vương',      islandName: 'Đảo Trúc Lâm Bích Đàm', nx: 0.822, ny: 0.330, bridge: { nx: 0.735, ny: 0.375 } },
  { tier: 4,  bossName: 'Xích Diễm Phượng Hoàng', islandName: 'Đảo Hỏa Diệm Sơn',     nx: 0.376, ny: 0.172, bridge: { nx: 0.310, ny: 0.240 } },
  { tier: 5,  bossName: 'U Minh Ma Tướng',        islandName: 'Đảo Tử Tinh U Động',   nx: 0.785, ny: 0.860, bridge: { nx: 0.715, ny: 0.695 } },
  { tier: 6,  bossName: 'Hàn Băng Long Vương',    islandName: 'Đảo Băng Đỉnh',        nx: 0.644, ny: 0.192, bridge: { nx: 0.710, ny: 0.250 } },
  { tier: 7,  bossName: 'Cửu Vĩ Hồ Hậu',          islandName: 'Đảo Đào Hoa',          nx: 0.178, ny: 0.298, bridge: { nx: 0.268, ny: 0.375 } },
  { tier: 8,  bossName: 'Thái Cổ Kiếm Tôn',       islandName: 'Đảo Bia Đá Cổ',        nx: 0.904, ny: 0.635, bridge: { nx: 0.768, ny: 0.545 } },
  { tier: 9,  bossName: 'Tử Diễm Hắc Kỳ Lân',     islandName: 'Đảo Hoàng Mai Đình',   nx: 0.164, ny: 0.827, bridge: { nx: 0.262, ny: 0.680 } },
  { tier: 10, bossName: 'Vô Thượng Thiên Ma Đế',  islandName: 'Đảo Huyết Phong Cổ Điện', nx: 0.112, ny: 0.535, bridge: { nx: 0.228, ny: 0.530 } }
];

export function getIslandForBoss(bossTierOrName) {
  if (typeof bossTierOrName === 'number') {
    return BOSS_ISLANDS.find(b => b.tier === bossTierOrName) || BOSS_ISLANDS[0];
  }
  const clean = String(bossTierOrName || '').trim().toLowerCase();
  return BOSS_ISLANDS.find(b => b.bossName.toLowerCase() === clean) || BOSS_ISLANDS[0];
}

export function toMapCoords(nx, ny, w = MAP_WIDTH, h = MAP_HEIGHT) {
  return { x: nx * w, y: ny * h };
}

export function getBossCanvasPos(bossTierOrName, w = MAP_WIDTH, h = MAP_HEIGHT) {
  const isl = getIslandForBoss(bossTierOrName);
  return { ...toMapCoords(isl.nx, isl.ny, w, h), island: isl };
}

export function getCenterSpawnPos(index = 0, w = MAP_WIDTH, h = MAP_HEIGHT) {
  const angle = index * 2.39996;
  const r = 0.03 + (index % 5) * 0.025;
  return {
    x: (CENTER_SANCTUARY.nx + Math.cos(angle) * r) * w,
    y: (CENTER_SANCTUARY.ny + Math.sin(angle) * r * 0.72) * h
  };
}

export function nextBridgeWaypoint(fromX, fromY, bossTierOrName, w = MAP_WIDTH, h = MAP_HEIGHT) {
  const isl = getIslandForBoss(bossTierOrName);
  const target = toMapCoords(isl.nx, isl.ny, w, h);
  const bridge = toMapCoords(isl.bridge.nx, isl.bridge.ny, w, h);
  const distToTarget = Math.hypot(target.x - fromX, target.y - fromY);
  const distToBridge = Math.hypot(bridge.x - fromX, bridge.y - fromY);
  const bridgeToTarget = Math.hypot(target.x - bridge.x, target.y - bridge.y);
  if (distToTarget > bridgeToTarget + 36 && distToBridge > 32) return bridge;
  return target;
}

// ============================================================
// CAMERA ZOOM & KÉO THẢ TỰ DO MỌI VỊ TRÍ TRÊN BẢN ĐỒ 4K
// ============================================================
export class ShekkMapCamera {
  constructor(canvas, { mapWidth = MAP_WIDTH, mapHeight = MAP_HEIGHT, minZoom, maxZoom = 2.8 } = {}) {
    this.canvas = canvas;
    this.MW = mapWidth;
    this.MH = mapHeight;
    this.W = canvas.width || 1280;
    this.H = canvas.height || 720;
    this.minZoom = minZoom ?? Math.max(this.W / this.MW, this.H / this.MH);
    this.maxZoom = maxZoom;
    this.x = this.MW * CENTER_SANCTUARY.nx;
    this.y = this.MH * CENTER_SANCTUARY.ny;
    this.zoom = this.minZoom;
    this.tx = this.x;
    this.ty = this.y;
    this.tz = this.zoom;
    this._bindControls();
  }

  clampTarget() {
    const hw = this.W / this.tz / 2;
    const hh = this.H / this.tz / 2;
    this.tx = Math.max(hw, Math.min(this.MW - hw, this.tx));
    this.ty = Math.max(hh, Math.min(this.MH - hh, this.ty));
  }

  zoomAt(factor, screenX, screenY) {
    const prevZ = this.tz;
    const nextZ = Math.max(this.minZoom, Math.min(this.maxZoom, prevZ * factor));
    const wx = (screenX - this.W / 2) / prevZ + this.tx;
    const wy = (screenY - this.H / 2) / prevZ + this.ty;
    this.tz = nextZ;
    this.tx = wx - (screenX - this.W / 2) / nextZ;
    this.ty = wy - (screenY - this.H / 2) / nextZ;
    this.clampTarget();
  }

  panBy(dxScreen, dyScreen) {
    this.tx -= dxScreen / this.tz;
    this.ty -= dyScreen / this.tz;
    this.clampTarget();
  }

  focusCenter(zoom = this.minZoom) {
    this.tx = this.MW * CENTER_SANCTUARY.nx;
    this.ty = this.MH * CENTER_SANCTUARY.ny;
    this.tz = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    this.clampTarget();
  }

  focusIsland(bossTierOrName, zoom = 1.45) {
    const pos = getBossCanvasPos(bossTierOrName, this.MW, this.MH);
    this.tx = pos.x;
    this.ty = pos.y;
    this.tz = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    this.clampTarget();
  }

  update(dt = 0.016) {
    const k = 1 - Math.exp(-dt / 0.1);
    this.x += (this.tx - this.x) * k;
    this.y += (this.ty - this.y) * k;
    this.zoom += (this.tz - this.zoom) * k;
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.x) * this.zoom + this.W / 2,
      y: (wy - this.y) * this.zoom + this.H / 2
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.W / 2) / this.zoom + this.x,
      y: (sy - this.H / 2) / this.zoom + this.y
    };
  }

  drawMap(ctx, mapImg) {
    const vw = this.W / this.zoom;
    const vh = this.H / this.zoom;
    const sx0 = Math.max(0, Math.min(this.MW - vw, this.x - vw / 2));
    const sy0 = Math.max(0, Math.min(this.MH - vh, this.y - vh / 2));
    ctx.drawImage(mapImg, sx0, sy0, vw, vh, 0, 0, this.W, this.H);
  }

  _bindControls() {
    const el = this.canvas;
    if (!el || typeof el.addEventListener !== 'function') return;
    const pts = new Map();
    let lastPinch = 0;
    el.style && (el.style.touchAction = 'none', el.style.cursor = 'grab');
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture?.(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastPinch = 0;
      if (el.style) el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const rect = el.getBoundingClientRect();
      const scaleX = this.W / (rect.width || this.W);
      if (pts.size === 1) {
        this.panBy((e.clientX - p.x) * scaleX, (e.clientY - p.y) * scaleX);
      }
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinch) {
          const midX = ((a.x + b.x) / 2 - rect.left) * scaleX;
          const midY = ((a.y + b.y) / 2 - rect.top) * scaleX;
          this.zoomAt(d / lastPinch, midX, midY);
        }
        lastPinch = d;
      }
    });
    const up = e => { pts.delete(e.pointerId); lastPinch = 0; if (el.style) el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (this.W / (rect.width || this.W));
      const sy = (e.clientY - rect.top) * (this.H / (rect.height || this.H));
      this.zoomAt(e.deltaY > 0 ? 0.9 : 1.11, sx, sy);
    }, { passive: false });
    el.addEventListener('dblclick', () => this.focusCenter());
  }
}
