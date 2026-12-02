import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import './button.css';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  loading?: boolean;
  children?: ReactNode;
};

export default function Button({ variant = 'primary', loading = false, disabled, children = '保存更改', onClick, active: _active, ...props }: ButtonProps & { active?: boolean }) {
  return <button className={`pg-button pg-button--${variant}`} disabled={disabled || loading} aria-busy={loading} onClick={onClick} {...props}>
    {loading ? <span className="pg-button-spinner" aria-hidden="true" /> : null}
    <span>{loading ? '正在保存' : children}</span>{!loading ? <span aria-hidden="true">↗</span> : null}
  </button>;
}
