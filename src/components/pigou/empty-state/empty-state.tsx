import { Inbox } from 'lucide-react';
import { type ReactNode } from 'react';
import './empty-state.css';

export type EmptyStateProps = { title?: string; description?: string; action?: ReactNode; icon?: ReactNode; tone?: 'neutral' | 'error'; active?: boolean };

export default function EmptyState({ title = '暂无内容', description = '调整筛选条件或稍后再试。', action, icon = <Inbox size={22} strokeWidth={1.5} />, tone = 'neutral', active = true }: EmptyStateProps) {
  return <section className={`pg-empty-state pg-empty-state--${tone}`} data-active={active} role="status"><div className="pg-empty-state__icon" aria-hidden="true">{icon}</div><h3>{title}</h3><p>{description}</p>{action && <div className="pg-empty-state__action">{action}</div>}</section>;
}
