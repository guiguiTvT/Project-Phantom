import React, { useRef, useState } from 'react';
import { BOARDS, ArchiveBoard, VerifyBoard } from './boards.jsx';
import { ACTIVITIES } from './activities.jsx';
import { Dialogue } from './landing.jsx';

const boards={...BOARDS,...ACTIVITIES,verify:VerifyBoard,archive:ArchiveBoard};

export function BookBoard({game,f,next,sound,session,fail}){
  const [error,setError]=useState(null);
  const [attempt,setAttempt]=useState(0);
  const waiting=useRef(false);
  const Board=boards[f.action];
  const activity=f.activityScene ? {...game,scene:f.activityScene} : game;
  const onFail=detail=>{
    if(waiting.current)return;
    waiting.current=true;
    const issue={...game.scene.errors[f.step],...detail,step:f.step};
    if(!f.activityScene)fail(issue);
    sound.sfx('alarm');
    setError(issue);
  };
  return <div className={'ep-classic '+(f.action==='chat'?'ep-narrow':'ep-wide')}>
    <div className="ep-target" inert={!!error}>
      <div className={'ep-surface ep-board-'+f.action}>
        <Board key={attempt} clock={f.time} game={activity} sfx={sound.sfx} variety={session} paused={!!error}
          pass={()=>{if(!waiting.current){waiting.current=true;next();}}} fail={onFail}/>
      </div>
    </div>
    {f.activityScene ? <section className="td-caption workshop-activity-caption">
      <span className="td-speaker">{f.question}</span>
      <span className="td-copy">{error ? error.fix : f.instruction}</span>
      {error && <button onClick={()=>{waiting.current=false;setAttempt(n=>n+1);setError(null);}}>再试一次</button>}
      <button onClick={()=>{waiting.current=true;next();}}>继续剧情 »</button>
    </section> : error?<Dialogue f={{who:'片刻后',line:error.consequence,action:'再试一次'}}
      next={()=>{waiting.current=false;setAttempt(n=>n+1);setError(null);}}/>:
      <section className="td-caption"><span className="td-speaker">{game.rounds[f.step].question}</span>
        <span className="td-copy">{game.rounds[f.step].instruction}</span></section>}
  </div>;
}
