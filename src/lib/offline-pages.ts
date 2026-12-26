/** The only app-shell service worker registrar. Never runs during SSR. */
export async function registerOfflinePages(){
 if(!('serviceWorker' in navigator))return;
 const host=window.location.hostname.toLowerCase();
 const label=host.split('.')[0]??'';
 const preview=/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label)&&['.lovable.app','.gpt-eng.com','.gptengineer.run'].some(s=>host.endsWith(s));
 const refused=!import.meta.env.PROD||window.self!==window.top||preview||/^project--.+-dev\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host)||['lovableproject.com','lovableproject-dev.com','beta.lovable.dev'].some(s=>host===s||host.endsWith('.'+s))||new URLSearchParams(window.location.search).get('sw')==='off';
 if(refused){
  for(const reg of await navigator.serviceWorker.getRegistrations()){
   const url=reg.active?.scriptURL??reg.waiting?.scriptURL??reg.installing?.scriptURL;
   if(url&&new URL(url).pathname==='/sw.js')await reg.unregister();
  }
  return;
 }
 const reg=await navigator.serviceWorker.register('/sw.js');
 await navigator.serviceWorker.ready;
 try{const cache=await caches.open(`workbox-runtime-${reg.scope}`);if(!(await cache.match(location.pathname)))await cache.add(location.pathname);}catch{/* First visit can be retried online. */}
}
