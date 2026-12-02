import { type HTMLAttributes, type ReactNode } from 'react';
import './description-list.css';

export type DescriptionListItem = {
  label: ReactNode;
  value: ReactNode;
  description?: ReactNode;
};

export type DescriptionListProps = Omit<HTMLAttributes<HTMLDListElement>, 'children'> & {
  items?: DescriptionListItem[];
  orientation?: 'horizontal' | 'stacked';
  children?: ReactNode;
  active?: boolean;
};

export default function DescriptionList({
  items = [
    { label: '状态', value: '已就绪', description: '当前记录可继续处理' },
    { label: '更新时间', value: '今天 09:30' },
    { label: '来源', value: '资料库' },
  ],
  orientation = 'horizontal',
  children,
  active: _active,
  className,
  ...props
}: DescriptionListProps) {
  return (
    <dl {...props} className={['pg-description-list', `pg-description-list--${orientation}`, className].filter(Boolean).join(' ')}>
      {children ?? items.map((item, index) => (
        <div className="pg-description-list__item" key={`${String(item.label)}-${index}`}>
          <dt>{item.label}</dt>
          <dd>
            <span className="pg-description-list__value">{item.value}</span>
            {item.description != null && <span className="pg-description-list__description">{item.description}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
