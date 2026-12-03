import { categories, projects, sourcePage, normalizeText, type Block } from './site';
import { EditorialBlocks } from './EditorialBlocks';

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
export function groupGallery(blocks:Block[]){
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
export function Gallery({home=false}:{home?:boolean}){
  const Heading=home?'h2':'h1';
  const CategoryHeading=home?'h3':'h2';
  const ProjectHeading=home?'h4':'h3';
  const source=sourcePage('/galeria/')?.blocks??[];
  const groups=groupGallery(source);
  return <section id="galeria" className="section"><Heading className="section-label">Galería</Heading><p>Nuestros Proyectos</p>
    {groups.map(g=><article className="gallery-category" key={g.name}><CategoryHeading>{g.name}</CategoryHeading>
      <EditorialBlocks blocks={g.blocks} context={g.name} headingLevel={home?4:3} carousel autoRotate/>
      {g.projects.map(p=><section className="gallery-project" key={p.name}><ProjectHeading>{p.name}</ProjectHeading><EditorialBlocks blocks={p.blocks} context={p.name} headingLevel={home?5:4} carousel autoRotate/></section>)}
      {!g.projects.length&&projects[g.name]?.map(name=><ProjectHeading key={name}>{name}</ProjectHeading>)}
    </article>)}
  </section>;
}
