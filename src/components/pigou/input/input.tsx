import { useId, useState, type InputHTMLAttributes } from 'react';
import './input.css';

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: string;
  hint?: string;
  error?: string;
};

export default function Input({ label = '项目名称', hint = '用于工作区内的展示名称。', error, id, onChange, active: _active, ...props }: InputProps & { active?: boolean }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [value, setValue] = useState(String(props.defaultValue ?? '我的工作空间'));
  const inputProps = props.value === undefined ? { value, defaultValue: undefined } : { value: props.value, defaultValue: undefined };
  return <div className={`pg-input ${error ? 'pg-input--error' : ''}`}>
    <label htmlFor={inputId}>{label}</label>
    <input id={inputId} {...props} {...inputProps} aria-invalid={Boolean(error)} aria-describedby={`${inputId}-hint`} onChange={(event) => { if (props.value === undefined) setValue(event.target.value); onChange?.(event); }} />
    <span id={`${inputId}-hint`} role={error ? 'alert' : undefined}>{error || hint}</span>
  </div>;
}
