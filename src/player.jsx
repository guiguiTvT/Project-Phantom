import React, { useEffect, useRef, useState } from 'react';
import { useSound } from './cinematic.jsx';
import { Landing } from './landing.jsx';
import { BookPlayer } from './book-player.jsx';
import { api } from './ui.jsx';
import { settle } from './rewards.jsx';

const sessionId = () => crypto.randomUUID?.() ?? 'session-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,9);

export function GamePlayer({game,initialPresent,guideHref,backHref,notify}){
  const stage=useRef(null);
  const sound=useSound();
  const [session,setSession]=useState(null);
  const [report,setReport]=useState(null);
  const closed=useRef(false);
  function record(type,id,issues=[]){
    const {caseId,templateId,duration}=game.config;
    const correct=Math.max(0,3-issues.length);
    void api('events',{type,sessionId:id,config:{caseId,templateId,duration,version:2},
      score:Math.round(correct/3*100),correct}).catch(()=>{});
  }
  function restart(replay=false){
    const id=sessionId();
    closed.current=false;
    setReport(null);
    setSession({id,replay});
    record('start',id);
  }
  useEffect(()=>{restart();},[]);
  function finish(issues,keepsake=false,landingRecap){
    if(closed.current)return;
    closed.current=true;
    const result=settle({...game,keepsake},issues,session.id);
    setReport({...result,landingRecap});
    record('complete',session.id,issues);
    if(!landingRecap)sound.sfx(issues.length?'coin':'prize');
  }
  const Player=game.book?BookPlayer:Landing;
  return <div ref={stage} className={'ms-stage cinema ws-landing'+(initialPresent?' is-present':'')}>
    {session&&<Player key={session.id} session={session.id} stage={stage} game={game}
      backHref={backHref} guideHref={guideHref} notify={notify} sound={sound}
      report={report} restart={restart} finish={finish} replay={session.replay}
      correct={()=>{closed.current=false;setReport(null);}}/>}
  </div>;
}
