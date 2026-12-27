/* Finora: funciona sem internet e recebe o "Compartilhar" do celular.
   O que é compartilhado fica guardado no aparelho até o Finora abrir; nada é enviado. */
const PAGINAS = 'finora-paginas-1', CAIXA = 'finora-compartilhado';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(PAGINAS).then(c => c.add('./')).catch(() => {})); });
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
  /* primeiro a internet, para sempre abrir a versão nova; sem internet, a última guardada */
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !r.redirected) { const copia = r.clone(); caches.open(PAGINAS).then(c => c.put(e.request, copia)); } return r; }).catch(async () => (await caches.match(e.request, {ignoreSearch:true})) || Response.error()));
});
