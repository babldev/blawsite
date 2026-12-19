import * as THREE from 'three';

export const UNIT = 1.0;
export const PLATE = 0.4;
export const BRICK_H = PLATE * 3;
const GAP = 0.045;
const STUD_R = 0.295;
const STUD_H = 0.19;

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R * 1.03, STUD_H, 12);
const cylGeo = new THREE.CylinderGeometry(0.47, 0.47, 1, 14);

const solidMat = new THREE.MeshStandardMaterial({
  roughness: 0.28,
  metalness: 0.03,
});

// Glossy opaque LEGO plastic for bay water & reflective windows (zero transparent InstancedMesh sorting flicker!)
const glossyMat = new THREE.MeshStandardMaterial({
  roughness: 0.12,
  metalness: 0.1,
});

const glowMat = new THREE.MeshStandardMaterial({
  roughness: 0.2,
  metalness: 0.0,
  emissive: new THREE.Color(0xfff1c9),
  emissiveIntensity: 0.35,
});

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();

export function yieldToMain() {
  if (typeof window !== 'undefined' && 'scheduler' in window && 'yield' in window.scheduler) {
    return window.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export class LegoBatch {
  constructor() {
    this.solidBricks = [];
    this.solidStuds = [];
    this.roundBricks = [];
    this.glossyBricks = [];
    this.glossyStuds = [];
    this.glowBricks = [];
  }

  addPiece(gx, gyPlates, gz, w, hPlates, d, colorHex, opts = {}) {
    const { studs = true, glossy = false, translucent = false, glow = false } = opts;
    const isGlossy = glossy || translucent;

    const sx = Math.max(0.12, w * UNIT - GAP);
    const sy = Math.max(0.1, hPlates * PLATE - GAP * 0.45);
    const sz = Math.max(0.12, d * UNIT - GAP);

    const cx = (gx + w * 0.5) * UNIT;
    const cy = gyPlates * PLATE + sy * 0.5;
    const cz = (gz + d * 0.5) * UNIT;

    const item = { cx, cy, cz, sx, sy, sz, colorHex };

    if (glow) {
      this.glowBricks.push(item);
    } else if (isGlossy) {
      this.glossyBricks.push(item);
    } else {
      this.solidBricks.push(item);
    }

    if (studs) {
      const topY = gyPlates * PLATE + sy + STUD_H * 0.48;
      const targetStuds = isGlossy ? this.glossyStuds : this.solidStuds;
      const countX = Math.max(1, Math.round(w));
      const countZ = Math.max(1, Math.round(d));
      const stepX = w / countX;
      const stepZ = d / countZ;
      for (let ix = 0; ix < countX; ix++) {
        for (let iz = 0; iz < countZ; iz++) {
          targetStuds.push({
            cx: (gx + (ix + 0.5) * stepX) * UNIT,
            cy: topY,
            cz: (gz + (iz + 0.5) * stepZ) * UNIT,
            colorHex,
          });
        }
      }
    }
  }

  addBrick(gx, gyPlates, gz, w, hPlates, d, colorHex, opts = {}) {
    const {
      studs = true,
      glossy = false,
      translucent = false,
      glow = false,
      palette = null,
      maxW = 4,
      maxD = 2,
    } = opts;

    const courses = [];
    let remH = hPlates;
    let curY = gyPlates;
    while (remH > 0.001) {
      const ch = remH >= 3 ? 3 : remH;
      courses.push({ y: curY, h: ch, isTop: remH - ch <= 0.001 });
      curY += ch;
      remH -= ch;
    }

    for (let cIdx = 0; cIdx < courses.length; cIdx++) {
      const course = courses[cIdx];
      const stagger = cIdx % 2 === 1 ? 1 : 0;

      let curZ = gz;
      let remD = d;
      let rowIdx = 0;
      while (remD > 0.001) {
        const pieceD = remD > maxD ? maxD : remD;
        let curX = gx;
        let remW = w;
        let firstInRow = true;

        while (remW > 0.001) {
          let pieceW;
          if (firstInRow && stagger > 0 && remW > 2 && w > 2) {
            pieceW = Math.min(2, remW);
          } else if (remW >= maxW) {
            pieceW = maxW;
          } else {
            pieceW = remW;
          }
          firstInRow = false;

          const col = palette
            ? palette[Math.abs(Math.round(curX * 3 + curZ * 5 + cIdx * 7 + rowIdx)) % palette.length]
            : colorHex;

          this.addPiece(curX, course.y, curZ, pieceW, course.h, pieceD, col, {
            studs: studs && course.isTop,
            glossy: glossy || translucent,
            glow,
          });

          curX += pieceW;
          remW -= pieceW;
        }

        curZ += pieceD;
        remD -= pieceD;
        rowIdx++;
      }
    }
  }

  addRound(cx, gyPlates, cz, diameter, hPlates, colorHex, opts = {}) {
    const { studs = true } = opts;
    let remH = hPlates;
    let curY = gyPlates;

    while (remH > 0.001) {
      const ch = remH >= 3 ? 3 : remH;
      const isTop = remH - ch <= 0.001;
      const sy = Math.max(0.1, ch * PLATE - GAP * 0.45);
      const cy = curY * PLATE + sy * 0.5;
      const d = Math.max(0.22, diameter * UNIT - GAP);

      this.roundBricks.push({ cx: cx * UNIT, cy, cz: cz * UNIT, sx: d, sy, sz: d, colorHex });

      if (studs && isTop && diameter >= 0.8) {
        this.solidStuds.push({
          cx: cx * UNIT,
          cy: curY * PLATE + sy + STUD_H * 0.48,
          cz: cz * UNIT,
          colorHex,
        });
      }

      curY += ch;
      remH -= ch;
    }
  }

  build(name = 'lego-batch', { castShadow = true, receiveShadow = true } = {}) {
    const group = new THREE.Group();
    group.name = name;

    if (this.solidBricks.length > 0) {
      group.add(this._makeMesh(boxGeo, solidMat, this.solidBricks, castShadow, receiveShadow));
    }
    if (this.solidStuds.length > 0) {
      group.add(this._makeStudMesh(studGeo, solidMat, this.solidStuds, false, receiveShadow));
    }
    if (this.roundBricks.length > 0) {
      group.add(this._makeMesh(cylGeo, solidMat, this.roundBricks, castShadow, receiveShadow));
    }
    if (this.glossyBricks.length > 0) {
      group.add(this._makeMesh(boxGeo, glossyMat, this.glossyBricks, false, receiveShadow));
    }
    if (this.glossyStuds.length > 0) {
      group.add(this._makeStudMesh(studGeo, glossyMat, this.glossyStuds, false, receiveShadow));
    }
    if (this.glowBricks.length > 0) {
      group.add(this._makeMesh(boxGeo, glowMat, this.glowBricks, false, false));
    }

    return group;
  }

  _makeMesh(geo, mat, list, castShadow, receiveShadow) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      dummy.position.set(b.cx, b.cy, b.cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(b.colorHex);
      mesh.setColorAt(i, tmpColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }

  _makeStudMesh(geo, mat, list, castShadow, receiveShadow) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;

    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      dummy.position.set(s.cx, s.cy, s.cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(s.colorHex);
      mesh.setColorAt(i, tmpColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }
}
