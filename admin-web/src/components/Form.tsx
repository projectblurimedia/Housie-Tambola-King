import type { ReactNode } from 'react';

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
export function NumBox({ value, min, max, onChange, suffix }: { value: number; min: number; max: number; onChange: (n: number) => void; suffix?: string }) {
  return (
    <span className="num-box">
      <input type="number" min={min} max={max} value={value} onChange={(e) => onChange(Math.min(max, Math.max(min, Math.round(Number(e.target.value) || 0))))} />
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

