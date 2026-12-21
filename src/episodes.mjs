import { chapters } from './stories.mjs';
import { generator } from './activities.mjs';

// Chapter titles intentionally describe the setting. The case name is revealed at debrief.
export const episodes = {
  police: {
    title:'落地之后', label:'异国来电', art:'td-rainflight', place:'英国 · 学生公寓', time:'16:40', format:'transfer',
    friend:'小满', role:'室友', badge:'第一张画',
    lead:'第一次到英国交换，明早八点半要和室友小满出门。刚把画本摊开，一通自称移民局的电话打了进来。',
    flags:['“移民局”主动把电话转接给“浦东公安”','来电显示与官网上的号码相同','对方要求独处、开视频、向个人账户汇款'],
    flow:['在英国安顿下来，接一通自称移民局的来电','查找“王警官”的公开资料，弄清他为什么要我回国','和身边的人一起弄清电话背后的真相'],
    steps:['公开报道人人都能搜到，来电显示也可以伪造','挂断可疑来电，自己查找官方联系方式并主动拨出','不向陌生账户转账，及时和身边信任的人商量'],
  },
  ...chapters,
};

export function shuffle(list, random) {
  const out = [...list];
  for (let i=out.length-1; i>0; i--) {
    const j=random(i+1);
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
export const glyphs=['星','月','闪电','火焰','水晶'];
export const rewards=['耳机','相机','星灯'];
export const same=(a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);
export const flip=(n)=>n%10*10+Math.floor(n/10);
const seat=r=>{
  const a=r(8)+1,b=r(9)+1;
  return a*10+(b===a?a+1:b);
};

export function dialAngles(key) {
  // All three rings start out of alignment, including relative to one another.
  return shuffle([1,2,3,4,5],generator('reveal'+key)).slice(0,3);
}

export function makeFlight(key) {
  const random=generator('race'+key);
  const pilot=seat(random), mate=seat(random)+100;
  const emblems=shuffle([0,1,2,3,4],random);
  let lane=1;
  const waves=Array.from({length:14},(_,i)=>{
    const free=shuffle([0,1,2].filter(n=>n!==lane),random);
    lane=free[0];
    const symbol=i%2===0 ? emblems[(i/2)%5] : null;
    const blocks=[0,1,2].filter(n=>n!==lane);
    if(symbol!==null && i<10) blocks.splice(random(2),1);
    return {lane, symbol, blocks, at:2200+1350*i-18*i*i};
  });
  const alias=100+flip(mate-100);
  const lines=shuffle([
    {name:'我',id:pilot, scope:'涂装入库',mine:true},
    {name:'阿澈',id:mate, scope:'涂装入库',mine:true},
    {name:'阿澈',id:alias, scope:'涂装入库',mine:false},
    {name:'我',id:pilot, scope:'设备登录',mine:false},
    {name:'阿澈',id:mate, scope:'账号托管',mine:false},
  ],random);
  const outlets=shuffle([0,1,2,3,4],random);
  // No switch faces its own socket. A straight-through row would give the route away.
  const fixed=outlets.flatMap((n,i)=>n===i?[i]:[]);
  while(fixed.length>1) {
    const a=fixed.pop(),b=fixed.pop();
    [outlets[a],outlets[b]]=[outlets[b],outlets[a]];
  }
  if(fixed.length) {
    const a=fixed[0],b=(a+2)%5;
    [outlets[a],outlets[b]]=[outlets[b],outlets[a]];
  }
  return {pilot,mate,alias,waves,lines,outlets,keys:shuffle(emblems,random)};
}

export function flyThrough(stats,wave,lane) {
  const hit=wave.blocks.includes(lane);
  const collect=wave.lane===lane && wave.symbol!==null && !stats.tokens.includes(wave.symbol) && stats.tokens.length<3;
  return {
    hull:stats.hull-Number(hit),tokens:collect ? [...stats.tokens,wave.symbol] : stats.tokens,
    combo:hit?0:stats.combo+1,hit,collect,
  };
}
export function checkLines(data,cut) {
  const live=data.lines.filter((_,i)=>!cut.includes(i));
  if(live.some(row=>row.scope!=='涂装入库')) return 'login';
  if(live.some(row=>!row.mine)) return 'copy';
  return live.length===2 ? 'ok':'missing';
}

export function makeFair(key) {
  const r=generator('fair'+key);
  const booth=seat(r);
  const badges=shuffle([0,1,2,3,4],r).slice(0,3);
  const [a,b,c]=badges;
  const gift=r(3);
  const other=[...Array(3).keys()].filter(n=>n!==gift);
  const ticket=String(1300+r(8500));
  const deposit=10*(1+r(3));
  const agent=flip(booth);
  const schedule=shuffle([
    {badges,booth,gift},
    {badges:[b,a,c],booth:agent,gift:other[0]},
    {badges:[a,c,b],booth:booth%10*10+(Math.floor(booth/10)%9+1),gift:other[1]},
  ],r);
  const misprint=ticket.slice(0,-1)+(Number(ticket.at(-1))+1)%10;
  const claims=shuffle([
    {title:'实物签收',booth,ticket,item:rewards[gift],from:'窗口',to:'我',valid:true},
    {title:'手环退押',booth,ticket,item:'¥'+deposit,from:'窗口',to:'我',valid:true},
    {title:'退税核验',booth,ticket,item:'¥'+deposit,from:'我',to:'专员',issue:'fee'},
    {title:'手环退押',booth,ticket:misprint,item:'¥'+deposit,from:'窗口',to:'我',issue:'serial'},
    {title:'奖品折现',booth:agent,ticket,item:'¥'+(deposit*10),from:'专员',to:'我',issue:'window'},
    {title:'押金冲正',booth,ticket,item:'¥'+deposit,from:'我',to:'窗口',issue:'fee'},
  ],r);
  // The handles of the prize drum do not indicate which ticket was drawn.
  const numbers=new Set(schedule.map(row=>row.booth));
  while(numbers.size<8)numbers.add(seat(r));
  const drum=shuffle([...numbers],r);
  if(drum[0]===booth) drum.push(drum.shift());
  return {booth,agent,badges,gift,other,schedule,ticket,deposit,claims,drum};
}

export function checkClaims(data,stamps) {
  const flagged=data.claims.filter((c,i)=>!!c.valid!==stamps[i]);
  return ['fee','window','serial'].find(issue=>flagged.some(row=>row.issue===issue)) || (flagged.length?'lost':'ok');
}

const outcomes={
  proxy:['私信代领接入了另一台设备。','你把外观领取权和账号登录一起交了出去。','回到游戏内的机库核对赛果。'],
  code:['领奖记录没有匹配上这场比赛。','其他场次的凭证也可以出现在私信里。','用自己的参赛证和冲线记录核对。'],
  login:['异地设备取得了账号权限。','外观入库和允许他人登录是两种不同的授权。','撤掉登录和托管，只保留两位队员的涂装。'],
  copy:['涂装发给了同名玩家。','有人复制了队友的昵称。','当面核实队友编号，再放行对应的投递。'],
  missing:['有队员没拿到涂装。','正常的入库授权也被切断了。','核对两位队员的编号和每条线路的用途。'],
  ticket:['奖券与窗口登记不符。','相同图案的排列不同，奖项也会改变。','凭手中票根，在现场公示里查兑奖窗口。'],
  express:['你向代办人签出了奖券。','代办人用同一票号承诺了额外的现金。','以活动现场的公示和票根为准。'],
  fee:['你在退款时签了一笔支出。','所谓核验款从你的账户转出，押金没有退回。','核对箭头两端，不为领奖或退税预付款。'],
  window:['你签了其他窗口的折现单。','票号被照抄，承诺折现的窗口不符。','回到现场公告核对奖项和窗口。'],
  serial:['别人的退押单混进来了。','窗口和金额吻合，票号却属于另一人。','逐位核对票号，不能只看金额。'],
  lost:['你作废了本人的有效凭证。','兑奖或退押没有完成。','留下与公示和票根一致的实物单与退押单。'],
};
export function incident(kind,step) {
  const [action,consequence,fix]=outcomes[kind];
  return {kind,action,consequence,fix,step};
}

export const titleFor=id=>episodes[id].title;

export function inquiryFor(scene,key) {
  const random=generator('desk'+key);
  const codes=shuffle([0,1,2,3,4],random);
  const [a,b,c]=codes;
  const records=shuffle([
    {source:scene.channel,tag:'原有记录',icons:[a,b,c],original:true},
    {source:scene.sender,tag:'本次来件',icons:[b,a,c]},
    {source:scene.channel,tag:'消息转发',icons:[a,c,b]},
    {source:scene.sender,tag:'随附名片',icons:[c,b,a]},
  ],random);
  return {records,codes};
}
