import { CASE_BY_ID, SCENE_BY_ID } from './data.mjs';
import { analyzeInput } from './engine.mjs';
import { findTemplate, normalFormat } from './micro.mjs';
import { workshopAudience } from './workshop-topic.mjs';

// Explicit choices are separate from suggestions. Replacing or clearing a
// reference never changes the user's words or silently selects a mechanic.
export function initialWorkshop(route, draft) {
  if (draft) {
    const {caseId,templateId,sceneId,audience,duration,modeId}=draft.config;
    return {prompt:'',caseId,templateId:normalFormat(templateId),sceneId,audience,duration,modeId};
  }
  const scene=SCENE_BY_ID[route.get('scene')];
  const template=findTemplate(route.get('template'));
  return {prompt:'',caseId:CASE_BY_ID[route.get('case')]?.id || '',
    templateId:template ? normalFormat(template.id) : '',
    ...(scene && {sceneId:scene.id,...(scene.id==='class'&&{modeId:'present'})})};
}

export function workshopRequest(form) {
  const card=CASE_BY_ID[form.caseId];
  const text=form.prompt.trim() || (card ? card.name+'。'+card.hook : '');
  const inferred=analyzeInput(text,form.sceneId);
  const sceneId=form.sceneId || inferred.sceneId;
  return {text:form.prompt.trim(),...(card && {caseId:card.id}),...(form.templateId && {templateId:form.templateId}),
    sceneId, audience:form.audience || workshopAudience(text,inferred.audience),
    duration:form.duration || inferred.duration,modeId:form.modeId || inferred.modeId};
}

export function generationPlan(request, previous, config) {
  if (!previous || !config?.story?.drama ||
      ['text','caseId','audience'].some(key=>request[key]!==previous[key])) {
    return {kind:'new',body:request};
  }
  if (['templateId','sceneId','modeId','duration'].every(key=>request[key]===previous[key]))
    return {kind:'play'};
  const {sceneId,modeId,duration}=request;
  const templateId=request.templateId===previous.templateId ? config.templateId : request.templateId;
  return {kind:'reuse',body:{reuse:config,templateId,sceneId,modeId,duration}};
}

export function timeText(seconds) {
  if (seconds<60) return seconds+' 秒';
  return Math.floor(seconds/60)+' 分'+(seconds%60 ? ' '+seconds%60+' 秒' : '钟');
}
