import * as THREE from 'three';
import type { CharacterConfig, YandereExpression } from '../types/game';

export interface CharacterRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  faceCanvas: HTMLCanvasElement;
  faceCtx: CanvasRenderingContext2D;
  faceTexture: THREE.CanvasTexture;
  setExpression: (expr: YandereExpression) => void;
  setChaseAura?: (active: boolean, intensity?: number) => void;
  setWalkPhase: (phase: number, speed: number, timeSec?: number) => void;
  lookAtPoint: (worldX: number, worldZ: number) => void;
  dispose: () => void;
}

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  expr: YandereExpression,
  blink = false
): void {
  const w = 512;
  const h = 512;
  ctx.clearRect(0, 0, w, h);

  // Soft vertical skin gradient for subtle anime volume
  const skinGrad = ctx.createLinearGradient(0, 0, 0, h);
  skinGrad.addColorStop(0, shadeHex(config.skinTone, 0.94));
  skinGrad.addColorStop(0.55, config.skinTone);
  skinGrad.addColorStop(1, shadeHex(config.skinTone, 0.88));
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  const isDark =
    expr === 'cold' || expr === 'jealous' || expr === 'obsessed' || expr === 'hollow';

  // Subtle side cheek shading for depth
  for (const sx of [0, w]) {
    const cheekShade = ctx.createRadialGradient(sx, 270, 20, sx, 270, 175);
    cheekShade.addColorStop(0, 'rgba(130, 68, 72, 0.14)');
    cheekShade.addColorStop(1, 'rgba(130, 68, 72, 0)');
    ctx.fillStyle = cheekShade;
    ctx.fillRect(0, 0, w, h);
  }

  // Dramatic anime shadow across upper face for dark/obsessive states
  if (isDark) {
    const grad = ctx.createLinearGradient(0, 0, 0, expr === 'obsessed' || expr === 'hollow' ? 375 : 295);
    grad.addColorStop(0, expr === 'obsessed' ? 'rgba(24, 1, 14, 0.92)' : 'rgba(18, 4, 22, 0.78)');
    grad.addColorStop(0.62, expr === 'obsessed' ? 'rgba(46, 4, 20, 0.48)' : 'rgba(20, 8, 24, 0.25)');
    grad.addColorStop(1, 'rgba(20, 8, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, 390);

    // Classic anime psychological horror vertical hatch lines
    if (expr === 'obsessed' || expr === 'hollow') {
      ctx.strokeStyle = 'rgba(12, 0, 8, 0.56)';
      ctx.lineWidth = 4;
      for (let x = 44; x <= 468; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 18);
        ctx.lineTo(x + (x < 256 ? -7 : 7), 165 + ((x * 13) % 48));
        ctx.stroke();
      }
    }
  }

  // Layered anime blush with cute slanted hash marks
  if (expr === 'cute' || expr === 'happy' || expr === 'shy' || expr === 'obsessed') {
    const bAlpha = expr === 'obsessed' ? 0.52 : expr === 'shy' ? 0.42 : 0.3;
    for (const bx of [132, 380]) {
      const rg = ctx.createRadialGradient(bx, 304, 8, bx, 304, expr === 'obsessed' ? 68 : 54);
      rg.addColorStop(0, `rgba(226, 78, 108, ${bAlpha})`);
      rg.addColorStop(1, 'rgba(226, 78, 108, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(bx, 304, expr === 'obsessed' ? 68 : 54, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate anime blush lines
      ctx.strokeStyle = `rgba(205, 68, 96, ${bAlpha * 0.85})`;
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + i * 16 - 5, 310);
        ctx.lineTo(bx + i * 16 + 5, 294);
        ctx.stroke();
      }
    }
  }

  // Expressive HD Anime Eyes
  const eyePositions = [164, 348];
  for (const ex of eyePositions) {
    const ey = 242;
    if (blink) {
      ctx.strokeStyle = '#18111c';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 42, ey + 10);
      ctx.quadraticCurveTo(ex, ey + 28, ex + 42, ey + 10);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex + (ex < 256 ? -40 : 40), ey + 12);
      ctx.lineTo(ex + (ex < 256 ? -52 : 52), ey + 4);
      ctx.stroke();
      continue;
    }

    const eh = expr === 'cold' || expr === 'jealous' ? 36 : expr === 'obsessed' ? 60 : 52;
    const ew = 44;

    // Soft eyelid crease above eye
    ctx.strokeStyle = 'rgba(110, 62, 66, 0.42)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(ex, ey - 8, 48, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();

    // Sclera with top shadow
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#fcf9fb';
    ctx.fillRect(ex - ew - 4, ey - eh - 4, ew * 2 + 8, eh * 2 + 8);

    const sclGrad = ctx.createLinearGradient(0, ey - eh, 0, ey - 6);
    sclGrad.addColorStop(0, expr === 'obsessed' || expr === 'hollow' ? 'rgba(65,12,28,0.45)' : 'rgba(120,110,145,0.28)');
    sclGrad.addColorStop(1, 'rgba(120,110,145,0)');
    ctx.fillStyle = sclGrad;
    ctx.fillRect(ex - ew, ey - eh, ew * 2, eh);

    // Rich multi-layer anime iris
    const baseIris = expr === 'obsessed' ? '#d90d39' : config.eyeColor;
    const ir = expr === 'hollow' ? 19 : expr === 'obsessed' ? 35 : 29;
    const irY = eh * 0.84;
    const irisGrad = ctx.createLinearGradient(0, ey - irY, 0, ey + irY);
    irisGrad.addColorStop(0, shadeHex(baseIris, 0.36));
    irisGrad.addColorStop(0.55, baseIris);
    irisGrad.addColorStop(1, shadeHex(baseIris, 1.48));

    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 3, ir, irY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft bright crescent on lower iris
    if (expr !== 'hollow') {
      ctx.fillStyle = expr === 'obsessed' ? 'rgba(255, 118, 152, 0.55)' : 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.ellipse(ex, ey + irY * 0.48, ir * 0.68, irY * 0.32, 0, 0, Math.PI);
      ctx.fill();
    }

    // Outer dark iris rim
    ctx.strokeStyle = shadeHex(baseIris, 0.25);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 3, ir, irY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pupil (pinpoint eerie slit / tiny ring when obsessed or hollow)
    ctx.fillStyle = '#09030a';
    const pr = expr === 'hollow' ? 5.2 : expr === 'obsessed' ? 6.8 : 13.5;
    ctx.beginPath();
    ctx.arc(ex, ey + 3, pr, 0, Math.PI * 2);
    ctx.fill();

    if (expr === 'obsessed') {
      // Glowing crimson hypnosis ring + heart pupil glint
      ctx.strokeStyle = 'rgba(255, 92, 130, 0.92)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(ex, ey + 3, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff7296';
      ctx.beginPath();
      ctx.arc(ex - 4, ey, 4.2, 0, Math.PI * 2);
      ctx.arc(ex + 4, ey, 4.2, 0, Math.PI * 2);
      ctx.moveTo(ex - 8.2, ey + 1.4);
      ctx.lineTo(ex, ey + 10.5);
      ctx.lineTo(ex + 8.2, ey + 1.4);
      ctx.fill();
    } else if (expr === 'hollow') {
      ctx.fillStyle = 'rgba(255, 65, 102, 0.72)';
      ctx.beginPath();
      ctx.arc(ex, ey + 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr !== 'cold') {
      // Multi-sparkle glossy anime highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex - 11, ey - 13, 10.5, 8.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(ex + 11, ey + 16, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(ex + 14, ey - 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle tear-sheen highlight for shy / obsessed
    if (expr === 'shy' || expr === 'obsessed') {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(ex - 18, ey + eh * 0.62, 10, 3.6, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Under-eye dark fatigue lines on obsessed/hollow
    if (expr === 'obsessed' || expr === 'hollow') {
      ctx.strokeStyle = 'rgba(54, 8, 28, 0.62)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(ex, ey + 14, 48, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
    }

    // Sculpted layered upper eyelash with winged outer corner
    ctx.strokeStyle = '#140f1a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 13.5;
    ctx.beginPath();
    ctx.arc(ex, ey + 8, 48, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    const dir = ex < 256 ? -1 : 1;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(ex + dir * 42, ey - 10);
    ctx.lineTo(ex + dir * 56, ey - 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex + dir * 35, ey - 24);
    ctx.lineTo(ex + dir * 48, ey - 33);
    ctx.stroke();

    // Lower delicate lash shadow
    ctx.strokeStyle = 'rgba(32, 20, 36, 0.45)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(ex, ey - 6, 48, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();

    // Expressive eyebrows
    ctx.strokeStyle = shadeHex(config.hairColor, 0.85);
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    if (expr === 'jealous' || expr === 'cold') {
      const tilt = ex < 256 ? 13 : -13;
      ctx.moveTo(ex - 40, ey - 68 - tilt);
      ctx.quadraticCurveTo(ex, ey - 72, ex + 40, ey - 68 + tilt);
    } else if (expr === 'shy' || expr === 'obsessed') {
      const tilt = ex < 256 ? -11 : 11;
      ctx.moveTo(ex - 36, ey - 74 - tilt);
      ctx.quadraticCurveTo(ex, ey - 84, ex + 36, ey - 74 + tilt);
    } else if (expr === 'happy') {
      ctx.moveTo(ex - 36, ey - 72);
      ctx.quadraticCurveTo(ex, ey - 86, ex + 36, ey - 72);
    } else {
      ctx.moveTo(ex - 36, ey - 70);
      ctx.quadraticCurveTo(ex, ey - 76, ex + 36, ey - 70);
    }
    ctx.stroke();
  }

  // Subtle cute anime nose shadow
  ctx.fillStyle = 'rgba(130, 68, 72, 0.34)';
  ctx.beginPath();
  ctx.moveTo(256, 304);
  ctx.lineTo(249, 326);
  ctx.lineTo(259, 326);
  ctx.closePath();
  ctx.fill();

  // Bandage accessory
  if (config.accessory === 'bandage') {
    ctx.save();
    ctx.translate(362, 314);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#eee6dd';
    ctx.fillRect(-34, -14, 68, 28);
    ctx.strokeStyle = '#c4bab0';
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -14, 68, 28);
    ctx.fillStyle = '#dfd4c7';
    ctx.fillRect(-10, -14, 20, 28);
    ctx.restore();
  }

  // Mouth with subtle lip tint & gloss
  ctx.strokeStyle = expr === 'obsessed' ? '#3d0618' : '#6b323d';
  ctx.lineCap = 'round';
  ctx.lineWidth = expr === 'obsessed' ? 10 : 7;
  ctx.beginPath();
  if (expr === 'obsessed') {
    ctx.fillStyle = 'rgba(84, 10, 28, 0.42)';
    ctx.arc(256, 344, 64, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.fill();
    // Subtle pearly teeth hint in wide yandere grin
    ctx.fillStyle = 'rgba(255, 245, 248, 0.85)';
    ctx.beginPath();
    ctx.arc(256, 346, 54, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.lineTo(256, 366);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3d0618';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 344, 64, 0.08 * Math.PI, 0.92 * Math.PI);
  } else if (expr === 'happy') {
    ctx.fillStyle = 'rgba(186, 68, 92, 0.36)';
    ctx.arc(256, 356, 30, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(256, 356, 30, 0.1 * Math.PI, 0.9 * Math.PI);
  } else if (expr === 'cute') {
    ctx.arc(256, 356, 26, 0.16 * Math.PI, 0.84 * Math.PI);
  } else if (expr === 'cold' || expr === 'jealous') {
    ctx.moveTo(226, 382);
    ctx.quadraticCurveTo(256, 376, 286, 380);
  } else if (expr === 'hollow') {
    ctx.fillStyle = 'rgba(42, 8, 18, 0.65)';
    ctx.ellipse(256, 384, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.moveTo(232, 374);
    ctx.quadraticCurveTo(256, 388, 280, 374);
  }
  ctx.stroke();

  // Subtle lower-lip gloss highlight
  ctx.fillStyle = 'rgba(255, 224, 232, 0.45)';
  ctx.beginPath();
  ctx.ellipse(256, expr === 'obsessed' ? 416 : 396, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function buildCharacterMesh(
  config: CharacterConfig,
  shadowTex: THREE.CanvasTexture,
  isFemale = false,
  initialExpression: YandereExpression = 'cute'
): CharacterRig {
  const group = new THREE.Group();
  const heightScale = THREE.MathUtils.clamp(config.heightCm / 170, 0.88, 1.12);
  const disposables: { dispose: () => void }[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // Contact shadow disc
  const shadowMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.12, 1.12)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
      })
    )
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  group.add(shadowMesh);

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(heightScale);
  group.add(bodyRoot);

  // Tuned PBR materials with varied roughness/metalness for believable separation
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: config.skinTone, roughness: 0.68, metalness: 0.02 })
  );
  const earInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: shadeHex(config.skinTone, 0.88), roughness: 0.78 })
  );
  const hairMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: config.hairColor,
      roughness: 0.62,
      metalness: 0.04,
      clearcoat: 0.12,
      clearcoatRoughness: 0.6,
    })
  );
  const hairHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: shadeHex(config.hairColor, 1.75),
      transparent: true,
      opacity: 0.36,
    })
  );
  const outfitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: config.outfitColor, roughness: 0.78, metalness: 0.04 })
  );
  const outfitTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: shadeHex(config.outfitColor, 0.68),
      roughness: 0.66,
      metalness: 0.08,
    })
  );
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b1924', roughness: 0.55, metalness: 0.12 })
  );
  const shoeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#251c20',
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.48,
      clearcoatRoughness: 0.32,
    })
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#120e12', roughness: 0.88 })
  );
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f4efe9', roughness: 0.85 })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#b81d3d', roughness: 0.44, metalness: 0.08 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2c478', metalness: 0.86, roughness: 0.2 })
  );

  // Sculpted articulated legs with knee-high socks & loafers
  const createLeg = (x: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0.8, 0);

    const thigh = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.072, 0.46, 8, 14)),
      isFemale ? skinMat : outfitMat
    );
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    legGroup.add(thigh);

    // Knee-high sock with top cuff band
    const sock = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.064, 0.056, 0.28, 14)),
      darkMat
    );
    sock.position.y = -0.57;
    legGroup.add(sock);

    const sockBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.063, 0.008, 6, 16)),
      outfitTrimMat
    );
    sockBand.rotation.x = Math.PI / 2;
    sockBand.position.y = -0.435;
    legGroup.add(sockBand);

    // Contoured anime loafer shoe + sole
    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.062, 0.13, 6, 12)),
      shoeMat
    );
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.06, 1.0, 0.72);
    shoeUpper.position.set(0, -0.735, 0.048);
    shoeUpper.castShadow = true;
    legGroup.add(shoeUpper);

    const sole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.125, 0.028, 0.25)),
      soleMat
    );
    sole.position.set(0, -0.785, 0.048);
    legGroup.add(sole);

    return legGroup;
  };

  const leftLeg = createLeg(-0.105);
  const rightLeg = createLeg(0.105);
  bodyRoot.add(leftLeg, rightLeg);

  // Sculpted LatheGeometry torso (natural waist & shoulder taper!)
  const torsoProfile = isFemale
    ? [
        new THREE.Vector2(0.0, -0.27),
        new THREE.Vector2(0.165, -0.25),
        new THREE.Vector2(0.145, -0.09), // slender waist
        new THREE.Vector2(0.168, 0.08),  // subtle chest curve
        new THREE.Vector2(0.195, 0.21),  // shoulders
        new THREE.Vector2(0.095, 0.27),  // neck base
        new THREE.Vector2(0.0, 0.27),
      ]
    : [
        new THREE.Vector2(0.0, -0.28),
        new THREE.Vector2(0.178, -0.26),
        new THREE.Vector2(0.172, -0.04),
        new THREE.Vector2(0.212, 0.18),  // athletic male shoulders
        new THREE.Vector2(0.11, 0.27),
        new THREE.Vector2(0.0, 0.27),
      ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoProfile, 18));
  torsoGeo.scale(1.0, 1.0, 0.72);
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.y = 1.06;
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Crisp inner shirt V-front & sailor/blazer double collar
  const shirtV = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.108, 0.22, 3)),
    shirtMat
  );
  shirtV.rotation.x = Math.PI;
  shirtV.rotation.z = Math.PI / 3;
  shirtV.position.set(0, 1.22, 0.118);
  bodyRoot.add(shirtV);

  const collarRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.132, 0.018, 6, 18, Math.PI * 1.45)),
    config.outfit === 'uniform' ? shirtMat : outfitTrimMat
  );
  collarRim.rotation.x = Math.PI / 2 + 0.14;
  collarRim.rotation.z = Math.PI * 0.78;
  collarRim.position.set(0, 1.325, 0.015);
  bodyRoot.add(collarRim);

  // Outfit-specific accent details (bow for female uniform, tie for male, buttons for cardigan/coat, hood cords for hoodie)
  if (config.outfit === 'hoodie') {
    const hood = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.15, 0.048, 8, 16, Math.PI * 1.2)),
      outfitTrimMat
    );
    hood.rotation.x = Math.PI / 2 - 0.35;
    hood.rotation.z = Math.PI * 0.9;
    hood.position.set(0, 1.33, -0.04);
    bodyRoot.add(hood);
    for (const side of [-1, 1]) {
      const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 6)), shirtMat);
      cord.position.set(side * 0.045, 1.21, 0.14);
      bodyRoot.add(cord);
    }
  } else if (isFemale && (config.outfit === 'uniform' || config.outfit === 'cardigan')) {
    // Sculpted crimson bow ribbon
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 10, 8)), accentMat);
    knot.position.set(0, 1.22, 0.135);
    bodyRoot.add(knot);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.042, 0.088, 6)), accentMat);
      wing.rotation.z = side * (Math.PI / 2 + 0.12);
      wing.position.set(side * 0.052, 1.225, 0.13);
      bodyRoot.add(wing);
      const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.12, 0.012)), accentMat);
      tail.rotation.z = side * 0.28;
      tail.position.set(side * 0.028, 1.155, 0.132);
      bodyRoot.add(tail);
    }
  } else {
    const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.24, 0.024)), accentMat);
    tie.position.set(0, 1.15, 0.135);
    bodyRoot.add(tie);
    const tieTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.055, 4)), accentMat);
    tieTip.rotation.x = Math.PI;
    tieTip.rotation.y = Math.PI / 4;
    tieTip.position.set(0, 1.015, 0.135);
    bodyRoot.add(tieTip);
  }

  if (config.outfit === 'cardigan' || config.outfit === 'coat' || config.outfit === 'jacket') {
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.015, 8)), goldMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0.02, 1.08 - i * 0.09, 0.138);
      bodyRoot.add(btn);
    }
  }

  // Crisp blazer pocket flap & gold Hoshikawa crest pin
  const pocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.018, 0.015)), outfitTrimMat);
  pocket.position.set(isFemale ? 0.072 : 0.085, 1.13, 0.125);
  bodyRoot.add(pocket);
  const crest = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.018, 12)), goldMat);
  crest.position.set(isFemale ? -0.074 : -0.086, 1.175, 0.128);
  bodyRoot.add(crest);

  // Subtle dark anime cel-outline around head & torso for crisp figure-ground contrast
  const outlineMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#140c16', side: THREE.BackSide })
  );
  const torsoOutline = new THREE.Mesh(torsoGeo, outlineMat);
  torsoOutline.position.copy(torso.position);
  torsoOutline.scale.set(1.045, 1.028, 1.055);
  bodyRoot.add(torsoOutline);

  // Sculpted pleated skirt for female uniform/cardigan
  let skirtGroup: THREE.Group | null = null;
  if (isFemale && (config.outfit === 'uniform' || config.outfit === 'cardigan')) {
    skirtGroup = new THREE.Group();
    skirtGroup.position.y = 0.8;
    const skirtBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.165, 0.3, 0.34, 24)),
      darkMat
    );
    skirtBase.position.y = -0.08;
    skirtBase.castShadow = true;
    skirtGroup.add(skirtBase);

    // Crisp waist band & bottom trim stripe
    const hemTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.285, 0.011, 6, 26)),
      accentMat
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = -0.22;
    skirtGroup.add(hemTrim);

    // Pleat ridge folds
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const pleat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.024, 0.32, 0.032)),
        darkMat
      );
      pleat.position.set(Math.sin(ang) * 0.22, -0.085, Math.cos(ang) * 0.22);
      pleat.rotation.y = ang;
      pleat.rotation.x = -0.34;
      skirtGroup.add(pleat);
    }
    bodyRoot.add(skirtGroup);
  }

  // Rounded shoulder caps + sculpted Capsule arms + wrist cuffs + hands
  const createArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.26, 0);

    const shoulder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), outfitMat);
    arm.add(shoulder);

    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.056, 0.38, 6, 12)),
      outfitMat
    );
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const cuff = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.053, 0.01, 6, 14)),
      shirtMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.43;
    arm.add(cuff);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 12, 10)), skinMat);
    hand.position.y = -0.49;
    hand.scale.set(0.92, 1.08, 0.92);
    arm.add(hand);

    return arm;
  };
  const leftArm = createArm(isFemale ? -0.215 : -0.245);
  const rightArm = createArm(isFemale ? 0.215 : 0.245);

  // Held Polaroid & crimson ribbon prop for Yandere when obsessed/chasing
  let heldProp: THREE.Group | null = null;
  if (isFemale) {
    heldProp = new THREE.Group();
    heldProp.position.set(0, -0.5, 0.065);
    const ribCard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.115, 0.145, 0.014)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#f3ece6', roughness: 0.65 }))
    );
    const ribPhoto = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.09, 0.095)),
      trackMat(new THREE.MeshBasicMaterial({ color: '#2b121c' }))
    );
    ribPhoto.position.set(0, 0.01, 0.008);
    const ribTail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.025, 0.24, 0.012)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#d9163e', emissive: '#a80f2f', emissiveIntensity: 0.5 }))
    );
    ribTail.position.set(0, -0.14, 0.01);
    heldProp.add(ribCard, ribPhoto, ribTail);
    heldProp.visible = false;
    rightArm.add(heldProp);
  }
  bodyRoot.add(leftArm, rightArm);

  if (config.accessory === 'scarf') {
    const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.046, 10, 20)), accentMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.345;
    bodyRoot.add(scarf);
    const scarfTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.078, 0.36, 0.028)), accentMat);
    scarfTail.position.set(0.088, 1.18, 0.148);
    scarfTail.rotation.z = -0.1;
    bodyRoot.add(scarfTail);
  }

  if (config.accessory === 'necklace') {
    const chain = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.115, 0.009, 6, 18)), goldMat);
    chain.rotation.x = Math.PI / 2 + 0.2;
    chain.position.set(0, 1.32, 0.01);
    bodyRoot.add(chain);
    const locket = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.026, 0)), goldMat);
    locket.position.set(0, 1.24, 0.125);
    bodyRoot.add(locket);
  }

  // Sculpted Anime Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0);
  bodyRoot.add(headGroup);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.066, 0.14, 14)), skinMat);
  neck.position.y = -0.1;
  headGroup.add(neck);

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext('2d')!;
  drawFace(faceCtx, config, initialExpression, false);
  const faceTexture = new THREE.CanvasTexture(faceCanvas);
  faceTexture.colorSpace = THREE.SRGBColorSpace;
  disposables.push(faceTexture);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.212, 26, 22)), skinMat);
  headMesh.scale.set(0.98, 1.03, 0.96);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Crisp anime cel-outline around head & playful curved ahoge hair strand
  const headOutline = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.212, 22, 18)),
    outlineMat
  );
  headOutline.scale.set(1.025, 1.072, 1.005);
  headGroup.add(headOutline);

  if (config.hairStyle !== 'spiky') {
    const ahogeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.21, 0.02),
      new THREE.Vector3(0.03, 0.29, 0.01),
      new THREE.Vector3(0.09, 0.305, -0.01),
      new THREE.Vector3(0.115, 0.265, -0.02),
    ]);
    const ahoge = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(ahogeCurve, 12, 0.013, 6, false)),
      hairMat
    );
    headGroup.add(ahoge);
  }

  // Sculpted ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 8)), skinMat);
    ear.scale.set(0.55, 1.05, 0.8);
    ear.position.set(side * 0.205, -0.01, -0.01);
    headGroup.add(ear);
    const inner = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 8, 6)), earInnerMat);
    inner.scale.set(0.4, 0.8, 0.6);
    inner.position.set(side * 0.215, -0.01, 0.0);
    headGroup.add(inner);
  }

  const facePlane = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.216, 24, 20, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.24, Math.PI * 0.56)),
    trackMat(new THREE.MeshStandardMaterial({ map: faceTexture, roughness: 0.62, emissive: '#ffffff', emissiveMap: faceTexture, emissiveIntensity: 0.15 }))
  );
  facePlane.scale.set(0.98, 1.03, 0.96);
  facePlane.rotation.y = Math.PI / 2;
  headGroup.add(facePlane);

  // Cabelo em duas partes: topo inteiro e laterais/nuca, deixando o rosto aberto
  const faceGap = Math.PI * 0.37;
  for (const geo of [
    new THREE.SphereGeometry(0.23, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.27),
    new THREE.SphereGeometry(0.23, 24, 12, Math.PI / 2 + faceGap, Math.PI * 2 - faceGap * 2, Math.PI * 0.27, Math.PI * 0.36),
  ]) {
    const hairCap = new THREE.Mesh(trackGeo(geo), hairMat);
    hairCap.scale.set(1.0, 1.04, 1.0);
    hairCap.position.y = 0.018;
    hairCap.castShadow = true;
    headGroup.add(hairCap);
  }

  // Classic anime glossy crown highlight arc
  const hairHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.185, 0.013, 6, 22, Math.PI * 0.65)),
    hairHaloMat
  );
  hairHalo.rotation.x = Math.PI / 2 - 0.55;
  hairHalo.rotation.z = Math.PI * 0.18;
  hairHalo.position.set(0, 0.145, 0.055);
  headGroup.add(hairHalo);

  // Franja: mechas arredondadas e sobrepostas, acompanhando a testa
  const fringeGeo = trackGeo(new THREE.SphereGeometry(0.062, 12, 10));
  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(fringeGeo, hairMat);
    strand.scale.set(0.8, i === 0 ? 1.0 : 1.12, 0.42);
    strand.position.set(i * 0.062, 0.15, 0.172 - i * i * 0.012);
    strand.rotation.set(-0.5, i * 0.28, i * 0.22);
    headGroup.add(strand);
  }

  // Sculpted cheek-framing tapered side locks
  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.042, isFemale ? 0.34 : 0.16, 6, 10)),
      hairMat
    );
    lock.scale.set(0.6, 1.0, 0.55);
    lock.position.set(side * 0.207, isFemale ? -0.05 : 0.03, 0.09);
    lock.rotation.z = side * -0.08;
    headGroup.add(lock);
  }

  // Sculpted back hair styles
  let backHairGroup: THREE.Group | null = null;
  if (config.hairStyle === 'long' || config.hairStyle === 'wavy') {
    backHairGroup = new THREE.Group();
    backHairGroup.position.set(0, -0.02, -0.11);
    const layers = config.hairStyle === 'wavy' ? 5 : 4;
    for (let i = 0; i < layers; i++) {
      const ang = ((i / (layers - 1)) - 0.5) * 1.15;
      const chunk = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.082, 0.58, 6, 12)),
        hairMat
      );
      chunk.scale.set(1.15, 1.0, 0.55);
      chunk.position.set(Math.sin(ang) * 0.15, -0.25, -Math.cos(ang) * 0.075);
      chunk.rotation.z = Math.sin(ang) * -0.12;
      chunk.castShadow = true;
      backHairGroup.add(chunk);
    }
    headGroup.add(backHairGroup);
  } else if (config.hairStyle === 'bob') {
    const bob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.228, 0.258, 0.34, 20, 1, false, Math.PI * 0.2, Math.PI * 1.6)),
      hairMat
    );
    bob.rotation.y = Math.PI;
    bob.position.set(0, -0.05, -0.02);
    headGroup.add(bob);
  } else if (config.hairStyle === 'ponytail') {
    const scrunchie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.018, 8, 14)), accentMat);
    scrunchie.position.set(0, 0.04, -0.23);
    headGroup.add(scrunchie);
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.098, 0.56, 14)), hairMat);
    tail.rotation.x = Math.PI + 0.38;
    tail.position.set(0, -0.15, -0.3);
    tail.castShadow = true;
    headGroup.add(tail);
  } else if (config.hairStyle === 'twintails') {
    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.046, 0.016, 6, 12)), accentMat);
      tie.rotation.y = Math.PI / 2;
      tie.position.set(side * 0.22, 0.06, -0.08);
      headGroup.add(tie);
      const twin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.086, 0.54, 14)), hairMat);
      twin.rotation.z = side * 0.2;
      twin.rotation.x = Math.PI + 0.08;
      twin.position.set(side * 0.28, -0.17, -0.1);
      headGroup.add(twin);
    }
  } else if (config.hairStyle === 'spiky' || config.hairStyle === 'messy') {
    for (let i = -3; i <= 3; i++) {
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.18 + Math.abs(i % 2) * 0.04, 6)), hairMat);
      spike.position.set(i * 0.06, 0.235, -0.03 - (Math.abs(i) % 2) * 0.04);
      spike.rotation.z = -i * 0.24;
      spike.rotation.x = config.hairStyle === 'messy' ? -0.25 : 0.08;
      headGroup.add(spike);
    }
  }

  // Polished 3D Accessories
  if (config.accessory === 'ribbon') {
    const rbGroup = new THREE.Group();
    rbGroup.position.set(0, 0.22, -0.16);
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), accentMat);
    rbGroup.add(knot);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.14, 8)), accentMat);
      loop.rotation.z = side * (Math.PI / 2 - 0.18);
      loop.position.set(side * 0.08, 0.015, 0);
      rbGroup.add(loop);
    }
    headGroup.add(rbGroup);
  } else if (config.accessory === 'hairpin') {
    const pin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.098, 0.024, 0.026)), goldMat);
    pin.position.set(0.14, 0.115, 0.195);
    pin.rotation.z = 0.28;
    headGroup.add(pin);
  } else if (config.accessory === 'glasses') {
    const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b2d36', metalness: 0.78, roughness: 0.2 }));
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#dceeff',
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      })
    );
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.058, 0.007, 8, 18)), frameMat);
      rim.position.set(side * 0.076, 0.008, 0.214);
      headGroup.add(rim);
      const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.055, 16)), glassMat);
      lens.position.set(side * 0.076, 0.008, 0.213);
      headGroup.add(lens);
    }
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.007, 0.008)), frameMat);
    bridge.position.set(0, 0.014, 0.214);
    headGroup.add(bridge);
  } else if (config.accessory === 'headphones') {
    const hpMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e1f28', roughness: 0.3, metalness: 0.62 }));
    const padMat = trackMat(new THREE.MeshStandardMaterial({ color: '#452834', roughness: 0.75 }));
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.022, 8, 22, Math.PI)), hpMat);
    band.position.y = 0.02;
    headGroup.add(band);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.072, 0.048, 16)), hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.24, 0.0, 0);
      headGroup.add(cup);
      const pad = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.06, 0.018, 6, 14)), padMat);
      pad.rotation.y = Math.PI / 2;
      pad.position.set(side * 0.22, 0.0, 0);
      headGroup.add(pad);
    }
  }

  // Subtle eerie crimson ground ring + stare point light (used when obsessed/chasing)
  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#d9163e',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const auraRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.45, 0.74, 30)), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.035;
  group.add(auraRing);

  const stareLight = new THREE.PointLight('#ff1e4d', 0, 5.8, 2);
  stareLight.position.set(0, 1.56, 0.56);
  bodyRoot.add(stareLight);

  // Rising crimson obsession embers
  const emberCount = 22;
  const emberPositions = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    const ang = (i / emberCount) * Math.PI * 2;
    const rad = 0.35 + Math.random() * 0.45;
    emberPositions[i * 3] = Math.cos(ang) * rad;
    emberPositions[i * 3 + 1] = Math.random() * 1.9;
    emberPositions[i * 3 + 2] = Math.sin(ang) * rad;
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberMat = trackMat(
    new THREE.PointsMaterial({
      color: '#ff2b56',
      size: 0.082,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const embers = new THREE.Points(emberGeo, emberMat);
  group.add(embers);

  const innerAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#520018',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const innerAura = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.95, 24)), innerAuraMat);
  innerAura.rotation.x = -Math.PI / 2;
  innerAura.position.y = 0.025;
  group.add(innerAura);

  let currentExpr = initialExpression;
  let lastBlinkState = false;
  let chaseAuraActive = false;
  let chaseAuraIntensity = 0;
  const blinkOffset = Math.random() * 6;

  return {
    group,
    bodyRoot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    faceCanvas,
    faceCtx,
    faceTexture,
    setExpression: (expr: YandereExpression) => {
      if (expr === currentExpr) return;
      currentExpr = expr;
      drawFace(faceCtx, config, expr, lastBlinkState);
      faceTexture.needsUpdate = true;
    },
    setChaseAura: (active: boolean, intensity = 1) => {
      chaseAuraActive = active;
      chaseAuraIntensity = intensity;
    },
    setWalkPhase: (phase: number, speed: number, timeSec = 0) => {
      const amp = Math.min(1, speed) * 0.48;
      leftLeg.rotation.x = Math.sin(phase) * amp;
      rightLeg.rotation.x = -Math.sin(phase) * amp;
      leftArm.rotation.x = -Math.sin(phase) * amp * 0.72;
      rightArm.rotation.x = Math.sin(phase) * amp * 0.72;

      // Subtle living breath expansion & shoulder sway
      const breathFreq = chaseAuraActive ? 4.8 : 2.1;
      const breath = Math.sin(timeSec * breathFreq + blinkOffset);
      bodyRoot.position.y = breath * (chaseAuraActive ? 0.024 : 0.012);
      torso.scale.set(1 + breath * 0.014, 1, 1 + breath * 0.02);

      // Gentle skirt & flowing back-hair secondary motion
      if (skirtGroup) {
        skirtGroup.rotation.z = Math.sin(phase) * amp * 0.14;
      }
      if (backHairGroup) {
        backHairGroup.rotation.x = 0.04 + Math.abs(Math.sin(phase)) * amp * 0.14 + Math.sin(timeSec * 1.4) * 0.025;
      }

      // Eerie blinking (obsessed/hollow barely blink!)
      const cycle =
        (timeSec + blinkOffset) %
        (currentExpr === 'obsessed' || currentExpr === 'hollow' ? 10.5 : 4.2);
      const shouldBlink = cycle > 0 && cycle < 0.13;
      if (shouldBlink !== lastBlinkState) {
        lastBlinkState = shouldBlink;
        drawFace(faceCtx, config, currentExpr, shouldBlink);
        faceTexture.needsUpdate = true;
      }

      // Eerie head tilt + micro twitch when obsessed/hollow/chasing
      const twitch =
        (currentExpr === 'obsessed' || currentExpr === 'hollow' || chaseAuraActive) &&
        Math.sin(timeSec * 19 + blinkOffset) > 0.93
          ? Math.sin(timeSec * 67) * 0.16
          : 0;
      const tiltTarget =
        (currentExpr === 'hollow'
          ? 0.25
          : currentExpr === 'obsessed'
          ? 0.19
          : currentExpr === 'curious'
          ? 0.09
          : 0) + twitch;
      headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, tiltTarget, 0.14);

      const isScary =
        chaseAuraActive || currentExpr === 'obsessed' || currentExpr === 'hollow';
      const targetOp = chaseAuraActive
        ? (0.52 + Math.sin(timeSec * 7.8) * 0.22) * chaseAuraIntensity
        : isScary
        ? 0.22 + Math.sin(timeSec * 3.2) * 0.08
        : 0;
      auraMat.opacity = THREE.MathUtils.lerp(auraMat.opacity, targetOp, 0.12);
      innerAuraMat.opacity = THREE.MathUtils.lerp(
        innerAuraMat.opacity,
        chaseAuraActive ? 0.55 * chaseAuraIntensity : isScary ? 0.24 : 0,
        0.12
      );
      const s = chaseAuraActive ? 1.2 + Math.sin(timeSec * 7.5) * 0.2 : 1;
      auraRing.scale.set(s, s, 1);
      const targetLight = chaseAuraActive
        ? 5.4 * chaseAuraIntensity
        : currentExpr === 'obsessed' || currentExpr === 'hollow'
        ? 2.2
        : 0;
      stareLight.intensity = THREE.MathUtils.lerp(stareLight.intensity, targetLight, 0.12);

      emberMat.opacity = THREE.MathUtils.lerp(
        emberMat.opacity,
        chaseAuraActive ? 0.85 * chaseAuraIntensity : isScary ? 0.35 : 0,
        0.1
      );
      if (heldProp) {
        heldProp.visible = isScary;
        if (isScary) {
          heldProp.rotation.z = Math.sin(timeSec * 3.8) * 0.18;
        }
      }
      if (emberMat.opacity > 0.03) {
        const attr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < emberCount; i++) {
          let y = attr.getY(i) + (chaseAuraActive ? 0.038 : 0.015);
          if (y > 2.2) y = 0.08;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
        embers.rotation.y = timeSec * (chaseAuraActive ? 1.2 : 0.4);
      }
    },
    lookAtPoint: (worldX: number, worldZ: number) => {
      const dx = worldX - group.position.x;
      const dz = worldZ - group.position.z;
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      headGroup.rotation.y = THREE.MathUtils.lerp(
        headGroup.rotation.y,
        THREE.MathUtils.clamp(diff, -0.78, 0.78),
        0.14
      );
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
