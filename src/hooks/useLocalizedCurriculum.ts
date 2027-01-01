import { useCallback, useEffect, useMemo, useState } from 'react';
import { MODULES, STAGES } from '../data/curriculum';
import { LAB_PROMPTS, type LabPromptSpec } from '../data/labPrompts';
import {
  applyLabPromptOverlay,
  applyModuleOverlay,
  applyStageOverlay,
  getCachedZhOverlays,
  loadZhOverlays,
  type ZhOverlayBundle,
} from '../data/zh';
import { useLocale } from '../store/useStudyStore';
import type { Locale, ModuleMeta, StageMeta } from '../types/curriculum';

export { useLocale };

function useZhBundle(locale: Locale): { bundle: ZhOverlayBundle | null; loading: boolean } {
  const [bundle, setBundle] = useState<ZhOverlayBundle | null>(() =>
    locale === 'zh' ? getCachedZhOverlays() : null
  );
  const [loading, setLoading] = useState<boolean>(
    () => locale === 'zh' && getCachedZhOverlays() === null
  );

  useEffect(() => {
    if (locale !== 'zh') {
      setLoading(false);
      return;
    }
    const cached = getCachedZhOverlays();
    if (cached) {
      setBundle(cached);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    loadZhOverlays()
      .then((loaded) => {
        if (!cancelled) {
          setBundle(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  return { bundle: locale === 'zh' ? bundle : null, loading: locale === 'zh' ? loading : false };
}

export function useLocalizedCurriculum(): {
  stages: StageMeta[];
  modules: ModuleMeta[];
  loading: boolean;
  locale: Locale;
  getModuleBySlug: (slug: string) => ModuleMeta | undefined;
  getStageById: (id: StageMeta['id']) => StageMeta;
  getAdjacentModules: (slug: string) => { prev?: ModuleMeta; next?: ModuleMeta };
  getCodeLabModules: () => ModuleMeta[];
} {
  const { locale } = useLocale();
  const { bundle, loading } = useZhBundle(locale);

  const stages = useMemo(
    () => (bundle ? STAGES.map((s) => applyStageOverlay(s, bundle.stages[s.id])) : STAGES),
    [bundle]
  );

  const modules = useMemo(
    () => (bundle ? MODULES.map((m) => applyModuleOverlay(m, bundle.modules[m.id])) : MODULES),
    [bundle]
  );

  const getModuleBySlug = useCallback(
    (slug: string) => modules.find((m) => m.slug === slug),
    [modules]
  );

  const getStageById = useCallback(
    (id: StageMeta['id']) => stages.find((s) => s.id === id) ?? stages[0],
    [stages]
  );

  const getAdjacentModules = useCallback(
    (slug: string) => {
      const idx = modules.findIndex((m) => m.slug === slug);
      if (idx === -1) return {};
      return {
        prev: idx > 0 ? modules[idx - 1] : undefined,
        next: idx < modules.length - 1 ? modules[idx + 1] : undefined,
      };
    },
    [modules]
  );

  const getCodeLabModules = useCallback(
    () => modules.filter((m) => Boolean(m.codeExercise)),
    [modules]
  );

  return {
    stages,
    modules,
    loading,
    locale,
    getModuleBySlug,
    getStageById,
    getAdjacentModules,
    getCodeLabModules,
  };
}

export function useLocalizedLabPrompt(labId: string): LabPromptSpec | undefined {
  const { locale } = useLocale();
  const { bundle } = useZhBundle(locale);

  return useMemo(() => {
    const base = LAB_PROMPTS[labId];
    if (!base) return undefined;
    if (!bundle) return base;
    return applyLabPromptOverlay(base, bundle.labPrompts[labId]);
  }, [bundle, labId]);
}
