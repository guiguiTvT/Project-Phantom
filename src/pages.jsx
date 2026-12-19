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

function CaseCard({ card, choose }) {
  const category = CATEGORY_BY_ID[card.category];
  return <article className="case-card">
    <button className="card-cover-button" onClick={() => choose(card)} aria-label={`查看${card.name}`}><CaseArt card={card} /></button>
    <div className="case-card-body">
      <div className="card-meta"><Chip color={category.color}>{category.label}</Chip><span>{TIERS[tierIndex(card.id)].name}</span></div>
      <h3><button onClick={() => choose(card)}>{card.name}</button></h3>
      <p>{card.hook}</p>
      <a className="text-link" href={toRoute('create', { case: card.id })}>用这张案卡生成 <Icon name="external" size={15} /></a>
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
  return <div className="container inner-page">
    <PageHeader title="骗局图鉴" description={`${CASES.length} 张情境案卡，带你识别诱因、看清破绽，知晓应对动作。`} icon="book" color="lime" />
    <div className="filter-section">
      <div className="filter-row"><label className="searchbar"><Icon name="search" /><input value={text} onChange={event => setText(event.target.value)} placeholder="搜索骗局、关键词或破绽" aria-label="搜索骗局" /></label>
        <label className="select-label">适合人群<select value={audience} onChange={event => setAudience(event.target.value)}><option value="">全部人群</option>
          {AUDIENCES.map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <div className="tab-row" aria-label="骗局分类">
        <button className={!category ? 'selected' : ''} onClick={() => setCategory('')}>全部</button>
        {CATEGORIES.map(item => <button key={item.id} className={category === item.id ? 'selected' : ''} onClick={() => setCategory(item.id)}>
          <Icon name={item.icon} size={15} />{item.label}
        </button>)}
      </div>
    </div>
    <div className="results-count" aria-live="polite">找到 {cards.length} 张案卡</div>
    {cards.length ? <div className="cards-grid">{cards.map(card => <CaseCard key={card.id} card={card} choose={setActiveCase} />)}</div>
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
    <PageHeader title="情景玩法" description="拼回截图、连接证词、遮住隐私或接通原渠道。挑一种方式开始演练。" icon="game" color="peach" />
    <div className="cards-grid mh-template-grid">{FORMATS.map(template => <TemplateCard key={template.id} template={template} />)}</div>
  </div>;
}

export function Works({ drafts, remove, duplicate, onShare }) {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [publishing, setPublishing] = useState(null);
  const items = drafts.filter(draft => (tab === 'all' || (tab === 'published' ? draft.status === 'published' : draft.status !== 'published')) &&
    openScene(draft.config).name.includes(search.trim()));
  return <div className="container inner-page">
    <PageHeader title="我的作品" description="继续修改草稿，复用上次的班会作品，或再次分享试玩。"
      icon="bag" color="lilac" actions={<Button href="#/create" icon="plus">新建小游戏</Button>} />
    <div className="filter-row">
      <div className="tab-row" aria-label="作品状态">{[['all', '全部作品'], ['draft', '草稿与待审'], ['published', '已发布']].map(([id, name]) =>
        <button key={id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>{name}</button>)}</div>
      <label className="searchbar"><Icon name="search" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="按作品名称查找" aria-label="搜索作品" /></label>
    </div>
    {items.length ? <div className="work-list">{items.map(draft => {
      const game = openScene(draft.config);
      return <article className="work-card" key={draft.id}>
        <div className={`work-icon tone-${game.template.color}`}><Icon name={game.template.icon} size={27} /></div>
        <div className="work-info"><div className="meta-row"><Chip color={draft.status === 'published' ? 'lime' : 'paper'}>
          {draft.status === 'published' ? '已发布' : draft.status === 'pending' ? '待审核' : '草稿'}</Chip><span>{prettyDate(draft.updatedAt)}</span></div>
          <h3>{game.name}</h3><p>{draft.config.audience} · 含讲解 {draft.config.duration} 分钟 · {game.rounds.length} 步演练</p></div>
        <div className="work-actions">
          <Button variant="outline" href={toRoute('preview', { draft: draft.id })} icon="play">试玩</Button>
          <Button variant="plain" href={toRoute('create', { draft: draft.id })}>编辑</Button>
          <button title="发布分享" className="icon-button" onClick={() => draft.status === 'published' ? onShare(draft) : setPublishing(draft)} aria-label="分享作品"><Icon name="qr" /></button>
          <button title="复制草稿" className="icon-button" onClick={() => duplicate(draft)} aria-label="复制草稿"><Icon name="copy" /></button>
          <button title="删除本地作品" className="icon-button" onClick={() => setDeleting(draft)} aria-label="删除本地作品"><Icon name="close" /></button>
        </div>
      </article>;
    })}</div> : <Empty title={drafts.length ? '没有符合条件的作品' : '你的第一局游戏等着开场'}
      description="生成的作品会保存在此浏览器，方便回来编辑和复用。"
      action={<Button href="#/create" end="arrow">去生成工坊</Button>} />}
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
