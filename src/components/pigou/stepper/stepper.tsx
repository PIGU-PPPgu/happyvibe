import './stepper.css';

export type StepperItem = { id: string; label: string; description?: string; disabled?: boolean };
export type StepperProps = { items?: StepperItem[]; current?: number; onChange?: (index: number) => void; orientation?: 'horizontal' | 'vertical'; active?: boolean };

export default function Stepper({ items = [{ id: 'one', label: '资料' }, { id: 'two', label: '确认' }, { id: 'three', label: '完成' }], current = 0, onChange, orientation = 'horizontal', active = true }: StepperProps) {
  return <ol className={`pg-stepper pg-stepper--${orientation}`} data-active={active} aria-label="流程步骤">{items.map((item, index) => { const state = index < current ? 'complete' : index === current ? 'current' : 'upcoming'; return <li key={item.id} className={`pg-stepper__item is-${state}`}><button type="button" disabled={item.disabled} aria-current={state === 'current' ? 'step' : undefined} onClick={() => onChange?.(index)}><span className="pg-stepper__marker">{index < current ? '✓' : index + 1}</span><span><strong>{item.label}</strong>{item.description && <small>{item.description}</small>}</span></button>{index < items.length - 1 && <i className="pg-stepper__line" aria-hidden="true" />}</li>; })}</ol>;
}
