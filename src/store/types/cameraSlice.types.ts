import { CameraConfiguration } from "@/components/ProjectEditor/rightPanels/types/CameraConfig.types";

export interface CameraState {
  config: CameraConfiguration;
  activePreset: string | null;
  isDirty: boolean;
}