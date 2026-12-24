import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Flame } from 'lucide-react';
import { CASE_BY_ID } from './data.mjs';
import { Button, Modal, toRoute } from './ui.jsx';
import { CaseArt } from './pages.jsx';
import { seedScenes } from './seeds.mjs';

export const alertLink = item => item.gameId ? toRoute('play/'+item.gameId,{from:'latest'}) : toRoute('play',{case:item.caseId,alert:item.id,from:'latest'});

export const WALL_TINTS = [
  { tint:'#dbeafe', ink:'#1947b9' },
  { tint:'#ffdbc8', ink:'#b4451f' },
  { tint:'#e4f6bd', ink:'#4d7c0f' },
  { tint:'#e8e0ff', ink:'#6d28d9' },
  { tint:'#f7dde3', ink:'#be185d' },
  { tint:'#f9e7ac', ink:'#a16207' },
];

export function AlertDetail({ item, close }) {
  return <Modal title={item.title} close={close} width="modal-wide">
    <div className="case-detail-banner"><CaseArt card={CASE_BY_ID[item.caseId]}/></div>
    <p className="source-line">{item.date}　{item.source}　<a href={item.url} target="_blank" rel="noreferrer">原文 <ExternalLink size={14}/></a></p>
    <p className="lead">{item.summary}</p>
    <div className="case-insights">
      <section><h3>风险信号</h3><ul>{[...new Set([item.redFlag,...(seedScenes[item.id]?.story.clue1 ? [seedScenes[item.id].story.clue1,seedScenes[item.id].story.clue2] : CASE_BY_ID[item.caseId].flags)].filter(Boolean))].map(flag=><li key={flag}>{flag}</li>)}</ul></section>
      <section><h3>防范建议</h3><ol>{[...new Set([item.advice,...CASE_BY_ID[item.caseId].steps].filter(Boolean))].map(step=><li key={step}>{step}</li>)}</ol></section>
    </div>
    <div className="modal-actions end"><Button variant="outline" href={toRoute('create',{case:item.caseId})}>用此主题创作</Button>
      <Button href={alertLink(item)} icon="play">体验微情景</Button></div>
  </Modal>;
}

function WallCard({ item, index, center, onPick, onOpen, movedRef, wall = true }) {
  const card = CASE_BY_ID[item.caseId];
  const isCenter = index === center;
  const activate = event => {
    event.stopPropagation();
    if (movedRef.current) return;
    if (isCenter) onOpen(item); else onPick(index);
  };
  return <article className={wall ? 'mh-story wall-card' : 'mh-story'} data-center={wall ? isCenter : undefined}
    onClick={() => { if (!movedRef.current && !isCenter) onPick(index); }}>
    {wall && !isCenter && <button className="wall-pick" onClick={activate} aria-label={'翻到这张卡片：'+item.title}><span>查看这张 <ArrowRight size={17}/></span></button>}
    <button className="mh-cover" tabIndex={isCenter ? undefined : -1} onClick={activate} aria-label={'阅读'+item.title}>
      <CaseArt card={card}/><span><Flame size={15}/>{card.name}</span>
    </button>
    <div className="mh-meta">{item.source}<time>{item.date}</time></div>
    <h3><button tabIndex={isCenter ? undefined : -1} onClick={activate}>{item.title}</button></h3>
    <p>{item.summary}</p>
    <div className="mh-actions">
      <button tabIndex={isCenter ? undefined : -1} onClick={activate}>查看预警 <BookOpen size={16}/></button>
      <a tabIndex={isCenter ? undefined : -1} href={alertLink(item)} onClick={event => { event.stopPropagation(); if (!isCenter || movedRef.current) { event.preventDefault(); if (!movedRef.current) onPick(index); } }}>玩一局 <ArrowRight size={17}/></a>
    </div>
  </article>;
}

export function AlertGrid({ items }) {
  const [detail, setDetail] = useState(null);
  const still = { current: false };
  return <>
    <div className="mh-stories">{items.map((item,index) =>
      <WallCard key={item.id} item={item} index={index} center={index} onPick={() => {}} onOpen={setDetail} movedRef={still} wall={false}/>)}</div>
    {detail && <AlertDetail item={detail} close={() => setDetail(null)}/>}
  </>;
}

export function AlertWall({ items, onCenter }) {
  const [detail, setDetail] = useState(null);
  const [center, setCenter] = useState(0);
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const stageRef = useRef(null);
  const slotsRef = useRef([]);
  const movedRef = useRef(false);
  const sim = useRef({ r:0, target:0, last:0, drag:null, pitch:340, center:0 });
  const n = items.length;

  const goTo = index => {
    const s = sim.current;
    const base = Math.round(s.target);
    let delta = ((index - base) % n + n) % n;
    if (delta > n/2) delta -= n;
    s.target = base + delta;
    s.last = performance.now();
  };
  const turn = step => { const s = sim.current; s.target = Math.round(s.target) + step; s.last = performance.now(); };

  useEffect(() => { onCenter?.(center); }, [center, onCenter]);

  useEffect(() => {
    if (reduced || n < 2) return;
    const s = sim.current;
    const stage = stageRef.current;
    const measure = () => { s.rendered = null; const el = slotsRef.current[0]; s.pitch = (el?.offsetWidth || 300) * (stage.clientWidth < 600 ? 1.13 : 1.22); };
    measure();
    window.addEventListener('resize', measure);
    const wheel = event => {
      if (event.ctrlKey || (stage.clientWidth < 600 && Math.abs(event.deltaY) > Math.abs(event.deltaX))) return;
      event.preventDefault();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      s.target += delta * 0.011;
      s.last = performance.now();
    };
    stage.addEventListener('wheel', wheel, { passive:false });
    let raf = 0;
    const tick = () => {
      const now = performance.now();
      if (!s.drag && now - s.last > 150) s.target = Math.round(s.target);
      s.r += (s.target - s.r) * 0.13;
      if (Math.abs(s.target - s.r) < 0.0004) s.r = s.target;
      if (s.rendered === s.r) { raf = requestAnimationFrame(tick); return; }
      s.rendered = s.r;
      const spread = 13;
      for (let i = 0; i < n; i++) {
        const el = slotsRef.current[i];
        if (!el) continue;
        let d = (i - s.r) % n;
        if (d > n/2) d -= n;
        if (d < -n/2) d += n;
        const distance = Math.abs(d);
        const near = Math.max(0, 1 - Math.abs(d));
        const pop = 38 * near * near;
        const x = d * s.pitch;
        const z = -95 * distance + pop;
        const blur = Math.min(2.6, Math.max(0, distance - 1) * 1.6);
        const dim = Math.min(0.3, Math.max(0, Math.abs(d) - 0.5) * 0.15);
        const fade = Math.max(0, Math.min(1, (Math.min(n/2, 2) - distance) / 0.55));
        el.style.transform = `translate(-50%,-50%) translateX(${x.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateY(${(-d*spread).toFixed(2)}deg) scale(${(1+0.05*near*near).toFixed(3)})`;
        el.style.filter = distance === 0 ? 'none' : `blur(${blur.toFixed(2)}px) brightness(${(1-dim).toFixed(3)})`;
        el.style.opacity = fade.toFixed(3);
        el.style.zIndex = String(100 - Math.round(distance * 10));
        el.style.visibility = fade <= 0.02 ? 'hidden' : '';
        el.style.pointerEvents = fade < 0.4 ? 'none' : '';
      }
      const c = ((Math.round(s.r) % n) + n) % n;
      if (c !== s.center) { s.center = c; setCenter(c); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      stage.removeEventListener('wheel', wheel);
    };
  }, [reduced, n]);

  const onPointerDown = event => {
    if (reduced || event.button !== 0) return;
    sim.current.drag = { x:event.clientX, total:0 };
    movedRef.current = false;
  };
  const onPointerMove = event => {
    const s = sim.current;
    if (!s.drag) return;
    const dx = event.clientX - s.drag.x;
    s.drag.x = event.clientX;
    s.drag.total += Math.abs(dx);
    if (s.drag.total > 7) {
      movedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (movedRef.current) s.target -= dx / (s.pitch * 0.72);
    s.last = performance.now();
  };
  const onPointerUp = event => {
    const s = sim.current;
    if (!s.drag) return;
    s.drag = null;
    s.last = performance.now();
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setTimeout(() => { movedRef.current = false; }, 0);
  };
  const onKeyDown = event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); turn(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); turn(1); }
  };

  if (reduced || n < 2) return <>
    <div className="mh-stories">{items.map((item,index) =>
      <WallCard key={item.id} item={item} index={index} center={index} onPick={() => {}} onOpen={setDetail} movedRef={movedRef} wall={false}/>)}</div>
    {detail && <AlertDetail item={detail} close={() => setDetail(null)}/>}
  </>;

  return <div className="wall">
    <div className="wall-stage" ref={stageRef} tabIndex={0} role="group" aria-roledescription="可旋转卡片墙"
      aria-label="最新骗局卡片墙：点击两侧卡片、滚轮、拖拽或方向键翻页"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown}>
      <div className="wall-ring">
        {items.map((item,index) => <div className="wall-slot" key={item.id} ref={el => { slotsRef.current[index] = el; }}>
          <WallCard item={item} index={index} center={center} onPick={goTo} onOpen={setDetail} movedRef={movedRef}/>
        </div>)}
      </div>
    </div>
    <div className="wall-controls">
      <button className="wall-turn" onClick={() => turn(-1)} aria-label="上一张"><ChevronLeft size={22}/></button>
      <div className="wall-dots">{items.map((item,index) =>
        <button key={item.id} aria-current={index === center} aria-label={'转到第'+(index+1)+'张：'+item.title} onClick={() => goTo(index)}/>)}</div>
      <span className="wall-count" aria-live="polite">{String(center+1).padStart(2,'0')} / {String(n).padStart(2,'0')}</span>
      <button className="wall-turn" onClick={() => turn(1)} aria-label="下一张"><ChevronRight size={22}/></button>
    </div>
    {detail && <AlertDetail item={detail} close={() => setDetail(null)}/>}
  </div>;
}
