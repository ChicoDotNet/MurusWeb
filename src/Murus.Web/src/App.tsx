import { usePortfolioMotion } from './portfolio-motion';
import { Gallery } from './Gallery';
import { VideoFacade } from './VideoFacade';
import { PrivacyNotice } from './PrivacyNotice';
import { coverReferences, homePanelReferences, logoReference, videoPosterReferences, walkthroughUrl } from './asset-reference';
import { ResponsiveImage } from './ResponsiveImage';
import { Services, About, Contact } from './ContentSections';
import { nav, normalizePath, pageMeta, sourcePage, sourceMedia } from './site';

// Native disclosure is functional even before hydration or if JavaScript is disabled.
function Navigation({home,path}:{home:boolean;path:string}){
  function links(mobile=false){
    return nav.map(n=><li key={n.id}><a href={home?'#'+n.id:n.route} onClick={mobile?e=>e.currentTarget.closest('details')?.removeAttribute('open'):undefined} aria-current={!home&&n.route===path?'page':undefined}>{n.label}</a></li>);
  }
  return <nav className="site-nav" aria-label="Principal"><div className="nav-inner">
    <ul className="desktop-links">{links()}</ul>
    <details className="mobile-nav" suppressHydrationWarning>
      <summary className="menu-toggle"><span aria-hidden="true">☰ </span>Menú</summary>
      <ul id="top-menu">{links(true)}</ul>
    </details>
    {home&&<a href="#content" className="scroll-link" aria-label="Desplazarse al contenido">↓</a>}
  </div></nav>;
}
function HomePanel({route}:{route:string}){
  const asset=homePanelReferences[route]?sourceMedia(homePanelReferences[route]):undefined;
  return asset?<div className="home-panel" data-panel={route}><ResponsiveImage block={asset} sizes="100vw" decorative/></div>:null;
}
function Footer(){
  const philosophy=sourcePage('/')?.blocks.filter(b=>b.kind==='p'&&b.text?.startsWith('Brindar'))??[];
  const social=sourcePage('/')?.nav.filter(n=>['Facebook','Linkedin','Instagram'].includes(n.text))??[];
  return <footer className="site-footer"><div><h2>Encuéntranos</h2><address>Plaza Melchor Ocampo 30, Int. 5, Col. Cuauhtémoc, 06500, Ciudad de México.</address><p>Lunes a viernes de 9:00 a 17:00.</p><a href="/privacidad/">Aviso de privacidad</a></div>
    <div><h2>Filosofía</h2>{philosophy.map((b,i)=><p key={i}>{b.text}</p>)}
      <ul className="social-links">{social.map(s=><li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.text}</a></li>)}</ul>
    </div></footer>;
}
export function App({path}:{path:string}){
  usePortfolioMotion();
  const p=normalizePath(path),home=p==='/';
  const meta=pageMeta(p);
  const background=sourceMedia(coverReferences['/']);
  const cover=coverReferences[p]?sourceMedia(coverReferences[p]):undefined;
  const logo=sourceMedia(logoReference);
  return <div className={home?'site home-page':'site inner-page'}>
    <a className="skip" href="#content">Ir al contenido</a>
    <header id="inicio" className={home?'hero':'subheader'}>
      {background&&<ResponsiveImage block={background} hero priority={home||!cover} lowPriority={!home&&!!cover}/>}
      {home&&<div className="hero-title"><a href="/" className="wordmark" aria-label="Murus Studio, inicio">{logo?<ResponsiveImage block={{...logo,alt:'Murus Studio'}} eager sizes="(max-width: 767px) 214px, 322px"/>:<>MURUS <span>studio</span></>}</a>{home&&<h1 className="visually-hidden">Murus Studio — Diseño y construcción virtual</h1>}</div>}
    </header>
    <Navigation home={home} path={p}/>
    <main id="content" tabIndex={-1}>
      {home&&<HomePanel route="/"/>}
      {home&&<section className="section home-intro" aria-labelledby="home-intro-title">
        <h2 id="home-intro-title">Diseño y construcción virtual</h2>
        {sourcePage('/')?.blocks.filter(b=>b.kind==='p'&&b.text?.trim().startsWith('Brindar')).slice(0,1).map((b,i)=><p key={i}>{b.text}</p>)}
        <VideoFacade url={walkthroughUrl} poster={sourceMedia(videoPosterReferences.home)} title="recorrido virtual de Murus Studio"/>
        <blockquote className="intro-quote">{sourcePage('/')?.blocks.filter(b=>b.kind==='p'&&!b.text?.trim().startsWith('Brindar')).map((b,i)=><p key={i}>{b.text}</p>)}</blockquote>
      </section>}
      {!home&&cover&&<div className="section-cover"><ResponsiveImage block={cover} hero/></div>}
      {!home&&(p==='/privacidad/'||!meta.known)&&<h1 className="page-title">{p==='/privacidad/'?'Aviso de privacidad':'Página no encontrada'}</h1>}
      {home&&<HomePanel route="/servicios/"/>}
      {(home||p==='/servicios/')&&<Services home={home}/>}
      {home&&<HomePanel route="/blog/"/>}
      {(home||p==='/blog/')&&<About home={home}/>}
      {home&&<HomePanel route="/galeria/"/>}
      {(home||p==='/galeria/')&&<Gallery home={home}/>}
      {home&&<div className="section gallery-link"><a className="section-link" href="/galeria/">Ver galería completa</a></div>}
      {home&&<HomePanel route="/contacto/"/>}
      {(home||p==='/contacto/')&&<Contact home={home}/>}
      {p==='/privacidad/'&&<section className="section"><PrivacyNotice/><a href="/contacto/">Volver a contacto</a></section>}
      {!meta.known&&<p className="section"><a href="/">Volver a inicio</a></p>}
    </main><Footer/>
  </div>;
}
