import { useId, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import './card.css';

export type CardProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  variant?: 'default' | 'soft' | 'outlined' | 'accent';
  interactive?: boolean;
  children?: ReactNode;
  active?: boolean;
};

export default function Card({
  eyebrow,
  title = '项目状态',
  description = '当前记录的处理状态。',
  action,
  footer = '最近更新：今天',
  variant = 'default',
  interactive,
  children = '示例内容',
  active: _active,
  className,
  onClick,
  onKeyDown,
  role,
  tabIndex,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: CardProps) {
  const titleId = useId();
  const isInteractive = interactive ?? Boolean(onClick);
  const hasHeader = eyebrow != null || title != null || description != null || action != null;
  const labelledBy = ariaLabelledBy ?? (title != null ? titleId : undefined);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !isInteractive || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.currentTarget.click();
    }
  };

  return (
    <article
      {...props}
      className={['pg-card', `pg-card--${variant}`, className].filter(Boolean).join(' ')}
      data-interactive={isInteractive ? 'true' : 'false'}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={role ?? (isInteractive ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isInteractive ? 0 : undefined)}
      aria-labelledby={labelledBy}
    >
      {hasHeader && (
        <header className="pg-card__header">
          <div className="pg-card__heading">
            {eyebrow != null && <span className="pg-card__eyebrow">{eyebrow}</span>}
            {title != null && <h3 id={titleId}>{title}</h3>}
            {description != null && <p>{description}</p>}
          </div>
          {action != null && <div className="pg-card__action">{action}</div>}
        </header>
      )}
      {children != null && <div className="pg-card__body">{children}</div>}
      {footer != null && <footer className="pg-card__footer">{footer}</footer>}
    </article>
  );
}
