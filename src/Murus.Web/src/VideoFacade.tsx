import {useEffect,useState} from 'react';
import {ResponsiveImage} from './ResponsiveImage';
import type {Block} from './site';

/** YouTube loads only after an explicit action; the original poster is served locally. */
export function VideoFacade({url,poster,title='Recorrido virtual de Murus Studio'}:{url:string;poster?:Block;title?:string}){
  const [active,setActive]=useState(false);
  // SSR controls must not accept a click before React has attached handlers.
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  let parsed:URL;
  try{parsed=new URL(url);}catch{return null;}
  const id=parsed.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/)?.[1];
  if(parsed.protocol!=='https:'||!id||!['www.youtube.com','www.youtube-nocookie.com'].includes(parsed.hostname))return null;
  const watch='https://www.youtube.com/watch?v='+id;
  return <div className="video-block">
    <div className="video-facade">
      {active?<iframe title={title} src={'https://www.youtube-nocookie.com/embed/'+id+'?rel=0&autoplay=1&playsinline=1'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:<>
        {poster&&<ResponsiveImage block={{...poster,alt:''}} sizes="(max-width: 767px) 100vw, 944px" decorative/>}
        <button className="video-play" type="button" disabled={!ready} aria-label={'Reproducir video: '+title} onClick={()=>setActive(true)}><span aria-hidden="true">▶</span><span>Reproducir video</span></button>
      </>}
    </div>
    <p className="video-caption">Al reproducir se establece una conexión con YouTube. <a href={watch} target="_blank" rel="noopener noreferrer">Ver en YouTube (nueva pestaña)</a></p>
  </div>;
}
