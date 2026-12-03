import { useId, useState, type CSSProperties, type HTMLAttributes } from 'react';
import './slider.css';

export type SliderValue = number | [number, number];

export type SliderProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> & {
  label?: string;
  value?: SliderValue;
  defaultValue?: SliderValue;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (value: SliderValue) => void;
  disabled?: boolean;
  showValue?: boolean;
  active?: boolean;
};

function asRange(value: SliderValue, min: number, max: number): [number, number] {
  if (Array.isArray(value)) return [Math.min(value[0], value[1]), Math.max(value[0], value[1])];
  return [min, value];
}

export default function Slider({
  label,
  value,
  defaultValue = 50,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  disabled = false,
  showValue = true,
  active: _active,
  className = '',
  ...props
}: SliderProps) {
  const id = useId();
  const isRange = Array.isArray(value ?? defaultValue);
  const [internalValue, setInternalValue] = useState<SliderValue>(defaultValue);
  const currentValue = value ?? internalValue;
  const range = asRange(currentValue, min, max);
  const span = Math.max(1, max - min);
  const startPercent = ((range[0] - min) / span) * 100;
  const endPercent = ((range[1] - min) / span) * 100;
  const update = (next: SliderValue) => {
    setInternalValue(next);
    onChange?.(next);
  };
  const style = { '--pg-slider-start': `${startPercent}%`, '--pg-slider-end': `${endPercent}%` } as CSSProperties;
  return (
    <div {...props} className={`pg-slider ${isRange ? 'pg-slider--range' : ''} ${className}`.trim()} style={style}>
      <div className="pg-slider__header">
        {label && <label htmlFor={`${id}-min`}>{label}</label>}
        {showValue && <output htmlFor={`${id}-min ${id}-max`}>{isRange ? `${range[0]} – ${range[1]}` : range[1]}</output>}
      </div>
      <div className="pg-slider__track">
        <span className="pg-slider__fill" aria-hidden="true" />
        {isRange ? (
          <>
            <input id={`${id}-min`} type="range" min={min} max={max} step={step} value={range[0]} disabled={disabled} aria-label={`${label || '范围'}最小值`} onChange={(event) => update([Math.min(Number(event.target.value), range[1]), range[1]])} />
            <input id={`${id}-max`} type="range" min={min} max={max} step={step} value={range[1]} disabled={disabled} aria-label={`${label || '范围'}最大值`} onChange={(event) => update([range[0], Math.max(Number(event.target.value), range[0])])} />
          </>
        ) : (
          <input id={`${id}-min`} type="range" min={min} max={max} step={step} value={range[1]} disabled={disabled} aria-label={label || '数值'} onChange={(event) => update(Number(event.target.value))} />
        )}
      </div>
    </div>
  );
}
