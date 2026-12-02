// Source URLs documented by the public site on 2026-12-01.
// Only locally downloaded/optimized resources are rendered; never hotlink WordPress.
const root='https://murus-studio.com/wp-content/uploads/';
export const coverReferences:Record<string,string> = {
  '/':root+'2023/09/cropped-T-11-1.jpg',
  '/servicios/':root+'2023/01/IMG_20220914_202603-2000x1200.jpg',
  '/blog/':root+'2023/09/Casa-TK-Mod.jpg',
  '/galeria/':root+'2023/09/Para-insta-3-1920x1200.jpg',
  '/contacto/':root+'2022/09/Memorial-toma-desde-abajo-2-2-scaled.jpg'
};
export const processReferences={
  creative:root+'2023/01/Urbanismo.jpg',
  design:root+'2023/01/112-1-2048x1525.png'
};

export const logoReference=root+'2022/09/cropped-Frontal-Tarjetas-MURUS-st.png';

export const videoPosterReferences={
  walkthrough:root+'2023/01/Portada-de-video-2.1-2-scaled.jpg',
  home:root+'2022/10/Portada-de-video-2.1-2-scaled.jpg',
  alternate1:root+'2022/10/Portada-de-video-3-2-scaled.jpg',
  alternate2:root+'2022/10/Portada-de-video-4-2-scaled.jpg'
};
// ID confirmed in the original capture (home and servicios resource inventory).
export const walkthroughUrl='https://www.youtube.com/embed/hlRDozOBjfU';

// Five homepage panels identified by computed background URLs in the motion inventory.
export const homePanelReferences:Record<string,string>={
  '/':root+'2023/09/Para-insta-4-1.jpg',
  '/servicios/':root+'2023/09/G-House.jpg',
  '/blog/':coverReferences['/blog/'],
  '/galeria/':coverReferences['/galeria/'],
  '/contacto/':coverReferences['/contacto/']
};
