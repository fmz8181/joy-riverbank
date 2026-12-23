// Game revision e4d133a364ba
// One self-contained page. Only cache this game's own navigation.
const home = new URL('./', self.location.href)
const cacheName = 'joy-page:' + home.pathname

async function refresh() {
  const response = await fetch(home.href, {cache:'no-cache',credentials:'omit'})
  if (!response.ok || response.redirected) throw Error('Game not available')
  const copy = response.clone()
  const html = await copy.text()
  if (!html.includes('<canvas id="scene"') || !html.includes('</html>')) throw Error('Incomplete game')
  const cache = await caches.open(cacheName)
  await cache.put(home.href,response.clone())
  return response
}
self.addEventListener('install',event=>{
  event.waitUntil(refresh().then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const request=event.request
  const url=new URL(request.url)
  if(request.mode!=='navigate'||url.origin!==home.origin||
    ![home.pathname,home.pathname+'index.html'].includes(url.pathname))return
  const fresh=refresh()
  event.waitUntil(fresh.then(()=>{},()=>{}))
  event.respondWith((async()=>{
    const saved=await caches.match(home.href,{cacheName})
    if(!saved)return fresh
    return Promise.race([fresh.catch(()=>saved),new Promise(done=>setTimeout(()=>done(saved),2200))])
  })())
})
