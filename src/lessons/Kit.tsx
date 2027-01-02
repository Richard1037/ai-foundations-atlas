import { useId, type ReactNode } from 'react';
import { BlockMath, InlineMath, MathText } from '../components/math/MathText';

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

type ReviewGroup = [topic: string, entries: [term: string, definition: string, translation?: string][]];

export function Summary({ groups, english = false }: { groups: ReviewGroup[]; english?: boolean }) {
  return (
    <section className="lesson-summary">
      <h2>{english ? 'What to take away' : '本节要点'}</h2>
      {groups.map(([topic, entries]) => (
        <div className="concept-group" key={topic}>
          <h3>{topic}</h3>
          <dl>
            {entries.map(([term, definition, translation]) => (
              <div key={term}>
                <dt>{term}{translation && <small lang="en">{translation}</small>}</dt>
                <dd><MathText text={definition} /></dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}
