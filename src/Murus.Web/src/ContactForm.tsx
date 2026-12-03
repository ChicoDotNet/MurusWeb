import { useEffect,useState,useRef,type FormEvent } from 'react';
type Config={leadCaptureEnabled:boolean;privacyNoticeVersion:string};
export function ContactForm({home=false}:{home?:boolean}){
  const Heading=home?'h3':'h2';
  const [config,setConfig]=useState<Config|null>(null);
  const [status,setStatus]=useState<'idle'|'sending'|'success'|'error'>('idle');
  const [feedback,setFeedback]=useState('');
  const errorSummary=useRef<HTMLParagraphElement>(null);
  const [errors,setErrors]=useState<Record<string,string[]>>({});
  const retry=useRef<{payload:string;id:string}|null>(null);
  const busy=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/config',{signal:controller.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then((c:Config)=>setConfig(c)).catch(()=>{if(!controller.signal.aborted)setConfig({leadCaptureEnabled:false,privacyNoticeVersion:''});});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{if(status==='error')errorSummary.current?.focus();},[status]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy.current||!config?.leadCaptureEnabled||!config.privacyNoticeVersion)return;
    const form=e.currentTarget, data=new FormData(form);
    const params=new URLSearchParams(location.search);
    const body={name:String(data.get('name')||''),email:String(data.get('email')||''),phone:String(data.get('phone')||''),message:String(data.get('message')||''),privacyAccepted:data.get('privacy')==='on',privacyNoticeVersion:config.privacyNoticeVersion,website:String(data.get('website')||''),utmSource:(params.get('utm_source')||'').slice(0,200),utmMedium:(params.get('utm_medium')||'').slice(0,200),utmCampaign:(params.get('utm_campaign')||'').slice(0,200)};
    const payload=JSON.stringify(body);
    if(retry.current?.payload!==payload)retry.current={payload,id:crypto.randomUUID()};
    busy.current=true;setStatus('sending');setErrors({});setFeedback('Enviando mensaje…');
    try{
      const requestId=retry.current.id;
      const response=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,requestId}),signal:AbortSignal.timeout(20000)});
      const problem=await response.json().catch(()=>null);
      if((response.status===201||response.status===200)&&problem?.id===requestId){setStatus('success');setFeedback('Gracias. Tu mensaje fue recibido.');retry.current=null;form.reset();return;}
      if(response.status===409)retry.current=null;
      if(response.status===400&&problem?.errors)setErrors(problem.errors);
      setStatus('error');setFeedback(response.status===409?'La solicitud cambió. Vuelve a enviarla.':response.status===429?'Demasiados intentos. Vuelve a intentar en un minuto.':response.status===400?'Revisa los campos señalados.':'No pudimos guardar tu mensaje. Intenta nuevamente.');
    }catch{setStatus('error');setFeedback('No pudimos confirmar el envío. Puedes intentar nuevamente sin duplicarlo.');}
    finally{busy.current=false;}
  }
  const fieldError=(key:string)=>errors[key]?.join(' ');
  return <form className="contact-form" onSubmit={submit} aria-labelledby="contact-title">
    <Heading id="contact-title">Hablemos de tu proyecto</Heading>
    {config&&!config.leadCaptureEnabled&&<p>Por el momento, contáctanos directamente por correo o teléfono.</p>}
    <fieldset disabled={!config?.leadCaptureEnabled||!config.privacyNoticeVersion||status==='sending'}>
      {([{key:'name',label:'Nombre completo',type:'text',auto:'name',max:120},{key:'email',label:'Correo electrónico',type:'email',auto:'email',max:254},{key:'phone',label:'Teléfono',type:'tel',auto:'tel',max:30}] as const).map(f=><div className="field" key={f.key}><label htmlFor={'lead-'+f.key}>{f.label}</label><input id={'lead-'+f.key} name={f.key} type={f.type} autoComplete={f.auto} required maxLength={f.max} aria-invalid={!!fieldError(f.key)} aria-describedby={fieldError(f.key)?f.key+'-error':undefined}/>{fieldError(f.key)&&<span id={f.key+'-error'} className="field-error">{fieldError(f.key)}</span>}</div>)}
      <div className="field"><label htmlFor="lead-message">Mensaje</label><textarea id="lead-message" name="message" required minLength={5} maxLength={4000} rows={6} aria-invalid={!!fieldError('message')} aria-describedby={fieldError('message')?'message-error':undefined}/>{fieldError('message')&&<span id="message-error" className="field-error">{fieldError('message')}</span>}</div>
      <div hidden aria-hidden="true"><label htmlFor="lead-website">Sitio web (dejar vacío)</label><input id="lead-website" name="website" tabIndex={-1} autoComplete="off"/></div>
      <div className="consent"><input id="lead-privacy" name="privacy" type="checkbox" required aria-describedby={fieldError('privacyAccepted')?'privacy-error':undefined}/><label htmlFor="lead-privacy">He leído y acepto el aviso de privacidad.</label></div><a href="/privacidad/" target="_blank" rel="noopener">Consultar aviso de privacidad (abre otra pestaña)</a>
      {fieldError('privacyAccepted')&&<span id="privacy-error" className="field-error">{fieldError('privacyAccepted')}</span>}
      <button type="submit">{status==='sending'?'Enviando…':'Enviar mensaje'}</button>
    </fieldset>
    <p ref={errorSummary} tabIndex={-1} role="status" aria-live="polite" className={status==='error'?'field-error':''}>{feedback}</p>
  </form>;
}
