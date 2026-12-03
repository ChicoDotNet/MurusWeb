import { sourcePage, sourceMedia, type Block } from './site';
import { ResponsiveImage } from './ResponsiveImage';
import { EditorialBlocks } from './EditorialBlocks';
import { ContactForm } from './ContactForm';

function splitSections(blocks:Block[]){
  const groups:{title:string;blocks:Block[]}[]=[];
  let current={title:'',blocks:[] as Block[]};groups.push(current);
  for(const b of blocks){
    if(b.kind==='h2'&&b.text){current={title:b.text,blocks:[]};groups.push(current);}
    else current.blocks.push(b);
  }
  return groups;
}
export function Services({home=false}:{home?:boolean}){
  const Heading=home?'h2':'h1';
  const Subheading=home?'h3':'h2';
  const groups=splitSections(sourcePage('/servicios/')?.blocks??[]);
  return <section id="servicios" className="section"><Heading className="section-label">{home?'Servicios':'¿Qué hacemos?'}</Heading>
    {home&&<div className="services-intro"><blockquote>“Nuestra arquitectura combina la belleza y la utilidad; transformando y uniendo elementos. Diseñamos con la premisa de hacer nuestro trabajo accesible para todos.”</blockquote><p>Realizar un modelo de construcción virtual nos permite analizar y resolver diversos factores, que de otra forma sólo pueden ser visibles en el proceso de construcción real del proyecto, generando un impacto en los costos de obra y atrasos en el calendario de ejecución.</p></div>}
    {groups.some(g=>g.title)?groups.filter(g=>g.title).map(g=><article className="editorial-section" key={g.title}><Subheading>{g.title}</Subheading><EditorialBlocks blocks={g.blocks} context={g.title} headingLevel={home?4:3} carousel/></article>):<><Subheading>Diseño arquitectónico</Subheading><Subheading>Museografía</Subheading><Subheading>Infografía arquitectónica</Subheading></>}
    {home&&<a className="section-link" href="/servicios/">Ver servicios</a>}
  </section>;
}
const team=[
  {name:'Arturo Zurita',profession:'Arquitecto',role:'Director Ejecutivo',image:'2023/01/15533-e1674077396490.jpg'},
  {name:'María Sámano',profession:'Arquitecta',role:'Socia Operativa',image:'2023/01/Imagen-de-WhatsApp-2023-01-18-a-las-14.36.39-e1674078207534.jpg'},
  {name:'Jovany Bonilla',profession:'Arquitecto',role:'Diseñador'},
  {name:'Jorge Narezo',profession:'Urbanista',role:'Planeación Urbana',image:'2023/01/Imagen-de-WhatsApp-2023-01-18-a-las-14.36.39.jpg1145-e1674078874894.jpg'},
  {name:'Angélica Sánchez',profession:'Lic. Negocios Int.',role:'Administración',image:'2023/09/Angie-2-1686x2048.png'}
];
export function About({home=false}:{home?:boolean}){
  const Heading=home?'h2':'h1';
  const Subheading=home?'h3':'h2';
  const groups=splitSections(sourcePage('/blog/')?.blocks??[]);
  const intro=groups[0]?.blocks.filter(b=>b.kind==='p').slice(0,2)??[];
  return <section id="nosotros" className="section"><Heading className="section-label">Nosotros</Heading>
    {intro.length?<EditorialBlocks blocks={intro}/>:<p>MURUS es un estudio fundado en Ciudad de México en el año 2012, especializado en la práctica de proyección arquitectónica.</p>}
    <ul className="team">{team.map(person=>{
      const photo=person.image?sourceMedia('https://murus-studio.com/wp-content/uploads/'+person.image):undefined;
      return <li key={person.name}>{photo&&<ResponsiveImage block={{...photo,alt:person.name}} sizes="(max-width: 767px) 190px, 170px" lowPriority/>}<Subheading>{person.name}</Subheading><p>{person.profession}</p><p>{person.role}</p></li>;
    })}</ul>
    {groups.filter(g=>g.title).map(g=><article className="editorial-section" key={g.title}><Subheading>{g.title}</Subheading><EditorialBlocks blocks={g.blocks} context={g.title} headingLevel={home?4:3}/></article>)}
    {home&&<a className="section-link" href="/blog/">Conoce al equipo</a>}
  </section>;
}
export function Contact({home=false}:{home?:boolean}){
  const Heading=home?'h2':'h1';
  const blocks=sourcePage('/contacto/')?.blocks??[];
  return <section id="contacto" className="section"><Heading className="section-label">Contacto</Heading>
    <div className="contact-methods">
      <p><a href="tel:+525586612225">{blocks[0]?.kind==='image'&&<ResponsiveImage block={blocks[0]} sizes="44px" decorative/>}<span>+52 55 8661 2225</span></a></p>
      <p><a href="mailto:proyectos@murus-studio.com">{blocks[1]?.kind==='image'&&<ResponsiveImage block={blocks[1]} sizes="44px" decorative/>}<span>proyectos@murus-studio.com</span></a></p>
    </div>
    {blocks.filter(b=>b.kind==='p'&&b.text).length>0&&<blockquote>{blocks.filter(b=>b.kind==='p'&&b.text).map((b,i)=><p key={i}>{b.text}</p>)}</blockquote>}
    <ContactForm home={home}/>
  </section>;
}
