import { LayoutGrid, List, Shuffle, Trash2, Trophy } from 'lucide-react';
import React, { useMemo, useState, useEffect } from 'react';
import {
  AUDIENCES, CASES, CASE_BY_ID, CATEGORIES, CATEGORY_BY_ID, LIBRARY_DATE,
  SOURCES,
} from './data.mjs';
import { openScene } from './engine.mjs';
import { defaultFormat, FORMATS, tierIndex, TIERS } from './micro.mjs';
import { api, Button, Chip, Empty, Icon, Modal, PageHeader, prettyDate, toRoute } from './ui.jsx';

export function CaseArt({ card }) {
  return card.art !== null
    ? <div className={`case-art case-panel case-panel-${card.art}`} role="img" aria-label={`${card.name}插画`} />
    : <div className="case-art case-photo" role="img" aria-label={`${card.name}插画`} style={{ backgroundImage: `url(/art/cases/${card.id}.webp)` }} />;
}

export function SceneArt({ game, onState }) {
  const [custom,setCustom] = useState('');
  useEffect(() => {
    const id = game.scene.artId;
    setCustom('');
    onState?.(id ? 'queued' : '');
    if (!id) return;
    let cancelled=false;
    let timer;
    let attempts=0;
    async function poll() {
      try {
        const art = await api('art/' + id);
        if (cancelled) return;
        onState?.(art.status);
        if (art.status === 'ready') setCustom('/api/images/' + id);
        else if ((art.status === 'queued' || art.status === 'working') && ++attempts<90) timer = setTimeout(poll,art.status==='queued'?12000:4000);
      } catch { /* Existing illustration is always available. */ }
    }
    void poll();
    return () => { cancelled=true; clearTimeout(timer); };
  },[game.scene.artId,onState]);
  return custom ? <img className="case-art" src={custom} alt={game.case.name} onError={() => { setCustom(''); onState?.('missing'); }}/> : <CaseArt card={game.case}/>;
}

function CaseCard({ card, choose, order }) {
  const [revealed, setRevealed] = useState(false);
  const category = CATEGORY_BY_ID[card.category];
  const tier = TIERS[tierIndex(card.id)];
  return <article className="case-card" style={{'--order':order % 6}}>
    <button className="card-cover-button" onClick={() => choose(card)} aria-label={revealed ? card.flags.slice(0,2).join('，') + '，查看' + card.name : '查看' + card.name}>
      <div className="case-faces" data-revealed={revealed}>
        <div className="case-front"><CaseArt card={card}/><Chip color={category.color}><Icon name={category.icon} size={15}/>{category.label}</Chip></div>
        <div className="case-back" aria-hidden={!revealed}>
          <strong><Icon name="search" size={17}/>破绽在哪儿？</strong>
          {card.flags.slice(0,2).map(flag => <span key={flag}>{flag}</span>)}
        </div>
      </div>
    </button>
    <div className="case-card-body">
      <div className="case-name"><h3><button onClick={() => choose(card)}>{card.name}</button></h3>
        <span><Trophy size={16} fill={tier.color}/>{tier.name}</span></div>
      <p>{card.hook}</p>
      <div className="case-links">
        <button onClick={() => setRevealed(!revealed)} aria-pressed={revealed}><Icon name="repeat" size={16}/>{revealed ? '翻回正面' : '看破绽'}</button>
        <a className="text-link" href={toRoute('create', { case: card.id })}>用作选题 <Icon name="external" size={16}/></a>
      </div>
    </div>
  </article>;
}

export function CaseDetails({ card, close, notify }) {
  const [reporting, setReporting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const source = SOURCES[card.source];
  const firstTemplate = defaultFormat(card.id);
  async function submitReport() {
    setBusy(true); setError('');
    try {
      await api('feedback', { caseId: card.id, message });
      setReporting(false); setMessage(''); notify('纠错反馈已送到内容审核台。');
    } catch (issue) { setError(issue.message); }
    finally { setBusy(false); }
  }
  return <Modal title={card.name} close={close} width="modal-wide">
    <div className="case-detail-banner"><CaseArt card={card} /></div>
    <div className="meta-row"><Chip color={CATEGORY_BY_ID[card.category].color}>{CATEGORY_BY_ID[card.category].label}</Chip>
      <Chip>{card.channel}</Chip><Chip>{TIERS[tierIndex(card.id)].name}</Chip></div>
    <p className="lead">{card.hook}</p>
    <div className="case-insights">
      <section><h3><Icon name="alert" /> 值得暂停的线索</h3><ul>{card.flags.map(flag => <li key={flag}>{flag}</li>)}</ul></section>
      <section><h3><Icon name="shield" /> 可以做什么</h3><ol>{card.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
    </div>
    <p className="source-line">案卡整理日期 {LIBRARY_DATE} · <a href={source.url} target="_blank" rel="noreferrer">{source.label} <Icon name="external" size={13} /></a></p>
    {reporting && <div className="inline-form">
      <label htmlFor="report-note">需要核对的地方</label>
      <textarea id="report-note" maxLength={260} value={message} onChange={event => setMessage(event.target.value)} placeholder="请说明哪条内容需要复核，隐去个人信息。" />
      {error && <p className="error-text" role="alert">{error}</p>}
      <Button variant="outline" disabled={busy || !message.trim()} onClick={submitReport}>提交反馈</Button>
    </div>}
    <div className="modal-actions">
      <button className="text-link" onClick={() => setReporting(!reporting)}><Icon name="flag" size={15} /> 内容纠错</button>
      <div className="button-row">
        <Button variant="outline" href={toRoute('guide', { case: card.id, template: firstTemplate, from: 'library' })} target="_blank" rel="noopener" icon="clipboard">讲解卡</Button>
        <Button variant="outline" href={toRoute('play', { case: card.id, template: firstTemplate, from: 'library' })} icon="play">试玩此案</Button>
        <Button href={toRoute('create', { case: card.id })} end="arrow">用作选题</Button>
      </div>
    </div>
  </Modal>;
}

export function Library({ notify }) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState('');
  const [audience, setAudience] = useState('');
  const [activeCase, setActiveCase] = useState(null);
  const cards = useMemo(() => {
    const query = text.trim().toLowerCase();
    return CASES.filter(card => (!category || card.category === category) &&
      (!audience || card.audiences.includes(audience)) &&
      [card.name, card.hook, ...card.keywords, ...card.flags].some(value => value.toLowerCase().includes(query)));
  }, [text, category, audience]);
  const lastDraw = React.useRef(null);
  function drawCase() {
    const pool = cards.length > 1 ? cards.filter(card => card !== lastDraw.current) : cards;
    lastDraw.current = pool[Math.floor(Math.random() * pool.length)];
    setActiveCase(lastDraw.current);
  }
  return <div className="container inner-page catalog library-page">
    <PageHeader actions={<Button variant="lime" disabled={!cards.length} onClick={drawCase}><Shuffle size={18}/>抽一张案卡</Button>} title="骗局图鉴" eyebrow={<span aria-live="polite">{cards.length} 张案卡</span>} icon="book" />
    <div className="filter-section">
      <div className="filter-row"><label className="searchbar"><Icon name="search" /><input value={text} onChange={event => setText(event.target.value)} placeholder="搜索骗局、关键词或破绽" aria-label="搜索骗局" /></label>
        <label className="select-label">适合人群<select value={audience} onChange={event => setAudience(event.target.value)}><option value="">全部人群</option>
          {AUDIENCES.map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <div className="tab-row" aria-label="骗局分类">
        <button aria-pressed={!category} className={!category ? 'selected' : ''} onClick={() => setCategory('')}>全部</button>
        {CATEGORIES.map(item => <button key={item.id} aria-pressed={category === item.id} className={category === item.id ? 'selected' : ''} onClick={() => setCategory(item.id)}>
          <Icon name={item.icon} size={15} />{item.label}
        </button>)}
      </div>
    </div>
    {cards.length ? <div className="cards-grid" key={category+audience}>{cards.map((card,order) => <CaseCard key={card.id} order={order} card={card} choose={setActiveCase} />)}</div>
      : <Empty icon="search" title="没有找到匹配的案卡" description="试试「退款」「屏幕共享」或清空筛选条件。"
        action={<Button variant="outline" onClick={() => { setText(''); setCategory(''); setAudience(''); }}>清空筛选</Button>} />}
    {activeCase && <CaseDetails card={activeCase} close={() => setActiveCase(null)} notify={notify} />}
  </div>;
}

function TemplateArt({ template }) {
  return <div className="template-art" role="img" aria-label={`${template.name}插画`} style={{ backgroundImage: `url(/art/templates/${template.cover || template.id}.webp)` }} />;
}

function TemplateCard({ template }) {

  return <article className="template-card">
    <TemplateArt template={template} />
    <div className={`template-action tone-${template.color}`}><Icon name={template.icon} size={15} /><span>{template.action}</span></div>
    <div className="template-card-body"><h3>{template.name}</h3><p>{template.detail}</p>
      <div className="button-row">
        <Button variant="outline" href={toRoute('play', { case: template.demo, template: template.id, from:'templates' })} icon="play">试玩</Button>
        <Button variant="plain" href={toRoute('create', { template: template.id })} end="arrow">用此玩法</Button>
      </div>
    </div>
  </article>;
}

export function Templates() {
  return <div className="container inner-page">
    <PageHeader title="情景玩法" eyebrow={FORMATS.length + " 种玩法"} icon="game" color="peach" />
    <div className="cards-grid mh-template-grid">{FORMATS.map(template => <TemplateCard key={template.id} template={template} />)}</div>
  </div>;
}

function FirstWork() {
  return <section className="first-work">
    <div><h2>从哪一张<br/>开始创作？</h2>
      <Button variant="lime" href="#/library" end="arrow">去图鉴挑选</Button>
    </div>
    <div className="starter-fan">
      {['game-recharge','refund','ai-voice'].map(id => <a key={id} href={toRoute('create',{case:id})}>
        <CaseArt card={CASE_BY_ID[id]}/><strong>{CASE_BY_ID[id].name}<Icon name="external" size={16}/></strong>
      </a>)}
    </div>
  </section>;
}

export function Works({ drafts, remove, duplicate, onShare }) {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [publishing, setPublishing] = useState(null);
  const [compact, setCompact] = useState(false);
  const published = drafts.filter(draft => draft.status === 'published').length;
  const items = useMemo(() => drafts
    .filter(draft => tab === 'all' || (tab === 'published') === (draft.status === 'published'))
    .map(draft => ({draft, game:openScene(draft.config)}))
    .filter(({game}) => game.name.toLowerCase().includes(search.trim().toLowerCase())), [drafts,tab,search]);
  return <div className="container inner-page catalog works-page">
    <PageHeader title="我的作品" eyebrow="个人作品库"
      icon="bag" actions={<Button href="#/create" icon="plus">新建小游戏</Button>} />
    {drafts.length > 0 ? <>
      <div className="filter-row">
        <div className="tab-row" aria-label="作品状态">{[['all','全部作品',drafts.length],['draft','草稿与待审',drafts.length-published],['published','已发布',published]].map(([id,name,count]) =>
          <button key={id} aria-pressed={tab === id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>{name}<span>{count}</span></button>)}</div>
        <label className="searchbar"><Icon name="search" /><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="按作品名称查找" aria-label="搜索作品" /></label>
        <div className="view-switch">
          <button aria-label="封面视图" aria-pressed={!compact} onClick={() => setCompact(false)}><LayoutGrid size={19}/></button>
          <button aria-label="列表视图" aria-pressed={compact} onClick={() => setCompact(true)}><List size={20}/></button>
        </div>
      </div>
      {items.length ? <div className="work-list" data-compact={compact} key={tab+compact}>{items.map(({draft,game},order) => {
        const preview = toRoute('preview', { draft: draft.id });
        const edit = toRoute('create', { draft: draft.id });
        return <article className="work-card" key={draft.id} style={{'--order':order % 6}}>
          <a className="work-cover" href={preview} aria-label={'试玩'+game.name}>
            <CaseArt card={game.case}/><span><Icon name="play" size={23}/></span>
          </a>
          <div className="work-info">
            <div className="meta-row"><Chip color={draft.status === 'published' ? 'lime' : draft.status === 'pending' ? 'yellow' : 'sky'}>
              {({published:'已发布',pending:'待审核',declined:'需调整'})[draft.status] || '草稿'}</Chip><time>{prettyDate(draft.updatedAt)}</time></div>
            <h3><a href={edit}>{game.name}</a></h3>
            <p><Icon name={game.template.icon} size={16}/>{game.template.name} · {draft.config.audience} · 含讲解 {draft.config.duration} 分钟</p>
          </div>
          <div className="work-actions">
            <Button href={preview} icon="play">试玩</Button>
            <Button variant="outline" href={edit}>编辑</Button>
            <button title="发布分享" className="icon-button" onClick={() => draft.status === 'published' ? onShare(draft) : setPublishing(draft)} aria-label="分享作品"><Icon name="qr" /></button>
            <button title="复制草稿" className="icon-button" onClick={() => duplicate(draft)} aria-label="复制草稿"><Icon name="copy" /></button>
            <button title="删除本地作品" className="icon-button" onClick={() => setDeleting(draft)} aria-label="删除本地作品"><Trash2 size={17}/></button>
          </div>
        </article>;
      })}</div> : <Empty title="没有符合条件的作品" icon="search"
        action={<Button variant="outline" onClick={() => {setSearch(''); setTab('all');}}>查看全部作品</Button>} />}
    </> : <FirstWork/>}
    {publishing && <Modal title="确认发布作品？" close={() => setPublishing(null)}>
      <p>发布后会生成可供游玩的链接与二维码。</p>
      <div className="modal-actions end"><Button variant="outline" onClick={() => setPublishing(null)}>取消</Button>
        <Button onClick={() => { const target = publishing; setPublishing(null); onShare(target); }}>发布分享</Button></div>
    </Modal>}
    {deleting && <Modal title="删除这份本地作品？" close={() => setDeleting(null)}>
      <p>已发布的链接可以继续使用。此浏览器里的草稿、编辑入口和本地副本会移除。</p>
      <div className="modal-actions end"><Button variant="outline" onClick={() => setDeleting(null)}>取消</Button>
        <Button onClick={() => { remove(deleting.id); setDeleting(null); }}>删除本地作品</Button></div>
    </Modal>}
  </div>;
}
