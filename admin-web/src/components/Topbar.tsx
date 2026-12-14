import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsRotate } from '@fortawesome/free-solid-svg-icons';

/** Where a page's header buttons go (right side of the top bar). Layout provides the element. */
const Slot = createContext<HTMLElement | null>(null);
export const TopbarSlot = Slot.Provider;

export function useTopbarSlotRef(): [HTMLElement | null, (el: HTMLElement | null) => void] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  return [el, setEl];
}

/** Put children into the top bar's right side while this page is open. */
export function TopbarActions({ children }: { children: ReactNode }) {
  const el = useContext(Slot);
  return el ? createPortal(children, el) : null;
}

/** The page's Refresh button, in the top bar (owner, 2026-12-14: not under the header). */
export function TopbarRefresh({ onClick, busy }: { onClick: () => void; busy?: boolean }) {
  const [spin, setSpin] = useState(false);
  useEffect(() => {
    if (!busy) setSpin(false);
  }, [busy]);
  return (
    <TopbarActions>
      <button
        className="btn ghost small topbar-refresh"
        onClick={() => {
          setSpin(true);
          onClick();
          setTimeout(() => setSpin(false), 700);
        }}
        title="Refresh"
      >
        <FontAwesomeIcon icon={faArrowsRotate} spin={spin} />
        <span>Refresh</span>
      </button>
    </TopbarActions>
  );
}
