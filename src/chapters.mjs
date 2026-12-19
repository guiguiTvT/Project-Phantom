import { resultNames } from './drama.mjs';

// Authored scenes need free ordering of dialogue, clues, audio and callbacks.
// Only the two decision outcomes change the path. An optional personal choice
// (for instance, who flies the last lap) affects the conversation, not the score.
export const chapter=(title,art,place,time,goal,lead,badge,lesson,beats,endings)=>
  ({title,art,place,time,goal,lead,badge,lesson,beats,endings});
export const say=(who,line,action='继续')=>({who,line,action});
export const me=line=>say('我',line);
export const turn=(line,options,tense,firm)=>({line,options,tense,firm,who:'我 · 心想'});
export const answer=(label,reply,consequence)=>({label,reply,consequence});
export const beat=(change,row)=>({...row,change});
export const callback=(choice,a,b)=>({choice,a,b});
export const tone=(who,tense,steady,firm)=>({who,tense,steady,firm});
const limit=value=>Math.min(4,Math.max(0,value));

export function playChapter(book,answers,failures){
  const frames=[],issues=[],records=[];
  let scene={place:book.place,time:book.time,art:book.art};
  let pressure=1,agency=2,outcome;
  function push(row,dp=0,di=0){
    const p=limit(pressure+dp),i=limit(agency+di);
    const delta={pressure:p-pressure,initiative:i-agency};
    pressure=p;agency=i;
    frames.push({...scene,action:'继续',id:'s'+frames.length,meters:true,pressure,agency,delta,...row});
  }
  const mood=()=>agency>=3&&pressure<=2?'firm':pressure>=3||agency<=1?'tense':'steady';
  push({kind:'cover',id:'cover',meters:false});
  function walk(sequence){
    for(let row of sequence){
      if(row.a)row=answers[row.choice-1]==='A'?row.a:row.b;
      if(row.time){scene={...scene,time:row.time,art:row.art||scene.art,place:row.place||scene.place};continue;}
      if(row.options){
        const {options,line,who}=row;
        const step=records.length;
        // The pause only breaks a deadlock when both meters are pinned.
        // A player who was rushed can still refuse, but may need help to get clear.
        const move=pressure===4&&agency===0?-1:pressure===0?1:0;
        push({choice:step+1,line,who,options:options.map(o=>o.label)},move);
        const index=['A','B'].indexOf(answers[step]);
        if(index<0)return false;
        const {label,reply,consequence:issue}=options[index];
        const personal=!options.some(o=>o.consequence);
        records.push({label,issue,personal});
        if(issue)issues.push({step,choice:step+1,action:'你选择了「'+label+'」',consequence:issue,fix:book.lesson});
        push(reply,issue?1:-1,personal?0:issue?-1:1);
        const reaction=frames.at(-1);
        reaction.mood=mood();
        const thought=row[reaction.mood];
        if(typeof thought==='string')reaction.aside='我心想　'+thought;
        continue;
      }
      if(row.steady){
        const voice=mood();
        push(say(row.who,row[voice]),voice==='tense'?1:voice==='firm'?-1:0);
        continue;
      }
      if(row.kind==='board'&&failures[row.step]){
        issues.push(failures[row.step]);
        push(row,1);
        continue;
      }
      push(row,row.change||0);
    }
    return true;
  }
  const complete=walk(book.beats);
  if(complete){
    const last=records.at(-1);
    const key=last.issue&&pressure>=3&&agency===0?'lost':
      !last.issue&&agency>=3&&pressure<=2?'clear':'close';
    outcome={key,label:resultNames[key],pressure,initiative:agency};
    walk(book.endings[key]);
    Object.assign(frames.at(-1),{last:true,meters:false,action:'收下战报'});
  }
  return {frames,records,issues,complete,outcome};
}
