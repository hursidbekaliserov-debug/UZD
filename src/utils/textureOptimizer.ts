import * as THREE from 'three';

/**
 * Downscales any Three.js texture larger than `maxSize` (default 512px) on an offscreen canvas
 * to drastically cut VRAM & fragment bandwidth on integrated GPUs (e.g. Intel Iris Xe).
 */
export function downscaleSceneTextures(root: THREE.Object3D, maxSize = 512) {
  const processed = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    for (const mat of mats) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      const texSlots = [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.emissiveMap, std.aoMap];
      for (const tex of texSlots) {
        if (!tex || processed.has(tex)) continue;
        processed.add(tex);
        const img = tex.image as { width?: number; height?: number } | undefined;
        if (!img || !img.width || !img.height) continue;
        if (img.width <= maxSize && img.height <= maxSize) continue;

        try {
          const scale = maxSize / Math.max(img.width, img.height);
          const w = Math.max(64, Math.round(img.width * scale));
          const h = Math.max(64, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
            tex.image = canvas;
            tex.generateMipmaps = false;
            tex.minFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
          }
        } catch {
          // Ignore non-drawable texture sources
        }
      }
    }
  });
}

