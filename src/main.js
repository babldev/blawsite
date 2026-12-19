import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { yieldToMain } from './scene/legoBuilder.js';
import { createSkyDome } from './scene/sky.js';
import { buildBaseIslandStage } from './scene/stages/stageBaseIsland.js';
import { buildGoldenGateStage } from './scene/stages/stageGoldenGate.js';
import { buildHillAndCityStage } from './scene/stages/stageHillAndCity.js';
import { buildWharfAndSkyStage } from './scene/stages/stageWharfAndSky.js';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero camera angle: frames Golden Gate on left, Cable Car hill + Painted Ladies on right,
// Fisherman's Wharf in foreground, and the built-in LEGO nameplate + LinkedIn/GitHub bricks cleanly!
const BASE_CAM_POS = new THREE.Vector3(1.5, 21, 51);
const BASE_TARGET = new THREE.Vector3(-0.8, 4.2, 2.5);

function init() {
  const canvas = document.getElementById('scene-canvas');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  document.body.classList.add('has-webgl');

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xdcf0fc, 0.0052);

  // Tight near/far planes (2.0..320) maximize depth-buffer precision & prevent Z-flickering
  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / window.innerHeight,
    2.0,
    320
  );

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 20;
  controls.maxDistance = 135;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.autoRotate = false;

  // Mathematically fit the full diorama width inside both desktop and narrow portrait phones
  function applyResponsiveFraming() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.fov = aspect < 0.75 ? 46 : 38;
    camera.updateProjectionMatrix();

    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const hHalfTan = Math.tan(vFovRad * 0.5) * aspect;
    const minDistForWidth = 19.5 / Math.max(0.14, hHalfTan);

    const baseOffset = BASE_CAM_POS.clone().sub(BASE_TARGET);
    const baseDist = baseOffset.length();
    const targetDist = Math.max(baseDist, minDistForWidth);
    baseOffset.setLength(targetDist);

    const target = BASE_TARGET.clone();
    camera.position.copy(target).add(baseOffset);
    controls.target.copy(target);
    controls.update();
  }

  applyResponsiveFraming();

  // Sunny, airy California lighting rig
  const sky = createSkyDome();
  scene.add(sky.mesh);

  const hemiLight = new THREE.HemisphereLight(0xd4eeff, 0xf7dbb8, 1.2);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8ea, 2.15);
  sunLight.position.set(34, 46, 32);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 12;
  sunLight.shadow.camera.far = 120;
  const shadowBounds = 30;
  sunLight.shadow.camera.left = -shadowBounds;
  sunLight.shadow.camera.right = shadowBounds;
  sunLight.shadow.camera.top = shadowBounds;
  sunLight.shadow.camera.bottom = -shadowBounds;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.05;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xcfe8ff, 0.55);
  fillLight.position.set(-28, 20, -20);
  scene.add(fillLight);

  const diorama = new THREE.Group();
  diorama.name = 'sf-diorama';
  scene.add(diorama);

  // Stage 0: Organic floating SF archipelago + built-in LEGO nameplate & LinkedIn/GitHub tiles
  const baseStage = buildBaseIslandStage(maxAnisotropy);
  diorama.add(baseStage.group);

  renderer.render(scene, camera);
  requestAnimationFrame(() => canvas.classList.add('is-ready'));

  const updaters = [];
  const settling = [];
  const interactiveItems = [];

  // Register built-in 3D LinkedIn & GitHub LEGO link bricks
  for (const lb of baseStage.linkBricks) {
    interactiveItems.push({
      type: 'link',
      object: lb.object,
      linkBrick: lb,
      onTap: () => window.open(lb.url, '_blank', 'noopener,noreferrer'),
    });
  }

  function registerDropParts(stageGroup, parts) {
    diorama.add(stageGroup);
    if (prefersReducedMotion) return;

    for (const part of parts) {
      // Personalized organic randomness per object: start offset, fall speed, bounce height & damping!
      const delay = Math.max(0.05, part.baseDelay + (Math.random() - 0.5) * 0.44);
      const dropHeight = 46 + Math.random() * 14;
      const speed = 0.44 + Math.random() * 0.2;
      const bounceAmp = (1.7 + Math.random() * 1.4) * (part.bounciness ?? 1.0);
      const bounceFreq = 1.85 + Math.random() * 0.55;
      const dampRate = 3.1 + Math.random() * 1.2;
      const squashAmp = (0.055 + Math.random() * 0.035) * (part.bounciness ?? 1.0);

      part.group.position.y = dropHeight;
      part.group.visible = false;

      settling.push({
        group: part.group,
        delay,
        progress: 0,
        dropHeight,
        speed,
        bounceAmp,
        bounceFreq,
        dampRate,
        squashAmp,
      });
    }
  }

  // Progressive non-blocking assembly: water, land & nameplate start on Frame 1,
  // then individual landmarks drop in from off-screen with personalized speed & bounce!
  async function loadRemainingStages() {
    await yieldToMain();
    const hill = buildHillAndCityStage();
    registerDropParts(hill.group, hill.dropParts);
    updaters.push(hill.update);
    interactiveItems.push({ type: 'toy', object: hill.cableCar, onTap: hill.triggerHop });

    await yieldToMain();
    const gg = buildGoldenGateStage();
    registerDropParts(gg.group, gg.dropParts);
    updaters.push(gg.update);

    await yieldToMain();
    const wharf = buildWharfAndSkyStage();
    registerDropParts(wharf.group, wharf.dropParts);
    updaters.push(wharf.update);
    interactiveItems.push({ type: 'toy', object: wharf.sailboat, onTap: wharf.triggerSailHop });
  }

  requestAnimationFrame(() => {
    loadRemainingStages();
  });

  let userDragged = false;
  controls.addEventListener('start', () => {
    userDragged = true;
    controls.autoRotate = false;
  });

  // Mouse parallax + direct 3D hover & click on LinkedIn/GitHub bricks, Cable Car & Sailboat
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const parallaxTarget = { x: 0, y: 0 };
  const parallaxCurrent = { x: 0, y: 0 };
  let downPos = { x: 0, y: 0 };
  let hoveredLink = null;
  let isDragging = false;

  window.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    parallaxTarget.x = nx;
    parallaxTarget.y = ny;

    if (isDragging || interactiveItems.length === 0) return;

    pointer.set(nx, -ny);
    raycaster.setFromCamera(pointer, camera);

    let foundHit = false;
    hoveredLink = null;
    for (const item of interactiveItems) {
      if (raycaster.intersectObject(item.object, true).length > 0) {
        foundHit = true;
        if (item.type === 'link') {
          hoveredLink = item.linkBrick;
        }
        break;
      }
    }
    canvas.classList.toggle('is-interactive', foundHit);
    canvas.style.cursor = foundHit ? 'pointer' : '';
  });

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    downPos = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  canvas.addEventListener('pointerup', (e) => {
    if (interactiveItems.length === 0) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist > 8) return; // Ignore drag orbits

    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    for (const item of interactiveItems) {
      if (raycaster.intersectObject(item.object, true).length > 0) {
        item.onTap();
        break;
      }
    }
  });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      if (!userDragged) {
        applyResponsiveFraming();
      }
    });
  });

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Gentle surreal levitation + subtle cursor tilt parallax
    if (!prefersReducedMotion) {
      parallaxCurrent.x += (parallaxTarget.x - parallaxCurrent.x) * Math.min(1, dt * 3.5);
      parallaxCurrent.y += (parallaxTarget.y - parallaxCurrent.y) * Math.min(1, dt * 3.5);
      diorama.position.y = Math.sin(elapsed * 0.55) * 0.2;
      diorama.rotation.z = -parallaxCurrent.x * 0.024;
      diorama.rotation.x = parallaxCurrent.y * 0.018;
    }

    // Playful tactile hover lift + gentle pop-tilt on the built-in 3D LinkedIn & GitHub LEGO bricks
    for (const lb of baseStage.linkBricks) {
      const target = lb === hoveredLink ? 1 : 0;
      lb.hoverProgress += (target - lb.hoverProgress) * Math.min(1, dt * 13);
      lb.object.position.y = lb.baseY + lb.hoverProgress * 0.45;
      lb.object.rotation.x = -lb.hoverProgress * 0.1;
      lb.object.scale.setScalar(1 + lb.hoverProgress * 0.04);
    }

    // Per-object gravity-accelerated fall + personalized elastic LEGO click-snap on landing
    for (let i = settling.length - 1; i >= 0; i--) {
      const item = settling[i];
      if (item.delay > 0) {
        item.delay -= dt;
        continue;
      }
      item.group.visible = true;
      item.progress = Math.min(1, item.progress + dt * item.speed);
      const t = item.progress;
      const impactT = 0.58;

      if (t < impactT) {
        const u = t / impactT;
        const fallEase = u * u * (0.35 + 0.65 * u);
        item.group.position.y = item.dropHeight * (1 - fallEase);
        const s = 0.94 + 0.06 * u;
        item.group.scale.set(s, s, s);
      } else {
        const b = (t - impactT) / (1 - impactT);
        const damp = Math.exp(-item.dampRate * b);
        const bounceY = Math.abs(Math.sin(b * Math.PI * item.bounceFreq)) * damp * item.bounceAmp;
        item.group.position.y = bounceY;

        const squash = -Math.sin(b * Math.PI * (item.bounceFreq + 0.5)) * damp * item.squashAmp;
        item.group.scale.set(1 - squash * 0.45, 1 + squash, 1 - squash * 0.45);
      }

      if (t >= 1) {
        item.group.position.y = 0;
        item.group.scale.set(1, 1, 1);
        settling.splice(i, 1);
      }
    }

    // Animate bridge cars, cable car, sailboat, ferry, clouds & floating islets
    if (!prefersReducedMotion) {
      for (const fn of updaters) {
        fn(elapsed, dt);
      }
    } else if (updaters.length > 0 && elapsed < 0.2) {
      for (const fn of updaters) {
        fn(0, 0);
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}

init();
