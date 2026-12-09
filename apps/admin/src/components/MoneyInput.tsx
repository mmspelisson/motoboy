import { centsToInput, parseBRL } from '@ee/shared';
import { useEffect, useState } from 'react';

interface Props {
  id?: string;
  cents: number;
  onChange: (cents: number) => void;
  label?: string;
}

/** Campo em reais que guarda centavos. Mantém o texto digitado enquanto o usuário edita. */
export function MoneyInput({ id, cents, onChange, label }: Props) {
  const [text, setText] = useState(centsToInput(cents));
  useEffect(() => {
    if (parseBRL(text) !== cents) setText(centsToInput(cents));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cents]);
  return (
    <div className="money">
      <span>R$</span>
      <input
        id={id}
        className="num"
        inputMode="decimal"
        aria-label={label}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const v = parseBRL(e.target.value);
          if (v !== null && v >= 0) onChange(v);
        }}
        onBlur={() => setText(centsToInput(cents))}
      />
    </div>
  );
}

interface NumProps {
  id?: string;
  value: number;
  onChange: (n: number) => void;
  suffix: string;
  label?: string;
}

export function NumberInput({ id, value, onChange, suffix, label }: NumProps) {
  const [text, setText] = useState(String(value).replace('.', ','));
  useEffect(() => {
    if (Number(text.replace(',', '.')) !== value) setText(String(value).replace('.', ','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className="money">
      <input
        id={id}
        className="num"
        inputMode="decimal"
        aria-label={label}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value.replace(',', '.'));
          if (Number.isFinite(n) && n >= 0) onChange(n);
        }}
      />
      <span className="after">{suffix}</span>
    </div>
  );
}
