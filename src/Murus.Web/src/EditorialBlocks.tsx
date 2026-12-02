import { useState, type ReactNode } from 'react';
import { ProjectCarousel } from './ProjectCarousel';
import { ResponsiveImage } from './ResponsiveImage';
import type { Block } from './site';

function Video({url}:{url:string}){
  const [active,setActive]=useState(false);
  let parsed:URL;
  try{parsed=new URL(url);}catch{return null;}
  const id=parsed.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/)?.[1];
  if(!id||!['www.youtube.com','www.youtube-nocookie.com'].includes(parsed.hostname))return null;
  const watch='https://www.youtube.com/watch?v='+id;
  return <div className="video-facade">
    {active?<iframe title="Recorrido virtual de Murus Studio" src={'https://www.youtube-nocookie.com/embed/'+id+'?rel=0'} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>:<>
      <button type="button" onClick={()=>setActive(true)}>Reproducir recorrido virtual</button><a href={watch} target="_blank" rel="noopener noreferrer">Ver en YouTube</a>
      <p>Al reproducir se establece una conexión con YouTube.</p>
    </>}
  </div>;
}
export function EditorialBlocks({blocks,context='',headingLevel=3,carousel=false}:{blocks:Block[];context?:string;headingLevel?:3|4|5;carousel?:boolean}){
  const result:ReactNode[]=[];
  let images:Block[]=[];
  const Heading=headingLevel===3?'h3':headingLevel===4?'h4':'h5';
  function flush(){
    if(!images.length)return;
    const run=images;images=[];
    if(carousel&&run.length>1){result.push(<ProjectCarousel key={'carousel-'+result.length} images={run} context={context}/>);return;}
    result.push(<div className="gallery-grid" key={'images-'+result.length}>{run.map((b,i)=><figure key={(b.url??b.local)+'-'+i}><ResponsiveImage block={{...b,alt:b.alt?.trim()||context||b.heading||''}}/></figure>)}</div>);
  }
  for(const b of blocks){
    if(b.kind==='image'&&b.local){images.push(b);continue;}
    flush();
    if(b.kind==='iframe'&&b.url)result.push(<Video key={result.length} url={b.url}/>);
    else if(b.text)result.push(/^h[1-6]$/.test(b.kind)?<Heading key={result.length}>{b.text}</Heading>:<p key={result.length}>{b.text}</p>);
  }
  flush();
  return <>{result}</>;
}
