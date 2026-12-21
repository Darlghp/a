import * as THREE from 'three';

function makeCanvas(w = 512, h = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  schoolWood: THREE.CanvasTexture;
  tileFloor: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  tatami: THREE.CanvasTexture;
  blackboard: THREE.CanvasTexture;
  bookshelf: THREE.CanvasTexture;
  corkboard: THREE.CanvasTexture;
  vendingFront: THREE.CanvasTexture;
  konbiniSign: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  petal: THREE.CanvasTexture;
  glowDot: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  chainLink: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  noticeBoard: THREE.CanvasTexture;
  yandereWall: THREE.CanvasTexture;
  eyeWall: THREE.CanvasTexture;
  mirrorGlass: THREE.CanvasTexture;
  trainGateSign: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(anisotropy: number): ProceduralTextureSet {
  // Wet Japanese Asphalt with subtle aggregate & sheen noise
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = '#25252c';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const v = 24 + Math.floor(Math.random() * 34);
    actx.fillStyle = `rgb(${v},${v},${v + 6})`;
    actx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Subtle damp patch streaks
  for (let i = 0; i < 14; i++) {
    const g = actx.createRadialGradient(
      Math.random() * 512,
      Math.random() * 512,
      10,
      Math.random() * 512,
      Math.random() * 512,
      90
    );
    g.addColorStop(0, 'rgba(18,18,26,0.34)');
    g.addColorStop(1, 'rgba(18,18,26,0)');
    actx.fillStyle = g;
    actx.fillRect(0, 0, 512, 512);
  }
  const asphalt = finalizeTexture(ac, anisotropy, 5, 5);

  // Detailed School Wood Planks
  const [wc, wctx] = makeCanvas(512, 512);
  wctx.fillStyle = '#8b623f';
  wctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const tone = (row % 3) * 7 - 7;
    wctx.fillStyle = `rgb(${142 + tone}, ${100 + tone}, ${64 + Math.floor(tone * 0.7)})`;
    wctx.fillRect(0, y, 512, 30);
    // Fine grain lines
    wctx.fillStyle = 'rgba(65, 40, 22, 0.14)';
    for (let g = 0; g < 6; g++) {
      wctx.fillRect(0, y + g * 5 + 2, 512, 1);
    }
    wctx.fillStyle = '#4e331e';
    wctx.fillRect(0, y + 30, 512, 2);
    const j1 = ((row * 137) % 440) + 32;
    wctx.fillRect(j1, y, 2, 32);
  }
  const schoolWood = finalizeTexture(wc, anisotropy, 4, 4);

  // Konbini Tile Floor
  const [tc, tctx] = makeCanvas(512, 512);
  tctx.fillStyle = '#d8d4cd';
  tctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      tctx.fillStyle = (x + y) % 128 === 0 ? '#e1ddd6' : '#cfcac2';
      tctx.fillRect(x + 2, y + 2, 60, 60);
      tctx.strokeStyle = 'rgba(120,115,108,0.22)';
      tctx.lineWidth = 2;
      tctx.strokeRect(x + 1, y + 1, 62, 62);
    }
  }
  const tileFloor = finalizeTexture(tc, anisotropy, 4, 4);

  // Weathered Concrete (Rooftop / School Courtyard)
  const [cc, cctx] = makeCanvas(512, 512);
  cctx.fillStyle = '#686972';
  cctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 86 + Math.floor(Math.random() * 38);
    cctx.fillStyle = `rgb(${v},${v},${v + 5})`;
    cctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  cctx.strokeStyle = 'rgba(35,35,44,0.48)';
  cctx.lineWidth = 3;
  for (let i = 0; i < 512; i += 128) {
    cctx.beginPath();
    cctx.moveTo(i, 0);
    cctx.lineTo(i, 512);
    cctx.stroke();
    cctx.beginPath();
    cctx.moveTo(0, i);
    cctx.lineTo(512, i);
    cctx.stroke();
  }
  const concrete = finalizeTexture(cc, anisotropy, 4, 4);

  // Lush Japanese Park Grass
  const [gc, gctx] = makeCanvas(512, 512);
  gctx.fillStyle = '#334d36';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const g = 66 + Math.floor(Math.random() * 44);
    gctx.fillStyle = `rgb(${Math.floor(g * 0.56)},${g},${Math.floor(g * 0.52)})`;
    gctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 7);
  }
  // Scattered fallen pink petals directly in grass texture
  for (let i = 0; i < 95; i++) {
    gctx.fillStyle = 'rgba(232,168,188,0.65)';
    gctx.beginPath();
    gctx.ellipse(Math.random() * 512, Math.random() * 512, 4, 2.5, Math.random() * Math.PI, 0, Math.PI * 2);
    gctx.fill();
  }
  const grass = finalizeTexture(gc, anisotropy, 5, 5);

  // Tatami mats
  const [ttc, ttctx] = makeCanvas(512, 512);
  ttctx.fillStyle = '#9aa173';
  ttctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    ttctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
    ttctx.fillRect(0, y, 512, 2);
  }
  ttctx.strokeStyle = '#332925';
  ttctx.lineWidth = 14;
  ttctx.strokeRect(0, 0, 256, 512);
  ttctx.strokeRect(256, 0, 256, 512);
  const tatami = finalizeTexture(ttc, anisotropy, 3, 3);

  // Classroom Blackboard
  const [bc, bctx] = makeCanvas(512, 256);
  bctx.fillStyle = '#1b362d';
  bctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 65; i++) {
    bctx.fillStyle = 'rgba(255,255,255,0.045)';
    bctx.fillRect(Math.random() * 480, Math.random() * 220, 48, 20);
  }
  bctx.fillStyle = 'rgba(235,240,235,0.85)';
  bctx.font = 'bold 28px serif';
  bctx.fillText('星川高校 2-B', 32, 56);
  bctx.font = '18px sans-serif';
  bctx.fillText('4月14日 · 桜町', 32, 92);
  bctx.strokeStyle = 'rgba(240,240,230,0.4)';
  bctx.lineWidth = 2;
  bctx.beginPath();
  bctx.moveTo(32, 118);
  bctx.lineTo(310, 118);
  bctx.stroke();
  bctx.fillStyle = 'rgba(230,130,152,0.82)';
  bctx.font = 'italic 22px serif';
  bctx.fillText('「あなたは私のもの」', 252, 214);
  const blackboard = finalizeTexture(bc, anisotropy);

  // Rich Library Bookshelf
  const [bsc, bsctx] = makeCanvas(512, 512);
  bsctx.fillStyle = '#2c1c15';
  bsctx.fillRect(0, 0, 512, 512);
  const spineColors = ['#6e2c34', '#294054', '#40543a', '#7c5f42', '#473659', '#9c8b73', '#2d2d38'];
  for (let row = 0; row < 6; row++) {
    const sy = row * 85 + 10;
    let x = 10;
    while (x < 496) {
      const bw = 12 + Math.floor(Math.random() * 18);
      const bh = 58 + Math.floor(Math.random() * 14);
      bsctx.fillStyle = spineColors[Math.floor(Math.random() * spineColors.length)];
      bsctx.fillRect(x, sy + (72 - bh), bw - 2, bh);
      // Spine gold stripe
      bsctx.fillStyle = 'rgba(235,212,155,0.45)';
      bsctx.fillRect(x + 2, sy + (72 - bh) + 12, bw - 6, 3);
      x += bw;
    }
    bsctx.fillStyle = '#1b110d';
    bsctx.fillRect(0, row * 85 + 78, 512, 8);
  }
  const bookshelf = finalizeTexture(bsc, anisotropy);

  // Eerie Obsidian Polaroid Corkboard
  const [cbc, cbctx] = makeCanvas(512, 256);
  cbctx.fillStyle = '#4c3523';
  cbctx.fillRect(0, 0, 512, 256);
  const photoPos: [number, number][] = [
    [40, 32],
    [136, 22],
    [224, 62],
    [326, 26],
    [418, 46],
    [76, 146],
    [188, 152],
    [304, 140],
    [400, 158],
  ];
  cbctx.strokeStyle = '#c21835';
  cbctx.lineWidth = 2.8;
  for (let i = 0; i < photoPos.length; i++) {
    const next = photoPos[(i + 2) % photoPos.length];
    cbctx.beginPath();
    cbctx.moveTo(photoPos[i][0] + 26, photoPos[i][1] + 26);
    cbctx.lineTo(next[0] + 26, next[1] + 26);
    cbctx.stroke();
  }
  for (const [px, py] of photoPos) {
    cbctx.save();
    cbctx.translate(px + 26, py + 32);
    cbctx.rotate((Math.random() - 0.5) * 0.16);
    cbctx.fillStyle = '#ece6de';
    cbctx.fillRect(-26, -32, 52, 64);
    cbctx.fillStyle = '#1b161f';
    cbctx.fillRect(-21, -27, 42, 42);
    // Tiny silhouette inside polaroid
    cbctx.fillStyle = '#4d414a';
    cbctx.beginPath();
    cbctx.arc(0, -10, 7, 0, Math.PI * 2);
    cbctx.fill();
    cbctx.fillRect(-10, -2, 20, 16);
    // Red pin
    cbctx.fillStyle = '#d41c3c';
    cbctx.beginPath();
    cbctx.arc(0, -27, 4, 0, Math.PI * 2);
    cbctx.fill();
    cbctx.restore();
  }
  const corkboard = finalizeTexture(cbc, anisotropy);

  // Vending Machine Display
  const [vc, vctx] = makeCanvas(256, 512);
  vctx.fillStyle = '#a81e30';
  vctx.fillRect(0, 0, 256, 512);
  vctx.fillStyle = '#fff5ee';
  vctx.fillRect(20, 32, 216, 260);
  const canColors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#f472b6', '#8b5cf6'];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      vctx.fillStyle = canColors[(row + col) % canColors.length];
      vctx.fillRect(32 + col * 38, 48 + row * 60, 26, 40);
      vctx.fillStyle = 'rgba(255,255,255,0.45)';
      vctx.fillRect(34 + col * 38, 52 + row * 60, 6, 32);
    }
  }
  vctx.fillStyle = '#18181f';
  vctx.fillRect(32, 370, 192, 92);
  const vendingFront = finalizeTexture(vc, anisotropy);

  // Konbini Awning Sign
  const [kc, kctx] = makeCanvas(512, 128);
  kctx.fillStyle = '#1e6e58';
  kctx.fillRect(0, 0, 512, 54);
  kctx.fillStyle = '#ece6de';
  kctx.fillRect(0, 54, 512, 22);
  kctx.fillStyle = '#e06e2e';
  kctx.fillRect(0, 76, 512, 52);
  kctx.fillStyle = '#1a1a22';
  kctx.font = 'bold 34px sans-serif';
  kctx.fillText('桜マート · RAMEN', 92, 114);
  const konbiniSign = finalizeTexture(kc, anisotropy);

  // Soft radial contact shadow
  const [sc, sctx] = makeCanvas(128, 128);
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(sc, anisotropy);

  // Sakura petal texture
  const [pc, pctx] = makeCanvas(64, 64);
  pctx.fillStyle = '#f6b9cc';
  pctx.beginPath();
  pctx.ellipse(32, 32, 15, 25, Math.PI / 6, 0, Math.PI * 2);
  pctx.fill();
  const petal = finalizeTexture(pc, anisotropy);

  // Soft glowing particle dot (fireflies / dust motes)
  const [dc, dctx] = makeCanvas(64, 64);
  const dg = dctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  dg.addColorStop(0, 'rgba(255,244,210,1)');
  dg.addColorStop(0.4, 'rgba(255,214,160,0.45)');
  dg.addColorStop(1, 'rgba(255,214,160,0)');
  dctx.fillStyle = dg;
  dctx.fillRect(0, 0, 64, 64);
  const glowDot = finalizeTexture(dc, anisotropy);

  // Linear bump maps for PBR surface realism (no SRGB)
  const makeBump = (canvas: HTMLCanvasElement, rx = 1, ry = 1) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = Math.min(8, Math.max(1, anisotropy));
    if (rx > 1 || ry > 1) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    t.needsUpdate = true;
    return t;
  };
  const [abc, abctx] = makeCanvas(256, 256);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = makeBump(abc, 6, 6);

  const [wbc, wbctx] = makeCanvas(256, 256);
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    wbctx.fillStyle = '#404040';
    wbctx.fillRect(0, y, 256, 2);
    wbctx.fillStyle = '#a6a6a6';
    for (let g = 0; g < 4; g++) {
      wbctx.fillRect(0, y + 3 + g * 3, 256, 1);
    }
  }
  const woodBump = makeBump(wbc, 4, 4);

  // Crisp chain-link diamond fence texture for Rooftop
  const [clc, clctx] = makeCanvas(128, 128);
  clctx.clearRect(0, 0, 128, 128);
  clctx.strokeStyle = 'rgba(195,204,218,0.88)';
  clctx.lineWidth = 3;
  for (let i = -128; i < 256; i += 24) {
    clctx.beginPath();
    clctx.moveTo(i, 0);
    clctx.lineTo(i + 128, 128);
    clctx.stroke();
    clctx.beginPath();
    clctx.moveTo(i + 128, 0);
    clctx.lineTo(i, 128);
    clctx.stroke();
  }
  const chainLink = finalizeTexture(clc, anisotropy, 12, 2);

  // Japanese School Clock Face
  const [ckc, ckctx] = makeCanvas(256, 256);
  ckctx.fillStyle = '#f3ede4';
  ckctx.beginPath();
  ckctx.arc(128, 128, 122, 0, Math.PI * 2);
  ckctx.fill();
  ckctx.strokeStyle = '#252129';
  ckctx.lineWidth = 10;
  ckctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ckctx.save();
    ckctx.translate(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
    ckctx.rotate(a);
    ckctx.fillStyle = '#1f1c24';
    ckctx.fillRect(-10, -4, 18, 8);
    ckctx.restore();
  }
  // Eerie 17:55 hands
  ckctx.strokeStyle = '#18141c';
  ckctx.lineWidth = 8;
  ckctx.beginPath();
  ckctx.moveTo(128, 128);
  ckctx.lineTo(148, 186);
  ckctx.stroke();
  ckctx.lineWidth = 5;
  ckctx.beginPath();
  ckctx.moveTo(128, 128);
  ckctx.lineTo(86, 56);
  ckctx.stroke();
  ckctx.strokeStyle = '#b81d38';
  ckctx.lineWidth = 3;
  ckctx.beginPath();
  ckctx.moveTo(128, 128);
  ckctx.lineTo(128, 42);
  ckctx.stroke();
  const clockFace = finalizeTexture(ckc, anisotropy);

  // School Bulletin / Noticeboard
  const [nbc, nbctx] = makeCanvas(512, 256);
  nbctx.fillStyle = '#6b4f39';
  nbctx.fillRect(0, 0, 512, 256);
  const notes: [number, number, number, number, string, string][] = [
    [22, 22, 130, 110, '#f2eee4', 'HORÁRIO 2-B'],
    [172, 30, 148, 140, '#f7e6c4', 'PROCURA-SE'],
    [340, 24, 146, 98, '#e8edf2', 'CLUBE'],
    [38, 148, 118, 86, '#f4dce2', 'SÓ MEU'],
    [345, 138, 138, 96, '#eee9dc', 'AVISO'],
  ];
  for (const [nx, ny, nw, nh, col, txt] of notes) {
    nbctx.fillStyle = col;
    nbctx.fillRect(nx, ny, nw, nh);
    nbctx.fillStyle = col === '#f4dce2' ? '#b81d38' : '#252129';
    nbctx.font = 'bold 16px sans-serif';
    nbctx.fillText(txt, nx + 12, ny + 28);
    nbctx.fillStyle = 'rgba(40,36,44,0.35)';
    for (let l = 0; l < 4; l++) {
      nbctx.fillRect(nx + 12, ny + 44 + l * 12, nw - 24, 3);
    }
  }
  const noticeBoard = finalizeTexture(nbc, anisotropy);

  // Creepy Yandere Bedroom Wall with faint scratched handwriting
  const [ywc, ywctx] = makeCanvas(512, 512);
  ywctx.fillStyle = '#221720';
  ywctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    ywctx.fillStyle = i % 5 === 0 ? 'rgba(130, 18, 42, 0.16)' : 'rgba(10, 4, 12, 0.25)';
    ywctx.fillRect(0, i * 8, 512, 3);
  }
  ywctx.fillStyle = 'rgba(205, 36, 68, 0.24)';
  ywctx.font = 'bold 34px serif';
  for (let i = 0; i < 7; i++) {
    ywctx.save();
    ywctx.translate(40 + (i % 3) * 140, 80 + i * 62);
    ywctx.rotate((Math.sin(i * 2.1) * 0.14));
    ywctx.fillText(i % 2 === 0 ? 'ずっと一緒' : 'SÓ MEU', 0, 0);
    ywctx.restore();
  }
  const yandereWall = finalizeTexture(ywc, anisotropy, 2, 1);

  // Watching crimson eyes wall mural for high obsession & trapped 3D endings
  const [ewc, ewctx] = makeCanvas(512, 256);
  ewctx.clearRect(0, 0, 512, 256);
  const eyeSpots = [
    [68, 60], [190, 84], [330, 52], [440, 96],
    [110, 178], [260, 162], [400, 194],
  ];
  for (const [ex, ey] of eyeSpots) {
    ewctx.fillStyle = 'rgba(255,236,240,0.68)';
    ewctx.beginPath();
    ewctx.ellipse(ex, ey, 32, 14, 0, 0, Math.PI * 2);
    ewctx.fill();
    ewctx.fillStyle = 'rgba(215,16,52,0.88)';
    ewctx.beginPath();
    ewctx.arc(ex, ey, 10, 0, Math.PI * 2);
    ewctx.fill();
    ewctx.fillStyle = 'rgba(8,0,6,0.96)';
    ewctx.beginPath();
    ewctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ewctx.fill();
  }
  const eyeWall = finalizeTexture(ewc, anisotropy);

  // Haunting cracked mirror surface
  const [mc, mctx] = makeCanvas(256, 512);
  const mg = mctx.createLinearGradient(0, 0, 256, 512);
  mg.addColorStop(0, '#5e6b7c');
  mg.addColorStop(0.5, '#2b323e');
  mg.addColorStop(1, '#12151e');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 256, 512);
  mctx.strokeStyle = 'rgba(240,245,255,0.6)';
  mctx.lineWidth = 2.5;
  mctx.beginPath();
  mctx.moveTo(128, 190);
  mctx.lineTo(42, 65);
  mctx.moveTo(128, 190);
  mctx.lineTo(222, 140);
  mctx.moveTo(128, 190);
  mctx.lineTo(165, 420);
  mctx.moveTo(128, 190);
  mctx.lineTo(35, 360);
  mctx.stroke();
  mctx.fillStyle = 'rgba(220, 28, 62, 0.35)';
  mctx.font = 'bold 28px serif';
  mctx.fillText('OLHE', 92, 465);
  const mirrorGlass = finalizeTexture(mc, anisotropy);

  // Glowing train departure station sign for Final da Liberdade
  const [tsc, tsctx] = makeCanvas(512, 128);
  tsctx.fillStyle = '#0e1b2d';
  tsctx.fillRect(0, 0, 512, 128);
  tsctx.strokeStyle = '#e8c48a';
  tsctx.lineWidth = 6;
  tsctx.strokeRect(8, 8, 496, 112);
  tsctx.fillStyle = '#f5e0b8';
  tsctx.font = 'bold 34px sans-serif';
  tsctx.fillText('ESTAÇÃO SAKURA · 05:12', 42, 64);
  tsctx.fillStyle = '#7ed3b2';
  tsctx.font = 'bold 22px sans-serif';
  tsctx.fillText('SAÍDA → TREM DA MADRUGADA', 86, 102);
  const trainGateSign = finalizeTexture(tsc, anisotropy);

  const all = [
    asphalt,
    schoolWood,
    tileFloor,
    concrete,
    grass,
    tatami,
    blackboard,
    bookshelf,
    corkboard,
    vendingFront,
    konbiniSign,
    contactShadow,
    petal,
    glowDot,
    asphaltBump,
    woodBump,
    chainLink,
    clockFace,
    noticeBoard,
    yandereWall,
    eyeWall,
    mirrorGlass,
    trainGateSign,
  ];
  return {
    asphalt,
    schoolWood,
    tileFloor,
    concrete,
    grass,
    tatami,
    blackboard,
    bookshelf,
    corkboard,
    vendingFront,
    konbiniSign,
    contactShadow,
    petal,
    glowDot,
    asphaltBump,
    woodBump,
    chainLink,
    clockFace,
    noticeBoard,
    yandereWall,
    eyeWall,
    mirrorGlass,
    trainGateSign,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
