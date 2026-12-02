// Only data actually consumed by React. Full source/manifest stays in artifacts.
const mediaPaths = new Set([
  '2023/09/cropped-T-11-1.jpg','2023/09/Para-insta-4-1.jpg','2023/09/G-House.jpg','2023/01/IMG_20220914_202603-2000x1200.jpg','2023/09/Casa-TK-Mod.jpg',
  '2023/09/Para-insta-3-1920x1200.jpg','2022/09/Memorial-toma-desde-abajo-2-2-scaled.jpg',
  '2022/09/cropped-Frontal-Tarjetas-MURUS-st.png','2023/01/Urbanismo.jpg','2023/01/112-1-2048x1525.png',
  '2023/01/15533-e1674077396490.jpg','2023/01/Imagen-de-WhatsApp-2023-01-18-a-las-14.36.39-e1674078207534.jpg',
  '2023/01/Imagen-de-WhatsApp-2023-01-18-a-las-14.36.39.jpg1145-e1674078874894.jpg','2023/09/Angie-2-1686x2048.png',
  '2023/01/Portada-de-video-2.1-2-scaled.jpg','2022/10/Portada-de-video-2.1-2-scaled.jpg',
  '2022/10/Portada-de-video-3-2-scaled.jpg','2022/10/Portada-de-video-4-2-scaled.jpg'
].map(s=>'/wp-content/uploads/'+s));
function block(b){
  const out={kind:b.kind,heading:b.heading??''};
  for(const key of ['text','alt','local','width','height'])if(b[key]!=null&&b[key]!=='')out[key]=b[key];
  if(b.kind==='iframe'||b.kind==='video')out.url=b.url;
  if(b.variants?.length)out.variants=b.variants.map(v=>({local:v.local,width:v.width,height:v.height}));
  return out;
}
export function compactSource(pages){
  return pages.map(p=>({route:p.route,blocks:p.blocks.map(block),nav:p.route==='/'?p.nav.filter(n=>['Facebook','Linkedin','Instagram'].includes(n.text)):[],ids:[]}));
}
export function compactMediaMap(map){
  return Object.fromEntries(Object.entries(map).filter(([url])=>mediaPaths.has(new URL(url).pathname)).map(([url,b])=>[url,block(b)]));
}
