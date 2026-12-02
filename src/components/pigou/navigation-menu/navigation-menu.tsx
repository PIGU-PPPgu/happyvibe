import { useEffect, useRef, useState, type AnchorHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import './navigation-menu.css';

export type NavigationMenuItem = {
  value: string;
  label: string;
  href?: string;
  disabled?: boolean;
  children?: NavigationMenuItem[];
  content?: ReactNode;
};

export type NavigationMenuProps = {
  items?: NavigationMenuItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  openValue?: string;
  defaultOpenValue?: string;
  onOpenChange?: (value: string) => void;
  ariaLabel?: string;
  className?: string;
  orientation?: 'horizontal' | 'vertical';
  active?: boolean;
};

export default function NavigationMenu({
  items = [
    { value: 'overview', label: '概览', href: '#overview' },
    { value: 'data', label: '数据', children: [{ value: 'table', label: '表格', href: '#table' }] },
    { value: 'settings', label: '设置', href: '#settings' },
  ],
  value,
  defaultValue = '',
  onValueChange,
  openValue,
  defaultOpenValue = '',
  onOpenChange,
  ariaLabel = '主导航',
  className = '',
  orientation = 'horizontal',
  active: _active,
}: NavigationMenuProps) {
  const rootRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | HTMLAnchorElement | null)[]>([]);
  const childRefs = useRef<(HTMLAnchorElement | HTMLButtonElement | null)[][]>([]);
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [internalOpen, setInternalOpen] = useState(defaultOpenValue);
  const currentValue = value ?? internalValue;
  const currentOpen = openValue ?? internalOpen;
  const setValue = (next: string) => {
    setInternalValue(next);
    onValueChange?.(next);
  };
  const setOpen = (next: string) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen('');
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const focusTop = (index: number) => {
    const next = (index + items.length) % items.length;
    triggerRefs.current[next]?.focus();
  };

  const activate = (item: NavigationMenuItem) => {
    if (item.disabled) return;
    setValue(item.value);
    if (item.children?.length) setOpen(currentOpen === item.value ? '' : item.value);
  };

  const onTopKeyDown = (event: KeyboardEvent<HTMLButtonElement | HTMLAnchorElement>, index: number, item: NavigationMenuItem) => {
    const horizontalNext = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : -1;
    if (horizontalNext >= 0) {
      event.preventDefault();
      focusTop(horizontalNext);
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      focusTop(event.key === 'Home' ? 0 : items.length - 1);
    }
    if (event.key === 'ArrowDown' && item.children?.length) {
      event.preventDefault();
      setOpen(item.value);
      setTimeout(() => childRefs.current[index]?.find(Boolean)?.focus(), 0);
    }
    if (event.key === 'Escape') setOpen('');
  };

  const onChildKeyDown = (event: KeyboardEvent<HTMLAnchorElement | HTMLButtonElement>, topIndex: number, childIndex: number, children: NavigationMenuItem[]) => {
    const enabled = children.map((child, index) => ({ child, index })).filter(({ child }) => !child.disabled);
    const current = enabled.findIndex(({ index }) => index === childIndex);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!enabled.length) return;
      const next = (current + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
      childRefs.current[topIndex]?.[enabled[next].index]?.focus();
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      childRefs.current[topIndex]?.[event.key === 'Home' ? enabled[0]?.index : enabled.at(-1)?.index]?.focus();
    }
    if (event.key === 'Escape' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setOpen('');
      triggerRefs.current[topIndex]?.focus();
    }
  };

  return (
    <nav ref={rootRef} className={`pg-navigation-menu pg-navigation-menu--${orientation} ${className}`.trim()} aria-label={ariaLabel}>
      <ul className="pg-navigation-menu__list">
        {items.map((item, index) => {
          const hasChildren = Boolean(item.children?.length);
          const active = currentValue === item.value;
          const open = currentOpen === item.value;
          const common = {
            className: `pg-navigation-menu__trigger ${active ? 'is-active' : ''}`.trim(),
            'aria-current': active && !hasChildren ? ('page' as const) : undefined,
            'aria-disabled': item.disabled || undefined,
            tabIndex: item.disabled ? -1 : index === 0 ? 0 : -1,
            onClick: () => activate(item),
            onKeyDown: (event: KeyboardEvent<HTMLButtonElement | HTMLAnchorElement>) => onTopKeyDown(event, index, item),
          };
          return (
            <li className={`pg-navigation-menu__item ${open ? 'is-open' : ''}`} key={item.value}>
              {hasChildren ? (
                <button
                  {...common}
                  ref={(node) => { triggerRefs.current[index] = node; }}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  disabled={item.disabled}
                >
                  <span>{item.label}</span><span className="pg-navigation-menu__chevron" aria-hidden="true">⌄</span>
                </button>
              ) : (
                <a
                  {...common as AnchorHTMLAttributes<HTMLAnchorElement>}
                  ref={(node) => { triggerRefs.current[index] = node; }}
                  href={item.href || '#'}
                  onClick={(event) => { if (!item.href) event.preventDefault(); activate(item); }}
                >
                  {item.label}
                </a>
              )}
              {hasChildren && (
                <div className="pg-navigation-menu__submenu" role="menu" aria-hidden={!open}>
                  {item.children?.map((child, childIndex) => {
                    const childCommon = {
                      role: 'menuitem',
                      className: `pg-navigation-menu__link ${currentValue === child.value ? 'is-active' : ''}`.trim(),
                      tabIndex: open && !child.disabled && childIndex === 0 ? 0 : -1,
                      'aria-disabled': child.disabled || undefined,
                      onClick: () => { if (!child.disabled) setValue(child.value); },
                      onKeyDown: (event: KeyboardEvent<HTMLAnchorElement | HTMLButtonElement>) => onChildKeyDown(event, index, childIndex, item.children || []),
                    };
                    return child.href ? (
                      <a {...childCommon} key={child.value} ref={(node) => { childRefs.current[index] ||= []; childRefs.current[index][childIndex] = node; }} href={child.href}>{child.label}</a>
                    ) : (
                      <button {...childCommon} key={child.value} ref={(node) => { childRefs.current[index] ||= []; childRefs.current[index][childIndex] = node; }} type="button">{child.label}</button>
                    );
                  })}
                  {item.content && <div className="pg-navigation-menu__content">{item.content}</div>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
