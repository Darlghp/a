import * as THREE from 'three';
import type { EndingWorldProp, LocationId, TimePeriod } from '../types/game';
import { LOCATIONS } from '../data/world';
import { CASSETTE_TAPES } from '../data/deepLore';
import type { ProceduralTextureSet } from './textures';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldDecorConfig {
  curtainHex: string;
  rugHex: string;
  lightHex: string;
  lampHex: string;
  extraPlants?: boolean;
  extraRibbons?: boolean;
}

export interface WorldBuildOptions {
  endingMode?: boolean;
  isVictory?: boolean;
  barsLocked?: boolean;
  bloodMoon?: boolean;
  redThreads?: boolean;
  obsessionLevel?: number;
  endingProps?: EndingWorldProp[];
  forceRain?: boolean;
  decor?: WorldDecorConfig;
  houseObjects?: { id: string; pos: [number, number, number] }[];
}

export interface BuiltWorld {
  group: THREE.Group;
  colliders: BoxCollider[];
  flickerLights: THREE.PointLight[];
  petals?: THREE.InstancedMesh;
  petalData?: { x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number }[];
  rain?: THREE.Points;
  pondMesh?: THREE.Mesh;
  motes?: THREE.Points;
  crimsonAsh?: THREE.Points;
  dispose: () => void;
}

function addSkyDome(
  parent: THREE.Group,
  timePeriod: TimePeriod,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  bloodMoon = false
): void {
  const palettes: Record<TimePeriod, [string, string, string]> = {
    morning: ['#3e6ca8', '#b8cde3', '#ffe4c7'],
    class: ['#366eb5', '#a5c8eb', '#eaf1f8'],
    lunch: ['#3169b8', '#adcff0', '#f5f1e8'],
    afternoon: ['#433666', '#b88ca6', '#ffa270'],
    dusk: ['#170d26', '#692242', '#e85d4f'],
    night: ['#05060f', '#121730', '#1f2547'],
  };
  const [top, mid, horizon] = bloodMoon
    ? ['#140208', '#42081c', '#9e1c38']
    : palettes[timePeriod];

  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(top) },
        uMid: { value: new THREE.Color(mid) },
        uHorizon: { value: new THREE.Color(horizon) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vPos;
        void main() {
          float h = clamp(vPos.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
          col = mix(col, uTop, smoothstep(0.30, 0.90, h));
          // Soft anime cloud bands drifting across the sky dome
          float band = sin(vPos.x * 7.5 + vPos.z * 5.2) * cos(vPos.z * 6.8 - vPos.x * 3.1);
          float cloud = smoothstep(0.28, 0.72, band) * smoothstep(0.08, 0.32, h) * (1.0 - smoothstep(0.55, 0.9, h));
          vec3 cloudCol = mix(uHorizon, vec3(1.0, 0.96, 0.98), 0.38);
          col = mix(col, cloudCol, cloud * 0.28);
          // Warm horizon glow band
          col += uHorizon * (1.0 - smoothstep(0.0, 0.16, h)) * 0.18;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  parent.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(96, 24, 16)), skyMat));

  if (timePeriod === 'night' || timePeriod === 'dusk' || bloodMoon) {
    const moon = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(bloodMoon ? 5.2 : 3.4, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: bloodMoon ? '#ff3a5f' : timePeriod === 'night' ? '#eef2ff' : '#ffd8bf',
          fog: false,
        })
      )
    );
    moon.position.set(-26, 36, -60);
    moon.lookAt(0, 0, 0);
    parent.add(moon);

    const starCount = timePeriod === 'night' ? 280 : 90;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 84;
      starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r + 6;
      starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    parent.add(
      new THREE.Points(
        starGeo,
        trackMat(
          new THREE.PointsMaterial({
            color: bloodMoon ? '#ffa0b5' : '#ffffff',
            size: 0.48,
            transparent: true,
            opacity: 0.88,
            fog: false,
          })
        )
      )
    );
  }
}

function addUtilityPolesAndWires(
  parent: THREE.Group,
  metalMat: THREE.Material,
  woodMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  const poleZ = [-10, 0, 10];
  const wireMat = trackMat(new THREE.LineBasicMaterial({ color: '#14141a', transparent: true, opacity: 0.72 }));

  for (const z of poleZ) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 7.6, 8)), woodMat);
    pole.position.set(-8.6, 3.8, z);
    pole.castShadow = true;
    parent.add(pole);

    const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.1, 0.1)), metalMat);
    cross.position.set(-8.1, 7.0, z);
    parent.add(cross);
  }

  // Sagging catenary power cables connecting poles across Rua Sakura
  for (let i = 0; i < poleZ.length - 1; i++) {
    for (const dx of [-0.7, 0.0, 0.65]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-8.1 + dx, 7.0, poleZ[i]),
        new THREE.Vector3(-8.1 + dx, 6.25, (poleZ[i] + poleZ[i + 1]) / 2),
        new THREE.Vector3(-8.1 + dx, 7.0, poleZ[i + 1])
      );
      const pts = curve.getPoints(16);
      const geo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
      parent.add(new THREE.Line(geo, wireMat));
    }
  }
}

function addSakuraTree(
  parent: THREE.Group,
  x: number,
  z: number,
  trunkMat: THREE.Material,
  blossomMat1: THREE.Material,
  blossomMat2: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  scale = 1
): void {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.31, 2.95, 10)), trunkMat);
  trunk.position.y = 1.475;
  trunk.castShadow = true;
  tree.add(trunk);

  for (const [rx, rz, ang] of [
    [-0.38, 0.22, 0.45],
    [0.38, -0.18, -0.42],
  ]) {
    const branch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.11, 1.45, 7)), trunkMat);
    branch.position.set(rx, 2.58, rz);
    branch.rotation.z = ang;
    tree.add(branch);
  }

  const clusters: [number, number, number, number, boolean][] = [
    [0, 3.5, 0, 1.52, true],
    [-1.08, 2.98, 0.56, 1.1, false],
    [1.04, 3.12, -0.5, 1.16, true],
    [0.2, 4.05, 0.72, 1.0, false],
    [-0.48, 3.74, -0.66, 0.96, true],
  ];
  for (const [cx, cy, cz, r, primary] of clusters) {
    const canopy = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(r, 1)), primary ? blossomMat1 : blossomMat2);
    canopy.position.set(cx, cy, cz);
    canopy.castShadow = true;
    tree.add(canopy);
  }
  parent.add(tree);
}

function addPaperLantern(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  const mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e85d4a',
      emissive: '#ff5d3d',
      emissiveIntensity: 1.4,
      roughness: 0.4,
    })
  );
  const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), mat);
  body.scale.set(0.85, 1.2, 0.85);
  body.position.set(x, y, z);
  parent.add(body);
}

function addStreetLamp(
  parent: THREE.Group,
  x: number,
  z: number,
  isDark: boolean,
  metalMat: THREE.Material,
  flickerLights: THREE.PointLight[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  const lamp = new THREE.Group();
  lamp.position.set(x, 0, z);

  const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.35, 8)), metalMat);
  base.position.y = 0.175;
  lamp.add(base);

  const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.08, 4.2, 8)), metalMat);
  pole.position.y = 2.15;
  pole.castShadow = true;
  lamp.add(pole);

  const armDir = x < 0 ? 1 : -1;
  const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.06, 0.06)), metalMat);
  arm.position.set(armDir * 0.4, 4.2, 0);
  lamp.add(arm);

  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffe8c2',
      emissive: '#ffbc6b',
      emissiveIntensity: isDark ? 2.2 : 0.3,
      roughness: 0.25,
    })
  );
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), bulbMat);
  bulb.position.set(armDir * 0.72, 4.06, 0);
  lamp.add(bulb);

  if (isDark) {
    const pt = new THREE.PointLight('#ffc980', 7.2, 14, 2);
    pt.position.set(bulb.position.x, 3.8, 0);
    lamp.add(pt);
    flickerLights.push(pt);
  }

  parent.add(lamp);
}

function addBuildingBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  winMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  faceDir: 'left' | 'right' | 'front' = 'front'
): void {
  const b = new THREE.Group();
  b.position.set(x, 0, z);

  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  b.add(body);

  const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.55, 0.38, d + 0.55)), roofMat);
  roof.position.y = h + 0.19;
  roof.castShadow = true;
  b.add(roof);

  for (let i = -1; i <= 1; i++) {
    for (const floorY of h > 7 ? [0.35, 0.7] : [0.6]) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.1, 0.12)), winMat);
      if (faceDir === 'front') {
        win.position.set(i * (w * 0.28), h * floorY, d / 2 + 0.02);
      } else if (faceDir === 'left') {
        win.rotation.y = Math.PI / 2;
        win.position.set(-w / 2 - 0.02, h * floorY, i * (d * 0.26));
      } else {
        win.rotation.y = Math.PI / 2;
        win.position.set(w / 2 + 0.02, h * floorY, i * (d * 0.26));
      }
      b.add(win);
    }
  }
  parent.add(b);
}

function addDistantSkyline(
  parent: THREE.Group,
  isDark: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  const skyMat = trackMat(new THREE.MeshStandardMaterial({ color: isDark ? '#161321' : '#6c697a', roughness: 0.92 }));
  const litWinMat = trackMat(new THREE.MeshBasicMaterial({ color: isDark ? '#f5b96b' : '#b7cbe0', fog: true }));
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 42 + (i % 3) * 7;
    const bw = 6 + (i % 4) * 2.4;
    const bh = 10 + (i % 5) * 4.2;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, bw * 0.8)), skyMat);
    mesh.position.set(bx, bh / 2 - 1, bz);
    parent.add(mesh);
    if (isDark && i % 2 === 0) {
      const glow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 0.7)), litWinMat);
      glow.position.set(bx, bh * 0.55, bz);
      glow.lookAt(0, bh * 0.55, 0);
      glow.translateZ(bw * 0.42);
      parent.add(glow);
    }
  }
}

export function buildLocationWorld(
  locationId: LocationId,
  timePeriod: TimePeriod,
  tex: ProceduralTextureSet,
  isDarkTime: boolean,
  chapter = 1,
  options?: WorldBuildOptions
): BuiltWorld {
  const loc = LOCATIONS[locationId];
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const flickerLights: THREE.PointLight[] = [];
  const disposables: { dispose: () => void }[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  if (!loc.indoor) {
    addSkyDome(group, timePeriod, trackGeo, trackMat, Boolean(options?.bloodMoon));
    addDistantSkyline(group, isDarkTime, trackGeo, trackMat);
  }

  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3f2a22', roughness: 0.94 }));
  const blossomMat1 = trackMat(new THREE.MeshStandardMaterial({ color: '#e5a4ba', roughness: 0.72 }));
  const blossomMat2 = trackMat(new THREE.MeshStandardMaterial({ color: '#c77a94', roughness: 0.78 }));
  const metalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b2d36', metalness: 0.78, roughness: 0.28 }));
  const wallLightMat = trackMat(new THREE.MeshStandardMaterial({ color: '#cfc5b8', roughness: 0.85 }));
  const wallWarmMat = trackMat(new THREE.MeshStandardMaterial({ color: '#baa590', roughness: 0.85 }));
  const wallDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#39323d', roughness: 0.86 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: '#25232e', roughness: 0.76 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b4931', roughness: 0.72 }));
  const winGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDarkTime ? '#ffd9a0' : '#7ea2bf',
      emissive: isDarkTime ? '#e69f4c' : '#2a4a66',
      emissiveIntensity: isDarkTime ? 1.18 : 0.18,
      roughness: 0.22,
    })
  );

  let pondMesh: THREE.Mesh | undefined;

  if (!loc.indoor) {
    const extGround = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(180, 180)),
      trackMat(new THREE.MeshStandardMaterial({ color: locationId === 'park' ? '#2c4230' : '#25252e', roughness: 0.96 }))
    );
    extGround.rotation.x = -Math.PI / 2;
    extGround.position.y = -0.05;
    extGround.receiveShadow = true;
    group.add(extGround);
  }

  if (locationId === 'street') {
    const road = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(18, 36)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: tex.asphalt,
          bumpMap: tex.asphaltBump,
          bumpScale: 0.035,
          roughness: isDarkTime ? 0.3 : 0.6,
          metalness: isDarkTime ? 0.36 : 0.14,
        })
      )
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    group.add(road);

    for (const sx of [-9.5, 9.5]) {
      const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 0.16, 36)), wallLightMat);
      curb.position.set(sx, 0.08, 0);
      curb.receiveShadow = true;
      group.add(curb);
    }

    const whiteMat = trackMat(new THREE.MeshBasicMaterial({ color: '#dcd8cf', polygonOffset: true, polygonOffsetFactor: -1 }));
    for (let z = -14; z <= 14; z += 4) {
      const line = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 1.8)), whiteMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.015, z);
      group.add(line);
    }
    for (let x = -5.5; x <= 5.5; x += 1.4) {
      const stripe = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.7, 2.2)), whiteMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(x, 0.018, -3.5);
      group.add(stripe);
    }

    addUtilityPolesAndWires(group, metalMat, woodMat, trackGeo, trackMat);

    addBuildingBox(group, 6.5, 5.8, 7.5, -13.0, 6.2, wallWarmMat, roofMat, winGlowMat, trackGeo, 'right');
    addBuildingBox(group, 6.8, 4.6, 8.2, 13.0, 1.5, wallLightMat, roofMat, winGlowMat, trackGeo, 'left');
    addBuildingBox(group, 6.5, 6.5, 7.5, 13.0, -9.0, wallDarkMat, roofMat, winGlowMat, trackGeo, 'left');

    // Glowing paper lanterns outside Konbini & Ramen
    for (const lz of [-0.4, 0.9, 2.2, 3.5]) {
      addPaperLantern(group, 9.15, 2.65, lz, trackGeo, trackMat);
    }

    const sign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.4, 1.15, 4.8)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex.konbiniSign, emissive: '#ffffff', emissiveMap: tex.konbiniSign, emissiveIntensity: isDarkTime ? 0.72 : 0.14 }))
    );
    sign.position.set(9.4, 3.35, 1.5);
    group.add(sign);

    const vendBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.1, 0.85)), trackMat(new THREE.MeshStandardMaterial({ color: '#9c1c2e', roughness: 0.4 })));
    vendBody.position.set(8.8, 1.05, 4.2);
    vendBody.castShadow = true;
    group.add(vendBody);
    const vendFront = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.82, 1.95)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex.vendingFront, emissive: '#ffffff', emissiveMap: tex.vendingFront, emissiveIntensity: isDarkTime ? 0.95 : 0.2 }))
    );
    vendFront.rotation.y = -Math.PI / 2;
    vendFront.position.set(8.22, 1.05, 4.2);
    group.add(vendFront);
    colliders.push({ minX: 8.1, maxX: 9.5, minZ: 3.6, maxZ: 4.8 });
    if (isDarkTime) {
      const vendGlow = new THREE.PointLight('#ffd8b5', 3.4, 7.5, 2);
      vendGlow.position.set(7.6, 1.5, 4.2);
      group.add(vendGlow);
    }

    // Japanese sidewalk bicycle rack (composite 3-part bikes)
    for (const bz of [-3.2, -1.8]) {
      const bike = new THREE.Group();
      bike.position.set(-7.3, 0, bz);
      const wheelGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.04, 6, 16));
      const w1 = new THREE.Mesh(wheelGeo, metalMat);
      w1.position.set(-0.42, 0.34, 0);
      const w2 = new THREE.Mesh(wheelGeo, metalMat);
      w2.position.set(0.42, 0.34, 0);
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 0.08)), trackMat(new THREE.MeshStandardMaterial({ color: bz < -2 ? '#7c2b3a' : '#2e4e6e', metalness: 0.65, roughness: 0.3 })));
      frame.position.set(0, 0.62, 0);
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6)), metalMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(0.42, 0.88, 0);
      bike.add(w1, w2, frame, bar);
      group.add(bike);
    }

    // Illuminated Konbini storefront window strip
    const storeWin = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.8, 2.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#eef7ff', emissive: '#a8d6ff', emissiveIntensity: isDarkTime ? 0.95 : 0.25, roughness: 0.15 }))
    );
    storeWin.rotation.y = -Math.PI / 2;
    storeWin.position.set(9.55, 1.45, 1.5);
    group.add(storeWin);

    addBuildingBox(group, 20, 10.5, 6, 0, -25, wallLightMat, roofMat, winGlowMat, trackGeo, 'front');
    // Side hedge rows framing the sidewalk
    const hedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#26422e', roughness: 0.92 }));
    for (const hz of [-10, -5, 10]) {
      const h = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.9, 3.2)), hedgeMat);
      h.position.set(-9.4, 0.45, hz);
      h.castShadow = true;
      group.add(h);
    }
    // Glowing Izakaya vertical sign near Konbini corner
    const neonMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ff4f78', emissive: '#ff2b5e', emissiveIntensity: isDarkTime ? 1.5 : 0.25 }));
    const neonBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.6, 0.42)), neonMat);
    neonBar.position.set(9.2, 4.4, -4.6);
    group.add(neonBar);
    // Warm overhead festive lantern string crossing Rua Sakura
    const wireMat = trackMat(new THREE.LineBasicMaterial({ color: '#1b141a' }));
    const festCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-8.2, 5.4, 2.2),
      new THREE.Vector3(0, 4.65, 2.2),
      new THREE.Vector3(8.2, 5.4, 2.2)
    );
    group.add(new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(festCurve.getPoints(16))), wireMat));
    for (let li = -2; li <= 2; li++) {
      const lx = li * 2.6;
      const ly = 4.72 + Math.abs(li) * 0.14;
      addPaperLantern(group, lx, ly, 2.2, trackGeo, trackMat);
    }
    addSakuraTree(group, -10.5, -6.5, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.3);
    addSakuraTree(group, -10.2, 11.8, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.1);
    addSakuraTree(group, 10.2, -3.5, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.15);
    addStreetLamp(group, -7.2, -1.5, isDarkTime, metalMat, flickerLights, trackGeo, trackMat);
    addStreetLamp(group, 7.2, -6.0, isDarkTime, metalMat, flickerLights, trackGeo, trackMat);
    addStreetLamp(group, -7.2, 9.0, isDarkTime, metalMat, flickerLights, trackGeo, trackMat);
  } else if (locationId === 'park') {
    const lawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(26, 24)), trackMat(new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.94 })));
    lawn.rotation.x = -Math.PI / 2;
    lawn.receiveShadow = true;
    group.add(lawn);

    pondMesh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(4.0, 32)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#1b3d54', roughness: 0.06, metalness: 0.65 }))
    );
    pondMesh.rotation.x = -Math.PI / 2;
    pondMesh.position.set(0.5, 0.03, 0.5);
    group.add(pondMesh);

    const bridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8f2232', roughness: 0.52 }));
    // Curved Taiko arched bridge segments
    for (let s = -2; s <= 2; s++) {
      const archY = 0.28 + (1 - Math.abs(s) / 2.6) * 0.42;
      const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.16, 0.96)), woodMat);
      seg.position.set(0.5, archY, 4.6 + s * 0.92);
      seg.rotation.x = s * 0.12;
      seg.castShadow = true;
      group.add(seg);
      for (const bx of [-0.55, 1.55]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.72, 0.12)), bridgeMat);
        post.position.set(bx, archY + 0.36, 4.6 + s * 0.92);
        group.add(post);
      }
    }
    for (const bx of [-0.55, 1.55]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.1, 4.5)), bridgeMat);
      rail.position.set(bx, 1.05, 4.6);
      group.add(rail);
    }

    // Floating lily pads on the park pond
    const padMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b593a', roughness: 0.65 }));
    for (const [lx, lz, lr] of [
      [-1.1, 0.2, 0.45],
      [1.8, -0.9, 0.38],
      [-0.4, -1.6, 0.42],
      [2.1, 1.4, 0.32],
    ]) {
      const pad = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(lr, 14, 0.15, Math.PI * 1.85)), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(lx, 0.055, lz);
      group.add(pad);
    }

    // Stone stepping path
    const stepMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7b7876', roughness: 0.92 }));
    for (let i = 0; i < 6; i++) {
      const st = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 8)), stepMat);
      st.position.set(-1.6 - i * 0.95, 0.02, -3.5 - i * 0.48);
      group.add(st);
    }

    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.45, 0.7)), woodMat);
    bench.position.set(-3.2, 0.28, -4.4);
    bench.castShadow = true;
    group.add(bench);
    colliders.push({ minX: -4.4, maxX: -2.0, minZ: -4.8, maxZ: -4.0 });

    for (const dx of [-1.25, 1.25]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 3.8, 10)), bridgeMat);
      post.position.set(-7.5 + dx, 1.9, -6.5);
      post.castShadow = true;
      group.add(post);
    }
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.28, 0.32)), bridgeMat);
    beam.position.set(-7.5, 3.65, -6.5);
    group.add(beam);
    const kasagi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.22, 0.42)), roofMat);
    kasagi.position.set(-7.5, 3.92, -6.5);
    group.add(kasagi);
    const lowerBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 0.2)), bridgeMat);
    lowerBeam.position.set(-7.5, 2.95, -6.5);
    group.add(lowerBeam);
    // White zig-zag shide paper talismans hanging from the Torii beam
    const shideMat = trackMat(new THREE.MeshBasicMaterial({ color: '#f6eff2', side: THREE.DoubleSide }));
    for (const sx of [-8.3, -7.5, -6.7]) {
      const shide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.42)), shideMat);
      shide.position.set(sx, 2.72, -6.48);
      shide.rotation.z = sx === -7.5 ? 0 : sx < -7.5 ? 0.14 : -0.14;
      group.add(shide);
    }

    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7d7b78', roughness: 0.9 }));
    for (const [lx, lz] of [
      [-5.2, -5.2],
      [4.5, -2.5],
    ]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 1.2, 0.45)), stoneMat);
      col.position.set(lx, 0.6, lz);
      group.add(col);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 0.45, 4)), stoneMat);
      cap.position.set(lx, 1.45, lz);
      cap.rotation.y = Math.PI / 4;
      group.add(cap);
      if (isDarkTime) {
        const pt = new THREE.PointLight('#ffbd69', 3.6, 9, 2);
        pt.position.set(lx, 1.2, lz);
        group.add(pt);
        flickerLights.push(pt);
      }
    }

    addSakuraTree(group, -6.5, 3.5, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.4);
    addSakuraTree(group, 6.2, -5.8, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.3);
    addSakuraTree(group, -1.8, -8.2, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.15);
    addSakuraTree(group, 5.5, 6.8, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.25);
    addStreetLamp(group, 6.5, -1.2, isDarkTime, metalMat, flickerLights, trackGeo, trackMat);
    addStreetLamp(group, -4.8, -1.5, isDarkTime, metalMat, flickerLights, trackGeo, trackMat);
  } else if (locationId === 'school_gate') {
    const court = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(26, 26)), trackMat(new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.86 })));
    court.rotation.x = -Math.PI / 2;
    court.receiveShadow = true;
    group.add(court);

    addBuildingBox(group, 20, 8.8, 5.5, 0, -11.5, wallLightMat, roofMat, winGlowMat, trackGeo, 'front');

    // School facade clock using detailed procedural dial
    const clock = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.0, 28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: tex.clockFace,
          emissive: '#ffffff',
          emissiveMap: tex.clockFace,
          emissiveIntensity: isDarkTime ? 0.32 : 0.04,
          roughness: 0.3,
        })
      )
    );
    clock.position.set(0, 7.2, -8.7);
    group.add(clock);

    // School bulletin board
    const bulletin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 1.5, 0.12)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex.noticeBoard, roughness: 0.85 }))
    );
    bulletin.position.set(5.4, 1.75, -8.65);
    group.add(bulletin);

    // Double glass sliding entrance doors with mullions
    const entryGlass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.4, 2.8)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#9ab6cc', metalness: 0.55, roughness: 0.18, emissive: isDarkTime ? '#ffd399' : '#000000', emissiveIntensity: isDarkTime ? 0.28 : 0 }))
    );
    entryGlass.position.set(0, 1.4, -8.72);
    group.add(entryGlass);

    for (const px of [-3.2, 3.2]) {
      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.9, 0.95)), wallWarmMat);
      pillar.position.set(px, 1.45, 9.8);
      pillar.castShadow = true;
      group.add(pillar);
    }

    const locker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.15, 3.4)), woodMat);
    locker.position.set(-8.2, 1.075, 2.0);
    locker.castShadow = true;
    group.add(locker);
    colliders.push({ minX: -9.0, maxX: -7.5, minZ: 0.2, maxZ: 3.8 });

    addSakuraTree(group, -8.5, -4.5, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.25);
    addSakuraTree(group, 8.5, -4.0, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.3);
    addSakuraTree(group, 7.2, 6.2, trunkMat, blossomMat1, blossomMat2, trackGeo, 1.05);
    addStreetLamp(group, 5.6, 3.5, isDarkTime, metalMat, flickerLights, trackGeo, trackMat);
  } else if (locationId === 'station') {
    const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, solid = false) => {
      const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      group.add(mesh);
      if (solid) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    };
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(28, 15)), trackMat(new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.92 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 1.5;
    floor.receiveShadow = true;
    group.add(floor);
    const stripe = trackMat(new THREE.MeshStandardMaterial({ color: '#d9b44a', roughness: 0.7 }));
    box(28, 0.03, 0.28, stripe, 0, 0.02, -5.8);
    for (const rz of [-6.8, -8.2]) box(40, 0.1, 0.14, metalMat, 0, 0.05, rz);
    // Vagões parados, com uma fresta no meio para se esconder
    for (const tx of [-7.6, 7.6]) {
      box(13, 2.8, 1.9, wallDarkMat, tx, 1.55, -7.5, true);
      for (let i = -2; i <= 2; i++) box(1.5, 0.9, 0.06, winGlowMat, tx + i * 2.4, 1.9, -6.52);
    }
    // Quiosque, colunas, cobertura, bancos, quadro e guarda-volumes
    box(3.2, 2.4, 1.6, wallWarmMat, -5, 1.2, -1.2, true);
    box(3.6, 0.2, 2, roofMat, -5, 2.5, -1.2);
    for (const px of [-10, -1.8, 4, 10]) box(0.55, 3.4, 0.55, metalMat, px, 1.7, 0.6, true);
    box(26, 0.18, 3.4, roofMat, 0, 3.5, 0.6);
    for (const bx of [2, 6.5]) box(2.2, 0.45, 0.7, woodMat, bx, 0.25, 2.6, true);
    box(2, 1.3, 0.18, wallLightMat, -9.5, 1.5, 4.4, true);
    for (let i = 0; i < 4; i++) box(0.62, 1.9, 0.7, metalMat, 9.5 + i * 0.66, 0.95, 4.5, true);
    for (const lx of [-8, 0, 8]) {
      box(1, 0.1, 0.3, winGlowMat, lx, 3.36, 0.6);
      if (isDarkTime) {
        const light = new THREE.PointLight('#ffd2a0', 7, 11, 2);
        light.position.set(lx, 3.1, 0.6);
        group.add(light);
        flickerLights.push(light);
      }
    }
  } else if (locationId === 'rooftop') {
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18.5, 16.5)), trackMat(new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.9 })));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Authentic chain-link mesh rooftop perimeter fences
    const railGeo = trackGeo(new THREE.PlaneGeometry(18.5, 2.4));
    const railMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.chainLink,
        color: '#a8b2c4',
        metalness: 0.72,
        roughness: 0.35,
        transparent: true,
        side: THREE.DoubleSide,
      })
    );
    for (const [rx, rz, rot] of [
      [0, -8.1, 0],
      [0, 8.1, 0],
      [-9.1, 0, Math.PI / 2],
      [9.1, 0, Math.PI / 2],
    ]) {
      const f = new THREE.Mesh(railGeo, railMat);
      f.position.set(rx, 1.2, rz);
      f.rotation.y = rot;
      group.add(f);
      const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.5, 0.08, 0.08)), metalMat);
      topBar.position.set(rx, 2.4, rz);
      topBar.rotation.y = rot;
      group.add(topBar);
    }

    // Rooftop stairwell shack with metal door
    const shack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.8, 2.8)), wallLightMat);
    shack.position.set(0, 1.4, 6.2);
    shack.castShadow = true;
    group.add(shack);
    const shackDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.1, 0.1)), metalMat);
    shackDoor.position.set(0, 1.05, 4.78);
    group.add(shackDoor);

    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 3.3, 16)), wallLightMat);
    tower.position.set(-6.5, 2.3, -5.8);
    tower.castShadow = true;
    group.add(tower);
    colliders.push({ minX: -8.2, maxX: -4.8, minZ: -7.5, maxZ: -4.2 });

    const ac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.1, 1.1)), metalMat);
    ac.position.set(6.8, 0.55, 2.8);
    group.add(ac);
    colliders.push({ minX: 5.6, maxX: 8.0, minZ: 2.1, maxZ: 3.5 });

    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.45, 0.7)), woodMat);
    bench.position.set(4.5, 0.28, -3.5);
    bench.castShadow = true;
    group.add(bench);

    // Crimson ribbon vows tied along the rooftop chain-link fence
    const roofRibMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ff2b5a', side: THREE.DoubleSide }));
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.11, 0.62)), roofRibMat);
      rib.position.set(i * 2.1, 1.55 + (Math.abs(i) % 2) * 0.22, -8.04);
      rib.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
      group.add(rib);
    }

    // Soft glowing rooftop stairwell bulb for cinematic dusk/night contrast
    const stairBulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 10, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#ffe8d6', emissive: '#ff9666', emissiveIntensity: isDarkTime ? 2.1 : 0.45 }))
    );
    stairBulb.position.set(0, 2.38, 4.7);
    group.add(stairBulb);
    if (isDarkTime) {
      const stairPt = new THREE.PointLight('#ff9d70', 6.0, 12, 2);
      stairPt.position.set(0, 2.2, 4.3);
      group.add(stairPt);
      flickerLights.push(stairPt);
    }
  } else {
    const w = loc.bounds.maxX - loc.bounds.minX + 1.4;
    const d = loc.bounds.maxZ - loc.bounds.minZ + 1.4;
    const h = 4.2;

    const floorMap =
      locationId === 'konbini'
        ? tex.tileFloor
        : locationId === 'player_home' || locationId === 'yandere_home'
        ? tex.tatami
        : tex.schoolWood;

    const floor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, d)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: floorMap,
          bumpMap: floorMap === tex.schoolWood ? tex.woodBump : undefined,
          bumpScale: 0.025,
          roughness: floorMap === tex.tileFloor ? 0.45 : 0.74,
        })
      )
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat =
      locationId === 'yandere_home'
        ? trackMat(new THREE.MeshStandardMaterial({ map: tex.yandereWall, roughness: 0.92 }))
        : wallLightMat;
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.3)), wallMat);
    backWall.position.set(0, h / 2, -d / 2);
    backWall.receiveShadow = true;
    group.add(backWall);

    const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.3)), wallMat);
    frontWall.position.set(0, h / 2, d / 2);
    group.add(frontWall);

    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.3, h, d));
    const lw = new THREE.Mesh(sideWallGeo, wallMat);
    lw.position.set(-w / 2, h / 2, 0);
    const rw = new THREE.Mesh(sideWallGeo, wallMat);
    rw.position.set(w / 2, h / 2, 0);
    group.add(lw, rw);

    const ceil = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, d)),
      trackMat(new THREE.MeshStandardMaterial({ color: locationId === 'yandere_home' ? '#17131c' : '#ddd7ce', roughness: 0.95 }))
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = h;
    group.add(ceil);

    if (locationId === 'classroom') {
      const board = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 2.3)), trackMat(new THREE.MeshStandardMaterial({ map: tex.blackboard, roughness: 0.84 })));
      board.position.set(0, 2.0, -d / 2 + 0.18);
      group.add(board);

      const wallClock = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.42, 20)),
        trackMat(new THREE.MeshStandardMaterial({ map: tex.clockFace, roughness: 0.3 }))
      );
      wallClock.position.set(0, 3.55, -d / 2 + 0.2);
      group.add(wallClock);

      // Slanted volumetric-style anime sunlight shafts through windows
      const shaftMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: isDarkTime ? '#ffb28a' : '#fff3cf',
          transparent: true,
          opacity: isDarkTime ? 0.08 : 0.12,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      // Translucent anime classroom curtains framing windows
      const curtainMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#f4eef2', transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.9 })
      );
      for (const wz of [-3.0, 0, 3.0]) {
        const win = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.1, 1.9)), winGlowMat);
        win.rotation.y = Math.PI / 2;
        win.position.set(-w / 2 + 0.17, 2.2, wz);
        group.add(win);

        const curtain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.65, 2.35)), curtainMat);
        curtain.rotation.y = Math.PI / 2;
        curtain.position.set(-w / 2 + 0.34, 2.05, wz - 0.85);
        curtain.rotation.z = 0.06;
        group.add(curtain);

        const shaft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 5.2)), shaftMat);
        shaft.position.set(-w / 2 + 2.1, 1.85, wz);
        shaft.rotation.z = -0.78;
        group.add(shaft);
      }

      const bookMatA = trackMat(new THREE.MeshStandardMaterial({ color: '#7c2b3a', roughness: 0.82 }));
      const bookMatB = trackMat(new THREE.MeshStandardMaterial({ color: '#2b4f6e', roughness: 0.82 }));
      for (let rx = -1; rx <= 1; rx++) {
        for (let rz = -1; rz <= 1; rz++) {
          const dx = rx * 3.3;
          const dz = rz * 2.3;
          const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.72, 0.65)), woodMat);
          desk.position.set(dx, 0.36, dz);
          desk.castShadow = true;
          group.add(desk);
          if ((rx + rz) % 2 === 0) {
            const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.06, 0.22)), rx === 0 ? bookMatA : bookMatB);
            book.position.set(dx - 0.15, 0.75, dz);
            group.add(book);
          }
          const chair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.42, 0.5)), metalMat);
          chair.position.set(dx, 0.21, dz + 0.62);
          group.add(chair);
        }
      }
      const overhead = new THREE.PointLight('#fff0d8', 5.4, 16, 2);
      overhead.position.set(0, 3.8, 0);
      group.add(overhead);
      flickerLights.push(overhead);
    } else if (locationId === 'library') {
      const shelfMat = trackMat(new THREE.MeshStandardMaterial({ map: tex.bookshelf, roughness: 0.8 }));
      for (const sx of [-5.2, 0, 5.2]) {
        const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.4, 0.75)), shelfMat);
        shelf.position.set(sx, 1.7, -4.5);
        shelf.castShadow = true;
        group.add(shelf);
        colliders.push({ minX: sx - 1.5, maxX: sx + 1.5, minZ: -5.0, maxZ: -4.0 });
      }
      const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.78, 1.4)), woodMat);
      table.position.set(0, 0.39, 0.6);
      table.castShadow = true;
      group.add(table);
      const deskLamp = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.22, 0.22, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#385c4a', emissive: '#ffcf87', emissiveIntensity: 0.75 }))
      );
      deskLamp.position.set(-0.9, 1.05, 0.6);
      group.add(deskLamp);
      const stack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.45, 0.24, 0.34)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#6b2c38', roughness: 0.85 }))
      );
      stack.position.set(1.0, 0.9, 0.6);
      group.add(stack);
      const lamp = new THREE.PointLight('#ffdca8', 5.4, 14, 2);
      lamp.position.set(0, 3.5, 0.6);
      group.add(lamp);
      flickerLights.push(lamp);
    } else if (locationId === 'konbini') {
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 1.0, 0.9)), wallWarmMat);
      counter.position.set(0, 0.5, -2.8);
      group.add(counter);
      const register = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.42, 0.42)), metalMat);
      register.position.set(0.9, 1.2, -2.75);
      group.add(register);
      // Glowing refrigerated drink coolers along the back wall
      const coolerGlow = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(4.6, 2.2)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#dff4ff', emissive: '#78d2f0', emissiveIntensity: 0.72, roughness: 0.15 }))
      );
      coolerGlow.position.set(-4.2, 1.5, -d / 2 + 0.22);
      group.add(coolerGlow);
      colliders.push({ minX: -2.4, maxX: 2.4, minZ: -3.3, maxZ: -2.2 });
      for (const ax of [-4.4, 4.4]) {
        const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.2, 5.0)), metalMat);
        rack.position.set(ax, 1.1, 0.2);
        group.add(rack);
        colliders.push({ minX: ax - 0.65, maxX: ax + 0.65, minZ: -2.3, maxZ: 2.7 });
      }
      const tube = new THREE.PointLight('#eef6ff', 8.0, 15, 2);
      tube.position.set(0, 3.8, 0);
      group.add(tube);
    } else if (locationId === 'player_home') {
      const rug = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(4.8, 3.4)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#4c3b47', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 }))
      );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(0.2, 0.015, 0.6);
      group.add(rug);

      const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.42, 3.0)), trackMat(new THREE.MeshStandardMaterial({ color: '#3b4e6b', roughness: 0.88 })));
      bed.position.set(-3.2, 0.21, -2.0);
      group.add(bed);
      const pillow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 0.16, 0.55)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#ece6df', roughness: 0.9 }))
      );
      pillow.position.set(-3.2, 0.48, -3.05);
      group.add(pillow);
      const kotatsu = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.42, 1.3)), woodMat);
      kotatsu.position.set(0.2, 0.21, 0.6);
      group.add(kotatsu);
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.76, 1.1)), woodMat);
      desk.position.set(2.8, 0.38, -2.8);
      group.add(desk);
      const monitor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.9, 0.56, 0.06)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#181820', emissive: '#355075', emissiveIntensity: 0.75 }))
      );
      monitor.position.set(2.8, 1.1, -3.15);
      group.add(monitor);
      const warmLamp = new THREE.PointLight('#ffd096', 7.2, 13, 2);
      warmLamp.position.set(2.8, 2.2, -2.5);
      group.add(warmLamp);
      flickerLights.push(warmLamp);
    } else if (locationId === 'yandere_home') {
      const cork = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.2, 2.5)), trackMat(new THREE.MeshStandardMaterial({ map: tex.corkboard, roughness: 0.84 })));
      cork.position.set(0, 2.1, -d / 2 + 0.18);
      group.add(cork);

      // Haunting taut red ribbons draped near ceiling corners
      const ribbonMat = trackMat(new THREE.MeshBasicMaterial({ color: '#b81d38', side: THREE.DoubleSide }));
      for (const rz of [-2.2, 0.8]) {
        const rib = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w - 0.8, 0.06)), ribbonMat);
        rib.position.set(0, 3.65, rz);
        rib.rotation.z = rz < 0 ? 0.06 : -0.05;
        group.add(rib);
      }

      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.76, 0.95)), woodMat);
      desk.position.set(-4.0, 0.38, -2.6);
      group.add(desk);

      const redLamp = new THREE.PointLight(options?.decor?.lightHex ?? '#e02849', 12.0, 16, 2);
      redLamp.position.set(0, 2.5, -2.6);
      group.add(redLamp);
      flickerLights.push(redLamp);

      // Haunting crimson rug + dense scratched photo shrine table (live decor customizable!)
      const shrineRug = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(5.6, 3.8)),
        trackMat(new THREE.MeshStandardMaterial({ color: options?.decor?.rugHex ?? '#3b0918', roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1 }))
      );
      shrineRug.rotation.x = -Math.PI / 2;
      shrineRug.position.set(0, 0.02, -0.5);
      group.add(shrineRug);

      const laptop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.44, 0.05)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#18141c', emissive: '#e02849', emissiveIntensity: 0.95 }))
      );
      laptop.position.set(-4.0, 1.02, -2.6);
      laptop.rotation.y = 0.25;
      group.add(laptop);

      const candleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f2e8dc', emissive: '#ff8a5c', emissiveIntensity: 1.9 }));
      for (const [cx, cz] of [
        [-3.7, -2.5],
        [-3.4, -2.7],
        [3.8, -3.5],
        [1.2, -4.1],
        [-1.3, -4.1],
      ]) {
        const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.26, 8)), candleMat);
        candle.position.set(cx, 0.88, cz);
        group.add(candle);
      }

      // Scattered Polaroids spread across the crimson tatami rug
      const polFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#efe6e0', roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }));
      const polImgMat = trackMat(new THREE.MeshBasicMaterial({ color: '#1b0f18', polygonOffset: true, polygonOffsetFactor: -3 }));

      // Cozy-haunting futon bed corner with twin pillows & crimson blanket
      const futonMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b1321', roughness: 0.92 }));
      const futon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.24, 3.1)), futonMat);
      futon.position.set(3.4, 0.12, -2.0);
      group.add(futon);
      const blanket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.55, 0.14, 2.0)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#6b122b', roughness: 0.88 }))
      );
      blanket.position.set(3.4, 0.24, -1.45);
      group.add(blanket);
      const pillowMat = trackMat(new THREE.MeshStandardMaterial({ color: '#efe4ea', roughness: 0.85 }));
      for (const px of [2.85, 3.95]) {
        const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.16, 0.48)), pillowMat);
        pillow.position.set(px, 0.3, -3.1);
        group.add(pillow);
      }

      // Low wooden tea table with two steaming porcelain cups
      const teaTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.36, 1.0)), woodMat);
      teaTable.position.set(-1.6, 0.18, 1.6);
      group.add(teaTable);
      const cupMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3ede9', roughness: 0.28, metalness: 0.08 }));
      for (const cx of [-1.9, -1.3]) {
        const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.065, 0.12, 12)), cupMat);
        cup.position.set(cx, 0.42, 1.6);
        group.add(cup);
      }

      // Soft warm amber bedside lamp balancing the room glow (live decor customizable!)
      const warmBedLamp = new THREE.PointLight(options?.decor?.lampHex ?? '#ffb082', 6.8, 11, 2);
      warmBedLamp.position.set(3.4, 1.5, -2.9);
      group.add(warmBedLamp);
      const lampShade = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#ffe5cc', emissive: options?.decor?.lampHex ?? '#ff9b5e', emissiveIntensity: 1.4 }))
      );
      lampShade.position.set(4.5, 0.9, -3.1);
      group.add(lampShade);

      // Back wall drapes using live decor curtainHex + interactive fridge/stove/tv/plants silhouettes
      const drapeMat = trackMat(new THREE.MeshStandardMaterial({ color: options?.decor?.curtainHex ?? '#7a1632', roughness: 0.9, side: THREE.DoubleSide }));
      for (const dx of [-1.25, 1.25]) {
        const drape = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 2.45)), drapeMat);
        drape.position.set(dx, 2.05, -d / 2 + 0.22);
        group.add(drape);
      }
      // Fridge & Stove compact Japanese kitchen corner
      const fridgeBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.75, 1.78, 0.72)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#d9d5d0', roughness: 0.35, metalness: 0.2 }))
      );
      fridgeBody.position.set(-4.35, 0.89, -0.4);
      group.add(fridgeBody);
      const stoveCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.86, 1.15)), woodMat);
      stoveCounter.position.set(-4.2, 0.43, -1.6);
      group.add(stoveCounter);
      // Small wall TV above low table
      const tvFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.45, 0.82, 0.08)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#141118', emissive: '#355078', emissiveIntensity: 0.45 }))
      );
      tvFrame.position.set(-1.6, 1.45, -3.7);
      group.add(tvFrame);
      // Botanical corner plants (enhanced if extraPlants decor active)
      const potMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6e4b3a', roughness: 0.85 }));
      const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2f6e49', roughness: 0.75 }));
      const plantCoords: [number, number][] = options?.decor?.extraPlants
        ? [[3.8, 3.7], [3.1, 4.0], [-3.4, 3.6], [2.1, -3.6]]
        : [[3.8, 3.7]];
      for (const [px, pz] of plantCoords) {
        const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 10)), potMat);
        pot.position.set(px, 0.19, pz);
        group.add(pot);
        const foliage = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), leafMat);
        foliage.position.set(px, 0.56, pz);
        group.add(foliage);
      }
      if (options?.decor?.extraRibbons) {
        const extraRib = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w - 1.2, 0.055)), ribbonMat);
        extraRib.position.set(0, 3.1, 2.2);
        extraRib.rotation.z = 0.08;
        group.add(extraRib);
      }

      // Hanging warm rose/amber fairy-lights garland across back wall
      const fairyCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-w / 2 + 0.6, 3.25, -d / 2 + 0.25),
        new THREE.Vector3(0, 2.85, -d / 2 + 0.35),
        new THREE.Vector3(w / 2 - 0.6, 3.25, -d / 2 + 0.25)
      );
      const fairyLineMat = trackMat(new THREE.LineBasicMaterial({ color: '#2a1822' }));
      group.add(new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(fairyCurve.getPoints(20))), fairyLineMat));
      const bulbWarmMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffd9b0' }));
      const bulbRoseMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ff6e96' }));
      for (let bi = 0; bi <= 10; bi++) {
        const pt = fairyCurve.getPoint(bi / 10);
        const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), bi % 2 === 0 ? bulbWarmMat : bulbRoseMat);
        bulb.position.copy(pt);
        group.add(bulb);
      }

      // Vintage vinyl turntable (vitrola) on wooden side cabinet
      const vinylCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.72, 0.72)), woodMat);
      vinylCab.position.set(-4.1, 0.36, 1.3);
      group.add(vinylCab);
      const playerBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.56)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#2d1a1f', roughness: 0.42, metalness: 0.25 }))
      );
      playerBase.position.set(-4.1, 0.79, 1.3);
      group.add(playerBase);
      const disc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#111015', roughness: 0.2, metalness: 0.75 }))
      );
      disc.position.set(-4.16, 0.87, 1.3);
      group.add(disc);
      const label = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 12)),
        trackMat(new THREE.MeshBasicMaterial({ color: '#e0315a' }))
      );
      label.position.set(-4.16, 0.875, 1.3);
      group.add(label);

      // Standing tall ornate dark mirror beside the futon
      const mirrorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 2.2, 0.09)), metalMat);
      mirrorFrame.position.set(4.55, 1.1, 0.35);
      mirrorFrame.rotation.y = -Math.PI / 2.25;
      group.add(mirrorFrame);
      const mirrorPane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.88, 1.98)),
        trackMat(new THREE.MeshStandardMaterial({ map: tex.mirrorGlass, emissive: '#591c31', emissiveIntensity: 0.38, metalness: 0.86, roughness: 0.12 }))
      );
      mirrorPane.position.set(4.5, 1.1, 0.36);
      mirrorPane.rotation.y = -Math.PI / 2.25;
      mirrorPane.translateZ(0.055);
      group.add(mirrorPane);

      // Soft warm glow halos floating around the altar candles
      const haloMat = trackMat(new THREE.MeshBasicMaterial({ map: tex.glowDot, color: '#ff8a5c', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
      for (const [hx, hz] of [
        [-3.7, -2.5],
        [-3.4, -2.7],
        [3.8, -3.5],
        [1.2, -4.1],
        [-1.3, -4.1],
      ]) {
        const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.45, 0.45)), haloMat);
        halo.position.set(hx, 1.05, hz);
        group.add(halo);
      }

      // Soft translucent tea cup steam wisps above the porcelain cups
      const steamMat = trackMat(new THREE.MeshBasicMaterial({ color: '#f8eff2', transparent: true, opacity: 0.22, depthWrite: false }));
      for (const sx of [-1.9, -1.3]) {
        const wisp = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.34, 8)), steamMat);
        wisp.position.set(sx, 0.64, 1.6);
        group.add(wisp);
      }

      for (const [px, pz, rot] of [
        [-1.6, 0.6, 0.35],
        [1.4, 0.2, -0.45],
        [0.4, -1.8, 0.18],
        [-0.9, -2.4, -0.28],
        [2.2, -1.1, 0.62],
        [-2.4, -0.6, -0.52],
      ]) {
        const pCard = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 0.34)), polFrameMat);
        pCard.rotation.x = -Math.PI / 2;
        pCard.rotation.z = rot;
        pCard.position.set(px, 0.032, pz);
        group.add(pCard);
        const pInner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.22, 0.22)), polImgMat);
        pInner.rotation.x = -Math.PI / 2;
        pInner.rotation.z = rot;
        pInner.position.set(px, 0.035, pz);
        group.add(pInner);
      }
    }
  }

  if (!options?.endingMode) {
    for (const door of loc.doors) {
      const marker = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.42, 0.58, 24)),
        trackMat(new THREE.MeshBasicMaterial({ color: door.target === 'yandere_home' ? '#d11f3f' : '#e6a8bc', side: THREE.DoubleSide, transparent: true, opacity: 0.84 }))
      );
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(door.pos[0], 0.04, door.pos[2]);
      group.add(marker);
    }

    // Subtle teal hiding spot rings so players spot stealth sanctuaries immediately
    if (loc.hidingSpots) {
      for (const hs of loc.hidingSpots) {
        const hMarker = new THREE.Mesh(
          trackGeo(new THREE.RingGeometry(0.32, 0.44, 18)),
          trackMat(new THREE.MeshBasicMaterial({ color: '#5cc4b0', side: THREE.DoubleSide, transparent: true, opacity: 0.52 }))
        );
        hMarker.rotation.x = -Math.PI / 2;
        hMarker.position.set(hs.pos[0], 0.036, hs.pos[2]);
        group.add(hMarker);
      }
    }

    for (const clue of loc.clues) {
      const orb = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#ffe0a8', emissive: '#eba33b', emissiveIntensity: 1.25, roughness: 0.16, metalness: 0.65 }))
      );
      orb.position.set(clue.pos[0], 0.85, clue.pos[2]);
      orb.name = `clue_${clue.id}`;
      group.add(orb);
    }

    // Hidden collectible Cassette Tapes (crimson-violet glowing floating spools!)
    for (const tape of CASSETTE_TAPES) {
      if (tape.location !== locationId) continue;
      const tGroup = new THREE.Group();
      tGroup.name = `tape_${tape.id}`;
      tGroup.position.set(tape.pos[0], 0.72, tape.pos[2]);
      const casing = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.06)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#2b1224', emissive: '#ff3d73', emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.4 }))
      );
      const spoolGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12));
      const spoolMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f2e8dc', roughness: 0.3 }));
      const sL = new THREE.Mesh(spoolGeo, spoolMat);
      sL.rotation.x = Math.PI / 2;
      sL.position.set(-0.08, 0, 0);
      const sR = new THREE.Mesh(spoolGeo, spoolMat);
      sR.rotation.x = Math.PI / 2;
      sR.position.set(0.08, 0, 0);
      tGroup.add(casing, sL, sR);
      group.add(tGroup);
    }
  }

  // Obsession visual escalation inside rooms & trapped 3D endings
  const obsessionHigh = Boolean(options?.redThreads || (options?.obsessionLevel ?? 0) >= 65);
  if (obsessionHigh) {
    const wSpan = loc.bounds.maxX - loc.bounds.minX;
    const dSpan = loc.bounds.maxZ - loc.bounds.minZ;
    const threadMat = trackMat(
      new THREE.LineBasicMaterial({ color: '#e01b42', transparent: true, opacity: options?.endingMode ? 0.78 : 0.44 })
    );
    const threadCount = options?.endingMode ? 16 : 8;
    for (let i = 0; i < threadCount; i++) {
      const a = (i / threadCount) * Math.PI * 2;
      const b = a + Math.PI * 0.85 + (i % 3) * 0.22;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(a) * wSpan * 0.48, 2.2 + (i % 3) * 0.55, Math.sin(a) * dSpan * 0.48),
        new THREE.Vector3((Math.sin(i * 3) * 0.8), 1.9 + (i % 2) * 0.8, (Math.cos(i * 2) * 0.8)),
        new THREE.Vector3(Math.cos(b) * wSpan * 0.48, 2.4 + ((i + 1) % 3) * 0.5, Math.sin(b) * dSpan * 0.48)
      );
      const tGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)));
      group.add(new THREE.Line(tGeo, threadMat));
    }

    // Watching crimson eyes murals on indoor back & side walls
    if (loc.indoor) {
      const eyeMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: tex.eyeWall,
          transparent: true,
          opacity: options?.endingMode ? 0.72 : 0.34,
          depthWrite: false,
        })
      );
      const eyBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(Math.min(8, wSpan * 0.7), 3.1)), eyeMat);
      eyBack.position.set(0, 2.5, -dSpan / 2 - 0.42);
      group.add(eyBack);
    }
  }

  // Locked iron bars across doors/exits during trapped endings
  if (options?.barsLocked && loc.indoor) {
    const barMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1820', metalness: 0.88, roughness: 0.28 }));
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 4.0, 8)), barMat);
      bar.position.set(i * 0.55, 2.0, loc.bounds.maxZ + 0.15);
      group.add(bar);
    }
    const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.14, 0.16)), barMat);
    cross.position.set(0, 1.4, loc.bounds.maxZ + 0.15);
    group.add(cross);
  }

  // Real 3D interactive Ending Props (unique multi-part geometry for every ending!)
  if (options?.endingProps && options.endingProps.length > 0) {
    for (const ep of options.endingProps) {
      const epGroup = new THREE.Group();
      epGroup.name = `endprop_${ep.id}`;
      epGroup.position.set(ep.pos[0], 0, ep.pos[2]);

      const ringColor = ep.kind === 'train_gate' ? '#7ed3b2' : options.isVictory ? '#f2d398' : '#ff3d68';
      const beaconRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(ep.kind === 'train_gate' ? 1.1 : 0.46, ep.kind === 'train_gate' ? 1.42 : 0.64, 28)),
        trackMat(new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }))
      );
      beaconRing.rotation.x = -Math.PI / 2;
      beaconRing.position.y = 0.045;
      beaconRing.name = `endring_${ep.id}`;
      epGroup.add(beaconRing);

      if (ep.kind === 'train_gate') {
        const pillarMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b2838', metalness: 0.72, roughness: 0.25 }));
        const glowArchMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7ed3b2', emissive: '#59bfa0', emissiveIntensity: 1.9 }));
        for (const px of [-2.4, 2.4]) {
          const pMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 4.4, 0.45)), pillarMat);
          pMesh.position.set(px, 2.2, 0);
          epGroup.add(pMesh);
          const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 3.8, 0.5)), glowArchMat);
          strip.position.set(px > 0 ? px - 0.2 : px + 0.2, 2.0, 0);
          epGroup.add(strip);
        }
        const signBox = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(5.6, 1.35, 0.35)),
          trackMat(new THREE.MeshStandardMaterial({ map: tex.trainGateSign, emissive: '#ffffff', emissiveMap: tex.trainGateSign, emissiveIntensity: 0.85 }))
        );
        signBox.position.set(0, 4.35, 0);
        epGroup.add(signBox);
        const portalLight = new THREE.PointLight('#8ee6c6', 14, 18, 2);
        portalLight.position.set(0, 2.8, 1.2);
        epGroup.add(portalLight);
        // Illuminated runway markers leading toward the train gate
        for (let r = 1; r <= 6; r++) {
          const led = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.28, 0.04, 0.8)),
            glowArchMat
          );
          led.position.set(0, 0.03, r * 3.4);
          epGroup.add(led);
        }
      } else if (ep.kind === 'mirror') {
        const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.1, 0.12)), woodMat);
        frame.position.y = 1.08;
        epGroup.add(frame);
        const glass = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.95, 1.88)),
          trackMat(new THREE.MeshStandardMaterial({ map: tex.mirrorGlass, emissive: '#6e283b', emissiveIntensity: 0.35, metalness: 0.82, roughness: 0.15 }))
        );
        glass.position.set(0, 1.08, 0.07);
        epGroup.add(glass);
      } else if (ep.kind === 'altar') {
        const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.72, 0.85)), woodMat);
        base.position.y = 0.36;
        epGroup.add(base);
        const cMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f5ece0', emissive: '#ff526d', emissiveIntensity: 2.2 }));
        for (const cx of [-0.52, 0, 0.52]) {
          const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.28, 8)), cMat);
          candle.position.set(cx, 0.86, 0);
          epGroup.add(candle);
        }
        const altarLight = new THREE.PointLight('#ff3b5f', 4.5, 6.5, 2);
        altarLight.position.set(0, 1.4, 0.3);
        epGroup.add(altarLight);
      } else if (ep.kind === 'door' || ep.kind === 'window') {
        const panel = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.25, 2.1, 0.16)),
          trackMat(new THREE.MeshStandardMaterial({ color: '#2b121c', roughness: 0.65, metalness: 0.25 }))
        );
        panel.position.y = 1.05;
        epGroup.add(panel);
        const lock = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.24)),
          trackMat(new THREE.MeshStandardMaterial({ color: '#d4af37', emissive: '#ff2b56', emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.2 }))
        );
        lock.position.set(0.32, 1.05, 0.1);
        epGroup.add(lock);
      } else {
        const orb = new THREE.Mesh(
          trackGeo(new THREE.OctahedronGeometry(0.26, 0)),
          trackMat(new THREE.MeshStandardMaterial({ color: ringColor, emissive: ringColor, emissiveIntensity: 1.5, roughness: 0.2, metalness: 0.6 }))
        );
        orb.position.y = 0.92;
        orb.name = `endorb_${ep.id}`;
        epGroup.add(orb);
      }
      group.add(epGroup);
    }
  }

  // Falling sakura petals
  let petals: THREE.InstancedMesh | undefined;
  let petalData: BuiltWorld['petalData'];
  if (!loc.indoor) {
    const count = 115;
    const petalGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.1));
    const petalMat = trackMat(new THREE.MeshBasicMaterial({ map: tex.petal, transparent: true, side: THREE.DoubleSide, opacity: 0.88 }));
    petals = new THREE.InstancedMesh(petalGeo, petalMat, count);
    petals.frustumCulled = false;
    petalData = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const item = {
        x: (Math.random() - 0.5) * 30,
        y: Math.random() * 10 + 0.5,
        z: (Math.random() - 0.5) * 30,
        vx: -0.35 - Math.random() * 0.4,
        vy: -0.45 - Math.random() * 0.35,
        vz: (Math.random() - 0.5) * 0.28,
        rot: Math.random() * Math.PI * 2,
      };
      petalData.push(item);
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(item.rot, item.rot * 0.5, 0);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    group.add(petals);
  }

  // Subtle glowing rings for interactive house objects in Pós-Final
  if (options?.houseObjects && options.houseObjects.length > 0) {
    const hMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ff9eb8', side: THREE.DoubleSide, transparent: true, opacity: 0.52 }));
    for (const ho of options.houseObjects) {
      const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.28, 0.39, 20)), hMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(ho.pos[0], 0.05, ho.pos[2]);
      ring.name = `houseobj_${ho.id}`;
      group.add(ring);
    }
  }

  // Atmospheric Rain in late chapters (6-7), night outdoors, or forced rainy Pós-Final days
  let rain: THREE.Points | undefined;
  if (!loc.indoor && (chapter >= 6 || timePeriod === 'night' || options?.forceRain)) {
    const rCount = 380;
    const rPos = new Float32Array(rCount * 3);
    for (let i = 0; i < rCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 32;
      rPos[i * 3 + 1] = Math.random() * 14;
      rPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const rGeo = trackGeo(new THREE.BufferGeometry());
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rain = new THREE.Points(
      rGeo,
      trackMat(
        new THREE.PointsMaterial({
          color: chapter >= 6 ? '#f0c4ce' : '#c4d2e8',
          size: 0.1,
          transparent: true,
          opacity: 0.62,
        })
      )
    );
    group.add(rain);
  }

  // Subtle wet puddle reflections on Rua Sakura during dusk/night/late chapters
  if (locationId === 'street' && (isDarkTime || chapter >= 5)) {
    const puddleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#2a1b2b',
        roughness: 0.04,
        metalness: 0.92,
        transparent: true,
        opacity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    for (const [px, pz, rx, rz] of [
      [-2.2, 4.5, 1.8, 1.2],
      [2.6, -1.8, 1.4, 2.0],
      [-1.5, -7.8, 2.1, 1.3],
    ]) {
      const puddle = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1, 20)), puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.scale.set(rx, rz, 1);
      puddle.position.set(px, 0.02, pz);
      group.add(puddle);
    }
  }

  // Indoor dust motes / park night fireflies
  let motes: THREE.Points | undefined;
  if (loc.indoor || (locationId === 'park' && isDarkTime)) {
    const mCount = 56;
    const mPos = new Float32Array(mCount * 3);
    for (let i = 0; i < mCount; i++) {
      mPos[i * 3] = (Math.random() - 0.5) * (loc.bounds.maxX - loc.bounds.minX);
      mPos[i * 3 + 1] = 0.4 + Math.random() * 3.0;
      mPos[i * 3 + 2] = (Math.random() - 0.5) * (loc.bounds.maxZ - loc.bounds.minZ);
    }
    const mGeo = trackGeo(new THREE.BufferGeometry());
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    motes = new THREE.Points(
      mGeo,
      trackMat(new THREE.PointsMaterial({ map: tex.glowDot, color: locationId === 'yandere_home' ? '#ff8aa0' : '#ffe8c2', size: loc.indoor ? 0.14 : 0.24, transparent: true, opacity: locationId === 'yandere_home' ? 0.68 : 0.52, depthWrite: false }))
    );
    group.add(motes);
  }

  // Rising crimson ash / embers across trapped 3D endings & extreme obsession
  let crimsonAsh: THREE.Points | undefined;
  if (options?.endingMode && !options.isVictory || (options?.obsessionLevel ?? 0) >= 75) {
    const aCount = 95;
    const aPos = new Float32Array(aCount * 3);
    for (let i = 0; i < aCount; i++) {
      aPos[i * 3] = (Math.random() - 0.5) * (loc.bounds.maxX - loc.bounds.minX) * 1.1;
      aPos[i * 3 + 1] = Math.random() * 4.2;
      aPos[i * 3 + 2] = (Math.random() - 0.5) * (loc.bounds.maxZ - loc.bounds.minZ) * 1.1;
    }
    const aGeo = trackGeo(new THREE.BufferGeometry());
    aGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3));
    crimsonAsh = new THREE.Points(
      aGeo,
      trackMat(
        new THREE.PointsMaterial({
          color: '#ff244f',
          size: 0.14,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      )
    );
    group.add(crimsonAsh);
  }

  return {
    group,
    colliders,
    flickerLights,
    petals,
    petalData,
    rain,
    pondMesh,
    motes,
    crimsonAsh,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
