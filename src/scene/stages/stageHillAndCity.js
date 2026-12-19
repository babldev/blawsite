import * as THREE from 'three';
import { LegoBatch, PLATE, UNIT } from '../legoBuilder.js';
import { COLORS } from '../palette.js';
import { sampleIsland } from './stageBaseIsland.js';

function streetPlates(z) {
  const climb = Math.max(0, Math.min(1, (5 - z) / 15));
  return 4 + Math.round(climb * 12);
}

function streetWorldY(z) {
  const climb = Math.max(0, Math.min(1, (5 - z) / 15));
  return (4 + climb * 12) * PLATE;
}

/**
 * Stage 2: Returns individual landmark groups (`dropParts`) so each building,
 * house, tower, street, tree cluster, and the Cable Car falls in with its own
 * randomized timing and bounce!
 */
export function buildHillAndCityStage() {
  const root = new THREE.Group();
  root.name = 'stage-hill-and-city';
  const dropParts = [];

  function registerPart(group, baseDelay, bounciness = 1.0) {
    root.add(group);
    dropParts.push({ group, baseDelay, bounciness });
  }

  // 1. Hyde St Steep Cable Car Street & Vintage Streetlamps
  const streetBatch = new LegoBatch();
  for (let z = 4; z >= -10; z -= 2) {
    const h = streetPlates(z + 1);
    streetBatch.addPiece(4, h, z, 1, 1, 2, COLORS.sidewalk, { studs: false });
    streetBatch.addPiece(7, h, z, 1, 1, 2, COLORS.sidewalk, { studs: false });
    streetBatch.addPiece(5, h, z, 2, 1, 2, COLORS.asphalt, { studs: false });
    streetBatch.addPiece(5.2, h + 1, z, 0.22, 0.35, 2, COLORS.railSteel, { studs: false });
    streetBatch.addPiece(6.58, h + 1, z, 0.22, 0.35, 2, COLORS.railSteel, { studs: false });

    if ((4 - z) % 6 === 2) {
      streetBatch.addRound(4.5, h + 1, z + 1, 0.34, 4, COLORS.cableRoof, { studs: false });
      streetBatch.addPiece(4.25, h + 5, z + 0.75, 0.5, 0.8, 0.5, COLORS.windowWarm, {
        glow: true,
        studs: false,
      });
    }
  }
  registerPart(streetBatch.build('hyde-street'), 0.18, 0.75);

  // 2. Five Pastel Painted Ladies — each house drops in individually!
  const ladies = [
    { x: -7.5, color: COLORS.ladyMint, roof: COLORS.roofSlate, hOffset: 0, flower: COLORS.ladyCoral },
    { x: -5.3, color: COLORS.ladyCoral, roof: COLORS.roofTerracotta, hOffset: 1, flower: COLORS.wharfYellow },
    { x: -3.1, color: COLORS.ladyButter, roof: COLORS.roofSlate, hOffset: 0, flower: COLORS.ladySky },
    { x: -0.9, color: COLORS.ladySky, roof: COLORS.roofSlate, hOffset: 1, flower: COLORS.ladyCoral },
    { x: 1.3, color: COLORS.ladyLavender, roof: COLORS.roofTerracotta, hOffset: 0, flower: COLORS.wharfYellow },
  ];

  const terraceY = 12;
  ladies.forEach((house, idx) => {
    const b = new LegoBatch();
    const bodyH = 6 + house.hOffset;

    b.addBrick(house.x, terraceY, -10, 2, 2, 3, COLORS.ladyCream, { studs: false, maxW: 2, maxD: 2 });
    b.addPiece(house.x + 0.2, terraceY, -7, 0.9, 1, 0.8, COLORS.trimWhite, { studs: false });
    b.addPiece(house.x + 1.25, terraceY, -6.9, 0.55, 0.9, 0.55, house.flower, { studs: true });

    b.addBrick(house.x, terraceY + 2, -10, 2, bodyH, 3, house.color, { studs: false, maxW: 2, maxD: 2 });

    b.addPiece(house.x + 0.3, terraceY + 2, -7, 1.4, 1, 0.65, COLORS.trimWhite, { studs: false });
    b.addPiece(house.x + 0.45, terraceY + 3, -7, 1.1, 2, 0.65, COLORS.windowWarm, { glow: true, studs: false });
    b.addPiece(house.x + 0.3, terraceY + 5, -7, 1.4, 1, 0.65, COLORS.trimWhite, { studs: false });
    if (bodyH > 6) {
      b.addPiece(house.x + 0.45, terraceY + 6, -7, 1.1, 1, 0.65, COLORS.windowGlass, { glossy: true, studs: false });
    }

    const roofY = terraceY + 2 + bodyH;
    b.addBrick(house.x - 0.1, roofY, -10.1, 2.2, 1, 3.4, COLORS.trimWhite, { studs: false, maxW: 2, maxD: 2 });
    b.addBrick(house.x, roofY + 1, -10, 2, 1, 3, house.roof, { studs: true, maxW: 2, maxD: 2 });
    b.addPiece(house.x + 0.3, roofY + 2, -9.6, 1.4, 1, 2.2, house.roof, { studs: true });
    b.addPiece(house.x + 1.2, roofY + 2, -9.8, 0.6, 2, 0.6, COLORS.roofTerracotta, { studs: true });

    registerPart(b.build(`painted-lady-${idx}`), 0.32 + idx * 0.11, 1.15);
  });

  // 3. Telegraph Hill — Coit Tower
  const coitBatch = new LegoBatch();
  const coitBase = 10;
  coitBatch.addRound(9.0, coitBase, 1.0, 2.2, 3, COLORS.concrete, { studs: false });
  coitBatch.addRound(9.0, coitBase + 3, 1.0, 1.75, 9, COLORS.coitCream, { studs: false });
  coitBatch.addRound(9.0, coitBase + 12, 1.0, 1.45, 3, COLORS.spireWhite, { studs: true });
  coitBatch.addPiece(8.75, coitBase + 15, 0.75, 0.5, 1, 0.5, COLORS.windowWarm, { glow: true, studs: false });
  registerPart(coitBatch.build('coit-tower'), 0.52, 1.05);

  // 4. Financial District — Transamerica Pyramid rising from the flat downtown waterfront (y = 6)
  const pyBatch = new LegoBatch();
  const pyBase = 6;
  // Crisp podium base
  pyBatch.addBrick(8.7, pyBase, -9.8, 3.6, 3, 3.6, COLORS.concreteLight, {
    studs: false,
    maxW: 2,
    maxD: 2,
  });
  const pySteps = [
    { size: 3.4, h: 3 },
    { size: 3.0, h: 3 },
    { size: 2.6, h: 3 },
    { size: 2.2, h: 3 },
    { size: 1.8, h: 3 },
    { size: 1.4, h: 3 },
    { size: 1.0, h: 3 },
    { size: 0.6, h: 4 },
  ];
  let curY = pyBase + 3;
  for (let i = 0; i < pySteps.length; i++) {
    const st = pySteps[i];
    const half = st.size * 0.5;
    pyBatch.addPiece(
      10.5 - half,
      curY,
      -8.0 - half,
      st.size,
      st.h,
      st.size,
      i % 2 === 0 ? COLORS.spireWhite : COLORS.spireLight,
      { studs: i < pySteps.length - 1 }
    );
    curY += st.h;
  }
  // Twin iconic elevator wings physically attached directly into the pyramid shaft (ZERO floating!)
  pyBatch.addBrick(8.8, pyBase + 3, -8.4, 0.7, 12, 0.8, COLORS.spireLight, { studs: true, maxW: 1, maxD: 1 });
  pyBatch.addBrick(11.5, pyBase + 3, -8.4, 0.7, 12, 0.8, COLORS.spireLight, { studs: true, maxW: 1, maxD: 1 });
  pyBatch.addPiece(10.3, curY, -8.2, 0.4, 1.5, 0.4, COLORS.windowWarm, { glow: true, studs: false });
  registerPart(pyBatch.build('transamerica-pyramid'), 0.64, 0.95);

  // 5. Supporting Downtown Mid-Rises on flat FiDi plaza (y = 6)
  const dtBatch = new LegoBatch();
  dtBatch.addBrick(13.0, pyBase, -7.2, 2, 12, 2, COLORS.concreteLight, { studs: false, maxW: 2, maxD: 2 });
  dtBatch.addPiece(13.0, pyBase + 12, -7.2, 2, 3, 2, COLORS.windowGlass, { glossy: true, studs: true });
  dtBatch.addBrick(8.8, pyBase, -5.2, 2, 9, 2, COLORS.ladyCream, { studs: false, maxW: 2, maxD: 2 });
  dtBatch.addPiece(8.8, pyBase + 9, -5.2, 2, 2, 2, COLORS.windowGlass, { glossy: true, studs: true });
  registerPart(dtBatch.build('downtown-towers'), 0.76, 1.0);

  // 6. Lush SF Cypress & Eucalyptus Trees + Wildflowers
  const treeBatch = new LegoBatch();
  const trees = [
    { x: -15.5, z: 2.2, tall: true },
    { x: -14.2, z: 8.2, tall: false },
    { x: -16.2, z: 6.8, tall: false },
    { x: 1.2, z: 2.0, tall: true },
    { x: 2.6, z: 0.4, tall: false },
    { x: -0.2, z: -0.4, tall: true },
    { x: -6.2, z: -4.2, tall: true },
    { x: -4.4, z: -2.8, tall: false },
    { x: -2.2, z: -4.0, tall: true },
    { x: 0.2, z: -3.4, tall: false },
    { x: 2.2, z: -4.5, tall: false },
    { x: -8.6, z: -6.8, tall: true },
    { x: 11.4, z: 1.8, tall: true },
    { x: 11.8, z: -1.8, tall: false },
  ];

  for (const tr of trees) {
    const c = sampleIsland(tr.x, tr.z);
    if (!c || c.type.startsWith('water') || c.type === 'streetBase' || c.type === 'bridgeRamp') continue;
    const gy = c.h;
    treeBatch.addRound(tr.x, gy, tr.z, 0.52, 3, COLORS.treeTrunk, { studs: false });
    if (tr.tall) {
      treeBatch.addRound(tr.x, gy + 3, tr.z, 1.5, 2, COLORS.foliageDark, { studs: true });
      treeBatch.addRound(tr.x, gy + 5, tr.z, 1.15, 2, COLORS.foliageMid, { studs: true });
      treeBatch.addRound(tr.x, gy + 7, tr.z, 0.75, 1.5, COLORS.foliageLight, { studs: true });
    } else {
      treeBatch.addPiece(tr.x - 0.75, gy + 3, tr.z - 0.75, 1.5, 2, 1.5, COLORS.foliageMid, { studs: true });
      treeBatch.addPiece(tr.x - 0.5, gy + 5, tr.z - 0.5, 1.0, 1.2, 1.0, COLORS.foliageLight, { studs: true });
    }
  }

  const flowers = [
    [-5.4, -4.6, COLORS.wharfYellow],
    [-1.4, -4.8, COLORS.ladyCoral],
    [1.6, -1.8, COLORS.ladyLavender],
    [2.4, 2.6, COLORS.wharfYellow],
    [-14.6, 3.4, COLORS.ladyCoral],
  ];
  for (const [fx, fz, fcol] of flowers) {
    const c = sampleIsland(fx, fz);
    if (!c || c.type.startsWith('water')) continue;
    treeBatch.addPiece(fx - 0.25, c.h, fz - 0.25, 0.5, 0.6, 0.5, fcol, { studs: true });
  }
  registerPart(treeBatch.build('sf-trees'), 0.85, 1.25);

  // 7. Animated Iconic SF LEGO Cable Car (wrapped in a drop container so it falls onto the tracks!)
  const cableCarDrop = new THREE.Group();
  cableCarDrop.name = 'cable-car-drop';
  const cableCar = buildCableCar();
  cableCar.position.set(6.0 * UNIT, streetWorldY(0), 0);
  cableCarDrop.add(cableCar);
  registerPart(cableCarDrop, 0.95, 1.35);

  const slopeAngle = Math.atan2(12 * PLATE, 15 * UNIT);
  let hopTimer = 0;

  function triggerHop() {
    hopTimer = 1.0;
  }

  function update(elapsed, dt = 0.016) {
    const cycle = (Math.sin(elapsed * 0.4 - Math.PI * 0.5) + 1) * 0.5;
    const z = 4.2 - cycle * 12.2;
    const baseY = streetWorldY(z) + PLATE * 1.35;

    let hopOffset = 0;
    if (hopTimer > 0) {
      hopTimer = Math.max(0, hopTimer - dt * 2.4);
      hopOffset = Math.sin(hopTimer * Math.PI) * 0.9;
    }

    cableCar.position.set(6.0 * UNIT, baseY + hopOffset, z * UNIT);
    cableCar.rotation.x = slopeAngle;
  }

  return { group: root, dropParts, cableCar, triggerHop, update };
}

function buildCableCar() {
  const b = new LegoBatch();
  b.addPiece(-0.7, 0, -1.5, 1.4, 1, 3.0, COLORS.cableRoof, { studs: false });
  b.addPiece(-0.85, 1, -1.8, 1.7, 2, 3.6, COLORS.cableMaroon, { studs: false });
  b.addPiece(-0.85, 3, -1.8, 1.7, 0.5, 3.6, COLORS.cableGold, { studs: false });
  b.addPiece(-0.75, 3.5, -1.0, 1.5, 0.6, 2.0, COLORS.cableCream, { studs: false });
  b.addPiece(-0.75, 4.1, -0.9, 1.5, 1.4, 1.8, COLORS.windowGlass, { glossy: true, studs: false });
  b.addPiece(-0.75, 5.5, -1.0, 1.5, 0.5, 2.0, COLORS.cableCream, { studs: false });
  for (const sx of [-0.75, 0.55]) {
    for (const sz of [-1.7, 1.5]) {
      b.addPiece(sx, 3.5, sz, 0.2, 2.5, 0.2, COLORS.cableGold, { studs: false });
    }
  }
  b.addPiece(-0.9, 6.0, -1.9, 1.8, 1.0, 3.8, COLORS.cableRoof, { studs: false });
  b.addPiece(-0.6, 7.0, -1.3, 1.2, 0.8, 2.6, COLORS.cableCream, { studs: true });
  b.addRound(0, 7.8, 1.4, 0.36, 0.7, COLORS.cableGold, { studs: false });

  b.addPiece(-0.22, 1.8, 1.82, 0.44, 0.7, 0.22, COLORS.windowWarm, { glow: true, studs: false });
  b.addPiece(-0.22, 1.8, -2.04, 0.44, 0.7, 0.22, COLORS.windowWarm, { glow: true, studs: false });

  return b.build('lego-cable-car', { castShadow: true, receiveShadow: true });
}
