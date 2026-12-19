import * as THREE from 'three';

/**
 * Sunny, airy California sky dome with luminous horizon & soft sun halo.
 * Supports smooth transitions between bright Sunny Day and Golden Hour moods.
 */
export function createSkyDome() {
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x55a3ea) },
    uMidColor: { value: new THREE.Color(0xa6daf9) },
    uHorizonColor: { value: new THREE.Color(0xfff3e0) },
    uBottomColor: { value: new THREE.Color(0xe7f4ff) },
    uSunDir: { value: new THREE.Vector3(0.55, 0.52, 0.45).normalize() },
    uSunColor: { value: new THREE.Color(0xfffbe6) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.24, 0.82, h);
          col = mix(uHorizonColor, uMidColor, t1);
          col = mix(col, uTopColor, t2);
        } else {
          float tb = smoothstep(0.0, -0.35, h);
          col = mix(uHorizonColor, uBottomColor, tb);
        }

        // Soft glowing California sun disc + airy halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 10.0) * 0.28;
        float disc = smoothstep(0.9965, 0.9992, sunDot) * 0.85;
        col += uSunColor * (halo + disc);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), material);
  mesh.name = 'sky-dome';
  return { mesh, uniforms };
}
