// One deterministic layout per run. A retry keeps the same puzzle, a replay deals a fresh one.
export function generator(key) {
  let state=2166136261;
  for (const ch of String(key)) state=Math.imul(state^ch.charCodeAt(0),16777619);
  return n=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state/4294967296*n);
  };
}
function shuffle(values,random) {
  const list=[...values];
  for (let i=list.length-1;i>0;i--) {
    const j=random(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
export function puzzleFor(level,key) {
  const cols=level>0 ? 3 : 2, rows=level>2 ? 3 : 2;
  const random=generator(key);
  const order=Array.from({length:cols*rows},(_,i)=>i);
  // A single cycle prevents initially solved tiles and guarantees a short solution.
  for (let i=order.length-1;i>0;i--) {
    const j=random(i);
    [order[i],order[j]]=[order[j],order[i]];
  }
  return {cols,rows,order};
}
export function swapTiles(order,from,to,lockPlaced=true) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from===to || order[from]==null || order[to]==null ||
      (lockPlaced && (order[from]===from || order[to]===to))) return order;
  const next=order.slice();
  [next[from],next[to]]=[order[to],order[from]];
  return next;
}

export function statements(scene,key) {
  const entries=scene.statements || [
    {id:'identity', speaker:'群管理员', claim:'从哪核实「'+scene.sender+'」的身份？', record:scene.channel, tip:'核查身份要找原来的联系人或机构。'},
    {id:'event', speaker:'消息接收人', claim:'「'+scene.object+'」属实吗？', record:scene.result, tip:'具体事项要看独立查询的结果。'},
    {id:'process', speaker:'转发人', claim:'对方要求「'+scene.request+'」，正常流程呢？', record:scene.baseline, tip:'对方的要求要与正规的办理流程比较。'},
  ];
  const random=generator(key);
  const left=shuffle(entries,random);
  let right=shuffle(entries,random);
  if (right.every((row,i)=>left[i]===row)) right=[...right.slice(1),right[0]];
  return {left,right};
}
export function tieEnds(links,from,to) {
  const next=links.map(id=>id===to?null:id);
  next[from]=to;
  return next;
}
export function unmatchedLine({left,right},links) {
  return left.findIndex((row,i)=>row.id!==right[links[i]]?.id);
}

export function privacySheet(scene,level,key) {
  const random=generator(key);
  const code=String(100000+random(900000));
  const identities=[
    ['联系手机','1XX 7352 60XX','phone'],['家庭住址','星湾小区 6 栋 302','home'],
    ['登录验证码',code.slice(0,3)+' '+code.slice(3),'key'],['支付口令','雾岛 · '+code.slice(-4),'key'],
    ['证件号码','示例证件 4X'+code,'id'],['银行卡号','演示卡 62XX '+code,'card'],
  ];
  const basic=[['收件时间','今天 15:42','clock'],['收到的内容',scene.object,'message'],['对方要求',scene.request,'flag']];
  const subject=scene.request+' '+scene.object;
  const relevant=/验证码|口令|登录/.test(subject)?2:/通讯录|电话/.test(subject)?0:
    /补助|缴费|收款|转账|贷款|垫款/.test(subject)?5:/征信|身份|实名/.test(subject)?4:random(identities.length);
  const sensitive=[identities[relevant],...shuffle(identities.filter((_,i)=>i!==relevant),random).slice(0,level===0?1:2)];
  if (level===0) basic.push(['记录类型','聊天截图','file']);
  return shuffle([...sensitive,...basic].map(([label,value,icon],i)=>({label,value,icon,secret:i<sensitive.length})),random);
}
export function inspectCopy(sheet,covered) {
  return {leaks:sheet.filter((f,i)=>f.secret&&!covered.includes(i)),lost:sheet.filter((f,i)=>!f.secret&&covered.includes(i))};
}

// Each tile has two ports. The last column can lead to either the original contact
// or the supplied callback, so the player must check the endpoint before dialing.
export const N=1,E=2,S=4,W=8;
export const turnTile=mask=>((mask<<1)&15)|(mask>>3);
export function wireFor(level,key) {
  const random=generator(key);
  const cols=level>0?4:3, rows=3;
  const target=random(2)*2, decoy=2-target;
  const source=random(rows);
  const lanes=[source];
  for (let col=1;col<cols-1;col++) {
    const last=lanes.at(-1);
    const choices=[0,2].filter(row=>row!==last);
    lanes.push(choices[random(choices.length)]);
  }
  lanes.push(1,target);
  const solution=Array.from({length:cols*rows},()=>[N|S,E|W,W|N,S|E][random(4)]);
  const path=[];
  for(let col=0;col<cols;col++) {
    let y=lanes[col];
    const end=lanes[col+1], step=Math.sign(end-y);
    for(;;y+=step) {
      const entry=y===lanes[col]?W:step>0?N:S;
      const exit=y===end?E:step>0?S:N;
      const cell=y*cols+col;
      path.push(cell);
      solution[cell]=entry|exit;
      if (y===end) break;
    }
  }
  solution[decoy*cols+cols-1]=(decoy===0?S:N)|E;
  const tiles=solution.map((piece,i)=>{
    let n=random(4);
    if(i===path[0]) n=1;
    if(i===path.at(-2)) n=2;
    for(let k=0;k<n;k++) piece=turnTile(piece);
    return piece;
  });
  return {cols,rows,tiles,source,target,decoy,path,solution};
}
export function traceWire(board,tiles) {
  const {cols,rows,source,target,decoy}=board;
  let x=0,y=source,entry=W;
  const live=[];
  while(x>=0 && x<cols && y>=0 && y<rows) {
    const i=y*cols+x;
    if (!(tiles[i]&entry) || live.includes(i)) break;
    live.push(i);
    const next=tiles[i]^entry;
    if(next===E) { x++;entry=W; } else if(next===W) { x--;entry=E; }
    else if(next===N) { y--;entry=S; } else { y++;entry=N; }
  }
  const exit=x===cols?y:null;
  return {live,exit,status:exit===target?'safe':exit===decoy?'decoy':'open'};
}
