import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon, writeLocal } from './ui.jsx';
import { placeTourBubble, TOUR_KEY, TOUR_STEPS } from './onboarding.mjs';
import './onboarding.css';

export function Onboarding({ close, onStep }) {
  const [index, setIndex] = useState(0);
  const [layout, setLayout] = useState(null);
  const dialog = useRef(null);
  const bubble = useRef(null);
  const maskId = useId();
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  function finish(status = 'completed') {
    writeLocal(TOUR_KEY, { status, date: new Date().toISOString() });
    close();
  }

  useLayoutEffect(() => {
    const previousFocus = document.activeElement;
    const scroll = { x: window.scrollX, y: window.scrollY };
    const oldOverflow = document.body.style.overflow;
    dialog.current.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = oldOverflow;
      dialog.current?.close();
      window.scrollTo({ left: scroll.x, top: scroll.y, behavior: 'instant' });
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    setLayout(null);
    onStep(step.target || '');
  }, [index, onStep, step.target]);

  useEffect(() => {
    let frame;
    let target;
    function measure() {
      const candidates = [...document.querySelectorAll(`[data-tour="${step.target}"]`)];
      target = candidates.find(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
      const rect = target?.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const bounds = bubble.current.getBoundingClientRect();
      const visible = rect && rect.bottom > 0 && rect.top < height;
      const anchor = visible ? { left: Math.max(6, rect.left - 5), top: Math.max(6, rect.top - 5),
        right: Math.min(width - 6, rect.right + 5), bottom: Math.min(height - 6, rect.bottom + 5) } : null;
      if (anchor) { anchor.width = anchor.right - anchor.left; anchor.height = anchor.bottom - anchor.top; }
      setLayout({ ...placeTourBubble(anchor, bounds.width, bounds.height, width, height), anchor, width, height });
    }
    // Wait for the header to expose its mobile navigation before finding the target.
    frame = requestAnimationFrame(() => {
      const target = [...document.querySelectorAll(`[data-tour="${step.target}"]`)].find(node => node.getClientRects().length);
      target?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      measure();
      bubble.current.focus({ preventScroll: true });
    });
    const observer = new ResizeObserver(measure);
    observer.observe(bubble.current);
    observer.observe(document.documentElement);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [index, step.target]);

  const arrowLeft = layout?.anchor ? Math.max(layout.left + 24, Math.min(layout.anchor.left + layout.anchor.width / 2,
    layout.left + (bubble.current?.offsetWidth || 320) - 24)) : 0;
  return createPortal(<dialog ref={dialog} className="tour-dialog" aria-labelledby="tour-title" aria-describedby="tour-description"
    onCancel={event => { event.preventDefault(); finish('skipped'); }}>
    <svg className="tour-shade" width="100%" height="100%" aria-hidden="true">
      <defs><mask id={maskId}><rect width="100%" height="100%" fill="white"/>
        {layout?.anchor && <rect {...{ x: layout.anchor.left, y: layout.anchor.top, width: layout.anchor.width, height: layout.anchor.height }} rx="10" fill="black"/>}
      </mask></defs>
      <rect width="100%" height="100%" fill="#101b35" fillOpacity=".72" mask={`url(#${maskId})`}/>
      {layout?.anchor && <rect x={layout.anchor.left} y={layout.anchor.top} width={layout.anchor.width} height={layout.anchor.height} rx="10" fill="none" stroke="#c8f75c" strokeWidth="3"/>}
    </svg>
    {layout?.anchor && layout.side !== 'center' && <span className="tour-arrow" aria-hidden="true"
      style={{ left: arrowLeft, top: layout.side === 'below' ? layout.top : layout.top + (bubble.current?.offsetHeight || 0) }}/>}
    <section ref={bubble} tabIndex={-1} className="tour-bubble" data-side={layout?.side || 'center'}
      style={{ left: layout?.left ?? 16, top: layout?.top ?? 16, visibility: layout ? 'visible' : 'hidden' }}>
      <div className="tour-top"><span><Icon name="spark" size={16}/> 新手指引 · {index + 1} / {TOUR_STEPS.length}</span>
        <button type="button" className="tour-skip" onClick={() => finish('skipped')}>跳过指引 <Icon name="close" size={15}/></button></div>
      <div className="tour-progress" aria-hidden="true"><i style={{ width: `${(index + 1) / TOUR_STEPS.length * 100}%` }}/></div>
      <div className="tour-copy" key={index} aria-live="polite" aria-atomic="true">
        <span className="tour-emblem"><Icon name={step.icon} size={27}/></span>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-description">{step.text}</p>
        <p className="tour-tip">{step.tip}</p>
      </div>
      <div className="tour-actions">
        <Button variant="plain" disabled={index === 0} icon="arrow-left" onClick={() => setIndex(index - 1)}>上一步</Button>
        <Button variant="lime" end={last ? 'check' : 'arrow'} onClick={() => last ? finish() : setIndex(index + 1)}>{last ? '开始探索' : index === 0 ? '带我了解' : '下一步'}</Button>
      </div>
      <p className="tour-footnote">随时可跳过 · 按 Esc 退出 · 页脚可重新查看</p>
    </section>
  </dialog>, document.body);
}
