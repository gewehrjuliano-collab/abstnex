// Cloudflare Pages • Abstnex
const host = 'abstnex.pages.dev';
const events = ['vsl','play','cta_visible','watched','cta','sales','advance','checkout','kit1','kit3','kit5','kit12','popup'];
const dateBR = () => new Date(Date.now()-10800000).toISOString().slice(0,10);
const response = (body, status=200, type='text/plain') => new Response(body,{status,headers:{
  'Content-Type':type+'; charset=utf-8','Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'"
}});
// Keep browser code as text so the Worker bundler cannot inject runtime helpers.
const tracker = String.raw`function track(page) {
  if (navigator.webdriver || window.top!==window.self) return;
  let s={}, key='abstnex-funil-v1';
  function send(event, repeat=false) {
    const now=Date.now(),day=new Date(now-10800000).toISOString().slice(0,10);
    try {s=JSON.parse(sessionStorage.getItem(key))||s} catch {}
    if(s.day!==day || now-s.time>1800000) s={day};
    const hit=repeat||!s[event];
    s.time=now;s[event]=1;
    try {sessionStorage.setItem(key,JSON.stringify(s))} catch {}
    if(hit) fetch('/_visita',{method:'POST',body:event,keepalive:true,credentials:'omit',referrerPolicy:'origin'}).catch(()=>{});
  }
  function open(){
    if(document.visibilityState!=='visible') return;
    send(page);
    if(page==='sales' && s.vsl && s.cta) send('advance');
  }
  open();document.addEventListener('visibilitychange',open);
  const v=document.querySelector('video');
  if(page==='vsl' && v){
    v.addEventListener('playing',()=>{send('vsl');send('play')});
    const update=()=>{
      if(!Number.isFinite(v.duration)||!v.duration)return;
      if(v.currentTime>=v.duration*.75 && !s.cta_visible)send('cta_visible');
      if(!s.watched){
        let seconds=0;
        const ranges=v.played;
        for(let i=0;i<ranges.length;i++)seconds+=ranges.end(i)-ranges.start(i);
        if(seconds>=v.duration*.75)send('watched');
      }
    };
    for(const name of ['timeupdate','ended','seeked'])v.addEventListener(name,update);
  }
  function click(e){
    if(!e.isTrusted || (e.type==='auxclick' && e.button!==1))return;
    const a=e.target.closest('a');
    if(!a)return;
    if(page==='vsl' && /^\/vendas(?:\.html)?\/?$/.test(a.pathname)){send('vsl');send('cta');return}
    if(page!=='sales'||a.hostname!=='ev.braip.com')return;
    const popup=a.closest('#promo-trimestral'), kit=popup?'3':a.dataset.kit;
    if(!['1','3','5','12'].includes(kit))return;
    send('sales');send('checkout');send('kit'+kit,true);
    if(popup)send('popup',true);
  }
  for(const name of ['click','auxclick'])document.addEventListener(name,click,true);
}`;
function dashboard(rows,days){
  const sum=k=>rows.reduce((a,b)=>a+Number(b[k]||0),0);
  const rate=(x,y)=>y?(100*x/y).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—';
  const bar=(name,n,total)=>'<article><div>'+name+'<b>'+n+' · '+rate(n,total)+'</b></div><meter min="0" max="'+Math.max(total,1)+'" value="'+n+'"></meter></article>';
  const kits=[1,3,5,12], clicks=kits.reduce((a,k)=>a+sum('kit'+k),0);
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Abstnex | Funil</title>
<style>*{box-sizing:border-box}body{margin:auto;max-width:920px;padding:24px 4%;background:#f3f6f3;color:#123a2b;font:15px/1.5 system-ui}header{letter-spacing:3px;font-weight:bold}h1{margin:6px 0}h2{font-size:19px;margin:0 0 12px}a{display:inline-block;padding:8px 14px;color:#153e32;text-decoration:none;border-radius:20px}a.active{background:#114934;color:white}section{background:white;border:1px solid #dfe9e2;padding:20px;border-radius:18px;margin:16px 0;overflow:auto}.hero{background:#103b2c;color:white;display:flex;gap:16px;flex-wrap:wrap;justify-content:space-between}.hero b{display:block;font-size:32px;color:#acfac9}article div{display:flex;justify-content:space-between;gap:8px}b{white-space:nowrap}meter{display:block;width:100%;height:16px;margin:3px 0 10px}meter::-webkit-meter-optimum-value{background:#239767}table{width:100%;text-align:right;border-collapse:collapse;white-space:nowrap}td,th{padding:7px;border-bottom:1px solid #eee}small{color:#52685f}</style>
<form method="post" action="/painel" style="float:right"><button name="sair" style="padding:7px 15px;cursor:pointer">Sair</button></form><header>ABSTNEX</header><h1>Visão do funil</h1>
${[1,7,30,90].map(n=>'<a class="'+(n===days?'active':'')+'" href="?dias='+n+'">'+(n===1?'Hoje':n+' dias')+'</a>').join('')}
<section class="hero"><div>Visitas à VSL<b>${sum('vsl')}</b></div><div>Avanço para vendas<b>${rate(sum('advance'),sum('vsl'))}</b></div><div>Visitas a vendas<b>${sum('sales')}</b></div><div>Cliques nos kits<b>${clicks}</b></div></section>
${rows.length?'':'Aguardando as primeiras visitas.'}
<section><h2>Da VSL à oferta</h2>
${[['play','Iniciaram o vídeo'],['cta_visible','Chegaram à marca de 75%'],['watched','Assistiram a 75% ou mais'],['cta','Clicaram no botão da VSL'],['advance','Abriram vendas após o clique']].map(([k,l])=>bar(l,sum(k),sum('vsl'))).join('')}
<small>Percentuais sobre as visitas à VSL. Avançar o vídeo pode liberar o botão. O tempo assistido soma trechos distintos reproduzidos no mesmo carregamento.</small></section>
<section><h2>Interesse por kit</h2>${kits.map(k=>bar(k+(k===1?' frasco':' frascos'),sum('kit'+k),clicks)).join('')}
<p>Do pop-up de 3 frascos: <b>${sum('popup')}</b> cliques, já incluídos acima.</p>
<small>${sum('checkout')} de ${sum('sales')} visitas à página de vendas clicaram em algum kit (${rate(sum('checkout'),sum('sales'))}). Cliques incluem repetições e não confirmam compras.</small></section>
<section><h2>Por dia</h2><table><tr><th>Data</th><th>VSL</th><th>Play</th><th>75% vistos</th><th>Botão</th><th>Avanços</th><th>Vendas¹</th><th>Cliques</th></tr>
${rows.map(r=>'<tr><td>'+r.day.split('-').reverse().join('/')+'</td>'+[r.vsl,r.play,r.watched,r.cta,r.advance,r.sales,kits.reduce((a,k)=>a+r['kit'+k],0)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</table>
<small>¹ Visitas à página de vendas, inclusive acessos diretos. Apenas dias com atividade.</small></section>
<small>Horário de Brasília · Uma visita por aba até 30 minutos de inatividade ou a virada do dia. Dados agregados desde a ativação. Atualize para consultar novamente.</small></html>`;
}
let ready;
async function database(db){
  if(!ready){await db.prepare('CREATE TABLE IF NOT EXISTS diario(day TEXT PRIMARY KEY,'+events.map(k=>k+' INTEGER NOT NULL DEFAULT 0').join(',')+')').run();ready=true;}

}
export default {async fetch(req,env){
  const u=new URL(req.url),path=u.pathname;
  if(path==='/_visita'){
    if(u.hostname!==host||req.method!=='POST'||req.headers.get('Origin')!==u.origin||Number(req.headers.get('Content-Length')||0)>32)return response('',403);
    const k=await req.text();
    if(!events.includes(k))return response('',400);
    await database(env.VISITAS);
    await env.VISITAS.prepare('INSERT INTO diario(day,'+k+') VALUES (?,1) ON CONFLICT(day) DO UPDATE SET '+k+'='+k+'+1').bind(dateBR()).run();
    return response(null,204);
  }
  if(path==='/painel'||path==='/painel/'){
    if(u.hostname!==host||!env.PAINEL_SENHA)return response('Painel aguardando configuração privada.',503);
    const name='__Host-abstnex';
    const login=(error='')=>response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Entrar | Abstnex</title>
<style>*{box-sizing:border-box}body{margin:0;background:#103b2c;color:#163e31;font:16px/1.5 system-ui;display:grid;min-height:100dvh;place-items:center;padding:18px}main{background:#f9fcfa;border-radius:22px;padding:clamp(22px,6vw,38px);width:min(100%,410px)}b{letter-spacing:4px;font-size:13px;color:#24754a}h1{margin:8px 0 24px;font-size:27px}input,button{display:block;width:100%;padding:14px;border:1px solid #9fb6a9;border-radius:10px;font:inherit;margin:6px 0 16px}button{background:#12613e;color:white;font-weight:700;cursor:pointer}p{color:#a12920}small{color:#496455}</style>
<main><b>ABSTNEX</b><h1>Painel de visitas</h1><form method="post" action="/painel"><label>Senha do painel<input type="password" name="senha" autocomplete="current-password" required maxlength="512"></label>${error?'<p role="alert">'+error+'</p>':''}<button>Entrar</button></form><small>Use a senha cadastrada no Cloudflare para este painel.</small></main></html>`,error?401:200,'text/html');
    const enc=new TextEncoder();
    const redirect=(value,age)=>{const r=response(null,303);r.headers.set('Location','/painel');r.headers.set('Set-Cookie',name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age);return r};
    const sign=async stamp=>{
      const key=await crypto.subtle.importKey('raw',enc.encode(env.PAINEL_SENHA),{name:'HMAC',hash:'SHA-256'},false,['sign']);
      return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode('abstnex/painel/'+stamp)))));
    };
    if(req.method==='POST'){
      if(req.headers.get('Origin')!==u.origin || !req.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded') || Number(req.headers.get('Content-Length'))>8192)return response('Solicitação inválida',403);
      const form=new URLSearchParams(await req.text());
      if(form.has('sair'))return redirect('',0);
      const hash=x=>crypto.subtle.digest('SHA-256',enc.encode(x));
      if(!crypto.subtle.timingSafeEqual(await hash(form.get('senha')||''),await hash(env.PAINEL_SENHA)))return login('Senha incorreta. Confira as letras maiúsculas e os espaços.');
      const stamp=String(Date.now()+28800000);
      return redirect(stamp+'.'+await sign(stamp),28800);
    }
    const cookie=(req.headers.get('Cookie')||'').split(/;\s*/).find(c=>c.startsWith(name+'='))?.slice(name.length+1)||'';
    const [stamp,sig]=cookie.split('.');
    if(!/^\d{13}$/.test(stamp)||Number(stamp)<=Date.now()||sig!==await sign(stamp))return login();
    const days=[1,7,30,90].find(n=>n===Number(u.searchParams.get('dias')))||7;
    await database(env.VISITAS);
    const {results}=await env.VISITAS.prepare("SELECT * FROM diario WHERE day>=date(?,?) ORDER BY day DESC").bind(dateBR(),'-'+(days-1)+' days').all();
    return response(dashboard(results,days),200,'text/html');
  }
  const page=['/','/index.html','/index'].includes(path)?'vsl':['/vendas','/vendas.html','/vendas/'].includes(path)?'sales':null;
  const res=await env.ASSETS.fetch(req);
  if(!page||req.method!=='GET'||u.hostname!==host||res.status!==200||!res.headers.get('content-type')?.includes('text/html'))return res;
  return new HTMLRewriter().on('body',{element(el){el.append('<script>('+tracker+')("'+page+'")</script>',{html:true})}}).transform(res);
}};
