// Small, two-dimensional travel illustrations. All labels live in the parent links.
export function BellMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 44 48" fill="none" width="40" height="44">
      <path fill="currentColor" d="M1 46V24C1 13 8 6 18 4l4-4 4 4c10 2 17 9 17 20v22z" />
      <path stroke="#fff9ed" strokeWidth="1.5" d="M6 46V24a16 16 0 1 1 32 0v22" />
      <g transform="rotate(14 22 28)" fill="#ffb744">
        <circle cx="22" cy="38" r="3.2" />
        <path d="M20 17v-1a2 2 0 0 1 4 0v1c9 2 5 11 10 15l-1 3H11l-1-3c5-4 1-13 10-15Z" />
        <path stroke="#173651" strokeWidth="1.45" d="M12 31h20M16 28q1-6 3-7" />
      </g>
    </svg>
  );
}

export function Skylight() {
  return <svg className="postcard-sky" viewBox="0 0 360 166" aria-hidden="true" fill="none">
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.1" transform="translate(-6 9) scale(.91)">
      <path d="M18 106q8-2 14 5 3-8 14-11m-2 26q7-2 11 3 1-6 9-9M30 86q6 0 9 5 4-6 10-5" />
    </g>
    <g transform="translate(318 112) scale(.85)" stroke="#d78318" strokeLinecap="round">
      <circle r="13" fill="#ffba39" stroke="none"/>
      <path strokeWidth="2.6" d="M0-18v-9m9 11 4-7m3 14 8-5m-6 14h9M16 9l7 4M9 16l5 9M0 18v8m-9-10-4 7m-3-14-8 4m6-13h-8m10-9-8-5m15-2-4-8"/>
    </g>
  </svg>;
}

export type Drawing = 'church' | 'paper' | 'train' | 'hills';

const drawings = {
  church: (
    <>
      <circle cx="47" cy="24" r="16" fill="#ffca5b" stroke="none"/>
      <path fill="#fff5df" d="M12 53V20h11v11c5 0 8-4 11-10 3 6 6 10 11 10V20h11v33Z"/>
      <path fill="#ed673f" d="M11 21q0-6 6-11 6 5 7 11zm33 0q1-6 7-11 6 5 6 11zM24 30q6-1 10-10 5 9 10 10v4q-7-1-10-7-4 6-10 7z"/>
      <path d="M17 7v4m34-4v4M34 14v7m-3-4h6M9 53h50M12 32h11m22 0h11M12 36h11m22 0h11M23 30v23m22-23v23"/>
      <path fill="currentColor" d="M16 29v-3a1.5 1.5 0 0 1 3 0v3zm33 0v-3a1.5 1.5 0 0 1 3 0v3zM30 53v-8a4 4 0 0 1 8 0v8z"/>
      <circle cx="34" cy="34.8" r="2.5" fill="#76acb6"/>
      <path stroke="#bf4826" d="M17.5 40v4m33-4v4"/>
    </>
  ),
  paper: (
    <g transform="rotate(-7 34 30)">
      <path fill="#fff7df" d="m6 16 18-5 19 7 16-4 3 34-18 5-20-7-18 4z"/>
      <path fill="#9bcebe" d="M24 11v35l20 7-1-35z"/>
      <path stroke="#619e89" strokeWidth="4" d="m10 27 6-5 4 1m28 23 9-5" />
      <path stroke="#ec8e34" strokeWidth="3" d="m10 46 10-3m8 0 11 4"/>
      <path strokeDasharray="2 4" strokeWidth="2" d="M14 36c8-9 19 7 25-4q3-5-6-8t8-5"/>
      <circle cx="14" cy="36" r="2.6" fill="#ffbc39"/>
      <path fill="#ef6740" d="M49 34q-10-11-10-18a10 10 0 1 1 20 0q0 7-10 18Z"/>
      <circle cx="49" cy="16" r="4" fill="#fff7db"/>
    </g>
  ),
  train: (
    <>
      <path fill="#b8dcec" stroke="none" d="M14 14q-3-4 2-7 4-3 9 0 5-6 11-2 8-3 12 5 0 6-9 4-5 5-12 0-7 3-13 0"/>
      <path fill="#294865" d="M15 30v-6l-3-5h13l-3 5v6m7 2v-8h7v8"/>
      <path fill="#ef6640" d="M39 42V19h17v23M36 19v-3h23v3z"/>
      <path fill="#fff6dd" d="M44 24h7v10h-7z"/>
      <path fill="#477f9c" d="M12 29h27v13H12zm1 13h45v5H10z"/>
      <path stroke="#ffd370" strokeWidth="2.5" d="M16 34h20"/>
      <path fill="#ed6d36" d="m12 42-8 9h9z"/>
      <circle cx="12" cy="32" r="4.3" fill="#ffca57"/>
      <path d="M4 54h59"/>
      {[21,34,49].map(x => <g key={x}><circle fill="currentColor" cx={x} cy="47" r="6.3"/>
        <circle cx={x} cy="47" r="3.7" fill="#fff4da"/></g>)}
      <path d="M21 47h28" stroke="#cd4e27" strokeWidth="2.4"/>
    </>
  ),
  hills: (
    <>
      <circle cx="20" cy="21" r="11" fill="#ffbf3e" stroke="none"/>
      <path d="M4 39 18 24l6 5L37 14l25 29-29 12z" fill="#7db7bf"/>
      <path d="m27 26 10-12 9 11-6-2-4 5-4-4-4 3" fill="#fffaf0"/>
      <path d="M4 39q14-12 28-3t30 7L33 55Z" fill="#4f9c7d"/>
      <path d="M33 55 4 39v5l29 15 29-12v-4z" fill="#f3b041"/>
      <path d="M32 50q12-4 1-8t8-6" stroke="#fff2ca" strokeWidth="3.3"/>
      <path d="M49 37c-1-3-11-13-11-20a11 11 0 1 1 22 0c0 7-10 17-11 20z" fill="#ed613a"/>
      <circle cx="49" cy="17" r="4.2" fill="#fff6df"/>
    </>
  ),
};

export function CityDrawing({ name }: { name: Drawing }) {
  return (
    <svg viewBox="0 0 68 64" width="68" height="64" aria-hidden="true" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {drawings[name]}
    </svg>
  );
}
