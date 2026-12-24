import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Clock3, MapPin, Search, X,
} from 'lucide-react';
import { useCategories, usePlaces } from '../data/queries';
import { commonsCredit, imageSources, journeys, visitorGuide, type PhotoKey } from '../data/editorial';
import { CityDrawing, Skylight } from '../components/tourism/city-art';
import { EditorialImage } from '../components/tourism/editorial-image';
import { Photo, SaveButton } from '../components/tourism/common';
import { cover, searchGuide } from '../data/guide';
import '../styles/city-home.css';

const DestinationMap = lazy(() =>
  import('../components/tourism/destination-map').then(m => ({ default: m.DestinationMap })),
);

const railTour = '/roteiros/guias/trilhos-memorias-e-cidade';
const postcards = [
  { photo: 'rosario', title: '', to: '/mapa' },
  { photo: 'praca', title: 'São Francisco de Assis', to: '/lugares/igreja-sao-francisco-de-assis-sjdr' },
  { photo: 'trem', title: 'Maria-Fumaça', to: railTour },
  { photo: 'museum', title: 'Museu Regional', to: '/lugares/museu-regional-sao-joao-del-rei' },
] as const;
const themes = [
  { label: 'city.history', photo: 'carmo', id: 'historia' },
  { label: 'city.train', photo: 'trem', id: 'experiencias' },
  { label: 'city.culture', photo: 'museum', id: 'cultura' },
  { label: 'city.nature', photo: 'serra', id: 'natureza' },
] as const;
const shortcuts = [
  { icon: 'church', label: 'city.attractions', to: '/explorar' },
  { icon: 'paper', label: 'routes', to: '/roteiros' },
  { icon: 'train', label: 'Maria-Fumaça', to: railTour },
  { icon: 'hills', label: 'city.map3d', to: '/mapa-3d' },
] as const;

function Postcards() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const card = postcards[index];
  const move = (step: number) => setIndex(i => (i + step + postcards.length) % postcards.length);

  function swipe(e: TouchEvent) {
    const origin = start.current;
    start.current = null;
    if (!origin || !e.changedTouches.length) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - origin.x;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(touch.clientY - origin.y) * 1.5) {
      move(dx < 0 ? 1 : -1);
    }
  }

  return (
    <section className="postcard" aria-label={t('city.postcards')}
      onTouchStart={e => {
        const touch = e.touches[0];
        start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchCancel={() => { start.current = null; }}
      onTouchEnd={swipe}
      onKeyDown={e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          move(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      {postcards.map((item, i) => (
        <div key={item.photo} className={'postcard-image shot-' + item.photo} aria-hidden={i !== index}>
          <EditorialImage photo={item.photo} credit={false} eager={i === 0} />
        </div>
      ))}
      <div className={index === 0 ? 'postcard-title' : 'sr-only'}>
        <p>Minas Gerais</p>
        <h1>São João <span>del-Rei</span></h1>
        <Skylight />
      </div>
      <div className="postcard-controls">
        <div aria-live="polite" aria-atomic="true">
          <span className="sr-only">{index + 1} / {postcards.length} </span>
          <Link to={card.to} className="postcard-link">
            <MapPin size={17} aria-hidden="true" />
            {card.title || t('city.center')}
            {index === 0 && <span className="sr-only"> · {t('city.openMap')}</span>}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className="postcard-paging">
          <button type="button" onClick={() => move(-1)} aria-label={t('city.previous')}><ChevronLeft /></button>
          <span aria-hidden="true">{index + 1} / {postcards.length}</span>
          <button type="button" onClick={() => move(1)} aria-label={t('city.next')}><ChevronRight /></button>
        </div>
      </div>
    </section>
  );
}

function CitySearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const places = usePlaces();
  const categories = useCategories();
  const query = search.trim();
  const matches = open && query.length >= 2
    ? searchGuide(places.data ?? [], query, 'todos', categories.data ?? []).slice(0, 4)
    : [];

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate('/explorar' + (query ? '?q=' + encodeURIComponent(query) : ''));
  }

  return (
    <form className="city-search" role="search" onSubmit={submit}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => { if (e.key === 'Escape') { input.current?.focus(); setOpen(false); } }}>
      <Search aria-hidden="true" size={21} />
      <input ref={input} aria-label={t('searchLabel')} value={search} onFocus={() => setOpen(true)}
        onChange={e => { setSearch(e.target.value); setOpen(true); }}
        maxLength={120} autoComplete="off" enterKeyHint="search" placeholder={t('city.search')} />
      {search && <button type="button" aria-label={t('clear')}
        onClick={() => { setSearch(''); input.current?.focus(); }}><X size={17} /></button>}
      <button type="submit" aria-label={t('search')}><ArrowRight size={23} /></button>
      {matches.length > 0 && (
        <nav className="city-matches" aria-label={t('city.suggestions')}>
          {matches.map(item => (
            <Link key={item.slug} to={'/lugares/' + encodeURIComponent(item.slug)}>
              <MapPin size={16} aria-hidden="true"/><span>{item.title}</span><ArrowUpRight size={15} />
            </Link>
          ))}
        </nav>
      )}
    </form>
  );
}

function TourPicker() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);
  const trip = journeys[selected];
  const minutes = trip.stops.reduce((sum, stop) => sum + stop.duration, 0);
  const duration = Math.floor(minutes / 60) + 'h' + (minutes % 60 ? String(minutes % 60).padStart(2, '0') : '');
  return (
    <section className="city-tours" aria-labelledby="tour-title">
      <div className="city-width">
        <div className="city-heading">
          <h2 id="tour-title">{t('city.choose')}</h2>
          <Link to="/planejar">{t('city.planner')} <ArrowUpRight size={17} /></Link>
        </div>
        <div className="tour-options" role="group" aria-labelledby="tour-title">
          {journeys.map((journey, i) => (
            <button key={journey.slug} aria-pressed={i === selected} type="button"
              onClick={() => setSelected(i)}>{t(['city.first', 'city.churches', 'city.rail'][i])}</button>
          ))}
        </div>
        <div className="tour-preview" aria-live="polite">
          <EditorialImage photo={trip.slug === 'primeira-vez-em-sao-joao' ? 'ponte' : trip.image} credit={false}/>
          <div>
            <h3>{trip.title}</h3>
            <p><Clock3 size={16} />{duration} {t('city.time')} · {trip.stops.length} {t('city.stops')}</p>
            <ol>
              {trip.stops.map(stop => (
                <li key={stop.name}>{stop.placeSlug
                  ? <Link to={'/lugares/' + stop.placeSlug}>{stop.name}</Link>
                  : stop.name}</li>
              ))}
            </ol>
            <Link className="tour-open" to={'/roteiros/guias/' + trip.slug}>
              {t('viewRoute')} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function LocalPlaces() {
  const { t } = useTranslation();
  const places = usePlaces();
  const entries = searchGuide(places.data ?? [], '', 'todos', []);
  const published = entries.filter(item => item.place);
  return (
    <section className="city-width city-places" aria-labelledby="places-title">
      <div className="city-heading">
        <h2 id="places-title">{t('city.places')}</h2>
        <Link to={published.length ? '/lugares' : '/explorar'}>{t('viewAll')} <ArrowUpRight size={17}/></Link>
      </div>
      <div className="city-sights">
        {(published.length ? published : entries).slice(0, 3).map(item => (
          <article key={item.slug}>
            <Link to={'/lugares/' + encodeURIComponent(item.slug)}>
              <div><Photo slug={item.slug} path={cover(item.place)?.storage_path} alt="" credit={false}/></div>
              <h3>{item.title} <ArrowUpRight size={19}/></h3>
            </Link>
            {item.place && <SaveButton id={item.place.id} />}
          </article>
        ))}
      </div>
    </section>
  );
}

// Don't pay for Leaflet, the street layer or third-party tiles until the map is nearby.
function CityMap() {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!container.current || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '400px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="city-width city-map" aria-labelledby="city-map-title">
      <div className="city-heading">
        <h2 id="city-map-title">{t('city.mapTitle')}</h2>
        <Link to="/mapa">{t('city.fullMap')} <ArrowUpRight size={17} /></Link>
      </div>
      <div ref={container} className="city-map-frame">
        {visible && <Suspense fallback={<p role="status">{t('loading')}</p>}><DestinationMap compact /></Suspense>}
      </div>
    </section>
  );
}

export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="city-home">
      <Postcards />
      <CitySearch />
      <nav className="city-shortcuts" aria-label={t('city.shortcuts')}>
        {shortcuts.map(item => (
          <Link key={item.icon} to={item.to}>
            <CityDrawing name={item.icon} />{t(item.label)}
          </Link>
        ))}
      </nav>
      <section className="city-width city-themes" aria-labelledby="theme-title">
        <div className="city-heading">
          <h2 id="theme-title">{t('city.themes')}</h2>
          <Link to="/explorar">{t('city.all')} <ArrowUpRight size={17}/></Link>
        </div>
        <div className="city-photos">
          {themes.map(theme => (
            <Link key={theme.id} to={'/explorar?interesse=' + theme.id}>
              <EditorialImage photo={theme.photo} credit={false} />
              <h3>{t(theme.label)}<ArrowUpRight size={19}/></h3>
            </Link>
          ))}
        </div>
      </section>
      <TourPicker />
      <LocalPlaces />
      <CityMap />
      <aside className="city-width city-notes">
        <p>{t('city.note')} <a href={visitorGuide} target="_blank" rel="noopener noreferrer">{t('city.reference')}</a></p>
        <details>
          <summary>{t('city.credits')}</summary>
          {(Object.keys(imageSources) as PhotoKey[]).map(photo => (
            <a key={photo} href={commonsCredit(photo)} target="_blank" rel="noopener noreferrer">
              {imageSources[photo].alt} · {imageSources[photo].credit}
            </a>
          ))}
        </details>
        <div><Link to="/servicos-oficiais">{t('city.services')}</Link><Link to="/anuncie">{t('city.business')}</Link></div>
      </aside>
    </div>
  );
}
