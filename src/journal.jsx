import React, {useRef,useState} from 'react';
import {ArrowUpRight,BookOpen,ChevronLeft,ChevronRight,History,X} from 'lucide-react';
import './journal.css';

// Native dialogs trap focus and stay inside the game's fullscreen element.
function Sheet({button,heading,children,style,onOpen}){
  const ref=useRef(null);
  const [shown,setShown]=useState(false);
  return <>
    <button className={'jr-open jr-'+style} onClick={()=>{
      onOpen?.();
      setShown(true);
      ref.current.showModal();
    }}>{button}</button>
    <dialog className="jr-sheet" ref={ref} aria-label={heading}
      onKeyDown={e=>e.stopPropagation()} onClose={()=>setShown(false)}
      onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
      <div className="jr-page">
        <header><BookOpen/>{heading}
          <button aria-label="返回游戏" onClick={()=>ref.current.close()}><X/></button>
        </header>
        {shown&&children}
      </div>
    </dialog>
  </>;
}

function Log({frames,answers,goal,lead}){
  const [offset,setOffset]=useState(0);
  const past=frames.filter(f=>f.line);
  const end=past.length-offset;
  return <div className="jr-log">
    <div className="jr-objective">{goal}</div>
    <div className="jr-stack" aria-live="polite">
      {past.slice(Math.max(0,end-2),end).map(f=><article key={f.id}>
        <h4>{f.who}<time>{f.time}　{f.place}</time></h4>
        <p>{f.line}</p>
        {f.choice&&<strong>我选了　{f.options[answers[f.choice]==='A'?0:1]}</strong>}
        {f.label&&f.back&&<strong>{f.label}　{f.back}</strong>}
        {f.details?.map(([name,value])=><strong key={name}>{name}　{value}</strong>)}
        {f.aside&&<strong>{f.aside}</strong>}
      </article>)}
      {!past.length&&<article><h4>故事开始时</h4><p>{lead}</p></article>}
    </div>
    <footer>
      <button onClick={()=>setOffset(offset+2)} disabled={end<=2}><ChevronLeft/>前一页</button>
      {Math.ceil(end/2)||1} / {Math.ceil(past.length/2)||1}
      <button onClick={()=>setOffset(offset-2)} disabled={!offset}>后一页<ChevronRight/></button>
    </footer>
  </div>;
}

export function Journal({title,goal,lead,frames,cursor,answers}){
  // Never include the current (possibly still sealed) evidence, future lines,
  // unchosen branches, or risk metadata in the player's transcript.
  return <Sheet style="memory" button={<><History/>回看</>} heading={title+' · 经历'}>
    <Log lead={lead} frames={frames.slice(0,cursor)} answers={answers} goal={goal}/>
  </Sheet>;
}

export function Original({id}){
  const [note,setNote]=useState(null);
  const [failed,setFailed]=useState(false);
  const fetchNote=()=>{setFailed(false);import('./case-notes.mjs').then(m=>{
    setNote(m.notes[id]);setFailed(!m.notes[id]);
  }).catch(()=>setFailed(true));};
  return <Sheet style="original" heading="原案与改编" onOpen={fetchNote} button={<>原案<BookOpen/></>}>
    {note?<div className="jr-notes">
      <article><h4>公开案例</h4><p>{note.fact}</p>{note.report&&<a href={note.report.url} target="_blank" rel="noreferrer">{note.report.label} ↗</a>}</article>
      <article><h4>剧本改编</h4><p>{note.adapt}</p></article>
      <div className="jr-sources">{note.refs.map(({label,url})=>
        <a key={url} href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight/></a>)}</div>
    </div>:<div className="jr-notes">{failed?<button onClick={fetchNote}>加载失败，点此重试</button>:'正在翻阅原案…'}</div>}
  </Sheet>;
}
