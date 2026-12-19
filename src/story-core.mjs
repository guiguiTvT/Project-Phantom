import { playChapter } from './chapters.mjs';
import { playDrama } from './drama.mjs';

// A script is a sequence of dialogue tuples and visible actions. A branch can
// contain several scenes, a change of place or a delayed callback to an earlier line.
export function story(title,art,place,time,goal,lead,badge,lesson,...beats) {
  return {title,art,place,time,goal,lead,badge,lesson,beats};
}
export const at=(time,art,place)=>({time,art,place});
export const item=(kind,label,front,back,action,line,who='我')=>({
  kind,label,front,back,action,who,
  // A pair delays the discovery until the player has actually opened the prop.
  ...(Array.isArray(line)?{before:line[0],line:line[1]}:{line}),
});
export const ask=(line,a,b,who='我 · 心想')=>({line,who,options:[a,b]});
export const risk=(label,consequence,...beats)=>({label,consequence,beats});
export const echo=(turn,a,b)=>({turn,a,b});
export const board=(step,action)=>({kind:'board',step,action});
const limit=v=>Math.min(4,Math.max(0,v));
const normalize=v=>Array.isArray(v)?{label:v[0],beats:v.slice(1)}:v;

// Materialize only the chosen path. Changing branches on replay cannot carry
// over evidence, a risk, or a choice from an earlier run.
export function unfold(book,answers=[],failures=[]) {
  if(book.endings)return playChapter(book,answers,failures);
  if(book.script)return playDrama(book,answers);
  let state={time:book.time,art:book.art,place:book.place,agency:2,pressure:1,meters:false};
  const frames=[],issues=[],records=[];
  const push=frame=>frames.push({...state,id:'s'+frames.length,action:'继续',...frame});
  push({kind:'cover',id:'cover'});
  function walk(sequence){
    for(let beat of sequence){
      if(beat.turn)beat=answers[beat.turn-1]==='A'?beat.a:beat.b;
      if(Array.isArray(beat)){
        const [who,line,action='继续']=beat;
        push({who,line,action});
      } else if(beat.time){
        state={...state,time:beat.time,art:beat.art||state.art,place:beat.place||state.place};
      } else if(beat.options){
        const index=records.length;
        const paths=beat.options.map(normalize);
        state.meters=true;
        state.pressure=limit(state.pressure+1);
        push({who:beat.who,line:beat.line,choice:index+1,options:paths.map(p=>p.label)});
        const answer=answers[index];
        if(!['A','B'].includes(answer))return false;
        const picked=paths[answer==='A'?0:1];
        const issue=picked.consequence;
        records.push({label:picked.label,issue});
        if(issue)issues.push({step:index,choice:index+1,action:'你选择了「'+picked.label+'」',consequence:issue,fix:book.lesson});
        state.pressure=limit(state.pressure+(issue?1:-1));
        state.agency=limit(state.agency+(issue?-1:1));
        if(!walk(picked.beats))return false;
      } else {
        if(beat.kind==='board'&&failures[beat.step]) {
          issues.push(failures[beat.step]);
          state.pressure=limit(state.pressure+1);
        }
        push(beat);
      }
    }
    return true;
  }
  const complete=walk(book.beats);
  if(complete){
    const last=frames.at(-1);
    last.meters=false;
    last.action='结束故事';
    last.last=true;
  }
  return {frames,records,issues,complete};
}
