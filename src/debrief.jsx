import React, { useState, useRef } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck, CheckCircle2, ChevronRight,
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
const tabs=[['report','战报',Trophy],['story','案件复盘',ClipboardList],['help','防骗提醒',ShieldCheck],['mine','我的选择',History]];

function ReportGroup({rows,risk=false}){
  if(!rows.length)return null;
  return <div className={'rv-result-group'+(risk?' rv-caution':'')}>
    <h3>{risk?<CircleAlert/>:<CheckCircle2/>}{risk?'这几步有风险':'你做到了'}</h3>
    {rows.map((row,i)=><div key={i} className="rv-result-line">
      <strong>{row.act||'你选了「'+row.label+'」'}</strong>
      <p>{row.note}</p>
      {risk&&row.tip&&<p className="rv-fix">{row.tip}</p>}
    </div>)}
  </div>;
}

function Steps({rows}){
  return <div className="rv-list">{rows.map(([method,detail,reason],i)=>
    <div key={i} className="rv-row">
      <b>{String(i+1).padStart(2,'0')}</b>
      <div><h3>{method}</h3><p>{detail}</p>{reason&&<p className="rv-reason">{reason}</p>}</div>
    </div>)}</div>;
}

function ReportBody({review,retry}){
  return <>
    <section data-section="report">
      <h2><Trophy/>{review.headline}</h2>
      {!review.highlights.length&&<p className="rv-outcome">{review.quote}</p>}
      <ReportGroup rows={review.highlights}/>
      <ReportGroup rows={review.risks} risk/>
    </section>
    <section data-section="story">
      <h2><ClipboardList/>案件复盘</h2>
      <Steps rows={review.methods}/>
    </section>
    <section data-section="help">
      <h2><ShieldCheck/>防骗提醒</h2>
      <Steps rows={review.protection}/>
    </section>
    <section data-section="mine">
      <h2><History/>我的选择</h2>
      {!review.decisions.length&&<p>这局没有需要回看的选择。</p>}
      {review.decisions.map((row,i)=><div className="rv-choice" key={i}>
        <b className={row.risk?'rv-risk':''}>{row.time}　{row.risk?'风险选择':'当时的选择'}</b>
        <p>{row.question}</p>
        <strong>你选了「{row.label}」</strong>
        <p>{row.note}</p>
        {row.tip&&<p className="rv-hint">{row.tip}</p>}
        <button className="rv-retry" onClick={()=>retry(row.retry)}><RotateCcw/>回到这里重选</button>
      </div>)}
    </section>
  </>;
}

// One reading surface; the tabs are shortcuts, including when the extras are open.
function ReadingPane({review,retry,more,close,children,source}){
  const body=useRef(null);
  const [active,setActive]=useState('report');
  function position(node){
    return node.getBoundingClientRect().top-body.current.getBoundingClientRect().top;
  }
  function track(){
    const el=body.current;
    const current=Array.from(el.children).filter(node=>position(node)<=el.clientHeight*.2).at(-1);
    setActive(el.scrollTop+el.clientHeight>=el.scrollHeight-2?'mine':current?.dataset.section||'report');
  }
  function go(name){
    const el=body.current;
    if(el.hidden) {
      close();
      requestAnimationFrame(()=>go(name));
      return;
    }
    const node=el.querySelector('[data-section="'+name+'"]');
    el.scrollTop+=position(node)-parseFloat(getComputedStyle(el).paddingTop);
    track();
    el.focus({preventScroll:true});
  }
  return <>
    <nav className="rv-nav" aria-label="复盘内容">
      {tabs.map(([name,text,Icon])=><button key={name} aria-pressed={!more&&name===active} onClick={()=>go(name)}><Icon/>{text}</button>)}
      {source}
    </nav>
    <div className="rv-read" hidden={more} ref={body} onScroll={track} tabIndex={0} role="region" aria-label="战报、案件复盘与防骗提醒">
      <ReportBody review={review} retry={retry}/>
    </div>
    {more&&<div className="rv-content">{children}</div>}
  </>;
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
  const [more,setMore]=useState(false);
  const [rating,rate]=useState(0);
  const review=debrief(props);
  const {key,title,quote,label,id,correction}=review;
  const next=ORDER.find(code=>!report.profile.best[code]);
  const fromMap=backHref==='#/map'&&!!game.episode&&id!=='wh-flow'&&key!=='lost';
  const nextHref=fromMap&&next&&next!==game.case.id?toRoute('play',{case:next,from:'map'}):null;
  const medal=report.promotion?'晋级'+report.promotion:report.medals.at(-1);
  const landing=id==='police';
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
          <h2>{report.landingRecap?.title.split(' · ')[1]||title}</h2>
          <p>{quote}</p>
          {medal&&<strong className="rv-medal"><Medal/>{medal}</strong>}
        </div>
      </div>
      <div className="rv-tools">
        <a className="rv-guide" href={guideHref} target="_blank" rel="noopener" title="打开讲解卡，可下载 PDF"><BookOpenCheck/>讲解卡<ArrowUpRight/></a>
        <PosterButton game={game} report={{stars:report.stars,mistakes:issues,review}} notify={notify}/>
        <button aria-label={more?'收起更多选项':'更多选项'} aria-pressed={more} title="档案、出处与评价"
          onClick={()=>setMore(!more)}>{more?<X/>:<MoreHorizontal/>}</button>
      </div>
    </aside>
    <div className="rv-paper">
      <ReadingPane review={review} retry={retry} more={more} close={()=>setMore(false)}
        source={id?<Original id={id}/>:game.source?.url&&<a href={game.source.url} target="_blank" rel="noreferrer">来源<ArrowUpRight/></a>}>
        <More {...{game,notify,rating,rate}}/>
      </ReadingPane>
      <footer className="rv-actions">
        <a href={backHref}><House/>{backText}</a>
        {correction&&<button onClick={()=>retry(correction)}><History/>回到关键选择</button>}
        <button onClick={()=>restart(true)}><RotateCcw/>重玩本关</button>
        {nextHref&&<a href={nextHref}>下一关<ArrowRight/></a>}
      </footer>
    </div>
  </section>;
}
