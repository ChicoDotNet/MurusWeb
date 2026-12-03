import {panelMedia} from './panel-media';
export const routes = ['/', '/servicios/', '/blog/', '/galeria/', '/contacto/', '/privacidad/'] as const;
export const nav = [
  { id:'inicio', label:'Inicio', route:'/' },
  { id:'servicios', label:'Servicios', route:'/servicios/' },
  { id:'nosotros', label:'Nosotros', route:'/blog/' },
  { id:'galeria', label:'Galería', route:'/galeria/' },
  { id:'contacto', label:'Contacto', route:'/contacto/' }
] as const;
export function normalizePath(path: string): string {
  // Direct static HTML URLs represent the same route, including hydration.
  path=path.replace(/\/index\.html$/i,'/');
  return '/' + path.split('/').filter(Boolean).join('/') + (path.split('/').filter(Boolean).length ? '/' : '');
}
export function pageMeta(path: string) {
  const p = normalizePath(path);
  const label = nav.find(n=>n.route===p)?.label ?? (p==='/privacidad/'?'Privacidad':'Página no encontrada');
  return { title: p==='/'?'Murus Studio | Diseño y construcción virtual':label+' | Murus Studio',
    description:({ '/':'Murus Studio, estudio de arquitectura en Ciudad de México: visualización, diseño y construcción virtual.','/servicios/':'Diseño arquitectónico, museografía, perspectivas digitales y recorridos virtuales de Murus Studio.','/blog/':'Conoce al equipo, el proceso creativo y el proceso de diseño arquitectónico de Murus Studio.','/galeria/':'Proyectos de arquitectura, obra pública, salud, interiorismo, vivienda, museografía, urbanismo y visualización arquitectónica.','/contacto/':'Contacta con Murus Studio para conversar sobre tu proyecto de arquitectura y diseño virtual.' } as Record<string,string>)[p]??'Murus Studio — arquitectura y diseño virtual.',
    path:p, known:(routes as readonly string[]).includes(p) };
}
export type Block = {kind:string;heading:string;text?:string;url?:string;local?:string|null;alt?:string;width?:number;height?:number;variants?:{local:string;width:number;height:number}[];originalName?:string};
export type SourcePage = {route:string;blocks:Block[];ids:string[];nav:{text:string;href:string}[]};
let sourcePages:SourcePage[]=[];
let mediaMap:Record<string,Block>={};
// Only development and server-side prerender import the entire captured catalog.
if(import.meta.env.SSR||import.meta.env.DEV){
  const modules=import.meta.glob<{default:SourcePage[]}>('./generated/source.json',{eager:true});
  sourcePages=Object.values(modules)[0]?.default??[];
  const mediaModules=import.meta.glob<{default:Record<string,Block>}>('./generated/media-map.json',{eager:true});
  mediaMap=Object.values(mediaModules)[0]?.default??{};
}
export type RenderData={pages:SourcePage[];media:Record<string,Block>};
export function setRenderData(data:RenderData){sourcePages=data.pages;mediaMap=data.media;}
export function renderDataFor(path:string):RenderData{
  const route=normalizePath(path);
  return {pages:sourcePages.filter(p=>route==='/'||p.route==='/'||p.route===route),media:mediaMap};
}
export function sourcePage(route:string) { return sourcePages.find(p=>p.route===route); }
export const categories = [
  'Concursos','Obra Pública','Sector Salud','Interiorismo','Sector Residencial','Museografía','Urbanismo y Bioclimática','Visualización arquitectónica'
] as const;
export const projects: Record<string,string[]> = {
  'Concursos':['Concurso GILSA','Emergency Housing México','Memorial Covid 19'],
  'Obra Pública':['Bici-estacionamiento masivo El Rosario','Bici-estacionamiento, Escuadrón 201. (Anteproyecto)','Kilómetro 0'],
  'Sector Salud':['Centro de salud T-1 Quiahuatla','Hospital Dalinde'],
  'Museografía':['Arquitectura – Cuerpo','Expo Pueblos Mágicos'],
  'Urbanismo y Bioclimática':['Jardín Botánico','Parque Ecoturístico']
};
export const normalizeText = (text:string) => text.normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().replace(/\s+/g,' ').toLowerCase();

export function sourceMedia(url:string):Block|undefined {
  const block=mediaMap[url]??panelMedia[url];
  if(block)return block;
  const target=new URL(url).pathname;
  return Object.entries(mediaMap).find(([key])=>new URL(key).pathname===target)?.[1]
    ??sourcePages.flatMap(p=>p.blocks).find(b=>b.url===url&&b.local);
}
