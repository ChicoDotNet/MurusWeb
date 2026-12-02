import { useEffect,useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { GalleryLightbox } from './GalleryLightbox';
import { ResponsiveImage } from './ResponsiveImage';
import type { Block } from './site';

export function ProjectCarousel({images,context}:{images:Block[];context:string}){
  const track=useRef<HTMLDivElement>(null);
  const id=useId();
  const [position,setPosition]=useState(0);
  const [ready,setReady]=useState(false);
  const [selected,setSelected]=useState<number|null>(null);
  const opener=useRef<HTMLAnchorElement|null>(null);
  function openImage(event:MouseEvent<HTMLAnchorElement>,index:number){
    if(!ready||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function')return;
    event.preventDefault();
    opener.current=event.currentTarget;
    setSelected(index);
  }
  function closeImage(){
    setSelected(null);
    opener.current?.focus({preventScroll:true});
  }
  useEffect(()=>{setReady(true);update();},[]);
  const [atEnd,setAtEnd]=useState(false);
  function move(direction:number){
    const el=track.current;
    if(!el)return;
    const slide=el.querySelector<HTMLElement>('figure');
    if(!slide)return;
    const step=slide.getBoundingClientRect().width+parseFloat(getComputedStyle(el).columnGap||'0');
    const max=Math.max(0,el.scrollWidth-el.clientWidth);
    el.scrollTo({left:Math.max(0,Math.min(max,el.scrollLeft+direction*step)),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function update(){
    const el=track.current;if(!el)return;
    const first=el.querySelector<HTMLElement>('figure');if(!first)return;
    const step=first.getBoundingClientRect().width+parseFloat(getComputedStyle(el).columnGap||'0');
    setAtEnd(el.scrollLeft+el.clientWidth>=el.scrollWidth-2);
    setPosition(Math.min(images.length-1,Math.max(0,Math.round(el.scrollLeft/step))));
  }
  function keyboard(e:KeyboardEvent<HTMLDivElement>){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
  }
  const label=context||'Proyecto arquitectónico';
  return <div className="project-carousel" role="group" aria-label={'Imágenes: '+label}>
    <div className="carousel-track" id={id} ref={track} tabIndex={0} onScroll={update} onKeyDown={keyboard} aria-label="Desplaza para ver más imágenes">
      {images.map((b,i)=><figure key={(b.local??'')+'-'+i}><a href={b.local??undefined} target="_blank" rel="noopener noreferrer" aria-haspopup={ready?'dialog':undefined} aria-label={'Ampliar imagen '+(i+1)+' de '+label+(ready?'':' (nueva pestaña)')} onClick={e=>openImage(e,i)}><ResponsiveImage block={{...b,alt:b.alt?.trim()||label+' — imagen '+(i+1)}} sizes="(max-width: 767px) 85vw, 550px"/></a></figure>)}
    </div>
    {images.length>1&&<div className="carousel-controls"><button type="button" aria-label="Imagen anterior" aria-controls={id} disabled={!ready||position===0} onClick={()=>move(-1)}>‹</button><span>{atEnd?images.length:position+1} / {images.length}</span><button type="button" aria-label="Imagen siguiente" aria-controls={id} disabled={!ready||atEnd} onClick={()=>move(1)}>›</button></div>}
    {selected!==null&&<GalleryLightbox images={images} index={selected} label={label} onChange={setSelected} onClose={closeImage}/>}
  </div>;
}
