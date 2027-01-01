import { useId, type ReactNode } from 'react';
import { BlockMath, InlineMath } from '../components/math/MathText';

export const Eq = BlockMath;
export const M = InlineMath;

export function Lab({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="experiment" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {children}
    </section>
  );
}

export function Figure({ label, children }: { label: string; children: ReactNode }) {
  return <figure role="img" aria-label={label}>{children}</figure>;
}

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

export function Slider({ label, value, min, max, step, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="lesson-slider">
      <div><label htmlFor={id}>{label}</label><output htmlFor={id}>{value}</output></div>
      <input type="range" id={id} min={min} max={max} step={step} value={value}
        onChange={e => onChange(e.currentTarget.valueAsNumber)} />
    </div>
  );
}

type ChoiceProps = { items: string[]; active: number; onSelect: (index: number) => void };
export function Choices({ items, active, onSelect }: ChoiceProps) {
  return (
    <div className="lesson-choices" role="group" aria-label="典型组合" data-count={items.length}>
      {items.map((item, index) => (
        <button type="button" key={item} aria-pressed={active === index} onClick={() => onSelect(index)}>
          {item}
        </button>
      ))}
    </div>
  );
}

export function Summary({ problem, method, limit, transfer }: {
  problem: string; method: string; limit: string; transfer: string;
}) {
  return (
    <section className="lesson-summary">
      <h2>回头看这道题</h2>
      <p>{problem}</p>
      <p>{method}</p>
      <p>{limit}</p>
      <blockquote><strong>换个场景想想</strong><p>{transfer}</p></blockquote>
    </section>
  );
}
