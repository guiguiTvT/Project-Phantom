import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Gamepad2, Gift, History, IdCard, Mail, Medal, Plane, Ticket, Users, X } from 'lucide-react';
import { Echo } from './verification.jsx';
import { episodes, makeFair, makeFlight, incident } from './episodes.mjs';
import { Caption, Confetti, Emblems, Prize, sheet } from './cinematic.jsx';
import { Flight, Jet } from './flight.jsx';
import { ClaimDesk, FairBoard, Hangar, Kiosk, Network, Scratch } from './night-games.jsx';

// Coordinates are relative to the un-cropped illustrations, not to a particular viewport.
const objects={
  den:[
    ['friend','阿澈',3,6,37,79], ['banner','队旗',41,0,13,27], ['cup','奖杯',45,38,13,31],
    ['badge','参赛证',41,71,18,21], ['machine','赛场电脑',59,12,40,47],
    ['log','回放键盘',59,63,27,14], ['invite','桌面上的手机',79,78,17,18],
  ],
  fair:[
    ['board','兑奖牌',6,7,21,55], ['drink','冷饮',17,64,11,21], ['machine','抽奖机',28,36,24,43],
    ['stub','金色票根',53,57,13,17], ['friend','小满',62,8,24,47], ['cat','招财猫',86,47,13,26],
    ['invite','信封',70,74,29,10], ['wheel','摩天轮',87,13,13,31],
  ],
};
function Location({info,free,inspect,covered}) {
  const [frame,setFrame]=useState(info.art==='fair'?3:0);
  const [count,setCount]=useState(0);
  useEffect(()=>{
    const measure=()=>setCount(Math.max(0,Math.ceil((innerHeight*1672/941/innerWidth-1)/.78)));
    measure();window.addEventListener('resize',measure);
    return ()=>window.removeEventListener('resize',measure);
  },[]);
  const pan=count?Math.min(count,frame)/count:0;
  const panStyle={translate:'calc('+pan*100+'vw - '+pan*100+'%) 0'};
  return <div className={'ep-location-art '+(free?'free ':'')+info.art} style={{'--picture':'url('+sheet(info.art)+')'}}>
    <div className="ep-photo" style={free?panStyle:undefined} inert={covered}>
      {free&&objects[info.art].map(([key,name,x,y,w,h])=>
        <button aria-label={name} key={key} style={{left:x+'%',top:y+'%',width:w+'%',height:h+'%'}}
          onFocus={e=>{if(e.target.matches(':focus-visible'))setFrame(Math.round((x+w/2)*count/100));}} onClick={()=>inspect(key)}/>)}
    </div>
    {free&&!covered&&pan>0&&<button className="ep-pan left" aria-label="查看左侧" onClick={()=>setFrame(Math.min(count,frame)-1)}><ChevronLeft/></button>}
    {free&&!covered&&pan<1&&<button className="ep-pan" aria-label="查看右侧" onClick={()=>setFrame(n=>n+1)}><ChevronRight/></button>}
  </div>;
}

const scenes={
  banner:['夜隼队旗','旗子背后有枚纪念章。'],
  cat:['招财猫','猫爪底下压着一枚纪念章。'],
  drink:['半杯西瓜汁','雪糕都化了，她还舍不得喝。'],
  wheel:['摩天轮','八点半的烟花，正好能在最高处看到。'],
  cup:['夜隼杯 · 双人赛','三枚星核冲线，涂装直接入库。'],
};
const damage={
  proxy:'对局中断。你的账号在另一台设备上线了。',
  code:'机库拒绝了这份战绩。',login:'屏幕一黑，另一台设备接管了游戏。',
  copy:'涂装寄出了。阿澈的机库却是空的。',missing:'广播响了。双人编队的涂装还没发齐。',
  ticket:'机器吐回了奖券。',express:'代办处拿走了票根，转身就收摊了。',
  fee:'手环刚一响，余额少了一笔。',window:'单据盖了章，折现的窗口却不见了。',
  serial:'陌生人的票根出现在你的签收册里。',lost:'柜台关了，东西还没领齐。',
};

function Evidence({name,close,race,data,tokens,sync}) {
  const onPaper=name==='invite';
  const visual={
    badge:<><IdCard/><small>夜隼杯　/　参赛证</small><strong>我的席位　#{data.pilot}</strong></>,
    log:<><History/><small>比赛回放　/　冲线记录</small><Emblems list={tokens}/></>,
    stub:<><Ticket/><small>№ {data.ticket}　·　手环押金 ¥{data.deposit}</small><Emblems list={data.badges||[]}/></>,
    friend:race?<><Users/><small>阿澈　·　队友</small><strong>“我一直坐在 #{data.mate} 呀。”</strong></>:
      <><Ticket/><small>小满　·　同班好友</small><strong>“手环押金和奖品，咱们都能领。”</strong></>,
    invite:race?<><Mail/><small>私信　/　阿澈　#{data.alias}</small><strong>夜隼 · 双人领取</strong>
      <Emblems list={tokens}/><span>我替你领，一起同步吧。</span><small>授权范围　·　新设备登录</small></>:
      <><Mail/><small>加奖函　/　№ {data.ticket}</small><strong>追加 ¥{data.deposit*10} 现金</strong>
        <span>{data.agent} 号窗口　·　委托退税</span><small>代办处收取奖券原件</small></>,
  };
  return <div className="ep-shade" onClick={close}>
    <section role="dialog" aria-modal="true" aria-label="现场物件" className={'ep-evidence '+(race?'blue':'red')} onClick={e=>e.stopPropagation()}>
      <button className="ep-close" aria-label={onPaper?'关闭来件':'收起'} onClick={close} autoFocus><X/></button>
      {name==='board'?<FairBoard data={data}/>:
        scenes[name]?<><Medal/><small>{scenes[name][0]}</small><strong>{scenes[name][1]}</strong></>:visual[name]}
      {onPaper&&<div className="ep-offer"><button className="ep-action" onClick={close}>收起</button>
        <button className="ep-action" onClick={sync}>{race?'同步':'签出'}</button></div>}
    </section>
  </div>;
}

function Finale({race}) {
  if(race)return <div className="ep-flypast" aria-hidden="true" style={{backgroundImage:'url('+sheet('runway')+')'}}>
    <div><Jet/></div>
    <div><svg className="ep-jet" viewBox="0 0 230 145"><use href="#night-falcon"/></svg></div>
  </div>;
  return <div className="ep-sparks" aria-hidden="true">
    {['#fc6696','#38fffb','#fff691','#ff9540'].map((color,i)=>
      <span key={i} style={{left:[22,84,49,8][i]+'%',top:[26,19,16,44][i]+'%',color,animationDelay:(i*.51)+'s'}}>
        {Array.from({length:20},(_,a)=><i key={a} style={{rotate:(a*18)+'deg'}}/>)}
      </span>)}
  </div>;
}

export function Episode({game,session,finish,sfx,history,checkpoint}) {
  const info=episodes[game.case.id];
  const race=info.art==='den';
  const [data]=useState(()=>race?makeFlight(session):makeFair(session));
  const [tokens,setTokens]=useState(history.current.tokens||[]);
  const [bonus,setBonus]=useState(!!history.current.bonus);
  const [phase,setPhase]=useState(checkpoint===2?'final':checkpoint===1?'search':'intro');
  const [prop,setProp]=useState('');
  const desk=useRef({});
  const [errors,setErrors]=useState(checkpoint===null?[]:history.current.errors.filter(e=>e.step!==checkpoint));
  const [problem,setProblem]=useState('');
  const late=phase==='lastSearch';
  const free=phase==='search'||late;
  const buddy={who:info.friend,role:info.role,portrait:info.art};
  const finalPhase=phase==='final'||late;
  useEffect(()=>{
    function dismiss(e){
      if(e.key!=='Escape') return;
      if(prop)setProp('');
      else if(phase==='unlock'||phase==='final')setPhase(phase==='unlock'?'search':'lastSearch');
    }
    window.addEventListener('keydown',dismiss);
    return ()=>window.removeEventListener('keydown',dismiss);
  },[prop,phase]);
  function go(next,sound='tap') {
    sfx(sound);setPhase(next);setProp('');setProblem('');
  }
  function fail(kind) {
    desk.current={};
    const step=finalPhase?2:1;
    const item=incident(kind,step);
    // Keep the first misstep of each act for the debrief. Do not show coaching during play.
    setErrors(list=>list.some(e=>e.step===step)?list:[...list,item]);
    sfx('alarm');setProp('');setProblem(kind);setPhase(step===1?'loss':'lastLoss');
  }
  function inspect(name) {
    if(name==='machine') return go(late?'final':'unlock','shift');
    if(name==='banner'||name==='cat'){setBonus(true);sfx('coin');}
    else sfx('tap');
    setProp(name);
  }
  function collect(sequence) {
    setTokens(sequence);go('receipt','prize');
  }
  function end() {
    history.current={tokens,bonus,errors};
    finish(errors,bonus);
  }
  const stop=()=>go('lastSearch');
  const last={data,desk:desk.current,back:stop,sfx,complete:()=>go('ending','prize'),fail};
  const unlock={data,desk:desk.current,back:()=>go('search'),sfx,complete:()=>go('turn','coin'),fail};
  let dialogue;
  if(phase==='intro') dialogue=<Caption {...buddy} next={()=>go('play','shift')} label={race?'上场':'接过奖券'}>
    {race?'最后一圈！带三枚不同的星核冲线，夜隼就是咱俩的。':'咱俩各一张。你先刮，看看今晚谁运气好！'}</Caption>;
  if(phase==='receipt') dialogue=<Caption who={race?'冲线记录':'金色票根'} next={()=>{go('search');setProp('invite');}}>
    {race?<><Emblems list={tokens}/>　双人组 · 完赛</>:<>№ {data.ticket}　<Emblems list={data.badges}/></>}</Caption>;
  if(phase==='turn') dialogue=<Caption {...buddy} next={()=>go('final','shift')} label={race?'查看线路':'翻开单据'}>
    {race?'机库弹出五条授权线。我的涂装跟你的一起发吧！':'一共六张？后面的人开始催了。'}</Caption>;
  if(problem){
    const breach=problem==='proxy'||problem==='login';
    dialogue=<Caption who={phase==='loss'?'几秒后':'当晚'}
      next={()=>go(breach?(phase==='loss'?'recover':'lastRecover'):(phase==='loss'?'search':'lastSearch'))}
      label={breach?'夺回账号':'倒回现场'}>{damage[problem]}</Caption>;
  }
  if(phase==='ending')dialogue=<Caption {...buddy} next={end} label="查看结算">{race?
    (errors.length?'总算拿回来了。下一圈，还和我组队吗？':'两架夜隼，一起起飞！'):
    (errors.length?'好险，差点赶不上最后一场烟花。':'奖品和押金都到手了，走，去看烟花！')}</Caption>;
  return <div className={'ep-story '+(race?'aviation':'carnival')}>
    <Location info={info} free={free} covered={!!prop} inspect={inspect}/>
    {dialogue && <div key={phase} className={'ep-dialogue '+(problem?'bad':'')}>
      {phase==='ending'&&<><Finale race={race}/><Confetti/><div className="ep-end-gift">
        {race?<><Plane/><b>夜隼 × 2</b></>:<><Prize index={data.gift}/><b>+ ¥{data.deposit}</b></>}
        {bonus&&<Medal/>}</div></>}
      {dialogue}
    </div>}
    {phase==='play' && (race?<Flight data={data} done={collect} sfx={sfx}/>:<Scratch data={data} complete={()=>collect([])} sfx={sfx}/>)}
    {free&&!prop&&<div className="ep-inventory">
      {bonus&&<Medal className="ep-keepsake" aria-label="纪念章"/>}
      <button onClick={()=>inspect(race?'log':'stub')}>{race?<History/>:<Ticket/>}{race?'战报':'票根'}</button>
      <button onClick={()=>inspect('machine')}>{race?<Gamepad2/>:<Gift/>}{late?(race?'授权台':'签收台'):(race?'机库':'兑奖机')}<ArrowRight/></button>
    </div>}
    {prop&&<Evidence name={prop} close={()=>{sfx('tap');setProp('');}}
      race={race} data={data} tokens={tokens} sync={()=>fail(race?'proxy':'express')}/>}
    {['recover','lastRecover'].includes(phase)&&<div className="ep-target ep-rescue">
      <div className="ep-surface"><Echo variety={session} length={6} title="本机恢复 · 终端节拍" sfx={sfx}
        pass={()=>go(phase==='recover'?'search':'lastSearch','coin')}/></div>
    </div>}
    {phase==='unlock' && (race?<Hangar {...unlock} tokens={tokens}/>:<Kiosk {...unlock}/>)}
    {phase==='final' && (race?<Network {...last}/>:<ClaimDesk {...last}/>)}
  </div>;
}
