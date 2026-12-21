import React, { useEffect, useRef, useState } from 'react';
import { CASES, CASE_BY_ID, LIBRARY_DATE, SITE_NAME, SOURCES } from './data.mjs';
import { openScene } from './engine.mjs';
import { teachingReview } from './review-model.mjs';
import './guide-mobile.css';
import { api, Button, Chip, copyText, Empty, Icon, Modal, PageHeader, prettyDate, toRoute } from './ui.jsx';

export function Guide({ game, playHref, notify }) {
  const pack = teachingReview(game);
  const sheetRef = useRef(null);
  const [copying, setCopying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  async function copy() {
    setCopying(true);
    try { await copyText(pack.copy); notify('课后群文案已复制。'); }
    catch (issue) { notify(issue.message); }
    finally { setCopying(false); }
  }
  async function waitForType() {
    // Wait for the bundled Song face on devices without a local Song font.
    if (document.fonts) await document.fonts.ready;
  }
  async function downloadPdf() {
    if (downloading) return;
    setDownloading(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      await waitForType();
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true,
        windowWidth: 1200,
        onclone: async doc => {
          doc.body.classList.add('pdf-export');
          await doc.fonts?.ready;
        },
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      // Keep the paper proportions even if a custom script needs extra lines.
      const ratio = Math.min(210 / canvas.width, 297 / canvas.height);
      const width = canvas.width * ratio, height = canvas.height * ratio;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (210-width)/2, (297-height)/2, width, height, undefined, 'FAST');
      pdf.save(`反诈讲解卡-${game.case.name}.pdf`);
      notify('讲解卡 PDF 已开始下载。');
    } catch (error) {
      notify(`PDF 生成失败：${error.message}`);
    } finally {
      setDownloading(false);
    }
  }
  return <div className="container inner-page print-guide">
    <div className="guide-toolbar no-print">
      <Button href={playHref} icon="play">进入游戏</Button>
      <Button variant="outline" icon="download" disabled={downloading} onClick={downloadPdf}>{downloading ? '正在生成 PDF…' : '下载 PDF'}</Button>
      <Button variant="outline" onClick={async () => { await waitForType(); window.print(); }}>打印</Button>
      <Button variant="outline" icon="copy" disabled={copying} onClick={copy}>复制群文案</Button>
    </div>
    <article className="guide-a4" ref={sheetRef}>
      <header className="ga-top">
        <span className="ga-brand"><img src="/logo.png" alt="" /><strong>{SITE_NAME}</strong></span>
        <nav className="ga-nav"><span className="on">主持人讲解卡</span><span>案卡</span><span>玩法</span><span>现场流程</span></nav>
        <span className="ga-user"><Icon name="users" size={14} />主持人版</span>
      </header>
      <div className="ga-sub">
        <span className="ga-search"><Icon name="search" size={14} />案卡：{game.case.name}</span>
        <span className="ga-collab">反诈课堂 · 互动讲解</span>
      </div>
      <section className="ga-hero">
        <div className="ga-hero-head"><span className="ga-no">01</span><span className="ga-eyebrow">故事从这里开始</span></div>
        <div className="ga-hero-body">
          <div className="ga-title">
            <h1>{pack.title}</h1>
            <span className="ga-tag">{game.case.name}</span>
            <div className="ga-meta"><span>{game.category}</span><span>含讲解 {game.config.duration} 分钟</span><span>{pack.audience}</span></div>
            <div className="ga-meter" aria-hidden="true"><i /></div>
          </div>
          <div className="ga-card">
            <div className="ga-card-top"><span>开场提问</span><span>主持人先读</span></div>
            <h2>你碰上了什么事？</h2>
            <p>{pack.opening}</p>
            <a className="ga-card-bar" href={playHref}>读完这段，再进游戏 <Icon name="arrow" size={15} /></a>
          </div>
        </div>
        <div className="ga-hero-foot">
          <span className="ga-dots"><i><Icon name="shield" size={15} /></i><i><Icon name="users" size={15} /></i><i><Icon name="copy" size={15} /></i></span>
          <span className="ga-more">适用 {pack.audience} <Icon name="arrow" size={14} /></span>
        </div>
      </section>
      <section className="ga-module">
        <div className="ga-set">
          <div className="ga-band"><span><b>02</b>案件经过</span><span><b>03</b>一起找线索</span><span><b>04</b>怎么处理</span></div>
          <div className="ga-cols">
            <div><ol className="ga-num">{pack.flow.map(item => <li key={item}>{item}</li>)}</ol></div>
            <div><ul className="ga-flags">{pack.flags.map(item => <li key={item}>{item}</li>)}</ul></div>
            <div><ol className="ga-num">{pack.steps.map(item => <li key={item}>{item}</li>)}</ol></div>
          </div>
        </div>
        <div className="ga-set">
          <div className="ga-band"><span><b>05</b>课后讨论</span><span><b>06</b>群文案</span><span><b>07</b>来源与用途</span></div>
          <div className="ga-cols">
            <div><ol className="ga-num">{pack.topics.map(item => <li key={item}>{item}</li>)}</ol></div>
            <div><p className="ga-copyline">{pack.copy}</p></div>
            <div className="ga-src"><p><a href={pack.source.url} target="_blank" rel="noreferrer">{pack.source.label}</a></p>
              <p>来源日期　{pack.source.date || LIBRARY_DATE}</p><p>可投屏 · 可打印 · 单页讲解</p></div>
          </div>
        </div>
      </section>
      <div className="ga-strip" aria-hidden="true">
        <figure>{game.case.id==='police'&&game.episode
            ? <img src="/art/stories/td-folio.png" alt="" />
            : game.case.art !== null
          ? <div className={`case-panel case-panel-${game.case.art}`} />
          : <img src={`/art/cases/${game.case.id}.webp`} alt="" />}<figcaption>案卡</figcaption></figure>
        <figure><img src={`/art/templates/${game.template.cover || game.template.id}.webp`} alt="" /><figcaption>玩法</figcaption></figure>
        <figure className="ga-strip-brand"><img src="/logo.png" alt="" /><figcaption>工坊</figcaption></figure>
      </div>
      <footer className="ga-foot"><span>{SITE_NAME}</span></footer>
    </article>
  </div>;
}

export function Admin({ notify }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('fraud.admin') ?? '');
  const [tokenInput, setTokenInput] = useState('');
  const [tab, setTab] = useState('queue');
  const [state, setState] = useState({ loading: true });
  const [checking, setChecking] = useState(null);
  const [busy, setBusy] = useState(false);

  async function refresh(currentToken = token) {
    try {
      const data = await api('admin', undefined, currentToken);
      setState({ data });
    } catch (error) { setState({ error: error.message, denied: error.status === 401 }); }
  }
  useEffect(() => { void refresh(token); }, [token]);

  async function review(id, action) {
    setBusy(true);
    try {
      await api(`admin/review/${id}`, { action }, token);
      notify(action === 'approve' ? '审核通过，试玩链接已生效。' : '作品已退回调整。');
      setChecking(null);
      await refresh();
    } catch (issue) { notify(issue.message); }
    finally { setBusy(false); }
  }

  const data = state.data;
  const monitoring = tab==='alerts' && data?.pipeline?.feed?.running;
  useEffect(() => {
    if (!monitoring) return;
    const timer=setInterval(()=>void refresh(),3000);
    return ()=>clearInterval(timer);
  },[monitoring,token]);

  async function updateAlert(id,action,caseId) {
    setBusy(true);
    try {
      await api(id ? 'admin/alerts/'+id : 'admin/refresh',{action,caseId},token);
      notify(!id?'正在检查公开预警。':action==='approve'?'已发布到最新骗局和钻石加练。':'已忽略，重复采集时将跳过。');
      await refresh();
    } catch (issue) { notify(issue.message); }
    finally { setBusy(false); }
  }
  return <div className="container inner-page">
    <PageHeader title="内容审核台" description="复核自定义情境、处理纠错，并查看匿名试玩数据。" color="lilac" icon="filecheck" />
    {state.loading && <p role="status">正在载入审核台…</p>}
    {state.denied ? <form className="panel admin-login" onSubmit={event => {
      event.preventDefault();
      const value = tokenInput.trim();
      sessionStorage.setItem('fraud.admin', value);
      if (value === token) void refresh(value);
      else setToken(value);
    }}>
      <h2>打开审核台</h2><label className="field-label">管理口令<input value={tokenInput} onChange={event => setTokenInput(event.target.value)} type="password" autoComplete="current-password" /></label>
      <p className="field-note">口令由部署时设置。它只保存在当前会话。</p>
      <Button type="submit">进入审核台</Button>
    </form> : state.error && <Empty title={state.error} action={<Button onClick={() => refresh()}>重试</Button>} />}
    {data && <>
      <div className="stat-grid">
        {[
          ['已发布作品', data.stats.published, 'filecheck'], ['开始试玩', data.stats.started, 'play'],
          ['完成率', data.stats.started ? `${Math.round(data.stats.completed / data.stats.started * 100)}%` : '—', 'check'],
          ['完成试玩', data.stats.completed, 'clipboard'],
        ].map(([label, value, icon]) => <div className="panel stat-tile" key={label}><Icon name={icon} /><span>{label}</span><strong>{value}</strong></div>)}
      </div>
      <div className="tab-row desk-tabs">
        {['queue', 'alerts', 'reports', 'stats', 'live'].map(id => <button key={id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>
          {{ queue: '作品审核', alerts:'预警采集', reports: '内容纠错', stats: '试玩数据', live: '已发布' }[id]}</button>)}
      </div>
      {tab === 'alerts' && data.pipeline && <div className="work-list">
        <section className="work-card"><div className="work-info">
          <h3>公开预警采集</h3>
          <p>{monitoring?'正在读取和核对公开栏目…':data.pipeline.feed.offline?'本次采集未连通，保留已发布的内容。':
            data.pipeline.feed.checkedAt?'上次采集 '+prettyDate(data.pipeline.feed.checkedAt)+' · 可用栏目 '+data.pipeline.feed.available+'/'+data.pipeline.feed.sources+' · 新增 '+data.pipeline.feed.added+' 条'+(data.pipeline.feed.reprocessed?' · AI 复核了 '+data.pipeline.feed.reprocessed+' 条':''):'尚未完成采集'}</p>
          <p>{data.pipeline.model.model}　{data.pipeline.model.warming?'正在预热，案卡库可用':data.pipeline.model.online?'已连接':'未就绪，使用案卡库'}　·　专属插图待处理 {data.pipeline.art.queued} 张</p>
        </div><Button disabled={busy||monitoring} onClick={()=>updateAlert()} icon="repeat">立即采集</Button></section>
        {data.alerts.map(item=><form className="work-card report-card" key={item.id} onSubmit={event=>{
          event.preventDefault(); void updateAlert(item.id,'approve',new FormData(event.currentTarget).get('caseId'));
        }}>
          <div className="work-info">
            <div className="meta-row"><Chip color="yellow">{item.reason}</Chip>{item.source} · {item.date}</div>
            <h3>{item.title}</h3><p>{item.summary}</p>
            <a className="text-link" href={item.url} target="_blank" rel="noreferrer">核对原文 <Icon name="external" size={14}/></a>
            {item.reason!=='请匹配案卡' && <details className="review-block"><summary>查看演练内容</summary>
              <p>{item.config.story?.intro || CASE_BY_ID[item.caseId].hook}</p>
              {item.config.story && <p>{item.config.story.sender}　{item.config.story.line}　{item.config.story.mistake}</p>}
              <p>{item.redFlag || CASE_BY_ID[item.caseId].flags[0]}　{item.advice || CASE_BY_ID[item.caseId].steps[0]}</p>
            </details>}
            <label className="field-label">匹配案卡<select name="caseId" defaultValue={item.reason==='请匹配案卡'?'':item.caseId} required>
              <option value="" disabled>选择一个对应的题材</option>
              {CASES.map(card=><option key={card.id} value={card.id}>{card.name}</option>)}
            </select></label>
          </div>
          <Button variant="outline" disabled={busy} type="button" onClick={()=>updateAlert(item.id,'decline')}>忽略</Button>
          <Button type="submit" disabled={busy} icon="check">确认发布</Button>
        </form>)}
        {!data.alerts.length && <Empty title="暂时没有待核对的预警" description="高风险内容和未确认的新变体会先在这里等待复核。" />}
      </div>}
      {tab === 'queue' && (data.queue.length ? <div className="work-list">{data.queue.map(game => <article className="work-card" key={game.id}>
        <div className="work-icon tone-yellow"><Icon name="filecheck" size={25} /></div>
        <div className="work-info"><Chip color="yellow">{game.status === 'declined' ? '已退回' : '待复核'}</Chip><h3>{game.name}</h3><p>{prettyDate(game.createdAt)}</p></div>
        <Button variant="outline" end="arrow" onClick={() => setChecking(game)}>查看内容</Button>
      </article>)}</div> : <Empty title="没有待复核的作品" description="使用内置案卡生成的作品可以直接发布。自定义情境和标题会在这里等待审核。" icon="filecheck" />)}
      {tab === 'reports' && (data.reports.length ? <div className="work-list">{data.reports.map(item => <article className="work-card report-card" key={item.id}>
        <div className="work-info"><div className="meta-row"><Chip color={item.status === 'open' ? 'peach' : 'lime'}>{item.status === 'open' ? '待核对' : '已处理'}</Chip>
          <span>{item.kind} · {prettyDate(item.createdAt)}</span></div><h3>{CASE_BY_ID[item.caseId].name}</h3><p>{item.message}</p>
          <a className="text-link" target="_blank" rel="noreferrer" href={SOURCES[CASE_BY_ID[item.caseId].source].url}>打开案卡来源 <Icon name="external" size={14} /></a></div>
        {item.status === 'open' && <Button variant="outline" icon="check" onClick={async () => {
          try { await api(`admin/reports/${item.id}`, {}, token); await refresh(); notify('已标为处理。'); }
          catch (issue) { notify(issue.message); }
        }}>标为已处理</Button>}
      </article>)}</div> : <Empty title="还没有收到内容纠错" description="试玩者可以在案卡详情中提交意见。" icon="flag" />)}
      {tab === 'stats' && <div className="guide-grid">
        <section className="panel guide-card"><h2>玩法参与</h2><p className="muted">统计匿名开始与完成次数。</p>
          <div className="data-table"><div className="data-table-row header"><span>玩法</span><span>开始</span><span>完成</span><span>完成率</span></div>
            {data.stats.byTemplate.map(item => <div className="data-table-row" key={item.id}><strong>{item.name}</strong>
              <span>{item.started}</span><span>{item.completed}</span><span>{item.started ? Math.round(item.completed/item.started*100)+'%' : '—'}</span></div>)}</div></section>
        <section className="panel guide-card"><h2>易错案卡</h2>
          <p className="muted">试玩满意度 · {data.stats.satisfaction == null ? '暂无反馈' : `${data.stats.satisfaction} / 5`}</p>
          {data.stats.mistakes.length ? <ul>{data.stats.mistakes.map(item => <li key={item.name}>{item.name} · {item.misses} / {item.rounds} 次操作失误</li>)}</ul>
            : <p>出现操作失误后，相关案卡会显示在这里。</p>}</section>
      </div>}
      {tab === 'live' && (data.published.length ? <div className="work-list">{data.published.map(game => <article className="work-card" key={game.id}>
        <div className="work-info"><Chip color="lime">已发布</Chip><h3>{game.name}</h3></div>
        <Button variant="outline" href={toRoute(`play/${game.id}`)} icon="play">打开试玩</Button>
      </article>)}</div> : <Empty title="还没有已发布作品" icon="link" />)}
    </>}
    {checking && <Modal title="复核自定义内容" close={() => setChecking(null)} width="modal-wide">
      <h3>{checking.name}</h3>
      <p>核对是否包含个人信息、可执行的诈骗指令或误导性建议。</p>
      {checking.config.story && <div className="review-block"><strong>场景素材与反馈</strong><p>{Object.entries(checking.config.story).filter(([key])=>key!=='artId').map(([,value])=>value).join(' · ')}</p></div>}
      {openScene(checking.config).rounds.map(round => <div className="review-block" key={round.id}><strong>{round.question}</strong>
        <p>{round.context}</p></div>)}
      <div className="modal-actions end"><Button variant="outline" disabled={busy} onClick={() => review(checking.id, 'decline')}>退回调整</Button>
        <Button disabled={busy} icon="check" onClick={() => review(checking.id, 'approve')}>审核通过</Button></div>
    </Modal>}
  </div>;
}
