import 'maplibre-gl/dist/maplibre-gl.css';
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Layers3, MapPinned, RotateCcw, RefreshCw } from 'lucide-react';
import type { Map as TerrainMap } from 'maplibre-gl';
import { usePlaces } from '../data/queries';
import { coordinates } from '../lib/tourism';
import { CURATED_MAP_POINTS } from '../data/map-landmarks';
import { Page } from '../components/tourism/common';
import { FlatMap, pointContent, type MapPoint } from '../components/tourism/flat-map';
import { osmCredit, osmTiles, streetsUrl } from '../components/tourism/streets';

const CENTER: [number, number] = [-44.2605, -21.136];
const CAMERA = { center: CENTER, zoom: 13.65, pitch: 56, bearing: -18 };
const TERRAIN = { source: 'terrain', exaggeration: 1.25 };
const HEIGHTS = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp';

// Original local Terrarium tiles, without resampling. Beyond this area use Mapterhorn.
function transformRequest(url: string) {
  const tile = /^https:\/\/tiles\.mapterhorn\.com\/12\/(154[45])\/(229[34])\.webp$/.exec(url);
  if (!tile) return {url};
  return { url: new URL('/geo/12-' + tile[1] + '-' + tile[2] + '.webp', location.origin).href };
}

type Engine = typeof import('maplibre-gl');
type MountedMap = { instance: TerrainMap; lib: Engine };
type Phase = 'flat' | 'loading' | '3d' | '2d' | 'failed';

export default function Map3D() {
  const element = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [mounted, setMounted] = useState<MountedMap | null>(null);
  const [phase, setPhase] = useState<Phase>('flat');
  const [error, setError] = useState('');
  const [simplified, setSimplified] = useState(false);
  const places = usePlaces();
  const showCanvas = phase === '3d' || phase === '2d';
  const loading = phase === 'loading';
  const points = useMemo<MapPoint[]>(() => {
    const items = new Map<string,MapPoint>(CURATED_MAP_POINTS.map(p=>[
      p.id,{key:p.id,name:p.name,lat:p.lat,lng:p.lng,url:p.href},
    ]));
    for (const place of places.data ?? []) {
      const pos = coordinates(place) ?? items.get(place.slug);
      if (!pos) continue;
      items.set(place.slug,{
        key:place.slug,name:place.name,lat:pos.lat,lng:pos.lng,
        url:'/lugares/' + encodeURIComponent(place.slug),
      });
    }
    return [...items.values()];
  }, [places.data]);

  useEffect(() => {
    if (!attempt || !element.current) return;
    let alive = true;
    let localMap: TerrainMap | undefined;
    let observer: ResizeObserver | undefined;
    let confirmed = false;
    const fail = (message: string) => {
      if (!alive) return;
      alive = false;
      clearTimeout(watchdog);
      setError(message);
      setMounted(null);
      setPhase('failed');
      setAttempt(0);
    };
    // Cover import, WebGL initialization, worker, street data and DEM, including after load.
    const watchdog = setTimeout(() => fail('O relevo demorou para carregar. Você pode continuar no mapa plano.'), 20000);
    async function start() {
      if (!('WebGL2RenderingContext' in window)) {
        fail('Este navegador não oferece WebGL 2. Use o mapa plano ou tente outro dispositivo.');
        return;
      }
      const lib = await import('maplibre-gl');
      if (!alive || !element.current) return;
      lib.setWorkerUrl(mapWorkerUrl);
      const instance = new lib.Map({
        container: element.current,
        ...CAMERA, minZoom: 10, maxZoom: 18, maxPitch: 75,
        canvasContextAttributes: { antialias: false },
        transformRequest,
        style: {
          version: 8,
          sources: {
            basemap: { type: 'raster', tiles: [osmTiles], tileSize: 256, maxzoom: 19, attribution: osmCredit },
            streets: { type:'geojson', data: new URL(streetsUrl,location.origin).href },
            terrain: {
              type: 'raster-dem', tiles: [HEIGHTS], tileSize: 512,
              encoding: 'terrarium', maxzoom: 12,
              attribution: '<a href="https://mapterhorn.com/attribution">© Mapterhorn</a>',
            },
          },
          terrain: TERRAIN,
          layers: [
            { id:'ground', type:'background', paint:{'background-color':'#c9d9c6'} },
            { id:'center', type:'line', source:'streets', paint:{
              'line-color':['match',['get','kind'],'water','#4888aa','main','#b28a55','#fffdf3'],
              'line-width':['match',['get','kind'],'water',5,'main',3,1.7],
            }},
            { id:'streets', type:'raster', source:'basemap' },
            { id:'shadows', type:'hillshade', source:'terrain',
              paint:{'hillshade-exaggeration':0.65} },
          ],
        },
      });
      localMap = instance;
      instance.addControl(new lib.NavigationControl({visualizePitch:true}), 'top-right');
      instance.on('webglcontextlost', () => fail('A exibição 3D foi interrompida. O mapa plano continua disponível.'));
      instance.on('error', event => {
        if (!alive) return;
        // A missing peripheral tile is not a failed terrain. Check the center independently.
        if (/webgl|context lost/i.test(event.error.message)) {
          fail('Este navegador não conseguiu abrir o relevo. O mapa plano continua disponível.');
        } else setSimplified(true);
      });
      const checkTerrain = () => {
        if (!alive || confirmed || instance.getTerrain()?.source !== TERRAIN.source) return;
        // MapLibre returns 0 before a DEM is available. The historic center is above sea level.
        const elevation = instance.queryTerrainElevation(CENTER);
        if (elevation == null || !Number.isFinite(elevation) || elevation <= 0) return;
        confirmed = true;
        instance.off('render', checkTerrain);
        clearTimeout(watchdog);
        setMounted({instance,lib});
        setPhase('3d');
      };
      instance.on('render', checkTerrain);
      observer = new ResizeObserver(() => { if (alive) instance.resize(); });
      observer.observe(element.current);
    }
    void start().catch(() => fail('Não foi possível iniciar o 3D. Verifique o suporte a WebGL 2 ou use o mapa plano.'));
    return () => {
      alive = false;
      clearTimeout(watchdog);
      observer?.disconnect();
      localMap?.remove();
    };
  }, [attempt]);

  useEffect(() => {
    if (!mounted) return;
    const {lib, instance} = mounted;
    const markers = points.map(point => {
      const node = document.createElement('button');
      node.type = 'button';
      node.className='map3d-pin';
      node.textContent='●';
      node.title=point.name;
      node.setAttribute('aria-label', point.name);
      return new lib.Marker({element:node,anchor:'bottom'})
        .setLngLat([point.lng,point.lat])
        .setPopup(new lib.Popup({offset:20}).setDOMContent(pointContent(point)))
        .addTo(instance);
    });
    return () => markers.forEach(marker => marker.remove());
  }, [points,mounted]);

  useEffect(() => {
    // Keep the background map out of the keyboard order when the WebGL map is on top.
    canvas.current?.querySelector('.map3d-flat-wrap')?.toggleAttribute('inert', showCanvas);
  }, [showCanvas]);

  function restart() {
    setError('');
    setSimplified(false);
    setPhase('loading');
    setAttempt(n => n + 1);
  }
  function switchMode() {
    if (!mounted) { restart(); return; }
    const to3d = phase !== '3d';
    try {
      mounted.instance.setTerrain(to3d ? TERRAIN : null);
      mounted.instance.easeTo({pitch:to3d?CAMERA.pitch:0,bearing:to3d?CAMERA.bearing:0,duration:550});
      setPhase(to3d ? '3d' : '2d');
    } catch {
      setMounted(null);
      setError('A troca de visualização falhou. Você pode reabrir o mapa 3D.');
      setPhase('failed');
      setAttempt(0);
    }
  }
  return (
    <Page title="Explore São João em 3D" eyebrow="MAPA E RELEVO"
      description="Gire a câmera para ver o relevo da região. Selecione os marcadores para conhecer os lugares do centro histórico.">
      <section className="map3d-shell" aria-label="Exploração do território em 3D">
        <div className="map3d-toolbar">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <MapPinned size={18}/> São João del-Rei e região
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="map3d-control" onClick={switchMode}
              disabled={loading} aria-pressed={phase==='3d'}>
              <Layers3 size={17}/>
              {loading?'Carregando 3D…':!showCanvas?'Ativar 3D':phase==='3d'?'Ver plano':'Ver 3D'}
            </button>
            <button type="button" className="map3d-control" disabled={!showCanvas}
              onClick={()=>mounted?.instance.easeTo({...CAMERA,pitch:phase==='3d'?CAMERA.pitch:0,bearing:phase==='3d'?CAMERA.bearing:0,duration:550})}>
              <RotateCcw size={16}/> Recentrar
            </button>
          </div>
        </div>
        <div className="visual-map-fallback map3d-stage" ref={canvas}>
          <FlatMap points={points}/>
          {attempt>0 && <div ref={element} className="map3d-canvas map3d-overlay"
            style={{visibility:showCanvas?'visible':'hidden'}} aria-hidden={!showCanvas}
            role="region" aria-label="Mapa 3D interativo de São João del-Rei"/>}
          {loading && <p className="map3d-status" role="status">Preparando o relevo da região…</p>}
          {error && <div className="map3d-status map3d-status-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={restart}><RefreshCw size={15}/> Tentar novamente</button>
          </div>}
        </div>
        {simplified && showCanvas && <p className="map3d-credit" role="status">Alguns detalhes online estão indisponíveis. As ruas do centro e o relevo local estão incluídos no guia.</p>}
        <nav className="map3d-links" aria-label="Lugares no mapa">
          {points.map(point=><Link key={point.key} to={point.url}>{point.name}</Link>)}
        </nav>
        <p className="map3d-credit">Ruas © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. Relevo © <a href="https://mapterhorn.com/attribution">Mapterhorn</a>. As construções não são modeladas em 3D. Fora do centro, consulte o mapa com conexão.</p>
      </section>
      <div className="my-10 grid gap-4 md:grid-cols-2">
        <Link className="feature-link" to="/mapa"><ArrowLeft size={18}/> Mapa interativo com filtros</Link>
        <Link className="feature-link" to="/lugares"><Compass size={18}/> Atrativos e patrimônios</Link>
      </div>
    </Page>
  );
}
