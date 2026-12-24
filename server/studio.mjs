import { createDirector, configHash } from './director.mjs';
import { createAlerts } from './alerts.mjs';
import { createArt } from './illustrate.mjs';
import { cleanConfig, openScene } from '../src/engine.mjs';
import { FORMATS } from '../src/micro.mjs';
import { planShots } from './screenwriter.mjs';

export function createStudio(store,directory,options={}) {
  const env=options.env || process.env;
  const art=createArt(store,directory,options);
  const director=createDirector(store,art,options);
  const alerts=createAlerts(store,director,options);
  const generated=store.state.generated ??= {};
  async function generate(input,signal) {
    let result;
    if (input?.reuse) {
      // Only presentation options may change on an existing game. Reusing a
      // local, unverified draft must never grant it automatic publication.
      const prior=cleanConfig(input.reuse);
      if (!prior.story?.drama) throw new Error('请选择已生成的游戏。');
      const preferred=FORMATS.find(f=>f.id===input.templateId)?.id;
      const templateId=preferred || planShots(prior.caseId,prior.story.drama.script).templateId;
      const config=cleanConfig({...prior,templateId,sceneId:input.sceneId ?? prior.sceneId,
        duration:input.duration ?? prior.duration,modeId:input.modeId ?? prior.modeId});
      openScene(config);
      result={config,origin:'draft'};
      if (!generated[configHash(prior)]) return result;
    } else result=await director.generate(input,false,signal);
    if (result.config.story) {
      const key=configHash(result.config);
      generated[key]=Date.now();
      for (const stale of Object.keys(generated).slice(0,-500)) delete generated[stale];
      store.save();
    }
    return result;
  }
  function background() {
    const later = work => void work().catch(()=>{});
    const refresh = () => later(alerts.refresh);
    if (env.OLLAMA_DISABLED!=='1') {
      later(director.warm);
      for (const delay of [6000,20000]) setTimeout(()=>{ if(!director.info.online) later(director.warm); },delay).unref();
      setInterval(()=>{ if(!director.info.online) later(director.warm); },60000).unref();
    }
    if (env.FRAUD_FEED_DISABLED!=='1') {
      const interval=Math.min(1440,Math.max(10,Number(env.FRAUD_FEED_MINUTES)||30))*60000;
      if (!store.state.feed.checkedAt || Date.now()-Date.parse(store.state.feed.checkedAt)>=interval) refresh();
      setInterval(refresh,interval).unref();
    }
    setInterval(()=>later(art.tick),4000).unref();
  }
  return { generate,alerts,art,background,
    trusted:config=>!!generated[configHash(config)],
    status:()=>({feed:alerts.status(),model:director.info,art:{...art.info,queued:art.count()}}) };
}
