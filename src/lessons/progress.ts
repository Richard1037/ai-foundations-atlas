import type { ModuleLearningProgress } from '../types/curriculum';

// Legacy "implement" flags stay in exported records, never in the current denominator.
export const LEARNING_STEPS = [
  { key: 'read', en: 'Read', zh: '阅读' },
  { key: 'explain', en: 'Explain', zh: '解释' },
  { key: 'transfer', en: 'Transfer', zh: '迁移' },
] as const;

export function countCompletedSteps(progress?: ModuleLearningProgress) {
  return LEARNING_STEPS.filter(({ key }) => progress?.[key]).length;
}
