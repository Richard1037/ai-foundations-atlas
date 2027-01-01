import type { ModuleMeta, StageMeta } from '../../types/curriculum';
import type { LabPromptSpec } from '../labPrompts';
import type {
  LabPromptOverlayMap,
  LabPromptZhOverlay,
  ModuleOverlayMap,
  ModuleZhOverlay,
  StageOverlayMap,
  StageZhOverlay,
} from './overlayTypes';

export interface ZhOverlayBundle {
  stages: StageOverlayMap;
  modules: ModuleOverlayMap;
  labPrompts: LabPromptOverlayMap;
}

let cachedBundle: ZhOverlayBundle | null = null;
let pendingPromise: Promise<ZhOverlayBundle> | null = null;

export function getCachedZhOverlays(): ZhOverlayBundle | null {
  return cachedBundle;
}

export function loadZhOverlays(): Promise<ZhOverlayBundle> {
  if (cachedBundle) {
    return Promise.resolve(cachedBundle);
  }
  if (!pendingPromise) {
    pendingPromise = Promise.all([
      import('./stage0Overlay'),
      import('./stage1Overlay'),
      import('./stage2Overlay'),
      import('./stage3Overlay'),
      import('./stage4Overlay'),
      import('./labPromptsZh'),
    ])
      .then(([s0, s1, s2, s3, s4, lp]) => {
        const bundle: ZhOverlayBundle = {
          stages: {
            'stage-0': s0.STAGE0_ZH,
            'stage-1': s1.STAGE1_ZH,
            'stage-2': s2.STAGE2_ZH,
            'stage-3': s3.STAGE3_ZH,
            'stage-4': s4.STAGE4_ZH,
          },
          modules: {
            ...s0.STAGE0_MODULES_ZH,
            ...s1.STAGE1_MODULES_ZH,
            ...s2.STAGE2_MODULES_ZH,
            ...s3.STAGE3_MODULES_ZH,
            ...s4.STAGE4_MODULES_ZH,
          },
          labPrompts: lp.LAB_PROMPTS_ZH,
        };
        cachedBundle = bundle;
        return bundle;
      })
      .catch((err) => {
        pendingPromise = null;
        throw err;
      });
  }
  return pendingPromise;
}

export function applyStageOverlay(stage: StageMeta, overlay?: StageZhOverlay): StageMeta {
  if (!overlay) return stage;
  return {
    ...stage,
    title: overlay.title,
    duration: overlay.duration,
    summary: overlay.summary,
  };
}

export function applyModuleOverlay(mod: ModuleMeta, overlay?: ModuleZhOverlay): ModuleMeta {
  if (!overlay) return mod;

  const keyConcepts = mod.keyConcepts.map((concept) => {
    const zh = overlay.concepts[concept.id];
    if (!zh) return concept;
    return {
      ...concept,
      term: zh.term,
      oneLiner: zh.oneLiner,
      explanation: zh.explanation,
      whyItMatters: zh.whyItMatters,
    };
  });

  const resources = mod.resources.map((res) => {
    const zh = overlay.resources[res.id];
    if (!zh) return res;
    return {
      ...res,
      title: zh.title ?? res.title,
      duration: zh.duration ?? res.duration,
      why: zh.why,
      exactLocation: zh.exactLocation,
      ...(res.excerpt
        ? {
            excerpt: {
              ...res.excerpt,
              quote: zh.quote ?? res.excerpt.quote,
              sourceLabel: zh.sourceLabel ?? res.excerpt.sourceLabel,
              figureCaption: zh.figureCaption ?? res.excerpt.figureCaption,
              provenanceNote: zh.provenanceNote ?? res.excerpt.provenanceNote,
            },
          }
        : {}),
    };
  });

  const codeExercise =
    mod.codeExercise && overlay.codeExercise
      ? {
          ...mod.codeExercise,
          title: overlay.codeExercise.title,
          goal: overlay.codeExercise.goal,
          problemStatement: overlay.codeExercise.problemStatement,
          functionSpec: {
            ...mod.codeExercise.functionSpec,
            parameters: mod.codeExercise.functionSpec.parameters.map((param) => ({
              ...param,
              description: overlay.codeExercise?.paramDescriptions[param.name] ?? param.description,
            })),
            returns: overlay.codeExercise.returns,
          },
          requirements: overlay.codeExercise.requirements,
          edgeCases: overlay.codeExercise.edgeCases,
          researchExtension: overlay.codeExercise.researchExtension,
        }
      : mod.codeExercise;

  return {
    ...mod,
    title: overlay.title,
    subtitle: overlay.subtitle,
    estimatedTime: overlay.estimatedTime,
    keyQuestions: overlay.keyQuestions,
    justInTimeMath: overlay.justInTimeMath,
    keyConcepts,
    resources,
    ...(codeExercise ? { codeExercise } : {}),
    masteryCriteria: overlay.masteryCriteria,
    transferExercise: overlay.transferExercise,
    ...(overlay.plannedLab !== undefined ? { plannedLab: overlay.plannedLab } : {}),
  };
}

export function applyLabPromptOverlay(
  spec: LabPromptSpec,
  overlay?: LabPromptZhOverlay
): LabPromptSpec {
  if (!overlay) return spec;
  return {
    ...spec,
    labTitle: overlay.labTitle,
    provenanceNote: overlay.provenanceNote,
    predictQuestion: overlay.predictQuestion,
    predictOptions:
      overlay.predictOptions.length === spec.predictOptions.length
        ? overlay.predictOptions
        : spec.predictOptions,
    canonicalCheck: overlay.canonicalCheck,
  };
}
