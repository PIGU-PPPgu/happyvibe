import { useState } from 'react';
import './segmented-control.css';

export type SegmentedControlItem = { value: string; label: string; disabled?: boolean };
export type SegmentedControlProps = { items?: SegmentedControlItem[]; value?: string; defaultValue?: string; onChange?: (value: string) => void; label?: string; active?: boolean };

export default function SegmentedControl({ items = [{ value: 'group', label: '集团' }, { value: 'school', label: '学校' }], value, defaultValue, onChange, label = '视角切换', active = true }: SegmentedControlProps) {
  const [localValue, setLocalValue] = useState(defaultValue ?? items[0]?.value ?? '');
  const current = value ?? localValue;
  return <div className="pg-segmented-control" data-active={active} role="group" aria-label={label}>{items.map((item) => <button key={item.value} type="button" disabled={item.disabled} aria-pressed={current === item.value} onClick={() => { setLocalValue(item.value); onChange?.(item.value); }}>{item.label}</button>)}</div>;
}
