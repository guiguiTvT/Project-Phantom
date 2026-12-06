import { createDirector, configHash } from './director.mjs';
import { createAlerts } from './alerts.mjs';
import { createArt } from './illustrate.mjs';

export function createStudio(store,directory,options={}) {
  const env=options.env || process.env;
  const art=createArt(store,directory,options);
  const director=createDirector(store,art,options);
  const alerts=createAlerts(store,director,options);
  const generated=store.state.generated ??= {};
  async function generate(input) {
    const result=await director.generate(input);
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
