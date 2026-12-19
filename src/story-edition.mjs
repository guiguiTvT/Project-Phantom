import { compileDrama } from './drama.mjs';
import { episodes } from './episodes.mjs';
import { ask, board, item, story, echo } from './story-core.mjs';
import { flowAlert } from './chapters-gold.mjs';

// Keep authored copy, illustrations, edited rounds and selected mechanics.
// Their scenes are playable inside the same dialogue and debrief flow.
function workshopBook(game,base){
  const {scene:s,config,rounds,template}=game;
  const source=config.story||{};
  const intro=rounds[0].context;
  const activity=i=>[
    ...(i?[[config.edits[i]?'现场':'我',rounds[i].context]]:[]),
    board(i,rounds[i].action),
    ['我',rounds[i].action==='verify'?s.result:rounds[i].success],
  ];
  return story(config.title||base.title,base.beats?base.art:'dorm',source.venue||base.place,base.time,
    '弄清这条消息的来意',intro,template.name,source.mistake||game.case.steps.join('。'),
    [s.sender,s.line],
    ask('这件事和我有关。我想先弄清楚……',
      ['对方是怎么知道的？',['我','我翻到这段对话的第一条，记下了对方的称呼。']],
      ['如果我没有马上回复呢？',['我','我按灭手机，又把它翻了回来。']]),
    [s.sender,s.followUp],
    item('paper',s.sender,s.object,s.request,'展开来件','我把刚才提到的那份东西找了出来。'),
    ...activity(0),
    ask('接下来的事，我想怎么处理？',
      ['带一个人一起看。',['朋友','我在。你慢慢说，刚才是什么情况？']],
      ['自己把顺序理一遍。',['我','我打开备忘录，把前后两条消息放在一起。']]),
    ...activity(1),...activity(2),
    echo(2,['我','有人陪我把这件事捋清楚，终于能放下手机了。'],['我','我把这页记录存好，起身活动了一下肩膀。']));
}

export function storyEdition(current,route,authored){
  if(!current)return current;
  if(current.config.story?.drama){
    const book=compileDrama(current.config.story.drama,current.config);
    return {...current,edition:'workshop',book,name:book.title};
  }
  const base=episodes[current.case.id];
  const preview=route.query.get('from')==='templates'||current.edition==='demo';
  const custom=authored||current.edition==='workshop'||(!current.alert&&(current.config.story||current.config.title||
    Object.keys(current.config.edits).length||Object.keys(current.config.variants).length));
  if(custom)return {...current,edition:'workshop',book:workshopBook(current,base)};
  const episode=current.alert==='wh-flow'?flowAlert:base;
  if(!episode.beats&&preview)return {...current,edition:'demo',book:workshopBook(current,episode)};
  // A template demo adds its chosen activity to the case, without replacing its story.
  const demo=preview||(!current.alert&&current.template.id!==(episode.format||'clues'));
  if(demo&&episode.beats) {
    const beats=episode.beats.slice();
    // Place the activity just as the relevant document or request appears.
    const trigger={clues:'cut',chat:'cut',evidence:'match',transfer:'screen',puzzle:'paper',
      roles:'match',privacy:'match',wire:'素材库'};
    const cue=trigger[current.template.id];
    const position=beats.findIndex(b=>b.kind===cue||b.art===cue||b.label?.startsWith(cue)||b.a?.kind===cue);
    beats.splice(position<0?Math.floor(beats.length/2):position+1,0,board(0,current.template.id));
    return {...current,edition:'demo',book:{...episode,beats}};
  }
  return {...current,episode,book:episode.beats?episode:null,name:episode.title,template:{...current.template,name:episode.label},
    case:{...current.case,steps:episode.steps||current.case.steps,flags:episode.flags||current.case.flags},
    rounds:current.rounds.map((round,index)=>({...round,context:index?round.context:episode.lead,instruction:episode.flow[index]}))};
}
