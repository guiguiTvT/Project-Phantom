import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, Archive, ArrowLeft, ArrowUpRight, Ban, BatteryFull, Check, CheckCheck,
  ChevronRight, CirclePause, Clock3, FileText, Fingerprint, Flag, Image as ImageIcon,
  LockKeyhole, MessageSquare, Phone, PhoneOff, Search, ShieldCheck, Signal, Smartphone,
  Trash2, UserRound, Wifi, X, ZoomIn,
} from 'lucide-react';
import { CaseArt, SceneArt } from './pages.jsx';

function Device({ title, children, back, kind = '' }) {
  return <div className={'ms-device ' + kind}>
    <div className="ms-device-status"><span>15:42</span><i/><span><Signal/><Wifi/><BatteryFull/></span></div>
    <div className="ms-device-nav">{back && <button onClick={back} aria-label="返回手机"><ArrowLeft/></button>}
      <strong>{title}</strong><span>模拟</span></div>
    {children}
  </div>;
}

export function PhoneBoard({ game, pass, fail }) {
  const { scene, case:card } = game;
  const call = /来电|语音|视频/.test(card.channel);
  const [view, setView] = useState(call ? 'call' : 'chat');
  const [looked,setLooked] = useState(false);
  const [pressure,setPressure] = useState(false);
  if (view === 'call') return <Device title="陌生来电" kind="ms-incoming">
    <div className="ms-call">
      <div className="ms-call-avatar"><CaseArt card={card}/></div>
      <h2>{scene.sender}</h2><p>{card.channel} · 未保存的联系人</p>
      <div className="ms-call-actions"><button onClick={pass}><PhoneOff/>挂断</button>
        <button onClick={() => setView('chat')}><Phone/>接听</button></div>
    </div>
  </Device>;
  if (view === 'profile') return <Device title="联系人资料" back={() => setView('chat')}>
    <div className="ms-contact"><div className="ms-avatar"><CaseArt card={card}/></div>
      <h2>{scene.sender}</h2><span>今天首次联系 · 身份未确认</span>
      <div><Fingerprint/>没有共同联系人</div>
      <div><Clock3/>最近一次互动　刚刚</div>
      <button className="ms-primary" onClick={pass}><Ban/>拉黑并举报</button>
    </div>
  </Device>;
  return <Device title={call ? '通话中' : card.channel}>
    <div className="ms-conversation">
      <button className="ms-person" onClick={() => { setLooked(true); setView('profile'); }}>
        <span className="ms-avatar"><CaseArt card={card}/></span><span><strong>{scene.sender}</strong><small>{looked ? '未确认身份' : '点击头像查看资料'}</small></span><ChevronRight/>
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
      <button onClick={pass}><Flag/>举报</button>
      <button onClick={pass}>{call ? <PhoneOff/> : <Ban/>}{call ? '挂断' : '结束会话'}</button>
    </div>
  </Device>;
}

export function SpotBoard({ game, pass, fail }) {
  const [focus,setFocus] = useState(null);
  const [found,setFound] = useState([]);
  const [flash,setFlash] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setFlash(true), 6500);
    return () => clearTimeout(id);
  }, [found]);
  function mark() {
    if (!focus.risk) {
      fail({ action:'你把「' + focus.name + '」当成了诈骗证据。', consequence:focus.detail,
        fix:'放大查看「' + game.scene.object + '」和对方提出的要求。' });
    } else {
      const next = [...found,focus.id];
      setFound(next);
      setFlash(false);
      setFocus(null);
      if (next.length === 2) pass();
    }
  }
  return <div className="ms-hunt">
    <div className="ms-image">
      <CaseArt card={game.case}/>
      {game.scene.marks.map((item,index) => {
        const done = found.includes(item.id);
        return <button key={item.id} aria-label={'调查' + item.name} disabled={done}
          className={'ms-pin ' + (done ? 'found' : flash ? 'pulse' : '')}
          style={{left:item.pos[0]+'%',top:item.pos[1]+'%',animationDelay:index*.16+'s'}}
          onClick={() => setFocus(item)}>{done ? <Check/> : <ZoomIn/>}</button>;
      })}
      <span className="ms-hunt-count"><Search size={15}/>已标记 {found.length} / 2</span>
    </div>
    {focus && <div className="ms-magnify" role="dialog" aria-label="放大调查">
      <div className="ms-zoom" style={{'--zx':focus.pos[0]+'%', '--zy':focus.pos[1]+'%'}}><CaseArt card={game.case}/></div>
      <div><small>物件特写</small><h3>{focus.name}</h3><p>{focus.detail}</p></div>
      <div className="ms-inline-actions"><button onClick={() => setFocus(null)}>继续看</button>
        <button className="ms-primary" onClick={mark}><Flag/>标记破绽</button></div>
    </div>}
  </div>;
}

export function CompareBoard({ game, pass, fail }) {
  const [marked,setMarked] = useState([]);
  const {scene,case:card} = game;
  const rows = [
    ['事项',scene.object,scene.object], ['来源',scene.channel,scene.sender],
    ['日期','今天 15:42','今天 15:42'], ['要求',scene.baseline,scene.compare],
  ];
  // Rotate the layout between cases so a memorised row number is not a solution.
  const offset=[...card.id].reduce((sum,c)=>sum+c.charCodeAt(0),0)%rows.length;
  const fields=[...rows.slice(offset),...rows.slice(0,offset)];
  function pick(index) {
    if (fields[index][1] === fields[index][2]) {
      fail({ action:'你圈出了相同的「' + fields[index][0] + '」。', consequence:'时间或标题相同，也可能来自不同的发布人。',
        fix:'逐行对照两份材料的来源和办理要求。' });
      return;
    }
    const next = [...marked,index];
    setMarked(next);
    if (next.length === 2) pass();
  }
  return <div className="ms-compare">
    {[false,true].map(copy => <div className={'ms-document ' + (copy?'suspect':'')} key={String(copy)}>
      <div className="ms-document-label">{copy ? <MessageSquare/> : <ShieldCheck/>}{copy ? '收到的来件' : '原渠道记录'}</div>
      <CaseArt card={card}/>
      <div className="ms-document-lines">{fields.map(([key,truth,incoming],i) => {
        const content = <><small>{key}</small><b>{copy ? incoming : truth}</b></>;
        return copy ? <button key={key} className={marked.includes(i)?'circled':''} onClick={() => pick(i)} disabled={marked.includes(i)}>
          {content}</button> : <div key={key}>{content}</div>;
      })}</div>
    </div>)}
    <span className="ms-vs">{marked.length}/2</span>
  </div>;
}

export function CrisisBoard({ game, pass, fail, paused }) {
  const { scene, case:card } = game;
  const [started,setStarted] = useState(false);
  const [remaining,setRemaining] = useState(scene.seconds);
  const [held,setHeld] = useState(false);
  const [visible,setVisible] = useState(!document.hidden);
  const failRef = useRef(fail);
  failRef.current = fail;
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange',change);
    return () => document.removeEventListener('visibilitychange',change);
  }, []);
  useEffect(() => {
    if (!started || paused || held || !visible) return;
    const id = setInterval(() => setRemaining(n => Math.max(0,n-1)),1000);
    return () => clearInterval(id);
  }, [started,paused,held,visible]);
  useEffect(() => {
    if (remaining === 0) failRef.current();
  }, [remaining]);
  return <Device title="设备安全演练" kind={'ms-crisis ' + (started && remaining<=5?'urgent':'')}>
    <div className="ms-clock-face">
      <SceneArt game={game}/>
      <span><AlertTriangle size={17}/>{scene.sender}</span>
    </div>
    <div className="ms-crisis-body">
      <h3>{scene.warning}</h3>
      <div className="ms-seconds">{remaining}<small> 秒</small></div>
      <div className="ms-timer"><i style={{width:(100*remaining/scene.seconds)+'%'}}/></div>
      {!started ? <button className="ms-primary" onClick={() => setStarted(true)}><ShieldCheck/>开始拦截演练</button>
        : held ? <button className="ms-primary" onClick={() => setHeld(false)}>继续倒计时</button>
        : <><button className="ms-primary ms-stop" onClick={pass}><ShieldCheck/>{scene.stop}</button>
          <button className="ms-light" onClick={() => setHeld(true)}><CirclePause/>暂停</button></>}
    </div>
  </Device>;
}

export function VerifyBoard({ game, pass, fail }) {
  const {scene,case:card} = game;
  const [view,setView] = useState('home');
  const personal = /号码|亲友|主管|家人/.test(scene.channel);
  const official = personal ? '通讯录' : '常用服务';
  if (view === 'safe') return <Device title={official} back={() => setView('home')}>
    <div className="ms-contact">
      <div className="ms-avatar verified">{personal?<UserRound/>:<ShieldCheck/>}</div>
      <h2>{scene.channel}</h2><span>{personal?'此前保存的联系人':'从原有服务中打开'}</span>
      <p>{personal?'号码来自你原本保存的通讯录。':'这里可以查询之前的办理记录。'}</p>
      <button className="ms-primary" onClick={pass}>{personal?<Phone/>:<Search/>}{personal?'回拨原有号码':'查询原记录'}</button>
    </div></Device>;
  if (view === 'forward') return <Device title="收到的消息" back={() => setView('home')}>
    <div className="ms-contact"><div className="ms-avatar"><MessageSquare/></div><h2>{scene.sender}</h2>
      <span>随消息附带的入口</span><p>{scene.object}</p>
      <button className="ms-primary" onClick={() => fail()}><Phone/>联系消息发送方</button>
    </div></Device>;
  return <Device title="我的手机" kind="ms-launcher">
    <div className="ms-wallpaper"><SceneArt game={game}/><div><b>15:42</b><span>请选择核实渠道</span></div></div>
    <div className="ms-apps" style={{'--app-order':(card.id.charCodeAt(0)%3)*2-1}}>
      <button onClick={() => setView('forward')}><span><MessageSquare/></span>消息</button>
      <button onClick={() => setView('safe')}><span>{personal?<UserRound/>:<ShieldCheck/>}</span>{official}</button>
      <button onClick={() => setView('album')}><span><ImageIcon/></span>相册</button>
    </div>
    {view === 'album' ? <button className="ms-album" onClick={() => setView('home')}><X/>截图只能作为线索，换个渠道核实。</button>
      : <div className="ms-hintline"><LockKeyhole/>试试从手机桌面找到原来的入口</div>}
  </Device>;
}

export function ArchiveBoard({ game, pass, fail }) {
  const { scene } = game;
  const [picked,setPicked] = useState(false);
  return <Device title="事件记录">
    <div className="ms-archive">
      <button className={'ms-proof '+(picked?'picked':'')} draggable onDragStart={event => {
        event.dataTransfer.setData('text/plain','proof');
        setPicked(true);
      }} onClick={() => setPicked(!picked)} aria-pressed={picked}>
        <SceneArt game={game}/><span><FileText/>{scene.object}</span>
        <small>{scene.sender} · 今天 15:42</small>
        {picked && <CheckCheck className="ms-tick"/>}
      </button>
      <p>{picked ? '选好了，把记录放到哪里？' : '点选记录，或把它拖入下方文件夹'}</p>
      <div className="ms-folders" style={{flexDirection:game.case.id.length%2?'row-reverse':'row'}}>{[false,true].map(trash => <button key={String(trash)}
        aria-disabled={!picked} onDragOver={event => event.preventDefault()}
        onDrop={event => { event.preventDefault(); if (event.dataTransfer.getData('text/plain') === 'proof') trash ? fail() : pass(); }}
        onClick={() => { if (picked) trash ? fail() : pass(); }}>
        {trash ? <Trash2/> : <Archive/>}{trash?'废纸篓':'证据夹'}</button>)}</div>
    </div>
  </Device>;
}

export const BOARDS = { chat:PhoneBoard, clues:SpotBoard, evidence:CompareBoard, transfer:CrisisBoard };
