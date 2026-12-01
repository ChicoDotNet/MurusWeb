import { ContactForm } from './ContactForm';
import { nav, normalizePath, pageMeta, categories, projects, sourcePage, normalizeText, type Block } from './site';
function Navigation({home}:{home:boolean}) {
  return <nav className="site-nav" aria-label="Principal"><ul>{nav.map(n=><li key={n.id}><a href={home?'#'+n.id:n.route}>{n.label}</a></li>)}</ul></nav>;
}
function Services() {
  return <section id="servicios" className="section"><h2>Servicios</h2><div className="services">
    <article><h3>1. Diseño arquitectónico</h3><p>Desarrollo del proyecto arquitectónico mediante modelos de construcción virtual.</p><ul><li>Proyecto ejecutivo</li><li>Diseño de interiores</li></ul></article>
    <article><h3>2. Museografía</h3><p>Diseño de soportes tridimensionales para exposiciones.</p><ul><li>Mobiliario, vitrinas y mamparas</li></ul></article>
    <article><h3>3. Infografía arquitectónica</h3><p>Perspectivas digitales y recorridos virtuales para comunicar el proyecto y detectar problemas antes de construir.</p></article>
  </div></section>;
}
function About() {
  return <section id="nosotros" className="section"><h2>Nosotros</h2><p>Estudio de arquitectura fundado en Ciudad de México en 2012, con más de 140 proyectos de distintas escalas.</p>
  <ul className="team">{[['Arturo Zurita','Director Ejecutivo'],['María Sámano','Socia Operativa'],['Jovany Bonilla','Diseñador'],['Jorge Narezo','Planeación Urbana'],['Angélica Sánchez','Administración']].map(([name,role])=><li key={name}><h3>{name}</h3><p>{role}</p></li>)}</ul>
  <h3>Proceso creativo</h3><p>Equipo multidisciplinario con experiencia en proyectos residenciales, comerciales, urbanos, hospitalarios y de obra pública.</p>
  <h3>Proceso de diseño</h3><p>Vinculamos las necesidades del cliente con el entorno, la luz natural, los materiales y la tecnología.</p></section>;
}
function MediaImage({block}:{block:Block}) {
  if(!block.local)return null;
  return <img src={block.local} alt={block.alt||block.heading||''} width={block.width||undefined} height={block.height||undefined} loading="lazy" decoding="async"/>;
}
function Gallery() {
  const blocks=sourcePage('/galeria/')?.blocks??[];
  let active='';
  const groups:Record<string,Block[]>={};
  for(const b of blocks){
    const match=categories.find(c=>normalizeText(c)===normalizeText(b.heading||''));
    if(match)active=match;
    if(active&&b.kind==='image'&&b.local)(groups[active]??=[]).push(b);
  }
  return <section id="galeria" className="section"><h2>Galería</h2><p>Nuestros proyectos</p>{categories.map(c=><article className="gallery-category" key={c}><h3>{c}</h3>{projects[c]?.length?<ul>{projects[c].map(p=><li key={p}>{p}</li>)}</ul>:null}<div className="gallery-grid">{groups[c]?.map((b,i)=><MediaImage key={b.local+'-'+i} block={b}/>)}</div></article>)}</section>;
}
function Contact() {
  return <section id="contacto" className="section"><h2>Contacto</h2><p><a href="tel:+525586612225">+52 55 8661 2225</a></p><p><a href="mailto:proyectos@murus-studio.com">proyectos@murus-studio.com</a></p><ContactForm/></section>;
}
function Footer() {
  return <footer className="site-footer"><div><h2>Encuéntranos</h2><address>Plaza Melchor Ocampo 30, Int. 5, Col. Cuauhtémoc, 06500, Ciudad de México.</address><p>Lunes a viernes de 9:00 a 17:00.</p></div><div><h2>Filosofía</h2><p>Soluciones arquitectónicas que relacionan a las personas con su entorno.</p><a href="/privacidad/">Aviso de privacidad</a></div></footer>;
}
export function App({path}:{path:string}) {
  const p=normalizePath(path),home=p==='/';
  const meta=pageMeta(p);
  const hero=sourcePage('/')?.blocks.find(b=>b.kind==='image'&&b.local);
  return <div className="site">
    <a className="skip" href="#main">Ir al contenido</a>
    <header id="inicio" className={home?'hero':'subheader'}>
      {home&&hero&&<img className="hero-image" src={hero.local!} alt="" width={hero.width||undefined} height={hero.height||undefined} fetchPriority="high"/>}
      <div className="hero-title"><a href="/" className="wordmark">MURUS <span>studio</span></a>{home&&<><h1>Diseño y construcción virtual</h1><p>Visualización, construcción y diseño arquitectónico virtual</p></>}</div>
    </header>
    <Navigation home={home}/>
    <main id="main" tabIndex={-1}>
      {!home&&<h1 className="page-title">{nav.find(n=>n.route===p)?.label??(p==='/privacidad/'?'Aviso de privacidad':'Página no encontrada')}</h1>}
      {(home||p==='/servicios/')&&<Services/>}
      {(home||p==='/blog/')&&<About/>}
      {(home||p==='/galeria/')&&<Gallery/>}
      {(home||p==='/contacto/')&&<Contact/>}
      {p==='/privacidad/'&&<section className="section"><p>El aviso definitivo está pendiente de aprobación. La captura de datos está deshabilitada.</p><a href="/contacto/">Volver a contacto</a></section>}
      {!meta.known&&<p className="section"><a href="/">Volver a inicio</a></p>}
    </main><Footer/>
  </div>;
}
