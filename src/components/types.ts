import type { FishResultsBatch } from '../data/fish-test-contract';

export type ModelId = 'cvision' | 'im';
export type ViewMode = 'administrator' | 'comparison' | ModelId;

export type ModelOption = {
  id: ModelId;
  name: string;
};

export type ResultRow = {
  fishId: string;
  actualSpecies: string;
  predictedSpecies: string | null;
  confidence: number | null;
  actualLength: number;
  reportedLength: number;
  lengthError: number;
  lengthUnit: string;
  isCorrect: boolean;
  hasInferenceError: boolean;
};

export type RunSummary = {
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  failRate: number;
  errorRate: number;
  errorCount: number;
  runPassed: boolean;
  runtimeSeconds: number;
};

export type RunOption = Pick<FishResultsBatch, 'run_id'>;
