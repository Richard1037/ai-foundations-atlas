export type StageId = 'stage-1' | 'stage-2' | 'stage-3' | 'stage-4';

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

export interface ModuleMeta {
  id: string;
  stageId: StageId;
  order: string;
  slug: string;
  title: string;
  subtitle: string;
  estimatedTime: string;
  status: 'live' | 'skeleton';
  keyQuestions: string[];
  keyConcepts: ConceptExplainer[];
  justInTimeMath: string[];
  resources: ExternalResource[];
  codeExercise?: CodeExercise;
  plannedLab?: string;
}

export interface ResearchLogEntry {
  id: string;
  moduleId?: string;
  title: string;
  updatedAt: string;
  type: 'note' | 'paper';
  body: string;
  paperMeta?: {
    bottleneck: string;
    assumption: string;
    decisiveAblation: string;
    failureModes: string;
    takeaway: string;
  };
}

export interface StudyState {
  version: 1;
  updatedAt: string;
  theme: 'dark' | 'light';
  completedModules: string[];
  completedResources: string[];
  completedLabs: string[];
  researchLogs: ResearchLogEntry[];
}

export interface GistConfig {
  token: string;
  gistId: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}
