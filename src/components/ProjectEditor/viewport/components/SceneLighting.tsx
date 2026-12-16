/**
 * 物理级光照渲染组件（SceneLighting）
 * - 支持抗阴影粉刺（bias / normalBias / radius）与 2048px 柔和阴影
 * - 修复 SpotLight target 未挂载到场景图导致照射方向不生效的问题
 * - 支持 3D 灯光可视化辅助器（Light Helpers）
 */

import React, { memo, useMemo, useRef, useEffect } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { useAppSelector } from '@/store';

export interface SceneLightingProps {
  sceneNodes?: any[];
}

const SceneLighting: React.FC<SceneLightingProps> = memo(() => {
  const lightingConfig = useAppSelector((state) => state.lighting.config);
  const showLightHelper = useAppSelector(
    (state) => state.scene.sceneConfig.helpers.enabled && state.scene.sceneConfig.helpers.lightHelper
  );

  const spotTargetRef = useRef<THREE.Object3D | null>(null);
  const spotLightRef = useRef<THREE.SpotLight | null>(null);

  useEffect(() => {
    if (spotLightRef.current && spotTargetRef.current) {
      spotTargetRef.current.position.set(
        lightingConfig.spot.target.x,
        lightingConfig.spot.target.y,
        lightingConfig.spot.target.z
      );
      spotLightRef.current.target = spotTargetRef.current;
      spotLightRef.current.target.updateMatrixWorld();
    }
  }, [
    lightingConfig.spot.enabled,
    lightingConfig.spot.target.x,
    lightingConfig.spot.target.y,
    lightingConfig.spot.target.z,
  ]);

  const ambientLightElement = useMemo(() => {
    if (!lightingConfig.ambient.enabled) return null;
    return (
      <ambientLight
        key="ambient"
        color={lightingConfig.ambient.color}
        intensity={lightingConfig.ambient.intensity}
      />
    );
  }, [
    lightingConfig.ambient.enabled,
    lightingConfig.ambient.color,
    lightingConfig.ambient.intensity,
  ]);

  const directionalLightElement = useMemo(() => {
    if (!lightingConfig.directional.enabled) return null;
    const pos: [number, number, number] = [
      lightingConfig.directional.position.x,
      lightingConfig.directional.position.y,
      lightingConfig.directional.position.z,
    ];
    return (
      <group key="directional">
        <directionalLight
          color={lightingConfig.directional.color}
          intensity={lightingConfig.directional.intensity}
          position={pos}
          castShadow={lightingConfig.directional.castShadow}
          shadow-mapSize={[
            lightingConfig.directional.shadowMapSize,
            lightingConfig.directional.shadowMapSize,
          ]}
          shadow-bias={-0.00025}
          shadow-normalBias={0.035}
          shadow-radius={2.5}
          shadow-camera-near={0.5}
          shadow-camera-far={60}
          shadow-camera-left={-16}
          shadow-camera-right={16}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
        />
        {showLightHelper && (
          <group name="__light_helper_directional">
            <mesh position={pos}>
              <octahedronGeometry args={[0.32, 0]} />
              <meshBasicMaterial color={lightingConfig.directional.color} wireframe />
            </mesh>
            <Line
              points={[pos, [0, 0, 0]]}
              color={lightingConfig.directional.color}
              lineWidth={1}
              dashed
              dashSize={0.35}
              gapSize={0.2}
            />
          </group>
        )}
      </group>
    );
  }, [
    lightingConfig.directional.enabled,
    lightingConfig.directional.color,
    lightingConfig.directional.intensity,
    lightingConfig.directional.position.x,
    lightingConfig.directional.position.y,
    lightingConfig.directional.position.z,
    lightingConfig.directional.castShadow,
    lightingConfig.directional.shadowMapSize,
    showLightHelper,
  ]);

  const hemisphereLightElement = useMemo(() => {
    if (!lightingConfig.hemisphere.enabled) return null;
    return (
      <hemisphereLight
        key="hemisphere"
        color={lightingConfig.hemisphere.skyColor}
        groundColor={lightingConfig.hemisphere.groundColor}
        intensity={lightingConfig.hemisphere.intensity}
        position={[
          lightingConfig.hemisphere.position.x,
          lightingConfig.hemisphere.position.y,
          lightingConfig.hemisphere.position.z,
        ]}
      />
    );
  }, [
    lightingConfig.hemisphere.enabled,
    lightingConfig.hemisphere.skyColor,
    lightingConfig.hemisphere.groundColor,
    lightingConfig.hemisphere.intensity,
    lightingConfig.hemisphere.position.x,
    lightingConfig.hemisphere.position.y,
    lightingConfig.hemisphere.position.z,
  ]);

  const pointLightElement = useMemo(() => {
    if (!lightingConfig.point.enabled) return null;
    const pos: [number, number, number] = [
      lightingConfig.point.position.x,
      lightingConfig.point.position.y,
      lightingConfig.point.position.z,
    ];
    return (
      <group key="point">
        <pointLight
          color={lightingConfig.point.color}
          intensity={lightingConfig.point.intensity}
          position={pos}
          distance={lightingConfig.point.distance}
          decay={lightingConfig.point.decay}
          castShadow={lightingConfig.point.castShadow}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
          shadow-mapSize={[lightingConfig.point.shadowMapSize, lightingConfig.point.shadowMapSize]}
        />
        {showLightHelper && (
          <mesh position={pos} name="__light_helper_point">
            <sphereGeometry args={[0.24, 12, 12]} />
            <meshBasicMaterial color={lightingConfig.point.color} wireframe />
          </mesh>
        )}
      </group>
    );
  }, [
    lightingConfig.point.enabled,
    lightingConfig.point.color,
    lightingConfig.point.intensity,
    lightingConfig.point.position.x,
    lightingConfig.point.position.y,
    lightingConfig.point.position.z,
    lightingConfig.point.distance,
    lightingConfig.point.decay,
    lightingConfig.point.castShadow,
    lightingConfig.point.shadowMapSize,
    showLightHelper,
  ]);

  const spotPos: [number, number, number] = [
    lightingConfig.spot.position.x,
    lightingConfig.spot.position.y,
    lightingConfig.spot.position.z,
  ];
  const spotTargetPos: [number, number, number] = [
    lightingConfig.spot.target.x,
    lightingConfig.spot.target.y,
    lightingConfig.spot.target.z,
  ];

  return (
    <>
      {ambientLightElement}
      {directionalLightElement}
      {hemisphereLightElement}
      {pointLightElement}
      {lightingConfig.spot.enabled && (
        <group key="spot">
          <object3D ref={spotTargetRef} position={spotTargetPos} />
          <spotLight
            ref={spotLightRef}
            color={lightingConfig.spot.color}
            intensity={lightingConfig.spot.intensity}
            position={spotPos}
            angle={lightingConfig.spot.angle}
            penumbra={lightingConfig.spot.penumbra}
            distance={lightingConfig.spot.distance}
            decay={lightingConfig.spot.decay}
            castShadow={lightingConfig.spot.castShadow}
            shadow-bias={-0.0004}
            shadow-normalBias={0.025}
            shadow-radius={3}
            shadow-mapSize={[lightingConfig.spot.shadowMapSize, lightingConfig.spot.shadowMapSize]}
          />
          {showLightHelper && (
            <group name="__light_helper_spot">
              <mesh position={spotPos}>
                <coneGeometry args={[0.3, 0.55, 12, 1, true]} />
                <meshBasicMaterial color={lightingConfig.spot.color} wireframe />
              </mesh>
              <Line
                points={[spotPos, spotTargetPos]}
                color={lightingConfig.spot.color}
                lineWidth={1}
                dashed
                dashSize={0.3}
                gapSize={0.2}
              />
            </group>
          )}
        </group>
      )}
    </>
  );
});

SceneLighting.displayName = 'SceneLighting';

export default SceneLighting;
