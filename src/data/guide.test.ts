import { describe, it, expect } from 'vitest';
import { cover, guide, guideEntry, searchGuide } from './guide';
import { CURATED_MAP_POINTS } from './map-landmarks';
import { localImage } from './editorial';

describe('Guia da cidade', () => {
  it('liga cada referência a uma ficha editorial e à fotografia correspondente', () => {
    expect(guide.map(p=>p.slug).sort()).toEqual(CURATED_MAP_POINTS.map(p=>p.id).sort());
    expect(guideEntry('museu-regional-sao-joao-del-rei')?.photo).toBe('museum');
    expect(guideEntry('museu-ferroviario-estacao-efom')?.photo).toBe('station');
    expect(guideEntry('centro-cultural-ufsj-solar-baronesa')?.caption).toMatch(/Entorno/);
    expect(localImage('museum')).toBe('/fotos/museum.jpg');
    expect(guideEntry('desconhecido')).toBeUndefined();
  });
  it('busca sem acentos, por endereço e por tema', () => {
    expect(searchGuide([],'sao francisco','historia',[])).toHaveLength(1);
    expect(searchGuide([],'frei orlando','todos',[])[0].slug).toBe('igreja-sao-francisco-de-assis-sjdr');
    expect(searchGuide([],'frei orlando','experiencias',[])).toHaveLength(0);
  });
  it('encontra a Maria-Fumaça com e sem acento ou hífen', () => {
    for (const query of ['Maria-Fumaça', 'maria fumaca', 'maria  fumaça']) {
      expect(searchGuide([], query, 'todos', []).map(p => p.slug)).toEqual(['museu-ferroviario-estacao-efom']);
    }
  });
  it('escolhe a primeira foto utilizável sem reordenar os dados', () => {
    const place_photos=['c.jpg','b.jpg',''].map((storage_path,i)=>({storage_path,alt_text:'Foto',position:3-i}));
    expect(cover({place_photos})?.storage_path).toBe('b.jpg');
    expect(place_photos[0].storage_path).toBe('c.jpg');
    expect(cover({place_photos:[]})).toBeUndefined();
  });
});
