import {useEffect} from 'react';

// Progressive enhancement: no initially hidden content, no layout animations,
// and no animation of the first viewport/LCP. The portfolio works without JS.
const targets='.section-label,.editorial-section > h2,.editorial-section > h3,.editorial-section > p:first-of-type,.gallery-category > h2,.gallery-category > h3,.gallery-project > h3,.gallery-project > h4,.team > li,.intro-quote,.services-intro';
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
          const animation=node.animate(
            [{opacity:.72,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],
            {duration:440,easing:'cubic-bezier(.22,.61,.36,1)',fill:'none'}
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
