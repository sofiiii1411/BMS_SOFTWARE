import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options?: { repeatX?: number; repeatY?: number; isColor?: boolean }
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  if (options?.isColor !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (options?.repeatX || options?.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** Draws the golden SENTINEL AI-X architectural tower + orbital swoosh emblem */
export function drawSentinelEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const goldGrad = ctx.createLinearGradient(-40, -50, 40, 40);
  goldGrad.addColorStop(0, '#fff0b3');
  goldGrad.addColorStop(0.5, '#f5b731');
  goldGrad.addColorStop(1, '#c67d10');

  ctx.fillStyle = goldGrad;
  // Left tower
  ctx.beginPath();
  ctx.moveTo(-26, 22);
  ctx.lineTo(-26, -12);
  ctx.lineTo(-14, -22);
  ctx.lineTo(-14, 22);
  ctx.closePath();
  ctx.fill();

  // Center tall tower
  ctx.beginPath();
  ctx.moveTo(-10, 22);
  ctx.lineTo(-10, -40);
  ctx.lineTo(2, -48);
  ctx.lineTo(10, -36);
  ctx.lineTo(10, 22);
  ctx.closePath();
  ctx.fill();

  // Right tower
  ctx.beginPath();
  ctx.moveTo(14, 22);
  ctx.lineTo(14, -24);
  ctx.lineTo(26, -16);
  ctx.lineTo(26, 22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0c182c';
  ctx.fillRect(-4, -32, 2.5, 44);
  ctx.fillRect(2, -28, 2.5, 40);

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, 6, 44, 22, -0.25, 0.25, Math.PI * 1.65);
  ctx.stroke();

  ctx.strokeStyle = '#fff5cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 4, 38, 16, -0.25, 0.4, Math.PI * 1.45);
  ctx.stroke();

  ctx.restore();
}

export function getSentinelBannerTexture(keySuffix = 'canopy'): THREE.CanvasTexture {
  return makeCanvasTexture(`sentinel-banner-${keySuffix}`, 1280, 256, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#09111e');
    bg.addColorStop(0.5, '#0f1c33');
    bg.addColorStop(1, '#060c17');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(285, h / 2, 12, 285, h / 2, 140);
    glow.addColorStop(0, 'rgba(255, 204, 82, 0.32)');
    glow.addColorStop(1, 'rgba(255, 204, 82, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(120, 0, 320, h);

    drawSentinelEmblem(ctx, 285, h / 2 + 4, 1.78);

    ctx.textBaseline = 'middle';
    ctx.font = '800 86px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(255,255,255,0.28)';
    ctx.shadowBlur = 10;
    ctx.fillText('SENTINEL', 395, h / 2 + 2);

    const textGrad = ctx.createLinearGradient(820, 60, 1080, 190);
    textGrad.addColorStop(0, '#ffecb3');
    textGrad.addColorStop(0.5, '#f6b93b');
    textGrad.addColorStop(1, '#d98a16');
    ctx.fillStyle = textGrad;
    ctx.shadowColor = 'rgba(246, 185, 59, 0.55)';
    ctx.shadowBlur = 14;
    ctx.fillText('AI-X', 845, h / 2 + 2);
  });
}

export function getSentinelMedallionTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('sentinel-medallion', 512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h / 2, 25, w / 2, h / 2, 210);
    glow.addColorStop(0, 'rgba(255, 210, 95, 0.5)');
    glow.addColorStop(0.6, 'rgba(10, 22, 44, 0.85)');
    glow.addColorStop(1, 'rgba(10, 22, 44, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    drawSentinelEmblem(ctx, w / 2, h / 2 - 10, 3.6);

    ctx.textAlign = 'center';
    ctx.font = '800 32px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffe599';
    ctx.fillText('SENTINEL AI-X', w / 2, h / 2 + 132);
  });
}

export function getFloorBadgeTexture(floor: number): THREE.CanvasTexture {
  return makeCanvasTexture(`floor-badge-${floor}`, 320, 220, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1e66b8');
    grad.addColorStop(0.45, '#3b8fe0');
    grad.addColorStop(1, '#124a8c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle glass diagonal reflection highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.45, 0);
    ctx.lineTo(w * 0.15, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 138px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
    ctx.shadowBlur = 10;
    ctx.fillText(`${floor}F`, w / 2, h / 2 + 4);
  });
}

export function getRoomPlaqueTexture(roomNumber: string): THREE.CanvasTexture {
  return makeCanvasTexture(`room-plaque-${roomNumber}`, 256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 68px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(roomNumber, w / 2, h / 2 + 2);
  });
}

export function getParkingSignTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('parking-sign', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#091a34';
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(88, h / 2, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#1e7ce8';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#93c5fd';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 50px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('P', 88, h / 2 + 2);

    ctx.textAlign = 'left';
    ctx.font = '800 58px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('PARKING', 152, h / 2 + 2);
  });
}

export function getSecuritySignTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('security-sign', 640, 160, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a192f');
    bg.addColorStop(1, '#06101f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, w, 5);
    ctx.fillRect(0, h - 5, w, 5);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 68px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SECURITY', 34, h / 2 + 2);

    drawSentinelEmblem(ctx, w - 95, h / 2 + 4, 1.2);
  });
}

export function getDirectionalPylonTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('directional-pylon', 512, 1024, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#162030');
    bg.addColorStop(1, '#0a121e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    drawSentinelEmblem(ctx, w / 2, 130, 2.05);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 44px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SENTINEL', w / 2 - 58, 255);
    ctx.fillStyle = '#f6b93b';
    ctx.fillText('AI-X', w / 2 + 104, 255);

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(42, 305, w - 84, 3);

    const rows = [
      { icon: '↑', l1: 'Main Entrance', l2: '' },
      { icon: '→', l1: 'Visitor', l2: 'Reception' },
      { icon: '→', l1: 'Corporate', l2: 'Offices' },
      { icon: '↓', l1: 'Basement', l2: 'Parking' },
      { icon: '✦', l1: 'Security &', l2: 'Access Control' },
    ];

    rows.forEach((r, idx) => {
      const y = 395 + idx * 124;

      ctx.beginPath();
      ctx.arc(88, y, 36, 0, Math.PI * 2);
      ctx.fillStyle = '#1d7be8';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#93c5fd';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '900 40px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(r.icon, 88, y + 2);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f1f5f9';
      if (r.l2) {
        ctx.font = '700 32px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(r.l1, 148, y - 16);
        ctx.fillText(r.l2, 148, y + 20);
      } else {
        ctx.font = '700 34px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(r.l1, 148, y + 2);
      }

      if (idx < rows.length - 1) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.fillRect(42, y + 60, w - 84, 2);
      }
    });
  });
}

/** Alpha-mapped realistic botanical foliage leaf-cluster card texture */
export function getLeafClusterTexture(variant: 'bright' | 'deep' = 'bright'): THREE.CanvasTexture {
  return makeCanvasTexture(`leaf-cluster-${variant}`, 512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // Deterministic pseudo-random helper
    let seed = variant === 'bright' ? 1337 : 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const palette =
      variant === 'bright'
        ? ['#1e5624', '#2c7532', '#3c913e', '#56ab48', '#74c255']
        : ['#143d1a', '#1e5825', '#2a7230', '#3a8839', '#4c9e44'];

    // Small twig stems
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.72);
      ctx.lineTo(w * (0.2 + rand() * 0.6), h * (0.18 + rand() * 0.45));
      ctx.stroke();
    }

    // 260 crisp overlapping botanical leaves in an organic irregular crown silhouette
    for (let i = 0; i < 260; i++) {
      const angle = rand() * Math.PI * 2;
      const rad = Math.pow(rand(), 0.65) * 205;
      const lx = w / 2 + Math.cos(angle) * rad * 1.05;
      const ly = h / 2 + Math.sin(angle) * rad * 0.92;
      const leafLen = 18 + rand() * 20;
      const leafWid = 9 + rand() * 9;
      const rot = rand() * Math.PI * 2;
      const col = palette[Math.floor(rand() * palette.length)];

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, leafLen, leafWid, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit leaf midrib highlight on upper leaves
      if (ly < h * 0.52 && rand() > 0.45) {
        ctx.fillStyle = 'rgba(210, 245, 130, 0.25)';
        ctx.beginPath();
        ctx.ellipse(-2, -1, leafLen * 0.65, leafWid * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  });
}

/** Rich organic boxwood hedge texture for planters & borders */
export function getHedgeTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(
    'boxwood-hedge',
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#18441e';
      ctx.fillRect(0, 0, w, h);
      let seed = 9001;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      const cols = ['#1b4d22', '#26682c', '#337f36', '#469942', '#5cb351'];
      for (let i = 0; i < 1800; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const rx = 5 + rand() * 8;
        const ry = 3 + rand() * 5;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI);
        ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    { repeatX: 3, repeatY: 1 }
  );
}

/** Natural tree bark texture */
export function getBarkTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(
    'tree-bark',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) {
        const x = (i * 37) % w;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(28, 18, 10, 0.35)' : 'rgba(110, 82, 58, 0.25)';
        ctx.fillRect(x, 0, 3 + (i % 5), h);
      }
    },
    { repeatX: 2, repeatY: 3 }
  );
}

export function getRoadTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(
    'asphalt-road',
    1024,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#272f3b');
      grad.addColorStop(0.5, '#1e242e');
      grad.addColorStop(1, '#262e39');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 8500; i++) {
        const x = (i * 73) % w;
        const y = (i * 139) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x, y, 2, 2);
      }

      // Yellow center line
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, h * 0.48, w, 6);

      // Dashed white lane lines
      ctx.fillStyle = '#f1f5f9';
      for (let x = 30; x < w; x += 136) {
        ctx.fillRect(x, h * 0.22, 66, 6);
        ctx.fillRect(x, h * 0.76, 66, 6);
      }
    },
    { repeatX: 4, repeatY: 1 }
  );
}

export function getHazardCurbTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(
    'hazard-curb',
    256,
    64,
    (ctx, w, h) => {
      const stripeW = 32;
      for (let x = 0; x < w; x += stripeW) {
        ctx.fillStyle = (x / stripeW) % 2 === 0 ? '#facc15' : '#18181b';
        ctx.fillRect(x, 0, stripeW, h);
      }
    },
    { repeatX: 10, repeatY: 1 }
  );
}

export function getPlazaTileTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(
    'plaza-tiles',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#6b7788';
      ctx.fillRect(0, 0, w, h);

      // Subtle natural stone variation
      let seed = 77;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      const step = 64;
      for (let x = 0; x < w; x += step) {
        for (let y = 0; y < h; y += step) {
          const v = 96 + Math.floor(rand() * 24);
          ctx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 18})`;
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        }
      }

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= w; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    },
    { repeatX: 14, repeatY: 10 }
  );
}

export function getSkylineFacadeTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('skyline-facade', 256, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f2547');
    bg.addColorStop(1, '#08152b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    let seed = 313;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const cols = 10;
    const rows = 28;
    const cw = w / cols;
    const rh = h / rows;
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        const p = rand();
        if (p > 0.56) {
          ctx.fillStyle = p > 0.84 ? 'rgba(253, 224, 138, 0.88)' : 'rgba(125, 211, 252, 0.72)';
          ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
        } else {
          ctx.fillStyle = 'rgba(30, 58, 102, 0.55)';
          ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    }
  });
}

export function getMarbleWallTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('dark-marble', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#121926';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = 1.8;
    for (let v = 0; v < 16; v++) {
      ctx.beginPath();
      let x = (v * 53) % w;
      let y = 0;
      ctx.moveTo(x, y);
      for (let s = 1; s <= 9; s++) {
        x += Math.sin(v * 2.1 + s) * 26;
        y = (s / 9) * h;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

// High-realism luxury corporate headquarters PBR materials (no cartoonish neon!)
export const MATERIALS = {
  // Sky-tinted reflective architectural glass for room bays (rich reflections + warm interior depth)
  roomGlass: new THREE.MeshPhysicalMaterial({
    color: '#6bbcf5',
    metalness: 0.14,
    roughness: 0.03,
    transparent: true,
    opacity: 0.28,
    reflectivity: 0.98,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.0,
    side: THREE.DoubleSide,
  }),
  // Richer sky-reflective blue glass for outer curved wing corners & rear
  blueGlass: new THREE.MeshPhysicalMaterial({
    color: '#2b7fd1',
    metalness: 0.25,
    roughness: 0.05,
    transparent: true,
    opacity: 0.72,
    reflectivity: 0.98,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.1,
    side: THREE.DoubleSide,
  }),
  balconyGlass: new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    metalness: 0.05,
    roughness: 0.05,
    transparent: true,
    opacity: 0.26,
    reflectivity: 0.95,
    envMapIntensity: 1.8,
    side: THREE.DoubleSide,
  }),
  // Glossy metallic cobalt-blue structural column finish
  blueColumn: new THREE.MeshPhysicalMaterial({
    color: '#1360d4',
    metalness: 0.88,
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.85,
  }),
  darkNavyFrame: new THREE.MeshStandardMaterial({
    color: '#0d1a2e',
    metalness: 0.72,
    roughness: 0.26,
  }),
  whiteSlabEdge: new THREE.MeshStandardMaterial({
    color: '#eef4fa',
    metalness: 0.12,
    roughness: 0.35,
  }),
  // Subtle royal-blue architectural parapet trim (only on top roof & security accents)
  royalBlueTrim: new THREE.MeshStandardMaterial({
    color: '#2563eb',
    emissive: '#1d4ed8',
    emissiveIntensity: 0.65,
    metalness: 0.6,
    roughness: 0.25,
  }),
  // Crisp cyan architectural accent line (used sparingly on security/pylon/fountain)
  cyanAccent: new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 1.1,
  }),
  // Warm champagne-gold architectural lighting trim
  goldLed: new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.55,
  }),
  // Electric cobalt-cyan architectural floor-slab edge LED (matches twilight blueprint)
  blueSlabEdgeLed: new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    emissive: '#0284c7',
    emissiveIntensity: 1.65,
    metalness: 0.35,
    roughness: 0.2,
  }),
  // Bright warm-white office ceiling glow
  warmInteriorLight: new THREE.MeshStandardMaterial({
    color: '#fff9ea',
    emissive: '#ffd27d',
    emissiveIntensity: 1.75,
  }),
  warmRoomWall: new THREE.MeshStandardMaterial({
    color: '#8f8474',
    emissive: '#4a3a22',
    emissiveIntensity: 0.12,
    roughness: 0.72,
    metalness: 0.05,
  }),
  brushedMetal: new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.86,
    roughness: 0.22,
  }),
  darkAsphalt: new THREE.MeshStandardMaterial({
    color: '#1e2631',
    roughness: 0.78,
    metalness: 0.08,
  }),
};
