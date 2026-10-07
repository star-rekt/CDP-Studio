/** A run of type that can be retyped and moved.
 *
 *  Moving is on a modifier-drag rather than a plain drag, because a plain drag
 *  inside a contenteditable is how you select text, and taking that away makes
 *  the field useless for the thing it is mainly for. */
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useEdits, textOf, moveOf } from './store';

export function Editable({ id, children, style, as = 'div' }: {
  id: string; children: string; style?: CSSProperties; as?: 'div' | 'span' | 'h1' | 'h2' | 'p';
}) {
  const api = useEdits();
  const ref = useRef<HTMLElement>(null);
  const mv = moveOf(api.edits, id);
  const value = textOf(api.edits, id, children);
  const on = api.mode === 'edit';
  const picked = api.selected === id;

  const drag = (e: React.MouseEvent) => {
    if (!on || !(e.altKey || e.shiftKey || e.metaKey)) return;
    e.preventDefault(); e.stopPropagation();
    const x0 = e.clientX, y0 = e.clientY, { dx, dy } = mv;
    const move = (m: MouseEvent) => api.nudge(id, dx + (m.clientX - x0), dy + (m.clientY - y0));
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  };

  const Tag = as as 'div';
  return (
    <Tag
      ref={ref as never}
      className={'ed' + (on ? ' on' : '') + (picked ? ' picked' : '')}
      style={{ ...style, transform: `translate(${mv.dx}px, ${mv.dy}px)` }}
      contentEditable={on}
      suppressContentEditableWarning
      spellCheck={false}
      onMouseDown={drag}
      onFocus={() => api.select(id)}
      onBlur={(e) => api.setText(id, (e.target as HTMLElement).innerText)}
      title={on ? 'Type to edit · hold Alt and drag to move' : undefined}
    >{value}</Tag>
  );
}

/** Non-editable wrapper that can still be moved, for a group of runs. */
export function Movable({ id, children, style }: {
  id: string; children: ReactNode; style?: CSSProperties;
}) {
  const api = useEdits();
  const mv = moveOf(api.edits, id);
  const on = api.mode === 'edit';
  const drag = (e: React.MouseEvent) => {
    if (!on) return;
    e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, { dx, dy } = mv;
    const move = (m: MouseEvent) => api.nudge(id, dx + (m.clientX - x0), dy + (m.clientY - y0));
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  };
  return <div className={'mv' + (on ? ' on' : '')} style={{ ...style,
      transform: `translate(${mv.dx}px, ${mv.dy}px)` }} onMouseDown={drag}>{children}</div>;
}
