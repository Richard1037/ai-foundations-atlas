import { useEffect, useState } from 'react';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  fg: string;
  muted: string;
  accent: string;
  plot1: string;
  plot2: string;
  plot3: string;
  plot4: string;
  theme: 'dark' | 'light';
}

function readColors(): ThemeColors {
  const cs = getComputedStyle(document.documentElement);
  const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    bg: get('--bg', '#090b0f'),
    surface: get('--surface', '#10141c'),
    surfaceElevated: get('--surface-elevated', '#171d28'),
    border: get('--border', '#1e2533'),
    borderStrong: get('--border-strong', '#2f3a4f'),
    fg: get('--fg', '#f1f3f6'),
    muted: get('--muted', '#96a1b3'),
    accent: get('--accent', '#63b3ff'),
    plot1: get('--plot-1', '#63b3ff'),
    plot2: get('--plot-2', '#f46a5e'),
    plot3: get('--plot-3', '#41c99b'),
    plot4: get('--plot-4', '#eab354'),
    theme,
  };
}

export function useThemeColors(): ThemeColors {
  const [colors, setColors] = useState<ThemeColors>(readColors);

  useEffect(() => {
    const update = () => setColors(readColors());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    update();
    return () => observer.disconnect();
  }, []);

  return colors;
}
