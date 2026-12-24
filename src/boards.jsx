import React, { useEffect, useRef, useState } from 'react';
import {
  Archive, ArrowLeft, ArrowUpRight, Ban, BatteryFull, ChevronRight, CirclePause, Clock3, FileText, Fingerprint,
  Flag, MessageSquare, Phone, PhoneOff, ShieldCheck, Signal, Wifi, Zap,
} from 'lucide-react';
import { CaseArt } from './pages.jsx';
import { generator } from './activities.mjs';
import { glyphs, inquiryFor, same, shuffle } from './episodes.mjs';
import { Emblems, Glyph } from './cinematic.jsx';

function Device({ clock, title, children, back, kind = '' }) {
  return <div className={'ms-device ' + kind}>
    <div className="ms-device-status"><span>{clock}</span><i/><span><Signal/><Wifi/><BatteryFull/></span></div>
    <div className="ms-device-nav">{back && <button onClick={back} aria-label="返回手机"><ArrowLeft/></button>}
      <strong>{title}</strong><span>模拟</span></div>
    {children}
  </div>;
}

function MessageHistory({clock,scene,pass}){
  const [viewed,setViewed]=useState([]);
  const [opened,setOpened]=useState(null);
  return <Device clock={clock} title={scene.sender}>
    <div className="ms-conversation workshop-thread">
      {scene.clues.map((c,i)=><button className="ms-attachment" key={i} aria-expanded={opened===i}
        onClick={()=>{setOpened(opened===i?null:i);if(!viewed.includes(i))setViewed([...viewed,i]);}}>
        <MessageSquare/><span><b>{c.title}</b><small>{c.line}</small>
        {opened===i && <strong>{c.detail}</strong>}</span><ChevronRight/></button>)}
    </div>
    <div className="ms-dock"><button disabled={viewed.length!==scene.clues.length} onClick={pass}>
      {viewed.length===scene.clues.length?'回到对话':'已查看 '+viewed.length+' / '+scene.clues.length}</button></div>
  </Device>;
}

export function PhoneBoard(props) {
  return props.game.scene.clues ? <MessageHistory clock={props.clock} scene={props.game.scene} pass={props.pass}/> :
    <PhoneSession {...props}/>;
}

function PhoneSession({ clock, game, pass, fail, variety }) {
  const { scene, case:card } = game;
  const call = /来电|语音|视频/.test(card.channel);
  const [hung,setHung]=useState(false);
  const [view, setView] = useState(call ? 'call' : 'chat');
  const [looked,setLooked] = useState(false);
  const [pressure,setPressure] = useState(false);
  if (view === 'call') return <Device clock={clock} title="陌生来电" kind="ms-incoming">
    <div className="ms-call">
      <div className="ms-call-avatar"><CaseArt card={card}/></div>
      <h2>{scene.sender}</h2><p>{card.channel} · 未保存的联系人</p>
      <div className="ms-call-actions"><button onClick={()=>{setHung(true);setView('chat');}}><PhoneOff/>挂断</button>
        <button onClick={() => setView('chat')}><Phone/>接听</button></div>
    </div>
  </Device>;
  if (view === 'report') return <ArchiveBoard game={game} variety={variety} pass={pass} fail={fail}/>;
  if (view === 'profile') return <Device clock={clock} title="联系人资料" back={() => setView('chat')}>
    <div className="ms-contact"><div className="ms-avatar"><CaseArt card={card}/></div>
      <h2>{scene.sender}</h2><span>今天首次联系 · 身份未确认</span>
      <div><Fingerprint/>没有共同联系人</div>
      <div><Clock3/>最近一次互动　刚刚</div>
      <button className="ms-primary" onClick={()=>setView('report')}><Ban/>拉黑并举报</button>
    </div>
  </Device>;
  return <Device clock={clock} title={hung?'通话记录':call ? '通话中' : card.channel}>
    <div className="ms-conversation">
      <button className="ms-person" onClick={() => { setLooked(true); setView('profile'); }}>
        <span className="ms-avatar"><CaseArt card={card}/></span><span><strong>{scene.sender}</strong><small>{looked ? '资料已读' : '刚刚'}</small></span><ChevronRight/>
      </button>
      <div className="ms-bubble">{scene.line}</div>
      <button className="ms-attachment" onClick={() => fail()}>
        <FileText/><span><b>{scene.object}</b><small>{scene.request}</small></span><ArrowUpRight/>
      </button>
      {pressure && <><div className="ms-bubble ms-question">能从原来的渠道核实吗？</div>
        <div className="ms-bubble ms-pressure" role="status">{scene.followUp}</div></>}
    </div>
    <div className="ms-dock">
      <button onClick={() => setPressure(true)} disabled={pressure}><MessageSquare/>{pressure ? '已追问' : '追问'}</button>
      <button onClick={()=>setView('report')}><Flag/>举报</button>
      <button onClick={()=>setView('report')}>{call ? <PhoneOff/> : <Ban/>}{call&&!hung ? '挂断' : '结束会话'}</button>
    </div>
  </Device>;
}

export function SpotBoard({ game, pass, fail }) {
  const [focus,setFocus] = useState(null);
  const [found,setFound] = useState([]);
  function mark() {
    setFound(list=>list.includes(focus.id)?list.filter(id=>id!==focus.id):[...list,focus.id]);
    setFocus(null);
  }
  function submit(){
    const bad=game.scene.marks.find(item=>found.includes(item.id)&&!item.risk);
    if (!bad)pass();
    else fail({action:'你圈了「'+bad.name+'」。',consequence:'证据不足，平台暂时无法处理。',fix:'回看这次邀约的条件和办理方式。'});
  }
  function inspect(e) {
    if(e.target.closest('button'))return;
    const rect=e.currentTarget.getBoundingClientRect();
    const distance=({pos:[x,y]})=>Math.hypot(rect.left+x*rect.width/100-e.clientX,rect.top+y*rect.height/100-e.clientY);
    const nearest=game.scene.marks.reduce((a,b)=>distance(a)<distance(b)?a:b);
    setFocus(nearest);
  }
  return <div className="ms-hunt">
    <div className="ms-image" onClick={inspect} inert={!!focus}>
      <CaseArt card={game.case}/>
      {game.scene.marks.map((item,index) => {
        const done = found.includes(item.id);
        return <button key={item.id} aria-label={'查看现场 '+(index+1)}
          className={'ms-pin ' + (done ? 'found' : '')}
          style={{left:item.pos[0]+'%',top:item.pos[1]+'%',animationDelay:index*.16+'s'}}
          onClick={() => setFocus(item)}><Flag/></button>;
      })}
      <button className="ms-hunt-count" onClick={submit} disabled={found.length!==2}><Flag size={16}/>提交 {found.length}/2</button>
    </div>
    {focus && <div className="ms-magnify" role="dialog" aria-label="放大调查">
      <div className="ms-zoom" style={{'--zx':focus.pos[0]+'%', '--zy':focus.pos[1]+'%'}}><CaseArt card={game.case}/></div>
      <div><h3>{focus.name}</h3><p>{focus.detail}</p></div>
      <div className="ms-inline-actions"><button onClick={() => setFocus(null)}>继续看</button>
        <button className="ms-primary" onClick={mark} disabled={found.length===2&&!found.includes(focus.id)}><Flag/>{found.includes(focus.id)?"撤下":"标记"}</button></div>
    </div>}
  </div>;
}

export function CompareBoard({ clock, game, variety, pass, fail }) {
  const [marked,setMarked] = useState([]);
  const {scene,case:card} = game;
  const [fields]=useState(()=>{
    const r=generator(variety+card.id);
    if(scene.fields)return shuffle(scene.fields,r);
    const id=170+r(700);
    return shuffle([
      ['事项',scene.object,scene.object],['来源',scene.channel,scene.sender],
      ['日期','今天 '+clock,'今天 '+clock],['要求',scene.baseline,scene.compare],
      ['流水',id,id+(r(2)?1:0)],['编号','SS-'+id,'SS-'+(id+(r(2)?10:0))],
    ],r);
  });
  function pick(i){setMarked(list=>list.includes(i)?list.filter(n=>n!==i):[...list,i]);}
  function submit(){
    if(fields.every(([,a,b],i)=>marked.includes(i)===(a!==b)))pass();
    else fail({action:'比对的字段有遗漏或误标。',consequence:'记录未能对应，审核退回。',fix:scene.fields?'有漏选或误选。再对照两边的内容，只标出有变化的行。':'逐项核对来源、条件和编号。'});
  }
  return <div className="ms-compare">
    {[false,true].map(copy => <div className={'ms-document ' + (copy?'suspect':'')} key={String(copy)}>
      <div className="ms-document-label">{copy ? <MessageSquare/> : <ShieldCheck/>}{scene.headings?.[Number(copy)] || (copy ? '收到的来件' : '原渠道记录')}</div>
      <CaseArt card={card}/>
      <div className="ms-document-lines">{fields.map(([key,truth,incoming],i) => {
        const content = <><small>{key}</small><b>{copy ? incoming : truth}</b></>;
        return copy ? <button key={key} aria-pressed={marked.includes(i)} className={marked.includes(i)?'circled':''} onClick={() => pick(i)}>
          {content}</button> : <div key={key}>{content}</div>;
      })}</div>
    </div>)}
    <button className="ms-vs" onClick={submit} disabled={!marked.length}>提交</button>
  </div>;
}

export function VerifyBoard({game,variety,pass,fail}) {
  const [data]=useState(()=>inquiryFor(game.scene,variety+game.case.id));
  const [input,setInput]=useState([]);
  const [log,setLog]=useState(false);
  function dial() {
    const row=data.records.find(r=>same(r.icons,input));
    if(row?.original)pass();
    else fail({action:row?'联系了「'+row.tag+'」里的'+row.source:'呼叫的号码不在记录里。',consequence:row?'接听者重复了同样的要求。':'对面只有忙音。',fix:'从独立保存的渠道联系'+game.scene.channel+'。'});
  }
  return <div className="ep-terminal ep-inquiry">
    <div className="ep-console-title"><Phone/>联络台<button className="ep-action" onClick={()=>setLog(v=>!v)}>{log?'返回':'通讯簿'}</button></div>
    {log?<div className="ep-book">{data.records.map(row=>
      <div key={row.tag}><span><small>{row.tag}</small><b>{row.source}</b></span><Emblems list={row.icons}/></div>)}</div>:
      <>
        <div className="ep-slots">{[0,1,2].map(i=><button key={i} aria-label={'第'+(i+1)+'槽'} onClick={()=>setInput(list=>list.filter((_,j)=>i!==j))}>
          {input[i]==null?'·':<Glyph index={input[i]}/>}</button>)}</div>
        <div className="ep-runes">{data.codes.map(id=><button key={id} aria-label={glyphs[id]} onClick={()=>setInput(list=>list.length===3?[id]:[...list,id])}>
          <Glyph index={id}/></button>)}</div>
        <button className="ep-action" disabled={input.length!==3} onClick={dial}><Phone/>接通</button>
      </>}
  </div>;
}

export function ArchiveBoard({game,variety,pass,fail}) {
  const [picked,setPicked]=useState([]);
  const [list]=useState(()=>shuffle([
    [game.scene.sender,'联系人',true],[game.scene.object,'原始消息',true],['我的登录口令','备忘录'],['银行卡正面','个人相册'],
    [game.scene.request,'对话录屏',true],['聊天表情','贴纸包'],
  ],generator(variety+game.case.id)));
  function archive() {
    if(list.every((row,i)=>Boolean(row[2])===picked.includes(i)))pass();
    else fail({action:'提交的材料有多余隐私或缺少原始记录。',consequence:'材料被退回。',fix:'只保留联系人、原始消息和对话记录。'});
  }
  return <div className="ep-terminal ep-binder">
    <div className="ep-console-title"><Archive/>取证袋<span>{picked.length} / 3</span></div>
    <div>{list.map(([name,source],i)=><button key={i} onClick={()=>setPicked(a=>a.includes(i)?a.filter(j=>j!==i):a.length<3?[...a,i]:a)} aria-pressed={picked.includes(i)}>
      <small>{source}</small><b>{name}</b></button>)}</div>
    <button className="ep-action" disabled={picked.length!==3} onClick={archive}>封存</button>
  </div>;
}

export function CrisisBoard({game,variety,pass,fail,paused}) {
  const [requests]=useState(()=>shuffle([
    {what:'本地相册预览'}, {what:game.scene.warning,risk:true}, {what:'关闭消息通知'}, {what:'保存当前页面'},
    {what:'同步账号登录凭证',risk:true},{what:'导出私人通讯录',risk:true},
  ],generator(variety+game.case.id)));
  const [started,setStarted]=useState(false);
  const [hold,setHold]=useState(false);
  const [index,setIndex]=useState(0);
  const [remaining,setRemaining]=useState(40);
  const item=requests[index];
  const blocked=useRef(false);
  function respond(intercept) {
    if(blocked.current)return;
    blocked.current=true;
    if(Boolean(item.risk)!==intercept){
      fail({action:(intercept?'拦下了':'放行了')+'「'+item.what+'」',consequence:intercept?'正常操作被中断。':'设备开始执行这项请求。',fix:'区分本机操作和敏感授权。'});
    } else if(index===requests.length-1)pass();
    else { setIndex(n=>n+1);setRemaining(40); }
  }
  const latest=useRef(respond);
  latest.current=respond;
  useEffect(()=>{blocked.current=false;},[index]);
  useEffect(()=>{
    const pause=()=>{if(document.hidden)setHold(true);};
    document.addEventListener('visibilitychange',pause);
    return ()=>document.removeEventListener('visibilitychange',pause);
  },[]);
  useEffect(()=>{
    if(!started||paused||hold)return;
    const id=setInterval(()=>setRemaining(n=>Math.max(0,n-1)),100);
    return ()=>clearInterval(id);
  },[started,paused,hold,index]);
  useEffect(()=>{if(!remaining)latest.current(false);},[remaining]);
  return <div className="ep-terminal ep-filter">
    <div className="ep-console-title"><Zap/>实时请求<span>{index+1} / {requests.length}</span></div>
    <div className="ep-dial" style={{'--sweep':remaining*9+'deg'}}><span>{(remaining/10).toFixed(1)}</span></div>
    <strong>{started?item.what:'设备将连续执行六项操作'}</strong>
    {!started||hold?<button className="ep-action" onClick={()=>{setStarted(true);setHold(false);}}>{hold?'继续':'启动'}</button>:
      <div className="ep-offer"><button className="ep-action" onClick={()=>respond(true)}><ShieldCheck/>拦截</button>
        <button aria-label="暂停" onClick={()=>setHold(true)}><CirclePause/></button>
        <button className="ep-action" onClick={()=>respond(false)}>放行<ArrowUpRight/></button></div>}
  </div>;
}
export const BOARDS={chat:PhoneBoard,clues:SpotBoard,evidence:CompareBoard,transfer:CrisisBoard};
