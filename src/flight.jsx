import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Pause, Play, RotateCcw, TriangleAlert } from 'lucide-react';
import { flyThrough } from './episodes.mjs';
import { Emblems, Glyph, sheet } from './cinematic.jsx';

// All collision tests and drawing use the same timeline. Only changes to the HUD require a React render.
const empty=()=>({hull:3,tokens:[],combo:0,hit:false,collect:false});
const start=()=>({elapsed:0,lane:1,x:1,index:0,stats:empty()});
const travel=1880;
export function Jet() {
  return <svg id="night-falcon" className="ep-jet" viewBox="0 0 230 145" aria-hidden="true">
    <defs>
      <linearGradient id="thrust" x2="0" y2="1"><stop stopColor="#fff"/><stop offset=".33" stopColor="#00faff"/><stop offset="1" stopColor="#0df" stopOpacity="0"/></linearGradient>
      <linearGradient id="hull"><stop stopColor="#a2acfc"/><stop offset=".46" stopColor="white"/><stop offset=".6" stopColor="#5e93f6"/><stop offset="1" stopColor="#263889"/></linearGradient>
      <g id="jetWing" stroke="#111742" strokeWidth="2" strokeLinejoin="round">
        <path d="M101 52L4 88L9 98L89 88L109 67Z" fill="url(#hull)"/>
        <path d="M65 66L9 97L54 91Z" fill="#2849ba"/><path d="M18 83L2 55L5 95L22 91Z" fill="#69caff"/>
        <path d="M87 69L54 13L65 80L87 92H102Z" fill="#3046a4"/>
        <path d="M61 38L78 70L67 66Z" fill="#fc8126" stroke="none"/>
        <path d="M91 48L68 81L72 97L106 96L108 79Z" fill="url(#hull)"/>
        <path d="M72 84L104 84L101 98H75Z" fill="#0e2252"/>
        <path d="M76 89L100 89L98 96H79Z" fill="white" stroke="#00faff" strokeWidth="3"/>
        <path d="M78 98L71 145H102L99 98Z" fill="url(#thrust)" stroke="none"/>
      </g>
    </defs>
    <use href="#jetWing"/><use href="#jetWing" transform="translate(230) scale(-1 1)"/>
    <path d="M115 4L93 70L99 94L115 103L131 94L137 70Z" stroke="#131642" strokeWidth="3" fill="url(#hull)"/>
    <path d="M115 29Q104 39 104 64L115 59L126 64Q126 39 115 29Z" fill="#142f7a" stroke="#01e9fd" strokeWidth="2"/>
    <path d="M102 72L115 80L128 72L115 94Z" fill="#ff6e32" stroke="#332464" strokeWidth="2"/>
  </svg>;
}
export function Flight({data,done,sfx}) {
  const [mode,setMode]=useState('ready');
  const [stats,setStats]=useState(empty);
  const [wave,setWave]=useState(0);
  const track=useRef(null),ship=useRef(null),nodes=useRef([]),bar=useRef(null);
  const state=useRef(start());
  const callbacks=useRef({done,sfx});
  callbacks.current={done,sfx};
  function steer(to) {
    const flight=state.current;
    const next=Math.min(2,Math.max(0,to));
    if(next!==flight.lane){flight.lane=next;callbacks.current.sfx('tap');}
  }
  function begin() {
    if(mode!=='pause') {
      state.current=start();setStats(state.current.stats);setWave(0);
      nodes.current.forEach(el=>el.style.opacity='0');
      ship.current.style.transform='';
    }
    sfx('shift');setMode('flying');
  }
  useEffect(()=>{
    if(mode!=='flying') return;
    let raf,prev;
    const s=state.current;
    const freeze=()=>setMode('pause');
    const pause=()=>{if(document.hidden)freeze();};
    function key(e) {
      if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key)){
        e.preventDefault();
        if(!e.repeat) steer(s.lane+(['a','A','ArrowLeft'].includes(e.key)?-1:1));
      }
      if(e.key==='Escape'||e.key==='p')freeze();
    }
    function draw(time) {
      const dt=prev==null?0:Math.min(65,time-prev);
      prev=time;s.elapsed+=dt;
      s.x+=(s.lane-s.x)*(1-Math.exp(-dt/53));
      const {width:w,height:h}=track.current.getBoundingClientRect();
      ship.current.style.transform='translate3d('+((s.x-1)*w*.272)+'px,0,0) rotate('+((s.lane-s.x)*14)+'deg)';
      bar.current.style.transform='scaleX('+Math.min(1,s.elapsed/data.waves.at(-1).at)+')';
      for(let i=s.index;i<data.waves.length;i++) {
        const item=data.waves[i];
        const t=1-(item.at-s.elapsed)/travel;
        if(t<0)break;
        const z=.12*t+.88*t*t;
        const node=nodes.current[i];
        node.style.opacity=String(Math.min(1,t*5));
        node.style.transform='translate3d(0,'+(h*.365*z)+'px,0) scale('+(.05+z*.95)+')';
        if(t<1)continue;
        node.style.opacity='0';
        s.stats=flyThrough(s.stats,item,s.lane);s.index++; setStats(s.stats);setWave(s.index);
        if(s.stats.hit) callbacks.current.sfx('hit');
        if(s.stats.collect) callbacks.current.sfx('coin');
        if(s.stats.hull<=0 || s.index===data.waves.length) {
          if(s.stats.hull>0 && s.stats.tokens.length===3) callbacks.current.done(s.stats.tokens);
          else setMode('lost');
          return;
        }
      }
      raf=requestAnimationFrame(draw);
    }
    document.addEventListener('keydown',key);
    document.addEventListener('visibilitychange',pause);
    window.addEventListener('blur',freeze);
    raf=requestAnimationFrame(draw);
    return ()=>{
      window.removeEventListener('blur',freeze);
      document.removeEventListener('visibilitychange',pause);
      document.removeEventListener('keydown',key);
      cancelAnimationFrame(raf);
    };
  },[mode,data]);
  function touch(e) {
    const rect=track.current.getBoundingClientRect();
    steer(Math.floor((e.clientX-rect.left)/rect.width*3));
  }
  const live=mode==='flying';
  return <section ref={track} className={'ep-race '+mode} aria-label="夜隼杯飞行赛" style={{backgroundImage:'url('+sheet('runway')+')'}}>
    <div className="ep-road" onPointerDown={e=>{if(live){e.currentTarget.setPointerCapture(e.pointerId);touch(e);}}}
      onPointerMove={e=>{if(live&&e.currentTarget.hasPointerCapture(e.pointerId))touch(e);}}>
      <i/><i/>{[0,1,2,3,4,5].map(i=><b key={i} style={{animationDelay:-i*.28+'s'}}/>)}
    </div>
    {data.waves.map((wave,i)=><div key={i} className="ep-wave" ref={el=>{nodes.current[i]=el;}}>
      {[0,1,2].map(lane=><div key={lane}>
        {wave.blocks.includes(lane)?<span className="ep-barricade"><TriangleAlert/></span>:
          wave.lane===lane && wave.symbol!==null?<Glyph index={wave.symbol}/>:null}
      </div>)}
    </div>)}
    <div ref={ship} className="ep-ship"><Jet/></div>
    {stats.hit&&<div className="ep-crash" key={wave}/>}
    <div className="ep-lap">
      <span className="ep-hearts">{[1,2,3].map(n=><Heart key={n} fill={n<=stats.hull?'#ff486c':'none'}/>)}</span>
      <span className="ep-distance"><i ref={bar}/></span>
      <Emblems list={stats.tokens}/><b>{stats.tokens.length} / 3</b>
      {live && <button onClick={()=>setMode('pause')} aria-label="暂停"><Pause/></button>}
    </div>
    {live ? <div className="ep-steer">
      <button aria-label="向左" onClick={()=>steer(state.current.lane-1)}><ChevronLeft/></button>
      <button aria-label="向右" onClick={()=>steer(state.current.lane+1)}><ChevronRight/></button>
    </div>:<div className="ep-gridline">
      <strong>{mode==='lost'?stats.hull<=0?'机体损毁':'星核不足':mode==='pause'?'暂停':'夜隼杯'}</strong>
      <button className="ep-action" onClick={begin}>{mode==='lost'?<RotateCcw/>:<Play fill="currentColor"/>}
        {mode==='lost'?'重赛':mode==='pause'?'继续':'起飞'}</button>
    </div>}
  </section>;
}
