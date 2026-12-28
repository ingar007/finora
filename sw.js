/* Finora: funciona sem internet e recebe o "Compartilhar" do celular.
   O que é compartilhado fica guardado no aparelho até o Finora abrir; nada é enviado. */
const PAGINAS = 'finora-paginas-3', CAIXA = 'finora-compartilhado', SITE = 'finora-site.html', ESPERA = 2500;
/* tudo já na primeira visita, para abrir sem internet; um ícone que falhe não atrapalha a página */
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(PAGINAS).then(c => Promise.all(['./', 'index.html', SITE, 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'].map(a => c.add(a).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('finora-paginas-') && k !== PAGINAS).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function receber(pedido){
  try {
    const f = await pedido.formData(), c = await caches.open(CAIXA);
    const texto = ['titulo', 'texto'].map(k => f.get(k)).filter(v => typeof v === 'string' && v).join(' ').slice(0, 2000);
    const a = f.get('arquivo');
    if (texto) await c.put('texto', new Response(texto));
    if (a && a.size && a.size < 15e6) await c.put('arquivo', new Response(a, {headers:{'content-type':a.type || 'application/octet-stream', 'x-nome':encodeURIComponent(a.name || 'comprovante')}}));
  } catch (e) {}
  return Response.redirect('./#pessoal/inicio', 303);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/compartilhar')) return e.respondWith(receber(e.request));
  if (e.request.method !== 'GET') return;
  e.respondWith(abrir(e, u));
});
/* a versão nova, se a internet responder logo. Se demorar, abre a cópia guardada e a nova chega por trás, para a próxima vez */
async function abrir(e, u){
  const chave = u.origin + u.pathname, guardada = await caches.match(chave);
  const nova = fetch(e.request).then(async r => { if (r.ok && !r.redirected) { const c = await caches.open(PAGINAS); await c.put(chave, r.clone()); } return r; });
  e.waitUntil(nova.catch(() => {}));
  if (!guardada) return nova.catch(() => Response.error());
  /* a página de entrada só leva ao site: não precisa esperar */
  if (u.pathname.endsWith('/') || u.pathname.endsWith('/index.html')) return guardada;
  return Promise.race([nova.then(r => r.ok ? r : guardada).catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), ESPERA))]);
}
