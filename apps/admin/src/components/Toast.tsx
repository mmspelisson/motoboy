import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

const Ctx = createContext<(msg: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((m: string) => {
    setMsg(m);
    setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 2800);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className={`toast ${on ? 'on' : ''}`} role="status" aria-live="polite">{msg}</div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
