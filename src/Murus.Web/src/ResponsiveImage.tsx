import type { Block } from './site';

export function ResponsiveImage({block,hero=false,eager=false,sizes,decorative=false,priority=hero,lowPriority=false}:{block:Block;hero?:boolean;eager?:boolean;sizes?:string;decorative?:boolean;priority?:boolean;lowPriority?:boolean}) {
  if(!block.local)return null;
  const variants=(block.variants??[]).filter(v=>v.width>0);
  const srcSet=variants.length?variants.map(v=>v.local+' '+v.width+'w').join(', '):undefined;
  return <img className={hero?'hero-image':undefined}
    src={block.local}
    srcSet={srcSet}
    sizes={srcSet?(hero?'100vw':sizes??'(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 360px'):undefined}
    alt={hero||decorative?'':block.alt?.trim()||block.heading?.trim()||''}
    width={block.width||undefined} height={block.height||undefined}
    loading={hero||eager?'eager':'lazy'} decoding={priority?'auto':'async'} fetchPriority={priority?'high':lowPriority?'low':'auto'}/>;
}
