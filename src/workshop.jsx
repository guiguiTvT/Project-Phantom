import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AUDIENCES, CASES, CASE_BY_ID, DURATIONS, MODES, SCENES,
  SCENE_BY_ID,
} from './data.mjs';
import { cleanConfig, openScene } from './engine.mjs';
import { findTemplate, FORMATS } from './micro.mjs';
import { initialWorkshop, workshopRequest, generationPlan, timeText } from './workshop-input.mjs';
import { PosterButton } from './rewards.jsx';
import { CaseArt, SceneArt } from './pages.jsx';
import { api, Button, Chip, copyText, Icon, Modal, PageHeader, readLocal, writeLocal, toRoute } from './ui.jsx';

const examples = [
  '给大学生讲刷单返利诈骗，骗子先给小额佣金，再让学生垫钱做大单。',
  '骗子用免费皮肤骗走初中生的游戏账号。',
  '有人在家长群里冒充班主任，催家长交校服费。',
  '给财务新人讲冒充领导要求更换收款账户的骗局。',
];
const steps = ['确定主题', '玩法与受众', '试玩与发布'];
const timingKey='fraud.workshop.seconds';
function SceneChoices({ active, onSelect }) {
  return <div className="scene-choices" role="group" aria-label="按场景选案卡">
    {SCENES.map(item => <button key={item.id} aria-pressed={active === item.id}
      onClick={() => onSelect(item)}><Icon name={item.icon} size={18}/>{item.label}</button>)}
  </div>;
}

function StudioPoster({ card, format, label }) {
  const subject = format || card;
  return <section className="studio-poster" aria-live="polite" aria-atomic="true">
    <div className="poster-sheet" key={label + subject.id}>
      <div className="poster-art">
        {format ? <img src={'/art/templates/'+(format.cover || format.id)+'.webp'} alt=""/> : <CaseArt card={card}/>}
        <span><Icon name={format?.icon || 'book'} size={17}/>{label}</span>
      </div>
      <div className="poster-caption"><h3>{subject.name}</h3><p>{format ? format.detail : card.hook}</p></div>
    </div>
  </section>;
}

function CasePicker({ selected, choose, scene, filter, setFilter, close }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(() => Math.max(0, Math.floor(CASES.indexOf(selected) / 6)));
  const lower = query.trim().toLowerCase();
  const candidates = lower ? CASES.filter(card => [card.name, ...card.keywords].some(text => text.toLowerCase().includes(lower)))
    : filter ? scene.examples.map(id => CASE_BY_ID[id]) : CASES;
  const pages = Math.ceil(candidates.length / 6);
  const current = Math.min(page, Math.max(0, pages - 1));
  const visible = candidates.slice(current*6, current*6+6);
  const picked = visible.includes(selected) ? selected : null;
  const title = lower ? '搜索结果' : filter ? scene.label + '推荐' : '全部案卡';
  function switchScene(item) {
    setQuery('');
    setPage(0);
    setFilter(item?.id || '');
  }
  return <div className="case-picker">
    <div className="scene-bar">
      <SceneChoices active={filter} onSelect={switchScene}/>
      <button aria-pressed={!filter && !lower} onClick={() => switchScene(null)}>全部案卡</button>
      <label className="searchbar"><Icon name="search" /><input type="search" placeholder="搜索全部案卡" aria-label="查找选题案卡" value={query}
        onChange={event => { setQuery(event.target.value); setFilter(''); setPage(0); }}/></label>
    </div>
    <div className="deck-heading">
      <h3 aria-live="polite">{title} <span>{candidates.length}</span></h3>
      {pages > 1 && <div className="deck-pages">
        <button aria-label="上一组案卡" onClick={() => setPage((current + pages - 1) % pages)}><Icon name="back"/></button>
        {current+1} / {pages}
        <button aria-label="下一组案卡" onClick={() => setPage((current + 1) % pages)}><Icon name="next"/></button>
      </div>}
    </div>
    {visible.length === 1 ? <button className="case-pick single-result" aria-pressed={!!picked} onClick={() => choose(visible[0].id)}>
      <CaseArt card={visible[0]}/>
      <span><strong>{visible[0].name}</strong>{visible[0].hook}
        <b><Icon name={picked ? 'check' : 'plus'}/>{picked ? '取消选择' : '选择这张案卡'}</b>
      </span>
    </button> : visible.length ? <div className={visible.length <= 3 ? "studio-deck short-deck" : "studio-deck"}>
      <div key={title+current} className="studio-tiles" role="group" aria-label="选择题材">
        {visible.map((card,index) => <button key={card.id} style={{'--order':index}} className="case-pick"
          aria-pressed={card === selected} onClick={() => choose(card.id)}>
          <CaseArt card={card}/><strong>{card.name}</strong>
          {card === selected && <Icon name="check"/>}
        </button>)}
      </div>
      <StudioPoster card={picked || visible[0]} label={picked ? '已选案卡' : '案卡预览'}/>
    </div> : <p className="deck-empty">没有找到相关案卡。<button className="text-link" onClick={() => switchScene(null)}>查看全部案卡</button></p>}
    <div className="case-confirm">
      {selected ? <button className="selection-remove" aria-label={'取消案卡 '+selected.name} onClick={()=>choose(selected.id)}>
        {selected.name}<Icon name="close" size={16}/></button> : <span>未选案卡</span>}
      <Button onClick={close} icon="check">完成</Button>
    </div>
  </div>;
}

function GenerationTimer({started, cancel, quick, estimate}) {
  const [elapsed,setElapsed]=useState(0);
  const dialog=React.useRef(null);
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    const tick=setInterval(()=>setElapsed(Math.floor((Date.now()-started)/1000)),1000);
    return ()=>{ clearInterval(tick); el.close(); };
  },[started]);
  return <dialog ref={dialog} className="modal workshop-wait" aria-label="正在生成游戏"
    onCancel={event=>{event.preventDefault();cancel();}}>
    <div className="wait-mark"><Icon name="game" size={36}/></div>
    <h2 role="status">{quick?'正在应用设置':'正在生成游戏'}</h2>
    <p>{elapsed>120?'这次比预计久一些，完成后会自动打开游戏。':quick?'游戏即将打开':estimate}</p>
    <strong role="timer"><Icon name="timer"/>已等待 {timeText(elapsed)}</strong>
    <Button variant="outline" onClick={cancel}>取消生成</Button>
  </dialog>;
}

function FormatSettings({format, settings, update}) {
  return <>
    <div className="studio-heading"><h2>选择玩法</h2>
      <button className="auto-format" aria-pressed={!format} onClick={()=>update({templateId:''})}>
        <Icon name={format?'spark':'check'}/>自动匹配</button>
    </div>
    <div className="studio-deck format-deck">
      <div className="studio-tiles template-picker" role="group" aria-label="选择玩法">
        {FORMATS.map((item,index) => {
          const active=item===format;
          return <button key={item.id} style={{'--order':index}} aria-pressed={active}
            onClick={()=>update({templateId:active?'':item.id})}
            className={active?'template-pick selected':'template-pick'}>
            <img src={'/art/templates/'+(item.cover||item.id)+'.webp'} alt=""/>
            <strong>{item.name}</strong>{active && <Icon name="check"/>}
          </button>;
        })}
      </div>
      {format ? <StudioPoster format={format} label="已选玩法"/> :
        <section className="studio-poster"><div className="poster-sheet">
          <div className="poster-art"><img src="/art/hero.webp" alt=""/><span><Icon name="spark"/>自动匹配</span></div>
          <div className="poster-caption"><h3>跟着故事玩</h3><p>可以直接生成，也可以指定一种玩法。再次点选即可取消。</p></div>
        </div></section>}
    </div>
    <div className="studio-settings">
      <div className="config-fields">
        <label className="field-label">使用场景<select value={settings.sceneId}
          onChange={event=>update({sceneId:event.target.value})}>
          {SCENES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <label className="field-label">参与人群<select value={settings.audience}
          onChange={event=>update({audience:event.target.value})}>
          {AUDIENCES.map(item=><option key={item}>{item}</option>)}</select></label>
        <label className="field-label">活动时长<select value={settings.duration}
          onChange={event=>update({duration:Number(event.target.value)})}>
          {DURATIONS.map(item=><option key={item} value={item}>{item} 分钟（含讲解）</option>)}</select></label>
      </div>
      <div><h3 className="field-title">互动方式</h3>
        <div className="mode-row" role="group" aria-label="选择互动方式">
          {MODES.map(item=><button key={item.id} className={'mode-button'+(settings.modeId===item.id?' selected':'')}
            aria-pressed={settings.modeId===item.id} onClick={()=>update({modeId:item.id})}>
            <Icon name={item.icon}/>{item.label}</button>)}
        </div>
      </div>
    </div>
  </>;
}

function GameLaunch({draft,onShare,notify}) {
  const game=useMemo(()=>openScene(draft.config),[draft.config]);
  const script=draft.config.story?.drama?.script;
  return <div className="game-launch">
    <SceneArt game={game}/>
    <div className="launch-body">
      <div><Chip color="lime">{game.template.name}</Chip> <Chip>{draft.config.audience}</Chip></div>
      <h2>{game.name}</h2>
      <p>{script?.lead || game.rounds[0].context}</p>
      <div className="launch-controls">
        <Button icon="play" href={toRoute('preview',{draft:draft.id})}>试玩游戏</Button>
        <Button variant="lime" icon="qr" onClick={()=>onShare(draft)}>发布分享</Button>
      </div>
      <div className="launch-tools">
        <Button variant="plain" icon="monitor" href={toRoute('preview',{draft:draft.id,present:1})}>投屏</Button>
        <Button variant="plain" icon="clipboard" href={toRoute('guide',{draft:draft.id})}>讲解卡</Button>
        <PosterButton game={game} notify={notify}/>
      </div>
    </div>
  </div>;
}

export function Workshop({route,draft,session,saveDraft,onShare,notify}) {
  const [initial]=useState(()=>draft && session.current?.id===draft.id ?
    session.current.form : initialWorkshop(route,draft));
  const [form,setForm]=useState(initial);
  const [step,setStep]=useState(draft?3:1);
  const [filter,setFilter]=useState('');
  const [picker,setPicker]=useState(false);
  const [error,setError]=useState('');
  const [pending,setPending]=useState(null);
  const active=React.useRef(null);
  const grid=React.useRef(null);
  const fileInput=React.useRef(null);
  const selected=CASE_BY_ID[form.caseId];
  const format=findTemplate(form.templateId);
  const settings=useMemo(()=>workshopRequest(form),[form]);
  const plan=generationPlan(settings,draft && workshopRequest(initial),draft?.config);
  const [lastTime]=useState(()=>readLocal(timingKey,0));
  const estimate=lastTime>0 ? '上次生成用时 '+timeText(lastTime) : '预计生成时间 30 秒～2 分钟';

  useEffect(()=>()=>active.current?.abort(),[]);
  useEffect(()=>{
    const bounds=grid.current.getBoundingClientRect();
    if(bounds.top<0 || (step===2 && bounds.bottom>window.innerHeight))
      grid.current.scrollIntoView({block:'start'});
  },[step]);

  function update(patch) {
    setForm(old=>({...old,...patch}));
    setError('');
  }
  function openPicker(scene) {
    setFilter(scene?.id || '');
    setPicker(true);
  }
  function switchStep(next) {
    setError('');
    setStep(next);
  }
  function cancel(){
    active.current?.abort();
    active.current=null;
    setPending(null);
  }
  async function generate(){
    if(active.current)return;
    if(!settings.text && !settings.caseId){
      setStep(1);
      setError('请写一句话或选一张案卡。');
      requestAnimationFrame(()=>document.getElementById('topic-input')?.focus());
      return;
    }
    if(plan.kind==='play'){
      location.hash=toRoute('preview',{draft:draft.id});
      return;
    }
    const control=new AbortController();
    active.current=control;
    const started=Date.now();
    setPending({started,quick:plan.kind==='reuse'});
    setError('');
    try{
      const result=await api('generate',plan.body,undefined,control.signal);
      if(control.signal.aborted)return;
      if(!result.config?.story?.drama){
        const why={busy:'现在有其他游戏正在生成。',offline:'生成服务暂时无法连接。'};
        throw new Error((why[result.unavailable]||'这次没能生成完整游戏。')+'已保留你的选择，请稍后重试。');
      }
      const config=cleanConfig(result.config);
      const id=saveDraft(draft?.id || '',config);
      session.current={id,form};
      if(plan.kind==='new')writeLocal(timingKey,Math.max(1,Math.round((Date.now()-started)/1000)));
      // A browser Back and the player's own exit both land on the finished game.
      history.replaceState(history.state,'',toRoute('create',{draft:id}));
      location.hash=toRoute('preview',{draft:id});
    }catch(issue){
      if(!control.signal.aborted)setError(issue instanceof TypeError?'生成服务暂时无法连接，输入还在，请稍后重试。':issue.message);
    }finally{
      if(active.current===control){
        active.current=null;
        setPending(null);
      }
    }
  }

  async function loadText(event){
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file)return;
    if(!/\.(?:txt|md)$/i.test(file.name)||file.size>100_000){
      setError('请选择 100 KB 以内的 TXT 或 Markdown 文件。');
      return;
    }
    try{
      const prompt=(await file.text()).trim();
      if(!prompt || prompt.length>6000){setError('请导入 1～6000 字的案例。');return;}
      update({prompt});
    }catch{setError('读取文件失败，请粘贴案例正文。');}
  }

  return <div className="container inner-page workshop-page">
    <PageHeader title="创作工坊" eyebrow="游戏制作台" icon="spark"/>
    <div ref={grid} className={'workshop-grid workshop-step-'+step} data-reveal="">
      <ol className="steps steps-rail" aria-label="创作流程">
        {steps.map((name,index)=>{
          const n=index+1;
          const done=step>n && (n!==1 || !!settings.text || !!settings.caseId);
          return <li key={name} className={step===n?'current':done?'done':''}>
            <button disabled={!!pending || (n===3 && !draft)} onClick={()=>switchStep(n)}
              aria-current={step===n?'step':undefined}>
              <span>{done?<Icon name="check" size={16}/>:n}</span>{name}
              {n===2 && <small>可选</small>}
            </button>
          </li>;
        })}
      </ol>
      <div className="panel workshop-panel" aria-busy={!!pending}>
        {step===1 && <>
          <div className="studio-heading"><h2>这局想讲什么？</h2>
            <div className="topic-sources">
              <Button variant="outline" icon="file" onClick={()=>fileInput.current.click()}>导入案例</Button>
              <input ref={fileInput} hidden type="file" aria-label="导入 TXT 或 Markdown 案例"
                accept=".txt,.md,text/plain,text/markdown" onChange={loadText}/>
              <Button variant={selected?'lime':'outline'} icon="book" onClick={()=>openPicker()}>{selected?'更换案卡':'选案卡'}</Button>
            </div>
          </div>
          <div className="topic-entry">
            <div className="topic-write">
              <label className="field-label" htmlFor="topic-input">用一句话描述骗局</label>
              <textarea id="topic-input" className="prompt-box" maxLength={6000} value={form.prompt}
                onChange={event=>update({prompt:event.target.value})}
                placeholder={selected?'可以补充想让谁来玩、重点练习什么。':examples[0]}/>
              <div className="prompt-pills">{examples.map(item=>
                <button key={item} onClick={()=>update({prompt:item})}><Icon name="plus" size={13}/>{item}</button>)}</div>
            </div>
            <div className="topic-scenes">
              {selected ? <div className="case-chosen">
                <CaseArt card={selected}/>
                <div><button className="chosen-name" onClick={()=>openPicker()}>{selected.name}<Icon name="next"/></button>
                  <button className="selection-remove" onClick={()=>update({caseId:''})} aria-label="取消案卡">
                    <Icon name="close" size={16}/>取消</button>
                </div>
              </div> : <img className="studio-art" src="/art/hero.webp" alt=""/>}
              <h3>参考案卡 <small>可选</small></h3>
              <SceneChoices active="" onSelect={openPicker}/>
            </div>
          </div>
        </>}
        {step===2 && <FormatSettings format={format} settings={settings} update={update}/>}
        {step!==3 && <>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="panel-actions studio-create">
            {step===1 ? <Button variant="outline" icon="game" end="arrow" onClick={()=>switchStep(2)}>
              {format ? format.name+' · '+settings.audience : '选玩法与受众'}
            </Button> : <Button variant="outline" icon="arrow-left" onClick={()=>switchStep(1)}>返回主题</Button>}
            <div className="create-submit">
              {plan.kind==='new' && <span><Icon name="timer" size={17}/>{estimate}</span>}
              <Button icon={plan.kind==='play'?'play':'spark'} disabled={!!pending} onClick={generate}>
                {plan.kind==='play'?'试玩游戏':plan.kind==='reuse'?'应用并试玩':'一键生成游戏'}
              </Button>
            </div>
          </div>
        </>}
        {step===3 && draft && <>
          <GameLaunch draft={draft} onShare={onShare} notify={notify}/>
          <div className="panel-actions">
            <Button variant="outline" icon="back" onClick={()=>switchStep(2)}>调整玩法与受众</Button>
            <Button variant="plain" href="#/works" end="arrow">我的作品</Button>
          </div>
        </>}
      </div>
    </div>
    {picker && <Modal title="选择案卡" width="workshop-cards" close={()=>setPicker(false)}>
      <CasePicker selected={selected} choose={id=>update({caseId:id===form.caseId?'':id})}
        scene={SCENE_BY_ID[filter]} filter={filter} setFilter={setFilter} close={()=>setPicker(false)}/>
    </Modal>}
    {pending && <GenerationTimer {...pending} cancel={cancel} estimate={estimate}/>}
  </div>;
}

export function ShareDialog({ draft, close, onPublished, notify }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let cancelled = false;
    async function publish() {
      try {
        const result = await api('games', draft.config);
        const link = `${location.origin}${location.pathname}#/play/${result.id}`;
        const qr = result.status === 'published' ? await QRCode.toDataURL(link, { width: 256, margin: 2, errorCorrectionLevel: 'M' }) : '';
        if (!cancelled) {
          onPublished(draft.id, result);
          setState({ ...result, link, qr });
        }
      } catch (issue) {
        if (!cancelled) setState({ error: issue.message });
      }
    }
    void publish();
    return () => { cancelled = true; };
  }, [draft]);
  return <Modal title="发布与分享" close={close}>
    {state.loading ? <p role="status">正在生成试玩链接和二维码…</p>
      : state.error ? <p className="error-text" role="alert">{state.error}</p>
      : state.status !== 'published' ? <>
        <div className="aside-note"><Icon name="filecheck" /><div><strong>{state.status === 'declined' ? '自定义内容需调整' : '等待内容审核'}</strong>
          <p>这份作品需要复核。你可以继续本地试玩，也可以从内容审核台查看进度。</p></div></div>
        <div className="modal-actions end"><Button href="#/admin" onClick={close} end="arrow">打开审核台</Button></div>
      </> : <>
        <div className="share-preview"><img src={state.qr} width="190" height="190" alt="打开已发布游戏的二维码" />
          <div><Chip color="lime">已发布</Chip><h3>{openScene(draft.config).name}</h3>
            <p>扫码即可打开试玩。分享链接会保留当前的案卡、玩法和关卡配置。</p>
            {/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && <small>本机地址适合当前设备试玩。手机扫码请从局域网或部署地址发布。</small>}
            <a className="text-link" href={state.qr} download="反诈小游戏二维码.png">下载二维码 <Icon name="download" size={15} /></a>
          </div>
        </div>
        <label className="field-label">试玩链接<input readOnly value={state.link} onFocus={event => event.target.select()} /></label>
        <div className="modal-actions end"><Button variant="outline" href={`#/play/${state.id}`} onClick={close} icon="play">打开链接</Button>
          <PosterButton game={openScene(draft.config)} qr={state.qr} notify={notify}/>
          <Button icon="copy" onClick={async () => { try { await copyText(state.link); notify('已复制试玩链接。'); } catch (issue) { notify(issue.message); } }}>复制链接</Button></div>
      </>}
  </Modal>;
}
