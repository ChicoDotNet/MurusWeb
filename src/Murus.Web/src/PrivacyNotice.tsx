import notice from './privacy-notice.json';

const fallbackName='Identidad jurídica por confirmar';
const fallbackStatus='Versión para revisión. La captura de datos reales sólo se habilita tras confirmar el responsable y aprobar el aviso.';
// The published .NET route supplies HTML-encoded operator-confirmed identity.
// Read the existing SSR text on hydration, preserving the same content without JS.
function publishedText(id:string,fallback:string){
  return typeof document==='undefined'?fallback:document.getElementById(id)?.textContent??fallback;
}
export function PrivacyNotice(){
  return <div className="privacy-notice">
    <p id="privacy-status">{publishedText('privacy-status',fallbackStatus)}</p>
    <p><strong>Responsable: </strong><span id="privacy-responsible">{publishedText('privacy-responsible',fallbackName)}</span></p>
    <p>Versión: {notice.version}</p>
    {notice.sections.map(s=><section key={s.title}><h2>{s.title}</h2>{s.paragraphs.map((paragraph,i)=><p key={i}>{paragraph}</p>)}</section>)}
  </div>;
}
