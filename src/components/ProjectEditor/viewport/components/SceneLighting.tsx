/**
 * 光照设置组件 - 使用 Redux 配置，并支持 3D 灯光可视化辅助器（Light Helpers）
 */

import React, { memo, useMemo } from 'react';
import { Line } from '@react-three/drei';
import { useAppSelector } from '@/store';

export interface SceneLightingProps {
  sceneNodes?: any[];
}

const SceneLighting: React.FC<SceneLightingProps> = memo(() => {
  const lightingConfig = useAppSelector((state) => state.lighting.config);
  const showLightHelper = useAppSelector(
    (state) => state.scene.sceneConfig.helpers.enabled && state.scene.sceneConfig.helpers.lightHelper
  );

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
          shadow-camera-far={50}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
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

  const spotLightElement = useMemo(() => {
    if (!lightingConfig.spot.enabled) return null;
    const pos: [number, number, number] = [
      lightingConfig.spot.position.x,
      lightingConfig.spot.position.y,
      lightingConfig.spot.position.z,
    ];
    const target: [number, number, number] = [
      lightingConfig.spot.target.x,
      lightingConfig.spot.target.y,
      lightingConfig.spot.target.z,
    ];
    return (
      <group key="spot">
        <spotLight
          color={lightingConfig.spot.color}
          intensity={lightingConfig.spot.intensity}
          position={pos}
          target-position={target}
          angle={lightingConfig.spot.angle}
          penumbra={lightingConfig.spot.penumbra}
          distance={lightingConfig.spot.distance}
          decay={lightingConfig.spot.decay}
          castShadow={lightingConfig.spot.castShadow}
          shadow-mapSize={[lightingConfig.spot.shadowMapSize, lightingConfig.spot.shadowMapSize]}
        />
        {showLightHelper && (
          <group name="__light_helper_spot">
            <mesh position={pos}>
              <coneGeometry args={[0.26, 0.45, 12]} />
              <meshBasicMaterial color={lightingConfig.spot.color} wireframe />
            </mesh>
            <Line points={[pos, target]} color={lightingConfig.spot.color} lineWidth={1} />
          </group>
        )}
      </group>
    );
  }, [
    lightingConfig.spot.enabled,
    lightingConfig.spot.color,
    lightingConfig.spot.intensity,
    lightingConfig.spot.position.x,
    lightingConfig.spot.position.y,
    lightingConfig.spot.position.z,
    lightingConfig.spot.target.x,
    lightingConfig.spot.target.y,
    lightingConfig.spot.target.z,
    lightingConfig.spot.angle,
    lightingConfig.spot.penumbra,
    lightingConfig.spot.distance,
    lightingConfig.spot.decay,
    lightingConfig.spot.castShadow,
    lightingConfig.spot.shadowMapSize,
    showLightHelper,
  ]);

  return (
    <>
      {ambientLightElement}
      {directionalLightElement}
      {hemisphereLightElement}
      {pointLightElement}
      {spotLightElement}
    </>
  );
});

SceneLighting.displayName = 'SceneLighting';

export default SceneLighting;
