// Run "node export-casebook.mjs [destination.html]" to export a standalone script reader.
// All routes use the same story functions as the game, including conditional questions.
import {writeFileSync} from 'node:fs';
import {ORDER} from './src/micro.mjs';
import {CASE_BY_ID} from './src/data.mjs';
import {episodes} from './src/episodes.mjs';
import {flowAlert} from './src/chapters-gold.mjs';
import {story,recap,projects,cities,goal} from './src/landing.mjs';
import {unfold} from './src/story-core.mjs';
import {roles} from './src/story-roles.mjs';
import {notes} from './src/case-notes.mjs';

function collect(id,index){
  const abroad=id==='police', alert=id==='wh-flow';
  const book=alert?flowAlert:episodes[id];
  const scenes=[],paths=[],seen=new Map();
  function save(frame){
    const {time,who,line,aside,details,label,front,back,options,before,action,kind,gesture,choice}=frame;
    const place=abroad?(frame.art==='rainflight'?'英国 · 伦敦':frame.art==='walkout'?'上学路上':'学生公寓'):frame.place;
    const row={time,place,who,line,aside,details,label,front,back,before,action,kind,options,choice};
    if(gesture==='portfolio'){row.choice='portfolio';row.options=Object.values(projects).map(v=>v.name)}
    if(gesture==='city'){row.choice='city';row.options=Object.values(cities).map(v=>v+frame.project.work)}
    const signature=JSON.stringify(row);
    if(!seen.has(signature))seen.set(signature,scenes.push(row)-1);
    return seen.get(signature);
  }
  function walk(answers=[]){
    const picked=Object.fromEntries(answers.map((k,i)=>[i+1,k]));
    const play=abroad?{frames:story(picked)}:unfold(book,answers);
    if(play.frames.at(-1).choice){
      for(const v of ['A','B'])walk([...answers,v]);
      return;
    }
    if(abroad){
      for(const portfolio of Object.keys(projects)){
        for(const city of Object.keys(cities)){
          const a={...picked,portfolio,city};
          const track=story(a);
          const {title,facts,issues}=recap(a);
          paths.push({picked:a,frames:track.slice(1).map(save),
            reflection:[title,...facts,...issues.map(i=>i.action+'。'+i.consequence+'。'+i.fix+'。')]});
        }
      }
    }else{
      paths.push({picked,frames:play.frames.slice(1).map(save),
        reflection:[...(play.outcome?[play.outcome.label+' · 压力 '+play.outcome.pressure+'/4 · 主动权 '+play.outcome.initiative+'/4']:[]),...play.issues.map(i=>i.action+'。'+i.consequence),book.lesson]});
    }
  }
  walk();
  return {id,index:alert?'番外':String(index+1).padStart(2,'0'),title:book.title,lead:book.lead,
    goal:abroad?goal:book.goal,role:roles[id],name:alert?'贷款包装流水':CASE_BY_ID[id].name,
    ...notes[id],scenes,paths};
}
const chapters=[...ORDER,'wh-flow'].map(collect);
const data=JSON.stringify(chapters).replaceAll('<','\\u003c');
const output=process.argv[2]||'CASEBOOK.html';
writeFileSync(output,`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>反诈游戏工坊 · 案例与分场剧本</title>
<style>
*{box-sizing:border-box}body{background:#f8f6eb;color:#101d3c;font:16px/1.76 "Microsoft YaHei",system-ui,sans-serif;margin:0}
nav{background:#0d214b;color:white;display:flex;gap:18px;align-items:center;justify-content:space-between;padding:14px max(4%,calc((100% - 990px)/2));flex-wrap:wrap}
nav b{font-size:18px}select,button,input{font:inherit;color:inherit;border:2px solid #102454;padding:5px 11px;background:white;border-radius:8px;cursor:pointer}
select{max-width:90vw;background:#d1ff54;color:#0d214b;font-weight:bold;max-width:100%}
main{max-width:1040px;margin:auto;padding:0 25px 40px}header{color:white;background:#194abf;padding:32px max(4%,calc((100% - 990px)/2)) 38px;border-bottom:4px solid #0a1d45}
h1,h2,p{margin:0}h1{font-size:clamp(32px,5vw,60px);line-height:1.2;font-style:italic;margin:.3em 0}h1 span,header b{color:#d1ff54}
header p{max-width:43em;font-size:17px}section{display:grid;grid-template-columns:1fr 1fr;gap:30px;border-bottom:2px solid #101d3c;padding:26px 0}
h2{font-size:22px}a{color:#134ac5;font-weight:700;margin-right:16px}small{font-size:14px;color:#000}
h3{display:flex;align-items:center;gap:10px;font-size:17px;margin:28px 0 16px}
h3 b{color:white;background:#1a4abd;padding:0 10px;transform:skew(-7deg)}h3:after{content:"";flex:1;border-bottom:2px dashed #99a4be}
article{display:grid;grid-template-columns:34px 175px 1fr;border-bottom:1px solid #d8d6c9;gap:12px;padding:13px 0;break-inside:avoid}
article>b{color:#1849b9}em{display:block;color:#000;font-size:15px;font-style:normal}aside{background:#e3edff;border-left:4px solid #2351b0;padding:7px 14px;margin:.35em 0}
.controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between;margin:26px 0 10px}
.branch{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}button{font-size:15px;font-weight:700;text-align:left}
button[aria-pressed=true]{background:#ceff56;box-shadow:2px 3px #111f3e}
footer{margin-top:26px;border:2px solid #0f1d40;border-radius:14px;background:#fff;box-shadow:4px 5px #0f1d40;padding:20px}footer p{margin-top:10px}
@media(max-width:720px){nav{gap:7px}main{padding:0 5% 38px}section{grid-template-columns:1fr;gap:15px}article{grid-template-columns:22px 1fr;gap:4px 10px}article div{grid-column:2}}
@media print{nav,.controls button{display:none}article{padding:6px 0}header,header b,h1 span,h3 b{color:black;background:none}h3{break-after:avoid}}
</style>
<nav><b>反诈游戏工坊　/　案例与分场剧本</b><select aria-label="选择一关" id="pick"></select></nav>
<header id="intro"></header><main>
<section><div><h2>公开案例</h2><p id="fact"></p><div id="refs"></div></div><div><h2>改编思路</h2><p id="adapt"></p><small>人物、对话、道具及具体选择为创作内容，原案细节以链接中的报道为准。</small></div></section>
<div class="controls"><h2>分场剧本</h2><button onclick="print()">打印当前路线</button></div>
<p>点选台词可替换后续剧情。蓝底标出玩家可操作的物件，结尾附本次选择对应的复盘。</p>
<div id="script"></div><footer id="feedback"></footer>
</main>
<script>
const chapters=${data};
const $=id=>document.getElementById(id);
const html=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let book,route;
for(const c of chapters)$('pick').add(new Option(c.index+'　'+c.title+'　·　'+c.name,c.id));
$('pick').onchange=()=>{location.hash=$('pick').value};
function show(){
  book=chapters.find(c=>c.id===location.hash.slice(1))||chapters[0];
  $('pick').value=book.id;
  $('intro').innerHTML='<b>'+html(book.role)+'　/　'+html(book.goal)+'</b><h1><span>'+book.index+'　</span>'+html(book.title)+'</h1><p>'+html(book.lead)+'</p>';
  $('fact').textContent=book.fact;
  $('adapt').textContent=book.adapt;
  $('refs').replaceChildren(...[...book.refs,...(book.report?[book.report]:[])].map(({url,label})=>{
    const a=document.createElement('a');a.href=url;a.textContent=label+' ↗';a.target='_blank';a.rel='noreferrer';return a;
  }));
  route=book.paths[0];
  draw();window.scrollTo(0,0);
}
const values=key=>key==='portfolio'?['fox','street']:key==='city'?['shanghai','london']:['A','B'];
function draw(){
  let previous='';
  $('script').innerHTML=route.frames.map((v,i)=>{
    const s=book.scenes[v],tag=s.time+'　'+s.place;
    let scene=tag===previous?'':'<h3><b>'+html(s.time)+'</b>'+html(s.place)+'</h3>';
    previous=tag;
    let body=s.before?'<p>'+html(s.before)+'</p>':'';
    if(s.label)body+='<aside>'+html(s.label)+'　·　'+html(s.front)+'<br><b>'+html(s.action)+'</b>　→　'+html(s.back)+(s.details||[]).map(([k,v])=>'<br>'+html(k)+'　'+html(v)).join('')+'</aside>';
    if(s.kind==='race')body+='<aside>操控飞行器完成比赛，也可以切换到自动驾驶。</aside>';
    if(s.line)body+='<p>'+html(s.line)+'</p>';
    if(s.aside)body+='<em>'+html(s.aside)+'</em>';
    if(s.options){
      body+='<div class="branch" id="choice-'+s.choice+'">'+s.options.map((word,j)=>{
        const val=values(s.choice)[j];
        return '<button data-key="'+s.choice+'" data-val="'+val+'" aria-pressed="'+(route.picked[s.choice]===val)+'">'+(j?'B　':'A　')+html(word)+'</button>';
      }).join('')+'</div>';
    }else if(!s.label&&s.action&&s.action!=='继续') body+='<em>操作　'+html(s.action)+'</em>';
    return scene+'<article><small>'+String(i+1).padStart(2,'0')+'</small><b>'+html(s.who||'场景互动')+'</b><div>'+body+'</div></article>';
  }).join('');
  $('feedback').innerHTML='<h2>结局复盘</h2>'+route.reflection.map(t=>'<p>'+html(t)+'</p>').join('');
}
$('script').onclick=event=>{
  const b=event.target.closest('button[data-val]');if(!b)return;
  const {key,val}=b.dataset;
  const before=b.getBoundingClientRect().top;
  const prefix={[key]:val};
  for(const n of route.frames){
    const k=book.scenes[n].choice;if(!k)continue;
    if(String(k)===key)break;
    prefix[k]=route.picked[k];
  }
  route=book.paths.find(r=>Object.entries(prefix).every(([k,v])=>r.picked[k]===v));
  draw();
  const btn=$('choice-'+key).querySelector('button[aria-pressed=true]');
  btn.focus({preventScroll:true});window.scrollBy(0,btn.getBoundingClientRect().top-before);
};
window.onhashchange=show;show();
</script></html>`,'utf8');
console.log('剧本已导出',chapters.length,output);
