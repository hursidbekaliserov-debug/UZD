import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { VehicleSpec, VehicleTuning } from '../../types/game';
import { LiveInstrumentCluster, LiveTashkentGpsDisplay } from '../../utils/liveCockpitTextures';
import { telemetryRef } from '../../store/telemetry';
import { useGameStore } from '../../store/useGameStore';
import { useMediaStore } from '../../store/useMediaStore';
import { downscaleSceneTextures } from '../../utils/textureOptimizer';

interface MalibuGLBModelProps {
  spec: VehicleSpec;
  tuning: VehicleTuning;
  wheelSpinRef?: React.MutableRefObject<number>;
  steerAngleRef?: React.MutableRefObject<number>;
  headlightsOn?: boolean;
  highBeamsOn?: boolean;
  leftIndicator?: boolean;
  rightIndicator?: boolean;
  hazardLights?: boolean;
  braking?: boolean;
  reversing?: boolean;
  isYpxPolice?: boolean;
  enableSpotlights?: boolean;
  damageLevel?: number;
  dirtLevel?: number;
  isFoaming?: boolean;
}

type CornerId = 'fl' | 'fr' | 'rl' | 'rr';

interface WheelPivotEntry {
  corner: CornerId;
  pivot: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  radius: number;
  width: number;
  isLeft: boolean;
  isFront: boolean;
}

interface GLBVehicleModelProps extends MalibuGLBModelProps {
  modelUrl: string;
  clusterPos?: [number, number, number];
  gpsPos?: [number, number, number];
  disablePnevma?: boolean;
}

const gltfCache = new Map<string, THREE.Group>();
const gltfPromiseCache = new Map<string, Promise<THREE.Group>>();

const CustomAlloyRim: React.FC<{
  rimStyle: VehicleTuning['rimStyle'];
  rimColor: string;
  radius: number;
  width: number;
  isLeft: boolean;
}> = ({ rimStyle, rimColor, radius, width, isLeft }) => {
  const rimR = radius * 0.68;
  const outSign = isLeft ? 1 : -1;
  const spokeCount =
    rimStyle === 'sport_5'
      ? 5
      : rimStyle === 'mesh_bbs'
        ? 10
        : rimStyle === 'turbine_ev'
          ? 8
          : 6;

  const spokes = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < spokeCount; i++) {
      arr.push((i / spokeCount) * Math.PI * 2);
    }
    return arr;
  }, [spokeCount]);

  return (
    <group>
      {/* Outer alloy lip / barrel */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[rimR, rimR, width * 0.82, 28, 1, true]} />
        <meshStandardMaterial color={rimColor} metalness={0.9} roughness={0.14} side={THREE.DoubleSide} />
      </mesh>
      {/* Deep dish inner step */}
      {rimStyle === 'deep_dish' && (
        <mesh position={[outSign * width * 0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[rimR * 0.94, 0.018, 12, 32]} />
          <meshStandardMaterial color="#f4f4f5" metalness={0.96} roughness={0.08} />
        </mesh>
      )}
      {/* Brake rotor behind spokes */}
      <mesh position={[-outSign * width * 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[rimR * 0.72, rimR * 0.72, 0.025, 24]} />
        <meshStandardMaterial color="#71717a" metalness={0.85} roughness={0.32} />
      </mesh>
      {/* Center hub & cap */}
      <mesh position={[outSign * width * 0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[rimR * 0.24, rimR * 0.28, 0.05, 18]} />
        <meshStandardMaterial color={rimColor} metalness={0.9} roughness={0.16} />
      </mesh>
      <mesh position={[outSign * width * 0.21, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[rimR * 0.12, rimR * 0.12, 0.015, 16]} />
        <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.25} />
      </mesh>
      {/* Spokes */}
      {spokes.map((angle, idx) => (
        <group
          key={idx}
          position={[outSign * (rimStyle === 'deep_dish' ? width * 0.06 : width * 0.16), 0, 0]}
          rotation={[angle + (rimStyle === 'turbine_ev' ? 0.25 : 0), 0, 0]}
        >
          <mesh position={[0, rimR * 0.48, 0]}>
            <boxGeometry
              args={[
                0.022,
                rimR * 0.76,
                rimStyle === 'mesh_bbs' ? 0.022 : rimStyle === 'turbine_ev' ? 0.055 : 0.036,
              ]}
            />
            <meshStandardMaterial color={rimColor} metalness={0.9} roughness={0.14} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const MalibuGLBModel: React.FC<MalibuGLBModelProps> = (props) => (
  <GLBVehicleModel
    {...props}
    modelUrl="/glb/2019_chevrolet_malibu_premier.glb"
    clusterPos={[0.37, 0.94, 0.68]}
    gpsPos={[0.0, 0.94, 0.73]}
  />
);

const GLBVehicleModel: React.FC<GLBVehicleModelProps> = (props) => {
  const {
    spec,
    tuning,
    wheelSpinRef,
    steerAngleRef,
    headlightsOn = false,
    highBeamsOn = false,
    leftIndicator = false,
    rightIndicator = false,
    hazardLights = false,
    braking = false,
    isYpxPolice = false,
    enableSpotlights = false,
    dirtLevel = 0,
    isFoaming = false,
    modelUrl,
    clusterPos = [0.37, 0.94, 0.68],
    gpsPos = [0.0, 0.94, 0.73],
  } = props;

  const [gltfRoot, setGltfRoot] = useState<THREE.Group | null>(null);
  const [wheelsRoot, setWheelsRoot] = useState<THREE.Group | null>(null);
  const [wheelHubs, setWheelHubs] = useState<WheelPivotEntry[]>([]);
  const customRimRefs = useRef<Record<CornerId, THREE.Group | null>>({
    fl: null,
    fr: null,
    rl: null,
    rr: null,
  });

  const bodyGroupRef = useRef<THREE.Group>(null);
  const paintMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const glassMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const headlightMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const taillightMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const rimMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const oemRimMeshesRef = useRef<THREE.Mesh[]>([]);
  const wheelPivotsRef = useRef<WheelPivotEntry[]>([]);

  const animFL = useRef(0);
  const animFR = useRef(0);
  const animRL = useRef(0);
  const animRR = useRef(0);
  const localCamVec = useRef(new THREE.Vector3());
  const wasInsideCabinRef = useRef<boolean | null>(null);

  const trunkLidRef = useRef<THREE.Group>(null);
  const nativeBootPivotRef = useRef<THREE.Group | null>(null);
  const trunkOpenAnim = useRef(0);
  const subConesRef = useRef<THREE.Group>(null);
  const ampLedMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const clusterDisplay = useMemo(() => new LiveInstrumentCluster(), []);
  const gpsDisplay = useMemo(() => new LiveTashkentGpsDisplay(), []);

  useEffect(() => {
    return () => {
      clusterDisplay.dispose();
      gpsDisplay.dispose();
      for (const m of paintMatsRef.current) m.dispose();
      for (const g of glassMatsRef.current) g.dispose();
      for (const h of headlightMatsRef.current) h.dispose();
      for (const t of taillightMatsRef.current) t.dispose();
      for (const r of rimMatsRef.current) r.dispose();
    };
  }, [clusterDisplay, gpsDisplay]);

  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let cancelled = false;

    const loadExternal = async () => {
      try {
        let baseScene = gltfCache.get(modelUrl) || null;
        if (!baseScene) {
          let promise = gltfPromiseCache.get(modelUrl);
          if (!promise) {
            promise = (async () => {
              const loader = new GLTFLoader();
              const dracoLoader = new DRACOLoader();
              dracoLoader.setDecoderPath('/draco/');
              loader.setDRACOLoader(dracoLoader);
              const gltf = await loader.loadAsync(modelUrl);
              dracoLoader.dispose();
              downscaleSceneTextures(gltf.scene, 512);
              return gltf.scene;
            })();
            gltfPromiseCache.set(modelUrl, promise);
          }
          baseScene = await promise;
          gltfCache.set(modelUrl, baseScene);
        }

        if (cancelled || !baseScene) return;

        const clone = baseScene.clone(true);
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        box.getSize(size);
        if (size.x > size.z * 1.2) {
          clone.rotation.y = Math.PI / 2;
        }
        clone.updateMatrixWorld(true);

        const box2 = new THREE.Box3().setFromObject(clone);
        const size2 = new THREE.Vector3();
        box2.getSize(size2);

        const targetLen = spec.length || 4.92;
        const maxDim = Math.max(size2.x, size2.y, size2.z);
        const normScale = targetLen / Math.max(1e-4, maxDim);
        clone.scale.setScalar(normScale);
        clone.updateMatrixWorld(true);

        const box3 = new THREE.Box3().setFromObject(clone);
        const center3 = new THREE.Vector3();
        box3.getCenter(center3);
        clone.position.set(-center3.x, -box3.min.y, -center3.z);
        clone.updateMatrixWorld(true);

        // Auto-detect true front vs rear Z-axis orientation so every GLB faces +Z (forward)
        let frontZSum = 0;
        let frontCount = 0;
        let rearZSum = 0;
        let rearCount = 0;
        const probeBox = new THREE.Box3();
        const probeCenter = new THREE.Vector3();
        clone.traverse((obj) => {
          if (!(obj as THREE.Mesh).isMesh) return;
          const n = (obj.name || '').toLowerCase();
          const m = (Array.isArray((obj as THREE.Mesh).material)
            ? ((obj as THREE.Mesh).material as THREE.Material[])[0]?.name
            : ((obj as THREE.Mesh).material as THREE.Material | undefined)?.name || ''
          ).toLowerCase();
          const isFrontPart =
            n.includes('bumper_f') ||
            n.includes('fara') ||
            n.includes('headlight') ||
            n.includes('kapot') ||
            m.includes('faralar') ||
            m.includes('right_front_light');
          const isRearPart =
            n.includes('bumper_r') ||
            n.includes('rear_light') ||
            n.includes('arxa stop') ||
            n.includes('taillight') ||
            n.includes('trunk') ||
            m.includes('arxa_stop') ||
            m.includes('right_rear_light');
          if (isFrontPart || isRearPart) {
            probeBox.setFromObject(obj);
            probeBox.getCenter(probeCenter);
            if (isFrontPart) {
              frontZSum += probeCenter.z;
              frontCount++;
            } else {
              rearZSum += probeCenter.z;
              rearCount++;
            }
          }
        });
        const avgFrontZ = frontCount > 0 ? frontZSum / frontCount : 0;
        const avgRearZ = rearCount > 0 ? rearZSum / rearCount : 0;
        if ((frontCount > 0 && avgFrontZ < -0.1) || (rearCount > 0 && avgRearZ > 0.1)) {
          clone.rotation.y += Math.PI;
          clone.updateMatrixWorld(true);
          const box4 = new THREE.Box3().setFromObject(clone);
          const center4 = new THREE.Vector3();
          box4.getCenter(center4);
          clone.position.set(
            clone.position.x - center4.x,
            clone.position.y - box4.min.y,
            clone.position.z - center4.z
          );
          clone.updateMatrixWorld(true);
        }

        const finalBox = new THREE.Box3().setFromObject(clone);

        // Detect native boot / trunk lid node (e.g. Gentra's "boot") and attach to a top-rear hinge pivot
        let bootNode: THREE.Object3D | null = null;
        clone.traverse((obj) => {
          const n = (obj.name || '').toLowerCase();
          if (!bootNode && (n === 'boot' || n === 'trunk' || n === 'tailgate')) {
            bootNode = obj;
          }
        });
        if (bootNode) {
          const bBox = new THREE.Box3().setFromObject(bootNode);
          const bCenter = new THREE.Vector3();
          bBox.getCenter(bCenter);
          const bootPivot = new THREE.Group();
          bootPivot.position.set(bCenter.x, bBox.max.y, bBox.max.z);
          clone.add(bootPivot);
          bootPivot.attach(bootNode);
          nativeBootPivotRef.current = bootPivot;
        } else {
          nativeBootPivotRef.current = null;
        }

        const paints: THREE.MeshStandardMaterial[] = [];
        const glasses: THREE.MeshStandardMaterial[] = [];
        const heads: THREE.MeshStandardMaterial[] = [];
        const tails: THREE.MeshStandardMaterial[] = [];
        const rims: THREE.MeshStandardMaterial[] = [];
        const oemRims: THREE.Mesh[] = [];
        const glassMeshesSet = new Set<THREE.Mesh>();
        const wheelMeshesToAttach: {
          mesh: THREE.Mesh;
          corner: CornerId;
          center: THREE.Vector3;
          size: THREE.Vector3;
          isRim: boolean;
        }[] = [];

        clone.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            const name = (mesh.name || '').toLowerCase();
            const origMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
              | THREE.MeshStandardMaterial
              | undefined;
            const matName = ((origMat && origMat.name) || '').toLowerCase();

            // Identify individual wheel / rim / tyre meshes (supports Malibu & Gentra hierarchies)
            const parentName = (mesh.parent?.name || '').toLowerCase();
            const grandParentName = (mesh.parent?.parent?.name || '').toLowerCase();
            const isGentraWheelChild =
              parentName.includes('wheel_rf_dummy') ||
              grandParentName.includes('wheel_rf_dummy') ||
              name.startsWith('unnamed_unnamed');
            const isRim = name.includes('_rim_') || matName.includes('rim') || matName.includes('alloy');
            const isTyre = name.includes('tyre') || name.includes('tire') || matName.includes('tyre');
            if (isRim || isTyre || isGentraWheelChild) {
              const worldBox = new THREE.Box3().setFromObject(mesh);
              const wSize = new THREE.Vector3();
              const wCenter = new THREE.Vector3();
              worldBox.getSize(wSize);
              worldBox.getCenter(wCenter);
              if (wSize.x < 0.75 && wSize.z < 1.0 && wCenter.length() > 0.3) {
                const isFront = wCenter.z >= 0;
                const isLeft = wCenter.x >= 0;
                const corner: CornerId = isFront ? (isLeft ? 'fl' : 'fr') : isLeft ? 'rl' : 'rr';
                const inferredRim = isRim || (isGentraWheelChild && wSize.y < 0.56);
                wheelMeshesToAttach.push({ mesh, corner, center: wCenter, size: wSize, isRim: inferredRim });
              }
            }

            const isLightCover =
              matName.includes('headlight') ||
              matName.includes('taillight') ||
              matName.includes('lamp') ||
              matName.includes('lens') ||
              matName.includes('light') ||
              matName.includes('glass_norm') ||
              matName.includes('glass_light') ||
              matName.includes('faralar') ||
              matName.includes('arxa_stop') ||
              matName.includes('povorotnik') ||
              matName.includes('povo') ||
              name.includes('glass_hl') ||
              name.includes('glass_tl') ||
              name.includes('brk_ligh') ||
              name.includes('fara') ||
              name.includes('isiq') ||
              name.includes('headlight') ||
              name.includes('taillight') ||
              name.includes('lamp') ||
              name.includes('lens');

            const isCabinGlassName =
              matName === 'glass' ||
              matName.includes('glass.') ||
              matName.includes('black_glass') ||
              matName.includes('window') ||
              name.includes('windshield') ||
              name.includes('door_window') ||
              name.includes('side_window') ||
              name.includes('front_glass') ||
              name.includes('rear_glass') ||
              name.includes('glass_0') ||
              name.includes('st_glass') ||
              name.includes('st.00') ||
              name.includes('window');

            let isCabinGlass = !isLightCover && isCabinGlassName;
            if (isCabinGlass && !name.includes('windshield') && !name.includes('window') && !name.includes('st_')) {
              const gBox = new THREE.Box3().setFromObject(mesh);
              const gCenter = new THREE.Vector3();
              gBox.getCenter(gCenter);
              if (gCenter.y < 0.82) isCabinGlass = false;
            }

            if (
              matName.includes('red_glass') ||
              matName.includes('red_sq') ||
              matName.includes('taillight') ||
              matName.includes('brake') ||
              matName.includes('arxa_stop') ||
              matName.includes('right_rear_light') ||
              name.includes('taillight') ||
              name.includes('arxa stop')
            ) {
              const tMat = origMat ? origMat.clone() : new THREE.MeshStandardMaterial();
              tMat.color.set('#ef4444');
              tMat.emissive.set('#dc2626');
              tMat.emissiveIntensity = 0.5;
              mesh.material = tMat;
              tails.push(tMat);
            } else if (isCabinGlass) {
              const gMat = new THREE.MeshStandardMaterial({
                color: '#070c14',
                transparent: true,
                opacity: 0.42,
                roughness: 0.08,
                metalness: 0.25,
                depthWrite: false,
              });
              mesh.material = gMat;
              glasses.push(gMat);
              glassMeshesSet.add(mesh);
            } else if (
              matName.includes('lightemissive') ||
              matName.includes('light_sq') ||
              matName.includes('chrome_light') ||
              matName.includes('lighta') ||
              matName.includes('headlight') ||
              matName.includes('faralar') ||
              matName.includes('right_front_light') ||
              name.includes('headlight') ||
              name.includes('faralar') ||
              name.includes('isiq') ||
              name.includes('drl')
            ) {
              const hMat = origMat ? origMat.clone() : new THREE.MeshStandardMaterial();
              hMat.color.set('#f8fafc');
              hMat.emissive.set('#f8fafc');
              hMat.emissiveIntensity = 0.4;
              mesh.material = hMat;
              heads.push(hMat);
            } else if (isRim) {
              const rMat = origMat
                ? origMat.clone()
                : new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.16 });
              mesh.material = rMat;
              rims.push(rMat);
              oemRims.push(mesh);
            } else if (
              matName.includes('carpaint') ||
              matName.includes('paint') ||
              matName === 'primary' ||
              matName.includes('body') ||
              name.includes('paint_geo') ||
              name.includes('_primary_')
            ) {
              const pMat = new THREE.MeshStandardMaterial({
                color: '#08080a',
                metalness: 0.72,
                roughness: 0.24,
              });
              mesh.material = pMat;
              paints.push(pMat);
            }
          }
        });

        // Re-parent wheel meshes out of bodyGroup into grounded wheelsRoot so Pnevma never sinks tires
        const wRoot = new THREE.Group();
        const cornerMap = new Map<CornerId, WheelPivotEntry>();
        for (const item of wheelMeshesToAttach) {
          let entry = cornerMap.get(item.corner);
          if (!entry) {
            const pivot = new THREE.Group();
            pivot.position.copy(item.center);
            wRoot.add(pivot);
            entry = {
              corner: item.corner,
              pivot,
              baseX: item.center.x,
              baseY: item.center.y,
              baseZ: item.center.z,
              radius: Math.max(0.28, item.size.y * 0.5),
              width: Math.max(0.2, item.size.x),
              isLeft: item.corner === 'fl' || item.corner === 'rl',
              isFront: item.corner === 'fl' || item.corner === 'fr',
            };
            cornerMap.set(item.corner, entry);
          } else {
            entry.radius = Math.max(entry.radius, item.size.y * 0.5);
            entry.width = Math.max(entry.width, item.size.x);
          }
          entry.pivot.attach(item.mesh);
        }

        const hubs = Array.from(cornerMap.values());

        // Dynamic Trunk Lid Triangle Slicer (Strictly excludes ALL glass; rear 16.5% decklid only)
        if (!nativeBootPivotRef.current) {
          const carLen = finalBox.max.z - finalBox.min.z;
          const rearCutoffZ = finalBox.min.z + carLen * 0.165;
          const minTrunkY = 0.78;
          const maxTrunkY = 1.04;
          const maxTrunkHalfW = 0.56;
          const hingeZ = rearCutoffZ;
          let maxExtractedY = 0.96;

          const v0 = new THREE.Vector3();
          const v1 = new THREE.Vector3();
          const v2 = new THREE.Vector3();
          const n0 = new THREE.Vector3();
          const n1 = new THREE.Vector3();
          const n2 = new THREE.Vector3();
          const nMat = new THREE.Matrix3();
          const mBox = new THREE.Box3();

          const extractedMeshes: {
            pos: number[];
            norm: number[];
            uv: number[];
            mat: THREE.Material | THREE.Material[];
          }[] = [];

          const candidateMeshes: THREE.Mesh[] = [];
          clone.traverse((obj) => {
            if (!(obj as THREE.Mesh).isMesh) return;
            const mesh = obj as THREE.Mesh;
            if (glassMeshesSet.has(mesh)) return;
            const firstMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
            if (firstMat && firstMat.transparent) return;
            const n = (mesh.name || '').toLowerCase();
            const m = (firstMat?.name || '').toLowerCase();
            if (
              n.includes('glass') ||
              n.includes('window') ||
              n.includes('windshield') ||
              n.includes('defogger') ||
              n.includes('wheel') ||
              n.includes('tyre') ||
              n.includes('rim') ||
              n.includes('interior') ||
              n.includes('light') ||
              n.includes('taillight') ||
              m.includes('glass') ||
              m.includes('window') ||
              m.includes('interior') ||
              m.includes('red_sq')
            ) {
              return;
            }
            mBox.setFromObject(mesh);
            if (mBox.min.z <= rearCutoffZ && mBox.max.y >= minTrunkY) {
              candidateMeshes.push(mesh);
            }
          });

          for (const mesh of candidateMeshes) {
            const srcGeo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
            const posAttr = srcGeo.getAttribute('position');
            if (!posAttr || posAttr.count < 3) continue;
            const normAttr = srcGeo.getAttribute('normal');
            const uvAttr = srcGeo.getAttribute('uv');
            nMat.getNormalMatrix(mesh.matrixWorld);

            const bodyPos: number[] = [];
            const bodyNorm: number[] = [];
            const bodyUv: number[] = [];
            const trunkPos: number[] = [];
            const trunkNorm: number[] = [];
            const trunkUv: number[] = [];

            for (let i = 0; i + 2 < posAttr.count; i += 3) {
              v0.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
              v1.fromBufferAttribute(posAttr, i + 1).applyMatrix4(mesh.matrixWorld);
              v2.fromBufferAttribute(posAttr, i + 2).applyMatrix4(mesh.matrixWorld);
              const minY = Math.min(v0.y, v1.y, v2.y);
              const maxY = Math.max(v0.y, v1.y, v2.y);
              const maxZ = Math.max(v0.z, v1.z, v2.z);
              const maxAbsX = Math.max(Math.abs(v0.x), Math.abs(v1.x), Math.abs(v2.x));

              const inTrunk =
                maxZ <= rearCutoffZ &&
                minY >= minTrunkY &&
                maxY <= maxTrunkY &&
                maxAbsX <= maxTrunkHalfW;
              if (inTrunk) {
                maxExtractedY = Math.max(maxExtractedY, v0.y, v1.y, v2.y);
                trunkPos.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
                if (normAttr) {
                  n0.fromBufferAttribute(normAttr, i).applyMatrix3(nMat).normalize();
                  n1.fromBufferAttribute(normAttr, i + 1).applyMatrix3(nMat).normalize();
                  n2.fromBufferAttribute(normAttr, i + 2).applyMatrix3(nMat).normalize();
                  trunkNorm.push(n0.x, n0.y, n0.z, n1.x, n1.y, n1.z, n2.x, n2.y, n2.z);
                }
                if (uvAttr) {
                  trunkUv.push(
                    uvAttr.getX(i), uvAttr.getY(i),
                    uvAttr.getX(i + 1), uvAttr.getY(i + 1),
                    uvAttr.getX(i + 2), uvAttr.getY(i + 2)
                  );
                }
              } else {
                for (let k = 0; k < 3; k++) {
                  bodyPos.push(posAttr.getX(i + k), posAttr.getY(i + k), posAttr.getZ(i + k));
                  if (normAttr) bodyNorm.push(normAttr.getX(i + k), normAttr.getY(i + k), normAttr.getZ(i + k));
                  if (uvAttr) bodyUv.push(uvAttr.getX(i + k), uvAttr.getY(i + k));
                }
              }
            }

            if (trunkPos.length > 0) {
              const newBodyGeo = new THREE.BufferGeometry();
              newBodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
              if (bodyNorm.length > 0) newBodyGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bodyNorm, 3));
              if (bodyUv.length > 0) newBodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bodyUv, 2));
              mesh.geometry = newBodyGeo;
              extractedMeshes.push({ pos: trunkPos, norm: trunkNorm, uv: trunkUv, mat: mesh.material });
            }
          }

          if (extractedMeshes.length > 0) {
            const hingeY = Math.min(1.04, maxExtractedY);
            const slicedPivot = new THREE.Group();
            slicedPivot.position.set(0, hingeY, hingeZ);

            for (const em of extractedMeshes) {
              for (let j = 0; j < em.pos.length; j += 3) {
                em.pos[j + 1] -= hingeY;
                em.pos[j + 2] -= hingeZ;
              }
              const tGeo = new THREE.BufferGeometry();
              tGeo.setAttribute('position', new THREE.Float32BufferAttribute(em.pos, 3));
              if (em.norm.length > 0) tGeo.setAttribute('normal', new THREE.Float32BufferAttribute(em.norm, 3));
              if (em.uv.length > 0) tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(em.uv, 2));
              const tMesh = new THREE.Mesh(tGeo, em.mat);
              tMesh.castShadow = true;
              tMesh.receiveShadow = true;
              slicedPivot.add(tMesh);
            }

            // Inner fabric underside lining, latch striker & structural hinge arms on trunk lid
            const linerMesh = new THREE.Mesh(
              new THREE.BoxGeometry(1.02, 0.018, 0.64),
              new THREE.MeshStandardMaterial({ color: '#111216', roughness: 0.94 })
            );
            linerMesh.position.set(0, -0.04, -0.35);
            slicedPivot.add(linerMesh);

            const latchMesh = new THREE.Mesh(
              new THREE.BoxGeometry(0.09, 0.025, 0.04),
              new THREE.MeshStandardMaterial({ color: '#a1a1aa', metalness: 0.85, roughness: 0.25 })
            );
            latchMesh.position.set(0, -0.055, -0.65);
            slicedPivot.add(latchMesh);

            for (const hx of [-0.46, 0.46]) {
              const strutMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8),
                new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.8, roughness: 0.3 })
              );
              strutMesh.position.set(hx, -0.10, -0.18);
              strutMesh.rotation.x = 0.65;
              slicedPivot.add(strutMesh);
            }

            clone.updateMatrixWorld(true);
            const invClone = clone.matrixWorld.clone().invert();
            slicedPivot.applyMatrix4(invClone);
            clone.add(slicedPivot);
            nativeBootPivotRef.current = slicedPivot;
          }
        }
        paintMatsRef.current = paints;
        glassMatsRef.current = glasses;
        headlightMatsRef.current = heads;
        taillightMatsRef.current = tails;
        rimMatsRef.current = rims;
        oemRimMeshesRef.current = oemRims;
        wheelPivotsRef.current = hubs;
        setWheelHubs(hubs);
        setWheelsRoot(wRoot);
        setGltfRoot(clone);
        invalidate();
      } catch (err) {
        gltfPromiseCache.delete(modelUrl);
        console.error('[UZDRIVE] Error loading GLB model:', err);
      }
    };

    loadExternal();
    return () => {
      cancelled = true;
    };
  }, [spec.length, modelUrl, invalidate]);

  // Sync Tuning Paint, Glass Tint, Rim Style/Color & Lights dynamically
  useEffect(() => {
    if (!gltfRoot) return;
    const paintColor = isFoaming ? '#e2e8f0' : isYpxPolice ? '#f8fafc' : tuning.bodyColor;
    const dirtRough = (dirtLevel / 100) * 0.4;
    for (const m of paintMatsRef.current) {
      m.color.set(paintColor);
      m.roughness = tuning.paintFinish === 'matte' ? 0.7 : Math.min(0.85, 0.24 + dirtRough);
      m.metalness = tuning.paintFinish === 'matte' ? 0.18 : 0.72;
    }
    wasInsideCabinRef.current = null;
    const extOpacity = tuning.windowTint <= 0.05 ? 0.25 : Math.min(0.96, 0.25 + tuning.windowTint * 0.71);
    for (const g of glassMatsRef.current) {
      g.opacity = extOpacity;
      g.color.set('#04060a');
    }
    const showStockRims = tuning.rimStyle === 'stock';
    for (const rm of oemRimMeshesRef.current) {
      rm.visible = showStockRims;
    }
    for (const r of rimMatsRef.current) {
      if (
        tuning.rimColor &&
        tuning.rimColor.toLowerCase() !== '#d4d4d8' &&
        tuning.rimColor.toLowerCase() !== '#e4e4e7'
      ) {
        r.color.set(tuning.rimColor);
      } else {
        r.color.set('#ffffff');
      }
    }
    for (const h of headlightMatsRef.current) {
      h.emissiveIntensity = headlightsOn ? (highBeamsOn ? 5.5 : 3.2) : 0.35;
    }
    for (const t of taillightMatsRef.current) {
      t.emissiveIntensity = braking ? 5.2 : headlightsOn ? 2.2 : 0.45;
    }
  }, [gltfRoot, tuning, headlightsOn, highBeamsOn, braking, isYpxPolice, dirtLevel, isFoaming]);

  const clampSusp = (v: number) => Math.max(-0.11, Math.min(0.15, v));
  const targetFL = clampSusp(tuning.flSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetFR = clampSusp(tuning.frSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetRL = clampSusp(tuning.rlSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetRR = clampSusp(tuning.rrSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0);

  useFrame((state, rawDelta) => {
    if (!gltfRoot) return;
    const dt = Math.min(rawDelta, 0.05);
    const spin = wheelSpinRef ? wheelSpinRef.current : 0;
    const steer = steerAngleRef ? steerAngleRef.current : 0;

    const nowMs = performance.now();
    const cameraMode = useGameStore.getState().cameraMode;
    let isInsideCabin = telemetryRef.inVehicle && cameraMode === 'first_person';
    if (!isInsideCabin && bodyGroupRef.current) {
      localCamVec.current.copy(state.camera.position);
      bodyGroupRef.current.worldToLocal(localCamVec.current);
      const lx = localCamVec.current.x;
      const ly = localCamVec.current.y;
      const lz = localCamVec.current.z;
      if (Math.abs(lx) < 0.85 && ly > 0.65 && ly < 1.55 && lz > -0.95 && lz < 1.05) {
        isInsideCabin = true;
      }
    }

    // One-way tint: jet-black glossy from outside, crystal-clear from inside cabin
    if (wasInsideCabinRef.current !== isInsideCabin) {
      wasInsideCabinRef.current = isInsideCabin;
      for (const g of glassMatsRef.current) {
        if (isInsideCabin) {
          g.opacity = 0.12;
          g.color.set('#e2f1ff');
          g.metalness = 0.0;
          g.roughness = 0.03;
          g.side = THREE.DoubleSide;
        } else {
          g.opacity = tuning.windowTint <= 0.05 ? 0.25 : Math.min(0.96, 0.25 + tuning.windowTint * 0.71);
          g.color.set('#04060a');
          g.metalness = 0.25;
          g.roughness = 0.04;
          g.side = THREE.FrontSide;
        }
        g.needsUpdate = true;
      }
    }

    // Update live 3D Instrument Cluster & Tashkent GPS Navigation Tablet
    clusterDisplay.update(
      {
        speedKmh: telemetryRef.speedKmh,
        rpm: telemetryRef.rpm,
        gear: telemetryRef.gear,
        reversing: telemetryRef.reversing,
        leftIndicator: telemetryRef.leftIndicator,
        rightIndicator: telemetryRef.rightIndicator,
        hazardLights: telemetryRef.hazardLights,
        headlightsOn: telemetryRef.headlightsOn,
        elapsedTime: state.clock.elapsedTime,
      },
      nowMs
    );
    gpsDisplay.update(
      {
        playerX: telemetryRef.playerPos[0],
        playerZ: telemetryRef.playerPos[2],
        playerRotY: telemetryRef.playerRotY,
        district: telemetryRef.currentDistrict,
        speedLimit: telemetryRef.speedLimit,
        speedKmh: telemetryRef.speedKmh,
      },
      nowMs
    );

    const blinkOn =
      (hazardLights || leftIndicator || rightIndicator) &&
      Math.floor(state.clock.elapsedTime * 3.2) % 2 === 0;
    for (const t of taillightMatsRef.current) {
      t.emissiveIntensity = braking ? 5.2 : blinkOn ? 4.4 : headlightsOn ? 2.2 : 0.45;
    }

    const fd = Math.min(1, dt * 3.4);
    const rd = Math.min(1, dt * 2.9);
    animFL.current = THREE.MathUtils.lerp(animFL.current, targetFL, fd);
    animFR.current = THREE.MathUtils.lerp(animFR.current, targetFR, fd);
    animRL.current = THREE.MathUtils.lerp(animRL.current, targetRL, rd);
    animRR.current = THREE.MathUtils.lerp(animRR.current, targetRR, rd);

    // Kalonka & Samboofer Bass Pumping + Max-Gain Full-Car Shake
    const mediaState = useMediaStore.getState();
    const hasKalonka = Boolean(tuning.kalonkaSetup && tuning.kalonkaSetup !== 'none');
    const bassActive = hasKalonka && mediaState.isPlaying && !mediaState.muted && mediaState.bassGain > 0;
    const bassNorm = bassActive ? mediaState.bassGain / 100 : 0;
    const tElapsed = state.clock.elapsedTime;
    const beatWave = bassActive ? Math.sin(tElapsed * 26) * 0.5 + Math.sin(tElapsed * 13.8) * 0.5 : 0;

    if (subConesRef.current) {
      subConesRef.current.position.z = beatWave * bassNorm * 0.024;
    }
    if (ampLedMatRef.current) {
      ampLedMatRef.current.emissiveIntensity = bassActive ? 2.5 + Math.abs(beatWave) * bassNorm * 6 : 1.5;
    }

    // Move & tilt ONLY the car body; wheelsRoot stays grounded at Y = 0
    if (bodyGroupRef.current) {
      const avg = (animFL.current + animFR.current + animRL.current + animRR.current) * 0.25;
      const frontAvg = (animFL.current + animFR.current) * 0.5;
      const rearAvg = (animRL.current + animRR.current) * 0.5;
      const leftAvg = (animFL.current + animRL.current) * 0.5;
      const rightAvg = (animFR.current + animRR.current) * 0.5;
      const maxShake = bassActive && mediaState.bassGain >= 80 ? bassNorm : 0;
      const shakeY = maxShake > 0 ? Math.sin(tElapsed * 38) * 0.011 * maxShake : 0;
      const shakeRoll = maxShake > 0 ? Math.cos(tElapsed * 34) * 0.008 * maxShake : 0;
      const shakePitch = maxShake > 0 ? Math.sin(tElapsed * 42) * 0.006 * maxShake : 0;

      bodyGroupRef.current.position.y = avg + shakeY;
      bodyGroupRef.current.rotation.x = -Math.atan2(frontAvg - rearAvg, spec.wheelbase) + shakePitch;
      bodyGroupRef.current.rotation.z = Math.atan2(leftAvg - rightAvg, spec.trackWidth) + shakeRoll;
    }

    // Smooth Trunk ("Bagaj") Open/Close Animation (~55 deg upward + bass rattle when open at max gain)
    trunkOpenAnim.current = THREE.MathUtils.lerp(
      trunkOpenAnim.current,
      telemetryRef.trunkOpen ? 1 : 0,
      Math.min(1, dt * 5.5)
    );
    const trunkRattle =
      telemetryRef.trunkOpen && bassActive && mediaState.bassGain >= 80
        ? Math.sin(tElapsed * 44) * 0.018 * bassNorm
        : 0;
    const trunkAngle = trunkOpenAnim.current * 0.96 + trunkRattle;
    if (nativeBootPivotRef.current) {
      nativeBootPivotRef.current.rotation.x = trunkAngle;
    }
    if (trunkLidRef.current) {
      trunkLidRef.current.rotation.x = trunkAngle;
    }

    const wScale = tuning.wheelSize || 1;
    const offset = tuning.wheelOffset || 0;

    for (const hub of wheelPivotsRef.current) {
      const ySteer = hub.isFront ? steer : 0;
      const xPos = hub.baseX + (hub.isLeft ? offset : -offset);
      const yPos = hub.baseY * wScale;
      hub.pivot.rotation.set(spin, ySteer, 0, 'YXZ');
      // Strictly uniform scale prevents Gentra wheel/body shearing on rotated FBX nodes
      hub.pivot.scale.setScalar(wScale);
      hub.pivot.position.set(xPos, yPos, hub.baseZ);

      const cRim = customRimRefs.current[hub.corner];
      if (cRim) {
        cRim.rotation.set(spin, ySteer, 0, 'YXZ');
        cRim.scale.setScalar(wScale);
        cRim.position.set(xPos, yPos, hub.baseZ);
      }
    }
  });

  if (!gltfRoot || !wheelsRoot) {
    return null;
  }

  return (
    <group>
      {/* Lightweight Blob Shadow Plane under car (zero GPU shadow-map overhead) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[2.1, 5.1]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.44} depthWrite={false} />
      </mesh>
      <group ref={bodyGroupRef}>
        <primitive object={gltfRoot} />
        {/* Live 3D Instrument Cluster behind steering wheel */}
        <mesh position={clusterPos} rotation={[-0.14, Math.PI, 0]}>
          <planeGeometry args={[0.24, 0.095]} />
          <meshBasicMaterial map={clusterDisplay.texture} toneMapped={false} />
        </mesh>
        {/* Live 3D Center Infotainment Tablet (Tashkent GPS Navigation) */}
        <mesh position={gpsPos} rotation={[-0.12, Math.PI, 0]}>
          <planeGeometry args={[0.22, 0.13]} />
          <meshBasicMaterial map={gpsDisplay.texture} toneMapped={false} />
        </mesh>
        {/* Hinged Rear Trunk Lid ("Bagaj") + Dark Carpeted Trunk Bay + 3D Samboofer */}
        {!nativeBootPivotRef.current && (
          <group ref={trunkLidRef} position={[0, 1.02, -1.52]}>
            <mesh position={[0, 0.02, -0.36]} visible={trunkOpenAnim.current > 0.02 || telemetryRef.trunkOpen}>
              <boxGeometry args={[1.18, 0.035, 0.72]} />
              <meshPhysicalMaterial color={tuning.bodyColor} metalness={0.85} roughness={0.18} clearcoat={1} />
            </mesh>
          </group>
        )}
        {/* Sealed Dark Charcoal Carpeted Trunk Interior Tub + Weatherstrip Seal + Kalonka & Samboofer */}
        <group position={[0, 0.52, -1.96]} visible={telemetryRef.trunkOpen}>
          {/* Carpeted Trunk Floor */}
          <mesh position={[0, -0.10, 0]}>
            <boxGeometry args={[1.18, 0.04, 0.86]} />
            <meshStandardMaterial color="#111216" roughness={0.95} />
          </mesh>
          {/* Back-Seat Bulkhead Wall */}
          <mesh position={[0, 0.14, 0.42]}>
            <boxGeometry args={[1.18, 0.48, 0.05]} />
            <meshStandardMaterial color="#14151a" roughness={0.95} />
          </mesh>
          {/* Rear Trunk Lip Wall */}
          <mesh position={[0, 0.08, -0.42]}>
            <boxGeometry args={[1.18, 0.36, 0.05]} />
            <meshStandardMaterial color="#14151a" roughness={0.95} />
          </mesh>
          {/* Left & Right Wheel-Well Carpeted Covers */}
          <mesh position={[0.56, 0.12, 0]}>
            <boxGeometry args={[0.06, 0.44, 0.86]} />
            <meshStandardMaterial color="#14151a" roughness={0.95} />
          </mesh>
          <mesh position={[-0.56, 0.12, 0]}>
            <boxGeometry args={[0.06, 0.44, 0.86]} />
            <meshStandardMaterial color="#14151a" roughness={0.95} />
          </mesh>
          {/* Dark Weatherstrip Rubber Trim around Trunk Opening Lip */}
          <mesh position={[0, 0.34, -0.42]}>
            <boxGeometry args={[1.16, 0.025, 0.035]} />
            <meshStandardMaterial color="#09090b" roughness={0.85} />
          </mesh>
          <mesh position={[0.56, 0.34, 0]}>
            <boxGeometry args={[0.035, 0.025, 0.84]} />
            <meshStandardMaterial color="#09090b" roughness={0.85} />
          </mesh>
          <mesh position={[-0.56, 0.34, 0]}>
            <boxGeometry args={[0.035, 0.025, 0.84]} />
            <meshStandardMaterial color="#09090b" roughness={0.85} />
          </mesh>

          {/* 3D Kalonka & Samboofer Audio Enclosure */}
          {tuning.kalonkaSetup && tuning.kalonkaSetup !== 'none' && (
            <group position={[0, 0.09, 0.12]}>
              {/* Carpeted MDF Box */}
              <mesh>
                <boxGeometry args={[tuning.kalonkaSetup === 'kicker_dual15' ? 0.96 : 0.62, 0.34, 0.36]} />
                <meshStandardMaterial color="#18181b" roughness={0.92} />
              </mesh>
              {/* Monoblock Amplifier + Glowing LED Strip */}
              <mesh position={[0, 0.19, 0]}>
                <boxGeometry args={[0.42, 0.04, 0.22]} />
                <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.215, 0.07]}>
                <boxGeometry args={[0.34, 0.012, 0.025]} />
                <meshStandardMaterial ref={ampLedMatRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.5} />
              </mesh>

              {/* Animated Subwoofer Cones with Circular Blue/Cyan LED Accent Glow */}
              <group ref={subConesRef}>
                {(tuning.kalonkaSetup === 'kicker_dual15' ? [-0.25, 0.25] : [0]).map((sx, idx) => (
                  <group key={`sub-${idx}`} position={[sx, 0, -0.185]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.145, 0.145, 0.03, 24]} />
                      <meshStandardMaterial color="#09090b" roughness={0.45} metalness={0.25} />
                    </mesh>
                    <mesh position={[0, 0, -0.016]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.14, 0.016, 10, 24]} />
                      <meshStandardMaterial color="#06b6d4" emissive="#00d8ff" emissiveIntensity={2.2} />
                    </mesh>
                  </group>
                ))}
              </group>

              {/* Two Oval Component Speakers + Neat Power/RCA Wiring */}
              {[-0.28, 0.28].map((kx, idx) => (
                <group key={`kal-${idx}`} position={[kx, 0.19, -0.06]} rotation={[-0.25, 0, 0]}>
                  <mesh scale={[1.35, 1, 0.9]}>
                    <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
                    <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.3} />
                  </mesh>
                  <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.35, 0.9, 1]}>
                    <torusGeometry args={[0.05, 0.008, 8, 16]} />
                    <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.6} />
                  </mesh>
                </group>
              ))}
              {/* Neat Power & RCA Amplifier Wiring */}
              <mesh position={[-0.14, 0.18, 0.14]} rotation={[0, 0.3, Math.PI / 2]}>
                <cylinderGeometry args={[0.008, 0.008, 0.28, 8]} />
                <meshStandardMaterial color="#ef4444" roughness={0.4} />
              </mesh>
              <mesh position={[0.14, 0.18, 0.14]} rotation={[0, -0.3, Math.PI / 2]}>
                <cylinderGeometry args={[0.007, 0.007, 0.28, 8]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.4} />
              </mesh>
            </group>
          )}
        </group>
        {enableSpotlights && headlightsOn && (
          <>
            <pointLight
              position={[0, 0.72, 4.5]}
              intensity={highBeamsOn ? 24 : 12}
              distance={highBeamsOn ? 45 : 28}
              color="#f8fafc"
            />
            <pointLight
              position={[0, 0.55, 12]}
              intensity={highBeamsOn ? 32 : 14}
              distance={highBeamsOn ? 65 : 35}
              color="#f8fafc"
            />
          </>
        )}
      </group>

      {/* Grounded wheels & custom aftermarket rims (never sink below Y = 0) */}
      <primitive object={wheelsRoot} />
      {tuning.rimStyle !== 'stock' &&
        wheelHubs.map((hub) => (
          <group
            key={hub.corner}
            ref={(el) => {
              customRimRefs.current[hub.corner] = el;
            }}
            position={[hub.baseX, hub.baseY, hub.baseZ]}
          >
            <CustomAlloyRim
              rimStyle={tuning.rimStyle}
              rimColor={tuning.rimColor || '#e4e4e7'}
              radius={hub.radius}
              width={hub.width}
              isLeft={hub.isLeft}
            />
          </group>
        ))}
    </group>
  );
};
