import * as THREE from 'three';
import { LegoBatch, PLATE } from '../legoBuilder.js';
import { COLORS } from '../palette.js';

/**
 * Stage 3: Fisherman's Wharf, Sea Lion Dock, Sailboat, Bay Ferry, and individual LEGO Clouds —
 * each returned as its own `dropParts` entry for lively per-object randomized fall & bounce!
 */
export function buildWharfAndSkyStage() {
  const root = new THREE.Group();
  root.name = 'stage-wharf-and-sky';
  const dropParts = [];

  function registerPart(group, baseDelay, bounciness = 1.0) {
    root.add(group);
    dropParts.push({ group, baseDelay, bounciness });
  }

  // 1. Open-Air Fisherman's Wharf Timber Pier, Lamp Posts, Market Kiosk, Wharf Arch & Moored Boat
  const wharfBatch = new LegoBatch();
  // Main timber pier jutting into the bay (x = 4..11, z = 6..12)
  for (let px = 4.6; px <= 10.6; px += 2.0) {
    for (let pz = 7.0; pz <= 11.2; pz += 2.1) {
      wharfBatch.addRound(px, 2, pz, 0.5, 1, COLORS.pierWoodDark, { studs: false });
    }
  }
  wharfBatch.addBrick(4, 3, 6, 7, 1, 6, COLORS.pierWood, { studs: true, maxW: 2, maxD: 2 });

  // White pier bollards & warm waterfront lamp posts along the boardwalk edge
  for (const bx of [4.5, 7.5, 10.5]) {
    wharfBatch.addRound(bx, 4, 11.5, 0.36, 1.2, COLORS.trimWhite, { studs: false });
  }
  for (const lx of [5.5, 9.5]) {
    wharfBatch.addRound(lx, 4, 10.5, 0.3, 3.5, COLORS.cableRoof, { studs: false });
    wharfBatch.addPiece(lx - 0.25, 7.5, 10.25, 0.5, 0.75, 0.5, COLORS.windowWarm, {
      glow: true,
      studs: false,
    });
  }

  // Compact open-air striped seafood / market stand on the pier (x = 7.2..10.2, z = 7.0..8.8)
  wharfBatch.addBrick(7.2, 4, 7.0, 3, 2, 1.8, COLORS.ladyCream, { studs: false, maxW: 2, maxD: 2 });
  // Corner wooden posts supporting the striped market canopy
  wharfBatch.addRound(7.35, 6, 7.2, 0.22, 2.2, COLORS.pierWoodDark, { studs: false });
  wharfBatch.addRound(10.05, 6, 7.2, 0.22, 2.2, COLORS.pierWoodDark, { studs: false });
  wharfBatch.addRound(7.35, 6, 8.65, 0.22, 2.2, COLORS.pierWoodDark, { studs: false });
  wharfBatch.addRound(10.05, 6, 8.65, 0.22, 2.2, COLORS.pierWoodDark, { studs: false });
  // Cheerful red & white striped canopy roof
  for (let i = 0; i < 4; i++) {
    wharfBatch.addPiece(
      7.0 + i * 0.85,
      8.2,
      6.8,
      0.85,
      0.8,
      2.2,
      i % 2 === 0 ? COLORS.wharfRed : COLORS.trimWhite,
      { studs: true }
    );
  }

  // Iconic Fisherman's Wharf Ship-Wheel Arch Sign at the pier entrance (x = 4.2..6.2, z = 6.2)
  wharfBatch.addBrick(4.2, 4, 6.2, 0.45, 5.5, 0.45, COLORS.wharfRed, { studs: false, maxW: 1, maxD: 1 });
  wharfBatch.addBrick(5.75, 4, 6.2, 0.45, 5.5, 0.45, COLORS.wharfRed, { studs: false, maxW: 1, maxD: 1 });
  wharfBatch.addPiece(4.0, 9.5, 6.1, 2.4, 1.1, 0.65, COLORS.wharfYellow, { studs: true });
  wharfBatch.addRound(5.2, 10.6, 6.42, 1.2, 0.75, COLORS.wharfRed, { studs: false });

  // Cute moored little white-and-blue fishing boat tied up right beside the east side of the pier!
  wharfBatch.addPiece(11.6, 2, 7.8, 1.2, 1.0, 2.6, COLORS.trimWhite, { studs: false });
  wharfBatch.addPiece(11.75, 3, 8.3, 0.9, 1.2, 1.2, COLORS.boatBlue, { studs: false });
  wharfBatch.addPiece(11.85, 4.2, 8.45, 0.7, 0.8, 0.8, COLORS.windowGlass, { glossy: true, studs: true });

  registerPart(wharfBatch.build('fishermans-wharf'), 1.65, 0.95);

  // 2. Pier 39 Sea Lion Dock (drops with a fun splashy bounce!)
  const dockBatch = new LegoBatch();
  dockBatch.addPiece(1.0, 2, 9.0, 2.2, 0.8, 2.0, COLORS.pierWood, { studs: false });
  dockBatch.addPiece(1.4, 2.8, 9.4, 1.0, 0.8, 0.5, COLORS.seaLion, { studs: false });
  dockBatch.addPiece(2.2, 3.6, 9.45, 0.4, 0.7, 0.4, COLORS.seaLion, { studs: false });
  dockBatch.addPiece(1.6, 2.8, 10.2, 0.9, 0.7, 0.45, COLORS.pierWoodDark, { studs: false });
  registerPart(dockBatch.build('sea-lion-dock'), 1.82, 1.3);

  // 3. Sailboat (own drop container so it splashes into the bay!)
  const sailboatDrop = new THREE.Group();
  const sailboat = buildSailboat();
  sailboatDrop.add(sailboat);
  registerPart(sailboatDrop, 1.95, 1.4);

  // 4. Bay Ferry (own drop container!)
  const ferryDrop = new THREE.Group();
  const ferry = buildBayFerry();
  ferryDrop.add(ferry);
  registerPart(ferryDrop, 2.08, 1.25);

  // 5. Individual Drifting LEGO Clouds (each drops gently into its sky slot!)
  const clouds = [];
  const cloudSpecs = [
    { x: -7.0, y: 12.2, z: 5.5, scale: 1.05, speed: 0.2, range: 3.6, phase: 0.2 },
    { x: -12.5, y: 14.5, z: 2.0, scale: 0.9, speed: 0.17, range: 3.2, phase: 1.7 },
    { x: 2.5, y: 18.8, z: -14.5, scale: 1.2, speed: 0.14, range: 4.5, phase: 2.9 },
    { x: 16.0, y: 14.8, z: -3.0, scale: 1.0, speed: 0.16, range: 3.5, phase: 4.1 },
    { x: -6.0, y: 17.2, z: -13.5, scale: 0.85, speed: 0.15, range: 3.0, phase: 0.9 },
  ];

  cloudSpecs.forEach((spec, idx) => {
    const cloudDrop = new THREE.Group();
    const cloud = buildLegoCloud(spec.scale);
    cloud.position.set(spec.x, spec.y, spec.z);
    cloudDrop.add(cloud);
    registerPart(cloudDrop, 2.15 + idx * 0.1, 1.15);
    clouds.push({ mesh: cloud, ...spec });
  });

  let sailHop = 0;

  function triggerSailHop() {
    sailHop = 1.0;
  }

  function update(elapsed, dt = 0.016) {
    const sAngle = elapsed * 0.26;
    const sx = -4.2 + Math.cos(sAngle) * 3.6;
    const sz = 10.6 + Math.sin(sAngle) * 2.4;
    const nextAngle = sAngle + 0.05;
    const dx = -Math.sin(nextAngle) * 3.6;
    const dz = Math.cos(nextAngle) * 2.4;

    let hopOffset = 0;
    if (sailHop > 0) {
      sailHop = Math.max(0, sailHop - dt * 2.1);
      hopOffset = Math.sin(sailHop * Math.PI) * 0.8;
    }

    sailboat.position.set(sx, 2.05 * PLATE + Math.sin(elapsed * 2.1) * 0.08 + hopOffset, sz);
    sailboat.rotation.y = Math.atan2(dx, dz);
    sailboat.rotation.z = Math.sin(elapsed * 1.6) * 0.06 + Math.sin(sailHop * Math.PI * 2) * 0.16;

    const fAngle = elapsed * 0.18 + 1.0;
    const fx = -6.5 + Math.cos(fAngle) * 1.4;
    const fz = 5.5 + Math.sin(fAngle) * 5.2;
    const fdx = -Math.sin(fAngle + 0.04) * 1.4;
    const fdz = Math.cos(fAngle + 0.04) * 5.2;
    ferry.position.set(fx, 2.05 * PLATE + Math.sin(elapsed * 1.8 + 1) * 0.05, fz);
    ferry.rotation.y = Math.atan2(fdx, fdz);

    for (const c of clouds) {
      c.mesh.position.x = c.x + Math.sin(elapsed * c.speed + c.phase) * c.range;
      c.mesh.position.y = c.y + Math.sin(elapsed * 0.55 + c.phase) * 0.35;
    }
  }

  return { group: root, dropParts, sailboat, triggerSailHop, update };
}

function buildSailboat() {
  const b = new LegoBatch();
  b.addPiece(-0.55, 0, -1.0, 1.1, 1.0, 2.0, COLORS.boatRed, { studs: false });
  b.addPiece(-0.4, 1.0, -0.75, 0.8, 0.5, 1.5, COLORS.trimWhite, { studs: false });
  b.addRound(0, 1.5, 0, 0.22, 6.0, COLORS.pierWoodDark, { studs: false });
  b.addPiece(-0.1, 2.2, 0.12, 0.2, 1.5, 1.1, COLORS.sailWhite, { studs: false });
  b.addPiece(-0.1, 3.7, 0.12, 0.2, 1.5, 0.8, COLORS.sailWhite, { studs: false });
  b.addPiece(-0.1, 5.2, 0.12, 0.2, 1.3, 0.5, COLORS.sailWhite, { studs: false });
  return b.build('lego-sailboat', { castShadow: true, receiveShadow: false });
}

function buildBayFerry() {
  const b = new LegoBatch();
  b.addPiece(-0.65, 0, -1.4, 1.3, 1.0, 2.8, COLORS.boatBlue, { studs: false });
  b.addPiece(-0.55, 1.0, -1.0, 1.1, 1.5, 2.0, COLORS.trimWhite, { studs: false });
  b.addPiece(-0.45, 2.5, -0.5, 0.9, 1.0, 1.0, COLORS.windowGlass, { glossy: true, studs: false });
  b.addPiece(-0.45, 3.5, -0.5, 0.9, 0.6, 1.0, COLORS.wharfYellow, { studs: true });
  return b.build('lego-bay-ferry', { castShadow: true, receiveShadow: false });
}

function buildLegoCloud(scale = 1) {
  const b = new LegoBatch();
  b.addBrick(-2.0, 0, -1.0, 4.0, 1.2, 2.0, COLORS.cloudTint, { studs: false, maxW: 2, maxD: 2 });
  b.addBrick(-1.5, 1.2, -1.0, 3.0, 1.4, 2.0, COLORS.cloudWhite, { studs: true, maxW: 2, maxD: 2 });
  b.addPiece(-0.8, 2.6, -0.5, 1.6, 1.0, 1.0, COLORS.cloudWhite, { studs: true });
  const grp = b.build('lego-cloud', { castShadow: false, receiveShadow: false });
  grp.scale.setScalar(scale);
  return grp;
}
