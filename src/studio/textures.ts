import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface StudioTexturePack {
  boucle: PBRTextureSet;
  velvet: PBRTextureSet;
  leather: PBRTextureSet;
  walnut: PBRTextureSet;
  oak: PBRTextureSet;
  whitewash: PBRTextureSet;
  marbleLight: PBRTextureSet;
  marbleDark: PBRTextureSet;
  concrete: PBRTextureSet;
  brick: PBRTextureSet;
  carpet: PBRTextureSet;
  artAbstract: THREE.CanvasTexture;
  artGeometric: THREE.CanvasTexture;
  artBotanical: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createBoucleSet(aniso: number): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(256, 256);
  const [cBmp, ctxBmp] = makeCanvas(256, 256);
  const [cRgh, ctxRgh] = makeCanvas(256, 256);

  ctxCol.fillStyle = '#f2ede6';
  ctxCol.fillRect(0, 0, 256, 256);
  ctxBmp.fillStyle = '#808080';
  ctxBmp.fillRect(0, 0, 256, 256);
  ctxRgh.fillStyle = '#e0e0e0';
  ctxRgh.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 1.8;
    const bright = Math.random() > 0.5;
    ctxCol.fillStyle = bright ? 'rgba(255,253,249,0.28)' : 'rgba(180,168,154,0.22)';
    ctxCol.beginPath();
    ctxCol.arc(x, y, r, 0, Math.PI * 2);
    ctxCol.fill();

    ctxBmp.fillStyle = bright ? 'rgba(235,235,235,0.45)' : 'rgba(40,40,40,0.45)';
    ctxBmp.beginPath();
    ctxBmp.arc(x, y, r, 0, Math.PI * 2);
    ctxBmp.fill();

    ctxRgh.fillStyle = bright ? 'rgba(245,245,245,0.4)' : 'rgba(195,195,195,0.4)';
    ctxRgh.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTexture(cCol, true, 4, 4, aniso),
    bumpMap: configureTexture(cBmp, false, 4, 4, aniso),
    roughnessMap: configureTexture(cRgh, false, 4, 4, aniso),
  };
}

function createVelvetSet(aniso: number): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(256, 256);
  const [cBmp, ctxBmp] = makeCanvas(256, 256);
  const [cRgh, ctxRgh] = makeCanvas(256, 256);

  ctxCol.fillStyle = '#e8e8ea';
  ctxCol.fillRect(0, 0, 256, 256);
  ctxBmp.fillStyle = '#808080';
  ctxBmp.fillRect(0, 0, 256, 256);
  ctxRgh.fillStyle = '#c8c8c8';
  ctxRgh.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 6 + Math.random() * 14;
    const v = 215 + Math.floor(Math.random() * 40);
    ctxCol.fillStyle = `rgba(${v},${v},${v},0.14)`;
    ctxCol.fillRect(x, y, 1.5, len);
    ctxBmp.fillStyle = `rgba(${110 + (i % 60)},${110 + (i % 60)},${110 + (i % 60)},0.25)`;
    ctxBmp.fillRect(x, y, 1.5, len);
  }

  return {
    map: configureTexture(cCol, true, 3, 3, aniso),
    bumpMap: configureTexture(cBmp, false, 3, 3, aniso),
    roughnessMap: configureTexture(cRgh, false, 3, 3, aniso),
  };
}

function createLeatherSet(aniso: number): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(256, 256);
  const [cBmp, ctxBmp] = makeCanvas(256, 256);
  const [cRgh, ctxRgh] = makeCanvas(256, 256);

  ctxCol.fillStyle = '#e6ddd5';
  ctxCol.fillRect(0, 0, 256, 256);
  ctxBmp.fillStyle = '#909090';
  ctxBmp.fillRect(0, 0, 256, 256);
  ctxRgh.fillStyle = '#787878';
  ctxRgh.fillRect(0, 0, 256, 256);

  // Subtle leather cellular grain
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 6) {
      const jitterX = (Math.random() - 0.5) * 3;
      const jitterY = (Math.random() - 0.5) * 3;
      const shade = 200 + Math.floor(Math.random() * 45);
      ctxCol.fillStyle = `rgba(${shade},${shade - 6},${shade - 12},0.35)`;
      ctxCol.beginPath();
      ctxCol.arc(x + jitterX, y + jitterY, 2.8, 0, Math.PI * 2);
      ctxCol.fill();

      ctxBmp.strokeStyle = 'rgba(40,40,40,0.45)';
      ctxBmp.lineWidth = 0.9;
      ctxBmp.beginPath();
      ctxBmp.arc(x + jitterX, y + jitterY, 2.7, 0, Math.PI * 2);
      ctxBmp.stroke();

      const rShade = 95 + Math.floor(Math.random() * 55);
      ctxRgh.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
      ctxRgh.fillRect(x, y, 5, 5);
    }
  }

  return {
    map: configureTexture(cCol, true, 4, 4, aniso),
    bumpMap: configureTexture(cBmp, false, 4, 4, aniso),
    roughnessMap: configureTexture(cRgh, false, 4, 4, aniso),
  };
}

function createWoodSet(
  aniso: number,
  baseHex: string,
  grainDark: string,
  grainLight: string,
  plankSeam = true
): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(512, 512);
  const [cBmp, ctxBmp] = makeCanvas(512, 512);
  const [cRgh, ctxRgh] = makeCanvas(512, 512);

  ctxCol.fillStyle = baseHex;
  ctxCol.fillRect(0, 0, 512, 512);
  ctxBmp.fillStyle = '#888888';
  ctxBmp.fillRect(0, 0, 512, 512);
  ctxRgh.fillStyle = '#9a9a9a';
  ctxRgh.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 320; i++) {
    const y = Math.random() * 512;
    const h = 1 + Math.random() * 4;
    ctxCol.fillStyle = i % 2 === 0 ? grainDark : grainLight;
    ctxCol.fillRect(0, y, 512, h);

    ctxBmp.fillStyle = i % 2 === 0 ? 'rgba(45,45,45,0.22)' : 'rgba(200,200,200,0.16)';
    ctxBmp.fillRect(0, y, 512, h);

    const rVal = 125 + Math.floor(Math.random() * 65);
    ctxRgh.fillStyle = `rgba(${rVal},${rVal},${rVal},0.35)`;
    ctxRgh.fillRect(0, y, 512, h);
  }

  if (plankSeam) {
    ctxCol.strokeStyle = 'rgba(20,14,10,0.38)';
    ctxCol.lineWidth = 2;
    ctxBmp.strokeStyle = 'rgba(20,20,20,0.85)';
    ctxBmp.lineWidth = 3;
    for (let y = 0; y < 512; y += 128) {
      ctxCol.beginPath();
      ctxCol.moveTo(0, y);
      ctxCol.lineTo(512, y);
      ctxCol.stroke();

      ctxBmp.beginPath();
      ctxBmp.moveTo(0, y);
      ctxBmp.lineTo(512, y);
      ctxBmp.stroke();
    }
  }

  return {
    map: configureTexture(cCol, true, 3, 3, aniso),
    bumpMap: configureTexture(cBmp, false, 3, 3, aniso),
    roughnessMap: configureTexture(cRgh, false, 3, 3, aniso),
  };
}

function createMarbleSet(
  aniso: number,
  bgColor: string,
  veinColor: string,
  goldVein: string
): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(512, 512);
  const [cBmp, ctxBmp] = makeCanvas(512, 512);
  const [cRgh, ctxRgh] = makeCanvas(512, 512);

  ctxCol.fillStyle = bgColor;
  ctxCol.fillRect(0, 0, 512, 512);
  ctxBmp.fillStyle = '#808080';
  ctxBmp.fillRect(0, 0, 512, 512);
  ctxRgh.fillStyle = '#383838'; // Glossy polished marble base
  ctxRgh.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 28; i++) {
    ctxCol.strokeStyle = i % 5 === 0 ? goldVein : veinColor;
    ctxCol.lineWidth = 0.8 + Math.random() * 2.6;
    ctxBmp.strokeStyle = 'rgba(110,110,110,0.3)';
    ctxBmp.lineWidth = ctxCol.lineWidth;
    ctxRgh.strokeStyle = 'rgba(90,90,90,0.45)';
    ctxRgh.lineWidth = ctxCol.lineWidth * 1.4;

    let mx = Math.random() * 512;
    let my = 0;
    ctxCol.beginPath();
    ctxBmp.beginPath();
    ctxRgh.beginPath();
    ctxCol.moveTo(mx, my);
    ctxBmp.moveTo(mx, my);
    ctxRgh.moveTo(mx, my);
    while (my < 512) {
      my += 20;
      mx += (Math.random() - 0.5) * 42;
      ctxCol.lineTo(mx, my);
      ctxBmp.lineTo(mx, my);
      ctxRgh.lineTo(mx, my);
    }
    ctxCol.stroke();
    ctxBmp.stroke();
    ctxRgh.stroke();
  }

  return {
    map: configureTexture(cCol, true, 2, 2, aniso),
    bumpMap: configureTexture(cBmp, false, 2, 2, aniso),
    roughnessMap: configureTexture(cRgh, false, 2, 2, aniso),
  };
}

function createConcreteSet(aniso: number): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(512, 512);
  const [cBmp, ctxBmp] = makeCanvas(512, 512);
  const [cRgh, ctxRgh] = makeCanvas(512, 512);

  ctxCol.fillStyle = '#7b7c79';
  ctxCol.fillRect(0, 0, 512, 512);
  ctxBmp.fillStyle = '#808080';
  ctxBmp.fillRect(0, 0, 512, 512);
  ctxRgh.fillStyle = '#b4b4b4';
  ctxRgh.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const sz = 1 + Math.random() * 6;
    const v = 98 + Math.floor(Math.random() * 44);
    ctxCol.fillStyle = `rgba(${v},${v},${v - 2},0.16)`;
    ctxCol.fillRect(x, y, sz, sz);
    const b = 100 + Math.floor(Math.random() * 60);
    ctxBmp.fillStyle = `rgba(${b},${b},${b},0.24)`;
    ctxBmp.fillRect(x, y, sz, sz);
    const r = 135 + Math.floor(Math.random() * 85);
    ctxRgh.fillStyle = `rgba(${r},${r},${r},0.25)`;
    ctxRgh.fillRect(x, y, sz * 1.5, sz * 1.5);
  }

  return {
    map: configureTexture(cCol, true, 3, 3, aniso),
    bumpMap: configureTexture(cBmp, false, 3, 3, aniso),
    roughnessMap: configureTexture(cRgh, false, 3, 3, aniso),
  };
}

function createBrickSet(aniso: number): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(512, 512);
  const [cBmp, ctxBmp] = makeCanvas(512, 512);
  const [cRgh, ctxRgh] = makeCanvas(512, 512);

  // Mortar background
  ctxCol.fillStyle = '#8d867e';
  ctxCol.fillRect(0, 0, 512, 512);
  ctxBmp.fillStyle = '#3a3a3a';
  ctxBmp.fillRect(0, 0, 512, 512);
  ctxRgh.fillStyle = '#ececec';
  ctxRgh.fillRect(0, 0, 512, 512);

  const rows = 12;
  const cols = 6;
  const brickH = 512 / rows;
  const brickW = 512 / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : brickW / 2;
    for (let c = -1; c <= cols; c++) {
      const x = c * brickW + offset + mortar / 2;
      const y = r * brickH + mortar / 2;
      const w = brickW - mortar;
      const h = brickH - mortar;

      const red = 132 + Math.floor(Math.random() * 44);
      const green = 62 + Math.floor(Math.random() * 24);
      const blue = 44 + Math.floor(Math.random() * 18);
      ctxCol.fillStyle = `rgb(${red},${green},${blue})`;
      ctxCol.fillRect(x, y, w, h);

      ctxBmp.fillStyle = `rgb(${180 + (r * 7) % 40},${180 + (r * 7) % 40},${180 + (r * 7) % 40})`;
      ctxBmp.fillRect(x, y, w, h);

      ctxRgh.fillStyle = '#b5b5b5';
      ctxRgh.fillRect(x, y, w, h);
    }
  }

  return {
    map: configureTexture(cCol, true, 3, 2, aniso),
    bumpMap: configureTexture(cBmp, false, 3, 2, aniso),
    roughnessMap: configureTexture(cRgh, false, 3, 2, aniso),
  };
}

function createCarpetSet(aniso: number): PBRTextureSet {
  const [cCol, ctxCol] = makeCanvas(512, 512);
  const [cBmp, ctxBmp] = makeCanvas(512, 512);
  const [cRgh, ctxRgh] = makeCanvas(512, 512);

  ctxCol.fillStyle = '#d4c9bc';
  ctxCol.fillRect(0, 0, 512, 512);
  ctxBmp.fillStyle = '#707070';
  ctxBmp.fillRect(0, 0, 512, 512);
  ctxRgh.fillStyle = '#eeeeee';
  ctxRgh.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 4) {
    for (let x = 0; x < 512; x += 4) {
      const shade = 192 + Math.floor(Math.random() * 48);
      ctxCol.fillStyle = `rgb(${shade},${shade - 10},${shade - 22})`;
      ctxCol.beginPath();
      ctxCol.arc(x, y, 2.2, 0, Math.PI * 2);
      ctxCol.fill();

      const b = 120 + Math.floor(Math.random() * 115);
      ctxBmp.fillStyle = `rgb(${b},${b},${b})`;
      ctxBmp.beginPath();
      ctxBmp.arc(x, y, 2.0, 0, Math.PI * 2);
      ctxBmp.fill();
    }
  }

  return {
    map: configureTexture(cCol, true, 6, 6, aniso),
    bumpMap: configureTexture(cBmp, false, 6, 6, aniso),
    roughnessMap: configureTexture(cRgh, false, 6, 6, aniso),
  };
}

function createArtAbstract(aniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = '#e5dacb';
  ctx.fillRect(0, 0, 512, 640);

  const drawLayer = (color: string, points: [number, number][], blur = 12) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = 'rgba(40,30,20,0.32)';
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 8;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawLayer('#cbb79e', [[40, 60], [220, 80], [260, 260], [190, 480], [60, 560], [20, 300]]);
  drawLayer('#b6cad4', [[210, 120], [360, 100], [420, 280], [310, 440], [230, 320]]);
  drawLayer('#d6c3ac', [[300, 240], [480, 220], [490, 580], [260, 600], [240, 420]]);
  drawLayer('#bfa68a', [[120, 320], [260, 340], [290, 590], [90, 580]]);

  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(60,40,20,0.1)';
    ctx.fillRect(Math.random() * 512, Math.random() * 640, 2, 2);
  }
  return configureTexture(canvas, true, 1, 1, aniso);
}

function createArtGeometric(aniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = '#18242b';
  ctx.fillRect(0, 0, 512, 640);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 5;
  for (let r = 60; r <= 240; r += 45) {
    ctx.beginPath();
    ctx.arc(256, 320, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c99e48';
  ctx.beginPath();
  ctx.arc(256, 260, 72, Math.PI, 0);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212,175,55,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, 428, 556);
  return configureTexture(canvas, true, 1, 1, aniso);
}

function createArtBotanical(aniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = '#d6bfa9';
  ctx.beginPath();
  ctx.arc(256, 350, 140, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3e513a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(256, 560);
  ctx.quadraticCurveTo(240, 350, 275, 130);
  ctx.stroke();

  ctx.fillStyle = '#4e6346';
  for (let i = 0; i < 8; i++) {
    const y = 170 + i * 44;
    const dir = i % 2 === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(256 + dir * 12, y);
    ctx.rotate(dir * 0.55);
    ctx.beginPath();
    ctx.ellipse(dir * 38, 0, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return configureTexture(canvas, true, 1, 1, aniso);
}

export function createStudioTexturePack(maxAnisotropy = 4): StudioTexturePack {
  const boucle = createBoucleSet(maxAnisotropy);
  const velvet = createVelvetSet(maxAnisotropy);
  const leather = createLeatherSet(maxAnisotropy);
  const walnut = createWoodSet(maxAnisotropy, '#4d3729', 'rgba(28,18,12,0.32)', 'rgba(105,74,54,0.22)');
  const oak = createWoodSet(maxAnisotropy, '#c4a682', 'rgba(145,112,78,0.28)', 'rgba(220,196,162,0.25)');
  const whitewash = createWoodSet(maxAnisotropy, '#dfd8ce', 'rgba(175,165,152,0.26)', 'rgba(248,244,238,0.32)');
  const marbleLight = createMarbleSet(maxAnisotropy, '#f5f2ed', 'rgba(135,125,115,0.26)', 'rgba(196,162,92,0.28)');
  const marbleDark = createMarbleSet(maxAnisotropy, '#1b1b1e', 'rgba(225,222,216,0.24)', 'rgba(212,175,55,0.34)');
  const concrete = createConcreteSet(maxAnisotropy);
  const brick = createBrickSet(maxAnisotropy);
  const carpet = createCarpetSet(maxAnisotropy);
  const artAbstract = createArtAbstract(maxAnisotropy);
  const artGeometric = createArtGeometric(maxAnisotropy);
  const artBotanical = createArtBotanical(maxAnisotropy);

  const allSets = [boucle, velvet, leather, walnut, oak, whitewash, marbleLight, marbleDark, concrete, brick, carpet];
  const singleTex = [artAbstract, artGeometric, artBotanical];

  return {
    boucle,
    velvet,
    leather,
    walnut,
    oak,
    whitewash,
    marbleLight,
    marbleDark,
    concrete,
    brick,
    carpet,
    artAbstract,
    artGeometric,
    artBotanical,
    dispose: () => {
      allSets.forEach((s) => {
        s.map.dispose();
        s.bumpMap.dispose();
        s.roughnessMap.dispose();
      });
      singleTex.forEach((t) => t.dispose());
    },
  };
}
