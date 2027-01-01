export type Locale = 'en' | 'zh';

export type StageId = 'stage-0' | 'stage-1' | 'stage-2' | 'stage-3' | 'stage-4';

export type ResourceKind = 'video' | 'book' | 'paper' | 'interactive';

export interface StageMeta {
  id: StageId;
  order: number;
  title: string;
  duration: string;
  summary: string;
  status: 'live' | 'skeleton';
}

export interface ConceptExplainer {
  id: string;
  term: string;
  oneLiner: string;
  explanation: string;
  whyItMatters: string;
  zhTerm?: string;
  zhNote?: string;
}

export interface ExternalResource {
  id: string;
  kind: ResourceKind;
  title: string;
  author: string;
  duration: string;
  url: string;
  why: string;
  exactLocation: string;
  videoEmbed?: {
    youtubeId: string;
    startSeconds: number;
    endSeconds?: number;
  };
  excerpt?: {
    quote: string;
    sourceLabel: string;
    figureId?: string;
    figureCaption?: string;
    screenshotPath?: string;
    provenance?: 'computed' | 'schematic' | 'paper';
    provenanceNote?: string;
  };
}

export interface CodeParamSpec {
  name: string;
  type: string;
  description: string;
}

export interface CodeExercise {
  id: string;
  title: string;
  goal: string;
  estimatedMinutes: number;
  difficulty: 'Foundational' | 'Intermediate';
  problemStatement: string[];
  mathSpec: string[];
  functionSpec: {
    signature: string;
    parameters: CodeParamSpec[];
    returns: string;
  };
  requirements: string[];
  edgeCases: string[];
  starterCode: string;
  sampleIO: {
    input: string;
    expectedOutput: string;
  };
  assertions: string;
  referenceSolution: string;
  researchExtension: string;
}

export interface MasteryCriteria {
  explain: string;
  implement: string;
  verify: string;
}

export interface TransferExercise {
  title: string;
  prompt: string;
  hints: string[];
  verificationChecklist: string[];
  referenceOutline: string;
}

export interface ModuleMeta {
  id: string;
  stageId: StageId;
  order: string;
  slug: string;
  title: string;
  subtitle: string;
  estimatedTime: string;
  status: 'live' | 'skeleton';
  prerequisites?: string[];
  optionalFrontier?: boolean;
  masteryCriteria: MasteryCriteria;
  transferExercise: TransferExercise;
  keyQuestions: string[];
  keyConcepts: ConceptExplainer[];
  justInTimeMath: string[];
  resources: ExternalResource[];
  codeExercise?: CodeExercise;
  plannedLab?: string;
}

export type ReproStatus = 'not-started' | 'in-progress' | 'reproduced' | 'partial' | 'failed';

export interface ResearchLogEntry {
  id: string;
  moduleId?: string;
  title: string;
  updatedAt: string;
  type: 'note' | 'paper';
  body: string;
  citation?: string;
  figureRef?: string;
  experimentConfig?: string;
  limitations?: string;
  reproStatus?: ReproStatus;
  paperMeta?: {
    bottleneck: string;
    assumption: string;
    decisiveAblation: string;
    failureModes: string;
    takeaway: string;
    alternativeExplanations?: string;
  };
}

export interface ModuleLearningProgress {
  read: boolean;
  explain: boolean;
  implement: boolean;
  transfer: boolean;
  explanationNote?: string;
  transferNote?: string;
  updatedAt?: string;
}

export interface LabSelfTestResult {
  passed: boolean;
  passedAt: string;
  runner: 'pyodide' | 'local-check';
  outputSummary?: string;
}

export interface LabConfigSnapshot {
  id: string;
  label: string;
  createdAt: string;
  values: Record<string, string | number | boolean>;
  metrics?: Record<string, string | number>;
}

export interface LabWorkspaceState {
  prediction?: string;
  predictionChoice?: string;
  explanation?: string;
  seed?: number;
  baselineConfig?: LabConfigSnapshot | null;
  savedConfigs?: LabConfigSnapshot[];
  updatedAt?: string;
}

export interface StudyState {
  version: 1 | 2;
  updatedAt: string;
  theme: 'dark' | 'light';
  locale?: Locale;
  completedModules: string[];
  completedResources: string[];
  completedLabs: string[];
  researchLogs: ResearchLogEntry[];
  moduleProgress?: Record<string, ModuleLearningProgress>;
  selfTestResults?: Record<string, LabSelfTestResult>;
  lastVisitedModule?: { slug: string; visitedAt: string };
  reviewQueue?: string[];
  labWorkspaces?: Record<string, LabWorkspaceState>;
}

export interface GistConfig {
  token: string;
  gistId: string;
  autoSync: boolean;
  persistSessionToken: boolean;
  lastSyncedAt?: string;
}
