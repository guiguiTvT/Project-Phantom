
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, CircleHelp, Flag, Fullscreen, NotebookTabs, ShieldCheck, Star, X } from 'lucide-react';
import { ORDER, TIERS, tierIndex } from './micro.mjs';
import { BOARDS, VerifyBoard, ArchiveBoard } from './boards.jsx';
import { ACTIVITIES } from './activities.jsx';
import { Button, api, toRoute } from './ui.jsx';
import { PosterButton, Stars, settle } from './rewards.jsx';
import { CaseArt, SceneArt } from './pages.jsx';

const tips = {
  puzzle:'按住碎片拖到另一块上，或依次点两块交换。绿勾表示已归位。可以查看原图，不会扣星。',
  roles:'一边是三个人说的话，一边是核对记录。拖线或依次点左右两张卡。可以重连，核对前不扣星。',
  privacy:'在截图副本上划过或点按私密字段。再点一次可还原。保留时间、来件和对方的要求，检查时不会真的发到群里。',
  wire:'每点一格就顺时针转 90°。让亮起的信号从左边到达「原渠道」。接通前可任意调整，也能用提示找下一格。',
  clues:'点图上的放大镜查看细节。找到可疑之处后，点击「标记破绽」。',
  evidence:'左边是原渠道记录。逐行对照，点右边来件中不同的两处。',
  chat:'可以点头像查资料。来路可疑时，在手机下方挂断、举报或结束会话。',
  transfer:'点击开始后才计时。看到危险请求，立即按下盾牌。切到后台会暂停。',
};
const sessionId = () => crypto.randomUUID?.() ?? 'session-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,9);

function Result({ game, report, mistakes, retry, restart, guideHref, backHref, notify }) {
  const [page,setPage] = useState(0);
  const [rated,setRated] = useState(false);
  const [zoom,setZoom] = useState(false);
  const issue = mistakes[page];
  const next = ORDER.find(id => !report.profile.best[id]);
  const stars = report.stars;
  const run = report.profile.history[0];
  const totalPoints = run.points;
  return <div className="ms-result">
    {zoom && issue?.image && <div className="ms-veil" role="dialog" aria-label="操作回放" onClick={()=>setZoom(false)}>
      <button className="ms-zoomed" autoFocus onClick={()=>setZoom(false)}><img src={issue.image} alt="当时的操作截图"/><span><X size={18}/>关闭回放</span></button></div>}
    <div className="ms-result-title"><span><NotebookTabs/>防骗体检单</span><span>{game.case.name}</span></div>
    <div className="ms-result-main">
      <div className="ms-total">
        <Stars value={stars} size={42}/><h1>{report.promotion?'晋级'+report.promotion+'！':stars===3?'漂亮，全程识破！':'已完成补救'}</h1>
        <p>本局 +{totalPoints} 积分　累计 {report.profile.points} 分</p>
        <div className="ms-medals">{report.first && <span>解锁图鉴 · {game.case.name}</span>}
          {report.medals.map(label => <span key={label}>{label}</span>)}</div>
        <a className="ms-archive-link" href="#/profile">查看个人反诈档案 <ArrowRight size={17}/></a>
      </div>
      {issue ? <div className="ms-review">
        <div className="ms-review-header"><b>第 {issue.step+1} 步 · 操作回放</b>
          {mistakes.length>1 && <button onClick={() => setPage((page+1)%mistakes.length)}>{page+1}/{mistakes.length}　下一条 →</button>}</div>
        <div className="ms-replay">{issue.image ? <button className="ms-zoom-trigger" aria-label="放大操作回放" onClick={()=>setZoom(true)}><img alt="当时的操作画面" src={issue.image}/></button> : <CaseArt card={game.case}/>}
          <div><strong>{issue.action}</strong><p>{issue.consequence}</p></div></div>
        <p className="ms-fix">下次这样做　{issue.fix}</p>
        <Button onClick={() => retry(issue.step)} icon="repeat">回到这一步重来</Button>
      </div> : <div className="ms-review good">
        <div className="ms-review-header"><b>这三步做得好</b><ShieldCheck/></div>
        {game.case.steps.map((item,i) => <p key={i}><CheckCircle2 size={20}/>{item}</p>)}
        <a className="text-link" href={game.source.url} target="_blank" rel="noreferrer">查看防范依据 ↗</a>
      </div>}
    </div>
    <div className="ms-result-actions">
      <Button variant="outline" onClick={restart} icon="repeat">重玩</Button>
      <PosterButton game={game} report={{stars,points:totalPoints,mistakes}} notify={notify}/>
      <Button variant="outline" href={guideHref} icon="clipboard">讲解卡</Button>
      <Button href={next ? toRoute('play',{case:next,from:'map'}) : backHref} end="arrow">{report.promotion?'挑战'+report.promotion:next?'下一关':'回到地图'}</Button>
    </div>
    <div className="ms-rating">{rated ? '谢谢你的评价！' : <>这局对你有帮助吗？{[1,2,3,4,5].map(value =>
      <button key={value} aria-label={value+' 星评价'} onClick={async () => {
        setRated(true);
        try { await api('feedback',{rating:value}); } catch { setRated(false); notify('请稍后重试。'); }
      }}><Star size={17}/></button>)}</>}</div>
  </div>;
}

export function GamePlayer({ game, initialPresent, guideHref, backHref, notify }) {
  const [step,setStep] = useState(0);
  const [attempt,setAttempt] = useState(0);
  const [mistakes,setMistakes] = useState([]);
  const [reviewStep,setReviewStep] = useState(null);
  const [overlay,setOverlay] = useState(null);
  const [report,setReport] = useState(null);
  const [busy,setBusy] = useState(false);
  const surface = useRef(null);
  const stage = useRef(null);
  const run = useRef('');
  const living = useRef(false);
  const locked = useRef(false);
  const round = game.rounds[step];
  const tier = TIERS[tierIndex(game.case.id)];
  const Board = round.action==='verify' ? VerifyBoard : round.action==='archive' ? ArchiveBoard : BOARDS[round.action] || ACTIVITIES[round.action];
  const artBehind = ['clues','evidence'].includes(round.action) || !!ACTIVITIES[round.action];
  function record(type,issues=[]) {
    const {caseId,templateId,duration} = game.config;
    const correct = 3-issues.length;
    void api('events',{type, sessionId:run.current, config:{caseId,templateId,duration,version:2},
      score:Math.round(correct/3*100), correct}).catch(() => {});
  }
  function start() {
    run.current = sessionId();
    setStep(0); setMistakes([]); setReviewStep(null); setOverlay(null); setReport(null);
    setAttempt(n=>n+1); locked.current=false;
    record('start');
  }
  useEffect(() => { living.current=true; start(); return ()=>{ living.current=false; }; },[]);
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape' && !locked.current && !report) setOverlay(o => o ? null : {kind:'help'});
      if (event.key === 'Enter' && overlay && document.activeElement?.tagName !== 'BUTTON') closeOverlay();
    };
    document.addEventListener('keydown',onKey);
    return () => document.removeEventListener('keydown',onKey);
  });
  async function fail(detail) {
    if (locked.current || overlay) return;
    locked.current=true; setBusy(true);
    const issue = { ...game.scene.errors[step], ...detail, step };
    try {
      const {default:capture} = await import('html2canvas');
      const el = surface.current;
      const screenshot = await capture(el,{scale:Math.min(1,340/el.offsetWidth),logging:false,backgroundColor:'#e7efff', useCORS:true});
      issue.image = screenshot.toDataURL('image/webp',.72);
    } catch { /* The case artwork provides a fallback for browsers without canvas export. */ }
    if (!living.current) return;
    setMistakes(old => [...old.filter(item=>item.step!==step),issue].sort((a,b)=>a.step-b.step));
    setBusy(false);
    setOverlay({ kind:'risk', ...issue });
  }
  function pass() {
    if (locked.current || overlay) return;
    locked.current=true;
    setOverlay({kind:'success'});
  }
  function finish(issues) {
    const result=settle(game,issues,run.current);
    setReport(result);
    setReviewStep(null);
    record('complete',issues);
  }
  function closeOverlay() {
    const kind=overlay?.kind;
    setOverlay(null);
    if (kind === 'success') {
      if (reviewStep!==null) {
        const corrected = mistakes.filter(item=>item.step!==step);
        setMistakes(corrected); finish(corrected);
      } else if (step===2) finish(mistakes);
      else setStep(n=>n+1);
    }
    if (kind!=='help') setAttempt(n=>n+1);
    locked.current=false;
  }
  const explanation = tips[round.action] || (round.action==='verify'
    ? '进入「' + game.scene.channel + '」或此前保存的联系人核实，别用对方附带的入口。'
    : '点选记录，再点证据夹。也可以把记录直接拖进去。');
  return <div ref={stage} className={'ms-stage '+(initialPresent?'is-present ':'')+(report?'finished':'')}>
    <div className="ms-top">
      <a className="ms-exit" href={backHref}><X/>退出</a>
      <div className="ms-progress">{report ? '反诈游戏工坊' : game.rounds.map((item,i)=>
        <span className={step===i?'current':step>i?'passed':''} key={item.id}><b>{i+1}</b>{item.question}</span>)}</div>
      <div className="ms-tools">
        {!report && <button aria-label="玩法提示" disabled={!!overlay||busy} onClick={() => setOverlay({kind:'help'})}><CircleHelp/></button>}
        {document.fullscreenEnabled && <button aria-label="切换全屏" onClick={() => {
          const change = document.fullscreenElement ? document.exitFullscreen() : stage.current.requestFullscreen();
          change.catch(() => notify('浏览器暂时无法切换全屏。'));
        }}><Fullscreen/></button>}
      </div>
    </div>
    {report ? <Result game={game} report={report} mistakes={mistakes} backHref={backHref} notify={notify} guideHref={guideHref}
      restart={start} retry={index => { setStep(index); setReviewStep(index); setReport(null); setAttempt(n=>n+1); locked.current=false; }}/> :
      <div className={'ms-world ' + (artBehind?'wide-board':'phone-board')}>
        <div className="ms-narration">
          <div className="ms-overline"><span><Flag size={15}/>{tier.name}</span>{game.case.name}</div>
          <h1>{round.question}</h1><p>{round.context}</p>
          {!artBehind && <div className="ms-scene-art"><SceneArt game={game}/></div>}
          {['roles','wire','privacy'].includes(round.action) && <div className={'ms-scene-art act-scene for-'+round.action}><SceneArt game={game}/></div>}
          <div className="ms-instruction"><CircleHelp/>{round.instruction}</div>
        </div>
        <div className="ms-board-frame" inert={!!overlay || busy}>
          <div className="ms-surface" ref={surface}>
            <Board key={step+'-'+attempt} variety={run.current} game={game} pass={pass} fail={fail} paused={!!overlay || busy}/>
          </div>
        </div>
        {overlay && <div className="ms-veil">
          <section className={'ms-feedback '+overlay.kind} role="dialog" aria-modal="true" aria-label="行动反馈">
            <div className="ms-overline">{overlay.kind==='risk'?'这一步有风险':overlay.kind==='success'?'行动成功':'玩法提示'}</div>
            <h2>{overlay.kind==='risk' ? overlay.action : overlay.kind==='success'
              ? round.success : round.question}</h2>
            <p>{overlay.kind==='risk'?overlay.consequence:overlay.kind==='help'?explanation:round.explanation}</p>
            {overlay.kind==='risk' && <p className="ms-fix">补救方法　{overlay.fix}</p>}
            <Button end="arrow" autoFocus onClick={closeOverlay}>{overlay.kind==='help'?'继续游戏':overlay.kind==='risk'?'再试这一步':step===2||reviewStep!==null?'查看体检单':'下一步'}</Button>
          </section></div>}
      </div>}
  </div>;
}
