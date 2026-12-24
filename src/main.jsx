import { storyEdition } from './story-edition.mjs';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CASE_BY_ID, EXAMPLE_CONFIG, SITE_NAME } from './data.mjs';
import { openScene } from './engine.mjs';
import { defaultFormat, findTemplate } from './micro.mjs';
import { seedAlerts, seedScenes } from './seeds.mjs';
import { Home, ChallengeMap, Latest, Profile } from './hub.jsx';
import { Admin, Guide } from './desk.jsx';
import { Library, Templates, Works } from './pages.jsx';
import { getProfile } from './rewards.jsx';
import { ShareDialog, Workshop } from './workshop.jsx';
import { api, Button, Empty, Icon, readLocal, toRoute, writeLocal } from './ui.jsx';
import { Onboarding } from './onboarding.jsx';
import { TOUR_KEY } from './onboarding.mjs';
import { FlowBackground, Intro, introWanted, useScrollReveal } from './ambience.jsx';
import './style.css';
import './micro.css';
import './stage.css';
import './home.css';
import './activities.css';
import './cinema.css';
import './ambience.css';
import './chapters.css';
import './wall.css';
import './catalog.css';
import './workshop.css';

const GamePlayer=React.lazy(()=>import('./player.jsx').then(m=>({default:m.GamePlayer})));

const nav = [
  ['', '首页'], ['map', '段位闯关'], ['latest', '最新骗局'], ['create', '创作工坊'], ['library', '骗局图鉴'], ['works', '我的作品'],
];

function currentRoute() {
  const [path = '', query = ''] = (location.hash.replace(/^#\/?/, '') || '').split('?', 2);
  return { path, page: path.split('/')[0], query: new URLSearchParams(query), hash: location.hash };
}

function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const changed = () => { setRoute(currentRoute()); window.scrollTo({ top: 0, behavior: 'instant' }); };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  return route;
}

function Header({ route, tourTarget }) {
  const [open, setOpen] = useState(false);
  const touringNav = ['map', 'latest', 'create', 'library', 'works', 'profile'].includes(tourTarget);
  useEffect(() => { setOpen(false); }, [route.hash]);
  return <header className="site-header">
    <div className="container header-inner">
      <a href="#/" className="brand" aria-label="反诈游戏工坊首页">
        <span className="brand-icon"><img src="/logo.png" alt="" /></span><strong>{SITE_NAME}</strong>
      </a>
      <button className="icon-button nav-toggle" aria-label={open || touringNav ? '关闭导航' : '打开导航'} aria-expanded={open || touringNav} onClick={() => setOpen(!open)}>
        <Icon name={open || touringNav ? 'close' : 'menu'} size={26} /></button>
      <nav className={open || touringNav ? 'site-nav open' : 'site-nav'} aria-label="主导航">
        {nav.map(([id, label]) => <a key={id} className={route.page === id ? 'active' : ''} aria-current={route.page === id ? 'page' : undefined}
          data-tour={id || 'home'} href={`#/${id}`}>{label}</a>)}
        <a className="mh-profile-mobile" data-tour="profile" href="#/profile">个人反诈档案</a>
      </nav>
      <Button href="#/profile" data-tour="profile" variant="lime" icon="badge" className="header-action">反诈档案</Button>
    </div>
  </header>;
}

function Footer({ onTour }) {
  return <footer className="site-footer"><div className="container footer-inner">
    <a className="brand" href="#/"><span className="brand-icon"><img src="/logo.png" alt="" /></span><strong>{SITE_NAME}</strong></a>
    <div className="footer-links"><a data-tour="templates" href="#/templates">情景玩法</a><a data-tour="guide" href="#/guide">讲解卡示例</a><a data-tour="admin" href="#/admin">内容审核与数据</a><a href="#/library">公开来源</a>
      <button type="button" className="tour-reopen" onClick={onTour}><Icon name="help" size={15}/>新手指引</button></div>
  </div></footer>;
}

function presetGame(route, draft) {
  if (draft) return openScene(draft.config);
  const replayId=route.query.get('run');
  const replay=replayId && getProfile().history.find(run=>run.id===replayId);
  const seed = seedAlerts.find(item=>item.id===(route.query.get('alert') || replay?.alert));
  if (seed && seedScenes[seed.id]) {
    const game = openScene({ ...EXAMPLE_CONFIG,sceneId:'media',audience:'公众',caseId:seed.caseId,...seedScenes[seed.id] });
    if (seed.id==='wh-flow') {
      game.case={...game.case,name:'贷款包装流水',flags:[game.config.story.clue1,game.config.story.clue2,'要求绕开银行审核'],
        steps:['拒绝出借银行卡或代做流水','通过银行原有渠道核实贷款要求','保留消息和交易记录，必要时向银行或警方求助']};
      game.name=game.case.name+' · '+game.template.name;
    }
    return { ...game, alert:seed.id, source:{url:seed.url,label:seed.source+' · '+seed.title,date:seed.date} };
  }
  if (replay?.config) {
    try { return {...openScene(replay.config),edition:replay.edition}; } catch { /* Use the corresponding catalogue card for old records. */ }
  }
  const card = CASE_BY_ID[route.query.get('case')];
  if (!card) return openScene(EXAMPLE_CONFIG);
  const template = findTemplate(route.query.get('template')) ?? findTemplate(defaultFormat(card.id));
  return openScene({ ...EXAMPLE_CONFIG, caseId: card.id, templateId: template.id });
}

function withSource(data) {
  const game = openScene(data.config);
  return { ...game, remoteId:data.id, source:data.source || game.source };
}

function PlayerRoute({ route, draft, notify }) {
  const remoteId = route.path.split('/')[1];
  const from = route.query.get('from');
  const back = ['latest','profile','templates','library','map'].includes(from) ? '#/' + from : '#/map';
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!remoteId) return;
    let current = true;
    api(`games/${encodeURIComponent(remoteId)}`).then(data => {
      if (current) setLoaded(withSource(data));
    }).catch(issue => { if (current) setError(issue.message); });
    return () => { current = false; };
  }, [remoteId]);
  const current = remoteId ? loaded : presetGame(route, draft);
  const game = storyEdition(current,route,remoteId||draft);
  if (route.page === 'preview' && !draft) return <div className="container inner-page"><Empty title="这份草稿不在此设备上"
    description="从这里新建一局，或向制作者索取已发布的试玩链接。" action={<Button href="#/create">新建游戏</Button>} /></div>;
  if (error) return <div className="container inner-page"><Empty icon="link" title="试玩链接无法打开"
    description={error} action={<Button href="#/library">去图鉴找一局</Button>} /></div>;
  if (!game) return <div className="container inner-page"><p role="status">正在打开小游戏…</p></div>;
  const guide = draft ? toRoute('guide', { draft: draft.id })
    : toRoute('guide', { case: game.case.id, template: game.template.id, game: remoteId, alert:game.alert, run:route.query.get('run'), from });
  return <React.Suspense fallback={<div className="ms-stage" role="status">正在布置现场…</div>}>
    <GamePlayer game={game} guideHref={guide} initialPresent={route.query.has('present') || game.config.modeId !== 'solo'}
    backHref={draft ? toRoute('create', { draft: draft.id }) : back} notify={notify} />
  </React.Suspense>;
}

function GuideRoute({ route, draft, notify }) {
  const remoteId = route.query.get('game');
  const [shared, setShared] = useState(null);
  const [failure, setFailure] = useState('');
  useEffect(() => {
    if (!remoteId) return;
    let current = true;
    api(`games/${encodeURIComponent(remoteId)}`).then(data => {
      if (current) setShared(withSource(data));
    }).catch(error => { if (current) setFailure(error.message); });
    return () => { current = false; };
  }, [remoteId]);
  if (failure) return <div className="container inner-page"><Empty title="无法读取这份讲解卡" description={failure}
    action={<Button href="#/guide">查看讲解卡示例</Button>} /></div>;
  if (remoteId && !shared) return <div className="container inner-page"><p role="status">正在载入讲解卡…</p></div>;
  const game = storyEdition(shared ?? presetGame(route,draft),route,remoteId||draft);
  const playHref = draft ? toRoute('preview', { draft: draft.id }) : remoteId ? toRoute(`play/${remoteId}`)
    : toRoute('play', { case: game.case.id, template: game.template.id, alert:game.alert, run:route.query.get('run'), from:route.query.get('from') });
  return <Guide game={game} playHref={playHref} notify={notify} />;
}

function App() {
  const route = useRoute();
  const [intro, setIntro] = useState(() => introWanted(currentRoute().page));
  const endIntro = useCallback(() => setIntro(false), []);
  useScrollReveal(route.hash);
  const [tourOpen, setTourOpen] = useState(() => !readLocal(TOUR_KEY, null));
  const [tourTarget, setTourTarget] = useState('');
  const closeTour = useCallback(() => { setTourOpen(false); setTourTarget(''); }, []);
  const [drafts, setDrafts] = useState(() => readLocal('fraud.drafts', []));
  // Restore the latest editor on exit from play without saving raw input
  // (potentially a private report) to localStorage or the published game.
  const workshopSession = React.useRef(null);
  const [share, setShare] = useState(null);
  const [toast, setToast] = useState('');
  const [toastSequence, setToastSequence] = useState(0);
  const notify = useCallback(message => { setToast(message); setToastSequence(sequence => sequence + 1); }, []);
  useEffect(() => { setShare(null); setToast(''); },[route.hash]);
  const activeDraft = useMemo(() => drafts.find(item => item.id === route.query.get('draft')), [drafts, route]);
  useEffect(() => { writeLocal('fraud.drafts', drafts); }, [drafts]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3300);
    return () => clearTimeout(timer);
  }, [toast, toastSequence]);
  useEffect(() => {
    const name = nav.find(([id]) => route.page === id)?.[1] ?? ({ profile:'反诈档案', templates:'情景玩法', play: '试玩', preview: '试玩', guide: '讲解卡', admin: '内容审核' }[route.page]);
    document.title = route.page && name ? `${name} · ${SITE_NAME}` : SITE_NAME;
  }, [route.page]);

  function saveDraft(id, config) {
    const draftId = id || (crypto.randomUUID?.() ?? Date.now().toString(36));
    setDrafts(items => {
      const old = items.find(item => item.id === draftId);
      const same = old && JSON.stringify(old.config) === JSON.stringify(config);
      const draft = { id: draftId, config, updatedAt: new Date().toISOString(),
        status: same ? old.status : 'draft', shareId: same ? old.shareId : '' };
      return [draft, ...items.filter(item => item.id !== draftId)].slice(0, 100);
    });
    return draftId;
  }

  const published = useCallback((id, result) => {
    setDrafts(items => items.map(item => item.id === id ? { ...item, status: result.status, shareId: result.id } : item));
  }, []);
  let page;
  if (route.page === 'create') page = <Workshop key={route.hash} route={route.query} draft={activeDraft} session={workshopSession} saveDraft={saveDraft} onShare={setShare} notify={notify} />;
  else if (route.page === 'map') page = <ChallengeMap />;
  else if (route.page === 'latest') page = <Latest />;
  else if (route.page === 'profile') page = <Profile notify={notify} />;
  else if (route.page === 'library') page = <Library notify={notify} />;
  else if (route.page === 'templates') page = <Templates />;
  else if (route.page === 'works') page = <Works drafts={drafts} onShare={setShare}
    duplicate={draft => { saveDraft('', draft.config); notify('已复制一份草稿。'); }}
    remove={id => { setDrafts(items => items.filter(item => item.id !== id)); notify('已删除本地作品。'); }} />;
  else if (route.page === 'admin') page = <Admin notify={notify} />;
  else if (route.page === 'guide') page = <GuideRoute key={route.hash} route={route} draft={activeDraft} notify={notify} />;
  else if (route.page === 'play' || route.page === 'preview') page = <PlayerRoute key={route.hash} route={route} draft={activeDraft} notify={notify} />;
  else page = <Home notify={notify} />;
  const playing = route.page === 'play' || route.page === 'preview';
  return <>
    <a className="skip-link" href="#content" onClick={event => { event.preventDefault(); document.querySelector('main')?.focus(); }}>跳到主要内容</a>
    {!playing && <FlowBackground />}
    {!playing && <Header route={route} tourTarget={tourOpen ? tourTarget : ''} />}
    <main id="content" tabIndex="-1">{page}</main>
    {!playing && <Footer onTour={() => setTourOpen(true)} />}
    {!playing && tourOpen && !intro && <Onboarding close={closeTour} onStep={setTourTarget} />}
    {share && <ShareDialog draft={share} close={() => setShare(null)} onPublished={published} notify={notify} />}
    {!!toast && <div className="toast" key={toastSequence} role="status"><Icon name="badge" size={20} />{toast}</div>}
    {intro && <Intro onDone={endIntro} />}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
