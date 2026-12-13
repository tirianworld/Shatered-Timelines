import React, { useEffect, useRef } from 'react';
import type { SanctuaryBuildingId } from '../data/sanctuaryCityData';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Face3D {
  pts: Vec3[];
  color: string;
  doubleSided?: boolean;
  emissive?: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  bias?: number; // depth bias for coplanar details (windows, beams, trim)
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function addBox(
  faces: Face3D[],
  cx: number,
  by: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  color: string,
  topColor?: string,
  emissive = false,
  bias = 0
) {
  const hx = sx / 2;
  const hz = sz / 2;
  const y0 = by;
  const y1 = by + sy;

  const v000 = { x: cx - hx, y: y0, z: cz - hz };
  const v100 = { x: cx + hx, y: y0, z: cz - hz };
  const v101 = { x: cx + hx, y: y0, z: cz + hz };
  const v001 = { x: cx - hx, y: y0, z: cz + hz };

  const v010 = { x: cx - hx, y: y1, z: cz - hz };
  const v110 = { x: cx + hx, y: y1, z: cz - hz };
  const v111 = { x: cx + hx, y: y1, z: cz + hz };
  const v011 = { x: cx - hx, y: y1, z: cz + hz };

  faces.push({ pts: [v010, v011, v111, v110], color: topColor || color, emissive, bias });
  faces.push({ pts: [v001, v101, v111, v011], color, emissive, bias });
  faces.push({ pts: [v100, v000, v010, v110], color, emissive, bias });
  faces.push({ pts: [v101, v100, v110, v111], color, emissive, bias });
  faces.push({ pts: [v000, v001, v011, v010], color, emissive, bias });
}

function addGableRoof(
  faces: Face3D[],
  cx: number,
  by: number,
  cz: number,
  sx: number,
  sz: number,
  h: number,
  roofColor: string,
  gableColor: string,
  axis: 'x' | 'z' = 'z',
  ridgeTrimColor?: string
) {
  const hx = sx / 2;
  const hz = sz / 2;
  const y0 = by;
  const y1 = by + h;

  if (axis === 'z') {
    const fL = { x: cx - hx, y: y0, z: cz + hz };
    const fR = { x: cx + hx, y: y0, z: cz + hz };
    const fT = { x: cx, y: y1, z: cz + hz };
    const bL = { x: cx - hx, y: y0, z: cz - hz };
    const bR = { x: cx + hx, y: y0, z: cz - hz };
    const bT = { x: cx, y: y1, z: cz - hz };

    faces.push({ pts: [fL, fR, fT], color: gableColor });
    faces.push({ pts: [bR, bL, bT], color: gableColor });
    faces.push({ pts: [bL, fL, fT, bT], color: roofColor });
    faces.push({ pts: [fR, bR, bT, fT], color: roofColor });
    if (ridgeTrimColor) {
      addBox(faces, cx, y1 - 1.2, cz, 2.6, 2.6, sz + 1.5, ridgeTrimColor);
    }
  } else {
    const lF = { x: cx - hx, y: y0, z: cz + hz };
    const lB = { x: cx - hx, y: y0, z: cz - hz };
    const lT = { x: cx - hx, y: y1, z: cz };
    const rF = { x: cx + hx, y: y0, z: cz + hz };
    const rB = { x: cx + hx, y: y0, z: cz - hz };
    const rT = { x: cx + hx, y: y1, z: cz };

    faces.push({ pts: [lB, lF, lT], color: gableColor });
    faces.push({ pts: [rF, rB, rT], color: gableColor });
    faces.push({ pts: [lF, rF, rT, lT], color: roofColor });
    faces.push({ pts: [rB, lB, lT, rT], color: roofColor });
    if (ridgeTrimColor) {
      addBox(faces, cx, y1 - 1.2, cz, sx + 1.5, 2.6, 2.6, ridgeTrimColor);
    }
  }
}

function addCylinder(
  faces: Face3D[],
  cx: number,
  by: number,
  cz: number,
  rTop: number,
  rBot: number,
  h: number,
  segs: number,
  color: string,
  topColor?: string,
  emissive = false
) {
  const topPts: Vec3[] = [];
  const botPts: Vec3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    botPts.push({ x: cx + ca * rBot, y: by, z: cz + sa * rBot });
    topPts.push({ x: cx + ca * rTop, y: by + h, z: cz + sa * rTop });
  }
  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    faces.push({
      pts: [botPts[i], botPts[n], topPts[n], topPts[i]],
      color,
      emissive,
    });
  }
  if (rTop > 0.01) {
    faces.push({ pts: [...topPts].reverse(), color: topColor || color, emissive });
  }
}

function addCone(
  faces: Face3D[],
  cx: number,
  by: number,
  cz: number,
  r: number,
  h: number,
  segs: number,
  color: string,
  emissive = false
) {
  const apex = { x: cx, y: by + h, z: cz };
  const botPts: Vec3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    botPts.push({ x: cx + Math.cos(a) * r, y: by, z: cz + Math.sin(a) * r });
  }
  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    faces.push({
      pts: [botPts[i], botPts[n], apex],
      color,
      emissive,
      doubleSided: emissive,
    });
  }
}

function addTimberFrame(
  faces: Face3D[],
  cx: number,
  by: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  beamColor: string
) {
  // Corner posts + horizontal beams around a timber-framed wall
  const hx = sx / 2;
  const hz = sz / 2;
  const p = 2.2;
  for (const dx of [-hx + 0.6, hx - 0.6]) {
    for (const dz of [-hz + 0.6, hz - 0.6]) {
      addBox(faces, cx + dx, by, cz + dz, p, sy, p, beamColor, beamColor, false, 0.4);
    }
  }
  // Top & mid horizontal timber collars
  addBox(faces, cx, by + sy - 1.8, cz, sx + 0.6, 2.0, sz + 0.6, beamColor, beamColor, false, 0.3);
  addBox(faces, cx, by + sy * 0.48, cz, sx + 0.4, 1.6, sz + 0.4, beamColor, beamColor, false, 0.3);
}

function addLantern(faces: Face3D[], x: number, y: number, z: number) {
  addBox(faces, x, y, z, 3.0, 1.2, 3.0, '#475569');
  addBox(faces, x, y + 1.2, z, 2.4, 3.4, 2.4, '#FBBF24', '#FEF08A', true);
  addCone(faces, x, y + 4.6, z, 2.2, 1.8, 4, '#334155');
}

function addBarrel(faces: Face3D[], x: number, y: number, z: number, r = 3.4, h = 6.2) {
  addCylinder(faces, x, y, z, r * 0.92, r, h, 8, '#9A5B25', '#C27D38');
  addCylinder(faces, x, y + h * 0.22, z, r * 1.03, r * 1.03, 1.0, 8, '#475569');
  addCylinder(faces, x, y + h * 0.72, z, r * 1.01, r * 1.01, 1.0, 8, '#475569');
}

function buildModelFaces(buildingId: SanctuaryBuildingId, level: number, t: number): Face3D[] {
  const faces: Face3D[] = [];
  const wave = Math.sin(t * 4.2) * 2.2;

  if (buildingId === 'castillo') {
    // HOGUERA DEL SANTUARIO (idéntica a santuario_bldg_hoguera.jpg)
    // Plataforma circular de piedra gris cálida
    addCylinder(faces, 0, 0, 0, 44, 46, 9, 16, '#756F68', '#B8AFA3');
    // Murete almenado perimetral de bloques (dejando hueco frontal para las 2 escaleras)
    const numBlocks = 16;
    for (let i = 0; i < numBlocks; i++) {
      const a = (i / numBlocks) * Math.PI * 2;
      const bx = Math.cos(a) * 40.5;
      const bz = Math.sin(a) * 40.5;
      // Leave openings at front-left & front-right (+Z side) for stairs
      if (bz > 24 && Math.abs(bx) > 8 && Math.abs(bx) < 28) continue;
      addBox(faces, bx, 9, bz, 6.2, 3.8, 6.2, '#8F887E', '#ABA499');
    }
    // Dos escaleras frontales simétricas (+Z)
    for (let s = 0; s < 4; s++) {
      const sy = s * 2.3;
      const sz = 40 + (3 - s) * 3.2;
      addBox(faces, -16, sy, sz, 13, 2.3, 4.2, '#8B847B', '#B5ADA3');
      addBox(faces, 16, sy, sz, 13, 2.3, 4.2, '#8B847B', '#B5ADA3');
    }
    // Dos barriles y farolillo cálido en el centro frontal
    addBarrel(faces, -5.8, 0, 45.5, 3.2, 6.0);
    addBarrel(faces, 5.8, 0, 45.5, 3.2, 6.0);
    addLantern(faces, 0, 0, 46.5);
    // Anillo central de piedras del fogón + lecho de brasas
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addBox(faces, Math.cos(a) * 13.5, 9, Math.sin(a) * 13.5, 4.8, 4.2, 4.8, '#878077', '#ACA59B');
    }
    addCylinder(faces, 0, 9.2, 0, 11.2, 11.2, 1.5, 10, '#7F1D1D', '#DC2626', true);
    // Troncos cruzados
    addBox(faces, -1.5, 10.6, 0, 14, 2.5, 2.8, '#5C3418', '#784421');
    addBox(faces, 1.5, 11.2, 0, 2.8, 2.5, 14, '#4B2811', '#6D3B1A');
    addBox(faces, 0, 11.6, 1.2, 11, 2.2, 2.5, '#6D3B1A', '#854D27');
    // Llamas vivas animadas (3 capas)
    const fH = 22 + level * 2.2 + Math.sin(t * 7.2) * 2.6;
    addCone(faces, 0, 12.5, 0, 8.2, fH, 6, '#EA580C', true);
    addCone(faces, -2, 13.5, 1.5, 5.4, fH * 0.78, 5, '#F59E0B', true);
    addCone(faces, 1.5, 14.2, -1, 4.0, fH * 0.62, 5, '#FEF08A', true);
    // Chispas flotantes
    const sparkY = 34 + ((t * 14) % 14);
    addBox(faces, Math.sin(t * 3) * 3, sparkY, Math.cos(t * 3) * 2, 1.4, 1.4, 1.4, '#FEF08A', '#FEF08A', true);
    return faces;
  }

  if (buildingId === 'sede_orden') {
    // SEDE DE LA ORDEN (idéntica a santuario_bldg_order_hq.jpg)
    // Plataforma de piedra con muro perimetral bajo y escalinata frontal
    addBox(faces, 0, 0, 0, 78, 7, 74, '#7E848A', '#B5B0A4');
    // Pretil de bloques en el borde de la terraza
    addBox(faces, -37, 7, 0, 4, 4.5, 74, '#8F959B', '#B0B5BB');
    addBox(faces, 37, 7, 0, 4, 4.5, 74, '#8F959B', '#B0B5BB');
    addBox(faces, 0, 7, -35, 78, 4.5, 4, '#8F959B', '#B0B5BB');
    addBox(faces, -23, 7, 35, 32, 4.5, 4, '#8F959B', '#B0B5BB');
    addBox(faces, 23, 7, 35, 32, 4.5, 4, '#8F959B', '#B0B5BB');
    // Escalinata frontal + dos pilares con faroles
    for (let s = 0; s < 4; s++) {
      addBox(faces, 0, s * 1.8, 35.5 + (3 - s) * 2.8, 18, 1.8, 3.6, '#94A3B8', '#CBD5E1');
    }
    addLantern(faces, -10.5, 7, 37);
    addLantern(faces, 10.5, 7, 37);

    // Planta baja en piedra clara + planta alta con entramado de madera
    addBox(faces, -3, 7, -2, 46, 15, 44, '#D6CFC2', '#D6CFC2');
    addBox(faces, -3, 22, -2, 46, 15, 44, '#E7D8C3', '#E7D8C3');
    addTimberFrame(faces, -3, 22, -2, 46, 15, 44, '#6B3E1E');
    // Ala derecha en L
    addBox(faces, 22, 7, 2, 22, 13, 26, '#CEC6B8', '#CEC6B8');
    addBox(faces, 22, 20, 2, 22, 12, 26, '#DFCEB7', '#DFCEB7');
    addTimberFrame(faces, 22, 20, 2, 22, 12, 26, '#6B3E1E');

    // Puerta arqueada con herrajes dorados + estandartes azules flanqueando + escudo dorado
    addBox(faces, -3, 7, 20.5, 13, 15, 2, '#784421', '#854D27');
    addBox(faces, -3, 22, 20.5, 13, 2, 2.4, '#94A3B8');
    addBox(faces, -14.5, 13, 21, 5.5, 13, 1.2, '#1D4ED8', '#2563EB');
    addBox(faces, 8.5, 13, 21, 5.5, 13, 1.2, '#1D4ED8', '#2563EB');
    addBox(faces, -14.5, 18, 21.4, 2.5, 3, 1.2, '#FBBF24', '#FBBF24', true);
    addBox(faces, 8.5, 18, 21.4, 2.5, 3, 1.2, '#FBBF24', '#FBBF24', true);
    // Escudo dorado con espadas
    addBox(faces, -3, 25, 21, 8.5, 7.5, 1.5, '#E5A93B', '#FDE047');
    // Ventanas cálidas ámbar
    addBox(faces, -3, 39, 20.8, 6, 7, 1.2, '#FBBF24', '#FEF08A', true);
    addBox(faces, 33.4, 12, 2, 1.2, 7.5, 6, '#FBBF24', '#FEF08A', true);
    addBox(faces, 33.4, 23, 2, 1.2, 7.5, 6, '#FBBF24', '#FEF08A', true);
    addBox(faces, -26.4, 12, 2, 1.2, 7.5, 6, '#FBBF24', '#FEF08A', true);

    // Tejados pizarra azul real con bordes dorados
    addGableRoof(faces, -3, 37, -2, 52, 48, 20, '#3A5882', '#E7D8C3', 'z', '#D99B26');
    addGableRoof(faces, 22, 32, 2, 26, 30, 13, '#2F4A70', '#DFCEB7', 'x', '#D99B26');
    // Chimenea trasera izquierda
    addBox(faces, -18, 44, -14, 7, 15, 7, '#94A3B8', '#CBD5E1');
    // Torreta central con cúpula dorada y banderín azul ondeando
    addBox(faces, -3, 52, -4, 11, 10, 11, '#C4B5A0', '#E7D8C3');
    addCone(faces, -3, 62, -4, 8.5, 12, 8, '#E5A93B');
    addBox(faces, -3, 74, -4, 1.5, 13, 1.5, '#451A03');
    addBox(faces, 4 + wave * 0.35, 80, -4, 13, 6, 1.2, '#2563EB');
    return faces;
  }

  if (buildingId === 'taberna') {
    // TABERNA DE ICESPEAR (idéntica a santuario_bldg_tavern_1796823360792.jpg)
    addBox(faces, 0, 0, 0, 74, 5, 70, '#858077', '#ACA69B');
    // Cuerpo principal 2 pisos con entramado madera + estuco crema cálido
    addBox(faces, -4, 5, 0, 48, 30, 42, '#EAD2AC', '#D8BC91');
    addTimberFrame(faces, -4, 5, 0, 48, 30, 42, '#6D3B1A');
    // Anexo derecho de 1 piso
    addBox(faces, 24, 5, 3, 18, 19, 26, '#DFC49B', '#CAA978');
    addTimberFrame(faces, 24, 5, 3, 18, 19, 26, '#6D3B1A');
    // Balcón de madera a la izquierda
    addBox(faces, -30, 17, 10, 8, 2, 16, '#854D27', '#9A5B25');
    addBox(faces, -33.5, 19, 10, 1.4, 6, 16, '#6D3B1A');
    // Puerta arqueada + marco piedra + cartel colgante de jarra
    addBox(faces, -6, 5, 21.5, 11, 16, 2, '#6D3B1A', '#854D27');
    addBox(faces, -6, 21, 21.5, 13, 2.5, 2.4, '#94A3B8');
    addBox(faces, -17, 25, 24.5, 7.5, 8.5, 1.2, '#92400E', '#FDE047');
    addBox(faces, -17, 27.5, 25.2, 4, 4.5, 0.8, '#FDE047', '#FEF08A', true);
    // Ventanas ámbar
    addBox(faces, 8, 16, 21.5, 6.5, 7.5, 1.2, '#FBBF24', '#FEF08A', true);
    addBox(faces, -6, 39, 21.5, 6.5, 7.5, 1.2, '#FBBF24', '#FEF08A', true);
    addBox(faces, 33.4, 12, 3, 1.2, 7.5, 6.5, '#FBBF24', '#FEF08A', true);
    // Pila de 4 barriles de hidromiel a la izquierda + leña al frente
    addBarrel(faces, -29, 5, -4, 3.8, 7.5);
    addBarrel(faces, -29, 5, 6, 3.8, 7.5);
    addBarrel(faces, -29, 12.5, 1, 3.6, 7.2);
    addBox(faces, 10, 5, 23, 10, 4.5, 4.5, '#784421', '#9A5B25');
    // Tejado empinado azul pizarra con vigas madera + buhardilla + chimenea alta
    addGableRoof(faces, -4, 35, 0, 54, 46, 24, '#335478', '#EAD2AC', 'z', '#854D27');
    addGableRoof(faces, 24, 24, 3, 22, 30, 12, '#274260', '#DFC49B', 'x', '#854D27');
    // Chimenea derecha con humo
    addBox(faces, 14, 42, -11, 8.5, 22, 8.5, '#9CA3AF', '#D1D5DB');
    addCylinder(faces, 14 + wave * 0.4, 65 + Math.sin(t * 2.5) * 1.5, -11, 3.8, 2.4, 5, 7, '#E5E7EB');
    return faces;
  }

  if (buildingId === 'herreria') {
    // HERRERÍA DE ACERO GÉLIDO (idéntica a santuario_bldg_forge_1796823361691.jpg)
    addBox(faces, 0, 0, 0, 76, 5, 72, '#64748B', '#94A3B8');
    // Cuerpo de piedra gris
    addBox(faces, 5, 5, -5, 48, 25, 40, '#6B7280', '#9CA3AF');
    addTimberFrame(faces, 5, 5, -5, 48, 25, 40, '#5C3418');
    // Gran arco frontal de la fragua en llamas
    addBox(faces, -8, 5, 15.5, 18, 17, 3, '#29170D');
    addBox(faces, -8, 7, 16, 12, 12, 2.5, '#EA580C', '#F97316', true);
    addCone(faces, -8, 9, 16.5, 5, 9, 6, '#FEF08A', true);
    // Puerta de madera y ventana en el muro derecho
    addBox(faces, 16, 5, 15.5, 10, 16, 2, '#6D3B1A');
    addBox(faces, 29.4, 13, -5, 1.2, 7.5, 6.5, '#FBBF24', '#FEF08A', true);
    // Patio frontal: yunque sobre tocón + barril + armero con armas
    addCylinder(faces, -19, 5, 19, 4.5, 5, 6, 8, '#78350F', '#9A5B25');
    addBox(faces, -19, 11, 19, 9.5, 4.2, 5.2, '#475569', '#94A3B8');
    addBarrel(faces, -6, 5, 22, 3.6, 6.8);
    // Armero de madera a la izquierda con armas
    addBox(faces, -28, 5, -4, 4, 13, 18, '#784421', '#9A5B25');
    addBox(faces, -28, 15, -8, 1.5, 10, 2.5, '#CBD5E1');
    addBox(faces, -28, 15, 0, 1.5, 11, 2.5, '#94A3B8');
    // Sacos de carbón y leña
    addBox(faces, 14, 5, 22, 10, 4.5, 5, '#784421');
    addCylinder(faces, 25, 5, 18, 3.6, 4.2, 6.5, 7, '#57534E', '#292524');
    // Tejado de tejas terracota + buhardilla + chimenea de ladrillo humeando
    addGableRoof(faces, 5, 30, -5, 54, 46, 22, '#B8442A', '#9CA3AF', 'z', '#784421');
    addBox(faces, -13, 38, -14, 10, 22, 10, '#9A3412', '#C2410C');
    addCylinder(faces, -13 + wave * 0.35, 62 + Math.cos(t * 2.5) * 1.5, -14, 4.2, 2.5, 5, 7, '#D6D3D1');
    return faces;
  }

  if (buildingId === 'mina_minerales') {
    // MINA DE MINERALES (idéntica a santuario_bldg_mineral_mine_1796832528496.jpg)
    addBox(faces, 0, 0, 0, 76, 7, 72, '#57534E', '#78716C');
    // Macizo rocoso escalonado izquierdo/trasero con vetas de hierro, cobre y oro
    addBox(faces, -11, 7, -9, 44, 30, 38, '#78716C', '#9E968C');
    addCone(faces, -21, 37, -13, 15, 18, 6, '#8D867E');
    addBox(faces, -33.2, 18, -5, 1.5, 5, 5, '#FBBF24', '#FDE047', true);
    addBox(faces, -33.2, 11, 4, 1.5, 4.5, 5, '#EA580C');
    addBox(faces, -22, 30, 10.5, 5, 4.5, 1.5, '#CBD5E1');
    // Entrada del túnel con pórtico de madera reforzado en hierro
    addBox(faces, -6, 7, 10, 24, 21, 14, '#5C3418', '#784421');
    addBox(faces, -6, 7, 17.4, 16, 15, 2, '#1C1108');
    // Raíles metálicos y vagoneta cargada con menas de hierro, cobre, oro y carbón
    addBox(faces, -9.5, 7.2, 24, 1.8, 1, 22, '#94A3B8');
    addBox(faces, -2.5, 7.2, 24, 1.8, 1, 22, '#94A3B8');
    addBox(faces, -6, 8.4, 26, 11.5, 7, 13, '#78350F', '#451A03');
    addBox(faces, -8.5, 15.4, 25, 4, 3.5, 4, '#CBD5E1');
    addBox(faces, -3.5, 15.4, 27, 4, 4, 4, '#FBBF24');
    addBox(faces, -6, 15.4, 23, 4, 3.2, 4, '#EA580C');
    // Muelle de madera, barriles, cajas y farol ámbar
    addBox(faces, 12, 7, 25, 14, 2.2, 12, '#9A5B25', '#B45309');
    addBarrel(faces, -23, 7, 16, 3.2, 6);
    addBarrel(faces, -23, 7, 24, 3.2, 6);
    addLantern(faces, 1, 7, 32);
    // Caseta minera superior derecha con tejado pizarra y chimenea humeando
    addBox(faces, 16, 22, -4, 24, 18, 24, '#D6C4AA', '#E7D8C3');
    addTimberFrame(faces, 16, 22, -4, 24, 18, 24, '#6D3B1A');
    addBox(faces, 28.4, 27, -4, 1.2, 6.5, 6, '#FBBF24', '#FEF08A', true);
    addGableRoof(faces, 16, 40, -4, 28, 28, 13, '#475569', '#D6C4AA', 'z', '#854D27');
    addBox(faces, 22, 45, -10, 6, 14, 6, '#94A3B8');
    addCylinder(faces, 22 + wave * 0.3, 60 + Math.sin(t * 2.5) * 1.4, -10, 3.2, 2.0, 4.5, 6, '#E5E7EB');
    return faces;
  }

  if (buildingId === 'cuartel') {
    // CUARTEL DE VANGUARDIA (idéntico a santuario_bldg_barracks_1796823362999.jpg)
    addBox(faces, 0, 0, 0, 76, 4.5, 72, '#6B7F47', '#849B59');
    // Edificio principal madera oscura y vigas
    addBox(faces, 4, 4.5, 0, 48, 26, 44, '#5C4033', '#7C5846');
    addTimberFrame(faces, 4, 4.5, 0, 48, 26, 44, '#3E2723');
    // Torre almenada izquierda + mástil con bandera roja
    addBox(faces, -22, 4.5, -10, 18, 38, 18, '#94A3B8', '#CBD5E1');
    addBox(faces, -22, 42.5, -10, 20, 4, 20, '#64748B', '#94A3B8');
    addBox(faces, -22, 46.5, -10, 1.8, 16, 1.8, '#451A03');
    addBox(faces, -15 + wave * 0.35, 54.5, -10, 13, 6.5, 1.2, '#DC2626');
    // Tejado tablillas madera + gran lona roja carmesí sobre el tejado
    addGableRoof(faces, 4, 30.5, 0, 54, 48, 20, '#785A40', '#5C4033', 'z', '#451A03');
    addGableRoof(faces, 10, 31.2, 0, 24, 49, 20.6, '#B91C1C', '#B91C1C', 'z');
    // Fila de escudos en fachada frontal
    for (let i = -2; i <= 2; i++) {
      addBox(faces, 4 + i * 7.5, 22, 22.4, 4.5, 5.5, 1.2, i % 2 === 0 ? '#DC2626' : '#2563EB', '#FBBF24');
    }
    // Doble puerta + muñeco de entrenamiento en el frente
    addBox(faces, 4, 4.5, 22.4, 13, 15, 2, '#3E2723');
    addBox(faces, 28.4, 4.5, 4, 2, 15, 12, '#3E2723');
    addCylinder(faces, -18, 4.5, 18, 3.2, 3.2, 12, 6, '#D97706', '#FDE68A');
    addBox(faces, -18, 13, 18, 10, 2.2, 2.2, '#9A5B25');
    return faces;
  }

  if (buildingId === 'residencia') {
    addBox(faces, 0, 0, 0, 64, 5, 60, '#6B7F47', '#849B59');
    addBox(faces, 0, 5, 0, 44, 22, 40, '#E3C9A3', '#D4B489');
    addTimberFrame(faces, 0, 5, 0, 44, 22, 40, '#6D3B1A');
    addBox(faces, -10, 5, 20.5, 9, 14, 1.5, '#6D3B1A');
    addBox(faces, 10, 12, 20.5, 8, 8, 1.2, '#FDE047', '#FEF08A', true);
    addGableRoof(faces, 0, 27, 0, 50, 44, 18, '#B45309', '#E3C9A3', 'z');
    addGableRoof(faces, 0, 28, 0, 51, 45, 18.5, '#F8FAFC', '#E3C9A3', 'z');
    addBox(faces, 12, 34, -8, 8, 15, 8, '#78716C', '#A8A29E');
    return faces;
  }

  if (buildingId === 'almacen_oro') {
    addBox(faces, 0, 0, 0, 68, 6, 64, '#64748B', '#94A3B8');
    addBox(faces, 0, 6, 0, 48, 26, 44, '#7C3F19', '#92400E');
    addTimberFrame(faces, 0, 6, 0, 48, 26, 44, '#E5A93B');
    addCylinder(faces, 0, 12, 22.5, 9, 9, 2, 12, '#94A3B8', '#FBBF24');
    addGableRoof(faces, 0, 32, 0, 54, 48, 16, '#D97706', '#B45309', 'z', '#FDE047');
    addBox(faces, 16, 6, 25, 10, 5, 8, '#FACC15', '#FEF08A');
    return faces;
  }

  if (buildingId === 'fuente_hielo') {
    addCylinder(faces, 0, 0, 0, 34, 36, 7, 10, '#64748B', '#94A3B8');
    addCylinder(faces, 0, 7, 0, 27, 27, 2, 10, '#0284C7', '#38BDF8', true);
    addCylinder(faces, 0, 9, 0, 7, 9, 18, 8, '#CBD5E1', '#E2E8F0');
    addCylinder(faces, 0, 27, 0, 16, 12, 4, 10, '#94A3B8', '#7DD3FC');
    addCone(faces, 0, 31, 0, 7, 18 + Math.sin(t * 3) * 1.5, 6, '#22D3EE', true);
    return faces;
  }

  // estatua_dragon
  addCylinder(faces, 0, 0, 0, 28, 32, 10, 8, '#57534E', '#78716C');
  addBox(faces, 0, 10, 0, 22, 14, 22, '#94A3B8', '#CBD5E1');
  addBox(faces, 0, 24, 0, 16, 18, 14, '#E5A93B', '#FDE047');
  addCone(faces, 0, 42, 0, 10, 16, 6, '#F59E0B');
  addBox(faces, -14, 30, -2, 10, 16, 4, '#D97706');
  addBox(faces, 14, 30, -2, 10, 16, 4, '#D97706');
  return faces;
}

function renderScene3D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buildingId: SanctuaryBuildingId,
  level: number,
  rotationDeg: number,
  timeSec: number
) {
  ctx.clearRect(0, 0, w, h);

  const yaw = ((rotationDeg + 45) * Math.PI) / 180;
  const pitch = 0.56;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const scale = Math.min(w, h) / 120;
  const cx = w * 0.5;
  const cy = h * 0.72;

  const lx = -0.45;
  const ly = 0.78;
  const lz = 0.43;

  const faces = buildModelFaces(buildingId, level, timeSec);

  interface ProjectedFace {
    screenPts: { x: number; y: number }[];
    depth: number;
    fill: string;
    stroke: string;
    lineWidth: number;
  }

  const projected: ProjectedFace[] = [];

  for (const f of faces) {
    const rotPts: Vec3[] = f.pts.map((p) => ({
      x: p.x * cosY - p.z * sinY,
      y: p.y,
      z: p.x * sinY + p.z * cosY,
    }));

    const a = rotPts[0];
    const b = rotPts[1];
    const c = rotPts[2];
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const uz = b.z - a.z;
    const vx = c.x - a.x;
    const vy = c.y - a.y;
    const vz = c.z - a.z;

    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;

    const viewDot = ny * sinP + nz * cosP;
    if (!f.doubleSided && viewDot <= 0.001) continue;

    const nLen = Math.hypot(nx, ny, nz) || 1;
    const dotL = (nx * lx + ny * ly + nz * lz) / nLen;

    let lightFactor = 1.0;
    if (!f.emissive) {
      if (dotL > 0.35) lightFactor = 1.12;
      else if (dotL > -0.15) lightFactor = 0.94;
      else lightFactor = 0.74;
    }

    let depthSum = 0;
    const screenPts = rotPts.map((p) => {
      const camDepth = p.z * cosP + p.y * sinP;
      depthSum += camDepth;
      return {
        x: cx + p.x * scale,
        y: cy - (p.y * cosP - p.z * sinP) * scale,
      };
    });

    projected.push({
      screenPts,
      depth: depthSum / rotPts.length + (f.bias ?? 0),
      fill: f.emissive ? f.color : shadeHex(f.color, lightFactor),
      stroke: f.strokeColor || '#1C1108',
      lineWidth: f.strokeWidth ?? Math.max(1.1, scale * 0.8),
    });
  }

  projected.sort((a, b) => a.depth - b.depth);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const pf of projected) {
    ctx.beginPath();
    ctx.moveTo(pf.screenPts[0].x, pf.screenPts[0].y);
    for (let i = 1; i < pf.screenPts.length; i++) {
      ctx.lineTo(pf.screenPts[i].x, pf.screenPts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = pf.fill;
    ctx.fill();
    ctx.strokeStyle = pf.stroke;
    ctx.lineWidth = pf.lineWidth;
    ctx.stroke();
  }
}

export interface SanctuaryBuilding3DProps {
  buildingId: SanctuaryBuildingId;
  level?: number;
  rotationDeg?: number;
  animate?: boolean;
  size?: number;
  className?: string;
}

export const SanctuaryBuilding3D: React.FC<SanctuaryBuilding3DProps> = ({
  buildingId,
  level = 1,
  rotationDeg = 0,
  animate = true,
  size = 180,
  className = 'w-full h-full',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const start = performance.now();

    const drawFrame = (nowMs: number) => {
      const t = (nowMs - start) / 1000;
      renderScene3D(ctx, size, size, buildingId, level, rotationDeg, t);
      if (animate) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(start);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [animate, buildingId, level, rotationDeg, size]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={buildingId}
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
};
