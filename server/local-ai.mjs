import { existsSync, openSync, closeSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

// Optional portable Windows installation. Only invoked by the explicit local launcher.
// A separately configured Ollama or ComfyUI is always left alone.
export async function startLocalAI(home) {
  const children=[];
  async function listening(url) {
    try { await fetch(url,{signal:AbortSignal.timeout(700)}); return true; }
    catch { return false; }
  }
  function launch(name,file,args,cwd,extra={}) {
    const log=openSync(join(home,name+'.log'),'a');
    try {
      const child=spawn(file,args,{cwd,env:{...process.env,...extra},windowsHide:true,stdio:['ignore',log,log]});
      child.on('error',()=>console.warn(name+' 未启动，继续使用内置案卡。'));
      children.push(child);
    } finally { closeSync(log); }
  }
  const ollama=join(home,'ollama','ollama.exe');
  if (!process.env.OLLAMA_URL && process.env.OLLAMA_DISABLED!=='1' && existsSync(ollama)
    && !await listening('http://127.0.0.1:11434/api/tags')) {
    launch('ollama-local',ollama,['serve'],home,{
      OLLAMA_HOST:'127.0.0.1:11434',OLLAMA_NO_CLOUD:'1',OLLAMA_MODELS:join(home,'models'),
    });
  }
  const python=join(home,'comfy-venv','Scripts','python.exe');
  const comfy=join(home,'ComfyUI');
  if (!process.env.COMFYUI_URL && process.env.COMFYUI_DISABLED!=='1' && existsSync(python)
    && existsSync(join(comfy,'main.py')) && !await listening('http://127.0.0.1:8188/system_stats')) {
    launch('comfy-local',python,['main.py','--listen','127.0.0.1','--port','8188','--offline',
      '--disable-auto-launch','--disable-all-custom-nodes','--disable-metadata','--reserve-vram','6'],comfy);
  }
  const stop=()=>{ for(const child of children) if(child.exitCode===null) child.kill(); };
  process.once('exit',stop);
  process.once('SIGINT',()=>process.exit(0));
  process.once('SIGTERM',()=>process.exit(0));
}
