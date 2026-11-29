import React, { useMemo, useState } from 'react';
import {
  AUDIENCES, CASES, CASE_BY_ID, CATEGORIES, CATEGORY_BY_ID, FEATURED_CASES, LIBRARY_DATE, SCENES,
  SOURCES, TEMPLATES, TEMPLATE_BY_ID,
} from './data.mjs';
import { buildGame, recommendedTemplates } from './engine.mjs';
import { api, Button, Chip, Empty, Icon, Modal, PageHeader, prettyDate, SectionHeading, toRoute } from './ui.jsx';

export function CaseArt({ card }) {
  return card.art !== null
    ? <div className={`case-art case-panel case-panel-${card.art}`} role="img" aria-label={`${card.name}插画`} />
    : <div className="case-art case-photo" role="img" aria-label={`${card.name}插画`} style={{ backgroundImage: `url(/art/cases/${card.id}.webp)` }} />;
}

function CaseCard({ card, choose }) {
  const category = CATEGORY_BY_ID[card.category];
  return <article className="case-card">
    <button className="card-cover-button" onClick={() => choose(card)} aria-label={`查看${card.name}`}><CaseArt card={card} /></button>
    <div className="case-card-body">
      <div className="card-meta"><Chip color={category.color}>{category.label}</Chip><span>{card.difficulty}</span></div>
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
  const firstTemplate = recommendedTemplates(card)[0];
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
      <Chip>{card.channel}</Chip><Chip>{card.difficulty}</Chip></div>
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
        <Button variant="outline" href={toRoute('play', { case: card.id, template: firstTemplate.id })} icon="play">试玩此案</Button>
        <Button href={toRoute('create', { case: card.id })} end="arrow">用作选题</Button>
      </div>
    </div>
  </Modal>;
}

function HomeCaseFeature({ card, size = 'small', choose }) {
  const category = CATEGORY_BY_ID[card.category];
  return <article className={`home-case-feature home-case-${size}`}>
    <button className="home-case-art" onClick={() => choose(card)} aria-label={`查看${card.name}`}><CaseArt card={card} /></button>
    <div className="home-case-copy">
      <Chip color={category.color}>{category.label}</Chip>
      <h3><button onClick={() => choose(card)}>{card.name}</button></h3>
      <p>{card.hook}</p>
      <a className="home-case-link" href={toRoute('create', { case: card.id })}>用这张案卡生成 <Icon name="external" size={15} /></a>
    </div>
  </article>;
}

const homePlayRows = [
  { number: '01', id: 'chat', caseId: 'game-recharge', description: '在聊天中识别诱导，拆除话术陷阱。', icon: 'messages', accent: 'sky', mark: '···' },
  { number: '02', id: 'clues', caseId: 'refund', description: '放大细节，找出截图中的可疑之处。', icon: 'search', accent: 'lime', mark: '○' },
  { number: '03', id: 'quiz', caseId: 'game-skin', description: '在倒计时中，练习快速判断。', icon: 'timer', accent: 'peach', mark: '✓' },
];

function HomePlayRow({ item }) {
  const template = TEMPLATE_BY_ID[item.id];
  return <article className="home-play-row">
    <div className="home-play-title"><span>{item.number}</span><h3>{template.name}</h3></div>
    <p>{item.description}</p>
    <div className={`home-play-art tone-${item.accent}`} aria-hidden="true">
      <svg viewBox="0 0 150 86" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {item.id === 'chat' ? <><path d="M14 16h61v28H40L28 54V44H14z" fill="#fffdf7" /><path d="M25 26h38M25 34h25M64 48v9h22" strokeDasharray="3 4" /><path d="M49 54H25v16h46l8 7v-7h9V54" /><circle cx="112" cy="48" r="23" fill="#c8f75c" /><path d="M112 34v14l9 5M105 18h14M112 18v7" /><path d="M97 30l-4-4M127 30l4-4" /></>
          : item.id === 'clues' ? <><path d="M15 15h76v56H15z" fill="#fffdf7" /><path d="M15 26h76M25 20h1M31 20h1M25 37h30M25 47h20M25 57h27" /><circle cx="95" cy="39" r="23" fill="#dbeafe" /><path d="m111 56 21 21" strokeWidth="8" /><path d="m87 36 12-3 3 12-13 3z" stroke="#1947b9" /><path d="M120 15l6-5M124 25h10" /></>
          : <><circle cx="56" cy="46" r="28" fill="#fffdf7" /><path d="M48 10h16M56 10v8M56 28v18l12 7M32 21l-5-5M80 21l5-5" /><path d="M98 27h32v20H98z" fill="#c8f75c" /><path d="m105 37 6 5 12-10M98 56h13v13H98zM119 56h13v13h-13z" /><path d="m49 39 8-7-3 11h8l-10 16 2-13h-8z" fill="#1947b9" stroke="#1947b9" /></>}
      </svg>
    </div>
    <a href={toRoute('play', { case: item.caseId, template: item.id })}>试玩 <Icon name="arrow" size={16} /></a>
  </article>;
}

export function Home({ notify }) {
  const [activeCase, setActiveCase] = useState(null);
  return <>
    <section className="home-hero">
      <div className="home-hero-inner container">
        <div className="home-hero-copy">
          <div className="home-hero-kicker"><Icon name="shield" size={17} /> 反诈内容创作平台 <span>PLAY SAFE</span></div>
          <h1>把骗局做成<br />一局<em>游戏</em></h1>
          <p>从一条诈骗线索出发，生成可以试玩、投屏和分享的反诈小游戏。</p>
          <div className="button-row">
            <Button href="#/create" variant="lime" end="external">生成小游戏</Button>
            <Button href="#/play?case=refund&template=clues" variant="on-blue" icon="play">试玩一局</Button>
          </div>
          <div className="home-hero-index"><div><span>案卡</span><strong>{CASES.length}</strong></div><div><span>玩法</span><strong>{TEMPLATES.length}</strong></div></div>
        </div>
        <div className="home-hero-visual">
          <img src="/art/hero-home-complete.webp" fetchPriority="high" alt="漫画调查员拿着手机辨认一条可疑消息" />
          <div className="home-hero-lines" aria-hidden="true"><i /><i /><i /></div>
        </div>
      </div>
    </section>
    <div className="home-content">
      <div className="home-background-art" aria-hidden="true">
        <span className="home-edge-grid" /><span className="home-edge-shape" />
        <span className="home-edge-dots" /><span className="home-edge-grid home-edge-grid-left" />
        <span className="home-edge-shape home-edge-shape-blue" />
      </div>
    <div className="home-body container">
      <nav className="scene-section" aria-labelledby="scene-heading">
        <h2 id="scene-heading">使用场景</h2>
        <div className="scene-grid">
          {SCENES.map(scene => <a className="scene-card" key={scene.id} href={toRoute('create', { scene: scene.id })}>
            <span className={`scene-icon tone-${scene.color}`}><Icon name={scene.icon} size={22} /></span>
            <strong>{scene.label}</strong>
          </a>)}
        </div>
      </nav>
      <section className="home-editorial-section home-cases-section">
        <div className="home-section-heading">
          <div><span className="paper-label">今日推荐</span><h2>热门骗局</h2></div>
          <Button variant="plain" href="#/library" end="arrow">浏览图鉴</Button>
        </div>
        <div className="home-case-layout">
          <HomeCaseFeature card={CASE_BY_ID[FEATURED_CASES[0]]} size="large" choose={setActiveCase} />
          <div className="home-case-side">
            {FEATURED_CASES.slice(1).map(id => <HomeCaseFeature key={id} card={CASE_BY_ID[id]} choose={setActiveCase} />)}
          </div>
        </div>
      </section>
      <section className="home-editorial-section home-play-section">
        <div className="home-section-heading"><h2>挑选玩法</h2><Button variant="plain" href="#/templates" end="arrow">全部玩法</Button></div>
        <div className="home-play-list">{homePlayRows.map(item => <HomePlayRow key={item.id} item={item} />)}</div>
      </section>
      <section className="home-guide-pack">
        <div className="home-guide-copy"><h2>一张讲解卡，<br />匹配一局游戏</h2>
          <p>讲解卡会表明每局游戏附带的风险提示、判断依据和行动建议</p>
          <Button href="#/guide" variant="lime" end="arrow">查看讲解卡</Button>
        </div>
        <div className="home-guide-preview" aria-label="讲解卡内容预览">
          <div className="guide-sheet guide-sheet-back"><span>讨论问题</span><strong>对方一直催，你会怎么办？</strong><i /></div>
          <div className="guide-sheet guide-sheet-front"><div><Icon name="clipboard" size={21} /><span>讲解卡</span></div><h3>冒充客服退款</h3>
            <ul><li><strong>风险提示</strong><span>要求共享整个手机屏幕</span></li><li><strong>判断依据</strong><span>退款入口不在原购物平台</span></li><li><strong>行动建议</strong><span>关掉共享，自己找官方客服</span></li></ul>
          </div>
        </div>
      </section>
    </div>
    </div>
    {activeCase && <CaseDetails card={activeCase} close={() => setActiveCase(null)} notify={notify} />}
  </>;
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
  return <div className="template-art" role="img" aria-label={`${template.name}插画`} style={{ backgroundImage: `url(/art/templates/${template.id}.webp)` }} />;
}

function TemplateCard({ template }) {
  const demos = { chat: 'game-recharge', clues: 'refund', quiz: 'game-skin', branch: 'campus-loan',
    call: 'police', blind: 'package', evidence: 'invest', roles: 'family-emergency', ai: 'ai-face', transfer: 'boss' };
  return <article className="template-card">
    <TemplateArt template={template} />
    <div className={`template-action tone-${template.color}`}><Icon name={template.icon} size={15} /><span>{template.action}</span></div>
    <div className="template-card-body"><h3>{template.name}</h3><p>{template.detail}</p>
      <div className="button-row">
        <Button variant="outline" href={toRoute('play', { case: demos[template.id], template: template.id })} icon="play">试玩</Button>
        <Button variant="plain" href={toRoute('create', { template: template.id })} end="arrow">用此玩法</Button>
      </div>
    </div>
  </article>;
}

export function Templates() {
  return <div className="container inner-page">
    <PageHeader title="游戏模板" description="从聊天拆弹到证据拼图，选符合现场节奏的互动方式。" icon="game" color="peach" />
    <div className="cards-grid">{TEMPLATES.map(template => <TemplateCard key={template.id} template={template} />)}</div>
  </div>;
}

export function Works({ drafts, remove, duplicate, onShare }) {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [publishing, setPublishing] = useState(null);
  const items = drafts.filter(draft => (tab === 'all' || (tab === 'published' ? draft.status === 'published' : draft.status !== 'published')) &&
    buildGame(draft.config).name.includes(search.trim()));
  return <div className="container inner-page">
    <PageHeader title="我的作品" description="继续修改草稿，复用上次的班会作品，或再次分享试玩。"
      icon="bag" color="lilac" actions={<Button href="#/create" icon="plus">新建小游戏</Button>} />
    <div className="filter-row">
      <div className="tab-row" aria-label="作品状态">{[['all', '全部作品'], ['draft', '草稿与待审'], ['published', '已发布']].map(([id, name]) =>
        <button key={id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>{name}</button>)}</div>
      <label className="searchbar"><Icon name="search" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="按作品名称查找" aria-label="搜索作品" /></label>
    </div>
    {items.length ? <div className="work-list">{items.map(draft => {
      const game = buildGame(draft.config);
      return <article className="work-card" key={draft.id}>
        <div className={`work-icon tone-${TEMPLATE_BY_ID[draft.config.templateId].color}`}><Icon name={game.template.icon} size={27} /></div>
        <div className="work-info"><div className="meta-row"><Chip color={draft.status === 'published' ? 'lime' : 'paper'}>
          {draft.status === 'published' ? '已发布' : draft.status === 'pending' ? '待审核' : '草稿'}</Chip><span>{prettyDate(draft.updatedAt)}</span></div>
          <h3>{game.name}</h3><p>{draft.config.audience} · {draft.config.duration} 分钟 · {game.rounds.length} 道互动</p></div>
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
