import React, { useEffect, useReducer, useRef, useState } from 'react';
import {
  ArrowRight, AudioLines, Check, ChevronsRight, CircleDot, Compass,
  MoveRight, Plane, Play, RotateCcw, Zap,
} from 'lucide-react';
import { HUD } from './cinematic.jsx';
import { Stars } from './rewards.jsx';
import { Journal, Original } from './journal.jsx';
import { advance, story, goal, imagePath, newStory, recap } from './landing.mjs';
import { Prop } from './landing-props.jsx';
import './landing.css';

function Splash({start}){
  return <section className="td-cover">
    <div className="td-slug"><Plane fill="currentColor"/> 反诈游戏工坊　/　第 35 关</div>
    <h1>落地<span>之后</span></h1>
    <div className="td-hook">我在英国交换的第一晚。</div>
    <p>改了一整个暑假的作品集，我终于到了伦敦。<br/>明早九点，艺术学院的开学典礼。</p>
    <button className="td-start" onClick={start}><Play fill="currentColor"/> 开始 <ArrowRight/></button>
    <small>根据真实经历改编，人物、单位细节与号码均为虚构</small>
  </section>;
}

function Meter({value,label}){
  return <div role="meter" aria-label={label} aria-valuemin="0" aria-valuemax="4" aria-valuenow={value} className="td-meter">
    {label==='压力'?<Zap/>:<Compass/>}{label}
    <span key={value}>{[0,1,2,3].map(i=><i key={i} className={value>i?'on':''}/>)}</span>
    <b>{value}/4</b>
  </div>;
}
export function Status({f,objective=goal}){
  return <aside className="td-status">
    <div className="td-goal"><CircleDot/>{objective}</div>
    <Meter label="压力" value={f.pressure}/><Meter label="主动权" value={f.agency}/>
  </aside>;
}
function End({report,restart}){
  const {title,facts}=report.landingRecap;
  return <section className="td-end">
    <div className="td-print"><img src={imagePath('folio')} alt="我在英国的第一张画"/><span>我的英国“豪宅”</span></div>
    <div className="td-receipt">
      <div className="td-resultline"><Stars value={report.stars}/>第 35 关　+{report.earned} 积分<Original id="police"/></div>
      <h2>{title}</h2>
      <div className="td-fact"><Check/>{facts[0]}</div>
      <div className="td-fact"><Check/>{facts[1]}</div>
      <div className="td-remind">{facts[2]}</div>
      <div className="td-actions">
        <button onClick={()=>restart(true)}><RotateCcw/>再玩一次</button>
        <button onClick={()=>restart(false)}>结束<ArrowRight/></button>
      </div>
    </div>
  </section>;
}

function Speaker({f}){
  const onCall=['王警官','来电者','对方','接线员','林检察官'].includes(f.who);
  return <div className={'td-speaker'+(f.who==='林检察官'?' inspector':onCall?' calling':'')}>
    {onCall&&<AudioLines/>}{f.who}
  </div>;
}

export function Dialogue({f,next,progress,setProgress,animate,journal}){
  const {choice,options,gesture}=f;
  const task=({dial:'输入尾号四位，按下拨号键',portfolio:'点选一幅代表作，写进职业规划表。',city:'点选一行，填完最后一栏。'})[gesture];
  const interactive=gesture&&!task;
  const line=<><span className="td-line" aria-live="polite">{f.line}</span>
    {f.aside&&<span className="td-aside">{f.aside}</span>}</>;
  return <section className={'td-caption'+(choice?' td-choosing':'')}>
    <Speaker f={f}/>{journal}
    {choice?<><div className="td-copy">{line}</div>
      <div className="td-decisions">{options.map((label,i)=>{
        const key=i?'B':'A';
        return <button key={key} onClick={()=>next(key)}><b>{key}</b><span>{label}</span></button>;
      })}</div>
    </>:task?<div className="td-copy">{line}<em>{task}</em></div>
    :interactive?<><div className="td-copy">{line}</div>
      <div className="td-controls"><MoveRight/>
        <input type="range" style={{'--pos':progress+'%'}} min="0" max="100" value={progress} aria-label={f.action}
          onChange={e=>setProgress(Number(e.currentTarget.value))}/>
        <button className="td-cue" onClick={animate}>{f.action}<ChevronsRight/></button>
      </div>
    </>:<button className="td-next" onClick={()=>next()} aria-label={f.action}>
      <span className="td-copy">{line}</span>
      <span className={'td-cue'+(f.action==='继续'?'':' td-do')}>{f.action}<ChevronsRight/></span>
    </button>}
  </section>;
}

// A single foreground frame owns its playback, drag operation and input handlers.
// A choice always needs a deliberate A or B. Tapping through narration can't pick it.
function Beat({f,next,journal,sound,stage,backHref,notify,report,restart}){
  const [progress,setProgress]=useState(0);
  const [moving,setMoving]=useState(false);
  const drag=useRef(null);
  const {gesture}=f;
  const slide=['match','page'].includes(gesture);
  const [acted,setActed]=useState(false);
  const useProp=f.view==='alarm'||f.view==='unsent';
  const physical=gesture&&!slide;
  const time=f.time;
  const full=!!report;
  const title=f.view==='cover';
  const place=title?'英国当地时间':full?'第 35 关':f.art==='rainflight'?'英国 · 伦敦':f.art==='walkout'?'上学路上':'学生公寓';
  const action=()=>{
    if(full||f.choice||physical||acted)return;
    if(useProp){
      sound.sfx(f.view==='unsent'?'tap':f.on?'key0':'key2');
      setActed(true);
      return;
    }
    if(slide){if(moving)setProgress(100);else setMoving(true);}
    else next();
  };
  useEffect(()=>{
    if(!acted)return;
    const timer=setTimeout(()=>next(),480);
    return ()=>clearTimeout(timer);
  },[acted]);
  useEffect(()=>{
    if(!moving || progress===100)return;
    const timer=setTimeout(()=>setProgress(v=>Math.min(100,v+5)),20);
    return ()=>clearTimeout(timer);
  },[moving,progress]);
  useEffect(()=>{
    if(progress!==100)return;
    const timer=setTimeout(()=>next(),360);
    return ()=>clearTimeout(timer);
  },[progress]);
  useEffect(()=>{
    if(full)return;
    function press(e){
      if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('dialog,.jr-open'))return;
      const key=e.key.toUpperCase();
      if(f.choice&&['A','B','1','2'].includes(key)){
        e.preventDefault(); next(['A','1'].includes(key)?'A':'B');return;
      }
      if(e.target.closest('input,button,a')||f.choice||physical)return;
      if(key==='ENTER'||key===' '||key==='ARROWRIGHT'||(f.view==='unsent'&&key==='BACKSPACE')){e.preventDefault();action();}
    }
    window.addEventListener('keydown',press);
    return ()=>window.removeEventListener('keydown',press);
  });
  useEffect(()=>{
    if(sound.muted)return;
    if(['signal','eggs','silence'].includes(f.id)){
      sound.sfx('shift');
      const t=setTimeout(()=>sound.sfx('shift'),355);
      return ()=>clearTimeout(t);
    }
    const cue=full?'close':f.cue||({draw:'ring',ready:'ring',reflex:'ring',
      supper:'knock',fridge:'fridge',door:'door'})[f.id];
    if(cue){
      const audio=new Audio('/art/stories/td-'+cue+'.wav');
      void audio.play().catch(()=>{});
      return ()=>audio.pause();
    }
  },[f.id,f.cue,full,sound.sfx,sound.muted]);
  const handlers=slide?{
    onPointerDown:e=>{
      if(!e.isPrimary||e.button!==0)return;
      drag.current={x:e.clientX,start:progress};
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove:e=>{
      if(!drag.current)return;
      const dx=e.clientX-drag.current.x;
      const diff=Math.round(150*(gesture==='page'?Math.abs(dx):dx)/e.currentTarget.offsetWidth);
      if(Math.abs(diff)>1)setProgress(Math.max(0,Math.min(100,drag.current.start+diff)));
    },
    onPointerUp:e=>{
      if(drag.current&&(Math.abs(e.clientX-drag.current.x)<6||progress>70))action();
      drag.current=null;
    },
    onPointerCancel:()=>{drag.current=null;},
  }:{};
  return <>
    <HUD clock={time} place={place} stage={stage} backHref={backHref} sound={sound} notify={notify}/>
    {full?<End report={report} restart={restart}/>:title?<Splash start={()=>next()}/>:<>
      {f.meters&&<Status f={f}/>}
      <div className={'td-playfield'+(f.choice?' choice':'')+(slide?' gesture':'')}>
        <div className={'td-prop td-view-'+f.view+(slide?' draggable':'')} {...handlers}>
          <Prop frame={f} progress={progress} next={next} act={action} acted={acted} sound={sound}/>
        </div>
      </div>
      <Dialogue f={f} journal={!acted&&!moving&&progress===0?journal:null} next={useProp?action:next} progress={progress} setProgress={setProgress} animate={action}/>
    </>}
  </>;
}

// Keep the previous picture underneath until the next one has decoded.
function Backdrop({art}){
  const [visible,setVisible]=useState(art);
  const layers=visible===art?[art]:[visible,art];
  return layers.map(name=><img key={name} alt="" draggable={false}
    className={'td-art td-bg-'+name} src={imagePath(name)} decoding="sync"
    onLoad={()=>{if(name===art)setVisible(name);}}/>);
}

export function Landing({finish,replay,...props}){
  const [s,dispatch]=useReducer(advance,null,()=>replay?advance(newStory()):newStory());
  const f=s.frame;
  const done=useRef(false);
  const {sound,report}=props;
  function next(selection){
    if(done.current)return;
    if(f.id==='door'){
      done.current=true;
      finish([],false,recap(s.answers));
    } else {
      sound.sfx(f.gesture==='dial'?'shift':f.choice?'key2':'tap');
      dispatch(selection);
    }
  }
  useEffect(()=>{
    const upcoming={
      rainflight:['tinyroom','storycards'],tinyroom:['dusk'],dusk:['search','watch'],
      watch:['bluecall'],bluecall:['writeplan','dreams'],writeplan:['refused'],
      refused:['supper','listening','after'],walkout:['folio'],
    };
    const preload=f.act===4?['walkout','folio']:upcoming[f.art]||[];
    const buffer=preload.map(name=>{
      const img=new Image();
      img.src=imagePath(name);
      void img.decode().catch(()=>{});
      return img;
    });
    return ()=>{buffer.length=0;};
  },[f.art,f.act]);

  return <div className={'td-scene'+(report?' td-result':f.view==='cover'?' td-title':'')} data-id={report?'result':f.id}>
    <Backdrop art={f.art}/>
    <div className="td-shade"/>
    <Beat key={f.id} f={f} next={next} {...props} journal={<Journal title="落地之后" lead="我从上海飞到伦敦。明早九点，室友小满要和我一起参加艺术学院的开学典礼。" goal={goal} frames={story(s.answers)} cursor={s.index} answers={s.answers}/>}/>
  </div>;
}
