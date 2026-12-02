import { useEffect,useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { GalleryLightbox } from './GalleryLightbox';
import { ResponsiveImage } from './ResponsiveImage';
import type { Block } from './site';

export function ProjectCarousel({images,context,autoRotate=false}:{images:Block[];context:string;autoRotate?:boolean}){
  const track=useRef<HTMLDivElement>(null);
  const id=useId();
  const [position,setPosition]=useState(0);
  const [ready,setReady]=useState(false);
  const [selected,setSelected]=useState<number|null>(null);
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [visible,setVisible]=useState(false);
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  const [scrollable,setScrollable]=useState(false);
  const container=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!autoRotate||!('IntersectionObserver' in window)||!('ResizeObserver' in window))return;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setReduced(media.matches);
    sync();media.addEventListener('change',sync);
    const observer=new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.45)),{threshold:[0,.45]});
    if(container.current)observer.observe(container.current);
    const resize=new ResizeObserver(()=>update());
    if(track.current)resize.observe(track.current);
    return()=>{observer.disconnect();resize.disconnect();media.removeEventListener('change',sync);};
  },[autoRotate]);
  useEffect(()=>{
    if(!autoRotate||paused||reduced||!visible||hovered||focused||selected!==null||!scrollable)return;
    const timer=window.setInterval(()=>{
      const el=track.current;
      if(!el||document.hidden||el.matches(':hover')||container.current?.contains(document.activeElement))return;
      if(el.scrollLeft+el.clientWidth>=el.scrollWidth-2)el.scrollTo({left:0,behavior:'instant'});
      else move(1);
    },5000);
    return()=>clearInterval(timer);
  },[autoRotate,paused,reduced,visible,hovered,focused,selected,scrollable]);
  const opener=useRef<HTMLAnchorElement|null>(null);
  function openImage(event:MouseEvent<HTMLAnchorElement>,index:number){
    if(!ready||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function')return;
    event.preventDefault();
    opener.current=event.currentTarget;
    setPaused(true);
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
    setScrollable(el.scrollWidth>el.clientWidth+2);
    setAtEnd(el.scrollLeft+el.clientWidth>=el.scrollWidth-2);
    setPosition(Math.min(images.length-1,Math.max(0,Math.round(el.scrollLeft/step))));
  }
  function keyboard(e:KeyboardEvent<HTMLDivElement>){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setPaused(true);move(e.key==='ArrowLeft'?-1:1);}
  }
  const label=context||'Proyecto arquitectónico';
  return <div className="project-carousel" ref={container} data-auto-rotate={autoRotate?'true':'false'} role="group" aria-label={'Imágenes: '+label}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setHovered(true);}} onPointerLeave={()=>setHovered(false)}
    onPointerDown={e=>{if(e.target instanceof Element&&e.target.closest('.carousel-track'))setPaused(true);}}
    onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}>
    <div className="carousel-track" id={id} ref={track} tabIndex={0} onScroll={update} onKeyDown={keyboard} aria-label="Desplaza para ver más imágenes">
      {images.map((b,i)=><figure key={(b.local??'')+'-'+i}><a href={b.local??undefined} target="_blank" rel="noopener noreferrer" aria-haspopup={ready?'dialog':undefined} aria-label={'Ampliar imagen '+(i+1)+' de '+label+(ready?'':' (nueva pestaña)')} onClick={e=>openImage(e,i)}><ResponsiveImage block={{...b,alt:b.alt?.trim()||label+' — imagen '+(i+1)}} sizes={autoRotate?"(max-width: 767px) calc(100vw - 20px), (max-width: 1160px) 32vw, 370px":"(max-width: 767px) 85vw, 550px"} lowPriority/></a></figure>)}
    </div>
    {images.length>1&&<div className="carousel-controls"><button type="button" aria-label="Imagen anterior" aria-controls={id} disabled={!ready||position===0} onClick={()=>{setPaused(true);move(-1);}}>‹</button><span>{atEnd?images.length:position+1} / {images.length}</span><button type="button" aria-label="Imagen siguiente" aria-controls={id} disabled={!ready||atEnd} onClick={()=>{setPaused(true);move(1);}}>›</button>{autoRotate&&<button className="carousel-pause" type="button" disabled={!ready||reduced||!scrollable} aria-label={paused?'Reanudar rotación automática':'Pausar rotación automática'} onClick={()=>setPaused(p=>!p)}>{paused?'▶':'Ⅱ'}</button>}</div>}
    {selected!==null&&<GalleryLightbox images={images} index={selected} label={label} onChange={setSelected} onClose={closeImage}/>}
  </div>;
}
