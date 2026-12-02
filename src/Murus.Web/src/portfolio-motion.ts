import {useEffect} from 'react';

// Progressive enhancement: no initially hidden content, no layout animations,
// and no animation of the first viewport/LCP. The portfolio works without JS.
const targets='.section-label,.home-intro > p,.home-intro > .video-block,.gallery-project > p:first-of-type,.gallery-category > p:first-of-type,.contact-methods > p,.editorial-section > h2,.editorial-section > h3,.editorial-section > p:first-of-type,.gallery-category > h2,.gallery-category > h3,.gallery-project > h3,.gallery-project > h4,.team > li,.intro-quote,.services-intro';
export function usePortfolioMotion(){
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const root=document.documentElement;
    let observer:IntersectionObserver|undefined;
    const playing=new Set<Animation>();
    function stop(){
      observer?.disconnect();
      observer=undefined;
      for(const animation of playing)animation.cancel();
      playing.clear();
    }
    function configure(){
      stop();
      root.dataset.motionReady=preference.matches?'reduced':'true';
      if(preference.matches||!('IntersectionObserver' in window)||typeof Element.prototype.animate!=='function')return;
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting)continue;
          const node=entry.target as HTMLElement;
          observer?.unobserve(node);
          if(preference.matches||node.contains(document.activeElement))continue;
          node.dataset.motionRevealed='true';
          // Original widgets use slow fadeIn, fadeInDown, fadeInLeft and fadeInRight.
          // Direction assignment is calibrated by section, not a claim of widget-for-widget identity.
          const service=node.closest('#servicios');
          const gallery=node.closest('#galeria');
          const isHeading=/^H[1-6]$/.test(node.tagName);
          const index=service?Array.from(service.querySelectorAll('.editorial-section')).indexOf(node.closest('.editorial-section')!):-1;
          const direction=gallery?(isHeading?'down':'left'):service?(isHeading?'down':index%2===0?'left':'right'):'fade';
          const offsets={down:'translateY(-36px)',left:'translateX(-36px)',right:'translateX(36px)',fade:'none'};
          node.dataset.motionDirection=direction;
          const animation=node.animate(
            [{opacity:.18,transform:offsets[direction]},{opacity:1,transform:'none'}],
            {duration:2000,easing:'ease',fill:'none'}
          );
          playing.add(animation);
          animation.finished.then(()=>playing.delete(animation),()=>playing.delete(animation));
        }
      },{threshold:.08});
      for(const el of document.querySelectorAll<HTMLElement>(targets)){
        // Skip currently visible and already visited content.
        if(!el.dataset.motionRevealed&&el.getBoundingClientRect().top>=window.innerHeight+8)observer.observe(el);
      }
    }
    configure();
    preference.addEventListener('change',configure);
    return ()=>{
      stop();
      preference.removeEventListener('change',configure);
      delete root.dataset.motionReady;
    };
  },[]);
}
