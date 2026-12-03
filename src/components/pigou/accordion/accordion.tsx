import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import './accordion.css';

export type AccordionItem = { id: string; title: string; content: ReactNode; disabled?: boolean };
export type AccordionProps = { items?: AccordionItem[]; multiple?: boolean; defaultOpen?: string[]; onOpenChange?: (ids: string[]) => void; active?: boolean };

export default function Accordion({ items = [{ id: 'overview', title: '数据范围', content: '选择学校、部门或时间范围。' }, { id: 'status', title: '状态说明', content: '待确认数据会保留空态和来源状态。' }], multiple = false, defaultOpen = [], onOpenChange, active = true }: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const toggle = (id: string) => {
    const next = open.includes(id) ? open.filter((value) => value !== id) : multiple ? [...open, id] : [id];
    setOpen(next);
    onOpenChange?.(next);
  };
  return <div className="pg-accordion" data-active={active}>{items.map((item) => { const expanded = open.includes(item.id); return <section className="pg-accordion__item" key={item.id}><h3><button type="button" disabled={item.disabled} aria-expanded={expanded} aria-controls={`accordion-panel-${item.id}`} onClick={() => toggle(item.id)}>{item.title}<ChevronDown size={15} aria-hidden="true" /></button></h3><div id={`accordion-panel-${item.id}`} className="pg-accordion__panel" hidden={!expanded}>{item.content}</div></section>; })}</div>;
}
