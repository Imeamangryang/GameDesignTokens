export type LabMotionTier = 'full' | 'reduced' | 'off';
export type LabInputModality = 'pointer' | 'gamepad' | 'touch';
export type LabMotionScheme = 'productive' | 'expressive';

export interface PlaygroundState {
  category: string;
  query: string;
  selectedId: string;
  motionTier: LabMotionTier;
  loopsPaused: boolean;
  inputModality: LabInputModality;
  motionScheme: LabMotionScheme;
  slotCount: 6 | 12;
  loadingSkeleton: boolean;
}

export function createInitialPlaygroundState(): PlaygroundState {
  return {
    category: '',
    query: '',
    selectedId: '',
    motionTier: 'full',
    loopsPaused: false,
    inputModality: 'pointer',
    motionScheme: 'productive',
    slotCount: 6,
    loadingSkeleton: false,
  };
}

