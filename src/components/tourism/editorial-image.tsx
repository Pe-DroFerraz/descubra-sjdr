import { useState } from 'react';
import { commonsCredit, commonsImage, imageSources, localImage, type PhotoKey } from '../../data/editorial';

type Props = { photo: PhotoKey; alt?: string; className?: string; eager?: boolean; credit?: boolean; caption?: string };

export function EditorialImage(props: Props) {
  // The same component is reused by React as the visitor moves between places.
  return <ImageWithFallback key={props.photo} {...props}/>;
}

function ImageWithFallback({photo, alt, className='', eager=false, credit=true, caption}: Props) {
  const [attempt, setAttempt] = useState(0);
  const illustration = attempt === 2;
  const source = imageSources[photo];
  const urls = [localImage(photo), commonsImage(photo, eager ? 1280 : 960), '/heritage.svg'];
  return <div className={'visual-photo '+className}>
    <img src={urls[attempt]} alt={illustration ? 'Ilustração do patrimônio local' : (alt ?? source.alt)}
      loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={illustration ? undefined : () => setAttempt(attempt+1)} />
    {caption && !illustration && <span className="photo-context">{caption}</span>}
    {credit && !illustration && <a href={commonsCredit(photo)} target="_blank" rel="noopener noreferrer"
      className="visual-photo-credit" title={source.credit} aria-label={'Créditos da fotografia. '+source.credit}>
      Fotografia · créditos
    </a>}
  </div>;
}
