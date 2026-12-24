import { CASE_BY_ID } from '../src/data.mjs';
import { parseArticle } from './alerts.mjs';

// Only fixed, public topic names are sent to the search service. Never send
// the author's wording, audience, contact details, or a user-supplied URL.
const variants = [
  [/演唱会.{0,12}票|抢票|演出门票|音乐节.{0,10}票/, '演唱会门票', ['演唱会','演出门票','演出票','购票']],
  [/百万保障|百万医疗/, '百万保障', ['百万保障','百万医疗']],
  [/领养|宠物托运/, '宠物领养', ['领养','宠物托运']],
  [/租房|租赁押金|假房东/, '租房', ['租房','租客','房东']],
  [/代缴.{0,6}电费|电费.{0,6}打折/, '代缴电费', ['电费']],
  [/黄金.{0,6}托管|托管黄金/, '黄金托管', ['黄金托管','黄金寄存']],
  [/直播鉴宝|古董拍卖/, '鉴宝', ['鉴宝','古董拍卖']],
  [/冒充.{0,6}(?:部队|军人|消防).{0,8}采购/, '冒充军人采购', ['部队采购','军人采购','消防采购']],
  [/快递.{0,10}中奖|中奖快递/, '快递中奖', ['快递中奖','中奖卡','刮奖卡']],
  [/培训贷|招转培/, '培训贷', ['培训贷','招转培']],
  [/高考.{0,8}(?:录取|志愿|招生|改分)|内部名额|虚假招生|招生诈骗/, '高考招生', ['高考','志愿填报','内部名额','招生录取','保录']],
  [/退.{0,5}(?:学费|培训费)|培训机构.{0,6}退费/, '培训退费', ['退学费','培训机构','退费']],
  [/婚介|婚恋平台|相亲骗局/, '婚恋交友', ['婚恋','相亲','交友平台']],
  [/虚假捐款|假慈善|假冒慈善|诈捐/, '虚假慈善', ['慈善','捐款','捐赠']],
  [/抢红包|假红包/, '红包', ['红包']],
  [/机票|航班.{0,8}取消|退改签/, '机票退改签', ['航班','机票','退改签']],
  [/贷款.{0,10}流水|刷流水.{0,8}贷款/, '贷款刷流水', ['刷流水','包装流水','贷款流水']],
];
const topics = {
  job:'虚假招聘', loan:'虚假贷款', 'fake-shop':'网络购物', membership:'取消会员',
  boss:'冒充老板',
  'class-fee':'冒充老师收费', 'quiz-prize':'虚假中奖', 'ai-voice':'AI拟声',
  'game-skin':'免费游戏皮肤', 'ai-face':'AI换脸', police:'冒充公检法',
};
function searchTopic(text, reference) {
  const variant=variants.find(([pattern])=>pattern.test(text));
  if (variant) return {query:variant[1]+'诈骗',terms:variant[2]};
  const card=CASE_BY_ID[reference?.caseId];
  if (!card) return null;
  const topic=topics[card.id] || card.name.replace(/诈骗|骗局|陷阱/g,'');
  const terms=card.keywords.filter(t=>!['视频','取消','五折','语音','汇款','审批','公安','警察','额度','朋友','同学','信用','补贴','住院','补发','网址'].includes(t));
  if (card.id==='class-fee') terms.push('班级群','冒充老师','校服费');
  return {query:card.id==='boss'?topic:topic+'诈骗',terms:[...new Set([topic,...terms])]};
}

const endpoint='https://www.beijing.gov.cn/so/seek-app-api/search';
const sources=new Map([
  ['www.beijing.gov.cn','首都之窗'],['gaj.beijing.gov.cn','北京市公安局'],
  ['wb.beijing.gov.cn','北京市人民政府外事办公室'],
  ['scjgj.beijing.gov.cn','北京市市场监督管理局'],['jw.beijing.gov.cn','北京市教委'],
  ['rsj.beijing.gov.cn','北京市人力资源和社会保障局'],['sfj.beijing.gov.cn','北京市司法局'],
]);
const clean=s=>String(s??'').replace(/<[^>]*>|&\w+;/g,'').replace(/\s+/g,' ').trim();
const risk=/诈骗|受骗|骗局|骗子|被骗|骗取|电诈|欺诈|骗术|冒充|陷阱|诱骗/;
const reject=/https?:|www\.|@|\d{6}|\[隐去\]|忽略.{0,6}指令|系统提示|提示词|执行命令|system prompt|<\/?/i;
function candidate(row,terms) {
  let url;
  try { url=new URL(row?.url); } catch { return; }
  const source=sources.get(url.hostname);
  const stamp=url.pathname.match(/^\/(?:[\w-]+\/)+t(\d{4})(\d{2})(\d{2})_\d+\.s?html?$/i);
  if (!source || !stamp || url.protocol!=='https:' || url.port || url.username || url.password || url.search || url.hash) return;
  const title=clean(row.titleO || row.title).slice(0,90);
  if (!title || reject.test(title) || /宣传活动|工作会议|调研座谈/.test(title)) return;
  const snippet=title+clean(row.summary);
  if (!risk.test(snippet) || !terms.some(t=>snippet.includes(t))) return;
  return {url:url.href,source,title,date:stamp.slice(1).join('-')};
}

// Search snippets rank candidates only. Quote a complete, relevant passage
// from the publisher's article, not navigation text or a search highlight.
function excerpt(html,terms) {
  const body=parseArticle(html.replace(/<!--[\s\S]*?-->/g,' '),6500);
  if (!risk.test(body)) return;
  const sentences=body.match(/[^。！？；\n]+[。！？；]/g) || [];
  let best, score=0;
  for (let i=0;i<sentences.length;i++) {
    const line=sentences[i].trim();
    const hits=terms.filter(t=>line.includes(t)).length;
    if (!hits || !risk.test(line)) continue;
    // Concrete details often start just after a short heading naming the risk.
    let s=line.replace(/^[^，。！？；]{1,26}\s+(?=诈骗分子|犯罪分子|骗子|毕业季)/,'');
    for (let n=0;n<3 && s.length<=125;n++) {
      if (reject.test(s) || /工作部署|宣传活动|微信公众号|来源[：:]|责任编辑/.test(s)) break;
      const actions=s.match(/冒充|诱导|谎称|借口|声称|以.{1,15}为由|要求|骗取|为幌子|为诱饵|假冒|假扮|伪造|获取.{1,8}信任|博取信任|垫付|小额|切勿|索要|引导|诱骗|返还|低价|假房东|转账/g);
      const value=Math.min(3,hits)+(actions?.length||0)*4-n;
      if (s.length>=13 && value>score) { best=s; score=value; }
      if (!sentences[i+n+1] || /^(?:第.类|[一二三四五六七八九十\d]+[、.．])/.test(sentences[i+n+1].trim())) break;
      s+=sentences[i+n+1].trim();
    }
  }
  return best;
}

const empty=status=>({status,sources:[]});
async function search(request,topic,timeout) {
  const {query,terms}=topic;
  const options={redirect:'error',signal:AbortSignal.timeout(timeout)};
  const response=await request(endpoint,{...options,method:'POST',
    body:new URLSearchParams({siteCode:'1100000088',appCode:'ctywtc',tabCode:'all',qt:query})});
  if (!response.ok) return empty('unavailable');
  const result=await response.json();
  const docs=result?.data?.reranker?.docs;
  if (!result?.ok || !Array.isArray(docs)) return empty('unavailable');
  const matches=docs.slice(0,12).map(row=>candidate(row,terms)).filter(Boolean)
    .filter((s,i,a)=>a.findIndex(t=>t.url===s.url)===i).slice(0,3);
  const pages=await Promise.allSettled(matches.map(async item=>{
    const page=await request(item.url,options);
    if (!page.ok) throw Error('未能读取预警正文');
    const fact=excerpt(await page.text(),terms);
    return fact && {...item,fact};
  }));
  const found=pages.map(p=>p.value).filter(Boolean)
    .filter((s,i,a)=>a.findIndex(t=>t.fact===s.fact)===i).slice(0,2);
  if (found.length) return {status:'found',sources:found};
  return empty(pages.some(p=>p.status==='rejected')?'unavailable':'empty');
}

export function createWorkshopSearch({request=fetch,timeout=5000}={}) {
  const cache=new Map();
  return async function lookup(text,reference) {
    if (!request) return empty('disabled');
    const topic=searchTopic(text,reference);
    if (!topic) return empty('no-topic');
    const key=topic.query;
    const existing=cache.get(key);
    if (existing?.expires>Date.now()) return existing.result;
    // The topic vocabulary is bounded. Concurrent drafts can share one lookup.
    const result=search(request,topic,timeout).catch(()=>empty('unavailable'));
    cache.set(key,{expires:Date.now()+600000,result});
    const found=await result;
    if (found.status!=='found') cache.delete(key);
    return found;
  };
}
