import type { HTMLAttributes, ReactNode } from 'react';
import './badge.css';

export default function Badge({ children = '进行中', tone = 'gold', active: _active, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: 'gold' | 'purple' | 'neutral' | 'success'; children?: ReactNode; active?: boolean }) {
  return <span className={`pg-badge pg-badge--${tone}`} {...props}><i aria-hidden="true" />{children}</span>;
}
