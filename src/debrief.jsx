import React, { useLayoutEffect, useState, useRef } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck, ChevronLeft, ChevronRight,
  CircleAlert, ClipboardList, History, House, Medal, MoreHorizontal, RotateCcw, ShieldCheck,
  Star, Trophy, UserRound, X } from 'lucide-react';
import { api, toRoute } from './ui.jsx';
import { Stars, PosterButton } from './rewards.jsx';
import { Original } from './journal.jsx';
import { SceneArt } from './pages.jsx';
import { ORDER } from './micro.mjs';
import { debrief } from './review-model.mjs';
import './debrief.css';

const destinations={
  '#/library':'返回图鉴','#/map':'闯关地图','#/profile':'返回档案',
  '#/templates':'返回玩法','#/latest':'返回预警',
};
const tabs=[['story','案件复盘',ClipboardList],['mine','我的选择',History],['help','防骗提醒',ShieldCheck]];

function Pages({index,total,change}){
  return <div className="rv-pager">
    <button aria-label="上一条" disabled={!index} onClick={()=>change(index-1)}><ChevronLeft/></button>
    <strong>{index+1} / {total}</strong>
    <button aria-label="下一条" disabled={index+1===total} onClick={()=>change(index+1)}><ChevronRight/></button>
  </div>;
}

// Keep the stage fixed. Very small screens and longer workshop scripts can
// page through the same material without cropping a sentence or scrolling.
function Timeline({rows}){
  const outer=useRef(null),list=useRef(null);
  const [compact,setCompact]=useState(false);
  const [page,setPage]=useState(0);
  useLayoutEffect(()=>{
    const measure=()=>setCompact(list.current.scrollHeight>outer.current.clientHeight+2);
    const size=new ResizeObserver(measure);
    size.observe(outer.current);
    size.observe(list.current);
    measure();
    return ()=>size.disconnect();
  },[rows]);
  const entry=([title,body],i)=><div key={i} className="rv-row">
    <b>{String(i+1).padStart(2,'0')}</b>
    <div><h3>{title}</h3><p>{body}</p></div>
  </div>;
  return <div className="rv-timeline" ref={outer}>
    <div className="rv-list" ref={list} aria-hidden={compact} data-collapse={compact}>{rows.map(entry)}</div>
    {compact&&<div className="rv-page">
      <div aria-live="polite">{entry(rows[page],page)}</div>
      <Pages index={page} total={rows.length} change={setPage}/>
    </div>}
  </div>;
}

function Decisions({review,retry}){
  const [index,change]=useState(review.focus);
  const row=review.decisions[index];
  if(!row)return <p>这一局没有需要回看的选择。</p>;
  return <div className="rv-choices">
    <div className="rv-between">
      <b className={row.risk?'rv-risk':''}>{row.risk?<CircleAlert/>:<History/>}{row.time}　{row.risk?'这里要当心':'当时的选择'}</b>
      <Pages index={index} total={review.decisions.length} change={change}/>
    </div>
    <div key={index} className="rv-choice" aria-live="polite">
      <p>{row.question}</p>
      <strong>你选了「{row.label}」</strong>
      <p>{row.note}</p>
      {row.tip&&<p className="rv-hint">{row.tip}</p>}
    </div>
    <button className="rv-retry" onClick={()=>retry(row.retry)}><RotateCcw/>回到这里重选</button>
  </div>;
}

function More({notify,game,rate,rating}){
  async function submit(value){
    rate(value);
    try{await api('feedback',{rating:value});}
    catch{rate(0);notify('评价没能送出，请稍后再试。');}
  }
  return <div className="rv-more">
    <a href="#/profile"><UserRound/>个人反诈档案<ChevronRight/></a>
    <a href="#/library"><BookOpen/>浏览骗局图鉴<ChevronRight/></a>
    {game.source?.url&&<a target="_blank" rel="noreferrer" href={game.source.url}><ArrowUpRight/>{game.source.label}</a>}
    <div className="rv-rating">{rating?'谢谢你的评价！':'这局对你有帮助吗？'}
      {!rating&&[1,2,3,4,5].map(n=><button key={n} aria-label={n+' 星评价'} onClick={()=>submit(n)}><Star/></button>)}
    </div>
  </div>;
}

export function Debrief(props){
  const {game,report,issues,guideHref,retry,restart,notify,backHref}=props;
  const [tab,setTab]=useState('story');
  const [rating,rate]=useState(0);
  const review=debrief(props);
  const {key,title,quote,label,id,correction}=review;
  const next=ORDER.find(code=>!report.profile.best[code]);
  const fromMap=backHref==='#/map'&&!!game.episode&&id!=='wh-flow'&&key!=='lost';
  const nextHref=fromMap&&next&&next!==game.case.id?toRoute('play',{case:next,from:'map'}):null;
  const medal=report.promotion?'晋级'+report.promotion:report.medals.at(-1);
  const tip=key==='lost'?review.actions[2]:review.actions[0];
  const landing=id==='police';
  const help=review.actions.map((text,i)=>[['先停一下','再查一件事','已经照做了怎么办'][i],text]);
  const backText=destinations[backHref]||(backHref.startsWith('#/create')?'返回编辑':'返回工坊');
  return <section className="rv-wrap" data-outcome={key} aria-label="本局复盘">
    <aside className="rv-left">
      <div className="rv-photo">
        <div className="rv-picture">{landing
          ?key==='lost'?<div className="td35-bag" role="img" aria-label="没来得及打开的画本"/>:<img src="/art/stories/td-folio.png" alt="我画给妈妈的第一张画"/>
          :<SceneArt game={game}/>}
          <span className="rv-case">{game.case.name}</span>
        </div>
        <div className="rv-photo-copy">
          <div className="rv-between"><b className="rv-stamp"><Trophy/>{label}</b><Stars value={report.stars}/></div>
          <h2>{title}</h2>
          <p>{quote}</p>
          {medal&&<strong className="rv-medal"><Medal/>{medal}</strong>}
        </div>
      </div>
      <div className="rv-tools">
        <a className="rv-guide" href={guideHref} target="_blank" rel="noopener" title="打开讲解卡，可下载 PDF"><BookOpenCheck/>讲解卡<ArrowUpRight/></a>
        <PosterButton game={game} report={{stars:report.stars,mistakes:issues,review}} notify={notify}/>
        <button aria-label={tab==='more'?'收起更多选项':'更多选项'} aria-pressed={tab==='more'} title="档案、出处与评价"
          onClick={()=>setTab(tab==='more'?'story':'more')}>{tab==='more'?<X/>:<MoreHorizontal/>}</button>
      </div>
    </aside>
    <div className="rv-paper">
      <nav className="rv-nav" aria-label="复盘内容">
        {tabs.map(([name,text,Icon])=><button key={name} aria-pressed={name===tab} onClick={()=>setTab(name)}><Icon/>{text}</button>)}
        {id?<Original id={id}/>:game.source?.url&&<a href={game.source.url} target="_blank" rel="noreferrer">来源<ArrowUpRight/></a>}
      </nav>
      <div className="rv-content">
        {tab==='story'&&<>
          <Timeline rows={review.moments}/>
          <div className="rv-takeaway"><ShieldCheck/><span>{tip}</span></div>
        </>}
        {tab==='mine'&&<Decisions review={review} retry={retry}/>}
        {tab==='help'&&<Timeline rows={help}/>}
        {tab==='more'&&<More {...{game,notify,rating,rate}}/>}
      </div>
      <footer className="rv-actions">
        <a href={backHref}><House/>{backText}</a>
        {correction&&<button onClick={()=>retry(correction)}><History/>回到关键选择</button>}
        <button onClick={()=>restart(true)}><RotateCcw/>重玩本关</button>
        {nextHref&&<a href={nextHref}>下一关<ArrowRight/></a>}
      </footer>
    </div>
  </section>;
}
