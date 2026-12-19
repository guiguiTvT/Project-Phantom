import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, AudioLines, BadgeCheck, BookOpen, Check, ChevronRight, ChevronsRight, CircleAlert,
  FileText, Fingerprint, Gamepad2, Gift, Layers, Phone, Play, RotateCcw, Star, Ticket, Wallet,
  Monitor, Smartphone, Pin, Receipt, Bell, ArrowLeftRight,
} from 'lucide-react';
import { HUD, sheet } from './cinematic.jsx';
import { Status, Dialogue } from './landing.jsx';
import { api, toRoute } from './ui.jsx';
import { Stars, PosterButton } from './rewards.jsx';
import { SceneArt } from './pages.jsx';
import { makeFlight } from './episodes.mjs';
import { ORDER } from './micro.mjs';
import { unfold } from './story-core.mjs';
import { Journal, Original } from './journal.jsx';
import { roles } from './story-roles.mjs';
import './book.css';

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
    <div className="td-slug"><Gamepad2/>{number}　/　{role||"反诈游戏工坊"}</div>
    <h1 className={length>9?'bk-long-title':''} style={{'--chars':Math.max(4,length>9?split:length)}}>{book.title.slice(0,split)}<span>{book.title.slice(split)}</span></h1>
    <div className="td-hook">{book.goal}</div>
    <p>{book.lead}</p>
    <button className="td-start" onClick={()=>start()}><Play fill="currentColor"/>开始<ArrowRight/></button>
    <small>{role?"取材于公开案例":"情景演练"}　·　人物与交易均为虚构</small>
  </section>;
}

const icons={ticket:Ticket,scratch:Gift,paper:FileText,match:Layers,cash:Wallet,call:Phone,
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
  return <div className="td-playfield bk-playfield">
    <button className={'bk-prop bk-'+kind+(opened?' is-open':'')} aria-label={opened?(kind==='audio'?'重新播放':'看完了'):f.action}
      style={{'--slide':opened?1:swipe}}
      onPointerDown={e=>{if(!interactive||!e.isPrimary||opened)return;drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);rub(e);}}
      onPointerMove={rub} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onClick={e=>{if(opened&&kind==='audio'){replay();return;}open();}}>
      <span className="bk-ribbon"><Icon/>{f.label}<i/><i/><i/></span>
      <span className="bk-body">
        {kind==='call'&&<span className="bk-caller"><Phone fill="currentColor"/></span>}
        {kind==='audio'&&<span className="bk-wave">{[2,4,1,3,6,8,2,4,7,10,5,1,2,6,3,1,4,2].map((v,i)=><i key={i} style={{height:v*10+'%',animationDelay:i*-.1+'s'}}/>)}</span>}
        {kind==='screen'?<Mirror opened={opened} full={f.label.includes('全部')}/>:<>
          <strong>{f.front}</strong>
          {kind==='ledger'&&<span className="bk-entries"><span>兼职报酬<b>＋12</b></span><span>任务垫款<b>−30</b></span></span>}
          {kind==='notice'&&<span className="bk-replies">{opened?'群消息已更新':'群友正在输入…'}</span>}
        </>}
        {kind==='ticket'&&<span className="bk-barcode"/>}
        {['cut','switch'].includes(kind)&&<span className="bk-knob"><i/></span>}
        <span className="bk-flap">
          <span aria-hidden={!opened}>{f.back}{kind==='audio'&&opened&&<RotateCcw/>}</span>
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
    {f.meters&&<Status f={f} objective={game.book.goal}/>}
    {hasItem&&<Prop f={f} opened={opened} replay={playVoice} open={()=>{if(performance.now()>blockReclick.current){blockReclick.current=performance.now()+350;advance();}}}/>}
    <Dialogue journal={journal} f={opened?{...f,action:'继续'}:f.before?{...f,line:f.before}:f} next={advance}/>
  </>;
}
const caseKey=game=>game.edition==='workshop'?null:game.alert==='wh-flow'?'wh-flow':game.case.id;
const chapterNumber=game=>game.alert==='wh-flow'?'预警番外':game.episode?'第 '+(ORDER.indexOf(game.case.id)+1)+' 关':game.template.name;
function Result({game,report,records,issues,retry,restart,guideHref,backHref,notify}){
  const [index,setIndex]=useState(0);
  const [details,setDetails]=useState(false);
  const [rating,setRating]=useState(0);
  const issue=issues[index];
  const next=ORDER.find(id=>!report.profile.best[id]);
  const toNext=game.episode&&game.alert!=='wh-flow'&&next;
  const medal=report.medals.includes(game.book.badge)?game.book.badge:report.medals.at(-1);
  const good=records.filter(r=>!r.issue).slice(-2);
  const post=async value=>{
    setRating(value);
    try{await api('feedback',{rating:value});}catch{setRating(0);notify('请稍后重试。');}
  };
  return <section className="td-end bk-end">
    <div className="td-print"><SceneArt game={game}/><span>{game.book.title}</span></div>
    <div className="td-receipt">
      <div className="td-resultline"><Stars value={report.stars}/> {chapterNumber(game)}　+{report.earned} 积分
        {roles[caseKey(game)]&&<Original id={caseKey(game)}/>}
        <button className="bk-info" onClick={()=>setDetails(!details)}>{details?'返回':'更多'}<BookOpen/></button></div>
      <h2>{game.case.name}</h2>
      {details?<div className="bk-more">
        <a href={guideHref}>讲解卡 <ChevronRight/></a><a href="#/profile">我的档案 <ChevronRight/></a>
        <PosterButton game={game} report={{stars:report.stars,points:report.earned,mistakes:issues}} notify={notify}/>
        <a target="_blank" rel="noreferrer" href={game.source.url}>防范依据 ↗</a>
        <div>{rating?'谢谢你的评价！':'这局对你有帮助吗？'}{!rating&&[1,2,3,4,5].map(n=><button key={n} aria-label={n+' 星评价'} onClick={()=>post(n)}><Star/></button>)}</div>
      </div>:<>
        {medal&&<div className="td-fact"><BadgeCheck/>解锁「{medal}」{report.promotion?'　晋级'+report.promotion:''}</div>}
        {issue?<><div className="td-fact bk-risk"><CircleAlert/>{issue.action}
          {issues.length>1&&<button className="bk-info" onClick={()=>setIndex((index+1)%issues.length)}>{index+1}/{issues.length}<ChevronRight/></button>}</div>
          <div className="td-fact">{issue.consequence}</div></>:
          good.map((row,i)=><div className="td-fact" key={i}><Check/>{row.label}</div>)}
        <div className="td-remind">{issue?.fix||game.book.lesson}</div>
      </>}
      <div className="td-actions">
        <button onClick={()=>issue?retry(issue):restart(true)}><RotateCcw/>{issue?'回到这一步':'再玩一次'}</button>
        <button onClick={()=>{location.hash=toNext?toRoute('play',{case:next,from:'map'}):backHref;}}>{toNext?'下一关':'结束'}<ArrowRight/></button>
      </div>
    </div>
  </section>;
}

export function BookPlayer(props){
  const {game,session,stage,backHref,sound,notify,report,finish,correct}=props;
  const [cursor,setCursor]=useState(props.replay?1:0);
  const [answers,setAnswers]=useState([]);
  const [failures,setFailures]=useState({});
  const {frames,issues,records}=useMemo(()=>unfold(game.book,answers,failures),[game.book,answers,failures]);
  const f=frames[cursor];
  function next(key){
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
    data-case={game.case.id} data-kind={f.kind||(f.choice?'choice':'line')}>
    <Backdrop art={f.art} game={game}/>
    <div className="td-shade"/>
    <HUD clock={f.time} place={report?chapterNumber(game):f.place} {...{stage,backHref,sound,notify}}/>
    {report?<Result {...props} issues={issues} records={records} retry={retry}/>:
      <Suspense key={cursor} fallback={<span className="bk-loading">准备中…</span>}>
        <Beat {...{f,next,sound,game,session}}
          journal={<Journal title={game.book.title} lead={game.book.lead} goal={game.book.goal} frames={frames} cursor={cursor} answers={[null,...answers]}/>}
          fail={issue=>setFailures(old=>({...old,[issue.step]:issue}))}/>
      </Suspense>}
  </div>;
}
