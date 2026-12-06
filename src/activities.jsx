import React, { useRef, useState } from 'react';
import {
  ArrowRight, BookUser, Camera, Check, CircleHelp, Clock3, CreditCard, Eraser, Eye, EyeOff,
  FileText, Flag, House, IdCard, KeyRound, Link2, LockKeyhole, MessageSquare,
  Puzzle, RotateCw, ScanLine, ShieldCheck, Smartphone, Undo2, Users, Waypoints,
} from 'lucide-react';
import { CaseArt } from './pages.jsx';
import { tierIndex } from './micro.mjs';
import {
  N,E,S,W, puzzleFor, swapTiles, statements, tieEnds, unmatchedLine,
  privacySheet, inspectCopy, wireFor, traceWire, turnTile,
} from './activities.mjs';

const deal=(game,variety)=>[game.config.seed,game.case.id,variety].join('/');
function BoardBar({icon:Icon,title,children}) {
  return <div className="act-bar"><strong><Icon/>{title}</strong>{children}</div>;
}
function Target({children,onClick,disabled=false}) {
  return <button type="button" className="act-go" onClick={onClick} disabled={disabled}>{children}<ArrowRight/></button>;
}
// The same two endpoints work with a finger, a mouse, or two keyboard activations.
function useJoin(connect) {
  const drag=useRef(null);
  const suppress=useRef(false);
  const [motion,setMotion]=useState(null);
  const cellAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-end]');
  function cancel() { drag.current=null; setMotion(null); }
  const handlers={
    onPointerDown(e) {
      if (!e.isPrimary || e.button!==0) return;
      const cell=e.target.closest('[data-end]');
      suppress.current=false;
      if (!cell || cell.disabled) return;
      cell.setPointerCapture(e.pointerId);
      drag.current={from:cell.dataset.end,x:e.clientX,y:e.clientY,id:e.pointerId};
    },
    onPointerMove(e) {
      const start=drag.current;
      if (!start || start.id!==e.pointerId) return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if (!start.moved && Math.hypot(dx,dy)<6) return;
      start.moved=true;
      const rect=e.currentTarget.getBoundingClientRect();
      setMotion({from:start.from,to:cellAt(e)?.dataset.end,dx,dy,
        x:(e.clientX-rect.left)/rect.width*100,y:(e.clientY-rect.top)/rect.height*100});
    },
    onPointerUp(e) {
      const start=drag.current;
      if(!start || start.id!==e.pointerId) return;
      const target=cellAt(e);
      if(start.moved || (target && target.dataset.end!==start.from)) {
        suppress.current=true;
        if(target && !target.disabled && e.currentTarget.contains(target) && target.dataset.end!==start.from)
          connect(start.from,target.dataset.end);
      }
      cancel();
    },
    onPointerCancel:cancel,
    onLostPointerCapture:cancel,
    onClickCapture(e) {
      if(suppress.current && e.detail!==0) { e.stopPropagation(); suppress.current=false; }
    },
  };
  return {motion,handlers};
}

function Fragment({game,piece,cols,rows}) {
  return <span className="act-slice" aria-hidden="true">
    <span className="act-original" style={{width:cols*100+'%',height:rows*100+'%',left:-(piece%cols)*100+'%',top:-Math.floor(piece/cols)*100+'%'}}>
      <CaseArt card={game.case}/>
      <span className="act-strip"><MessageSquare/><b>对方要求</b><strong>{game.scene.request}</strong></span>
    </span>
  </span>;
}
function PuzzleBoard({game,variety,pass}) {
  const [{cols,rows,order}]=useState(()=>puzzleFor(tierIndex(game.case.id),deal(game,variety)));
  const [tiles,setTiles]=useState(order);
  const [picked,setPicked]=useState(null);
  const [show,setShow]=useState(false);
  const [moves,setMoves]=useState(0);
  const count=tiles.filter((v,i)=>i===v).length;
  const solved=count===tiles.length;
  function swap(a,b) {
    if(show || a===b) return;
    const next=swapTiles(tiles,Number(a),Number(b));
    if(next!==tiles) { setTiles(next); setMoves(n=>n+1); }
    setPicked(null);
  }
  const {motion,handlers}=useJoin(swap);
  function pick(i) {
    if(picked===i) setPicked(null);
    else if(picked===null) setPicked(i);
    else swap(picked,i);
  }
  return <div className={'act-board act-puzzle'+(solved?' solved':'')}>
    <BoardBar title="证据拼图" icon={Puzzle}>
      <span className="act-meter" role="status">已归位 {count} / {tiles.length}</span>
      {!solved && <button className="act-tool" onClick={()=>{setPicked(null);setShow(!show);}} aria-pressed={show}>
        {show?<EyeOff/>:<Eye/>}{show?'继续拼图':'查看原图'}</button>}
    </BoardBar>
    <div className="act-puzzle-body">
      <div className="act-pieces" {...handlers} style={{'--cols':cols,'--rows':rows}}>
        {tiles.map((piece,i)=>{
          const done=i===piece;
          const dragging=motion?.from===String(i);
          return <button key={i} className={'act-tile'+(done?' placed':'')+(motion?.to===String(i)?' over':'')}
            data-end={i} onClick={()=>pick(i)} disabled={done || show} aria-pressed={picked===i}
            aria-label={`第${Math.floor(i/cols)+1}行第${i%cols+1}列，${done?'已归位':'碎片 '+(piece+1)}`}>
            <Fragment game={game} cols={cols} rows={rows} piece={piece}/>
            {done && !solved && <i><Check/></i>}
            {dragging && <span className="act-floating" style={{transform:`translate(${motion.dx}px,${motion.dy}px) rotate(-3deg)`}}>
              <Fragment game={game} cols={cols} rows={rows} piece={piece}/></span>}
          </button>;
        })}
        {show && <div className="act-reference" onClick={()=>setShow(false)}><Fragment game={game} cols={1} rows={1} piece={0}/></div>}
      </div>
    </div>
    <footer className="act-foot">
      <span role="status">{solved?'截图完整 · 换位 '+moves+' 次':show?'对照图 · 点击图片返回':picked!==null?'再点另一块，交换位置':'拖动或点选两块 · 归位后锁定'}</span>
      {solved ? <Target onClick={pass}>提取线索</Target> : <span className="act-steps">{moves} 次换位</span>}
    </footer>
  </div>;
}

const lineColors=['#1749b8','#b44417','#6a3bb4'];
const yAt=i=>(i+.5)*100/3;
function Thread({left,right,x=59,y,active=false}) {
  const from=yAt(left);
  const to=y??yAt(right);
  const path=`M 41 ${from} C 49 ${from}, 51 ${to}, ${x} ${to}`;
  return <g className={active?'drawing':''} strokeLinecap="round" fill="none">
    <path d={path} stroke="white" strokeWidth="8" vectorEffect="non-scaling-stroke"/>
    <path d={path} stroke={lineColors[left]} strokeWidth="4" vectorEffect="non-scaling-stroke"/>
  </g>;
}
function Roundtable({game,variety,pass,fail}) {
  const [data]=useState(()=>statements(game.scene,deal(game,variety)));
  const [links,setLinks]=useState([null,null,null]);
  const [picked,setPicked]=useState('');
  const count=links.filter(id=>id!==null).length;
  function connect(a,b) {
    if (a[0]===b[0]) return;
    const [left,right]=a[0]==='l'?[a,b]:[b,a];
    setLinks(old=>tieEnds(old,Number(left[1]),Number(right[1])));
    setPicked('');
  }
  const {motion,handlers}=useJoin(connect);
  function pick(id) {
    if(!picked || picked[0]===id[0]) setPicked(id===picked?'':id);
    else connect(picked,id);
  }
  function check() {
    const bad=unmatchedLine(data,links);
    if (bad<0) pass();
    else fail({action:'你把「'+data.left[bad].speaker+'」的疑问连到了「'+data.right[links[bad]].record+'」。',
      consequence:'这条记录回答不了他的问题，可能让未经核实的说法看起来可信。',fix:data.left[bad].tip});
  }
  return <div className="act-board act-roundtable">
    <BoardBar title="线索圆桌" icon={Users}><span className="act-meter" role="status">已连线 {count} / 3</span></BoardBar>
    <div className="act-table">
      <div className="act-caption"><span>群聊里的疑问</span><span>独立查到的记录</span></div>
      <div className="act-threads" {...handlers}>
        <svg className="act-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {links.map((r,l)=>r!==null && <Thread key={l} left={l} right={r}/>)}
          {motion && (motion.from[0]==='l'
            ? <Thread left={+motion.from[1]} x={motion.x} y={motion.y} active/>
            : <path d={`M59 ${yAt(+motion.from[1])} L${motion.x} ${motion.y}`} stroke="#1947b9" strokeWidth="3" vectorEffect="non-scaling-stroke" className="drawing"/>)}
        </svg>
        {[data.left,data.right].map((side,s)=>side.map((item,i)=>{
          const id=(s?'r':'l')+i;
          const linked=s?links.indexOf(i):links[i]===null?-1:i;
          const dot=lineColors[linked] || '#a2b3cc';
          const selected=motion?.from===id || motion?.to===id || picked===id;
          const Avatar={identity:ShieldCheck,event:MessageSquare,process:BookUser}[item.id];
          return <button key={id} data-end={id} onClick={()=>pick(id)} aria-pressed={selected}
            style={{gridRow:i+1,gridColumn:s?3:1,'--thread':dot}} className={'act-note '+(s?'record':'witness')+(linked>=0?' tied':'')}>
            {!s && <small><Avatar/>{item.speaker}</small>}
            <strong>{s?item.record:item.claim}</strong>
            <i aria-hidden="true">{linked>=0?linked+1:''}</i>
          </button>;
        }))}
      </div>
    </div>
    <footer className="act-foot">
      <span role="status">{picked?'再点另一侧的卡片':count===3?'可重连，核对后锁定':'点两侧卡片或拖线配对'}</span>
      <Target disabled={count!==3} onClick={check}>核对连线</Target>
    </footer>
  </div>;
}

const icons={phone:Smartphone,home:House,key:KeyRound,id:IdCard,card:CreditCard,clock:Clock3,message:MessageSquare,flag:Flag,file:FileText};
function PrivacyBoard({game,variety,pass,fail}) {
  const [sheet]=useState(()=>privacySheet(game.scene,tierIndex(game.case.id),deal(game,variety)));
  const [covered,setCovered]=useState([]);
  const [notice,setNotice]=useState('');
  const brush=useRef(null);
  const paint=(i,hide)=>{
    setNotice('');
    setCovered(old=>hide?[...new Set([...old,i])]:old.filter(n=>n!==i));
  };
  function begin(e) {
    if (!e.isPrimary || e.button!==0) return;
    const el=e.target.closest('[data-field]');
    if(!el) return;
    const i=+el.dataset.field;
    e.currentTarget.setPointerCapture(e.pointerId);
    brush.current={hide:!covered.includes(i),id:e.pointerId,last:i};
    paint(i,brush.current.hide);
  }
  function draw(e) {
    const ink=brush.current;
    if(!ink || ink.id!==e.pointerId) return;
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-field]');
    if(!target || !e.currentTarget.contains(target)) return;
    const i=+target.dataset.field;
    if(i!==ink.last) {ink.last=i;paint(i,ink.hide);}
  }
  function check() {
    const {leaks,lost}=inspectCopy(sheet,covered);
    if(leaks.length) {
      const fields=leaks.map(field=>field.label).join('、');
      fail({action:'你的求证截图还露出了'+fields+'。',fix:'划过「'+leaks[0].label+'」等私密字段，把它们遮住。'});
    } else if(lost.length) setNotice('还原「'+lost[0].label+'」等公开线索');
    else pass();
  }
  return <div className="act-board act-privacy">
    <BoardBar title="求证截图 · 副本" icon={ScanLine}>
      <button className="act-tool" onClick={()=>{setNotice('');setCovered([]);}}><Eraser/>清除打码</button>
    </BoardBar>
    <div className="act-copy">
      <div className="act-copy-art"><CaseArt card={game.case}/><span><Camera/>原件已保留</span></div>
      <div className="act-fields" onPointerDown={begin} onPointerMove={draw} onLostPointerCapture={()=>{brush.current=null;}}>
        {sheet.map(({label,value,icon},i)=>{
          const Mark=icons[icon], hidden=covered.includes(i);
          return <button key={label} data-field={i} aria-pressed={hidden} onClick={e=>{if(e.detail===0)paint(i,!hidden);}}>
            <small><Mark/>{label}</small><strong>{hidden?<><LockKeyhole/>已打码</>:value}</strong>
          </button>;
        })}
      </div>
    </div>
    <footer className="act-foot">
      <span role="status">{notice || (covered.length?'已遮住 '+covered.length+' 处 · 再点还原':'模拟群聊 · 不会真的发送')}</span>
      <Target onClick={check}>检查副本</Target>
    </footer>
  </div>;
}

const paths={
  [N|S]:'M50 0V100',[W|E]:'M0 50H100',[N|W]:'M50 0V27Q50 50 27 50H0',
  [N|E]:'M50 0V27Q50 50 73 50H100',[S|W]:'M50 100V73Q50 50 27 50H0',[S|E]:'M50 100V73Q50 50 73 50H100',
};
const ports=mask=>['上','右','下','左'].filter((_,i)=>mask&(1<<i)).join('、');
function WireBoard({game,variety,pass,fail}) {
  const [board]=useState(()=>wireFor(tierIndex(game.case.id),deal(game,variety)));
  const [tiles,setTiles]=useState(board.tiles);
  const [hint,setHint]=useState(null);
  const {cols,source,target,decoy}=board;
  const trace=traceWire(board,tiles);
  const connected=trace.status!=='open';
  const status=trace.status==='safe'?'已接到原渠道':trace.status==='decoy'?'接到了随附入口':'点格子转动线路';
  function turn(i) {
    setTiles(old=>old.map((t,index)=>i===index?turnTile(t):t));
    setHint(null);
  }
  return <div className={'act-board act-wire '+trace.status}>
    <BoardBar title="安全接线" icon={Waypoints}>
      <button className="act-tool" onClick={()=>{setTiles(board.tiles);setHint(null);}}><Undo2/>重置</button>
      <button className="act-tool" onClick={()=>setHint(board.path.find(i=>tiles[i]!==board.solution[i])??null)}><CircleHelp/>提示</button>
    </BoardBar>
    <div className="act-network">
      <div className="act-terminal source" style={{gridRow:source+1}}><Smartphone/><strong>我的设备</strong></div>
      <div className="act-circuit" style={{'--cols':cols}}>
        {tiles.map((mask,i)=>{
          const live=trace.live.includes(i);
          return <button key={i} onClick={()=>turn(i)} data-tile={i} className={(live?'powered ':'')+(hint===i?'hint':'')}
            aria-label={`第${Math.floor(i/cols)+1}行第${i%cols+1}列，连接${ports(mask)}${live?'，已通电':''}，点击旋转`}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path className="tube" d={paths[mask]}/><path className="core" d={paths[mask]}/>
            </svg>
            {hint===i && <i><RotateCw/></i>}
          </button>;
        })}
      </div>
      <div className={'act-terminal destination'+(trace.exit===target?' linked':'')} style={{gridRow:target+1}}><ShieldCheck/><small>原渠道</small><strong>{game.scene.channel}</strong></div>
      <div className={'act-terminal destination other'+(trace.exit===decoy?' linked':'')} style={{gridRow:decoy+1}}><Link2/><small>随附入口</small><strong>对方发来</strong></div>
    </div>
    <footer className="act-foot"><span role="status">{hint!==null?'旋转标记格，让线接通':status}</span>
      <Target disabled={!connected} onClick={()=>trace.status==='safe'?pass():fail()}>发起核实</Target>
    </footer>
  </div>;
}
export const ACTIVITIES={puzzle:PuzzleBoard,roles:Roundtable,privacy:PrivacyBoard,wire:WireBoard};
