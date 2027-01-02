import { useState, type ReactNode } from 'react';

/** One setting: name + what it means on the left, its control on the right — every row lines up. */
export function SetRow({ title, desc, children }: { title: string; desc?: ReactNode; children: ReactNode }) {
  return (
    <div className="set-row">
      <div className="sr-text">
        <div className="sr-title">{title}</div>
        {desc ? <div className="sr-desc">{desc}</div> : null}
      </div>
      <div className="sr-ctrl">{children}</div>
    </div>
  );
}
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" className={`tog${on ? ' on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on} aria-label={label}>
      <i />
    </button>
  );
}
/**
 * Every number box in the admin site. The text being typed is kept as typed, so Backspace really empties
 * the box and no 0 is put in front of the number; leaving it empty brings the last value back.
 */
export function NumInput({
  value,
  min = 0,
  max = 100000,
  onChange,
  onEmpty,
  ...rest
}: {
  value: number | null | undefined;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  /** Called when the box is emptied (only where "no value" means something). */
  onEmpty?: () => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  'aria-label'?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={draft ?? (value == null || Number.isNaN(value) ? '' : String(value))}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        let text = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
        if (text !== '' && Number(text) > max) text = String(max);
        setDraft(text);
        if (text === '') onEmpty?.();
        else onChange(Math.max(min, Number(text)));
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
export function NumBox({ value, min, max, onChange, suffix }: { value: number; min: number; max: number; onChange: (n: number) => void; suffix?: string }) {
  return (
    <span className="num-box">
      <NumInput min={min} max={max} value={value} onChange={onChange} />
      {suffix ? <em>{suffix}</em> : null}
    </span>
  );
}
export function FormCard({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="panel form-card">
      <header className="fc-head">
        <span className="fc-icon">{icon}</span>
        <div>
          <h3>{title}</h3>
          {sub ? <p>{sub}</p> : null}
        </div>
      </header>
      <div className="fc-body">{children}</div>
    </section>
  );
}

