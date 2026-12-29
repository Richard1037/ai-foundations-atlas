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
    bg: get('--bg', '#0e1116'),
    surface: get('--surface', '#151921'),
    surfaceElevated: get('--surface-elevated', '#1b212c'),
    border: get('--border', '#242b38'),
    borderStrong: get('--border-strong', '#323c4e'),
    fg: get('--fg', '#e6ecf5'),
    muted: get('--muted', '#96a2b4'),
    accent: get('--accent', '#58a6ff'),
    plot1: get('--plot-1', '#58a6ff'),
    plot2: get('--plot-2', '#f85149'),
    plot3: get('--plot-3', '#3fb950'),
    plot4: get('--plot-4', '#e3b341'),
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
