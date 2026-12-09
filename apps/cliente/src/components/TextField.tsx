import type { InputHTMLAttributes } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  id: string;
  label: string;
  error?: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}

export function TextField({ id, label, error, onChange, multiline, className, ...rest }: Props) {
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className={`f ${className ?? ''}`}>
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={rest.value as string}
          placeholder={rest.placeholder}
          maxLength={300}
          aria-invalid={!!error}
          aria-describedby={errId}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input id={id} {...rest} aria-invalid={!!error} aria-describedby={errId} onChange={(e) => onChange(e.target.value)} />
      )}
      {error && (
        <p className="field-err" id={errId}>
          {error}
        </p>
      )}
    </div>
  );
}
