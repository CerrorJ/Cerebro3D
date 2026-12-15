/**
 * 相机管理组件 - 支持六视图、聚焦选中对象、模板相机位姿设置与快捷键（解决 H 键与隐藏快捷键冲突）
 */

import React, { useEffect, useImperativeHandle, useCallback } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3, Box3, PerspectiveCamera, OrthographicCamera, type Object3D } from 'three';
import { useCameraControl } from '@/hooks/three';
import type { CameraControlRef } from '../types/viewportScene.types';
import type { ViewType } from '../types/Canvas3D.types';
import type { CameraConfiguration } from '@/components/ProjectEditor/rightPanels/types/CameraConfig.types';

export interface CameraManagerProps {
  cameraControlRef?: React.MutableRefObject<CameraControlRef | null>;
  onViewChange?: React.Dispatch<React.SetStateAction<ViewType>>;
  cameraConfig?: CameraConfiguration;
  orbitControlsRef?: React.MutableRefObject<any>;
}

const CameraManager: React.FC<CameraManagerProps> = ({
  cameraControlRef,
  onViewChange,
  cameraConfig,
  orbitControlsRef,
}) => {
  const { camera, size, set } = useThree();

  const {
    resetCamera,
    setView,
    zoomToFit,
    zoomToFitAll,
    getCurrentView,
    setPosition,
    setTarget,
  } = useCameraControl({
    autoRotate: false,
    enableZoom: true,
    enablePan: true,
    animationDuration: 600,
  });

  const focusObject = useCallback(
    (object: Object3D) => {
      const box = new Box3().setFromObject(object);
      if (box.isEmpty()) {
        zoomToFitAll();
        return;
      }
      zoomToFit(box);
      const center = box.getCenter(new Vector3());
      if (orbitControlsRef?.current) {
        orbitControlsRef.current.target.copy(center);
        orbitControlsRef.current.update();
      }
    },
    [zoomToFit, zoomToFitAll, orbitControlsRef]
  );

  const setCameraPose = useCallback(
    (
      position: { x: number; y: number; z: number },
      target: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }
    ) => {
      const posVec = new Vector3(position.x, position.y, position.z);
      const targetVec = new Vector3(target.x, target.y, target.z);
      setPosition(posVec);
      setTarget(targetVec);
      if (orbitControlsRef?.current) {
        orbitControlsRef.current.target.copy(targetVec);
        orbitControlsRef.current.update();
      }
    },
    [setPosition, setTarget, orbitControlsRef]
  );

  useImperativeHandle(
    cameraControlRef,
    () => ({
      resetCamera,
      setView,
      zoomToFitAll,
      focusObject,
      setCameraPose,
    }),
    [resetCamera, setView, zoomToFitAll, focusObject, setCameraPose]
  );

  useEffect(() => {
    if (cameraConfig) {
      let newCamera: PerspectiveCamera | OrthographicCamera;

      if (cameraConfig.type === 'orthographic') {
        const aspect = size.width / size.height;
        const frustumSize = 10;
        newCamera = new OrthographicCamera(
          (-frustumSize * aspect) / 2,
          (frustumSize * aspect) / 2,
          frustumSize / 2,
          -frustumSize / 2,
          cameraConfig.orthographic.near,
          cameraConfig.orthographic.far
        );
        newCamera.zoom = cameraConfig.orthographic.zoom;
      } else {
        newCamera = new PerspectiveCamera(
          cameraConfig.perspective.fov,
          size.width / size.height,
          cameraConfig.perspective.near,
          cameraConfig.perspective.far
        );
      }

      newCamera.position.set(
        cameraConfig.transform.position.x,
        cameraConfig.transform.position.y,
        cameraConfig.transform.position.z
      );
      newCamera.lookAt(
        cameraConfig.transform.target.x,
        cameraConfig.transform.target.y,
        cameraConfig.transform.target.z
      );
      newCamera.updateProjectionMatrix();

      if (camera.type !== newCamera.type) {
        set({ camera: newCamera });
      }
    }
  }, [cameraConfig?.type, size, set]);

  useEffect(() => {
    if (!cameraConfig) return;

    if (cameraConfig.type === 'perspective' && camera instanceof PerspectiveCamera) {
      camera.fov = cameraConfig.perspective.fov;
      camera.aspect = size.width / Math.max(1, size.height);
      camera.near = cameraConfig.perspective.near;
      camera.far = cameraConfig.perspective.far;
      camera.updateProjectionMatrix();
    } else if (cameraConfig.type === 'orthographic' && camera instanceof OrthographicCamera) {
      const aspect = size.width / Math.max(1, size.height);
      const frustumSize = 10;
      camera.left = (-frustumSize * aspect) / 2;
      camera.right = (frustumSize * aspect) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.near = cameraConfig.orthographic.near;
      camera.far = cameraConfig.orthographic.far;
      camera.zoom = cameraConfig.orthographic.zoom;
      camera.updateProjectionMatrix();
    }
  }, [cameraConfig, camera, size]);

  useEffect(() => {
    const currentView = getCurrentView();
    if (onViewChange && currentView) {
      onViewChange(currentView);
    }
  }, [getCurrentView, onViewChange]);

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;

      switch (event.key.toLowerCase()) {
        case 'home':
          event.preventDefault();
          resetCamera();
          break;
        case '1':
          event.preventDefault();
          setView('front');
          break;
        case '3':
          event.preventDefault();
          setView('right');
          break;
        case '7':
          event.preventDefault();
          setView('top');
          break;
        case '0':
          event.preventDefault();
          setView('perspective');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [resetCamera, setView]);

  return null;
};

export default CameraManager;
