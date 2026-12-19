import React, { useRef, useState } from 'react';
import {
  ArrowRight, ArrowRightLeft, Ban, ChevronLeft, ChevronRight, Fingerprint, Gift, Plane, PlugZap, Power,
  ReceiptText, Scissors, Stamp, Ticket, Unplug,
} from 'lucide-react';
import { glyphs, rewards, same, checkClaims, checkLines } from './episodes.mjs';
import { Numbers, Emblems, Glyph, Prize, Return, sheet } from './cinematic.jsx';

// Going back to inspect another prop should not erase the current desk.
function useDeskValue(desk,key,initial) {
  const [value,setValue]=useState(()=>desk[key]??initial);
  React.useLayoutEffect(()=>{desk[key]=value;},[desk,key,value]);
  return [value,setValue];
}

export function Hangar({data,tokens,back,complete,fail,sfx,desk}) {
  const [order,setOrder]=useDeskValue(desk,'order',[]);
  const [number,setNumber]=useDeskValue(desk,'number',0);
  function choose(id) {
    sfx('tap');
    setOrder(seq=>seq.includes(id)?seq.filter(n=>n!==id):seq.length<3?[...seq,id]:seq);
  }
  return <div className="ep-screen ep-hangar">
    <Return go={back}/>
    <div className="ep-machine">
      <div className="ep-console-title"><Plane/>夜隼杯 <span>赛后机库</span></div>
      <div className="ep-lock">
        <div><small>我的席位</small><Numbers value={number} set={n=>{setNumber(n);sfx('tap');}}/></div>
        <div><small>星核序列</small><div className="ep-slots">
          {[0,1,2].map(i=><button key={i} disabled={order[i]===undefined} onClick={()=>choose(order[i])} aria-label={'第'+(i+1)+'槽'}>
            {order[i]===undefined?'·':<Glyph index={order[i]}/>}</button>)}
        </div></div>
      </div>
      <div className="ep-runes">{data.keys.map(id=><button key={id} aria-label={glyphs[id]} aria-pressed={order.includes(id)}
        onClick={()=>choose(id)}><Glyph index={id}/></button>)}</div>
      <button className="ep-action" disabled={order.length!==3} onClick={()=>{
        if(number===data.pilot&&same(tokens,order))complete();
        else fail('code');
      }}><Fingerprint/>调取战绩</button>
    </div>
  </div>;
}

export function Network({data,back,complete,fail,sfx,desk}) {
  const [cut,setCut]=useDeskValue(desk,'cut',[]);
  const y=i=>i*20+10;
  function change(i) {
    sfx(cut.includes(i)?'shift':'stamp');
    setCut(list=>list.includes(i)?list.filter(j=>j!==i):[...list,i]);
  }
  return <div className="ep-screen">
    <Return go={back}/>
    <div className="ep-machine ep-patch">
      <div className="ep-console-title"><PlugZap/>双人涂装 <span>批量授权</span></div>
      <div className="ep-loom">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {data.lines.map((line,i)=>{
            const port=data.outlets.indexOf(i);
            const d='M 0 '+y(i)+' C 46 '+y(i)+' 54 '+y(port)+' 100 '+y(port);
            return <g key={i} className={cut.includes(i)?'cut':''}>
              <path d={d} stroke="#071832" strokeWidth="10"/>
              <path d={d} stroke="currentColor" strokeWidth="4"/>
              <path className="ep-signal" d={d} stroke="#fff" strokeWidth="2"/>
            </g>;
          })}
        </svg>
        {data.lines.map((line,i)=><button key={i} aria-label={'线路'+(i+1)+' '+line.name+' '+line.id}
          className={'ep-node ep-input'+(cut.includes(i)?' off':'')} style={{gridRow:i+1}} onClick={()=>change(i)} aria-pressed={!cut.includes(i)}>
          <span>{line.name} <b>#{line.id}</b></span>{cut.includes(i)?<Unplug/>:<Scissors/>}
        </button>)}
        {data.outlets.map((id,i)=><div key={i} className={'ep-node ep-output'+(cut.includes(id)?' off':'')} style={{gridRow:i+1}}>
          {data.lines[id].scope}
        </div>)}
      </div>
      <button className="ep-action" onClick={()=>{
        const outcome=checkLines(data,cut);
        if(outcome==='ok') complete();else fail(outcome);
      }}><Power/>执行授权</button>
    </div>
  </div>;
}

// Stamp a path in ticket-local coordinates so a resize never restores the coating.
export function Scratch({data,complete,sfx}) {
  const [scraped,setScraped]=useState(new Set());
  const [coin,setCoin]=useState(null);
  const last=useRef(null);
  function scratch(e) {
    const box=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width*300,y=(e.clientY-box.top)/box.height*90;
    const p=last.current||{x,y};
    const steps=Math.ceil(Math.hypot(x-p.x,y-p.y)/9)||1;
    last.current={x,y};
    setCoin({x,y});
    const ink=new Set(scraped);
    for(let j=1;j<=steps;j++) {
      const a=p.x+(x-p.x)*j/steps,b=p.y+(y-p.y)*j/steps;
      if(a< -25||b< -25||a>325||b>115)continue;
      for(let u=0;u<30;u++)for(let v=0;v<9;v++){
        if((u*10+5-a)**2+(v*10+5-b)**2<25**2)ink.add(v*30+u);
      }
    }
    if(Math.floor(ink.size/36)>Math.floor(scraped.size/36))sfx('tap');
    setScraped(ink);
  }
  const open=scraped.size>=180;
  function reset(){last.current=null;setCoin(null);}
  return <div className="ep-screen ep-desk" style={{backgroundImage:'url('+sheet('counter')+')'}}>
    <div className="ep-ticket">
      <header><span><Ticket/>星湾夏日祭</span><b>№ {data.ticket}</b></header>
      <div className="ep-scratch">
        <span aria-hidden={!open}><Emblems list={data.badges}/></span>
        {!open && <button aria-label="刮开奖券" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);scratch(e);}}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))scratch(e);}} onLostPointerCapture={reset}
          onClick={e=>{if(e.detail===0)setScraped(new Set(Array.from({length:270},(_,i)=>i)));}}>
          <svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="gold" x2="1" y2=".3"><stop stopColor="#e89738"/><stop offset=".5" stopColor="#fff5ac"/><stop offset=".75" stopColor="#ffc75b"/><stop offset="1" stopColor="#ee9637"/></linearGradient>
              <mask id="foil"><rect width="300" height="90" fill="white"/>
                {[...scraped].map(n=><circle key={n} cx={n%30*10+5} cy={Math.floor(n/30)*10+5} r="8" fill="black"/>)}</mask>
            </defs>
            <g mask="url(#foil)">
              <rect width="300" height="90" fill="url(#gold)"/>
              {Array.from({length:32},(_,i)=><path key={i} d={'M'+(i*12-55)+' 0l65 90'} stroke="#fff7d3" strokeWidth="3" opacity=".37"/>)}
              <text x="150" y="54" fontWeight="950" fontSize="26" textAnchor="middle" fill="#975223">刮 奖 区</text>
            </g>
            {coin&&<circle cx={coin.x} cy={coin.y} r="20" stroke="#ffe777" strokeWidth="4" fill="#bb6e28"/>}
          </svg>
        </button>}
      </div>
      <footer><span>入场手环</span><b>已押 ¥{data.deposit}</b></footer>
    </div>
    {open&&<button className="ep-action" onClick={complete}>收好票根 <ChevronRight/></button>}
  </div>;
}

export function FairBoard({data}) {
  return <div className="ep-board">
    <div className="ep-board-head"><Gift/> 夏日祭 · 现场兑奖</div>
    {data.schedule.map(({badges,gift,booth})=>
      <div className="ep-prize-row" key={gift}><Emblems list={badges}/><Prize index={gift}/><b>{booth} 号</b></div>)}
    <footer>实物自取　·　手环原额退押</footer>
  </div>;
}
export function Kiosk({data,back,complete,fail,sfx,desk}) {
  const [gift,setGift]=useDeskValue(desk,'gift',data.other[0]);
  const [turns,setTurns]=useDeskValue(desk,'turns',0);
  const [drag,setDrag]=useState(0);
  const hand=useRef(null);
  const active=(turns%8+8)%8;
  function spin(delta) {
    setTurns(old=>old+delta);sfx('tap');
  }
  function angle(e) {
    const box=e.currentTarget.getBoundingClientRect();
    return Math.atan2(e.clientY-box.top-box.height/2,e.clientX-box.left-box.width/2)*180/Math.PI;
  }
  return <div className="ep-screen ep-desk ep-drum-desk" style={{backgroundImage:'url('+sheet('counter')+')'}}>
    <Return go={back}/>
    <section className="ep-drum" aria-label="兑奖转轮">
      <div className="ep-wheel-frame">
        <div className={'ep-wheel'+(drag?' turning':'')} style={{'--angle':(-45*turns+drag)+'deg'}}
          onPointerDown={e=>{hand.current=angle(e);e.currentTarget.setPointerCapture(e.pointerId);}}
          onPointerMove={e=>{
            if(hand.current===null)return;
            const next=angle(e),delta=(next-hand.current+540)%360-180;
            setDrag(d=>d+delta);hand.current=next;
          }}
          onPointerUp={()=>{if(hand.current!==null){spin(-Math.round(drag/45));setDrag(0);hand.current=null;}}}
          onPointerCancel={()=>{setDrag(0);hand.current=null;}}>
          {data.drum.map((num,i)=><span key={num} style={{'--offset':(i*45)+'deg'}}><b>{num}</b></span>)}
        </div>
        <button className="ep-hub" aria-label={'切换奖品，'+rewards[gift]} onClick={()=>{setGift((gift+1)%3);sfx('coin');}}>
          <Prize key={gift} index={gift}/><ArrowRightLeft/></button>
      </div>
      <div className="ep-window-dial">
        <button aria-label="上一窗口" onClick={()=>spin(-1)}><ChevronLeft/></button>
        <strong aria-live="polite">{data.drum[active]} 号窗口</strong>
        <button aria-label="下一窗口" onClick={()=>spin(1)}><ChevronRight/></button>
      </div>
      <button className="ep-action" onClick={()=>{if(data.drum[active]===data.booth&&gift===data.gift)complete();else fail('ticket');}}>
        <Ticket/>投入票根
      </button>
    </section>
  </div>;
}

export function ClaimDesk({data,back,complete,fail,sfx,desk}) {
  const [stamps,setStamps]=useDeskValue(desk,'stamps',[]);
  const [shown,setShown]=useState(false);
  const [mark,setMark]=useState(null);
  const [drag,setDrag]=useState(0);
  const hand=useRef(null);
  const index=stamps.length, current=data.claims[index];
  const timer=useRef(null);
  React.useEffect(()=>()=>clearTimeout(timer.current),[]);
  function stamp(value) {
    if(mark!==null || timer.current)return;
    setMark(value);sfx('stamp');
    timer.current=setTimeout(()=>{
      timer.current=null;
      const next=[...stamps,value];
      if(next.length<data.claims.length){setStamps(next);setMark(null);return;}
      const outcome=checkClaims(data,next);
      if(outcome==='ok')complete();else fail(outcome);
    },430);
  }
  const realItem=rewards.indexOf(current.item);
  return <div className="ep-screen ep-desk ep-claims" style={{backgroundImage:'url('+sheet('counter')+')'}}>
    {mark===null&&<Return go={back}/>}
    <button className="ep-stub" onClick={()=>setShown(v=>!v)} aria-expanded={shown}><Ticket/>票根</button>
    {shown && <button className="ep-hand" onClick={()=>setShown(false)}>
      <Emblems list={data.badges}/><b>№ {data.ticket}　·　手环 ¥{data.deposit}</b>
    </button>}
    <div className="ep-document" key={index}>
      <div className="ep-slip" style={{transform:'translateX('+drag+'px) rotate('+(drag*.044)+'deg)'}}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hand.current=e.clientX;}}
        onPointerMove={e=>{if(hand.current!==null)setDrag(e.clientX-hand.current);}}
        onPointerUp={e=>{
          if(hand.current===null)return;
          const d=e.clientX-hand.current;
          if(Math.abs(d)>Math.min(80,innerWidth*.17))stamp(d>0);
          setDrag(0);hand.current=null;
        }} onPointerCancel={()=>{setDrag(0);hand.current=null;}}>
        <header><span><ReceiptText/> {current.booth} 号窗口</span><b>№ {current.ticket}</b></header>
        <small>星湾夏日祭　/　{index+1} · {data.claims.length}</small>
        <h2>{current.title}</h2>
        <div className="ep-flow"><b>{current.from}</b><span>{realItem<0?current.item:<Prize index={realItem}/>}<ArrowRight/></span><b>{current.to}</b></div>
        <div className="ep-perf"><i/><span>电子存根联</span></div>
        {mark!==null && <strong className={'ep-seal '+(mark?'accept':'reject')}>{mark?'签 收':'作 废'}</strong>}
      </div>
    </div>
    <div className="ep-stamps">
      <button onClick={()=>stamp(false)} disabled={mark!==null}><Ban/>作废</button>
      <button onClick={()=>stamp(true)} disabled={mark!==null}><Stamp/>签收</button>
    </div>
  </div>;
}
