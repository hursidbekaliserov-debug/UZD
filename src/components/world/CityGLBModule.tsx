import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { telemetryRef } from '../../store/telemetry';
import { downscaleSceneTextures } from '../../utils/textureOptimizer';

const cityGltfCache = new Map<string, THREE.Group>();
const cityPromiseCache = new Map<string, Promise<THREE.Group>>();

export const CITY_GLB_SCALE_MULTIPLIER: Record<string, number> = {
  '/glb/gas_station_props.glb': 1.0,
  '/glb/bus_stop.glb': 1.0,
  '/glb/city_pack_7.glb': 1.0,
};

interface CityGLBModuleProps {
  url: string;
  targetSize: number;
  minHeight?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  cullDistance?: number;
}

export const CityGLBModule: React.FC<CityGLBModuleProps> = ({
  url,
  targetSize,
  minHeight,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  cullDistance = 180,
}) => {
  const [root, setRoot] = useState<THREE.Group | null>(null);
  const groupRef = useRef<THREE.Group>(null);
  const cullTimerRef = useRef(0);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        let base = cityGltfCache.get(url) || null;
        if (!base) {
          let promise = cityPromiseCache.get(url);
          if (!promise) {
            promise = (async () => {
              const loader = new GLTFLoader();
              const dracoLoader = new DRACOLoader();
              dracoLoader.setDecoderPath('/draco/');
              loader.setDRACOLoader(dracoLoader);
              const gltf = await loader.loadAsync(url);
              dracoLoader.dispose();
              downscaleSceneTextures(gltf.scene, 512);
              return gltf.scene;
            })();
            cityPromiseCache.set(url, promise);
          }
          base = await promise;
          cityGltfCache.set(url, base);
        }

        if (cancelled || !base) return;

        const clone = base.clone(true);
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxHoriz = Math.max(0.01, size.x, size.z);
        const mult = CITY_GLB_SCALE_MULTIPLIER[url] ?? 1.0;
        const heightScale = minHeight ? minHeight / Math.max(0.01, size.y) : 0;
        const normScale = Math.max(targetSize / maxHoriz, heightScale) * mult;
        clone.scale.setScalar(normScale);
        clone.updateMatrixWorld(true);

        const box2 = new THREE.Box3().setFromObject(clone);
        const center2 = new THREE.Vector3();
        box2.getCenter(center2);
        clone.position.set(-center2.x, -box2.min.y, -center2.z);
        clone.updateMatrixWorld(true);

        // Convert heavy physical materials to lightweight StandardMaterial & disable shadows
        clone.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.castShadow = false;
            m.receiveShadow = false;
            const orig = Array.isArray(m.material) ? m.material[0] : m.material;
            if (orig && (orig as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
              const phys = orig as THREE.MeshPhysicalMaterial;
              m.material = new THREE.MeshStandardMaterial({
                color: phys.color,
                map: phys.map,
                roughness: Math.max(0.25, phys.roughness),
                metalness: Math.min(0.7, phys.metalness),
                transparent: phys.transparent,
                opacity: phys.opacity,
              });
            }
          }
        });

        setRoot(clone);
        invalidate();
      } catch (err) {
        cityPromiseCache.delete(url);
        console.error(`[UZDRIVE] Failed to load city GLB ${url}:`, err);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [url, targetSize, minHeight, invalidate]);

  // Lightweight distance culling (>180m hidden) checked ~4 times/sec with zero allocations
  useFrame((_, dt) => {
    if (!groupRef.current) return;
    cullTimerRef.current += dt;
    if (cullTimerRef.current < 0.25) return;
    cullTimerRef.current = 0;
    const dx = telemetryRef.playerPos[0] - position[0];
    const dz = telemetryRef.playerPos[2] - position[2];
    groupRef.current.visible = dx * dx + dz * dz <= cullDistance * cullDistance;
  });

  if (!root) return null;

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <primitive object={root} />
    </group>
  );
};
