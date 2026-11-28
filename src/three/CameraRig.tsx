import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { StationViewMode, EquipmentPartDef } from './types';
import { StationProfile } from '../config';

interface CameraRigProps {
  profile?: StationProfile;
  viewMode: StationViewMode;
  selectedPodId: string | null;
  selectedPart: EquipmentPartDef | null;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  profile,
  viewMode,
  selectedPodId,
  selectedPart,
}) => {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

  // Target camera position and lookAt target vectors
  const targetPos = useRef<THREE.Vector3>(new THREE.Vector3(0, 18, 34));
  const targetLookAt = useRef<THREE.Vector3>(new THREE.Vector3(0, 2.5, 0));

  // Only animate camera position during programmatic fly-in / transitions
  const isTransitioning = useRef<boolean>(true);

  const isOffshore = profile?.id === 'offshore_rig';
  const isHanle = profile?.id === 'hanle_observatory';

  useEffect(() => {
    isTransitioning.current = true;

    if (viewMode === 'overview') {
      if (isOffshore) {
        targetPos.current.set(0, 24, 38);
        targetLookAt.current.set(0, 8.0, 0);
      } else if (isHanle) {
        targetPos.current.set(0, 16, 32);
        targetLookAt.current.set(0, 4.0, 0);
      } else {
        targetPos.current.set(0, 18, 34);
        targetLookAt.current.set(0, 2.5, 0);
      }
    } else if (viewMode === 'pod-inside' && selectedPodId) {
      // Fly in to specific pod
      switch (selectedPodId) {
        case 'pod-pwr':
        case 'pod-m-pwr':
        case 'pod-h-pwr':
        case 'pod-s-pwr':
          if (isOffshore) {
            targetPos.current.set(-5.5, 11.5, 5.5);
            targetLookAt.current.set(-5.5, 8.5, 0);
          } else {
            targetPos.current.set(-8.8, 5.2, 5.2);
            targetLookAt.current.set(-8.8, 3.0, 0);
          }
          break;
        case 'pod-hab':
        case 'pod-m-main':
        case 'pod-h-crew':
        case 'pod-s-hab':
          if (isOffshore) {
            targetPos.current.set(5.5, 11.5, 5.5);
            targetLookAt.current.set(5.5, 8.5, 0);
          } else {
            targetPos.current.set(0, 5.5, 5.8);
            targetLookAt.current.set(0, 3.4, 0);
          }
          break;
        case 'pod-lif':
        case 'pod-m-water':
          targetPos.current.set(0, 5.0, -2.8);
          targetLookAt.current.set(0, 3.2, -7.0);
          break;
        case 'fuel-tank':
          targetPos.current.set(-14.5, 3.8, 4.8);
          targetLookAt.current.set(-14.5, 1.8, 0);
          break;
        case 'pod-com':
          targetPos.current.set(0, 8.2, 6.8);
          targetLookAt.current.set(0, 6.2, 2.8);
          break;
        case 'pod-h-dome':
        case 'pod-s-deck':
        case 'pod-lab':
          if (isHanle) {
            targetPos.current.set(0, 7.5, 6.5);
            targetLookAt.current.set(0, 4.5, 0);
          } else if (isOffshore) {
            targetPos.current.set(0, 14.0, 10.0);
            targetLookAt.current.set(0, 9.0, 0);
          } else {
            targetPos.current.set(8.8, 5.0, 5.2);
            targetLookAt.current.set(8.8, 3.0, 0);
          }
          break;
        default:
          targetPos.current.set(0, 10, 18);
          targetLookAt.current.set(0, 3, 0);
      }
    } else if (viewMode === 'part-detail' && selectedPart) {
      // Close inspection of individual part
      const [px, py, pz] = selectedPart.localPos;
      const podBase =
        selectedPart.parentPodId === 'pod-pwr'
          ? [-8.8, 3.0, 0]
          : selectedPart.parentPodId === 'pod-hab'
          ? [0, 3.4, 0]
          : selectedPart.parentPodId === 'pod-lif'
          ? [0, 3.2, -7.0]
          : selectedPart.parentPodId === 'fuel-tank'
          ? [-14.5, 1.8, 0]
          : [0, 6.2, 2.8];

      const wx = podBase[0] + px;
      const wy = podBase[1] + py;
      const wz = podBase[2] + pz;

      targetPos.current.set(wx + 0.8, wy + 0.8, wz + 2.2);
      targetLookAt.current.set(wx, wy, wz);
    }
  }, [profile?.id, viewMode, selectedPodId, selectedPart, isOffshore, isHanle]);

  useFrame((_, delta) => {
    // Only interpolate camera when an automated transition (fly-in or reset) is active
    if (isTransitioning.current) {
      camera.position.lerp(targetPos.current, 4.5 * delta);

      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt.current, 4.5 * delta);
        controlsRef.current.update();
      }

      // Check if camera has reached destination; if so, release control to user
      const posDist = camera.position.distanceTo(targetPos.current);
      const lookDist = controlsRef.current
        ? controlsRef.current.target.distanceTo(targetLookAt.current)
        : 0;

      if (posDist < 0.12 && lookDist < 0.1) {
        camera.position.copy(targetPos.current);
        if (controlsRef.current) {
          controlsRef.current.target.copy(targetLookAt.current);
          controlsRef.current.update();
        }
        isTransitioning.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.8}
      zoomSpeed={1.0}
      maxPolarAngle={Math.PI / 2 - 0.04} // Prevent clipping below ground plane
      minDistance={2.5}
      maxDistance={80}
      onStart={() => {
        // Immediately halt automated lerp when user interacts, allowing free 360-degree rotation
        isTransitioning.current = false;
      }}
    />
  );
};
