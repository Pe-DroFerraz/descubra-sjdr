import type L from 'leaflet';

// ODbL, © OpenStreetMap contributors. See docs/FONTES_GUIA.md.
export const streetsUrl = '/geo/centro.geojson';
export const osmCredit = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const osmTiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// The local lines sit below the tile pane. They remain visible where no tiles arrived.
export function addStreets(lib: typeof L, map: L.Map) {
  const abort = new AbortController();
  const pane = map.createPane('sjdr-streets');
  pane.style.zIndex = '190';
  pane.style.pointerEvents = 'none';
  const options: L.GeoJSONOptions = {
    interactive: false,
    pane: 'sjdr-streets',
    style(feature) {
      switch (feature?.properties.kind) {
        case 'water': return { color: '#75a8c1', weight: 5 };
        case 'main': return { color: '#b8996b', weight: 3 };
        default: return { color: '#ffffff', weight: 2 };
      }
    },
  };
  map.once('unload', () => abort.abort());
  void fetch(streetsUrl, { signal: abort.signal })
    .then(response => {
      if (!response.ok) throw new Error('Street data unavailable');
      return response.json();
    })
    .then(data => {
      if (!abort.signal.aborted) lib.geoJSON(data, options).addTo(map);
    })
    .catch(() => { /* The independent OSM tile layer and marker list still work. */ });
}
