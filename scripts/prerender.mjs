import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../src/Murus.Web/',import.meta.url));
const dist=path.join(root,'dist');
const {render,routes,pageMeta,renderDataFor,sourceMedia,coverReferences,logoReference}=await import(new URL('../src/Murus.Web/dist-ssr/entry-server.js',import.meta.url));
const template=await readFile(path.join(dist,'index.html'),'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const origin='https://murus-studio.com';
await mkdir(path.join(dist,'assets'),{recursive:true});
for(const route of [...routes,'/404/']){
  const meta=pageMeta(route);
  const cover=sourceMedia(coverReferences[route]??coverReferences['/']);
  const logo=sourceMedia(logoReference);
  const schema = {'@context':'https://schema.org','@type':'Organization',name:'Murus Studio',url:origin,description:meta.description,telephone:'+52 55 8661 2225',email:'proyectos@murus-studio.com',address:{'@type':'PostalAddress',streetAddress:'Plaza Melchor Ocampo 30, Int. 5',addressLocality:'Cuauhtémoc',addressRegion:'Ciudad de México',postalCode:'06500',addressCountry:'MX'}};
  if(logo?.local)schema.logo=origin+logo.local;
  const graph=[schema];
  if(meta.known&&route!=='/'&&route!='/privacidad/')graph.push({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Inicio',item:origin+'/'},{'@type':'ListItem',position:2,name:meta.title.split(' | ')[0],item:origin+route}]});
  const ld='<script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script>';
  const head=(route==='/404/'||route==='/privacidad/'?'<meta name="robots" content="noindex, follow">':'')+ld+'<meta name="description" content="'+escape(meta.description)+'"><link rel="canonical" href="'+origin+escape(meta.path)+'"><meta property="og:title" content="'+escape(meta.title)+'"><meta property="og:description" content="'+escape(meta.description)+'">';
  const social='<meta property="og:type" content="website"><meta property="og:site_name" content="Murus Studio"><meta property="og:locale" content="es_MX"><meta property="og:url" content="'+origin+escape(meta.path)+'">'+(cover?.local?'<meta property="og:image" content="'+origin+escape(cover.local)+'"><meta name="twitter:card" content="summary_large_image">':'');
  const data=JSON.stringify(renderDataFor(route));
  const contentFile='content-'+createHash('sha256').update(data).digest('hex').slice(0,24)+'.json';
  await writeFile(path.join(dist,'assets',contentFile),data);
  const routeData='<meta name="murus-render-data" content="/assets/'+contentFile+'">';
  const html=template.replace('<title>Murus Studio</title>','<title>'+escape(meta.title)+'</title>').replace('<!--head-->',()=>head+social+routeData).replace('<!--app-->',()=>render(route));
  if(route==='/404/'){await writeFile(path.join(dist,'404.html'),html);continue;}
  const folder=path.join(dist,route.replace(/^\//,''));
  await mkdir(folder,{recursive:true});await writeFile(path.join(folder,'index.html'),html);
}
await writeFile(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.filter(r=>r!='/privacidad/').map(r=>'<url><loc>'+origin+r+'</loc></url>').join('')+'</urlset>');
await writeFile(path.join(dist,'robots.txt'),'User-agent: *\nDisallow: /api/\nSitemap: '+origin+'/sitemap.xml\n');

await writeFile(path.join(dist,'llms.txt'),'# Murus Studio\n\nEstudio de arquitectura y diseño virtual en Ciudad de México.\n\n- [Inicio]('+origin+'/)\n- [Servicios]('+origin+'/servicios/)\n- [Nosotros]('+origin+'/blog/)\n- [Galería]('+origin+'/galeria/)\n- [Contacto]('+origin+'/contacto/)\n');
