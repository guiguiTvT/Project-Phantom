import { episodes, titleFor } from './episodes.mjs';
import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, BookOpen, Check, ChevronRight, Clock, Flame, LockKeyhole, Medal, Sparkles, Trophy } from 'lucide-react';
import { CASE_BY_ID, CATEGORY_BY_ID, FEATURED_CASES, SCENES } from './data.mjs';
import { TIERS, ORDER, FORMATS, defaultFormat, formatFor, unlockedTier } from './micro.mjs';
import { Button, Chip, Empty, Icon, SectionHeading, api, readLocal, toRoute } from './ui.jsx';
import { CaseArt, CaseDetails } from './pages.jsx';
import { AlertDetail, AlertGrid, AlertWall, WALL_TINTS, alertLink } from './wall.jsx';
import { getProfile, Stars } from './rewards.jsx';
import { seedAlerts } from './seeds.mjs';

const play = (id,from='map',template=defaultFormat(id)) => toRoute('play',{case:id,template,from});
const replay = item => item.remoteId ? toRoute('play/'+item.remoteId,{from:'profile'}) : toRoute('play',{case:item.caseId,template:item.format,from:'profile',run:item.runId || item.id});
function useAlerts() {
  const [feed,setFeed] = useState({items:seedAlerts,loading:true});
  useEffect(() => {
    let alive=true;
    async function load() {
      try {
        const data = await api('alerts');
        if (alive) setFeed(data);
      } catch { if (alive) setFeed({items:seedAlerts, offline:true}); }
    }
    void load();
    const timer = setInterval(load,60000);
    return () => { alive=false; clearInterval(timer); };
  },[]);
  return feed;
}

// Only trim the last full stop on the home page. Detail views keep the original text.
const homeCaption = text => text?.trimEnd().replace(/[。．.]$/, '');

function AlertCards({ items }) {
  const [detail,setDetail] = useState(null);
  return <>
    <div className="chapter-list">{items.map((item,index) => {
      const card=CASE_BY_ID[item.caseId];
      return <article className="chapter-card" key={item.id} style={{'--i':Math.min(index,6)}}>
        <button className="chapter-cover" onClick={() => setDetail(item)} aria-label={'阅读'+item.title}>
          <CaseArt card={card}/><span className="chapter-no">{String(index+1).padStart(2,'0')}</span>
        </button>
        <div className="chapter-copy">
          <div className="chapter-meta"><span><Flame size={14}/>{item.source}</span><time>{item.date}</time></div>
          <h3><button onClick={() => setDetail(item)}>{item.title}</button></h3>
          <p>{homeCaption(item.summary)}</p>
          <span className="chapter-case"><Icon name="shield" size={13}/>{card.name}</span>
        </div>
        <div className="chapter-side">
          <a className="chapter-play" href={alertLink(item)} aria-label={'玩一局：'+item.title}><ArrowRight size={20}/></a>
          <button className="chapter-read" onClick={() => setDetail(item)}>查看预警 <BookOpen size={15}/></button>
        </div>
      </article>;
    })}</div>
    {detail && <AlertDetail item={detail} close={() => setDetail(null)}/>}
  </>;
}
export function Latest() {
  const feed = useAlerts();
  const [center,setCenter] = useState(0);
  const tone = WALL_TINTS[center % WALL_TINTS.length];
  return <div className="container inner-page mh-latest" style={{'--wall-tint':tone.tint,'--wall-ink':tone.ink}}>
    <div className="mh-heading"><div><span className="mh-eyebrow"><Flame size={17}/>反诈情报站</span><h1>最新骗局</h1>
    </div>
      {feed.loading && <small role="status">正在检查更新…</small>}</div>
    <AlertWall items={feed.items} onCenter={setCenter}/>
  </div>;
}

function HomeCaseFeature({ card, size = 'small', choose }) {
  const category = CATEGORY_BY_ID[card.category];
  return <article className={`home-case-feature home-case-${size}`}>
    <button className="home-case-art" onClick={() => choose(card)} aria-label={`查看${card.name}`}><CaseArt card={card} /></button>
    <div className="home-case-copy">
      <Chip color={category.color}>{category.label}</Chip>
      <h3><button onClick={() => choose(card)}>{card.name}</button></h3>
      <p>{homeCaption(card.hook)}</p>
      <a className="home-case-link" href={toRoute('create', { case: card.id })}>用这张案卡生成 <Icon name="external" size={15} /></a>
    </div>
  </article>;
}

export function Home({ notify }) {
  const [activeCase, setActiveCase] = useState(null);
  const profile=getProfile();
  const active=unlockedTier(profile);
  const feed=useAlerts();
  const nextId=ORDER.find(id => !profile.best[id]);
  return <>
    <section className="home-hero mh-home">
      <div className="home-hero-inner container">
        <div className="home-hero-copy">
          <div className="home-hero-kicker"><Icon name="shield" size={17}/> 反诈游戏工坊 <span>PLAY SAFE</span></div>
          <h1>识破骗局<br/><em>就差你一手</em></h1>
          <div className="button-row"><Button href="#/map" variant="lime" icon="play" end="arrow">{profile.history.length?'继续闯关':'开始闯关'}</Button>
            <Button href="#/create" variant="on-blue" icon="spark">一句话创作</Button></div>
        </div>
        <div className="home-hero-visual"><img src="/art/hero-home-complete.webp" fetchPriority="high" alt="漫画女孩拿着手机辨认一条可疑消息"/></div>
      </div>
    </section>
    <div className="mh-current"><div className="container">
      <a href="#/profile"><span className="mh-rank-icon"><Trophy/></span>
        <div><small>我的段位</small><strong>{TIERS[active].name} · {TIERS[active].label}</strong></div></a>
      <a className="mh-next" href="#/map"><div><small>闯关进度　{Object.keys(profile.best).length} / 36</small>
        <strong>{nextId?'下一关　'+titleFor(nextId):'36 张案卡已集齐'}</strong></div>
        <div className="mh-track"><i style={{width:(100*Object.keys(profile.best).length/36)+'%'}}/></div><ChevronRight/></a>
      <a href="#/profile"><Medal size={29}/><div><small>个人反诈档案</small><strong>{profile.badges.length} 枚勋章 · {profile.errors.length} 个易踩坑点</strong></div><ChevronRight/></a>
    </div></div>
    <div className="container mh-body">
      <SectionHeading title="最新骗局" description="从公开预警中挑一件，动手拆穿它" action={<Button href="#/latest" variant="plain" end="arrow">全部预警</Button>}/>
      <AlertCards items={feed.items.slice(0,3)}/>
      <section className="home-editorial-section home-cases-section" aria-labelledby="featured-title" data-reveal="">
        <div className="home-section-heading">
          <div><span className="paper-label">今日推荐</span><h2 id="featured-title">热门骗局</h2></div>
          <Button variant="plain" href="#/library" end="arrow">浏览图鉴</Button>
        </div>
        <div className="home-case-layout">
          <HomeCaseFeature card={CASE_BY_ID[FEATURED_CASES[0]]} size="large" choose={setActiveCase} />
          <div className="home-case-side">
            {FEATURED_CASES.slice(1).map(id => <HomeCaseFeature key={id} card={CASE_BY_ID[id]} choose={setActiveCase} />)}
          </div>
        </div>
      </section>
      <SectionHeading title="八种情景玩法" action={<Button href="#/templates" variant="plain" end="arrow">选择玩法</Button>}/>
      <div className="mh-formats" data-reveal="">{FORMATS.map(item=><a key={item.id} href={play(item.demo,'templates',item.id)}>
        <img src={'/art/templates/'+(item.cover||item.id)+'.webp'} alt=""/><strong>{item.name}<ArrowRight size={18}/></strong><small>{homeCaption(item.action)}</small></a>)}</div>
      <section className="mh-create" data-reveal=""><div><h2>把身边的事做成一局游戏</h2></div>
        <nav>{SCENES.map(scene=><a key={scene.id} href={toRoute('create',{scene:scene.id})}><Icon name={scene.icon}/>{scene.label}</a>)}</nav></section>
    </div>
    {activeCase && <CaseDetails card={activeCase} close={() => setActiveCase(null)} notify={notify} />}
  </>;
}

export function ChallengeMap() {
  const profile=getProfile();
  const unlocked=unlockedTier(profile);
  const [current,setCurrent]=useState(unlocked);
  const tier=TIERS[current];
  const feed=useAlerts();
  const done=tier.ids.filter(id=>profile.best[id]).length;
  const next=tier.ids.findIndex(id=>!profile.best[id]);
  const [focus,setFocus]=useState(null);
  const selected = focus || tier.ids[Math.max(next,0)];
  const card=CASE_BY_ID[selected];
  const chapter=episodes[selected];
  const playable = current<=unlocked && (next===-1 || tier.ids.indexOf(selected)<=next || profile.best[selected]);
  return <div className="container inner-page mh-map">
    <div className="mh-heading">
      <div><span className="mh-eyebrow"><Trophy size={17}/>段位闯关</span><h1>闯关地图</h1></div>
      <a className="mh-person-link" href="#/profile"><Award/>我的档案 · {profile.badges.length} 枚勋章<ChevronRight/></a>
    </div>
    <div className="mh-tiers">{TIERS.map((entry,index)=>
      <button key={entry.name} aria-pressed={current===index} onClick={()=> {setCurrent(index); setFocus(null);}} style={{'--tone':entry.color}}>
        <span>{index>unlocked?<LockKeyhole/>:<Trophy/>}</span>
        <div><strong>{entry.name}</strong><small>{entry.label}</small></div>
        <b>{entry.ids.filter(id=>profile.best[id]).length}/9</b>
      </button>)}</div>
    <div className="mh-map-page">
      <div className="mh-trail">
        <div className="mh-trail-title"><h2>{tier.name} · {tier.label}</h2><span>{done} / 9</span></div>
        <p>{current>unlocked?'完成上一段位的 9 关后，解锁本段位。':tier.tip+'，集齐本阶 9 张卡片晋级。'}</p>
        <div className="mh-path">{tier.ids.map((id,index) => {
          const stars=profile.best[id];
          const locked=current>unlocked || (!stars && index>next && next!==-1);
          return <button key={id} aria-pressed={id===selected} className={locked?'locked':''}
            onClick={()=>setFocus(id)}><div className="mh-node">{episodes[id]&&!episodes[id].beats?<img className="case-art" alt="" src={'/art/stories/'+episodes[id].art+'.png'}/>:<CaseArt card={{...CASE_BY_ID[id],name:titleFor(id)}}/>}
              <span>{locked?<LockKeyhole size={15}/>:stars?<Check size={16}/>:index+1}</span></div>
            <b>{titleFor(id).split(' · ')[0]}</b>{stars?<Stars value={stars} size={14}/>:<small>{locked?'待解锁':'可挑战'}</small>}
          </button>;
        })}</div>
      </div>
      <aside className="mh-mission" key={selected} aria-live="polite">
        {chapter&&!chapter.beats?<img className="case-art" alt={chapter.title} src={'/art/stories/'+chapter.art+'.png'}/>:<CaseArt card={{...card,name:titleFor(card.id)}}/>}
        <div><span className="mh-eyebrow"><Clock size={16}/>{chapter.place+' · '+chapter.label}</span>
          <h2>{titleFor(card.id)}</h2><p>{chapter.lead}</p>
          {playable?<Button href={play(card.id)} icon="play" variant="lime" end="arrow">{profile.best[selected]?'再练一次':'开始这一关'}</Button>
            :<Button variant="outline" onClick={()=>{setCurrent(unlocked);setFocus(null);}}>回到待挑战关卡</Button>}
        </div>
      </aside>
    </div>
    {current===3 && <><SectionHeading title="最新预警加练" description="跟进真实变体，练好应对动作。"/><AlertGrid items={feed.items.slice(0,3)}/></>}
  </div>;
}

export function Profile({ notify }) {
  const profile=getProfile();
  const [tab,setTab]=useState('errors');
  const [detail,setDetail]=useState(null);
  const ids=[...new Set([...Object.keys(profile.best),...readLocal('fraud.collection',[])])].filter(id => CASE_BY_ID[id]);
  const tier=TIERS[unlockedTier(profile)];
  return <div className="container inner-page mh-profile">
    <div className="mh-profile-hero">
      <div><span className="mh-eyebrow"><Medal/>个人反诈档案</span><h1>{tier.name} · {tier.label}</h1>
        <p>进度保存在当前浏览器，闯关、热案与分享试玩共同累计。</p>
        <div className="collection-meter" aria-hidden="true">{ORDER.map((id,index) =>
          <i key={id} className={ids.includes(id) ? 'earned' : ''} style={{'--order':index}}/>)}</div>
      </div>
      <div className="mh-stats">{[[ORDER.filter(id=>profile.best[id]===3).length,'三星通关'],[ids.length+'/36','收集案卡'],[profile.badges.length,'勋章']].map(([value,label])=>
        <div key={label}><b>{value}</b><small>{label}</small></div>)}</div>
    </div>
    <div className="mh-awards">{profile.badges.length ? profile.badges.map(value=><span key={value}><Award/>{value}</span>) :
      <p><Sparkles size={18}/>通关解锁图鉴，连续完美识破同类的不同骗局可获得专属称号。</p>}</div>
    <div className="tab-row">{[['errors','易踩坑点'],['cards','我的图鉴'],['history','最近战绩']].map(([key,label])=>
      <button key={key} aria-pressed={tab===key} onClick={()=>setTab(key)} className={tab===key?'selected':''}>{label}</button>)}</div>
    {tab==='errors' && (profile.errors.length ? <div className="mh-list">{profile.errors.map(item=>
      <article key={[item.caseId,item.format,item.step].join(':')}>
        {item.image?<img src={item.image} alt="失误操作回放"/>:<CaseArt card={CASE_BY_ID[item.caseId]}/>}
        <div><small>{CASE_BY_ID[item.caseId].name} · 第 {item.step+1} 步</small><h3>{item.action}</h3><p>{item.consequence}</p><strong>下次这样做　{item.fix}</strong></div>
        <Button href={replay(item)} icon="repeat">重新挑战</Button>
      </article>)}</div> : <Empty title="暂时没有待纠正的操作" description="复盘时标出的易错动作会出现在这里。" action={<Button href="#/map">去闯关</Button>}/>)}
    {tab==='cards' && (ids.length?<div className="mh-collect">{ids.map(id=><button key={id} onClick={()=>setDetail(CASE_BY_ID[id])}>
      <CaseArt card={CASE_BY_ID[id]}/><b>{CASE_BY_ID[id].name}</b><Stars value={profile.best[id]||0}/></button>)}</div> :
      <Empty title="完成第一局，收集你的第一张案卡" action={<Button href="#/map">去闯关</Button>}/>)}
    {tab==='history' && (profile.history.length?<div className="mh-list">{profile.history.map(run=>
      <article key={run.id}><CaseArt card={CASE_BY_ID[run.caseId]}/><div>
        <small>{new Date(run.when).toLocaleString('zh-CN')}</small><h3>{run.name || CASE_BY_ID[run.caseId].name + ' · ' + formatFor(run.format).name}</h3>
        <Stars value={run.stars}/></div><Button href={replay(run)} icon="play">再玩一次</Button>
      </article>)}</div>:<Empty title="还没有完成的挑战" action={<Button href="#/map">开始挑战</Button>}/>)}
    {detail && <CaseDetails card={detail} close={()=>setDetail(null)} notify={notify}/>}
  </div>;
}
