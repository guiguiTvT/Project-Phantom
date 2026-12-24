import { createHash } from 'node:crypto';
import { CASE_BY_ID } from '../src/data.mjs';
import { cleanConfig, openScene, validatePublicText } from '../src/engine.mjs';
import { defaultFormat, tierIndex } from '../src/micro.mjs';
import { seedAlerts } from '../src/seeds.mjs';

export const channels = [
  { name:'武汉市公安局', url:'https://gaj.wuhan.gov.cn/jmzx/jfts/' },
  { name:'武汉市公安局', url:'https://gaj.wuhan.gov.cn/jmzx/jqfb/' },
  { name:'北京市公安局', url:'https://gaj.beijing.gov.cn/xxfb/jwbd/' },
];
const plain = html => html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|ensp|emsp|quot|amp|lt|gt|#\d+);/g,' ').replace(/\s+/g,' ').trim();
const hash = text => createHash('sha256').update(text).digest('hex').slice(0,18);
const newest = (a,b) => b.date.localeCompare(a.date);
const cleanKey = title => title.replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();
const suspicious = /骗局|被骗|电诈|诈骗|返利|冒充|换脸|拟声|刷单|屏幕共享|冒牌|假客服|杀猪盘|骗走|受骗|转账|虚假投资|藏陷阱|套路贷|假冒|圈套/;
const outreach = /宣传活动|走进|普法|开展|宣讲|进校园|培训会|座谈|誓师|比赛|工作会|抓获.*嫌疑人|破获.*案件/;

export function parseList(html, channel) {
  const entries=[];
  for (const match of html.matchAll(/<a\b[^>]*?\shref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url;
    try { url=new URL(match[1],channel.url); } catch { continue; }
    url.search=''; url.hash='';
    if (!url.href.startsWith(channel.url) || url.username || url.password) continue;
    const stamp=url.pathname.match(/\/t(\d{4})(\d{2})(\d{2})_\d+\.s?html?$/i);
    const title = plain(match[2]).slice(0,80);
    if (!stamp || !suspicious.test(title) || outreach.test(title) || /https?:|www\.|\d{7}/i.test(title)) continue;
    const date=stamp.slice(1).join('-');
    if (Date.parse(date)>Date.now()+86400000 || !Number.isFinite(Date.parse(date))) continue;
    entries.push({ id:hash(url.href), url:url.href, date, title, source:channel.name });
  }
  return entries.sort(newest);
}
export function parseArticle(html, limit=1550) {
  const content=html.match(/<div[^>]*class=["'][^"']*(?:TRS_UEDITOR|TRS_Editor|trs_editor_view|article-content|article_content|pages_content|view_TRS_UEDITOR)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
  if (!content) return '';
  return plain(content).replace(/https?:\/\/\S+|[\w.-]+@[\w.-]+|(?:\d[\s-]*){6,}/gi,'[隐去]').slice(0,limit);
}

export function createAlerts(store,director,{request=fetch, sources=channels}={}) {
  const {state,save}=store;
  const alerts=state.alerts ??= [];
  const feed=state.feed ??= {};
  let running=false;
  const status=()=>({ ...feed,running });
  const pending=()=>alerts.filter(item=>item.status==='pending').sort(newest);
  function items() {
    const visible=alerts.filter(item=>item.status==='published' && state.games[item.gameId]?.status==='published')
      .map(({id,title,date,caseId,summary,url,source,gameId,advice,redFlag})=>({id,title,date,caseId,summary,url,source,gameId,advice,redFlag}));
    return { items:[...visible,...seedAlerts].sort(newest).slice(0,30),checkedAt:feed.checkedAt,offline:feed.offline };
  }
  function publish(item) {
    const game=openScene(item.config);
    const id='news_'+item.id;
    state.games[id]={id, name:game.name, config:game.config, status:'published',createdAt:new Date().toISOString(),
      source:{ label:item.source+' · '+item.title, url:item.url, date:item.date } };
    item.status='published'; item.gameId=id;
  }
  function review(id,{action,caseId}) {
    const item=alerts.find(entry=>entry.id===id && entry.status==='pending');
    if (!item) throw new Error('未找到待核对的预警。');
    if (item.reason==='请匹配案卡' && action==='approve' && !caseId) throw new Error('请先选择匹配的案卡。');
    if (action==='decline') item.status='declined';
    else if (action==='approve') {
      if (!Object.hasOwn(CASE_BY_ID,caseId || item.caseId)) throw new Error('请为这条预警匹配合适的案卡。');
      if (caseId && (caseId!==item.caseId || item.reason==='请匹配案卡')) {
        item.caseId=caseId;
        item.config=cleanConfig({version:2,caseId,templateId:defaultFormat(caseId)});
        item.summary=CASE_BY_ID[caseId].hook+' '+CASE_BY_ID[caseId].steps[0]+'。';
        delete item.redFlag; delete item.advice;
      }
      publish(item);
    } else throw new Error('无效的审核操作。');
    save();
    return {status:item.status};
  }
  async function get(url) {
    const response=await request(url,{redirect:'error',signal:AbortSignal.timeout(9500),
      headers:{'Accept':'text/html','User-Agent':'FraudGameStudio/2.0 (educational public notices)'}});
    if (!response.ok) throw new Error('预警源暂不可用');
    return (await response.text()).slice(0,1_500_000);
  }
  async function refresh() {
    if (running) return status();
    running=true;
    try {
      const lists=await Promise.allSettled(sources.map(async source=>parseList(await get(source.url),source)));
      feed.available=lists.filter(result=>result.status==='fulfilled').length;
      feed.sources=sources.length;
      feed.offline=feed.available===0;
      feed.attemptedAt=new Date().toISOString();
      if (feed.offline) return status();
      const retry=director.info?.online ? pending().filter(item=>item.origin==='library').slice(0,2) : [];
      const known=[...seedAlerts,...alerts.filter(item=>!retry.includes(item))];
      const seen=new Set(known.flatMap(item=>[item.url,cleanKey(item.title),item.signature].filter(Boolean)));
      const candidates=lists.flatMap(item=>item.value || []).sort(newest);
      feed.reprocessed=0;
      let total=0;
      let fetched=0;
      for (const entry of candidates) {
        if (seen.has(entry.url) || seen.has(cleanKey(entry.title))) continue;
        if (++fetched>6 || total>=4) break;
        try {
          const article=parseArticle(await get(entry.url));
          if (article.length<45 || !suspicious.test(article)) continue;
          const signature=hash(cleanKey(article.slice(0,400)));
          if (seen.has(signature)) continue;
          const previous=retry.find(item=>item.url===entry.url);
          const result=await director.generate({text:entry.title+'\n'+article,sceneId:'media'},true);
          const {config,origin}=result;
          if(previous && ((origin!=='ollama' && result.matched) || previous.status!=='pending')) continue;
          const game=openScene(config);
          const {caseId}=config;
          const summary=!result.matched ? '暂未匹配到可靠的案卡，请先阅读原文，再决定是否采用。' : result.summary || '案卡演练 · '+game.case.hook+' '+game.case.steps[0]+'。';
          const highRisk=tierIndex(caseId)>=2 || /AI|拟声|变体|新型|新骗局|跨境|远程控制|换脸/i.test(entry.title);
          const auto=origin==='ollama' && result.matched && result.anchored && result.relevant && !highRisk && !result.newVariant &&
            result.advice && result.redFlag && result.summary && !/扫码|转到指定|转入指定|提供验证码给/.test(result.advice);
          const item={...entry,signature,caseId,config,origin,summary:validatePublicText(summary,125),
            redFlag:result.redFlag,advice:result.advice,status:'pending',
            reason:!result.matched?'请匹配案卡':origin!=='ollama'?'案卡匹配待核对':highRisk?'高风险预警':'新变体或需核对'};
          if (previous) {
            Object.assign(previous,item);
            feed.reprocessed++;
          } else {
            if (auto) publish(item);
            alerts.unshift(item);
            total++;
          }
          seen.add(entry.url); seen.add(cleanKey(entry.title)); seen.add(signature);
        } catch { /* One unavailable or malformed article must not discard the rest of the batch. */ }
      }
      feed.checkedAt=new Date().toISOString();
      feed.added=total;
    } finally { running=false; save(); }
    return status();
  }
  return {status,refresh,review,pending,items};
}
