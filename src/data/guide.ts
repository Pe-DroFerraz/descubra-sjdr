import type {PhotoKey} from './editorial';
import type {Place} from './schema';
import {CURATED_MAP_POINTS} from './map-landmarks';
import {normalize} from '../lib/tourism';

export type GuideEntry = {
  slug:string; title:string; type:string; description:string; photo:PhotoKey; interest:string;
  caption?:string; officialWebsite?:string;
};

// These editorial texts have a separate lifecycle from the live catalog.
// No operational data, opening times, sales or event dates are synthesized here.
export const guide: GuideEntry[] = [
  {slug:'igreja-sao-francisco-de-assis-sjdr',title:'Igreja de São Francisco de Assis',type:'Patrimônio religioso',description:'Observe a fachada e os jardins da Praça Frei Orlando. Celebrações e obras podem restringir a entrada no templo.',photo:'praca',interest:'historia'},
  {slug:'catedral-nossa-senhora-do-pilar',title:'Catedral Basílica do Pilar',type:'Arte e memória',description:'Na Rua Monsenhor Gustavo, a Catedral de Nossa Senhora do Pilar é uma das referências do patrimônio religioso da cidade.',photo:'catedral',interest:'historia'},
  {slug:'museu-regional-sao-joao-del-rei',title:'Museu Regional',type:'Museus e acervos',description:'No antigo casarão do Comendador Mourão, mobiliário, objetos e arte sacra contam histórias do cotidiano mineiro.',photo:'museum',interest:'cultura',officialWebsite:'https://museuregionaldesaojoaodelrei.museus.gov.br/'},
  {slug:'centro-cultural-ufsj-solar-baronesa',title:'Solar da Baronesa',type:'Cultura e arquitetura',description:'O Centro Cultural da UFSJ ocupa o Solar da Baronesa, nas imediações do Largo do Carmo. Consulte a programação da universidade antes da visita.',photo:'carmo',caption:'Entorno do Solar · Igreja do Carmo',interest:'cultura',officialWebsite:'https://ufsj.edu.br/centrocultural/contato.php'},
  {slug:'museu-ferroviario-estacao-efom',title:'Museu Ferroviário',type:'Trilhos e experiências',description:'Conheça o complexo da antiga Estrada de Ferro Oeste de Minas. O passeio de Maria-Fumaça é operado pela ABPF; consulte a programação e os bilhetes diretamente no canal oficial.',photo:'station',interest:'experiencias',officialWebsite:'https://efom.org.br/informacoes/'},
];
export function guideEntry(slug?: string) {
  return guide.find(item=>item.slug===slug);
}
export function cover(place?: Pick<Place, 'place_photos'>) {
  return place?.place_photos.filter(p=>p.storage_path).sort((a,b)=>a.position-b.position)[0];
}
export function searchGuide(places: Place[], search: string, interest: string, categories: {id:string;slug:string;name:string}[]) {
  const published = new Map(places.map(p=>[p.slug,p]));
  const entries = new Map<string, Omit<GuideEntry, 'photo'>>(guide.map(item=>[item.slug,item]));
  for (const p of places) {
    const curated = guideEntry(p.slug);
    const category = categories.find(c=>c.id===p.category_id);
    entries.set(p.slug,{
      slug:p.slug,title:p.name,type:category?.name ?? curated?.type ?? 'Catálogo turístico',
      description:p.description || curated?.description || p.address || '',
      interest:curated?.interest ?? category?.slug ?? '',
    });
  }
  // “Maria-Fumaça” and “maria fumaca” should find the same railway museum.
  const searchable = (value: string) => normalize(value).replace(/[-‐‑–\s]+/g, ' ');
  const term = searchable(search);
  return [...entries.values()].filter(item=>{
    const place=published.get(item.slug);
    const pin=CURATED_MAP_POINTS.find(p=>p.id===item.slug);
    const curated = guideEntry(item.slug);
    return (interest==='todos'||interest===item.interest) &&
      searchable([item.title,item.type,item.description,place?.address,pin?.description,curated?.title,curated?.description].join(' ')).includes(term);
  }).map(item=>({...item,place:published.get(item.slug)}));
}
