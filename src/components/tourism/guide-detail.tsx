import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import { type GuideEntry } from '../../data/guide';
import { CURATED_MAP_POINTS } from '../../data/map-landmarks';
import { visitorGuide } from '../../data/editorial';
import { safeExternalUrl } from '../../lib/tourism';
import { HeritagePhoto } from './heritage-photo';

export function GuideDetail({entry,retry}:{entry:GuideEntry;retry?:()=>void}) {
  const pin=CURATED_MAP_POINTS.find(p=>p.id===entry.slug);
  const officialWebsite=safeExternalUrl(entry.officialWebsite);
  return <article className="page-shell py-10">
    <Link className="text-link" to="/explorar"><ArrowLeft size={16}/> Voltar ao guia</Link>
    <header className="detail-heading"><div>
      <p className="eyebrow">Guia editorial · {entry.type}</p>
      <h1>{entry.title}</h1>
      {pin && <p className="mt-3 flex items-center gap-2 text-sm"><MapPin size={16}/>{pin.description}</p>}
    </div></header>
    <div className="gallery-main">
      <HeritagePhoto slug={entry.slug} alt={entry.title} eager/>
    </div>
    <div className="my-8 max-w-2xl space-y-5 leading-relaxed">
      <p>{entry.description}</p>
      <p className="text-sm" role="status">Você está consultando o guia editorial. Confira horários e condições de visita com o local.</p>
      {retry && <button className="text-link" onClick={retry}>Tentar carregar o catálogo novamente</button>}
      <div className="flex flex-wrap gap-5">
        {pin && <a className="text-link" href={'https://www.google.com/maps/dir/?api=1&destination='+pin.lat+','+pin.lng}
          target="_blank" rel="noreferrer">Como chegar</a>}
        <Link className="text-link" to={'/mapa?local='+encodeURIComponent(entry.slug)}>Ver no mapa</Link>
        {officialWebsite && <a className="text-link" href={officialWebsite} target="_blank" rel="noopener noreferrer">Site oficial</a>}
        <a className="text-link" href={visitorGuide} target="_blank" rel="noreferrer">Guia do Museu Regional</a>
      </div>
    </div>
  </article>;
}
