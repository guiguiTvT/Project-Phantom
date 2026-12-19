import React, { useEffect, useRef, useState } from 'react';
import { Fingerprint, Radio, ScanLine, Volume2 } from 'lucide-react';
import { generator } from './activities.mjs';
import { Glyph } from './cinematic.jsx';
import { dialAngles, glyphs, same } from './episodes.mjs';
import { CaseArt } from './pages.jsx';

export function Echo({variety,pass,fail,sfx,title='声纹回放',length=5}) {
  const [tones]=useState(()=>{
    const random=generator('echo'+variety);
    const list=[];
    for(let i=0;i<length;i++) {
      const v=random(4);
      list.push(v===list.at(-1)?(v+1)%4:v);
    }
    return list;
  });
  const [pos,setPos]=useState(-1);
  const [played,setPlayed]=useState([]);
  const [flash,setFlash]=useState(null);
  const play=useRef(sfx);
  play.current=sfx;
  const active=pos!==-1&&pos<tones.length;
  useEffect(()=>{
    if(!active)return;
    const tone=tones[pos];
    setFlash(tone);
    play.current('key'+tone);
    const hide=setTimeout(()=>setFlash(null),370);
    const next=setTimeout(()=>setPos(n=>n+1),545);
    return ()=>{clearTimeout(hide);clearTimeout(next);};
  },[active,pos,tones]);
  function listen(){setPlayed([]);setPos(0);}
  function hit(i) {
    const list=[...played,i];
    setPlayed(list);
    sfx('key'+i);
    if(list.length!==tones.length)return;
    if(same(list,tones))pass();
    else{setPlayed([]);setPos(-1);sfx('hit');fail?.({action:'回放序列与本地录音不符。',consequence:'回拨信号没有接通。',fix:'回到已有的联系方式核实，别只凭声音判断身份。'});}
  }
  return <div className="ep-terminal ep-echo">
    <div className="ep-console-title"><Radio/>{title}<span>{played.length} / {length}</span></div>
    <div className="ep-padgrid">{[0,1,2,3].map(i=><button key={i} aria-label={glyphs[i]} className={flash===i?'lit':''}
      disabled={active||pos===-1} onClick={()=>hit(i)}><Glyph index={i}/></button>)}</div>
    <div className="ep-entry">{tones.map((t,i)=><span key={i}>{played[i]==null?'·':<Glyph index={played[i]}/>}</span>)}</div>
    <button className="ep-action" disabled={active} onClick={listen}><Volume2/>{pos===-1?'播放':active?'播放中':'重新播放'}</button>
  </div>;
}

export function Negative({game,variety,pass,fail}) {
  const [angles,setAngles]=useState(()=>dialAngles(variety));
  function turn(i){setAngles(a=>a.map((v,k)=>v+Number(k===i)));}
  return <div className="ep-terminal ep-negative">
    <div className="ep-console-title"><ScanLine/>原档复原<span>{game.scene.channel}</span></div>
    <div className="ep-iris">
      {[0,1,2].map(i=><button key={i} aria-label={['转动外圈','转动中圈','转动内圈'][i]} onClick={()=>turn(i)}
        style={{'--ring':(100-31*i)+'%','--rotation':(60*angles[i])+'deg'}}>
        <CaseArt card={game.case}/>
      </button>)}
    </div>
    <button className="ep-action" onClick={()=>angles.every(n=>n%6===0)?pass():fail({
      action:'你提交了尚未对齐的影像。',consequence:'原始画面无法辨认。',fix:'恢复记录后，向'+game.scene.channel+'核实。'
    })}><Fingerprint/>调阅原件</button>
  </div>;
}
