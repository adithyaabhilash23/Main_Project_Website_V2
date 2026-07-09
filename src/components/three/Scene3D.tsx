import { Stage } from "./Stage";
import { ParticleProtagonist } from "./ParticleProtagonist";
import { CameraRig } from "./CameraRig";

/**
 * Single 3D scene. The particle protagonist is the only persistent visible
 * object — every "scene" of the film is the protagonist reshaping itself.
 * Camera & atmosphere are timeline-driven inside their own components.
 */
export function Scene3D() {
  return (
    <Stage>
      <CameraRig />
      <ParticleProtagonist count={22000} />
    </Stage>
  );
}
