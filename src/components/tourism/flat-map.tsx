import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type L from 'leaflet';
import { addStreets, osmCredit, osmTiles } from './streets';

export type MapPoint = { key: string; name: string; lat: number; lng: number; url: string };

export function pointContent(point: MapPoint) {
  const content = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = point.name;
  const link = document.createElement('a');
  link.href = point.url;
  link.textContent = 'Ver detalhes do lugar →';
  content.append(name, document.createElement('br'), link);
  return content;
}

export function FlatMap({points}: {points: MapPoint[]}) {
  const element = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let map: L.Map | undefined;
    let observer: ResizeObserver | undefined;
    void import('leaflet').then(({default: lib}) => {
      if (!active || !element.current) return;
      const instance = lib.map(element.current, { scrollWheelZoom: false })
        .setView([-21.136, -44.261], 15);
      map = instance;
      addStreets(lib, instance);
      lib.tileLayer(osmTiles, {maxZoom:19, attribution:osmCredit}).addTo(instance);
      for (const p of points) {
        const icon = lib.divIcon({className:'map3d-pin', iconSize:[28,28], html:'●'});
        lib.marker([p.lat,p.lng], {title:p.name, icon})
          .bindPopup(pointContent(p)).addTo(instance);
      }
      observer = new ResizeObserver(() => { if (active) instance.invalidateSize(); });
      observer.observe(element.current);
      setFailed(false);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; observer?.disconnect(); map?.remove(); };
  }, [points]);
  return <div className="map3d-flat-wrap">
    <div ref={element} className="map3d-flat" role="region" title="Mapa de São João del-Rei" aria-label="Mapa plano de São João del-Rei"/>
    {failed && <a className="map3d-status" href="https://www.openstreetmap.org/#map=15/-21.136/-44.261">Abrir mapa no OpenStreetMap</a>}
  </div>;
}
