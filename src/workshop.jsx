import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AUDIENCES, CASES, CASE_BY_ID, DURATIONS, EXAMPLE_CONFIG, MODES, SCENES,
  SCENE_BY_ID,
} from './data.mjs';
import { analyzeInput, cleanConfig, openScene } from './engine.mjs';
import { defaultFormat, findTemplate, FORMATS, normalFormat, inferFormat } from './micro.mjs';
import { resultNames } from './drama.mjs';
import { PosterButton } from './rewards.jsx';
import { CaseArt, SceneArt } from './pages.jsx';
import { api, Button, Chip, copyText, Icon, Modal, PageHeader, toRoute } from './ui.jsx';

const examples = [
  '给初二学生做一个游戏充值诈骗的证据拼图',
  '社区活动做一次冒充客服退款的 3 分钟演练',
  '给老人做一个保健品诈骗游戏',
  '企业员工用线索圆桌识别冒充领导转账',
];
const steps = ['确定主题', '选择玩法', '预览与发布'];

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

function CasePicker({ selected, choose, scene, filter, onScene, setFilter, configure }) {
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
    if (item) onScene(item);
    else setFilter('');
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
        <b><Icon name={picked ? 'check' : 'plus'}/>{picked ? '已选案卡' : '选择这张案卡'}</b>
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
    <TopicActions disabled={!picked} configure={configure}/>
  </div>;
}

function TopicActions({ disabled, configure }) {
  return <div className="panel-actions">
    <Button href="#/library" variant="plain" icon="book">先看看图鉴</Button>
    <Button disabled={disabled} onClick={configure} end="arrow">下一步，选择玩法</Button>
  </div>;
}

export function Workshop({ route, draft, saveDraft, onShare, notify }) {
  const selectedScene = SCENE_BY_ID[route.get('scene')] ?? SCENES[0];
  const initialCase = CASE_BY_ID[route.get('case')];
  const presetTemplate = findTemplate(route.get('template'));
  const [step, setStep] = useState(draft ? 3 : initialCase ? 2 : 1);
  const [sourceMode, setSourceMode] = useState(draft || initialCase || route.get('scene') ? 'cards' : 'phrase');
  const [filter, setFilter] = useState(!initialCase && !draft ? SCENE_BY_ID[route.get('scene')]?.id || '' : '');
  const initialId = initialCase?.id ?? (filter ? selectedScene.examples[0] : '');
  const [prompt, setPrompt] = useState('');
  const [promptError, setPromptError] = useState('');
  const [fileName, setFileName] = useState('');
  const [config, setConfig] = useState(draft?.config ?? {
    ...EXAMPLE_CONFIG, version:2, caseId: initialId, templateId: presetTemplate ? normalFormat(presetTemplate.id) : defaultFormat(initialId),
    sceneId: selectedScene.id, audience: selectedScene.audience, duration: 5, modeId: route.get('scene') === 'class' ? 'present' : 'solo',
    seed: Date.now() >>> 0, title: '', variants: {}, edits: {},
  });
  const [draftId, setDraftId] = useState(draft?.id ?? '');
  const [matchedCases, setMatchedCases] = useState([]);
  const [ready, setReady] = useState(Boolean(draft));
  const [error, setError] = useState('');
  const [generating,setGenerating] = useState(false);
  const [origin,setOrigin] = useState('');
  const [artState,setArtState] = useState('');
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState('');
  const selected = CASE_BY_ID[config.caseId];
  const script=config.story?.drama?.script;
  const scene = SCENE_BY_ID[config.sceneId];

  const format = findTemplate(normalFormat(config.templateId));
  const gridRef = React.useRef(null);
  useEffect(() => {
    const grid = gridRef.current;
    if (grid.getBoundingClientRect().top < 0) grid.scrollIntoView({ block: 'start' });
  }, [step, sourceMode]);

  const game = useMemo(() => ready && step === 3 ? openScene(config) : null, [ready, step, config]);

  function update(values) {
    setConfig(old => ({ ...old, ...values }));
    setError('');
  }

  function choose(id) {
    setOrigin('');
    const card = CASE_BY_ID[id];
    update({ caseId: id, templateId: presetTemplate ? normalFormat(presetTemplate.id) : defaultFormat(card.id), story:undefined, edits: {}, variants: {} });
    setPromptError('');
  }

  function selectScene(item) {
    setSourceMode('cards');
    setFilter(item.id);
    update({ sceneId: item.id, audience: item.audience });
    choose(item.examples[0]);
    setMatchedCases([]);
  }

  function configure() {
    if (sourceMode === 'cards') setMatchedCases([]);
    else {
      if (!prompt.trim()) { setPromptError('请先写下主题或导入案例。'); return; }
      const { matches, ...settings } = analyzeInput(prompt, config.sceneId);
      const caseId = matches[0] || SCENE_BY_ID[settings.sceneId].examples[0];
      setFilter('');
      update({ ...settings, caseId, templateId: presetTemplate ? normalFormat(presetTemplate.id) : inferFormat(prompt) || defaultFormat(caseId),
        story: undefined, edits: {}, variants: {} });
      setMatchedCases(matches);
    }
    setStep(2);
  }

  async function createStory(fromCard) {
    if(generating)return;
    const raw=fromCard ? selected.name+'。'+selected.hook : prompt.trim();
    const showError=setError;
    if(!raw){showError('请描述你想演练的情景。');return;}
    setGenerating(true);
    showError('');
    try {
      const local=analyzeInput(raw,config.sceneId);
      const forced=config.templateId;
      const result=await api('generate',{text:raw,sceneId:config.sceneId,templateId:forced,
        caseId:config.caseId,audience:config.audience,modeId:config.modeId,duration:config.duration});
      if(!result.config?.story?.drama){
        const why={busy:'本地模型正在为其他作品编剧。',validation:'剧本或分镜未通过校验。',offline:'本地编剧模型还没连上。'};
        throw new Error((why[result.unavailable]||'没有收到完整剧本。')+' 已保留输入，请稍后重试。');
      }
      const clean=cleanConfig({...result.config,version:2,edits:{},variants:{},title:''});
      persist(clean);
      setConfig(clean);
      setMatchedCases([...new Set([clean.caseId,...local.matches])]);
      setReady(true);
      setOrigin('剧本与分镜已完成');
      setStep(3);
    }catch(issue){
      showError(issue instanceof TypeError?'生成服务暂时无法连接，输入还在，请稍后重试。':issue.message);
    }finally{setGenerating(false);}
  }

  async function loadText(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/\.(?:txt|md)$/i.test(file.name) || file.size > 100_000) {
      setPromptError('请选择 100 KB 以内的 TXT 或 Markdown 文件。');
      return;
    }
    try {
      setPrompt((await file.text()).slice(0, 6000));
      setFileName(file.name);
      setPromptError('');
    } catch { setPromptError('读取文件失败，请粘贴案例正文。'); }
  }

  function persist(values = config) {
    const cleaned = cleanConfig(values);
    const id = saveDraft(draftId, cleaned);
    setDraftId(id);
    return { id, config: cleaned };
  }

  function generate() {
    if(!config.story?.drama)return createStory(sourceMode === 'cards' || !prompt.trim());
    // A creator returning to the settings of an existing draft keeps their script.
    try {
      persist();
      setReady(true);setStep(3);
    }catch(issue){setError(issue.message);}
  }

  function applyEdits(values) {
    try {
      const cleaned = cleanConfig(values);
      setConfig(cleaned);
      persist(cleaned);
      setEditing(null); setError('');
    } catch (issue) { setError(issue.message); }
  }

  function editRound(index) {
    setEditing(index); setEditText(config.edits[index] || game.rounds[index].context); setError('');
  }

  return <div className="container inner-page workshop-page">
    <PageHeader title="创作工坊" eyebrow="游戏制作台" icon="spark" />
    <div ref={gridRef} className={`workshop-grid workshop-step-${step}`} data-reveal="">
      <ol className="steps steps-rail" aria-label="创作流程">
        {steps.map((name, index) => <li key={name} className={`${step === index + 1 ? 'current' : ''} ${step > index + 1 ? 'done' : ''}`}>
          <button disabled={generating||index + 1 > step} onClick={() => setStep(index + 1)} aria-current={step === index + 1 ? 'step' : undefined}>
            <span>{step > index + 1 ? <Icon name="check" size={16} /> : index + 1}</span>{name}
          </button>
        </li>)}
      </ol>
      <div className="panel workshop-panel" aria-busy={generating} inert={generating}>
        {step === 1 && <>
          <div className="studio-heading"><h2>这局想讲什么？</h2>
          <div className="tab-row source-tabs" aria-label="选择输入方式">
            {[['phrase', '一句话'], ['cards', '选案卡'], ['import', '导入案例']].map(([id, label]) =>
              <button key={id} aria-pressed={sourceMode === id} className={sourceMode === id ? 'selected' : ''} onClick={() => { setSourceMode(id); setPromptError(''); }}>
                <Icon name={{ phrase: 'message', cards: 'book', import: 'file' }[id]} size={16} />{label}
              </button>)}
          </div></div>
          {sourceMode === 'cards' ? <CasePicker selected={selected} choose={choose} scene={scene} filter={filter} onScene={selectScene} setFilter={setFilter} configure={configure}/> :
          <div className="topic-entry"><div className="topic-write">
            <label className="field-label" htmlFor="topic-input">{sourceMode === 'phrase' ? '一句话描述活动' : '粘贴或上传案例'}</label>
            <textarea id="topic-input" className="prompt-box" maxLength={6000} value={prompt}
              onChange={event => { setPrompt(event.target.value); setPromptError(''); }}
              placeholder={sourceMode === 'phrase' ? examples[0] : '粘贴新闻或案例摘要。请去掉真实姓名、联系方式和账号信息。'} />
            {sourceMode === 'phrase' ? <div className="prompt-pills">{examples.map(item =>
              <button key={item} onClick={() => { setPrompt(item); setPromptError(''); }}><Icon name="plus" size={13} />{item}</button>)}</div>
              : <label className="file-drop"><Icon name="file" /><span>{fileName || '选择 TXT 或 Markdown 文件'}</span>
                <input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={loadText} /></label>}
            <p className="field-note">请勿填写真实姓名、联系方式或账号。</p>
          </div>
          <div className="topic-scenes">
            <img className="studio-art" src="/art/hero.webp" alt=""/>
            <h3>按场景选案卡</h3><SceneChoices active="" onSelect={selectScene}/>
          </div></div>}
          {promptError && <p className="error-text" role="alert">{promptError}</p>}
          {sourceMode !== 'cards' && <TopicActions configure={configure}/>}
        </>}
        {step === 2 && <>
          <div className="studio-heading"><h2>这局怎么玩？</h2>
            <button className="topic-back" aria-label={'返回选题，当前主题为'+selected.name} onClick={() => setStep(1)}><CaseArt card={selected}/>{selected.name}<Icon name="back" size={16}/></button>
          </div>
          {matchedCases.length > 1 && <label className="matched-select">切换匹配案卡
            <select value={config.caseId} onChange={event => choose(event.target.value)}>
              {matchedCases.map(id => <option key={id} value={id}>{CASE_BY_ID[id].name}</option>)}
            </select></label>}
          <div className="studio-deck format-deck">
            <div className="studio-tiles template-picker" role="group" aria-label="选择游戏模板">
              {FORMATS.map((item,index) => <button key={item.id} style={{'--order':index}} aria-pressed={format.id === item.id}
                onClick={() => update({ templateId:item.id, story:item.id === config.templateId ? config.story : undefined })}
                className={format.id === item.id ? 'template-pick selected' : 'template-pick'}>
                <img src={'/art/templates/'+(item.cover||item.id)+'.webp'} alt=""/>
                <strong>{item.name}</strong>{format.id === item.id && <Icon name="check"/>}
              </button>)}
            </div>
            <StudioPoster format={format} label="已选玩法"/>
          </div>
          <div className="studio-settings">
          <div className="config-fields">
            <label className="field-label">使用场景<select value={config.sceneId} onChange={event => { setFilter(''); update({ sceneId: event.target.value, audience: SCENE_BY_ID[event.target.value].audience }); }}>
              {SCENES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            <label className="field-label">参与人群<select value={config.audience} onChange={event => update({ audience: event.target.value,story:undefined })}>
              {AUDIENCES.map(item => <option key={item}>{item}</option>)}</select></label>
            <label className="field-label">活动时长<select value={config.duration} onChange={event => update({ duration: Number(event.target.value) })}>
              {DURATIONS.map(item => <option key={item} value={item}>{item} 分钟（含讲解）</option>)}</select></label>
          </div>
          <div><h3 className="field-title">互动方式</h3>
          <div className="mode-row" role="group" aria-label="选择互动方式">
            {MODES.map(item => <button key={item.id} className={`mode-button ${config.modeId === item.id ? 'selected' : ''}`}
              aria-pressed={config.modeId === item.id} onClick={() => update({ modeId: item.id })}><Icon name={item.icon} />{item.label}</button>)}
          </div>
          </div></div>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="panel-actions"><Button variant="outline" icon="arrow-left" onClick={() => setStep(1)}>上一步</Button>
            <Button icon="spark" end="arrow" disabled={generating} onClick={generate}>{generating?'正在写剧本、编排分镜…':config.story?.drama?'保存并返回预览':'生成这局游戏'}</Button></div>
        </>}
        {game && <>
          <div className="preview-title"><div><Chip color="lime">{origin ? origin + ' · ' : ''}草稿已保存</Chip><h2>{game.name}</h2></div>
            <button className="text-link" onClick={() => { setEditing('title'); setEditText(config.title || game.name); setError(''); }}>修改标题</button></div>
          <div className="preview-actions">
            <Button icon="play" href={toRoute('preview', { draft: draftId })}>试玩游戏</Button>
            <Button variant="outline" icon="monitor" href={toRoute('preview', { draft: draftId, present: 1 })}>投屏</Button>
            <Button variant="outline" icon="clipboard" href={toRoute('guide', { draft: draftId })}>讲解卡</Button>
            <PosterButton game={game} notify={notify}/>
            <Button variant="lime" icon="qr" onClick={() => onShare({ id: draftId, config })}>发布分享</Button>
          </div>
          <div className="mh-preview"><SceneArt game={game} onState={setArtState}/><div><strong>{script?script.role:game.template.name} · 1～2 分钟</strong><p>{script?.lead||game.rounds[0].context}</p><small>{script?.goal||game.template.action}</small>
            {artState && <small className="mh-art-status" role="status">{{queued:'专属插图已排队，原画版可以先玩',working:'专属插图绘制中，完成后自动切换',ready:'专属场景已就绪',missing:'当前使用原案卡插图'}[artState]}</small>}</div></div>
          <div className="subheading"><h3>{script?'剧本预览':'关卡预览'}</h3><span>{script?'3 轮交涉 · 3 种结局':game.rounds.length+' 步演练'}</span></div>
          <div className="round-preview-list">
            {script&&<details className="round-preview">
              <summary><strong>开场　{script.place}</strong><Icon name="down" size={16}/></summary>
              <div className="round-preview-body">
                {script.opening.map((o,i)=><p key={i}><strong>{o.who}</strong>　{o.line}</p>)}
                <p><strong>{script.sender}</strong>　{script.hook}</p>
              </div>
            </details>}
            {game.rounds.map((round, index) => <details key={round.id} className="round-preview">
            <summary><span className="step-marker">{index + 1}</span><strong>{round.question}</strong><Icon name="down" size={16} /></summary>
            <div className="round-preview-body"><p>{round.context}</p>
              {script&&<><p><strong>{script.sender}</strong>　{script.rounds[index].press}</p>
                <p>我心想　{script.rounds[index].thought}</p>
                {['yield','check'].map(key=>{
                  const path=script.rounds[index][key];
                  return <p key={key}><strong>「{path.label}」</strong>　{script.sender}答「{path.reply}」</p>;
                })}</>}
              <p className="muted">解析 · {round.explanation}</p>
              <div className="button-row">
                <Button variant="outline" onClick={() => editRound(index)}>修改情境</Button>
                {script?<Button variant="plain" disabled={!config.edits[index]} onClick={()=>applyEdits({...config,
                  edits:{...config.edits,[index]:''}})}>还原原稿</Button>:<Button variant="plain" icon="repeat" onClick={() => applyEdits({ ...config,
                  variants: { ...config.variants, [index]: ((config.variants[index] || 0) + 1) % 100 } })}>换个表述</Button>}
              </div>
            </div>
          </details>)}
            {script&&<details className="round-preview">
              <summary><strong>三个结局与复盘</strong><Icon name="down" size={16}/></summary>
              <div className="round-preview-body">{Object.entries(resultNames).map(([key,title])=>
                <p key={key}><strong>{title}</strong>　{script.endings[key].map(o=>o.line).join(' ')}</p>)}
                <p className="muted">{script.lesson}</p>
              </div>
            </details>}
          </div>
          <div className="panel-actions"><Button variant="outline" icon="arrow-left" onClick={() => setStep(2)}>调整配置</Button>
            <Button variant="plain" href="#/works" end="arrow">查看我的作品</Button></div>
        </>}
      </div>
    </div>
    {editing !== null && <Modal title={editing === 'title' ? '编辑作品标题' : '编辑这一步的情境'} close={() => { setEditing(null); setError(''); }}>
      <label className="field-label" htmlFor="edit-text">{editing === 'title' ? '作品标题' : '情境文字'}</label>
      {editing === 'title' ? <input id="edit-text" value={editText} maxLength={48} onChange={event => setEditText(event.target.value)} />
        : <textarea id="edit-text" value={editText} maxLength={script?44:100} onChange={event => setEditText(event.target.value)} />}
      <p className="field-note">添加的文字可以先在本地试玩，发布前进入内容审核。</p>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="modal-actions end"><Button variant="outline" onClick={() => setEditing(null)}>取消</Button>
        <Button onClick={() => applyEdits(editing === 'title' ? { ...config, title: editText }
          : { ...config, edits: { ...config.edits, [editing]: editText } })}>保存修改</Button></div>
    </Modal>}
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
          <p>自定义标题或情境需要复核。你可以继续本地试玩，也可以从内容审核台查看进度。</p></div></div>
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
