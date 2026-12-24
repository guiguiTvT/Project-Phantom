import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon, writeLocal } from './ui.jsx';
import { placeTourBubble, TOUR_KEY, TOUR_STEPS } from './onboarding.mjs';
import './onboarding.css';

// The mobile navigation uses full-width links. Keep the pointer on the label.
function tourAnchor(target, width, height) {
  if (!target) return null;
  let rect = target.getBoundingClientRect();
  if (target.closest('.site-nav')) {
    const range = document.createRange();
    range.selectNodeContents(target);
    rect = range.getBoundingClientRect();
  }
  if (rect.bottom <= 0 || rect.top >= height) return null;
  const left = Math.max(6, rect.left - 8), top = Math.max(6, rect.top - 6);
  const right = Math.min(width - 6, rect.right + 8), bottom = Math.min(height - 6, rect.bottom + 6);
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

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
    function findTarget() {
      if (!step.target) return null;
      return [...document.querySelectorAll(`[data-tour="${step.target}"]`)]
        .find(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    }
    function measure() {
      if (!bubble.current || !dialog.current) return;
      const target = findTarget();
      const { clientWidth: width, clientHeight: height } = dialog.current;
      const bounds = bubble.current.getBoundingClientRect();
      const locate = () => {
        const anchor = tourAnchor(target, width, height);
        return { ...placeTourBubble(anchor, bounds.width, bounds.height, width, height), anchor };
      };
      let position = locate();
      // On a short screen a centered menu item can leave too little space on either side.
      if (position.anchor && position.side === 'center' && position.anchor.top > 17) {
        window.scrollBy({ top: position.anchor.top - 16, behavior: 'instant' });
        position = locate();
      }
      setLayout(position);
    }
    // Wait for the header to expose its mobile navigation before finding the target.
    const frame = requestAnimationFrame(() => {
      findTarget()?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      bubble.current.scrollTop = 0;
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

  const arrowLeft = layout?.anchor ? Math.max(layout.left + 32, Math.min(layout.anchor.left + layout.anchor.width / 2,
    layout.left + (bubble.current?.offsetWidth || 320) - 32)) : 0;
  return createPortal(<dialog ref={dialog} className="tour-dialog" aria-labelledby="tour-title" aria-describedby="tour-description"
    onCancel={event => { event.preventDefault(); finish('skipped'); }}>
    <svg className="tour-shade" width="100%" height="100%" aria-hidden="true">
      <defs><mask id={maskId}><rect width="100%" height="100%" fill="white"/>
        {layout?.anchor && <rect {...{ x: layout.anchor.left, y: layout.anchor.top, width: layout.anchor.width, height: layout.anchor.height }} rx="10" fill="black"/>}
      </mask></defs>
      <rect width="100%" height="100%" fill="#101b35" fillOpacity=".72" mask={`url(#${maskId})`}/>
      {layout?.anchor && <rect x={layout.anchor.left} y={layout.anchor.top} width={layout.anchor.width} height={layout.anchor.height} rx="10" fill="none" stroke="#c8f75c" strokeWidth="3"/>}
    </svg>
    {layout?.anchor && layout.side !== 'center' && <span className="tour-arrow" aria-hidden="true" data-side={layout.side}
      style={{ left: arrowLeft, top: layout.side === 'below' ? layout.top : layout.top + (bubble.current?.offsetHeight || 0) }}/>}
    <section ref={bubble} tabIndex={-1} className="tour-bubble" data-side={layout?.side || 'center'}
      style={{ left: layout?.left ?? 16, top: layout?.top ?? 16, visibility: layout ? 'visible' : 'hidden' }}>
      <div className="tour-top">
        <span className="tour-count" aria-label={`新手指引，第 ${index + 1} 步，共 ${TOUR_STEPS.length} 步`}>
          新手指引 <b>{String(index + 1).padStart(2, '0')}</b> / {TOUR_STEPS.length}
        </span>
        <div className="tour-progress" aria-hidden="true">
          {TOUR_STEPS.map((item, n) => <i key={item.title} className={n <= index ? 'filled' : ''}/>)}
        </div>
        {!last && <button type="button" className="tour-skip" onClick={() => finish('skipped')}>跳过 <Icon name="close" size={16}/></button>}
      </div>
      <div className="tour-copy" aria-live="polite" aria-atomic="true">
        <h2 id="tour-title"><span>{step.title}</span></h2>
        <p id="tour-description">{step.text.split(/(「[^」]+」)/).map((part, i) =>
          part.startsWith('「') ? <strong key={i}>{part}</strong> : part)}</p>
        <div className="tour-art" aria-hidden="true">
          <img key={step.art} src={'/art/' + step.art + '.webp'} style={{objectPosition:step.focus}} alt=""/>
        </div>
      </div>
      <div className="tour-actions">
        {index > 0 && <Button variant="plain" icon="arrow-left" onClick={() => setIndex(index - 1)}>上一步</Button>}
        <Button variant="lime" end={last ? 'check' : 'arrow'} onClick={() => last ? finish() : setIndex(index + 1)}>
          {last ? '完成' : index === 0 ? '看看怎么用' : '下一步'}
        </Button>
      </div>
    </section>
  </dialog>, document.body);
}
