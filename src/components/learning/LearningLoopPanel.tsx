import type { ModuleMeta } from '../../types/curriculum';
import { tr } from '../../lib/i18n';
import { useStudyStore } from '../../store/useStudyStore';
import { countCompletedSteps, LEARNING_STEPS } from '../../lessons/progress';

export function LearningLoopPanel({ mod }: { mod: ModuleMeta }) {
  const { state, locale, updateModuleStep, toggleModule } = useStudyStore();
  const progress = state.moduleProgress?.[mod.id];
  const complete = state.completedModules.includes(mod.id);
  const fields = [
    ['explanationNote', 'How would you explain the result?', '你会怎么向同学解释这个结果？'],
    ['transferNote', 'What might change in a new example?', '换一组数据，你预计哪里会变？'],
  ] as const;
  return (
    <section className="reading-check" aria-label={tr(locale, 'Reading progress', '阅读进度')}>
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <strong>{tr(locale, 'Check your understanding', '合上这一章之前')}</strong>
        <span>{countCompletedSteps(progress)} / {LEARNING_STEPS.length}</span>
      </div>
      <div className="reading-steps">
        {LEARNING_STEPS.map(({ key, en, zh }) => (
          <label key={key}>
            <input type="checkbox" checked={!!progress?.[key]}
              onChange={e => updateModuleStep(mod.id, { [key]: e.currentTarget.checked })} />
            {tr(locale, en, zh)}
          </label>
        ))}
      </div>
      <details>
        <summary>{tr(locale, 'Explain it in your own words', '用自己的话记下来')}</summary>
        {fields.map(([field, en, zh]) => (
          <label className="block mt-3" key={field}>
            {tr(locale, en, zh)}
            <textarea rows={3} value={progress?.[field] ?? ''}
              onChange={e => updateModuleStep(mod.id, { [field]: e.currentTarget.value })} />
          </label>
        ))}
      </details>
      <button type="button" aria-pressed={complete} onClick={() => toggleModule(mod.id)}>
        {complete ? tr(locale, 'Chapter complete ✓', '本章已完成 ✓') : tr(locale, 'Mark chapter complete', '标记本章完成')}
      </button>
    </section>
  );
}
