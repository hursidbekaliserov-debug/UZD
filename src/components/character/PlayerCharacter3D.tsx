import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CharacterConfig } from '../../types/game';

interface PlayerCharacter3DProps {
  config: CharacterConfig;
  isWalking?: boolean;
  isSprinting?: boolean;
  isJumping?: boolean;
}

export const PlayerCharacter3D: React.FC<PlayerCharacter3DProps> = ({
  config,
  isWalking = false,
  isSprinting = false,
  isJumping = false,
}) => {
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const speedMult = isSprinting ? 13 : 8;
    const amp = isSprinting ? 0.85 : 0.55;
    const t = clock.elapsedTime * speedMult;
    const swing = isJumping ? 0.45 : isWalking ? Math.sin(t) * amp : 0;
    if (leftLegRef.current) leftLegRef.current.rotation.x = isJumping ? -0.35 : swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = isJumping ? 0.35 : -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = isJumping ? -0.9 : -swing * 0.75;
    if (rightArmRef.current) rightArmRef.current.rotation.x = isJumping ? -0.9 : swing * 0.75;
  });

  const legWidth = config.pantsType === 'joggers' ? 0.14 : config.pantsType === 'chinos' ? 0.15 : 0.16;

  return (
    <group>
      {/* Shoes & Legs */}
      <mesh ref={leftLegRef} position={[0.11, 0.42, 0]} castShadow>
        <boxGeometry args={[legWidth, 0.78, legWidth]} />
        <meshStandardMaterial color={config.pantsColor} roughness={0.8} />
        <mesh position={[0, -0.40, 0.04]} castShadow>
          <boxGeometry args={[legWidth + 0.02, 0.10, 0.24]} />
          <meshStandardMaterial color={config.shoeColor} roughness={0.5} />
        </mesh>
      </mesh>
      <mesh ref={rightLegRef} position={[-0.11, 0.42, 0]} castShadow>
        <boxGeometry args={[legWidth, 0.78, legWidth]} />
        <meshStandardMaterial color={config.pantsColor} roughness={0.8} />
        <mesh position={[0, -0.40, 0.04]} castShadow>
          <boxGeometry args={[legWidth + 0.02, 0.10, 0.24]} />
          <meshStandardMaterial color={config.shoeColor} roughness={0.5} />
        </mesh>
      </mesh>

      {/* Torso */}
      <mesh position={[0, 1.08, 0]} castShadow>
        <boxGeometry args={[0.44, 0.56, 0.24]} />
        <meshStandardMaterial color={config.topColor} roughness={0.7} />
      </mesh>

      {/* Jacket Lapels or Hoodie Hood */}
      {config.topType === 'hoodie' && (
        <mesh position={[0, 1.32, -0.11]} castShadow>
          <boxGeometry args={[0.28, 0.14, 0.14]} />
          <meshStandardMaterial color={config.topColor} roughness={0.75} />
        </mesh>
      )}
      {config.topType === 'jacket' && (
        <mesh position={[0, 1.08, 0.125]}>
          <boxGeometry args={[0.06, 0.54, 0.02]} />
          <meshStandardMaterial color="#18181b" metalness={0.5} />
        </mesh>
      )}

      {/* Arms */}
      <mesh ref={leftArmRef} position={[0.29, 1.06, 0]} castShadow>
        <boxGeometry args={[0.12, 0.52, 0.12]} />
        <meshStandardMaterial
          color={config.topType === 'tshirt' || config.topType === 'polo' ? config.skinTone : config.topColor}
          roughness={0.7}
        />
      </mesh>
      <mesh ref={rightArmRef} position={[-0.29, 1.06, 0]} castShadow>
        <boxGeometry args={[0.12, 0.52, 0.12]} />
        <meshStandardMaterial
          color={config.topType === 'tshirt' || config.topType === 'polo' ? config.skinTone : config.topColor}
          roughness={0.7}
        />
        {config.accessory === 'watch' && (
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[0.135, 0.05, 0.135]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.9} roughness={0.2} />
          </mesh>
        )}
      </mesh>

      {/* Head */}
      <group position={[0, 1.52, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.27, 0.24]} />
          <meshStandardMaterial color={config.skinTone} roughness={0.65} />
        </mesh>

        {/* Eyes */}
        <mesh position={[0.055, 0.02, 0.122]}>
          <boxGeometry args={[0.035, 0.025, 0.01]} />
          <meshStandardMaterial color="#09090b" />
        </mesh>
        <mesh position={[-0.055, 0.02, 0.122]}>
          <boxGeometry args={[0.035, 0.025, 0.01]} />
          <meshStandardMaterial color="#09090b" />
        </mesh>

        {/* Sunglasses */}
        {config.accessory === 'sunglasses' && (
          <mesh position={[0, 0.025, 0.128]}>
            <boxGeometry args={[0.22, 0.055, 0.02]} />
            <meshStandardMaterial color="#09090b" metalness={0.8} roughness={0.1} />
          </mesh>
        )}

        {/* Hair Styles */}
        {config.hairStyle !== 'buzz' && (
          <mesh position={[0, 0.145, -0.01]} castShadow>
            <boxGeometry
              args={[
                config.hairStyle === 'curly' ? 0.28 : 0.25,
                config.hairStyle === 'long' ? 0.12 : 0.08,
                config.hairStyle === 'slick_back' ? 0.27 : 0.25,
              ]}
            />
            <meshStandardMaterial color={config.hairColor} roughness={0.85} />
          </mesh>
        )}
        {config.hairStyle === 'long' && (
          <mesh position={[0, 0.02, -0.12]} castShadow>
            <boxGeometry args={[0.25, 0.24, 0.06]} />
            <meshStandardMaterial color={config.hairColor} roughness={0.85} />
          </mesh>
        )}

        {/* Cap */}
        {config.accessory === 'cap' && (
          <group position={[0, 0.14, 0.02]}>
            <mesh>
              <boxGeometry args={[0.26, 0.09, 0.26]} />
              <meshStandardMaterial color="#dc2626" roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.03, 0.15]}>
              <boxGeometry args={[0.24, 0.02, 0.12]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.6} />
            </mesh>
          </group>
        )}

        {/* Beard Styles */}
        {config.beardStyle !== 'none' && (
          <mesh position={[0, -0.08, 0.06]}>
            <boxGeometry
              args={[
                0.245,
                config.beardStyle === 'full' ? 0.14 : config.beardStyle === 'short_boxed' ? 0.09 : 0.05,
                0.14,
              ]}
            />
            <meshStandardMaterial
              color={config.hairColor}
              roughness={0.9}
              transparent={config.beardStyle === 'stubble'}
              opacity={config.beardStyle === 'stubble' ? 0.55 : 1}
            />
          </mesh>
        )}
      </group>
    </group>
  );
};

