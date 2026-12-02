import type { ReactNode } from 'react';
import { VideoFacade } from './VideoFacade';
import { videoPosterReferences } from './asset-reference';
import { sourceMedia } from './site';
import { ProjectCarousel } from './ProjectCarousel';
import { ResponsiveImage } from './ResponsiveImage';
import type { Block } from './site';

export function EditorialBlocks({blocks,context='',headingLevel=3,carousel=false,autoRotate=false}:{blocks:Block[];context?:string;headingLevel?:2|3|4|5;carousel?:boolean;autoRotate?:boolean}){
  const result:ReactNode[]=[];
  let images:Block[]=[];
  const Heading=headingLevel===2?'h2':headingLevel===3?'h3':headingLevel===4?'h4':'h5';
  function flush(){
    if(!images.length)return;
    const run=images;images=[];
    if(carousel&&run.length>1){result.push(<ProjectCarousel key={'carousel-'+result.length} images={run} context={context} autoRotate={autoRotate}/>);return;}
    result.push(<div className="gallery-grid" key={'images-'+result.length}>{run.map((b,i)=><figure key={(b.url??b.local)+'-'+i}><ResponsiveImage block={{...b,alt:b.alt?.trim()||context||b.heading||''}}/></figure>)}</div>);
  }
  for(const b of blocks){
    if(b.kind==='image'&&b.local){images.push(b);continue;}
    flush();
    if(b.kind==='iframe'&&b.url)result.push(<VideoFacade key={result.length} url={b.url} poster={sourceMedia(videoPosterReferences.walkthrough)}/>);
    else if(b.text)result.push(/^h[1-6]$/.test(b.kind)?<Heading key={result.length}>{b.text}</Heading>:<p key={result.length}>{b.text}</p>);
  }
  flush();
  return <>{result}</>;
}
