import * as THREE from 'three';
import { LegoBatch, PLATE, UNIT } from '../legoBuilder.js';
import { COLORS } from '../palette.js';

/**
 * Stage 1: 100% Standard LEGO Golden Gate Bridge split into separate falling parts:
 * West Tower, East Tower, Roadway & Cables, and animated Bridge Cars!
 */
export function buildGoldenGateStage() {
  const root = new THREE.Group();
  root.name = 'stage-golden-gate';
  const dropParts = [];

  function registerPart(group, baseDelay, bounciness = 1.0) {
    root.add(group);
    dropParts.push({ group, baseDelay, bounciness });
  }

  const bridgeZ = 5;
  const deckY = 11;
  const xWest = -14;
  const xEast = 0;
  const towerWestX = -10;
  const towerEastX = -3;
  const towerTopY = 33;
  const legZs = [bridgeZ - 1, bridgeZ + 2];

  // 1. West & East Art Deco Towers as separate falling objects!
  [towerWestX, towerEastX].forEach((tx, idx) => {
    const tb = new LegoBatch();
    // Concrete bay pier
    tb.addBrick(tx - 1, 2, bridgeZ - 2, 2, 3, 5, COLORS.concrete, { studs: true, maxW: 2, maxD: 2 });
    tb.addBrick(tx - 1, 5, bridgeZ - 1, 2, 2, 3, COLORS.concreteLight, { studs: false, maxW: 2, maxD: 2 });

    for (const lz of legZs) {
      tb.addBrick(tx - 1, 7, lz, 2, 12, 1, COLORS.ggOrange, { studs: false, maxW: 2, maxD: 1 });
      const outerZ = lz < bridgeZ ? lz - 1 : lz + 1;
      tb.addBrick(tx, 7, outerZ, 1, 8, 1, COLORS.ggOrangeDark, { studs: true, maxW: 1, maxD: 1 });
      tb.addBrick(tx, 19, lz, 1, 7, 1, COLORS.ggOrange, { studs: false, maxW: 1, maxD: 1 });
      tb.addBrick(tx, 26, lz, 1, 7, 1, COLORS.ggOrangeLight, { studs: false, maxW: 1, maxD: 1 });
      tb.addPiece(tx + 0.2, 33, lz + 0.2, 0.6, 1, 0.6, COLORS.windowWarm, { glow: true, studs: false });
    }

    for (const sy of [16, 22, 27, 31]) {
      tb.addPiece(tx, sy, bridgeZ, 1, 2, 2, COLORS.ggOrangeDark, { studs: false });
    }

    registerPart(tb.build(`gg-tower-${idx}`), 1.05 + idx * 0.16, 0.9);
  });

  // 2. Roadway Deck, Guardrails & 100% Connected LEGO Stepped Catenary Cables
  const spanBatch = new LegoBatch();
  for (let x = xWest; x < xEast; x += 2) {
    spanBatch.addPiece(x, deckY - 1, bridgeZ, 2, 1, 2, COLORS.ggOrangeDark, { studs: false });
    spanBatch.addPiece(x, deckY, bridgeZ, 2, 1, 2, COLORS.asphalt, { studs: false });
    if (Math.abs(x) % 4 === 0) {
      spanBatch.addPiece(x + 0.3, deckY + 1, bridgeZ + 0.85, 1.2, 0.3, 0.3, COLORS.roadLine, {
        studs: false,
      });
    }
  }

  for (let x = xWest; x < xEast; x += 1) {
    const atTower =
      (x >= towerWestX - 1 && x <= towerWestX) ||
      (x >= towerEastX - 1 && x <= towerEastX);
    if (atTower) continue;

    spanBatch.addPiece(x, deckY, bridgeZ - 1, 1, 1.5, 1, COLORS.ggOrange, { studs: false });
    spanBatch.addPiece(x, deckY, bridgeZ + 2, 1, 1.5, 1, COLORS.ggOrange, { studs: false });
  }

  function cableHeightPlates(x) {
    if (x >= towerWestX && x <= towerEastX) {
      const mid = (towerWestX + towerEastX) * 0.5;
      const half = (towerEastX - towerWestX) * 0.5;
      const u = (x - mid) / half;
      return Math.round(deckY + 4 + (towerTopY - 2 - (deckY + 4)) * (u * u));
    }
    if (x < towerWestX) {
      const u = (x - xWest) / (towerWestX - xWest);
      return Math.round(deckY + 1.5 + (towerTopY - 2 - (deckY + 1.5)) * (u * u));
    }
    const u = (xEast - x) / (xEast - towerEastX);
    return Math.round(deckY + 1.5 + (towerTopY - 2 - (deckY + 1.5)) * (u * u));
  }

  for (const cz of legZs) {
    for (let x = xWest; x < xEast; x += 1) {
      if (x === towerWestX || x === towerEastX) continue;

      const cy = cableHeightPlates(x);
      const prevY = x > xWest ? cableHeightPlates(x - 1) : deckY + 1.5;
      const nextY = x + 1 < xEast ? cableHeightPlates(x + 1) : deckY + 1.5;
      const minAdj = Math.min(cy, prevY, nextY);
      const bottomY = Math.max(deckY + 1.5, Math.min(cy, minAdj + 1));
      const cableH = Math.max(1.5, cy + 1.5 - bottomY);

      spanBatch.addBrick(x + 0.15, bottomY, cz + 0.15, 0.7, cableH, 0.7, COLORS.ggCable, {
        studs: true,
        maxW: 1,
        maxD: 1,
      });

      const isTowerFoot = x === towerWestX - 1 || x === towerEastX - 1;
      if (!isTowerFoot && Math.abs(x) % 2 === 0) {
        const startY = deckY + 1.5;
        const rodH = bottomY - startY;
        if (rodH >= 0.6) {
          spanBatch.addRound(x + 0.5, startY, cz + 0.5, 0.34, rodH, COLORS.ggOrangeLight, {
            studs: false,
          });
        }
      }
    }
  }
  // 2B. Presidio Viaduct Ramp connecting Golden Gate Bridge (x = 0, y = 11) cleanly into SF waterfront (x = 4, y = 4)!
  // Every brick sits strictly ABOVE the flat h = 4 Presidio ground (ZERO overlap / ZERO Z-fighting!)
  const rampHeights = [10, 8, 6, 5]; // x = 0, 1, 2, 3 -> lands cleanly on x = 4 street (y = 4..5)
  for (let i = 0; i < rampHeights.length; i++) {
    const rx = xEast + i;
    const ry = rampHeights[i];
    // Concrete viaduct support columns sitting cleanly on top of y = 4 grass
    if (ry > 4) {
      spanBatch.addBrick(rx, 4, bridgeZ, 1, ry - 4, 2, COLORS.concrete, {
        studs: false,
        maxW: 1,
        maxD: 2,
      });
    }
    // Continuous asphalt roadbed + side curbs + yellow stripe
    spanBatch.addPiece(rx, ry, bridgeZ, 1, 1, 2, COLORS.asphalt, { studs: false });
    spanBatch.addPiece(rx, ry, bridgeZ - 0.5, 1, 1.3, 0.5, COLORS.concreteLight, { studs: false });
    spanBatch.addPiece(rx, ry, bridgeZ + 2, 1, 1.3, 0.5, COLORS.concreteLight, { studs: false });
    if (i % 2 === 0) {
      spanBatch.addPiece(rx + 0.15, ry + 1, bridgeZ + 0.85, 0.7, 0.28, 0.3, COLORS.roadLine, {
        studs: false,
      });
    }
  }

  // Marin Headlands west approach road (x = -16..-14, y = 11) so the bridge anchors smoothly on the west too
  spanBatch.addPiece(xWest - 2, deckY, bridgeZ, 2, 1, 2, COLORS.asphalt, { studs: false });
  spanBatch.addPiece(xWest - 1.6, deckY + 1, bridgeZ + 0.85, 1.0, 0.28, 0.3, COLORS.roadLine, {
    studs: false,
  });

  registerPart(spanBatch.build('gg-deck-and-cables'), 1.32, 0.85);

  // 3. Bridge Cars driving from Marin across the Golden Gate Bridge & down the Presidio ramp into SF!
  const carsDrop = new THREE.Group();
  const car1 = makeMiniLegoCar(COLORS.carCoral);
  const car2 = makeMiniLegoCar(COLORS.carYellow);
  carsDrop.add(car1, car2);
  registerPart(carsDrop, 1.55, 1.3);

  function roadElevationWorld(x) {
    if (x <= xEast) return (deckY + 1) * PLATE;
    if (x >= xEast + 4) return 5 * PLATE;
    const u = (x - xEast) / 4;
    return ((deckY + 1) * (1 - u) + 5 * u) * PLATE;
  }

  const rampPitch = Math.atan2(7 * PLATE, 4 * UNIT);

  function update(elapsed) {
    const startX = xWest - 1.2;
    const endX = xEast + 3.8;
    const span = endX - startX;

    const x1 = startX + ((elapsed * 1.9) % span);
    const x2 = endX - ((elapsed * 1.5 + span * 0.45) % span);

    car1.position.set(x1 * UNIT, roadElevationWorld(x1), (bridgeZ + 1.45) * UNIT);
    car1.rotation.z = x1 > xEast ? -rampPitch : 0;

    car2.position.set(x2 * UNIT, roadElevationWorld(x2), (bridgeZ + 0.55) * UNIT);
    car2.rotation.z = x2 > xEast ? -rampPitch : 0;
  }

  return { group: root, dropParts, update };
}

function makeMiniLegoCar(bodyColor) {
  const b = new LegoBatch();
  b.addPiece(-0.7, 0, -0.38, 1.4, 1, 0.76, bodyColor, { studs: false });
  b.addPiece(-0.35, 1, -0.3, 0.7, 1, 0.6, COLORS.windowGlass, {
    glossy: true,
    studs: true,
  });
  return b.build('mini-bridge-car', { castShadow: true, receiveShadow: false });
}
