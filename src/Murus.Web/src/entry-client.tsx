import '@fontsource-variable/libre-franklin';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { setRenderData, type RenderData } from './site';
import './styles.css';
async function start(){
  const root=document.getElementById('root');
  if(!root)throw new Error('Root element missing');
  const route=document.title==='Página no encontrada | Murus Studio'?'/404/':window.location.pathname;
  const prerendered=!!root.querySelector('main');
  if(prerendered&&!import.meta.env.DEV){
    const dataUrl=document.querySelector<HTMLMetaElement>('meta[name="murus-render-data"]')?.content;
    if(!dataUrl||!/^\/assets\/content-[a-f0-9]{24}\.json$/.test(dataUrl))throw Error('Missing route content');
    const response=await fetch(dataUrl,{signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('Route content unavailable');
    const data=await response.json() as RenderData;
    if(!Array.isArray(data.pages)||!data.media||typeof data.media!=='object')throw Error('Invalid route content');
    setRenderData(data);
  }
  document.documentElement.classList.add('js');
  const app=<App path={route}/>;
  if(prerendered)hydrateRoot(root,app);
  else createRoot(root).render(app);
}
start().catch(error=>{
  // Retain working static links, native horizontal scrolling and public content.
  document.documentElement.classList.remove('js');
  console.error('Murus hydration unavailable',error);
});
