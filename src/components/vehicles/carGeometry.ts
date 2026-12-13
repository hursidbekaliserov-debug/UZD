import * as THREE from 'three';

export interface CarProfileSpec {
  // Points in (z, y) from rear bumper (-L/2) to front bumper (+L/2)
  // Normalized to vehicle length L and body height H
  hoodHeightRatio: number;
  roofHeightRatio: number;
  trunkHeightRatio: number;
  noseSlope: number;
  windshieldAngle: number;
  rearGlassAngle: number;
  isFastback: boolean;
  isSUV: boolean;
  isVan: boolean;
  isHatch: boolean;
}

export function getCarProfile(vehicleId: string): CarProfileSpec {
  switch (vehicleId) {
    case 'chevrolet_malibu_2_xl':
      return {
        hoodHeightRatio: 0.56,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.66,
        noseSlope: 0.14,
        windshieldAngle: 0.55,
        rearGlassAngle: 0.68,
        isFastback: true,
        isSUV: false,
        isVan: false,
        isHatch: false,
      };
    case 'chevrolet_gentra':
    case 'chevrolet_lacetti':
    case 'chevrolet_cobalt':
    case 'chevrolet_nexia_3':
      return {
        hoodHeightRatio: 0.55,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.63,
        noseSlope: 0.10,
        windshieldAngle: 0.44,
        rearGlassAngle: 0.48,
        isFastback: false,
        isSUV: false,
        isVan: false,
        isHatch: false,
      };
    case 'kia_k5':
    case 'hyundai_sonata':
    case 'toyota_camry':
    case 'bmw_5_series':
    case 'mercedes_e_class':
      return {
        hoodHeightRatio: 0.53,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.65,
        noseSlope: 0.16,
        windshieldAngle: 0.56,
        rearGlassAngle: 0.65,
        isFastback: true,
        isSUV: false,
        isVan: false,
        isHatch: false,
      };
    case 'byd_han':
      return {
        hoodHeightRatio: 0.52,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.65,
        noseSlope: 0.18,
        windshieldAngle: 0.60,
        rearGlassAngle: 0.72,
        isFastback: true,
        isSUV: false,
        isVan: false,
        isHatch: false,
      };
    case 'byd_chazor':
    case 'byd_qin_plus':
    case 'chevrolet_onix':
      return {
        hoodHeightRatio: 0.54,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.64,
        noseSlope: 0.15,
        windshieldAngle: 0.52,
        rearGlassAngle: 0.62,
        isFastback: true,
        isSUV: false,
        isVan: false,
        isHatch: false,
      };
    case 'byd_song_plus':
    case 'byd_yuan_plus':
    case 'chevrolet_tracker':
    case 'chevrolet_equinox':
      return {
        hoodHeightRatio: 0.60,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.72,
        noseSlope: 0.12,
        windshieldAngle: 0.42,
        rearGlassAngle: 0.32,
        isFastback: false,
        isSUV: true,
        isVan: false,
        isHatch: false,
      };
    case 'chevrolet_spark':
      return {
        hoodHeightRatio: 0.56,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.74,
        noseSlope: 0.14,
        windshieldAngle: 0.45,
        rearGlassAngle: 0.22,
        isFastback: false,
        isSUV: false,
        isVan: false,
        isHatch: true,
      };
    case 'chevrolet_damas':
      return {
        hoodHeightRatio: 0.58,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.92,
        noseSlope: 0.08,
        windshieldAngle: 0.18,
        rearGlassAngle: 0.08,
        isFastback: false,
        isSUV: false,
        isVan: true,
        isHatch: false,
      };
    default:
      return {
        hoodHeightRatio: 0.55,
        roofHeightRatio: 1.0,
        trunkHeightRatio: 0.64,
        noseSlope: 0.14,
        windshieldAngle: 0.50,
        rearGlassAngle: 0.55,
        isFastback: false,
        isSUV: false,
        isVan: false,
        isHatch: false,
      };
  }
}

const lowerBodyCache = new Map<string, THREE.ExtrudeGeometry>();
const cabinCache = new Map<string, THREE.ExtrudeGeometry>();
const tireCache = new Map<string, THREE.LatheGeometry>();

/**
 * Builds a sculpted lower-body ExtrudeGeometry with real wheel arch cutouts,
 * tapered front/rear bumpers, and curved hood/beltline silhouette.
 */
export function createLowerBodyGeometry(
  L: number,
  W: number,
  lowerH: number,
  wb: number,
  wheelR: number,
  profile: CarProfileSpec
): THREE.ExtrudeGeometry {
  const key = `${L.toFixed(2)}_${W.toFixed(2)}_${lowerH.toFixed(2)}_${wb.toFixed(2)}_${wheelR.toFixed(2)}_${profile.noseSlope}`;
  const cached = lowerBodyCache.get(key);
  if (cached) return cached;
  const halfL = L * 0.5;
  const archR = wheelR * 1.18;
  const frontAxle = wb * 0.5;
  const rearAxle = -wb * 0.5;
  const sillY = 0.06;

  const shape = new THREE.Shape();
  // Start at rear bottom bumper
  shape.moveTo(-halfL + 0.08, sillY + 0.08);
  // Under-rear to rear wheel arch
  shape.lineTo(rearAxle - archR, sillY + 0.02);
  // Rear wheel arch cutout (semicircle)
  shape.absarc(rearAxle, sillY + 0.02, archR, Math.PI, 0, true);
  // Rocker sill between wheels
  shape.lineTo(frontAxle - archR, sillY);
  // Front wheel arch cutout
  shape.absarc(frontAxle, sillY + 0.02, archR, Math.PI, 0, true);
  // Front overhang to front splitter
  shape.lineTo(halfL - 0.06, sillY + 0.03);
  // Front bumper curve up to grille/nose
  shape.quadraticCurveTo(halfL + 0.04, lowerH * 0.35, halfL - 0.05, lowerH * 0.72);
  // Sculpted hood line
  const hoodEndZ = profile.isVan ? halfL * 0.72 : halfL * 0.30;
  shape.quadraticCurveTo(
    halfL * 0.68,
    lowerH * (0.88 + profile.noseSlope * 0.4),
    hoodEndZ,
    lowerH * 0.98
  );
  // Beltline across doors to rear deck
  shape.lineTo(-halfL * 0.45, lowerH * 0.98);
  // Rear trunk / tailgate deck
  const rearDeckY = profile.isSUV || profile.isHatch || profile.isVan ? lowerH * 1.04 : lowerH * 0.96;
  shape.lineTo(-halfL + 0.10, rearDeckY);
  // Rear bumper fascia down
  shape.quadraticCurveTo(-halfL - 0.04, lowerH * 0.52, -halfL + 0.08, sillY + 0.08);

  const bevel = 0.068;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: W - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 24,
  });

  // ExtrudeGeometry extrudes along +Z, and shape is in (X=length, Y=height).
  // Rotate so length is along +Z and width is centered on X=0.
  geo.translate(0, 0, -(W - bevel * 2) * 0.5);
  geo.rotateY(-Math.PI / 2);

  // Automotive surface sculpting: taper nose/tail, tuck rocker panels, crown hood/fenders
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const halfL_eff = L * 0.5;
  const halfW_eff = W * 0.5;
  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    const z = posAttr.getZ(i);

    const normZ = z / Math.max(0.1, halfL_eff); // -1 rear .. +1 front
    const normY = Math.max(0, Math.min(1, y / Math.max(0.1, lowerH)));
    const normX = Math.abs(x) / Math.max(0.1, halfW_eff);

    // Taper width slightly at front nose and rear bumper corners
    const endTaper = normZ > 0.55 ? 1 - (normZ - 0.55) * 0.16 : normZ < -0.65 ? 1 - (-normZ - 0.65) * 0.14 : 1;
    // Tuck lower rocker panels inward for realistic body-side curvature
    const rockerTuck = normY < 0.25 ? 1 - (0.25 - normY) * 0.18 : 1;
    // Subtle shoulder bulge at mid-beltline
    const shoulderBulge = normY > 0.45 && normY < 0.85 ? 1.02 : 1.0;

    x *= endTaper * rockerTuck * shoulderBulge;

    // Crown the hood and trunk slightly across X
    if (normY > 0.78 && Math.abs(normZ) > 0.35) {
      y += (1 - normX * normX) * 0.045;
    }

    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  lowerBodyCache.set(key, geo);
  return geo;
}

/**
 * Builds a sculpted upper cabin/greenhouse ExtrudeGeometry with realistic
 * A-pillar rake, curved roofline, and C-pillar/fastback slope.
 */
export function createCabinGeometry(
  L: number,
  W: number,
  lowerH: number,
  cabinH: number,
  profile: CarProfileSpec
): THREE.ExtrudeGeometry {
  const key = `${L.toFixed(2)}_${W.toFixed(2)}_${lowerH.toFixed(2)}_${cabinH.toFixed(2)}_${profile.windshieldAngle}_${profile.isFastback}_${profile.isSUV}_${profile.isVan}`;
  const cached = cabinCache.get(key);
  if (cached) return cached;
  const halfL = L * 0.5;
  const baseZFront = profile.isVan ? halfL * 0.76 : halfL * 0.34;
  const baseZRear = profile.isVan
    ? -halfL * 0.90
    : profile.isSUV || profile.isHatch
      ? -halfL * 0.86
      : -halfL * 0.76;

  const roofFrontZ = baseZFront - cabinH * (profile.isVan ? 0.25 : 0.95 * profile.windshieldAngle * 1.5);
  const roofRearZ =
    baseZRear +
    cabinH *
      (profile.isVan
        ? 0.15
        : profile.isSUV || profile.isHatch
          ? 0.45
          : profile.isFastback
            ? 1.45
            : 0.85);

  const yBase = lowerH * 0.92;
  const yTop = lowerH + cabinH;

  const shape = new THREE.Shape();
  shape.moveTo(baseZRear, yBase);
  shape.lineTo(baseZFront, yBase);
  // A-pillar windshield slope
  shape.quadraticCurveTo(
    (baseZFront + roofFrontZ) * 0.5 + 0.06,
    (yBase + yTop) * 0.5 + 0.04,
    roofFrontZ,
    yTop - 0.03
  );
  // Curved roof arch
  shape.quadraticCurveTo(
    (roofFrontZ + roofRearZ) * 0.5,
    yTop + 0.05,
    roofRearZ,
    yTop - 0.03
  );
  // C-pillar / Fastback rear glass
  shape.quadraticCurveTo(
    (roofRearZ + baseZRear) * 0.5 - 0.04,
    (yTop + yBase) * 0.5 + 0.03,
    baseZRear,
    yBase
  );

  const cabinW = W * (profile.isVan ? 0.88 : 0.78);
  const bevel = 0.055;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: cabinW - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 24,
  });

  geo.translate(0, 0, -(cabinW - bevel * 2) * 0.5);
  geo.rotateY(-Math.PI / 2);

  // Tumblehome taper: narrow the upper roof relative to the beltline for realistic greenhouse curvature
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const spanY = Math.max(0.1, yTop - yBase);
  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const tY = Math.max(0, Math.min(1, (y - yBase) / spanY));
    const tumblehome = 1 - tY * (profile.isVan ? 0.06 : 0.16);
    x *= tumblehome;
    // Slight roof crown in center
    if (tY > 0.85) {
      const normX = Math.abs(x) / Math.max(0.1, cabinW * 0.5);
      y += (1 - normX * normX) * 0.03;
    }
    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  cabinCache.set(key, geo);
  return geo;
}

/**
 * Creates a realistic curved-shoulder automotive tire LatheGeometry.
 */
export function createTireGeometry(radius: number, width: number): THREE.LatheGeometry {
  const key = `${radius.toFixed(3)}_${width.toFixed(3)}`;
  const cached = tireCache.get(key);
  if (cached) return cached;
  const halfW = width * 0.5;
  const rimR = radius * 0.65;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(rimR, -halfW * 0.88),
    new THREE.Vector2(radius * 0.86, -halfW),
    new THREE.Vector2(radius * 0.97, -halfW * 0.88),
    new THREE.Vector2(radius, -halfW * 0.55),
    new THREE.Vector2(radius, halfW * 0.55),
    new THREE.Vector2(radius * 0.97, halfW * 0.88),
    new THREE.Vector2(radius * 0.86, halfW),
    new THREE.Vector2(rimR, halfW * 0.88),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  tireCache.set(key, geo);
  return geo;
}

