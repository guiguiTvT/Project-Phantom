import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, AudioLines, ChevronsRight,
  FileText, Fingerprint, Gamepad2, Gift, Layers, Phone, Play, RotateCcw, Ticket, Wallet,
  Monitor, Smartphone, Pin, Receipt, Bell, ArrowLeftRight, Camera, ArrowDown, ZoomIn,
} from 'lucide-react';
import { HUD, sheet } from './cinematic.jsx';
import { Status, Dialogue } from './landing.jsx';
import { Debrief } from './debrief.jsx';
import { SceneArt } from './pages.jsx';
import { makeFlight } from './episodes.mjs';
import { ORDER } from './micro.mjs';
import { unfold } from './story-core.mjs';
import { Journal } from './journal.jsx';
import { roles } from './story-roles.mjs';
import './book.css';

import { workshopActivity } from './workshop-activity.mjs';
const BookBoard=lazy(()=>import('./book-board.jsx').then(m=>({default:m.BookBoard})));
const Flight=lazy(()=>import('./flight.jsx').then(m=>({default:m.Flight})));
const plates=['dorm','home','office','night','campus','hall','gate','market','gig','tea','car','sofa','library','desk','park','phone'];
const plateSrc=i=>sheet('story-panels-'+(1+Math.floor(i/4)));
function Backdrop({art,game}){
  const index=plates.indexOf(art);
  if(art==='cut'||game.scene.artId)return <div className="bk-background bk-close"><SceneArt game={game}/></div>;
  if(index<0)return <img className="td-art" src={sheet(art)} alt=""/>;
  return <div className="bk-background" aria-hidden="true"><div className="bk-crop">
    <img style={{left:index%2?'-100%':0,top:index%4>1?'-100%':0}} src={plateSrc(index)} alt=""/>
  </div></div>;
}

function Cover({book,start,number,role}){
  const length=Array.from(book.title).length;
  const split=Math.ceil(length/2);
  return <section className="td-cover">
    <div className="td-slug"><Gamepad2/>{number}　/　{role||book.script?.role||"反诈游戏工坊"}</div>
    <h1 className={length>9?'bk-long-title':''} style={{'--chars':Math.max(4,length>9?split:length)}}>{book.title.slice(0,split)}<span>{book.title.slice(split)}</span></h1>
    <div className="td-hook">{book.goal}</div>
    <p>{book.lead}</p>
    <button className="td-start" onClick={()=>start()}><Play fill="currentColor"/>开始<ArrowRight/></button>
    <small>人物与交易均为虚构</small>
  </section>;
}

const icons={photo:Camera,ticket:Ticket,scratch:Gift,paper:FileText,match:Layers,cash:Wallet,call:Phone,
  switch:Fingerprint,cut:Fingerprint,audio:AudioLines,screen:Monitor,notice:Pin,ledger:Receipt};
const tones={paper:'shift',scratch:'prize',ticket:'stamp',cash:'coin',audio:'key2',match:'shift',call:'key0'};
function Mirror({opened,full}){
  const screen=(mine,privateView)=><span className="bk-phone">
    <b>{mine?<Smartphone/>:<Monitor/>}{mine?'我的手机':'对方画面'}</b>
    <span className={'bk-display'+(privateView?' wallet':'')}>
      {privateView?<><Bell/> 新通知<i/><Wallet/> 钱包 · ••68</>:<><Receipt/> 我的订单<i/>工单 4371</>}
    </span>
  </span>;
  return <span className="bk-side">{screen(true,opened)}<ArrowLeftRight/>{screen(false,opened&&full)}</span>;
}

function MoneyTrail({spent}){
  return <div className="td-playfield bk-playfield">
    <section className="bk-prop bk-trail" aria-label="资金去向">
      <div className="bk-ribbon"><Receipt/>民警和我核对的资金去向</div>
      <div className="bk-transfer">
        <b>陈女士<span>被骗 28,000 元</span></b>
        <div><ArrowDown/>转入我的银行卡</div>
        <b>我的卡<span>收到 28,000 元</span></b>
        {spent?<><div><ArrowDown/>刷卡消费</div>
          <b className="bk-paid">顺通汽配<span>收到 20,000 元</span></b></>:
          <div className="bk-held">我没有刷卡，钱还在卡里</div>}
      </div>
      <strong>{spent?'剩下的 8,000 元也是陈女士的钱':'这 28,000 元全是陈女士的钱'}</strong>
    </section>
  </div>;
}

function Prop({f,opened,open,replay}){
  const [scratched,setScratched]=useState([]);
  const [swipe,setSwipe]=useState(0);
  const drag=useRef(null);
  const {kind}=f;
  const Icon=icons[kind];
  const finger=kind==='scratch',flip=['ticket','paper','cash','match'].includes(kind);
  const interactive=finger||flip;
  function rub(e){
    if(!drag.current||opened)return;
    const rect=e.currentTarget.getBoundingClientRect();
    const p=(e.clientX-rect.left)/rect.width;
    if(finger){
      const idx=Math.floor(p*15);
      setScratched(old=>[...new Set([...old,idx,idx-1,idx+1])].filter(x=>x>=0&&x<15));
    }else setSwipe(Math.min(1,Math.abs(e.clientX-drag.current)/rect.width*1.6));
  }
  useEffect(()=>{if(!opened&&(scratched.length>=10||swipe>=.92))open();},[swipe,scratched,opened]);
  const onward=<span className="bk-onward">继续<ChevronsRight/></span>;
  if(kind==='audio'&&opened)return <div className="td-playfield bk-playfield">
    <div className="bk-prop bk-audio is-open">
      <div className="bk-ribbon"><Icon/>{f.label}</div>
      <div className="bk-body"><strong>{f.front}</strong><span>{f.back}</span>
        <div className="bk-voice-actions">
          <button onClick={replay}><RotateCcw/>重听</button>
          <button onClick={open}>继续<ChevronsRight/></button>
        </div>
      </div>
    </div>
  </div>;
  if(kind==='photo')return <div className="td-playfield bk-playfield">
    <button className={'bk-prop bk-photo'+(opened?' is-open':'')} aria-label={opened?'继续':f.action} onClick={open}>
      <span className="bk-ribbon"><Camera/>{f.label}{opened&&onward}</span>
      <span className="bk-snapshot"><img src="/art/stories/print-shop-photo.png" alt="印花店的工作台上，蓝书包印着一只歪耳朵的黄猫，旁边放着一盆薄荷"/></span>
      <span className="bk-image-title">{opened?f.back:<><ZoomIn/>{f.action}</>}</span>
    </button>
  </div>;
  return <div className="td-playfield bk-playfield">
    <button className={'bk-prop bk-'+kind+(opened?' is-open':'')} aria-label={opened?'继续':f.action}
      style={{'--slide':opened?1:swipe}}
      onPointerDown={e=>{if(!interactive||!e.isPrimary||opened)return;drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);rub(e);}}
      onPointerMove={rub} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onClick={open}>
      <span className="bk-ribbon"><Icon/>{f.label}{opened?onward:<><i/><i/><i/></>}</span>
      <span className={f.details?"bk-body bk-detailed":"bk-body"}>
        {kind==='call'&&<span className="bk-caller"><Phone fill="currentColor"/></span>}
        {kind==='audio'&&<span className="bk-wave">{[2,4,1,3,6,8,2,4,7,10,5,1,2,6,3,1,4,2].map((v,i)=><i key={i} style={{height:v*10+'%',animationDelay:i*-.1+'s'}}/>)}</span>}
        {kind==='screen'?<Mirror opened={opened} full={f.label.includes('全部')}/>:<>
          <strong>{f.front}</strong>
          {kind==='ledger'&&<span className="bk-entries"><span>兼职报酬<b>＋12</b></span><span>任务垫款<b>−30</b></span></span>}
          {kind==='notice'&&<span className="bk-replies">{opened?'群消息已更新':'群友正在输入…'}</span>}
        </>}
        {opened&&f.details?<span className="bk-fields">
          {f.details.map(([label,value])=><span key={label}>{label}<b>{value}</b></span>)}
        </span>:kind==='ticket'&&<span className="bk-barcode"/>}
        {['cut','switch'].includes(kind)&&<span className="bk-knob"><i/></span>}
        <span className="bk-flap">
          <span aria-hidden={!opened}>{f.back}</span>
          {finger?<span className="bk-foil">{Array.from({length:15},(_,i)=><i key={i} style={{opacity:opened||scratched.includes(i)?0:1}}/>)}</span>
            :<span className="bk-cover-seal">{f.action}<ChevronsRight/></span>}
        </span>
      </span>
    </button>
  </div>;
}

function Beat({f,next,sound,game,session,fail,journal}){
  const [opened,setOpened]=useState(false);
  const acted=useRef(false);
  const hasItem=!!icons[f.kind];
  const voice=useRef(null);
  const blockReclick=useRef(0);
  function playVoice(){
    if(sound.muted)return;
    const name=game.case.id==='ai-voice'?(f.label.startsWith('素材库')?'archive':'new'):game.case.id==='refund'?'ear':'dad';
    voice.current?.pause();
    const player=voice.current=new Audio('/art/stories/bk-'+name+'.wav');
    void player.play().catch(()=>{});
  }
  useEffect(()=>()=>voice.current?.pause(),[sound.muted]);
  const race=f.kind==='race';
  const flight=useMemo(()=>race?makeFlight(session):null,[session,race]);
  const advance=key=>{
    if(acted.current)return;
    if(hasItem&&!opened){
      setOpened(true);
      if(f.kind==='audio')playVoice();
      else sound.sfx(tones[f.kind]||'stamp');
      return;
    }
    acted.current=true;
    next(key);
  };
  useEffect(()=>{
    if(f.kind==='board'||race)return;
    function press(e){
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('dialog,.jr-open'))return;
      if(f.choice&&/^[ab12]$/i.test(e.key)){
        e.preventDefault();advance(/^[a1]$/i.test(e.key)?'A':'B');
      }else if(!f.choice&&!e.target.closest('button,a,input')&&[' ','ArrowRight','Enter'].includes(e.key)){
        e.preventDefault();advance();
      }
    }
    window.addEventListener('keydown',press);
    return ()=>window.removeEventListener('keydown',press);
  });
  if(race)return <><Flight data={flight} sfx={sound.sfx} done={()=>advance()}/>
    <button className="bk-autopilot" onClick={()=>advance()}>自动驾驶 <ChevronsRight/></button></>;
  if(f.kind==='board')return <BookBoard {...{f,game,session,sound,fail,next:advance}}/>;
  if(f.kind==='cover')return <Cover book={game.book} start={advance} number={chapterNumber(game)} role={roles[caseKey(game)]}/>;
  return <>
    {f.meters&&<Status f={f} objective={f.objective||game.book.goal}/>}
    {f.delta&&(f.delta.pressure!==0||f.delta.initiative!==0)&&<span className="bk-score-announcement" role="status">
      {[['压力',f.delta.pressure],['主动权',f.delta.initiative]].filter(([,d])=>d).map(([label,d])=>label+(d>0?'增加':'减少')+Math.abs(d)).join('，')}
    </span>}
    {f.trail&&<MoneyTrail spent={f.trail==='spent'}/>}
    {hasItem&&<Prop f={f} opened={opened} replay={playVoice} open={()=>{if(performance.now()>blockReclick.current){blockReclick.current=performance.now()+350;advance();}}}/>}
    <Dialogue journal={journal} propOwnsAction={hasItem} f={!opened&&f.before?{...f,line:f.before}:f} next={advance}/>
  </>;
}
const caseKey=game=>game.edition==='workshop'?null:game.alert==='wh-flow'?'wh-flow':game.case.id;
const chapterNumber=game=>game.alert==='wh-flow'?'预警番外':game.episode?'第 '+(ORDER.indexOf(game.case.id)+1)+' 关':game.template.name;
export function BookPlayer(props){
  const {game,session,stage,backHref,sound,notify,report,finish,correct}=props;
  const [cursor,setCursor]=useState(props.replay?1:0);
  const [answers,setAnswers]=useState([]);
  const [failures,setFailures]=useState({});
  const [activity,setActivity]=useState(null);
  const {frames,issues,records,outcome}=useMemo(()=>unfold(game.book,answers,failures),[game.book,answers,failures]);
  const f=activity || frames[cursor];
  function next(key){
    // Open one optional view of existing evidence before the final decision.
    // It never writes to the script, the answer log or the ending calculation.
    if(activity)setActivity(null);
    else if(game.edition==='workshop' && game.book.script && frames[cursor+1]?.choice===3){
      setActivity({...frames[cursor],...workshopActivity(game,game.book),id:'workshop-activity'});
      return;
    }
    if(f.last){finish(issues);return;}
    if(f.choice){
      if(!['A','B'].includes(key))return;
      setAnswers(a=>[...a,key]);
    }
    sound.sfx(f.choice?'key2':f.kind?'shift':'tap');
    setCursor(cursor+1);
  }
  function retry({step,choice}){
    const index=frames.findIndex(v=>choice?v.choice===choice:v.kind==='board'&&v.step===step);
    if(index<0){props.restart(true);return;}
    setAnswers(answers.slice(0,frames.slice(0,index).filter(v=>v.choice).length));
    setFailures(Object.fromEntries(Object.entries(failures).filter(([i])=>frames.slice(0,index).some(v=>v.kind==='board'&&v.step===Number(i)))));
    setCursor(index);
    correct();
  }
  useEffect(()=>{
    const art=frames[cursor+1]?.art;
    if(art&&art!==f.art&&!game.scene.artId){
      const pic=new Image();
      pic.src=art==='cut'?(game.case.art===null?'/art/cases/'+game.case.id+'.webp':'/art/case-panels.webp'):
        plates.includes(art)?plateSrc(plates.indexOf(art)):sheet(art);
    }
  },[frames,cursor,f.art,game.case]);
  const mode=report?'td-result':!cursor?'td-title':f.kind==='board'?'bk-activity':'';
  return <div className={'td-scene bk-scene '+mode} data-id={report?'result':f.id}
    data-pressure={f.delta?.pressure||undefined} data-initiative={f.delta?.initiative||undefined}
    data-chapter={game.book.endings?"authored":undefined} data-drama={game.book.script||game.book.endings?'true':undefined} data-case={game.case.id} data-kind={f.kind||(f.choice?'choice':'line')}>
    <Backdrop art={f.art} game={game}/>
    <div className="td-shade"/>
    <HUD clock={f.time} place={report?chapterNumber(game):f.place} {...{stage,backHref,sound,notify}}/>
    {report?<Debrief {...props} frames={frames} outcome={outcome} issues={issues} records={records} retry={retry}/>:
      <Suspense key={activity?'activity':cursor} fallback={<span className="bk-loading">准备中…</span>}>
        <Beat {...{f,next,sound,game,session}}
          journal={<Journal title={game.book.title} lead={game.book.lead} goal={game.book.goal} frames={frames} cursor={cursor} answers={[null,...answers]}/>}
          fail={issue=>setFailures(old=>({...old,[issue.step]:issue}))}/>
      </Suspense>}
  </div>;
}
