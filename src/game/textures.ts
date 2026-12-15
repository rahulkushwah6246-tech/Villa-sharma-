import * as THREE from 'three';

export interface GameTextureSet {
  brickColor: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  poolTile: THREE.CanvasTexture;
  poolWaterNormal: THREE.CanvasTexture;
  asphaltEW: THREE.CanvasTexture;
  asphaltNS: THREE.CanvasTexture;
  asphaltIntersection: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  curbStripe: THREE.CanvasTexture;
  stuccoWall: THREE.CanvasTexture;
  rampDeck: THREE.CanvasTexture;
  grassGround: THREE.CanvasTexture;
  shirtCotton: THREE.CanvasTexture;
  blueDenim: THREE.CanvasTexture;
  gamchaWhite: THREE.CanvasTexture;
  characterFace: THREE.CanvasTexture;
  villaNameplate: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createGameTextures(maxAnisotropy: number): GameTextureSet {
  const aniso = Math.min(maxAnisotropy || 4, 8);
  const allTextures: THREE.CanvasTexture[] = [];

  const track = (t: THREE.CanvasTexture) => {
    allTextures.push(t);
    return t;
  };

  // 1. Terracotta Brick Courtyard (Color + Bump)
  const [brickC, brickCtx] = makeCanvas(512, 512);
  const [brickB, brickBCtx] = makeCanvas(512, 512);
  const randBrick = seededRand(101);
  brickCtx.fillStyle = '#c8bfb0';
  brickCtx.fillRect(0, 0, 512, 512);
  brickBCtx.fillStyle = '#404040';
  brickBCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const brickH = 512 / rows;
  const brickW = 512 / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (brickW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * brickW + offset + mortar * 0.5;
      const by = r * brickH + mortar * 0.5;
      const bw = brickW - mortar;
      const bh = brickH - mortar;

      const shade = randBrick();
      const red = Math.round(166 + shade * 32);
      const green = Math.round(82 + shade * 24);
      const blue = Math.round(58 + shade * 18);
      brickCtx.fillStyle = `rgb(${red},${green},${blue})`;
      brickCtx.fillRect(bx, by, bw, bh);

      // Subtle brick speckles
      for (let i = 0; i < 16; i++) {
        brickCtx.fillStyle =
          randBrick() > 0.5 ? 'rgba(255,220,190,0.09)' : 'rgba(40,18,12,0.12)';
        brickCtx.fillRect(
          bx + randBrick() * bw,
          by + randBrick() * bh,
          4 + randBrick() * 8,
          2 + randBrick() * 4,
        );
      }

      const bumpVal = Math.round(195 + shade * 45);
      brickBCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      brickBCtx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    }
  }
  const brickColor = track(finalizeTexture(brickC, aniso, true, 12, 12));
  const brickBump = track(finalizeTexture(brickB, aniso, false, 12, 12));

  // 2. Blue Ceramic Pool Tile
  const [poolC, poolCtx] = makeCanvas(512, 512);
  const randPool = seededRand(202);
  poolCtx.fillStyle = '#e6f5ff';
  poolCtx.fillRect(0, 0, 512, 512);
  const tileN = 8;
  const tileSz = 512 / tileN;
  for (let y = 0; y < tileN; y++) {
    for (let x = 0; x < tileN; x++) {
      const v = randPool();
      const r = Math.round(14 + v * 28);
      const g = Math.round(142 + v * 46);
      const b = Math.round(212 + v * 36);
      poolCtx.fillStyle = `rgb(${r},${g},${b})`;
      poolCtx.fillRect(x * tileSz + 3, y * tileSz + 3, tileSz - 6, tileSz - 6);
      // Glaze highlight
      const grad = poolCtx.createLinearGradient(
        x * tileSz,
        y * tileSz,
        (x + 1) * tileSz,
        (y + 1) * tileSz,
      );
      grad.addColorStop(0, 'rgba(255,255,255,0.22)');
      grad.addColorStop(1, 'rgba(0,40,80,0.1)');
      poolCtx.fillStyle = grad;
      poolCtx.fillRect(x * tileSz + 3, y * tileSz + 3, tileSz - 6, tileSz - 6);
    }
  }
  const poolTile = track(finalizeTexture(poolC, aniso, true, 5, 5));

  // 3. Pool Water Ripple Bump/Caustic Texture
  const [waterC, waterCtx] = makeCanvas(256, 256);
  waterCtx.fillStyle = '#808080';
  waterCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const cx = ((i * 73) % 256);
    const cy = ((i * 137) % 256);
    const rad = 18 + (i % 5) * 10;
    const g = waterCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.5, 'rgba(130,130,130,0.2)');
    g.addColorStop(1, 'rgba(80,80,80,0)');
    waterCtx.fillStyle = g;
    waterCtx.beginPath();
    waterCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    waterCtx.fill();
  }
  const poolWaterNormal = track(finalizeTexture(waterC, aniso, false, 3, 3));

  // 4. Asphalt Roads (EW, NS, Intersection)
  const buildAsphalt = (mode: 'ew' | 'ns' | 'cross') => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(mode === 'ew' ? 303 : mode === 'ns' ? 404 : 505);
    ctx.fillStyle = '#333840';
    ctx.fillRect(0, 0, 512, 512);

    // Asphalt mineral grain
    for (let i = 0; i < 4200; i++) {
      const gx = rand() * 512;
      const gy = rand() * 512;
      const lum = Math.round(38 + rand() * 34);
      ctx.fillStyle = `rgb(${lum},${lum + 2},${lum + 5})`;
      ctx.fillRect(gx, gy, 2, 2);
    }

    if (mode === 'ew') {
      // Subtle wheel tracks
      ctx.fillStyle = 'rgba(20,24,28,0.18)';
      ctx.fillRect(0, 90, 512, 70);
      ctx.fillRect(0, 352, 512, 70);
      // Yellow outer shoulders
      ctx.fillStyle = '#e7b93c';
      ctx.fillRect(0, 22, 512, 8);
      ctx.fillRect(0, 482, 512, 8);
      // White dashed center divider
      ctx.fillStyle = '#f2f4f7';
      for (let x = 20; x < 512; x += 128) {
        ctx.fillRect(x, 250, 72, 12);
      }
    } else if (mode === 'ns') {
      ctx.fillStyle = 'rgba(20,24,28,0.18)';
      ctx.fillRect(90, 0, 70, 512);
      ctx.fillRect(352, 0, 70, 512);
      ctx.fillStyle = '#e7b93c';
      ctx.fillRect(22, 0, 8, 512);
      ctx.fillRect(482, 0, 8, 512);
      ctx.fillStyle = '#f2f4f7';
      for (let y = 20; y < 512; y += 128) {
        ctx.fillRect(250, y, 12, 72);
      }
    } else {
      // Zebra crossings on all 4 edges
      ctx.fillStyle = 'rgba(242,244,247,0.88)';
      for (let i = 48; i < 464; i += 44) {
        ctx.fillRect(i, 16, 22, 52);
        ctx.fillRect(i, 444, 22, 52);
        ctx.fillRect(16, i, 52, 22);
        ctx.fillRect(444, i, 52, 22);
      }
    }
    return c;
  };

  const asphaltEW = track(finalizeTexture(buildAsphalt('ew'), aniso, true, 1, 1));
  const asphaltNS = track(finalizeTexture(buildAsphalt('ns'), aniso, true, 1, 1));
  const asphaltIntersection = track(finalizeTexture(buildAsphalt('cross'), aniso, true, 1, 1));

  // 5. Concrete Sidewalk Tile
  const [swC, swCtx] = makeCanvas(256, 256);
  const randSw = seededRand(606);
  swCtx.fillStyle = '#d3cdc2';
  swCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = Math.round(188 + randSw() * 34);
    swCtx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
    swCtx.fillRect(randSw() * 256, randSw() * 256, 3, 3);
  }
  swCtx.strokeStyle = 'rgba(95,90,82,0.38)';
  swCtx.lineWidth = 3;
  swCtx.strokeRect(1.5, 1.5, 253, 253);
  swCtx.beginPath();
  swCtx.moveTo(128, 0);
  swCtx.lineTo(128, 256);
  swCtx.moveTo(0, 128);
  swCtx.lineTo(256, 128);
  swCtx.stroke();
  const sidewalkTile = track(finalizeTexture(swC, aniso, true, 10, 10));

  // 6. Yellow & Black Indian Roadside Curb Stripe
  const [curbC, curbCtx] = makeCanvas(256, 64);
  curbCtx.fillStyle = '#eab308';
  curbCtx.fillRect(0, 0, 128, 64);
  curbCtx.fillStyle = '#1f2328';
  curbCtx.fillRect(128, 0, 128, 64);
  const curbStripe = track(finalizeTexture(curbC, aniso, true, 12, 1));

  // 7. Indian Stucco Plaster Wall
  const [stuccoC, stuccoCtx] = makeCanvas(256, 256);
  const randStucco = seededRand(707);
  stuccoCtx.fillStyle = '#ece6da';
  stuccoCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const lum = Math.round(222 + randStucco() * 24);
    stuccoCtx.fillStyle = `rgba(${lum},${lum - 4},${lum - 10},0.45)`;
    stuccoCtx.fillRect(randStucco() * 256, randStucco() * 256, 4, 4);
  }
  const stuccoWall = track(finalizeTexture(stuccoC, aniso, true, 3, 3));

  // 8. Hazard Stunt Ramp Deck (Bold Amber & Black Chevrons)
  const [rampC, rampCtx] = makeCanvas(512, 512);
  rampCtx.fillStyle = '#252a32';
  rampCtx.fillRect(0, 0, 512, 512);
  // Subtle deck planks
  for (let y = 0; y < 512; y += 32) {
    rampCtx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)';
    rampCtx.fillRect(0, y, 512, 30);
  }
  // Side hazard borders
  for (let y = 0; y < 512; y += 48) {
    rampCtx.fillStyle = (y / 48) % 2 === 0 ? '#f59e0b' : '#111827';
    rampCtx.fillRect(0, y, 42, 48);
    rampCtx.fillRect(470, y, 42, 48);
  }
  // Center launch chevrons pointing toward top of ramp
  rampCtx.strokeStyle = '#fbbf24';
  rampCtx.lineWidth = 22;
  rampCtx.lineCap = 'round';
  rampCtx.lineJoin = 'round';
  for (let cy = 110; cy < 480; cy += 120) {
    rampCtx.beginPath();
    rampCtx.moveTo(140, cy + 45);
    rampCtx.lineTo(256, cy - 35);
    rampCtx.lineTo(372, cy + 45);
    rampCtx.stroke();
  }
  const rampDeck = track(finalizeTexture(rampC, aniso, true, 1, 1));

  // 9. Park Grass & Urban Ground
  const [grassC, grassCtx] = makeCanvas(256, 256);
  const randGrass = seededRand(808);
  grassCtx.fillStyle = '#5a8446';
  grassCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = randGrass();
    grassCtx.fillStyle =
      v > 0.5
        ? `rgba(116,162,78,${0.18 + v * 0.25})`
        : `rgba(54,84,42,${0.18 + v * 0.25})`;
    grassCtx.fillRect(randGrass() * 256, randGrass() * 256, 3, 6);
  }
  const grassGround = track(finalizeTexture(grassC, aniso, true, 36, 36));

  // 10. Light Green Cotton Half-Sleeve Shirt (#68b84c woven cotton with soft fold shading)
  const [shirtC, shirtCtx] = makeCanvas(256, 256);
  const randShirt = seededRand(919);
  shirtCtx.fillStyle = '#68b84c';
  shirtCtx.fillRect(0, 0, 256, 256);
  // Subtle cotton linen weave & organic vertical drape highlights
  for (let x = 0; x < 256; x += 32) {
    const foldGrad = shirtCtx.createLinearGradient(x, 0, x + 32, 0);
    foldGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    foldGrad.addColorStop(0.5, 'rgba(0,0,0,0.06)');
    foldGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
    shirtCtx.fillStyle = foldGrad;
    shirtCtx.fillRect(x, 0, 32, 256);
  }
  shirtCtx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 256; i += 4) {
    shirtCtx.fillRect(0, i, 256, 1);
    shirtCtx.fillRect(i, 0, 1, 256);
  }
  for (let i = 0; i < 650; i++) {
    shirtCtx.fillStyle =
      randShirt() > 0.5 ? 'rgba(220,255,210,0.06)' : 'rgba(25,65,18,0.07)';
    shirtCtx.fillRect(randShirt() * 256, randShirt() * 256, 2, 3);
  }
  const shirtCotton = track(finalizeTexture(shirtC, aniso, true, 2, 2));

  // 11. Classic Blue Denim Jeans
  const [denimC, denimCtx] = makeCanvas(256, 256);
  const randDenim = seededRand(909);
  denimCtx.fillStyle = '#2b5385';
  denimCtx.fillRect(0, 0, 256, 256);
  // Twill diagonal lines
  denimCtx.strokeStyle = 'rgba(140,185,240,0.14)';
  denimCtx.lineWidth = 1;
  for (let i = -256; i < 512; i += 4) {
    denimCtx.beginPath();
    denimCtx.moveTo(i, 0);
    denimCtx.lineTo(i + 256, 256);
    denimCtx.stroke();
  }
  for (let i = 0; i < 1100; i++) {
    denimCtx.fillStyle =
      randDenim() > 0.5 ? 'rgba(185,215,255,0.09)' : 'rgba(12,28,54,0.13)';
    denimCtx.fillRect(randDenim() * 256, randDenim() * 256, 2, 4);
  }
  const blueDenim = track(finalizeTexture(denimC, aniso, true, 2, 2));

  // 12. White Gamcha Woven Cotton Scarf
  const [gamchaC, gamchaCtx] = makeCanvas(256, 256);
  gamchaCtx.fillStyle = '#f9f9f6';
  gamchaCtx.fillRect(0, 0, 256, 256);
  // Crisp handloom cotton crosshatch texture
  gamchaCtx.fillStyle = 'rgba(175,180,188,0.18)';
  for (let i = 0; i < 256; i += 6) {
    gamchaCtx.fillRect(i, 0, 1.5, 256);
    gamchaCtx.fillRect(0, i, 256, 1.5);
  }
  // Traditional fine woven end-border stripes on the white gamcha
  gamchaCtx.fillStyle = '#d6dae0';
  gamchaCtx.fillRect(0, 206, 256, 5);
  gamchaCtx.fillRect(0, 218, 256, 12);
  gamchaCtx.fillRect(0, 236, 256, 5);
  gamchaCtx.fillStyle = 'rgba(204, 164, 108, 0.35)';
  gamchaCtx.fillRect(0, 222, 256, 4);
  const gamchaWhite = track(finalizeTexture(gamchaC, aniso, true, 1, 1));

  // 13. Character Face Texture (Aligned to warm Indian skin tone #c68642)
  const [faceC, faceCtx] = makeCanvas(256, 256);
  faceCtx.fillStyle = '#c68642';
  faceCtx.fillRect(0, 0, 256, 256);
  // Subtle warm shading on cheeks & jaw
  const cheekG = faceCtx.createRadialGradient(128, 138, 12, 128, 138, 96);
  cheekG.addColorStop(0, 'rgba(216,148,86,0.35)');
  cheekG.addColorStop(1, 'rgba(140,86,38,0.2)');
  faceCtx.fillStyle = cheekG;
  faceCtx.fillRect(0, 0, 256, 256);
  // Eyebrows
  faceCtx.fillStyle = '#1d1613';
  faceCtx.fillRect(82, 92, 34, 8);
  faceCtx.fillRect(140, 92, 34, 8);
  // Eyes
  faceCtx.fillStyle = '#faf8f5';
  faceCtx.beginPath();
  faceCtx.ellipse(99, 114, 13, 8, 0, 0, Math.PI * 2);
  faceCtx.ellipse(157, 114, 13, 8, 0, 0, Math.PI * 2);
  faceCtx.fill();
  faceCtx.fillStyle = '#1b1410';
  faceCtx.beginPath();
  faceCtx.arc(99, 114, 6.2, 0, Math.PI * 2);
  faceCtx.arc(157, 114, 6.2, 0, Math.PI * 2);
  faceCtx.fill();
  faceCtx.fillStyle = '#ffffff';
  faceCtx.beginPath();
  faceCtx.arc(101, 112, 2, 0, Math.PI * 2);
  faceCtx.arc(159, 112, 2, 0, Math.PI * 2);
  faceCtx.fill();
  // Subtle mustache & confident grin
  faceCtx.fillStyle = '#241b16';
  faceCtx.beginPath();
  faceCtx.moveTo(100, 158);
  faceCtx.quadraticCurveTo(128, 146, 156, 158);
  faceCtx.quadraticCurveTo(128, 156, 100, 158);
  faceCtx.fill();
  faceCtx.strokeStyle = '#7a3c2a';
  faceCtx.lineWidth = 4;
  faceCtx.lineCap = 'round';
  faceCtx.beginPath();
  faceCtx.moveTo(106, 174);
  faceCtx.quadraticCurveTo(128, 186, 150, 174);
  faceCtx.stroke();
  // Light stubble shadow
  faceCtx.fillStyle = 'rgba(30,22,18,0.12)';
  faceCtx.beginPath();
  faceCtx.arc(128, 182, 46, 0.1 * Math.PI, 0.9 * Math.PI);
  faceCtx.fill();
  const characterFace = track(finalizeTexture(faceC, aniso, true, 1, 1));
  characterFace.wrapS = THREE.ClampToEdgeWrapping;
  characterFace.wrapT = THREE.ClampToEdgeWrapping;

  // 14. Villa Gate Nameplate
  const [plateC, plateCtx] = makeCanvas(512, 192);
  plateCtx.fillStyle = '#1c1f24';
  plateCtx.fillRect(0, 0, 512, 192);
  plateCtx.strokeStyle = '#d4a656';
  plateCtx.lineWidth = 10;
  plateCtx.strokeRect(14, 14, 484, 164);
  plateCtx.fillStyle = '#f3d48c';
  plateCtx.font = 'bold 46px "Plus Jakarta Sans", sans-serif';
  plateCtx.textAlign = 'center';
  plateCtx.fillText('SHARMA VILLA', 256, 94);
  plateCtx.fillStyle = '#d1d5db';
  plateCtx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  plateCtx.fillText('PLOT 42 • INDRA NAGAR', 256, 142);
  const villaNameplate = track(finalizeTexture(plateC, aniso, true, 1, 1));
  villaNameplate.wrapS = THREE.ClampToEdgeWrapping;
  villaNameplate.wrapT = THREE.ClampToEdgeWrapping;

  // 15. Soft Radial Contact Shadow
  const [shadC, shadCtx] = makeCanvas(128, 128);
  const sg = shadCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sg.addColorStop(0, 'rgba(8, 12, 18, 0.58)');
  sg.addColorStop(0.55, 'rgba(8, 12, 18, 0.25)');
  sg.addColorStop(1, 'rgba(8, 12, 18, 0)');
  shadCtx.fillStyle = sg;
  shadCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(finalizeTexture(shadC, aniso, false, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    brickColor,
    brickBump,
    poolTile,
    poolWaterNormal,
    asphaltEW,
    asphaltNS,
    asphaltIntersection,
    sidewalkTile,
    curbStripe,
    stuccoWall,
    rampDeck,
    grassGround,
    shirtCotton,
    blueDenim,
    gamchaWhite,
    characterFace,
    villaNameplate,
    contactShadow,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
