import { test, expect } from '@playwright/test';

test('homepage provides full editorial experiences when Supabase is offline', async ({page})=>{
  await page.route('http://127.0.0.1:54399/**',route=>route.abort());
  await page.goto('/');
  await expect(page.getByRole('heading',{name:/Uma cidade para sentir/})).toBeVisible();
  await expect(page.getByRole('heading',{name:/Existe um São João/})).toBeVisible();
  await expect(page.locator('.destination-mosaic .visual-photo img')).toHaveCount(4);
  await expect(page.getByRole('link',{name:/Ver mapa da cidade/})).toBeVisible();
  await expect(page.getByRole('link',{name:/Abrir mapa em tela cheia/})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('curated routes and itinerary builder work without a database',async ({page})=>{
  await page.route('http://127.0.0.1:54399/**',route=>route.abort());
  await page.goto('/roteiros');
  await expect(page.getByRole('heading',{name:/Roteiros que/})).toBeVisible();
  await page.getByRole('link',{name:/Explorar roteiro/}).first().click();
  await expect(page.getByText('Passo a passo,')).toBeVisible();
  await expect(page.getByText('4 paradas')).toBeVisible();
  await page.getByRole('checkbox',{name:/Incluir Igreja de São Francisco/}).uncheck();
  await expect(page.getByText('3 paradas')).toBeVisible();
  await page.goto('/planejar');
  await page.getByRole('button',{name:/Encontrar meu roteiro/}).click();
  await expect(page.getByRole('link',{name:/Ver roteiro com/})).toBeVisible();
});

test('map retains an immediately visible flat fallback',async ({page})=>{
  await page.route('http://127.0.0.1:54399/**',route=>route.abort());
  await page.goto('/mapa-3d');
  await expect(page.getByTitle('Mapa de São João del-Rei')).toBeVisible();
  await expect(page.getByRole('button',{name:/Ativar 3D/})).toBeVisible();
});

test('main map is a first-class destination with map filters even when the catalog is offline',async ({page})=>{
  await page.route('http://127.0.0.1:54399/**',route=>route.abort());
  await page.goto('/mapa');
  await expect(page.getByRole('heading',{name:/Descubra a cidade/})).toBeVisible();
  await expect(page.getByRole('region',{name:'Mapa de São João del-Rei com pontos turísticos'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Igrejas',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Igrejas',exact:true}).click();
  await expect(page.getByText('Igreja de São Francisco de Assis',{exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Eventos',exact:true}).click();
  await expect(page.getByText(/Ainda não há eventos futuros publicados/)).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('locally bundled MapLibre renders 3D and toggles terrain with a real Chromium WebGL canvas',async ({page})=>{
  test.setTimeout(90000);
  const networkErrors:string[]=[];
  await page.route('https://**/*',r=>r.abort());
  page.on('requestfailed',request=>{if(/mapterhorn|openstreetmap/.test(request.url()))networkErrors.push(request.url()+': '+(request.failure()?.errorText??''));});
  await page.goto('/mapa-3d');
  await expect(page.getByTitle('Mapa de São João del-Rei')).toBeVisible();
  await page.getByRole('button',{name:'Ativar 3D'}).click();
  try {
    await expect(page.getByRole('button',{name:'Ver plano'})).toBeVisible({timeout:60000});
    await expect(page.locator('.maplibregl-canvas')).toBeVisible();
    // dispatchEvent avoids waiting for a visually stable layout under SwiftShader software GPU.
    await page.getByRole('button',{name:'Ver plano'}).dispatchEvent('click',{timeout:15000});
    const restore=page.getByRole('button',{name:'Ver 3D'});
    await expect(restore).toBeVisible({timeout:10000});
    await restore.click();
    await expect(page.getByRole('button',{name:'Ver plano'})).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.map3d-canvas .map3d-pin')).toHaveCount(5);
    await page.getByRole('button',{name:'Recentrar'}).click();
  } catch(e) {
    console.error('MapLibre tile/network issues:',networkErrors);
    console.error('MapLibre state:',await page.locator('.map3d-status').allTextContents().catch(()=>[]));
    throw e;
  }
});

test('guia em celular abre ficha e volta ao marcador sem Supabase nem imagens externas',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('http://127.0.0.1:54399/**',r=>r.abort());
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/explorar?q=sao%20francisco');
  await expect(page.locator('.editorial-explore-card')).toHaveCount(1);
  await page.getByRole('link',{name:/Conhecer lugar/}).click();
  const photo=page.locator('.gallery-main img');
  await expect(photo).toHaveAttribute('src','/fotos/francisco.jpg');
  await expect.poll(()=>photo.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(900);
  await page.getByRole('link',{name:'Ver no mapa',exact:true}).click();
  await expect(page.locator('.leaflet-popup-content strong')).toContainText('São Francisco');
  await expect(page.locator('.destination-map-canvas .leaflet-pane path').first()).toBeAttached();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('todas as fotografias editoriais são arquivos decodificáveis, sem depender do Commons',async ({page})=>{
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/');
  const sizes=await page.evaluate(async()=>Promise.all(['francisco','pilar','carmo','museum','station','trem','serra'].map(async key=>{
    const image=new Image();
    image.src='/fotos/'+key+'.jpg';
    await image.decode();
    return image.naturalWidth;
  })));
  expect(sizes.every(width=>width>=960)).toBe(true);
  await expect(page.locator('.destination-hero-image img')).toHaveAttribute('src','/fotos/francisco.jpg');
});

test('sem WebGL o mapa permanece navegável e permite uma nova tentativa',async ({page})=>{
  await page.addInitScript(()=>Reflect.deleteProperty(window,'WebGL2RenderingContext'));
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/mapa-3d');
  await page.getByRole('button',{name:'Ativar 3D'}).click();
  await expect(page.getByRole('alert')).toContainText('WebGL');
  await page.getByRole('button',{name:'Tentar novamente'}).click();
  await expect(page.getByRole('button',{name:'Ativar 3D'})).toBeEnabled();
  await expect(page.getByTitle('Mapa de São João del-Rei')).toBeVisible();
  await expect(page.locator('.map3d-flat .leaflet-marker-icon')).toHaveCount(5);
});
