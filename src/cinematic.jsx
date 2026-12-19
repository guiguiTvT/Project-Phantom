import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Maximize, Minimize, Volume2, VolumeX, ChevronRight, Star, Moon, Zap, Flame, Diamond, Headphones, Camera, Lamp, ArrowLeft } from 'lucide-react';
import { glyphs, rewards } from './episodes.mjs';

const icons=[Star,Moon,Zap,Flame,Diamond];
const prizes=[Headphones,Camera,Lamp];
export function Glyph({index}) {
  const Icon=icons[index];
  return <i className={'ep-glyph g'+index} title={glyphs[index]}><Icon aria-label={glyphs[index]} fill="currentColor" strokeWidth={1.55}/></i>;
}
export function Emblems({list}) {
  return <span className="ep-emblems">{list.map((v,i)=><Glyph key={i} index={v}/>)}</span>;
}
export function Prize({index}) {
  const Icon=prizes[index];
  return <span className="ep-prize"><Icon strokeWidth={1.65}/>{rewards[index]}</span>;
}
export const sheet=key=>'/art/stories/'+key+'.png';

export function useSound() {
  const audio=useRef(null);
  const [muted,setMuted]=useState(false);
  useEffect(()=>()=>{
    audio.current?.close().catch(()=>{});
    audio.current=null;
  },[]);
  const sfx=useCallback((cue='tap')=>{
    if (muted || !window.AudioContext) return;
    try {
      const ctx=audio.current??=new AudioContext();
      if (ctx.state==='suspended') void ctx.resume().catch(()=>{});
      const notes={key0:[330],key1:[440],key2:[554],key3:[659],tap:[540],shift:[260,440],hit:[120,83],prize:[440,554,659,880],coin:[880,1320],stamp:[145,88],alarm:[330,278,196]}[cue];
      const bass=cue==='stamp'||cue==='hit';
      notes.forEach((freq,i)=>{
        const start=ctx.currentTime+i*(bass ? .04 : .075), len=cue==='prize' ? .34 : cue==='tap' ? .065 : .14;
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=bass?'sawtooth':'triangle';
        osc.frequency.value=freq;
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(bass ? .058 : .095,start+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,start+len);
        osc.connect(gain).connect(ctx.destination);osc.start(start);osc.stop(start+len);
        osc.onended=()=>{osc.disconnect();gain.disconnect();};
      });
    } catch { /* Sound is optional on browsers with restrictive playback policies. */ }
  },[muted]);
  return {muted,setMuted,sfx};
}

export function HUD({place,clock,backHref,stage,notify,sound,children}) {
  const [full,setFull]=useState(Boolean(document.fullscreenElement));
  useEffect(()=>{
    const change=()=>setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange',change);
    return ()=>document.removeEventListener('fullscreenchange',change);
  },[]);
  async function expand() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await stage.current.requestFullscreen();
    } catch {notify('当前浏览器不支持切换全屏');}
  }
  return <div className="ep-hud">
    <div className="ep-location"><b>{clock}</b>{place}</div>
    <div className="ep-tools">
      {children}
      <button aria-label={sound.muted?'开启音效':'关闭音效'} onClick={()=>sound.setMuted(m=>!m)}>{sound.muted?<VolumeX/>:<Volume2/>}</button>
      {document.fullscreenEnabled && <button aria-label={full?'退出全屏':'切换全屏'} onClick={expand}>{full?<Minimize/>:<Maximize/>}</button>}
      <a href={backHref} aria-label="退出本局"><X/></a>
    </div>
  </div>;
}

export function Caption({who,role,children,next,label,portrait}) {
  const Tag=next?'button':'div';
  const current=useRef(next);
  current.current=next;
  useEffect(()=>{
    if(!next) return;
    function advance(e) {
      if(e.repeat || !['Enter',' '].includes(e.key) || e.target.closest('button,a,input,textarea')) return;
      e.preventDefault();current.current?.();
    }
    window.addEventListener('keydown',advance);
    return ()=>window.removeEventListener('keydown',advance);
  },[!!next]);
  return <Tag className={'ep-caption'+(next?' ep-speech':'')} onClick={next} aria-label={next?label||'继续剧情':undefined}>
    {portrait && <span className={'ep-portrait '+portrait} style={{backgroundImage:'url('+sheet(portrait)+')'}}/>}
    <span className="ep-script">
      <span className="ep-name"><b>{who}</b>{role&&<em>{role}</em>}</span>
      <span className="ep-sentence" aria-live="polite">{children}</span>
    </span>
    {next&&<span className="ep-next">{label}<ChevronRight strokeWidth={3}/></span>}
  </Tag>;
}
export function Return({go,label='返回现场'}) {
  return <button className="ep-back" onClick={go}><ArrowLeft/>{label}</button>;
}
export function Numbers({value,set}) {
  const [a,b]=String(value).padStart(2,'0').split('').map(Number);
  return <div className="ep-digits">{[a,b].map((n,i)=>
    <button key={i} aria-label={(i?'个位':'十位')+n} onClick={e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        const delta=e.detail&&e.clientY>rect.top+rect.height*.68?9:1;
        set(i?a*10+(b+delta)%10:((a+delta)%10)*10+b);
      }}
      onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();set(i?a*10+(b+9)%10:((a+9)%10)*10+b);}}}>
      <span>▴</span><b key={n}>{n}</b><span>▾</span>
    </button>)}</div>;
}

export function Confetti() {
  return <div className="ep-confetti" aria-hidden="true">{Array.from({length:29},(_,i)=>
    <i key={i} style={{left:(i*37)%100+'%',animationDelay:((i*13)%20)/15+'s',background:['#c9ff52','#ff7a53','#73f8ff','#ffdd42'][i%4]}}/>)}</div>;
}
