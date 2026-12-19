import * as THREE from 'three';
import { LegoBatch, PLATE, UNIT } from '../legoBuilder.js';
import { COLORS } from '../palette.js';

/**
 * True-to-SF organic coastline & elevation field with level building pads
 * (so Painted Ladies, Coit Tower, Transamerica Pyramid, and Bridge landings
 * sit 100% flush with zero clipping or Z-fighting!).
 */
export function sampleIsland(x, z) {
  const nx = (x + 0.5) / 18.0;
  const nz = (z + 0.5) / 16.0;
  const wobble =
    0.055 * Math.sin(x * 0.26 + z * 0.21) +
    0.04 * Math.cos(x * 0.19 - z * 0.29);
  const r2 = nx * nx + nz * nz + wobble;
  if (r2 > 1.0) return null;

  const edgeFade = Math.min(1, (1.0 - r2) * 3.0);

  // 1. Marin Headlands (west anchor of Golden Gate Bridge: x = -18..-11.5, z = 0..11)
  const marinDist = Math.hypot((x + 15.2) / 4.4, (z - 5.5) / 5.2);
  if (marinDist < 1.0) {
    // Level road landing pad right where Golden Gate deck touches Marin (x = -16..-14, z = 4..8)
    if (x >= -16 && x <= -13.5 && z >= 4 && z <= 8) {
      return { type: 'bridgeRamp', h: 11 };
    }
    const h = 3 + Math.round(Math.pow(1 - marinDist, 0.72) * 10);
    return { type: h >= 5 ? 'grass' : 'rock', h: Math.min(13, h) };
  }

  // 2. San Francisco Peninsula curved coastline
  const northShoreZ = x >= -1.5
    ? 5.8 + Math.sin(x * 0.25) * 0.6
    : -1.5 + Math.cos((x + 6) * 0.35) * 1.3;
  const westShoreX = z <= -1.5
    ? -10.8 + Math.sin(z * 0.3) * 1.1
    : -1.5 + (z - 1) * 0.15;

  if (x >= westShoreX && z <= northShoreZ) {
    // A) Flat Presidio Parkland cleanly underneath the Bridge Viaduct (h = 4, ZERO overlap with viaduct piers!)
    if (x >= -1 && x <= 4 && z >= 4 && z <= 7) {
      return { type: 'grass', h: 4 };
    }

    // B) Hyde St Steep Cable Car Corridor (x = 4..8, z = -10..5)
    if (x >= 4 && x <= 8 && z >= -10 && z <= 5) {
      const climb = Math.max(0, Math.min(1, (5 - z) / 15));
      return { type: 'streetBase', h: 4 + Math.round(climb * 12) };
    }

    // C) Level Painted Ladies Terrace Pad (x = -8..+3, z = -10..-6) — zero clipping!
    if (x >= -8 && x <= 3 && z >= -10 && z <= -6) {
      return { type: 'terrace', h: 12 };
    }

    // D) Level Telegraph Hill Pad for Coit Tower (x = 7..11, z = -1..3)
    if (x >= 7 && x <= 11 && z >= -1 && z <= 3) {
      return { type: 'grass', h: 10 };
    }

    // E) Flat Financial District Downtown Pad (low waterfront elevation y = 6, true to SF!)
    if (x >= 8 && x <= 15 && z >= -11 && z <= -3) {
      return { type: 'plaza', h: 6 };
    }

    // F) Organic Rolling San Francisco Hills everywhere else
    const inFromNorth = Math.min(1, (northShoreZ - z) / 4.2);
    const inFromWest = Math.min(1, (x - westShoreX) / 4.5);
    const southRise = Math.max(0, Math.min(1, (5 - z) / 16));
    const alamo = Math.max(0, 1 - Math.hypot((x + 3.5) / 5.5, (z + 5.5) / 5.0)) * 4.5;
    const wave = Math.sin(x * 0.32) * 0.6 + Math.cos(z * 0.34) * 0.6;

    const rawH =
      3.2 +
      southRise * 11.5 * Math.pow(inFromNorth, 0.48) * Math.pow(inFromWest, 0.45) +
      alamo;
    const fadedH = 3.0 + (rawH - 3.0) * Math.pow(edgeFade, 0.45) + wave * 0.35;
    const h = Math.max(3, Math.min(16, Math.round(fadedH)));

    if (x >= 4 && z >= 4 && h <= 5) {
      return { type: 'promenade', h: 4 };
    }
    return { type: h <= 3 ? 'sand' : 'grass', h };
  }

  // 3. Glossy San Francisco Bay & Golden Gate Strait
  const shallow =
    (x > -2 && z > northShoreZ && z < northShoreZ + 5.5) ||
    (x < -10 && marinDist < 1.35);
  return { type: shallow ? 'waterShallow' : 'waterMid', h: 2 };
}

function makePrintedTileTexture(width, height, drawFn, anisotropy = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Crisp 5-row LEGO brick pixel font for "BRADY LAW"
const LEGO_FONT = {
  B: ['110', '101', '110', '101', '110'],
  R: ['110', '101', '110', '101', '101'],
  A: ['010', '101', '111', '101', '101'],
  D: ['110', '101', '101', '101', '110'],
  Y: ['101', '101', '010', '010', '010'],
  L: ['100', '100', '100', '100', '111'],
  W: ['10001', '10001', '10101', '11011', '10001'],
};

/**
 * Builds "BRADY LAW" out of real 3D studded LEGO bricks mounted on the front display rail,
 * alongside two clean, icon-only clickable 3D LinkedIn & GitHub LEGO tile bricks.
 */
function buildInScenePlinth(maxAnisotropy) {
  const plinth = new THREE.Group();
  plinth.name = 'lego-architecture-plinth';

  plinth.position.set(-0.5 * UNIT, 0.7 * PLATE, 18.8 * UNIT);
  plinth.rotation.x = 0.65; // Tilted squarely toward the camera

  // 1. Sleek dark-slate LEGO display rail holding the 3D brick name + icon tiles
  const frameBatch = new LegoBatch();
  frameBatch.addBrick(-13.5, -2.5, -2.0, 27, 2.5, 4.0, 0x1e2836, {
    studs: false,
    maxW: 4,
    maxD: 2,
  });
  // Subtle colorful LEGO end-cap studs
  frameBatch.addPiece(-13.5, 0, -2.0, 1, 0.8, 1, COLORS.ggOrange, { studs: true });
  frameBatch.addPiece(-13.5, 0, 1.0, 1, 0.8, 1, COLORS.wharfYellow, { studs: true });
  frameBatch.addPiece(12.5, 0, -2.0, 1, 0.8, 1, COLORS.waterShallow, { studs: true });
  frameBatch.addPiece(12.5, 0, 1.0, 1, 0.8, 1, COLORS.ladyCoral, { studs: true });
  plinth.add(frameBatch.build('plinth-frame', { castShadow: true, receiveShadow: true }));

  // Solid recessed opaque core inside the nameplate rail so sky NEVER peeks through brick seams
  const railCore = new THREE.Mesh(
    new THREE.BoxGeometry(26.7, 2.2 * PLATE, 3.7),
    new THREE.MeshStandardMaterial({ color: 0x18202c, roughness: 0.4, metalness: 0.02 })
  );
  railCore.position.set(0, -1.25 * PLATE, 0);
  plinth.add(railCore);

  // 2. "BRADY LAW" physically built from 3D studded LEGO bricks!
  const textBatch = new LegoBatch();
  const word = 'BRADY LAW';
  let cursorX = 0;

  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (ch === ' ') {
      cursorX += 2;
      continue;
    }
    const glyph = LEGO_FONT[ch];
    if (!glyph) continue;
    const isLastName = i > 5;
    const color = isLastName ? COLORS.ggOrangeLight : 0xffffff;

    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row];
      for (let col = 0; col < line.length; col++) {
        if (line[col] === '1') {
          textBatch.addPiece(cursorX + col, 0, row, 1, 1.6, 1, color, { studs: true });
        }
      }
    }
    cursorX += glyph[0].length + 1;
  }

  const nameBricks = textBatch.build('lego-name-bricks', { castShadow: true, receiveShadow: true });
  // Scale down to crisp micro-LEGO brick scale with generous clearance before the LinkedIn tile
  const letterScale = 0.48;
  nameBricks.scale.setScalar(letterScale);
  nameBricks.position.set(-12.1, 0.04, -1.2);
  plinth.add(nameBricks);

  // 3. Two clean, icon-only square 3D LEGO tile bricks for LinkedIn & GitHub
  const linkBricks = [];

  function makeIconBrick({ label, x, bgTop, bgBottom, sideHex, studHex, url, drawIcon }) {
    const tex = makePrintedTileTexture(
      512,
      512,
      (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, bgTop);
        g.addColorStop(1, bgBottom);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Subtle glossy top plastic highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(0, 0, w, 28);

        ctx.save();
        drawIcon(ctx, w, h);
        ctx.restore();
      },
      maxAnisotropy
    );

    const group = new THREE.Group();
    group.position.set(x, 0.34, 0.0);

    const sideMat = new THREE.MeshStandardMaterial({
      color: sideHex,
      roughness: 0.24,
      metalness: 0.04,
    });
    const studMat = new THREE.MeshStandardMaterial({
      color: studHex,
      roughness: 0.22,
      metalness: 0.04,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.2,
      metalness: 0.03,
    });

    const tile = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.58, 2.9), [
      sideMat,
      sideMat,
      topMat,
      sideMat,
      sideMat,
      sideMat,
    ]);
    tile.castShadow = true;
    tile.receiveShadow = true;
    group.add(tile);

    // 3 tactile LEGO studs along the top edge of the icon brick
    const studGeo = new THREE.CylinderGeometry(0.26, 0.27, 0.18, 12);
    for (const sx of [-0.9, 0, 0.9]) {
      const st = new THREE.Mesh(studGeo, studMat);
      st.position.set(sx, 0.38, -1.05);
      group.add(st);
    }

    plinth.add(group);
    linkBricks.push({
      object: group,
      baseY: 0.34,
      hoverProgress: 0,
      url,
      label,
    });
  }

  // LinkedIn icon-only LEGO brick
  makeIconBrick({
    label: 'LinkedIn',
    x: 7.4,
    bgTop: '#1678d4',
    bgBottom: '#0a58a8',
    sideHex: 0x0b529c,
    studHex: 0x2689e6,
    url: 'https://www.linkedin.com/pub/brady-law/11/777/ab8',
    drawIcon: (ctx, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.54;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cx - 120, cy - 118, 240, 236, 44);
      ctx.fill();

      ctx.fillStyle = '#0a58a8';
      ctx.font = '800 182px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('in', cx, cy + 8);
    },
  });

  // GitHub icon-only LEGO brick (official Octocat silhouette!)
  makeIconBrick({
    label: 'GitHub',
    x: 10.7,
    bgTop: '#2b313a',
    bgBottom: '#181c22',
    sideHex: 0x161a20,
    studHex: 0x39414d,
    url: 'https://github.com/babldev',
    drawIcon: (ctx, w, h) => {
      const octocat = new Path2D(
        'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 ' +
        '0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756 ' +
        '-1.089-.745.083-.729.083-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998 ' +
        '.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22 ' +
        '-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 ' +
        '1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176 ' +
        '.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 ' +
        '0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297 ' +
        'c0-6.627-5.373-12-12-12'
      );
      const scale = 11.4;
      ctx.translate(w * 0.5 - 12 * scale, h * 0.54 - 12 * scale);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#ffffff';
      ctx.fill(octocat);
    },
  });

  return { plinth, linkBricks };
}

/**
 * Stage 0 (First WebGL frame):
 * Organic San Francisco archipelago + solid sculpted bedrock + glossy opaque bay mosaic
 * (zero transparent sorting flicker!) + built-in LEGO Architecture nameplate.
 */
export function buildBaseIslandStage(maxAnisotropy = 4) {
  const root = new THREE.Group();
  root.name = 'stage-base-island';

  const batch = new LegoBatch();

  const grid = new Map();
  const keyOf = (gx, gz) => `${gx},${gz}`;

  for (let gx = -18; gx <= 16; gx += 2) {
    for (let gz = -16; gz <= 16; gz += 2) {
      const cell = sampleIsland(gx + 1, gz + 1);
      if (cell) {
        grid.set(keyOf(gx, gz), cell);
      }
    }
  }

  const waterMidPalette = [0x2e94b8, 0x39a1c2, 0x43adc9, 0x3399bc];
  const waterShallowPalette = [0x58bed3, 0x67c8da, 0x4fb5cc];
  const grassPalette = [COLORS.islandGrass, COLORS.islandGrassLight, 0x73b066];
  const rockPalette = [COLORS.islandRock, COLORS.islandRockDark, 0xbdb39d];

  // 1. Solid wider staggered lower LEGO bedrock courses (run-length merged into 4x2 / 6x2 / 8x2 bricks!)
  // Plus a recessed opaque inner core slightly inside the perimeter so sky NEVER peeks through brick seams!
  for (let gz = -16; gz <= 16; gz += 2) {
    let runStart = null;
    for (let gx = -18; gx <= 18; gx += 2) {
      const cell = gx <= 16 ? grid.get(keyOf(gx, gz)) : null;
      if (cell && runStart === null) {
        runStart = gx;
      } else if (!cell && runStart !== null) {
        const runW = gx - runStart;
        // Upper bedrock course (y = -2..0) in wider 4-stud & 6-stud standard LEGO bricks
        batch.addBrick(runStart, -2, gz, runW, 2, 2, COLORS.islandRock, {
          studs: false,
          palette: rockPalette,
          maxW: 6,
          maxD: 2,
        });
        // Stepped inner lower bedrock course (y = -4..-2) inset by 2 studs on each end
        if (runW > 4) {
          batch.addBrick(runStart + 2, -4, gz, runW - 4, 2, 2, COLORS.islandRockDark, {
            studs: false,
            maxW: 6,
            maxD: 2,
          });
        }
        runStart = null;
      }
    }
  }

  // Subtle recessed light-blocker core beneath each cell's top surface (prevents any hairline seam peek-through)
  const coreBatch = new LegoBatch();

  for (let gx = -18; gx <= 16; gx += 2) {
    for (let gz = -16; gz <= 16; gz += 2) {
      const cell = grid.get(keyOf(gx, gz));
      if (!cell) continue;

      let minNeighborH = cell.h;
      for (let dx = -2; dx <= 2; dx += 2) {
        for (let dz = -2; dz <= 2; dz += 2) {
          if (dx === 0 && dz === 0) continue;
          const nb = grid.get(keyOf(gx + dx, gz + dz));
          const nh = nb ? nb.h : 0;
          if (nh < minNeighborH) minNeighborH = nh;
        }
      }

      if (cell.type === 'waterMid' || cell.type === 'waterShallow') {
        batch.addPiece(gx, 0, gz, 2, 1, 2, COLORS.waterDeep, { studs: false });
        const pal = cell.type === 'waterShallow' ? waterShallowPalette : waterMidPalette;
        const wCol = pal[Math.abs(gx * 3 + gz * 5) % pal.length];
        const underPier = gx >= 4 && gx <= 12 && gz >= 6 && gz <= 12;
        const underBridgePier = (gx === -12 || gx === -10 || gx === -4 || gx === -2) && gz >= 2 && gz <= 8;
        batch.addPiece(gx, 1, gz, 2, 1, 2, wCol, {
          glossy: true,
          studs: !underPier && !underBridgePier && Math.abs(gx + gz) % 4 === 0,
        });
        continue;
      }

      // Solid land brick skirt (covering all 8 neighbors + inner core down to y = 0)
      const skirtStart = Math.max(0, minNeighborH - 1);
      const skirtH = Math.max(0, cell.h - 1 - skirtStart);
      if (skirtH > 0) {
        batch.addBrick(gx, skirtStart, gz, 2, skirtH, 2, COLORS.islandRock, {
          studs: false,
          palette: rockPalette,
          maxW: 2,
          maxD: 2,
        });
      }
      // Recessed opaque inner core inside every land column (inset by 0.14 so it never Z-fights outer bricks!)
      if (cell.h > 2) {
        coreBatch.addPiece(gx + 0.14, 0, gz + 0.14, 1.72, cell.h - 1.2, 1.72, COLORS.islandRockDark, {
          studs: false,
        });
      }

      if (cell.type === 'streetBase') {
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, COLORS.islandRockDark, { studs: false });
      } else if (cell.type === 'bridgeRamp') {
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, COLORS.asphalt, { studs: false });
      } else if (cell.type === 'promenade') {
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, COLORS.sidewalk, { studs: false });
      } else if (cell.type === 'plaza' || cell.type === 'terrace') {
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, COLORS.concreteLight, { studs: false });
      } else if (cell.type === 'sand') {
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, COLORS.islandSand, { studs: true });
      } else if (cell.type === 'rock') {
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, COLORS.islandRock, { studs: true });
      } else {
        const gCol = grassPalette[Math.abs(gx * 5 + gz * 3) % grassPalette.length];
        batch.addPiece(gx, cell.h - 1, gz, 2, 1, 2, gCol, { studs: true });
      }
    }
  }

  // Subtle white LEGO wave-crest tiles cleanly on open bay water (never overlapping piers or land!)
  const foamSpots = [
    [-9, 10], [-5, 11], [-7, 2], [-3, 10], [-4, 13], [-10, 1],
  ];
  for (const [fx, fz] of foamSpots) {
    batch.addPiece(fx, 2, fz, 2, 0.35, 1, COLORS.waterFoam, { studs: false, glossy: true });
  }

  root.add(batch.build('base-island-bricks'));
  root.add(coreBatch.build('base-island-core', { castShadow: false, receiveShadow: false }));

  const { plinth, linkBricks } = buildInScenePlinth(maxAnisotropy);
  root.add(plinth);

  return { group: root, linkBricks };
}
