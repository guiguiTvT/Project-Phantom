// Offline editorial workflow. Run explicitly from the project directory.
// node server/editor.mjs draft brief.json draft.json
// node server/editor.mjs stage approved.json proposed-chapter.json
// Outputs are proposals only. No production chapter or game is ever overwritten.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { AUDIENCES, CASE_BY_ID } from '../src/data.mjs';
import { defaultFormat } from '../src/micro.mjs';
import { validatePublicText } from '../src/engine.mjs';
import { draftSchema, stagingSchema, readSchema, orderActs, orderNodes } from '../src/drama.mjs';
import { generatePhase, modelChat, checkDraft, verifyPaths } from './screenwriter.mjs';

export const briefKeys=['教学目标','事实边界','人物关系','心理诱因','日常','入局','建立信任','条件变化','关键选择','核实渠道','识破','止损','受损与补救'];

export async function editChapter(action,data,chat){
  const {caseId,audience}=data;
  if(!Object.hasOwn(CASE_BY_ID,caseId)||!AUDIENCES.includes(audience))throw Error('请核对案卡编号和受众');
  const templateId=defaultFormat(caseId);
  const schema=draftSchema([caseId],[templateId],[audience]);
  if(action==='draft'){
    const outline={};
    for(const key of briefKeys){
      const text=data.outline?.[key];
      if(typeof text!=='string'||!text.trim())throw Error('人工大纲缺少'+key);
      outline[key]=validatePublicText(text.trim(),300);
    }
    const draft=await generatePhase(chat,{caseId,audience,templateId,人工大纲:outline},schema,true);
    return {...draft,approved:false};
  }
  if(action!=='stage'||data.approved!==true)throw Error('请先审定剧本及分支，再把 approved 设为 true');
  const {approved,...draft}=data;
  const checked=readSchema(schema,draft,validatePublicText);
  checkDraft(checked);
  const directions=await generatePhase(chat,checked,stagingSchema,true);
  const drama={script:orderActs(checked.script),direction:orderNodes(directions)};
  verifyPaths(drama);
  return {caseId,templateId,audience,drama};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [action,input,output]=process.argv.slice(2);
  if(!input||!output)throw Error('node server/editor.mjs draft|stage 输入.json 输出.json');
  const chat=modelChat({
    base:(process.env.OLLAMA_URL||'http://127.0.0.1:11434').replace(/\/$/,''),
    model:process.env.OLLAMA_MODEL||'qwen3:8b',
  });
  const data=JSON.parse((await readFile(input,'utf8')).replace(/^\uFEFF/,''));
  const result=await editChapter(action,data,chat);
  await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}
