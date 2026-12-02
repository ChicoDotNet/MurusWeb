import notice from './privacy-notice.json';
export function PrivacyNotice(){
  if(!notice.approved)return <p>El aviso definitivo está pendiente de aprobación. La captura de datos está deshabilitada. Para consultas, utiliza los datos de contacto publicados.</p>;
  return <div className="privacy-notice"><p>Versión: {notice.version}</p>{notice.sections.map(s=><section key={s.title}><h2>{s.title}</h2>{s.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</section>)}</div>;
}
