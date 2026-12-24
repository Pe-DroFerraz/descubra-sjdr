import { EditorialImage } from './editorial-image';
import { guideEntry } from '../../data/guide';

export function HeritagePhoto({slug,alt,credit=true,eager=false}:{slug:string;alt:string;credit?:boolean;eager?:boolean}) {
  const entry=guideEntry(slug);
  if (!entry) return <img className="h-full w-full object-cover" src="/heritage.svg" alt="Ilustração do patrimônio local"/>;
  return <EditorialImage photo={entry.photo} alt={entry.caption ?? alt} caption={entry.caption} credit={credit} eager={eager}/>;
}
