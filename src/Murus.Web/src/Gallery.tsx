import { categories, projects, sourcePage, normalizeText, type Block } from './site';
import { ResponsiveImage } from './ResponsiveImage';

type Group={name:string;blocks:Block[];projects:{name:string;blocks:Block[]}[]};
const clean=(text:string)=>normalizeText(text).replace(/[^a-z0-9]+/g,' ').trim();
function categoryName(text:string){
  const c=clean(text);
  return categories.find(name=>clean(name)===c);
}
function projectName(text:string,category:string){
  const t=clean(text);
  if(!t)return undefined;
  return projects[category]?.find(p=>{
    const name=clean(p);
    return t===name||t===name+' anteproyecto'||t.replace('bici estacionamiento','biciestacionamiento')===name.replace('bici estacionamiento','biciestacionamiento');
  });
}
function groupGallery(blocks:Block[]){
  const groups:Group[]=categories.map(name=>({name,blocks:[],projects:[]}));
  let active:Group|undefined,current:Group['projects'][number]|undefined;
  for(const b of blocks){
    const text=b.text?.trim()??'';
    const isHeading=/^h[1-6]$/.test(b.kind);
    const category=categoryName(text)||(b.kind==='image'?categoryName(b.heading??''):undefined);
    if(category){
      const next=groups.find(g=>g.name===category)!;
      if(next!==active){active=next;current=undefined;}
      if(text&&categoryName(text))continue;
    }
    if(!active)continue;
    if(isHeading&&/^(encuentranos|filosofia|contacto)$/.test(clean(text)))break;
    const project=projectName(text,active.name);
    if(project){current=active.projects.find(p=>p.name===project)??{name:project,blocks:[]};if(!active.projects.includes(current))active.projects.push(current);continue;}
    if(b.kind==='image'&&b.local){(current?.blocks??active.blocks).push(b);continue;}
    if(text&&text!=='Nuestros Proyectos'&&(/^(p|li|h[3-6])$/.test(b.kind))) (current?.blocks??active.blocks).push(b);
  }
  return groups;
}
function Blocks({blocks}:{blocks:Block[]}){
  // Preserve image order and interleaved editorial text; no invented captions.
  const result:React.ReactNode[]=[];
  let images:Block[]=[];
  function flush(){
    if(!images.length)return;
    const run=images;images=[];
    result.push(<div className="gallery-grid" key={'images-'+result.length}>{run.map((b,i)=><figure key={b.local+'-'+i}><ResponsiveImage block={b}/></figure>)}</div>);
  }
  for(const b of blocks){
    if(b.kind==='image'&&b.local){images.push(b);continue;}
    flush();
    if(b.text)result.push(/^h[3-6]$/.test(b.kind)?<h5 key={result.length}>{b.text}</h5>:<p key={result.length}>{b.text}</p>);
  }
  flush();return <>{result}</>;
}
export function Gallery(){
  const source=sourcePage('/galeria/')?.blocks??[];
  const groups=groupGallery(source);
  return <section id="galeria" className="section"><h2>Galería</h2><p>Nuestros proyectos</p>
    {groups.map(g=><article className="gallery-category" key={g.name}><h3>{g.name}</h3>
      <Blocks blocks={g.blocks}/>
      {g.projects.map(p=><section className="gallery-project" key={p.name}><h4>{p.name}</h4><Blocks blocks={p.blocks}/></section>)}
      {!g.projects.length&&projects[g.name]?.map(name=><h4 key={name}>{name}</h4>)}
    </article>)}
  </section>;
}
