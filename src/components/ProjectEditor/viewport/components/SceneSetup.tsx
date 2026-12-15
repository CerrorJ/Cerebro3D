/**
 * 场景设置组件 - 集成背景、阴影与内置程序化 HDRI / IBL 环境贴图预设
 */

import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useThreeScene } from '@/hooks/three';
import { getProceduralHdriTexture, type HdriPresetId } from '@/services/hdriPresets';

export interface SceneSetupProps {
  backgroundColor: string;
  enableFog: boolean;
  fogNear: number;
  fogFar: number;
  backgroundConfig?: {
    type: 'color' | 'texture' | 'skybox';
    color?: string;
    texture?: string;
    skybox?: string;
  };
  environmentConfig?: {
    type: 'none' | 'equirect' | 'cube' | 'preset';
    preset?: HdriPresetId;
    map?: string;
    intensity: number;
  };
}

const SceneSetup: React.FC<SceneSetupProps> = ({
  backgroundColor,
  enableFog,
  fogNear,
  fogFar,
  backgroundConfig,
  environmentConfig,
}) => {
  const { gl, scene } = useThree();

  const { setBackgroundColor, setBackground, setEnvironmentMap, enableShadows } = useThreeScene({
    backgroundColor,
    enableShadows: true,
    fog: enableFog
      ? {
          color: '#cccccc',
          near: fogNear,
          far: fogFar,
        }
      : undefined,
  });

  useEffect(() => {
    if (backgroundConfig) {
      switch (backgroundConfig.type) {
        case 'color':
          if (backgroundConfig.color) {
            setBackground('color', backgroundConfig.color);
          } else {
            setBackgroundColor(backgroundColor);
          }
          break;
        case 'texture':
          if (backgroundConfig.texture) {
            setBackground('texture', backgroundConfig.texture);
          } else {
            setBackgroundColor(backgroundColor);
          }
          break;
        case 'skybox':
          if (backgroundConfig.skybox) {
            setBackground('skybox', backgroundConfig.skybox);
          } else {
            setBackgroundColor(backgroundColor);
          }
          break;
        default:
          setBackgroundColor(backgroundColor);
      }
    } else {
      setBackgroundColor(backgroundColor);
    }

    if (environmentConfig) {
      if (environmentConfig.type === 'preset') {
        const presetId = environmentConfig.preset || 'studio-soft';
        const envTex = getProceduralHdriTexture(gl, presetId);
        scene.environment = envTex;
        const intensity = environmentConfig.intensity ?? 1;
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m: any) => {
              if ('envMapIntensity' in m) {
                m.envMapIntensity = intensity;
                m.needsUpdate = true;
              }
            });
          }
        });
      } else {
        setEnvironmentMap(
          environmentConfig.type,
          environmentConfig.map,
          environmentConfig.intensity
        );
      }
    }

    enableShadows();
  }, [
    gl,
    scene,
    backgroundColor,
    backgroundConfig,
    environmentConfig,
    setBackgroundColor,
    setBackground,
    setEnvironmentMap,
    enableShadows,
  ]);

  return null;
};

export default SceneSetup;
