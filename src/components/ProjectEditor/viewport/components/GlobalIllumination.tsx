/**
 * 全局间接光影与补光反弹组件（GlobalIllumination）
 * 重构：修复此前 shadowDistance=1000 导致阴影块状失真的问题，
 * 启用后提供柔和的间接反弹光（Bounce Hemisphere + 侧逆补光），显著提升暗部通透度与材质立体感
 */

import React, { useMemo, memo } from 'react';
import { useAppSelector } from '@/store';

const GlobalIllumination: React.FC = memo(() => {
  const gi = useAppSelector((state) => state.renderer.config.globalIllumination);

  const shadowMapSize = useMemo(() => {
    if (gi.shadowMapSize === '4096 * 4096') return 4096;
    if (gi.shadowMapSize === '1024 * 1024') return 1024;
    return 2048;
  }, [gi.shadowMapSize]);

  if (!gi.enabled) return null;

  const frustum = Math.max(6, Math.min(30, gi.shadowDistance || 16));
  const px = (gi.lightDirectionX || -0.6) * 10;
  const py = Math.max(2, (gi.lightDirectionY || 0.7) * 10);
  const pz = (gi.lightDirectionZ || -0.5) * 10;

  return (
    <group name="__studio_global_illumination">
      {/* 间接方向补光（带高精度抗粉刺阴影） */}
      <directionalLight
        color={gi.lightColor || '#dbeafe'}
        intensity={gi.lightIntensity ?? 1.15}
        position={[px, py, pz]}
        castShadow={gi.bounce}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={3.5}
        shadow-camera-near={0.5}
        shadow-camera-far={45}
        shadow-camera-left={-frustum}
        shadow-camera-right={frustum}
        shadow-camera-top={frustum}
        shadow-camera-bottom={-frustum}
      />

      {/* 地面二次反弹柔和补光（提亮模型底部暗面） */}
      {gi.bounce && (
        <hemisphereLight
          color={gi.lightColor || '#dbeafe'}
          groundColor="#3b4254"
          intensity={Math.max(0.25, (gi.lightIntensity ?? 1.15) * 0.45)}
        />
      )}
    </group>
  );
});

GlobalIllumination.displayName = 'GlobalIllumination';

export default GlobalIllumination;
