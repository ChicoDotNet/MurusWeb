import {useEffect,useId,useRef,type KeyboardEvent} from 'react';
import {ResponsiveImage} from './ResponsiveImage';
import type {Block} from './site';

export function GalleryLightbox({images,index,label,onChange,onClose}:{images:Block[];index:number;label:string;onChange:(index:number)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useId();
  useEffect(()=>{
    const el=dialog.current;
    if(el&&!el.open)el.showModal();
  },[]);
  function move(direction:number){onChange(Math.max(0,Math.min(images.length-1,index+direction)));}
  function keyboard(e:KeyboardEvent<HTMLDialogElement>){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      move(e.key==='ArrowLeft'?-1:1);
    }
  }
  const image=images[index];
  return <dialog className="gallery-lightbox" ref={dialog} aria-labelledby={title}
    onClose={onClose} onKeyDown={keyboard} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
    <div className="lightbox-inner">
      <header className="lightbox-header"><h2 id={title}>{label}</h2>
        <button type="button" aria-label="Cerrar imagen ampliada" onClick={()=>dialog.current?.close()}>×</button>
      </header>
      <figure className="lightbox-image">
        <ResponsiveImage block={{...image,alt:image.alt?.trim()||label+' — imagen '+(index+1)}} sizes="90vw" eager/>
      </figure>
      <div className="lightbox-controls">
        <button type="button" aria-label="Imagen anterior ampliada" disabled={index===0} onClick={()=>move(-1)}>‹</button>
        <span role="status" aria-live="polite">Imagen {index+1} de {images.length}</span>
        <button type="button" aria-label="Imagen siguiente ampliada" disabled={index===images.length-1} onClick={()=>move(1)}>›</button>
        {image.local&&<a href={image.local} target="_blank" rel="noopener noreferrer">Abrir archivo original optimizado (nueva pestaña)</a>}
      </div>
    </div>
  </dialog>;
}
