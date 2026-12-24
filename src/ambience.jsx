import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';

export function FlowBackground() {
  const layer = useRef(null);
  useEffect(() => {
    const node = layer.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    function follow({ clientX, clientY }) {
      if (reduced.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.setProperty('--drift-x', (clientX / innerWidth - .5) * 104 + 'px');
        node.style.setProperty('--drift-y', (clientY / innerHeight - .5) * 84 + 'px');
        node.style.setProperty('--light-x', clientX + 'px');
        node.style.setProperty('--light-y', clientY + 'px');
      });
    }
    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('pointerdown', follow, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', follow);
    };
  }, []);
  return <div ref={layer} className="flow-bg" aria-hidden="true">
    <i className="flow-light" />
    <i className="flow-blob flow-a" /><i className="flow-blob flow-b" /><i className="flow-blob flow-c" />
  </div>;
}

const INTRO_KEY = 'fraud.intro.v1';

export function introWanted(page) {
  if (['play', 'preview', 'guide'].includes(page)) return false;
  try { if (sessionStorage.getItem(INTRO_KEY)) return false; } catch { /* Storage can be disabled. */ }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Intro({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef(() => {});
  useEffect(() => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    let finished = false;
    let timer = setTimeout(lift, 1650);
    function finish() {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* Storage can be disabled. */ }
      onDone();
    }
    function lift() {
      setLeaving(true);
      timer = setTimeout(finish, 640);
    }
    function skip() { clearTimeout(timer); lift(); }
    skipRef.current = skip;
    window.addEventListener('keydown', skip);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', skip); root.style.overflow = previousOverflow; };
  }, [onDone]);
  return <div className={`intro${leaving ? ' intro-leave' : ''}`} onClick={() => skipRef.current()}>
    <div className="intro-stage">
      <span className="intro-seal">
        <svg className="intro-ring" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94" /></svg>
        <img src="/logo.png" alt="" />
      </span>
      <strong className="intro-name">反诈游戏工坊</strong>
      <span className="intro-tag">PLAY SAFE · 识破骗局，就差你一手</span>
      <span className="intro-bar"><i /></span>
    </div>
    <button type="button" className="intro-skip">跳过<Icon name="next" size={15} /></button>
  </div>;
}

export function useScrollReveal(key) {
  useEffect(() => {
    const nodes = document.querySelectorAll('[data-reveal]:not(.revealed)');
    if (!nodes.length) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.05 });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [key]);
}