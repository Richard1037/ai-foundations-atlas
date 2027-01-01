import type { MasteryCriteria, TransferExercise } from '../../types/curriculum';

export interface StageZhOverlay {
  title: string;
  duration: string;
  summary: string;
}

export interface ConceptZhOverlay {
  term: string;
  oneLiner: string;
  explanation: string;
  whyItMatters: string;
}

export interface ResourceZhOverlay {
  title?: string;
  duration?: string;
  why: string;
  exactLocation: string;
  quote?: string;
  sourceLabel?: string;
  figureCaption?: string;
  provenanceNote?: string;
}

export interface CodeExerciseZhOverlay {
  title: string;
  goal: string;
  problemStatement: string[];
  paramDescriptions: Record<string, string>; // keyed by param.name
  returns: string;
  requirements: string[];
  edgeCases: string[];
  researchExtension: string;
}

export interface ModuleZhOverlay {
  title: string;
  subtitle: string;
  estimatedTime: string;
  keyQuestions: string[];
  justInTimeMath: string[];
  concepts: Record<string, ConceptZhOverlay>; // keyed by concept.id
  resources: Record<string, ResourceZhOverlay>; // keyed by resource.id
  codeExercise?: CodeExerciseZhOverlay;
  masteryCriteria: MasteryCriteria;
  transferExercise: TransferExercise;
  plannedLab?: string;
}

export interface LabPromptZhOverlay {
  labTitle: string;
  provenanceNote: string;
  predictQuestion: string;
  predictOptions: string[];
  canonicalCheck: string;
}

export type StageOverlayMap = Record<string, StageZhOverlay>;
export type ModuleOverlayMap = Record<string, ModuleZhOverlay>;
export type LabPromptOverlayMap = Record<string, LabPromptZhOverlay>;
