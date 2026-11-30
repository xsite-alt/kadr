/* ADM-START */
/* дополнения: админ-панель, картинка итогов, резервная копия, доступность. Живут в отдельном скрипте: сбой здесь не останавливает основной сайт */
/* ======================= АДМИН-ПАНЕЛЬ (#admin) =======================
   Открывается по ссылке с #admin и только если вы вошли под почтой из ADMIN_EMAILS.
   Панель ничего не меняет в данных, кроме явного «теста записи» (одна служебная запись, которая тут же удаляется). */
const ADMIN_EMAILS=(((document.querySelector('meta[name="admin-email"]')||{}).content)||"").split(",").map(x=>x.trim()).filter(Boolean); /* почта берётся из <meta name="admin-email"> в начале файла */
const admSleep=ms=>new Promise(r=>setTimeout(r,ms));
const admR={tests:[],sweep:[]};
let admTab="full",admRunId=0;
function admAccessGate34() {
const el=$("#adm");if(!el) return;
if(location.hash!=="#admin") {if(!el.hidden) admClose(true);return;}
if(!userEmail) return;
const ok=ADMIN_EMAILS.some(x=>String(x).toLowerCase()===userEmail.toLowerCase());
if(!ok) {history.replaceState(null,"",location.pathname+location.search);toast(ADMIN_EMAILS.length?"Нет доступа":"Панель выключена: впишите «"+userEmail+"» в строку <meta name=\"admin-email\"> в начале index.html");return;}
admOpen();
}
admGate=admAccessGate34;
addEventListener("hashchange",admAccessGate34);
document.addEventListener("adm-worker-version",()=>admHealthReminder($("#admHealthReminder")));
function admOpen() {
try {admOpenPanel();} catch(error) {admFullGuard(error);}
}
function admOpenPanel() {
const el=$("#adm");if(!el.hidden) return;
el.hidden=false;document.body.style.overflow="hidden";
const tabs=ADM_TABS;
el.innerHTML=`<div class="adm-top"><b>Админ-панель</b><div class="adm-tabs">${tabs.map(([id,name],i)=>`<button type="button" class="ab" data-at="${id}" title="${i<10?"Клавиша "+((i+1)%10):"Shift+"+(i-9)}">${name}</button>`).join("")}</div><button class="ab" id="admX" aria-label="Закрыть панель">✕</button></div><div class="adm-bar"><label>Режим <select id="admRunLevel">${Object.entries(ADM_LEVELS).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join("")}</select></label><label><input type="checkbox" id="admMonitorToggle"> Живой монитор (Alt+Shift+M)</label><span id="admReadyLight" class="hint"></span></div><div id="admHealthReminder"></div><div id="admBody"></div>`;
el.onclick=e=>{const b=e.target.closest("[data-at]");if(b) admShow(b.dataset.at);if(e.target.closest("#admX")) admClose();};
const level=el.querySelector("#admRunLevel"),toggle=el.querySelector("#admMonitorToggle");
level.value=admLevel();
level.onchange=()=>{admUi.set("runLevel",level.value);if(["full","test","stress","analysis","screens"].includes(admTab))admShow(admTab);};
toggle.checked=Boolean(admMonitor);
toggle.onchange=()=>admMonitorSet(toggle.checked);
admLightStart(el.querySelector("#admReadyLight"));
admShow(admTab);
admHealthReminder(el.querySelector("#admHealthReminder"));
}
function admClose(fromHash) {
const el=$("#adm");if(!el) return;
admCancelRun();
el.querySelectorAll("iframe").forEach(f=>f.remove());
el.hidden=true;el.innerHTML="";document.body.style.overflow="";
if(!fromHash&&location.hash==="#admin") history.replaceState(null,"",location.pathname+location.search);
}
document.addEventListener("keydown",admFullKey,true);
document.addEventListener("keydown",admMonitorHotkey);
function admShow(k,options={}) {
try {admShowPanel(k,options);} catch(error){admFullGuard(error);}
}
function admShowPanel(k,options={}) {
admCancelRun();admTab=k;
document.querySelectorAll("#adm [data-at]").forEach(b=>b.classList.toggle("on",b.dataset.at===k));
for(const button of document.querySelectorAll("#adm [data-at]")){
if(button.dataset.at===k)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
}
const old=$("#admBody"),body=document.createElement("div");
body.id="admBody";
old.replaceWith(body);
const pane=({full:admFullPane,release:admReleasePane,health:admHealthPane,screens:admScreens,speed:admSpeed,
errors:admErrors,test:admTest,a11y:admA11y,code:admCodePane,stress:admStressPane,analysis:admAnalysisPane,tools:admTools,feedback:admFeedback})[k];
if(!pane)throw Error("Неизвестная вкладка админки: "+k);
Promise.resolve(pane(body,options)).catch(error=>{if(body.isConnected)admFullGuard(error);});
}
const admRow=(a,b,c)=>`<div class="adm-row"><span>${a}</span><span class="${c||""}">${b}</span></div>`;
const admMark=c=>c==="ok"?"✓":c==="warn"?"⚠":c==="skip"?"○":"✗";
const admDesc=e=>e.tagName.toLowerCase()+(e.id?"#"+e.id:"")+(typeof e.className==="string"&&e.className.trim()?"."+e.className.trim().split(/\s+/)[0]:"")+((e.textContent||"").trim()?" «"+e.textContent.trim().slice(0,18)+"»":"");

/* ---------- проверка страницы (используется и для кадров, и для текущей страницы) ---------- */
function admAudit(d,w,phone) {
const vis=e=>e.getClientRects().length>0&&!e.closest("[hidden],dialog:not([open]),#adm,[data-adm-monitor]")&&w.getComputedStyle(e).visibility!=="hidden";
const inter=[...d.querySelectorAll("button,a[href],[role=button],[role=link],select,input:not([type=hidden]),textarea")].filter(vis);
const named=e=>{
if(e.getAttribute("aria-label")||e.getAttribute("aria-labelledby")||e.getAttribute("title")) return true;
if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) return !!(e.labels&&e.labels.length);
return !!((e.textContent||"").trim()||e.querySelector("img[alt]:not([alt=''])"));
};
const noName=inter.filter(e=>!named(e));
const small=inter.filter(e=>{const r=e.getBoundingClientRect();return(r.width<32||r.height<32)&&!(e.tagName==="INPUT"&&/checkbox|radio/.test(e.type));});
const ids={};d.querySelectorAll("[id]").forEach(e=>{ids[e.id]=(ids[e.id]||0)+1;});
return {
overflow:Math.max(0,d.documentElement.scrollWidth-w.innerWidth),
small:small.length,smallEx:(()=>{const g={};small.forEach(e=>{const k=admDesc(e).replace(/ «.*»$/,"");g[k]=(g[k]||0)+1;});return Object.entries(g).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,n])=>k+" ×"+n);})(),
noName:noName.length,noNameEx:noName.slice(0,4).map(admDesc),
broken:[...d.images].filter(i=>vis(i)&&i.complete&&!i.naturalWidth&&i.getAttribute("src")).length,
noAlt:[...d.images].filter(i=>!i.hasAttribute("alt")&&!i.closest("#adm")).length,
dupIds:Object.keys(ids).filter(k=>ids[k]>1),
err:w.__adm?w.__adm.err.length:0,
tmdb:w.__adm?w.__adm.net.filter(n=>/themoviedb\.org/.test(n.u)).length:0,
phone
};
}
const admBadges=r=>[
["Гориз. прокрутка",r.overflow?r.overflow+" px":"нет",r.overflow>1?"bad":"ok"],
["Мелкие цели (<32 px)",r.small,r.small?(r.phone?"warn":"ok"):"ok"],
["Без имени",r.noName,r.noName?"warn":"ok"],
["Битые картинки",r.broken,r.broken?"bad":"ok"],
["Ошибки JS",r.err,r.err?"bad":"ok"],
["Запросы TMDB",r.tmdb,"ok"]
];

/* ---------- кадры: сайт внутри рамок телефона и компьютера ---------- */
const ADM_SCREENS=[["home","Главная"],["watchlist","Хочу посмотреть"],["watched","Просмотрено"],["recs","Рекомендации"],["colls","Коллекции"],["search","Поиск"],["profile","Профиль"],["games","Игры"],["movie","Окно фильма"]];
const ADM_DEV={phone:[390,780,"Телефон 390×780"],desktop:[1280,800,"Компьютер 1280×800"]};
/* ---------- скорость ---------- */
const admBytes=s=>s>=1048576?(s/1048576).toFixed(1)+" МБ":s>=1024?Math.round(s/1024)+" КБ":s+" Б";
async function admStore() {
let tm=0,tmN=0,other=0,all=0;
for(let i=0;i<localStorage.length;i++) {const k=localStorage.key(i),n=(k.length+(localStorage.getItem(k)||"").length)*2;all+=n;if(k.startsWith("tm:")) {tm+=n;tmN++;} else other+=n;}
const sw={};try {for(const n of await caches.keys()) sw[n]=(await(await caches.open(n)).keys()).length;} catch(e) {}
let est=null;try {est=await navigator.storage.estimate();} catch(e) {}
return {tm,tmN,other,all,sw,est};
}
async function admSpeed(body) {
body.innerHTML=`<p class="hint">Считаю…</p>`;
const nav=performance.getEntriesByType("navigation")[0]||{},v=__adm.vit,res=performance.getEntriesByType("resource"),st=await admStore();
const host={};res.forEach(r=>{try {const h=new URL(r.name).hostname;host[h]=(host[h]||0)+1;} catch(e) {}});
const g=(x,a,b)=>x==null?"":x<=a?"ok":x<=b?"warn":"bad",s1=x=>x==null?"–":(x/1000).toFixed(2)+" с";
const net=__adm.net,slow=net.filter(n=>n.ms>2000).length,fail=net.filter(n=>!n.s||n.s>=400).length;
admR.speed={fcp:v.fcp,lcp:v.lcp,cls:v.cls,sh:v.sh,inp:v.inp,lt:v.lt,ltms:Math.round(v.ltms),ttfb:nav.responseStart,dcl:nav.domContentLoadedEventEnd,load:nav.loadEventEnd,host,st,slow,fail};
body.innerHTML=`<div class="adm-grid">
  <div class="adm-card"><h4>Загрузка (с момента открытия вкладки)</h4>
    ${admRow("Ответ сервера (TTFB)",s1(nav.responseStart),g(nav.responseStart,800,1800))}
    ${admRow("Первая отрисовка (FCP)",s1(v.fcp),g(v.fcp,1800,3000))}
    ${admRow("Самый крупный элемент (LCP)",s1(v.lcp),g(v.lcp,2500,4000))}
    ${admRow("Сдвиги вёрстки (CLS)",v.cls.toFixed(3),g(v.cls,.1,.25))}${v.sh?`<div class="hint">Что сдвигалось: ${Object.entries(v.sh).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,x])=>esc(k)+" "+x.toFixed(3)).join("; ")}</div>`:""}
    ${admRow("Самый долгий отклик (≈INP)",v.inp?Math.round(v.inp)+" мс":"нет данных",v.inp?g(v.inp,200,500):"")}
    ${admRow("Долгие задачи (>50 мс)",v.lt+" шт, "+Math.round(v.ltms)+" мс",g(v.lt,5,15))}
    ${admRow("DOM готов / страница загружена",s1(nav.domContentLoadedEventEnd)+" / "+s1(nav.loadEventEnd),"")}
    <p class="hint">Цифры честнее всего на «холодной» загрузке: закройте вкладку, откройте сайт заново, потом зайдите в #admin.</p></div>
  <div class="adm-card"><h4>Запросы с этой страницы</h4>
    ${Object.entries(host).sort((a,b)=>b[1]-a[1]).map(([h,n])=>admRow(esc(h),n,"")).join("")}
    ${admRow("Через fetch: всего / ошибок / медленных (>2 с)",`${net.length} / ${fail} / ${slow}`,fail?"bad":slow?"warn":"ok")}
    ${admRow("Очередь TMDB: идёт / ждёт / в памяти",`${TB.run} / ${TB.wait.length} / ${TB.mem.size}`,"")}</div>
  <div class="adm-card"><h4>Кэш и память</h4>
    ${admRow("Кэш TMDB (tm:): записей / размер",`${st.tmN} / ${admBytes(st.tm)}`,"")}
    ${admRow("Остальной localStorage",admBytes(st.other),"")}
    ${Object.entries(st.sw).map(([k,n])=>admRow("Кэш SW «"+esc(k)+"»",n+" файлов","")).join("")||admRow("Кэш Service Worker","пусто","warn")}
    ${st.est?admRow("Хранилище браузера",`${admBytes(st.est.usage||0)} из ${admBytes(st.est.quota||0)}`,""):""}</div></div>`;
}

/* ---------- ошибки ---------- */
/* ---------- самотест ---------- */
function admContrast() {
const hex=h=>{h=h.trim().replace("#","");return [0,2,4].map(i=>parseInt(h.substr(i,2),16)/255);};
const L=h=>{const [r,g,b]=hex(h).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
const cr=(a,b)=>{const x=L(a),y=L(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const rules={};for(const ss of document.styleSheets) {try {for(const r of ss.cssRules) {const sel=String(r.selectorText).replace(/"/g,"");if(sel===":root"&&r.style.getPropertyValue("--bg")) rules.dark=r.style;if(sel==="[data-theme=light]"&&r.style.getPropertyValue("--bg")) rules.light=r.style;}} catch(e) {}}
const out=[];
for(const th of ["dark","light"]) {const s=rules[th];if(!s) continue;const v=k=>s.getPropertyValue("--"+k);
[["tx","bg","Основной текст"],["mut","bg","Серый текст на фоне"],["mut","paper","Серый текст на карточке"],["acc","bg","Акцент на фоне"],["acc","paper","Акцент на карточке"],["on-acc","acc","Текст на кнопке акцента"]].forEach(([a,b,n])=>out.push({th,n,r:cr(v(a),v(b))}));}
return out;
}
async function admTests(withWrite) {
const META=[[/^Вход/,{where:"admTests → sb.auth.getSession(); сессия Supabase"}],[/^Список фильмов/,{needs:["auth"],where:"load(), массив movies, таблица movies, кэш mvc:"}],[/^Таблица /,{needs:["auth"],where:"таблица в Supabase и её политики RLS"}],[/^TMDB отвечает/,{needs:["real"],where:"tmdbUrl(), ключ TMDB в index.html; без VPN может не открываться"}],[/^Картинки/,{needs:["data","real","tmdb"],where:"IMG + поле poster у фильма; image.tmdb.org"}],[/^Кэш TMDB/,{needs:["real","tmdb"],where:"tmdbBg(), TB.mem, localStorage tm:"}],[/^localStorage/,{where:"настройки браузера (приватный режим, переполнение)"}],[/^Service Worker/,{where:"sw.js (const C), регистрация SW, кэш kadry-v*"}],[/^Файл /,{where:"файл рядом с index.html в репозитории GitHub"}],[/^Обе темы/,{where:"CSS :root и [data-theme=light], переменная --bg; admContrast()"}],[/^Контраст/,{where:"переменные --tx --mut --acc --paper --on-acc; admContrast()"}],[/^Нет горизонтальной/,{where:"элемент шире окна (document.documentElement.scrollWidth); ищите в DevTools"}],[/^Данные списка/,{needs:["data"],where:"массив movies, keyOf(), поля title и tmdb_id"}],[/^За сессию/,{where:"вкладка «Ошибки»; __adm.err и __adm.net"}],[/^Заглушки:/,{group:"Заглушки",needs:["stub"],where:"admFixture(), admFxFetch(), admEnv() (блок ADM:fx)"}],[/^Тест записи/,{needs:["auth"],where:"mediaRow(), upsert/update/delete в таблице movies, RLS"}]];
const T=[],add=(name,fn,warnOnly,meta)=>T.push({id:"t"+(T.length+1),group:"Самотест",name,run:fn,warnOnly,...((META.find(m=>m[0].test(name))||[])[1]||{}),...meta});
const imgPath=(movies.find(m=>m.poster)||{}).poster;
add("Вход в Supabase",async()=>{const {data}=await sb.auth.getSession();if(!data.session) throw new Error("нет сессии");return data.session.user.email;});
add("Список фильмов читается и совпадает с экраном",async()=>{const {count,error}=await sb.from("movies").select("id",{count:"exact",head:true}).eq("user_id",userId);if(error) throw new Error(error.message);if(count!==movies.length) throw new Error(`в базе ${count}, на экране ${movies.length}: нажмите «Обновить» или проверьте кэш mvc:`);return count+" шт.";});
for(const t of ["profiles","friendships","collections","collection_items","pair_votes"]) add("Таблица "+t+" доступна",async()=>{const {error}=await sb.from(t).select("*").limit(1);if(error) throw new Error(error.message);return "ok";});
add("TMDB отвечает",async()=>{const t0=performance.now(),r=await fetch(tmdbUrl("configuration"));if(!r.ok) throw new Error("HTTP "+r.status);return Math.round(performance.now()-t0)+" мс";},true);
add("Картинки TMDB грузятся",async()=>{if(!imgPath) throw admSkip("в списке нет фильма с постером");const t0=performance.now();await new Promise((ok,no)=>{const im=new Image();im.onload=ok;im.onerror=()=>no(new Error("картинка не загрузилась: "+IMG+imgPath));im.src=IMG+imgPath;});return "загружена за "+Math.round(performance.now()-t0)+" мс (могла прийти из кэша)";});
add("Кэш TMDB: второй запрос не идёт в сеть",async()=>{const key="configuration";localStorage.removeItem("tm:"+key);TB.mem.delete(key);const cnt=()=>__adm.net.filter(n=>n.u.includes("/configuration")).length,a=cnt();await tmdbBg(key,{ttl:6e4});const b=cnt();await tmdbBg(key,{ttl:6e4});const c=cnt();localStorage.removeItem("tm:"+key);TB.mem.delete(key);if(b-a!==1||c!==b) throw new Error(`запросов: ${b-a} и ${c-b}`);return "1 запрос, затем кэш";});
add("localStorage пишет и читает",async()=>{localStorage.setItem("adm:t","1");const ok=localStorage.getItem("adm:t")==="1";localStorage.removeItem("adm:t");if(!ok) throw new Error("не записалось");return "ok";});
add("Обе темы определены",async()=>{const c=admContrast();if(!c.some(x=>x.th==="dark")||!c.some(x=>x.th==="light")) throw new Error("не нашёл переменные темы");return "тёмная и светлая";});
add("Контраст цветов не ниже 4,5 (WCAG AA)",async()=>{const bad=admContrast().filter(x=>x.r<4.5);if(bad.length) throw new Error(bad.map(x=>`${x.th}: ${x.n} ${x.r.toFixed(2)}`).join("; "));return "все пары в норме";});
add("Нет горизонтальной прокрутки",async()=>{const o=document.documentElement.scrollWidth-innerWidth;if(o>1) throw new Error(o+" px лишней ширины");return "ok";});
add("За сессию нет ошибок JS и запросов",async()=>{if(__adm.err.length) throw new Error(__adm.err.length+" ошибок, см. вкладку «Ошибки»");const f=__adm.net.filter(n=>!n.s||n.s>=400).length;if(f) throw new Error(f+" неудачных запросов");return "чисто";},true);
add("Заглушки: тестовый набор фильмов собран правильно",ctx=>admEnv(ctx,async env=>{
const m=env.movies,ids=new Set(m.map(x=>x.tmdb_id)),tt=new Set(m.map(x=>x.title)),w=m.filter(x=>x.status==="watched"),wl=m.filter(x=>x.status==="watchlist");
if(m.length<12||m.length>20) throw new Error("фильмов "+m.length+", нужно 12-20");
if(ids.size!==m.length||tt.size!==m.length) throw new Error("есть повторы id или названий");
const np=m.filter(x=>!x.poster).length,ny=m.filter(x=>!/^\d{4}$/.test(x.year)).length,nr=w.filter(x=>!(x.my_rating>=1&&x.my_rating<=10)).length;
if(np||ny||nr) throw new Error(`без постера ${np}, без года ${ny}, с плохой оценкой ${nr}`);
if(w.length<8||!wl.length) throw new Error(`просмотрено ${w.length}, в «Хочу» ${wl.length}`);
return `${m.length} фильмов: ${w.length} просмотрено, ${wl.length} в «Хочу», все с постером и годом`;
}));
add("Заглушки: фальшивый TMDB отвечает на нужные адреса",ctx=>admEnv(ctx,async env=>{
const id=ADM_FX_ID0+3,got=[],ok=(c,t)=>{if(!c) throw new Error(t);got.push(t);};
const cr=await tmdbGet("movie/"+id+"/credits");ok(cr.cast.length===6&&new Set(cr.cast.map(a=>a.id)).size===6,"credits: 6 разных актёров");
const pc=await tmdbGet("person/"+cr.cast[0].id+"/movie_credits");ok(pc.cast.length>=3&&pc.cast.every(x=>x.poster_path&&x.title),"person/movie_credits: фильмы с постерами");
const d=await tmdbGet("movie/"+id);ok(d.tagline&&d.production_countries.length>=1,"tagline и production_countries");
const tv=await tmdbGet("tv/"+(ADM_FX_ID0+10));ok(tv.name&&tv.production_countries.length>=1,"tv: название и страны");
let st=0;try {await tmdbGet("unknown/route");} catch(e) {st=1;} ok(st===1&&env.log.unrouted.length===1,"неизвестный адрес даёт ошибку и попадает в журнал");
return got.length+" адресов ответили верно, сеть не использовалась ("+env.log.calls.length+" подмен)";
}));
add("Заглушки: среда возвращает всё как было",async ctx=>{
const m0=movies,u0=userId,n0=localStorage.length,f0=window.fetch,k="adm:envtest";
await admEnv(ctx,async()=>{localStorage.setItem(k,"1");localStorage.setItem("gm:__adm","{}");movies=[];userId="x";setInterval(()=>{},1e6);});
const bad=[];if(movies!==m0) bad.push("movies");if(userId!==u0) bad.push("userId");if(localStorage.length!==n0||localStorage.getItem(k)!==null) bad.push("localStorage");if(window.fetch!==f0) bad.push("fetch");
if(bad.length) throw new Error("не восстановлено: "+bad.join(", "));
return "movies, userId, localStorage ключей "+n0+", fetch вернулись; чужой таймер-интервал остановлен";
});
admPreferenceChecks(add);
admFeatureChecks(add);
admFinalChecks(add);
if(withWrite) add("Тест записи: добавить, оценить, удалить",async()=>{
const id=-987654,row={...mediaRow({title:"__selftest__",release_date:"2000-01-01",vote_average:1,runtime:1,genres:[]},id,"movie"),user_id:userId,status:"watchlist"};
const del=()=>sb.from("movies").delete().eq("user_id",userId).eq("tmdb_id",id);
try {
let r=await sb.from("movies").upsert(row,{onConflict:"user_id,tmdb_id,media_type"}).select();if(r.error) throw new Error("вставка: "+r.error.message);
r=await sb.from("movies").update({my_rating:7,status:"watched",watched_at:today()}).eq("user_id",userId).eq("tmdb_id",id).select();if(r.error||!r.data.length) throw new Error("обновление: "+(r.error?r.error.message:"строка не найдена"));
if(r.data[0].my_rating!==7) throw new Error("оценка не сохранилась");
r=await del();if(r.error) throw new Error("удаление: "+r.error.message);
const c=await sb.from("movies").select("id",{count:"exact",head:true}).eq("user_id",userId).eq("tmdb_id",id);if(c.count) throw new Error("запись осталась после удаления");
return "вставка, обновление, удаление";
} finally {await del();await load();}
});
return T;
}
/* ---------- доступность ---------- */
function admA11y(body) {
const r=admAudit(document,window,innerWidth<=640),con=admContrast();
const heads=[...document.querySelectorAll("h1,h2,h3,h4")].filter(e=>e.getClientRects().length),jumps=[];let prev=0;
heads.forEach(h=>{const n=+h.tagName[1];if(prev&&n>prev+1) jumps.push(h.tagName+" «"+h.textContent.trim().slice(0,20)+"»");prev=n;});
const posTab=[...document.querySelectorAll("[tabindex]")].filter(e=>+e.getAttribute("tabindex")>0).length;
body.innerHTML=`<div class="adm-grid"><div class="adm-card"><h4>Текущая страница</h4>
    ${admRow("Кнопки и поля без имени",r.noName,r.noName?"warn":"ok")}${r.noNameEx.length?`<div class="hint">${esc(r.noNameEx.join("; "))}</div>`:""}
    ${admRow("Мелкие цели нажатия (<32 px)",r.small,r.small?"warn":"ok")}${r.smallEx.length?`<div class="hint">${esc(r.smallEx.join("; "))}</div>`:""}
    ${admRow("Картинки без атрибута alt",r.noAlt,r.noAlt?"warn":"ok")}
    ${admRow("Повторяющиеся id",r.dupIds.length,r.dupIds.length?"bad":"ok")}${r.dupIds.length?`<div class="hint">${esc(r.dupIds.join(", "))}</div>`:""}
    ${admRow("Пропуски в уровнях заголовков",jumps.length,jumps.length?"warn":"ok")}${jumps.length?`<div class="hint">${esc(jumps.slice(0,4).join("; "))}</div>`:""}
    ${admRow("tabindex больше 0",posTab,posTab?"warn":"ok")}
    ${admRow("Язык страницы",document.documentElement.lang||"не задан",document.documentElement.lang?"ok":"bad")}
    ${admRow("Уважается «уменьшить движение»",matchMedia("(prefers-reduced-motion: reduce)").matches?"включено в системе":"правило есть в CSS","ok")}
    <p class="hint">Проверка идёт по тому, что сейчас видно под панелью (вкладка, открытая до панели). Для других экранов используйте «Экраны → Проверить все».</p></div>
  <div class="adm-card"><h4>Контраст (норма WCAG AA: 4,5)</h4>${con.map(x=>admRow(`${x.th==="dark"?"Тёмная":"Светлая"}: ${x.n}`,x.r.toFixed(2),x.r>=7?"ok":x.r>=4.5?"ok":"bad")).join("")}</div></div>`;
}

/* ---------- инструменты и отчёт ---------- */
async function admCopy(t) {try {await navigator.clipboard.writeText(t);return true;} catch(e) {const a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();let ok=false;try {ok=document.execCommand("copy");} catch(e2) {} a.remove();return ok;}}
/* админка: инструменты (версия из слоя V7 победила; перенесена сюда, старая удалена) */
const admHx=c=>{c=c.replace("#","");if(c.length===3)c=[...c].map(x=>x+x).join("");const n=parseInt(c.slice(0,6),16),f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)},admCr=(a,b)=>{const x=admHx(a),y=admHx(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function admContrastTable(){const rows=[];Object.keys(SKINS).forEach(k=>{const v={};SKINS[k].v.split(";").forEach(p=>{const q=p.split(":");if(q[1])v[q[0]]=q[1].slice(0,7)});const t=[["текст/фон",v["--tx"],v["--bg"]],["серый/карточка",v["--mut"],v["--paper"]],["серый/фон",v["--mut"],v["--bg"]],["кнопка",v["--on-acc"],v["--acc"]],["акцент/карточка",v["--acc"],v["--paper"]]].map(a=>[a[0],admCr(a[1],a[2])]);rows.push(`<tr><td>${SKINS[k].n}</td>${t.map(a=>`<td style="color:${a[1]>=4.5?"#3ddc84":"#ff6b6b"}">${a[1].toFixed(1)}</td>`).join("")}</tr>`)});return`<table class="adm-t"><tr><th>Тема</th><th>текст</th><th>серый/карт.</th><th>серый/фон</th><th>кнопка</th><th>акцент</th></tr>${rows.join("")}</table>`}
function admTools(body){const d=(attrs,t,h)=>`<div class="adm-d"><button class="ab" ${attrs}>${t}</button><p class="hint">${h}</p></div>`;
body.innerHTML=`<div class="adm-grid"><div class="adm-card"><h4>Отчёт для разработчика</h4><p class="hint">Соберите данные во вкладках, нажмите кнопку и вставьте текст в чат.</p><div class="adm-bar"><button class="ab" id="admCp">Скопировать полный отчёт</button></div><div id="admToolExport"></div><pre class="adm-pre" id="admRp"></pre></div>
<div class="adm-card"><h4>Инструменты (что делает каждая кнопка)</h4>${d('id="tSlow"',"Замедлить TMDB на 1,5 с: "+(__adm.delay?"ВКЛЮЧЕНО":"выключено"),"Искусственная задержка всех запросов к TMDB. Проверка скелетонов и поведения на плохом интернете. Безопасно, сбрасывается перезагрузкой.")}${d('id="tTm"',"Очистить кэш TMDB (tm:)","Удаляет сохранённые ответы TMDB (серии, премьеры, рекомендации). Данные подгрузятся заново. Ваш список не трогает.")}${d('id="tMvc"',"Очистить локальную копию списка (mvc:)","Удаляет быструю копию списка в браузере. При следующем заходе список загрузится из базы. В базе ничего не меняется.")}${d('id="tSw"',"Сбросить Service Worker и кэши","Убирает установленный сервис-воркер и оболочку сайта, затем перезагружает. Помогает, когда вышла новая версия, а показывается старая.")}</div>
<div class="adm-card"><h4>Новое: диагностика</h4>${d('id="tFps"',"Замерить FPS (3 секунды)","Считает кадры в секунду при текущей теме и анимации фона. Ниже 40 значит, что тема тяжёлая для устройства.")}${d('id="tSt"',"Что занимает память браузера","Размер localStorage по группам: кэш TMDB, копия списка, достижения, прочее.")}${d('id="tCt"',"Проверить контраст всех тем","Считает контраст текста, серого текста, кнопки и акцента для каждой темы. Красное значит ниже нормы 4,5.")}<p class="hint" id="tMsg"></p><div id="tOut" style="overflow:auto"></div></div></div>`;
admReportTools(body);const msg=t=>{$("#tMsg").textContent=t};
$("#tSlow").onclick=e=>{__adm.delay=__adm.delay?0:1500;e.target.textContent="Замедлить TMDB на 1,5 с: "+(__adm.delay?"ВКЛЮЧЕНО":"выключено")};
$("#tTm").onclick=()=>{tbPurge(true);TB.mem.clear();msg("Кэш TMDB очищен.")};
$("#tMvc").onclick=()=>{for(const k of Object.keys(localStorage))if(k.startsWith("mvc:"))localStorage.removeItem(k);msg("Локальная копия списка удалена.")};
$("#tSw").onclick=async()=>{try{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch(e){}location.href=location.pathname};
$("#tFps").onclick=()=>{msg("Считаю…");let n=0;const t0=performance.now();(function f(t){n++;if(t-t0<3000)requestAnimationFrame(f);else msg("FPS: "+Math.round(n/3)+" (тема: "+themeMode()+", фон "+(bgOn()?"вкл":"выкл")+")")})(t0)};
$("#tSt").onclick=()=>{const g={};let tot=0;for(const k of Object.keys(localStorage)){const s=(k.length+(localStorage.getItem(k)||"").length)*2,n=k.startsWith("tm:")?"Кэш TMDB":k.startsWith("mvc:")?"Копия списка":k.startsWith("tvn:")||k==="cnc"?"Серии и страны":k.startsWith("ach:")||k.startsWith("act:")||k.startsWith("egg:")?"Достижения и пасхалки":"Прочее";g[n]=(g[n]||0)+s;tot+=s}$("#tOut").innerHTML=`<table class="adm-t">${Object.keys(g).map(k=>`<tr><td>${k}</td><td>${(g[k]/1024).toFixed(1)} КБ</td></tr>`).join("")}<tr><td><b>Всего</b></td><td>${(tot/1024).toFixed(1)} КБ</td></tr></table>`};
$("#tCt").onclick=()=>{$("#tOut").innerHTML=admContrastTable()}}

/* ---------- резервная копия одним файлом (JSON) ---------- */
const BK_COLS=["tmdb_id","media_type","title","year","poster","tmdb_rating","runtime","genres","status","my_rating","note","watched_at","created_at","season","episode","date_guess"];
function exportJson() {
if(!movies.length) return toast("Список пока пуст");act("bk");
const prefs={};for(const k of ["th","vw","ign:"+userId]) {try {const v=localStorage.getItem(k);if(v!=null) prefs[k.replace(userId,"@")]=v;} catch(e) {}}
const data={app:"poisk-kadrov",v:1,exported_at:new Date().toISOString(),movies:movies.map(m=>{const o={};BK_COLS.forEach(k=>{if(m[k]!==undefined) o[k]=m[k];});return o;}),prefs};
const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"}));
a.download=`poisk-kadrov-backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
toast("Резервная копия скачана ("+movies.length+")");
}
async function restoreBackup(file,{dryRun=false}={}) {
let data;
try {data=JSON.parse(await file.text());} catch(err) {
if(dryRun) throw new Error("Это не JSON-файл");
return toast("Это не JSON-файл");
}
if(data?.app!=="poisk-kadrov"||!Array.isArray(data.movies)) {
if(dryRun) throw new Error("Это не резервная копия «Поиска кадров»");
return toast("Это не резервная копия «Поиска кадров»");
}
const have=new Set(movies.map(keyOf)),seen=new Set(),rows=[];
const result={valid:0,invalid:0,duplicates:0,existing:0,rows};
for(const m of data.movies) {
if(!m||!Number.isSafeInteger(m.tmdb_id)||m.tmdb_id<=0||!/^(movie|tv)$/.test(m.media_type||"movie")||
!/^(watched|watchlist)$/.test(m.status)||typeof m.title!=="string"||!m.title.trim()) {
result.invalid++;
continue;
}
const key=keyOf(m);
if(seen.has(key)) {result.duplicates++;continue;}
seen.add(key);
result.valid++;
if(have.has(key)) {result.existing++;continue;}
const row={user_id:userId};
BK_COLS.forEach(k=>{if(m[k]!==undefined) row[k]=m[k];});
row.media_type=row.media_type||"movie";
if(row.my_rating!=null) row.my_rating=Math.max(1,Math.min(10,Math.round(+row.my_rating)))||null;
if(row.watched_at!=null&&!realCalendarDate(row.watched_at)) row.watched_at=null;
rows.push(row);
}
if(dryRun) return result;
if(!result.valid) return toast("В копии нет подходящих фильмов");
if(!rows.length) return toast(`Все ${result.valid} фильмов из копии уже есть в списке`);
if(!confirm(`В копии ${result.valid} фильмов, новых для вас: ${rows.length}.\nДобавить новые? Существующие записи не изменятся, ничего не удалится.`)) return;
let err="";
for(let i=0;i<rows.length&&!err;i+=50) {const {error}=await sb.from("movies").upsert(rows.slice(i,i+50),{onConflict:"user_id,tmdb_id,media_type",ignoreDuplicates:true});if(error) err=error.message;}
try {const ig=data.prefs&&data.prefs["ign:@"];if(ig) {const u=new Set([...JSON.parse(localStorage.getItem("ign:"+userId)||"[]"),...JSON.parse(ig)]);localStorage.setItem("ign:"+userId,JSON.stringify([...u]));ignSet.u=null;}} catch(x) {}
await load();toast(err?"Ошибка: "+err:"Восстановлено фильмов: "+rows.length);
}
$("#bkFile").onchange=async e=>{
const file=e.target.files[0];
e.target.value="";
if(file) await restoreBackup(file);
};

/* ---------- доступность: подписи окон, пропуск навигации, имена у элементов без текста ---------- */
{
const dl=$("#dlg");if(dl) dl.setAttribute("aria-labelledby","dTitle");
["#pfDlg","#aiDlg","#imDlg"].forEach(s=>{const d=$(s),h=d&&d.querySelector("h2");if(d&&h) d.setAttribute("aria-label",h.textContent.trim());});
const sk=$("#skipLnk");if(sk) sk.onclick=e=>{e.preventDefault();const t=document.querySelector("#tabs button.on")||$("#tabs button");(t&&t.offsetParent?t:$("main")).focus();};
const fix=()=>{
document.querySelectorAll("button[title]:not([aria-label])").forEach(b=>{if(!(b.textContent||"").trim()) b.setAttribute("aria-label",b.title);});
document.querySelectorAll("img:not([alt])").forEach(i=>i.setAttribute("alt",""));
document.querySelectorAll("input:not([aria-label]):not([type=hidden]),select:not([aria-label]),textarea:not([aria-label])").forEach(i=>{if(!(i.labels&&i.labels.length)&&(i.placeholder||i.title)) i.setAttribute("aria-label",i.placeholder||i.title);});
};
let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(fix,400);}).observe(document.body,{childList:true,subtree:true});fix();
}
/* ADM:engine START — единый движок проверок. Формат проверки: {id,name,group,run(ctx),timeout,warnOnly,needs:["tmdb"|"auth"|"data"],where}.
   Результат: {id,name,group,status:"ok|warn|bad|skip",value,detail,ms,where}. Проверка, которая не смогла выполниться (нет условия, таймаут, отмена), это skip, а не ok. */
class AdmSkip extends Error {constructor(message) {super(message);this.name="AdmSkip";}}
const admSkip=why=>new AdmSkip(why);
const ADM_ST=["ok","warn","bad","skip"];
const admCount=list=>{const c={ok:0,warn:0,bad:0,skip:0};list.forEach(r=>{if(c[r.status]!=null) c[r.status]++;});return c;};
const admCountHtml=c=>`<span class="ok">✓ ${c.ok}</span> · <span class="warn">⚠ ${c.warn}</span> · <span class="bad">✗ ${c.bad}</span> · <span class="hint">○ ${c.skip}</span>`;
const admCountText=c=>`✓ ${c.ok} · ⚠ ${c.warn} · ✗ ${c.bad} · ○ ${c.skip}`;
/* условия для needs; null = условие есть, строка = причина пропуска. Проба TMDB делается один раз за прогон (ctx.probe) */
async function admNeed(n,ctx) {
if(n==="auth") {let u=null;try {u=userId;} catch(e) {} return u?null:"нет входа (не выполнен вход в аккаунт)";}
if(n==="data") {let m=null;try {m=movies;} catch(e) {} return Array.isArray(m)&&m.length?null:"список фильмов пуст или не загружен";}
if(n==="stub") return ctx.mode==="stub"?null:"нужен режим «Заглушки»";
if(n==="real") return ctx.mode==="real"?null:"режим «Заглушки»: сеть не проверяется";
if(n==="tmdb") {
if(ctx.mode==="stub") return null;
if(ctx.tmdb===false) return "режим «Заглушки»: настоящий TMDB выключен";
if(!navigator.onLine) return "нет сети";
if(!ctx.probe) ctx.probe=(async()=>{try {const c=new AbortController(),t=setTimeout(()=>c.abort(),4000);const r=await fetch(tmdbUrl("configuration"),{signal:c.signal});clearTimeout(t);return r.ok?null:"TMDB ответил HTTP "+r.status;} catch(e) {return "TMDB недоступен (без VPN в Украине может не открываться)";}})();
return await ctx.probe;
}
return "неизвестное условие «"+n+"»";
}
/* одна проверка → результат. Никогда не бросает исключение наружу */
async function admRunOne(ch,ctx) {
const t0=performance.now(),base={id:ch.id,name:ch.name,group:ch.group||"",where:ch.where||"",expect:ch.expect||"",mode:ch.mode||ctx.mode||""};
const fin=(status,value,detail)=>({...base,status,value:String(value==null?"":value),detail:String(detail==null?"":detail),ms:Math.round(performance.now()-t0)});
try {
for(const n of ch.needs||[]) {const why=await admNeed(n,ctx);if(why) return fin("skip",why,"не выполнено: нужно «"+n+"»");}
let timer,onAbort;
const lim=ch.timeout||8000;
const hold=ch.name.startsWith("Заглушки:")||ch.name.startsWith("Тест записи");
const local=new AbortController();
const taskCtx=Object.assign(Object.create(ctx),{signal:local.signal});
if(ch.id?.startsWith("stress:")&&!ctx.signal?.aborted&&!ctx.preferencesSource)ctx.preferencesSource=admPreferencesSource();
if(ctx.signal?.aborted)throw admSkip("Проверка отменена");
const tasks=[
Promise.resolve().then(()=>ch.run(taskCtx)),
new Promise((_,reject)=>{timer=setTimeout(()=>{
reject(admSkip("таймаут "+lim/1000+" с, проверка не завершилась"));local.abort();
},lim);})
];
if(ctx.signal&&!hold)tasks.push(new Promise((_,reject)=>{
onAbort=()=>{reject(admSkip("Проверка отменена"));local.abort();};
ctx.signal.addEventListener("abort",onAbort,{once:true});
}));
const out=await Promise.race(tasks).finally(()=>{
clearTimeout(timer);if(onAbort)ctx.signal.removeEventListener("abort",onAbort);
});
if(out&&typeof out==="object") {const st=ADM_ST.includes(out.status)?out.status:"ok";return fin(st,out.value,out.detail);}
return fin("ok",out,"");
} catch(e) {
if(e instanceof AdmSkip) return fin("skip",e.message,"");
const m=(e&&e.message)||String(e);
return fin(ch.warnOnly?"warn":"bad",m,e&&e.stack?String(e.stack).split("\n").slice(0,3).join(" | "):m);
}
}
/* раннер: по очереди, падение одной не останавливает остальные; отмена по signal или при смене вкладки (admRunId) */
/* ADM:engine END */
/* ADM:results START — общий вид результатов для всех вкладок: списки Красные / Жёлтые / Зелёные / Не проверено (сворачиваются, состояние помнится),
   у красных «где искать» и «Скопировать запрос для ИИ», общая кнопка «Повторить только красные».
   Использование: admResults(элемент, {checks, results, ctx, title, onChange}); checks нужны для повтора красных (по id). */
const admUi={get(k,d) {try {const v=localStorage.getItem("adm:ui:"+k);return v==null?d:JSON.parse(v);} catch(e) {return d;}},set(k,v) {try {localStorage.setItem("adm:ui:"+k,JSON.stringify(v));} catch(e) {}}};
const ADM_SECT=[["bad","Красные ✗",true],["warn","Жёлтые ⚠",true],["ok","Зелёные ✓",false],["skip","Не проверено ○",false]];
function admWhere(r) {return r.where||`проверка «${r.id}» (${r.group||"без группы"}), поле where не заполнено: найдите её по названию в коде админки`;}
function admAiPrompt(r) {
return ["Проверка админ-панели сайта «Поиск кадров» (один index.html) не прошла.",`Проверка: ${r.name} (id ${r.id}, группа ${r.group||"–"})`,`Ожидалось: ${r.expect||"проверка проходит без ошибки (✓)"}`,`Получилось: ${admMark(r.status)} ${r.value}`,r.mode?`Режим прогона: ${r.mode==="stub"?"Заглушки (без сети)":"Настоящий TMDB"}`:"",r.detail&&r.detail!==r.value?`Подробности: ${r.detail}`:"",`Где искать: ${admWhere(r)}`,`Экран ${innerWidth}x${innerHeight}, ${new Date().toLocaleString("ru-RU")}`,"Найди причину по ID и месту проверки, затем предложи точечное исправление в нужном файле."].filter(Boolean).join("\n");
}
function admResults(box,st) {
if(!document.getElementById("admResCss")) {const c=document.createElement("style");c.id="admResCss";c.textContent=".adm-sec{border-top:1px solid rgba(128,128,128,.3);margin-top:6px}.adm-sec>summary{cursor:pointer;padding:8px 0;font-weight:700}.adm-res{padding:6px 0;border-top:1px dashed rgba(128,128,128,.25)}.adm-res small{opacity:.75;display:block}.adm-res .ab{margin-top:4px}";document.head.appendChild(c);}
box._admSt=st;
if(!box._admWired) {
box._admWired=true;
box.addEventListener("toggle",e=>{const d=e.target;if(d&&d.dataset&&d.dataset.sec) admUi.set("sec:"+d.dataset.sec,d.open);},true);
box.addEventListener("click",e=>{const t=e.target.closest("[data-ai],[data-rerun]");if(!t) return;const s=box._admSt;
if(t.dataset.ai!=null) {const r=s.results.find(x=>x.id===t.dataset.ai);if(r) admCopy(admAiPrompt(r)).then(ok=>toast(ok?"Запрос для ИИ скопирован":"Не удалось скопировать"));}
else admRerunBad(box);});
}
const c=admCount(st.results);
box.innerHTML=`<div class="adm-row"><b>${esc(st.title||"Итог")}${st.aborted?" (прервано)":""}<small> · ${esc(__adm.log.build)} · ${esc(__adm.log.expectedCache)}</small></b><b>${admCountHtml(c)}</b></div>`+(c.bad&&st.checks?.length?`<div class="adm-bar"><button class="ab" data-rerun="1">Повторить только красные (${c.bad})</button></div>`:"")+
ADM_SECT.map(([k,title,def])=>{const rs=st.results.filter(r=>r.status===k);const open=admUi.get("sec:"+k,def);
return `<details class="adm-sec" data-sec="${k}"${open?" open":""}><summary class="${k==="skip"?"hint":k}">${title} · ${rs.length}</summary>${rs.length?rs.map(r=>`<div class="adm-res"><div class="adm-row"><span><small>${esc(r.group||"Самотест")}</small>${esc(r.name)}</span><span class="${k==="skip"?"hint":k}">${admMark(r.status)} ${esc(r.value)} <small>${r.ms} мс</small></span></div>${k==="bad"||k==="warn"?`<small>где искать: ${esc(admWhere(r))}</small>${r.detail&&r.detail!==r.value?`<small>Подробности: ${esc(r.detail)}</small>`:""}`:""}${k==="bad"||k==="warn"?`<button class="ab" data-ai="${esc(r.id)}">Скопировать запрос для ИИ</button>`:""}</div>`).join(""):`<p class="ok">✓ красных нет</p>`}</details>`;}).join("");
}
async function admRerunBad(box) {
const st=box._admSt;if(!st||box._admBusy) return;
const ids=st.results.filter(r=>r.status==="bad").map(r=>r.id),list=ids.map(id=>(st.checks||[]).find(c=>c.id===id)).filter(Boolean);
if(!list.length) {toast("Нет проверок для повтора");return;}
box._admBusy=true;const btn=box.querySelector("[data-rerun]");if(btn) btn.disabled=true;
const ctl=admStartRun();
const r=await admRunChecks(list,{signal:ctl.signal,ctx:st.ctx,onProgress:p=>{if(p.phase==="start"&&btn) btn.textContent=`Повторяю ${p.i+1} из ${p.n}…`;}});
r.results.forEach(x=>{const i=st.results.findIndex(y=>y.id===x.id);if(i>=0) st.results[i]=x;});
box._admBusy=false;admResults(box,st);if(st.onChange) st.onChange(st.results);
}
/* ADM:results END */
/* ADM:fx START — режимы прогона и тестовая среда.
   «Заглушки» (по умолчанию): фиктивные фильмы с постерами-заглушками и фальшивый TMDB, без сети. «Настоящий TMDB»: реальный список и сеть (нужен VPN).
   admEnv(ctx, fn): запускает fn(env) в среде нужного режима и ВСЕГДА возвращает как было: movies, userId, cnC, fetch, таймеры и весь localStorage. */
const ADM_FX_ROWS=[["Альфа",1975,"драма, криминал",120,8.1,9,"movie","US"],["Бета",1982,"фантастика, приключения",117,7.9,8,"movie","US,GB"],["Гамма",1988,"комедия",95,6.8,6,"movie","FR"],["Дельта",1994,"триллер, драма",140,8.5,10,"movie","US"],["Эпсилон",1999,"мистика, триллер",107,7.9,7,"movie","JP"],["Зета",2003,"драма, триллер, детектив",120,8.3,9,"movie","KR"],["Эта",2007,"фэнтези, приключения",150,7.2,5,"movie","DE"],["Тета",2010,"триллер, детектив, драма",138,8.2,10,"movie","US"],["Йота",2013,"комедия, драма",101,7.0,6,"movie","IT"],["Каппа",2015,"фантастика, драма",130,7.7,8,"movie","GB"],["Лямбда",2017,"криминал, драма",60,8.4,10,"tv","DE"],["Мю",2019,"комедия, криминал",131,7.8,9,"movie","UA"],["Ню",2021,"фантастика, приключения",155,7.8,7,"movie","US,CA"],["Кси",2022,"драма, фантастика",50,8.4,9,"tv","SE"],
["Омикрон",2018,"драма",110,7.5,0,"movie","BR"],["Пи",2020,"комедия",98,6.9,0,"movie","FR"],["Ро",2023,"фантастика",125,7.1,0,"movie","US"],["Сигма",2024,"триллер",102,7.6,0,"tv","GB"]];
const ADM_FX_ID0=900001;
/* 18 фильмов: 14 просмотренных (оценки 5-10) и 4 в «Хочу»; id и названия уникальны, у всех есть постер-заглушка и год */
function admFixture() {
const t=Date.now();
return ADM_FX_ROWS.map((r,i)=>{const w=i<14,d=new Date(t-i*3*864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
return {id:-5000-i,user_id:"__adm",tmdb_id:ADM_FX_ID0+i,media_type:r[6],title:"Фильм «"+r[0]+"»",year:String(r[1]),genres:r[2],runtime:r[3],tmdb_rating:r[4],
status:w?"watched":"watchlist",my_rating:w?r[5]:null,note:"",watched_at:w?d:null,season:null,episode:null,date_guess:false,poster:"/__adm_stub_"+i+".jpg",created_at:new Date(t-i*864e5).toISOString()};});
}
const admFxCountries=()=>{const o={};ADM_FX_ROWS.forEach((r,i)=>{o[ADM_FX_ROWS[i][6]+":"+(ADM_FX_ID0+i)]=r[7].split(",");});return o;};
/* фальшивый TMDB: сеть не нужна; неизвестный маршрут отвечает 404 и попадает в log.unrouted */
function admFxFetch(real,log) {
const J=(d,st)=>({ok:!st||st<400,status:st||200,json:async()=>d,text:async()=>JSON.stringify(d)});
const actors=id=>[0,1,2,3,4,5].map(j=>{const k=(id*3+j*5)%59;return {id:5000+k,name:"Актёр №"+k,profile_path:"/__adm_actor_"+k+".jpg",character:"Роль "+j};});
return async(url,o)=>{
const u=String(url),m=u.match(/^https:\/\/api\.themoviedb\.org\/3\/([^?]*)/);
if(!m) return real(url,o);
const p=m[1];log.calls.push(p);let r;
if((r=p.match(/^(movie|tv)\/(\d+)\/credits$/))) return J({id:+r[2],cast:actors(+r[2]),crew:[]});
if((r=p.match(/^person\/(\d+)\/movie_credits$/))) {
const actor=+r[1],pair=Math.floor(actor/2);
return J({id:actor,cast:[0,1,2,3,4].map(j=>({
id:7000+pair*5+j,title:"Фильм пары актёров "+pair+"-"+j,
poster_path:"/__adm_pc_"+pair+"_"+j+".jpg",vote_count:1000-j*100
}))});
}
if((r=p.match(/^person\/(\d+)$/))) return J({id:+r[1],name:"Актёр №"+(r[1]-5000),profile_path:"/__adm_actor_"+(r[1]-5000)+".jpg"});
if((r=p.match(/^(movie|tv)\/(\d+)$/))) {const i=+r[2]-ADM_FX_ID0,row=ADM_FX_ROWS[i];if(!row) return J({status_message:"нет такого фильма в заглушке"},404);
const cc=row[7].split(",");return J({id:+r[2],title:r[1]==="movie"?"Фильм «"+row[0]+"»":undefined,name:r[1]==="tv"?"Фильм «"+row[0]+"»":undefined,tagline:i%5===4?"":"Слоган фильма «"+row[0]+"»",production_countries:cc.map(c=>({iso_3166_1:c,name:c})),origin_country:cc,poster_path:"/__adm_stub_"+i+".jpg",backdrop_path:null,vote_average:row[4],release_date:row[1]+"-06-15",genres:row[2].split(", ").map((n,k)=>({id:k,name:n}))});}
if(p==="configuration") return J({images:{secure_base_url:"https://image.tmdb.org/t/p/"}});
if(/^search\//.test(p)||/^(discover|trending)/.test(p)||/\/(similar|recommendations)$/.test(p)) return J({results:[],total_results:0});
log.unrouted.push(p);return J({status_message:"в заглушке нет маршрута: "+p},404);
};
}
async function admEnv(ctx,fn) {
const stub=ctx.mode==="stub",W=window,log={calls:[],unrouted:[]},T={iv:new Set(),to:new Set()};
const snap={};try {for(let i=0;i<localStorage.length;i++) {const k=localStorage.key(i);snap[k]=localStorage.getItem(k);}} catch(e) {}
const sv={movies,userId,cnC:typeof cnC==="undefined"?undefined:cnC},f0=W.fetch,si=W.setInterval,ci=W.clearInterval,st=W.setTimeout,ct=W.clearTimeout;
W.setInterval=(f,ms,...a)=>{const id=si.call(W,f,ms,...a);T.iv.add(id);return id;};
W.clearInterval=id=>{T.iv.delete(id);return ci.call(W,id);};
W.setTimeout=(f,ms,...a)=>{const id=st.call(W,typeof f==="function"?(...x)=>{T.to.delete(id);return f(...x);}:f,ms,...a);T.to.add(id);return id;};
W.clearTimeout=id=>{T.to.delete(id);return ct.call(W,id);};
try {
if(stub) {movies=admFixture();userId="__adm";W.fetch=admFxFetch(f0.bind(W),log);}
return await fn({mode:ctx.mode,stub,movies,log,T,fxCountries:admFxCountries,real:f0.bind(W)});
} finally {
W.fetch=f0;W.setInterval=si;W.clearInterval=ci;W.setTimeout=st;W.clearTimeout=ct;
T.iv.forEach(id=>ci.call(W,id));
movies=sv.movies;userId=sv.userId;if(sv.cnC!==undefined) cnC=sv.cnC;
try {for(let i=localStorage.length-1;i>=0;i--) {const k=localStorage.key(i);if(k&&!(k in snap)) localStorage.removeItem(k);} Object.keys(snap).forEach(k=>{if(localStorage.getItem(k)!==snap[k]) localStorage.setItem(k,snap[k]);});} catch(e) {}
}
}
/* ADM:fx END */
/* ADM:preferences START — темы и настройки в отдельном тестовом документе. */
function admPreferencesBoot() {
const store=new Map([["th","sakura"],["bg","0"],["tour","1"]]);
const date=frameElement.dataset.admDate;
if(date) {
const RealDate=Date;
const timestamp=new Date(date).getTime();
window.Date=class extends RealDate {
constructor(...args) {super(...(args.length?args:[timestamp]));}
static now() {return timestamp;}
};
const nativeSetTimeout=window.setTimeout.bind(window);
const startupTimers=window.admStartupTimers=new Map();
window.setTimeout=(fn,ms,...args)=>{
if((ms===4000||ms===5000)&&document.readyState==="loading") {
startupTimers.set(ms,()=>fn(...args));
return-ms;
}
return nativeSetTimeout(fn,ms,...args);
};
}
Object.defineProperty(window,"localStorage",{value:{
get length() {return store.size;},
key(i) {return [...store.keys()][i]??null;},
getItem(k) {return store.get(String(k))??null;},
setItem(k,v) {store.set(String(k),String(v));},
removeItem(k) {store.delete(String(k));},
clear() {store.clear();}
}});
window.admDbCalls=0;
const blocked=()=>{window.admDbCalls++;throw new Error("Обращение к Supabase из тестового кадра");};
window.supabase={createClient:()=>({
from:blocked,rpc:blocked,storage:{from:blocked},
auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange() {}}
})};
Object.defineProperty(document,"startViewTransition",{value:undefined});
Object.defineProperty(navigator,"serviceWorker",{value:undefined});
window.admPreferencesErrors=[];
addEventListener("error",e=>window.admPreferencesErrors.push(e.message));
addEventListener("unhandledrejection",e=>window.admPreferencesErrors.push(String(e.reason)));
}
async function admPreferencesSource() {
const request=new AbortController();
const timer=setTimeout(()=>request.abort(),3000);
let source;
try {
const res=await fetch(location.pathname,{cache:"no-store",signal:request.signal});
if(!res.ok) throw admSkip("тестовый кадр: HTTP "+res.status);
source=await admCodeDocument(await res.text(),request.signal);
} catch(e) {
if(e instanceof AdmSkip) throw e;
throw admSkip("файл сайта для тестового кадра недоступен");
} finally {clearTimeout(timer);}
const doc=new DOMParser().parseFromString(source,"text/html");
if(!doc.querySelector("#adm")) throw admSkip("файл ответа не содержит админку");
doc.querySelectorAll("script[src], link, base").forEach(e=>e.remove());
const policy=doc.createElement("meta"),boot=doc.createElement("script");
policy.httpEquiv="Content-Security-Policy";
policy.content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; form-action 'none'";
boot.textContent="("+admPreferencesBoot.toString()+")()";
doc.head.prepend(policy,boot);
return "<!doctype html>"+doc.documentElement.outerHTML;
}
async function admInPreferencesFrame(ctx,check,input,options={}) {
if(!ctx.preferencesSource) ctx.preferencesSource=admPreferencesSource();
const html=await ctx.preferencesSource;
const frame=document.createElement("iframe");
frame.tabIndex=-1;
frame.setAttribute("aria-hidden","true");
frame.style.cssText="position:fixed;left:-10000px;top:0;width:1280px;height:800px;visibility:hidden;pointer-events:none";
frame.title="Кадр самотеста сайта";
if(options.date) frame.dataset.admDate=options.date;
frame.admTmdb=options.tmdb?async(url,init)=>{
const target=new URL(url);
if(target.origin!=="https://api.themoviedb.org"||!target.pathname.startsWith("/3/")) throw new Error("Тестовый запрос вне TMDB");
const signal=AbortSignal.timeout?AbortSignal.timeout(4500):undefined;
return fetch(target.href,{signal});
}:null;
frame.srcdoc=options.stress?admStressSource(html):html;
const cancel=()=>frame.remove();
if(ctx.signal?.aborted)throw admSkip("Проверка отменена");
ctx.signal?.addEventListener("abort",cancel,{once:true});
try {
let loaded=false;
frame.addEventListener("load",()=>{loaded=true;},{once:true});
document.body.appendChild(frame);
const ready=()=>loaded||(frame.contentDocument?.readyState!=="loading"&&typeof frame.contentWindow?.cinemaInit==="function");
await admWaitFor(ready,{signal:ctx.signal,limit:5000,label:"тестовый кадр не загрузился за 5 с"});
const w=frame.contentWindow;
if(!Array.isArray(w.admPreferencesErrors)) throw admSkip("изолированное хранилище кадра не запустилось");
try {
const result=await w.eval("("+check.toString()+")")(input);
await new Promise(resolve=>setTimeout(resolve,0));
if(ctx.signal?.aborted)throw admSkip("Проверка отменена");
if(w.admPreferencesErrors.length&&result?.status!=="bad") throw new Error(w.admPreferencesErrors.join(" | "));
return result;
} catch(e) {
if(e?.name==="AdmSkip") throw admSkip(e.message);
throw e;
}
} finally {ctx.signal?.removeEventListener("abort",cancel);frame.remove();}
}
function admPreferenceChecks(add) {
const check=(name,group,where,expect,test)=>
add(name,ctx=>admInPreferencesFrame(ctx,test),false,{group,where,expect});

check("Темы: сохранение, применение и возврат","Темы","SKINS, setTheme(), applyTheme()","17 тем, системный режим и возврат к исходной теме",()=>{
const modes={
auto:matchMedia("(prefers-color-scheme: light)").matches?"light":"dark",
dark:"dark",light:"light",paper:"light",mint:"light",ice:"light",sunset:"light",
neon:"dark",ocean:"dark",space:"dark",matrix:"dark",noir:"dark",aurora:"dark",
cyber:"dark",vhs:"dark",royal:"dark",lava:"dark",graphite:"dark"
};
const root=document.documentElement;
const current=themeMode();
const verify=mode=>{
setTheme(mode);
const skin=["auto","light","dark"].includes(mode)?undefined:mode;
if(root.dataset.skin!==skin||root.dataset.theme!==modes[mode]||
themeMode()!==mode||localStorage.getItem("th")!==(mode==="auto"?null:mode)) {
throw new Error(mode+": th="+localStorage.getItem("th")+", data-theme="+
root.dataset.theme+", data-skin="+root.dataset.skin+", themeMode="+themeMode());
}
};
const actual=[...Object.keys(SKINS),"auto","light","dark"];
if(actual.length!==Object.keys(modes).length||actual.some(mode=>!(mode in modes))) {
throw new Error("Режимы в SKINS: "+actual.join(", "));
}
actual.forEach(verify);
verify(current);
return "17 тем + системный режим. Возврат к «"+current+"», ошибок JavaScript: 0";
});

check("Темы: удалённая тема при загрузке","Темы","ранний скрипт темы, themeMode(), блок V10","Старая «Сакура» сбрасывается на системную тему",()=>{
const root=document.documentElement;
const preferred=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";
if(localStorage.getItem("th")!==null||themeMode()!=="auto"||
root.dataset.skin!==undefined||root.dataset.theme!==preferred) {
throw new Error("После загрузки: th="+localStorage.getItem("th")+", data-theme="+root.dataset.theme+
", data-skin="+root.dataset.skin+", ожидалась системная "+preferred);
}
return "Старая «Сакура» сброшена, data-theme="+preferred+", th отсутствует";
});

check("Настройки: масштаб, громкость и частицы","Настройки","setOpen(), setHtml(), обработчик ползунков [data-r], zmApply(), fxK()","115% / 35% / 1,4 сохраняются и применяются",()=>{
setOpen();
const pane=document.querySelector("#set");
const control=key=>pane.querySelector('[data-r="'+key+'"]');
const values={zm:"115",vol:"0.35",fxd:"1.4"};
for(const [key,value] of Object.entries(values)) {
const input=control(key);
input.value=value;
input.dispatchEvent(new Event("input",{bubbles:true}));
if(localStorage.getItem(key)!==value) throw new Error(key+": записано "+localStorage.getItem(key));
}
setOpen();
for(const [key,value] of Object.entries(values)) {
if(control(key).value!==value) throw new Error(key+": после открытия ползунок показывает "+control(key).value);
}
const zoom=document.documentElement.style.getPropertyValue("--zm");
const density=(innerWidth<700?.55:1)*1.4;
if(+zoom!==1.15||fxK()!==density) throw new Error("Масштаб: "+zoom+", коэффициент частиц: "+fxK());
return "Масштаб 115%, громкость 35%, плотность 1,4. Три значения прочитаны после повторного открытия";
});

check("Настройки: сложность игр","Настройки","gmMenu(), gmLv(), обработчик [data-lv]","Уровни 1–4 сохраняются, активная кнопка совпадает с настройкой",()=>{
movies=admFixture();
gmOpen();
for(const level of [1,2,3,4]) {
const item=()=>document.querySelector('#gm [data-lv="'+level+'"]');
item().click();
gmMenu();
if(localStorage.getItem("gml")!==String(level)||gmLv()!==level||!item().classList.contains("on")) {
throw new Error("Уровень "+level+": gml="+localStorage.getItem("gml")+", gmLv="+gmLv()+
", кнопка "+(item().classList.contains("on")?"выбрана":"не выбрана"));
}
}
gmStop();
return "4 уровня. Активная кнопка восстановлена у каждого";
});

for(const [action,name,where,expect] of [
["rec","Настройки: сброс рекордов","setOpen() → rec, gmKey()","Удаляется только рекорд текущего профиля"],
["cache","Настройки: очистка кэша TMDB","setOpen() → cache, tbPurge(), TB.mem","Удаляются только ключи tm:* и кэш TMDB в памяти"]
]) {
add(name,ctx=>admInPreferencesFrame(ctx,action=>{
setOpen();
userId="__adm_preferences";
const samples={[gmKey()]:'{"poster|2":3}',"gm:another":"{}",zm:"110","tm:fixture":"cached","tm:second":"cached"};
for(const [key,value] of Object.entries(samples)) localStorage.setItem(key,value);
const snapshot=()=>Object.fromEntries(Array.from({length:localStorage.length},(_,i)=>{
const key=localStorage.key(i);
return [key,localStorage.getItem(key)];
}));
const before=snapshot();
const remove=action==="rec"?[gmKey()]:Object.keys(before).filter(k=>k.startsWith("tm:"));
remove.forEach(key=>delete before[key]);
TB.mem.set("fixture",{});
document.querySelector('#set [data-st="'+action+'"]').click();
const after=snapshot();
const keys=new Set([...Object.keys(before),...Object.keys(after)]);
const diff=[...keys].filter(key=>before[key]!==after[key]);
if(diff.length||TB.mem.size!==(action==="rec"?1:0)) {
throw new Error("Хранилище отличается по ключам: "+(diff.join(", ")||"нет")+
". Записей в кэше памяти: "+TB.mem.size);
}
return "Удалено ключей: "+remove.length+", сохранено: "+Object.keys(before).length+
", записей TMDB в памяти: "+TB.mem.size;
},action),false,{group:"Настройки",where,expect});
}
}
/* ADM:preferences END */
/* ADM:games START — игровая механика через штатные кнопки в изолированном кадре. */
const ADM_GAME_CASES=[
["blur","Размытый постер",5,50],["crop","Фрагмент постера",5,50],["hl","Выше или ниже",3,2],
["tl","Хронология",5,25],["tag","Угадай по слогану",5,5],["odd","Лишний фильм",6,6],
["act","Угадай актёра",5,5],["cast","Угадай по актёрам",5,20],
["quiz","Киновикторина",10,174],["daily","Фильм дня",2,5]
];
function admGameClock() {
let id=0,now=0;
const pending=new Map();
const put=type=>(fn,delay=0,...args)=>{
pending.set(++id,{type,delay,label:String(fn).slice(0,180),run:()=>fn(...(type==="raf"?[now]:args))});
return id;
};
window.setTimeout=put("timeout");
window.setInterval=put("interval");
window.requestAnimationFrame=put("raf");
window.clearTimeout=window.clearInterval=window.cancelAnimationFrame=key=>pending.delete(key);
Object.defineProperty(performance,"now",{value:()=>now});
return {
pending,
next() {
const item=pending.has(gmNext)?[gmNext,pending.get(gmNext)]:null;
if(!item) throw new Error("Нет таймера перехода после ответа");
pending.delete(item[0]);
now+=item[1].delay;
item[1].run();
},
gameTimers() {
return [...pending.values()].filter(task=>{
if(task.type!=="timeout") return true;
const toastHide=task.delay===2600&&task.label.match(/x\.hidden\s*=\s*true/);
const ariaRefresh=task.delay===400&&task.label.includes("button[title]:not([aria-label])");
return !toastHide&&!ariaRefresh;
}).length;
}
};
}
function admGameAnswers(key,choices,panel,pool,responses) {
const byId=id=>pool.find(m=>String(m.tmdb_id)===String(id));
const byTitle=name=>pool.find(m=>m.title===name);
const titles=()=>choices.map(b=>byTitle(b.dataset.a));
const question=panel.querySelector("h3")?.textContent||"";
switch(key) {
case "blur":
case "crop":{
const poster=panel.querySelector("#gmI").getAttribute("src");
return titles().filter(m=>m&&poster.endsWith(m.poster)).map(m=>m.title);
}
case "hl":{
const films=[...panel.querySelectorAll(".gm-v b")].map(e=>byTitle(e.textContent));
const diff=+films[1].tmdb_rating- +films[0].tmdb_rating;
if(films[0]===films[1]||Math.abs(diff)+1e-9<gmHD()) throw new Error("Повтор фильма или рейтинг ниже порога: "+diff);
return [diff>0?"up":"dn"];
}
case "tl":{
const films=choices.filter(b=>!b.disabled).map(b=>byId(b.dataset.a));
return [String(films.sort((a,b)=>+a.year- +b.year)[0].tmdb_id)];
}
case "tag":{
const clue=panel.querySelector("blockquote").textContent.slice(1,-1);
return titles().filter(m=>m&&responses.get((m.media_type||"movie")+"/"+m.tmdb_id)?.tagline?.trim()===clue).map(m=>m.title);
}
case "odd":{
const desc=panel.querySelector(".gm-od").previousElementSibling.textContent;
const genre=/«([^»]+)»/.exec(desc),decade=/(\d{4})-х/.exec(desc);
return choices.filter(b=>{
const m=byId(b.dataset.a);
return genre?!m.genres.split(", ").includes(genre[1]):Math.floor(+m.year/10)*10!==Number(decade[1]);
}).map(b=>b.dataset.a);
}
case "act":{
const films=[...panel.querySelectorAll(".gm-fc b")].map(e=>e.textContent);
const actors=[...responses].filter(([path,data])=>path.endsWith("/movie_credits")&&films.every(name=>data.cast.some(m=>m.title===name)));
const names=actors.flatMap(([path])=>[...responses].filter(([route])=>route.endsWith("/credits")).flatMap(([,d])=>d.cast.filter(a=>a.id===Number(path.split("/")[1])).map(a=>a.name)));
return choices.filter(b=>names.includes(b.dataset.a)).map(b=>b.dataset.a);
}
case "cast":{
const names=[...panel.querySelectorAll(".gm-names b")].map(e=>e.textContent);
return titles().filter(m=>{
const cast=m&&responses.get((m.media_type||"movie")+"/"+m.tmdb_id+"/credits")?.cast;
return cast&&names.every((name,i)=>cast[i]?.name===name);
}).map(m=>m.title);
}
case "quiz":{
const name=question.slice(question.indexOf("«")+1,question.lastIndexOf("»"));
if(question.includes("году")) return [byTitle(name).year];
if(question.includes("жанр")) return choices.map(b=>b.dataset.a).filter(genre=>byTitle(name).genres.split(", ").includes(genre));
const prop=question.includes("длиннее")?"runtime":question.includes("рейтинг")?"tmdb_rating":"year";
return [titles().sort((a,b)=>+b[prop]- +a[prop])[0].title];
}
case "daily":{
const hash=[...today()].reduce((n,char)=>(n*31+char.charCodeAt(0)) >>> 0,0);
return ["p"+pool.slice().sort((a,b)=>a.tmdb_id-b.tmdb_id)[hash%pool.length].tmdb_id];
}
}
}
async function admPlayGame({spec,real,list}) {
const [key,,rounds,points]=spec;
const nativeSetTimeout=window.setTimeout.bind(window);
const responses=new Map();
const remote=frameElement.admTmdb;
const fx=admFxFetch(()=>{throw new Error("Неизвестный адрес TMDB");},{calls:[],unrouted:[]});
window.fetch=async(url,init)=>{
const path=new URL(url).pathname.replace(/^\/3\//,"");
const response=await(remote?remote(url,init):fx(url,init));
if(response.ok) {
const data=await response.json();
responses.set(path,data);
return {ok:true,json:async()=>data};
}
return response;
};
movies=real?list:admFixture();
userId="__adm_play";
if(gmPool().length<8) throw admSkip("нужно 8 фильмов с постерами");
const pool=gmPool();
const game=GAMES.find(g=>g.k===key);
if(!game) throw new Error("Игра отсутствует в меню: "+key);
let seed=826531;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296);
$("#auth").hidden=true;
await Promise.resolve();
gmOpen();
const clock=admGameClock();
boom=()=>{};
const panel=$("#gm");
const choicesFor=()=>[...panel.querySelectorAll(key==="tl"?".gm-t [data-a]":key==="odd"?".gm-od [data-a]":key==="daily"?"#gmSg [data-a]":".gm-o [data-a]")];
const wait=async()=>{
for(let i=0;i<(remote?60:10);i++) {
if(gmH||panel.querySelector(".gm-end,[data-gm='back']")) return;
await new Promise(resolve=>nativeSetTimeout(resolve,remote?75:0));
}
};
const open=()=>{gmMenu();panel.querySelector('[data-g="'+key+'"]').click();};
for(const level of [1,2,3]) {
localStorage.setItem("gml",level);
open();
for(let round=1;round<=rounds;round++) {
await wait();
if(!gmH) {
if(remote) throw admSkip("TMDB не вернул достаточно вопросов в раунде "+round);
throw new Error("Раунд "+round+" не запустился");
}
const previous=panel.querySelector(".meta")?.textContent||"";
if(key==="daily") {
const answer=admGameAnswers(key,[],panel,pool,responses)[0];
const target=round===1?pool.find(m=>"p"+m.tmdb_id!==answer):pool.find(m=>"p"+m.tmdb_id===answer);
const input=$("#gmIn");
input.value=target.title;
input.dispatchEvent(new Event("input"));
}
if(key==="cast") panel.querySelector('[data-a="more"]').click();
let choices=choicesFor();
const ids=choices.map(b=>b.dataset.a);
const count={blur:[3,4,6],crop:[3,4,6],tag:[3,4,6],act:[3,4,6],cast:[3,4,6],hl:[2,2,2],tl:[5,5,5],odd:[4,4,4],daily:[1,1,1]}[key]?.[level-1];
if((count?choices.length!==count:![2,4].includes(choices.length))||new Set(ids).size!==choices.length) {
throw new Error("Уровень "+level+", раунд "+round+": вариантов "+choices.length+", уникальных "+new Set(ids).size);
}
if(!["hl","daily"].includes(key)&&!previous.includes(round+" из "+rounds)) throw new Error("Счётчик раундов: "+previous);
if(key==="daily"&&!previous.includes("Попытка "+round+" из 6")) throw new Error("Счётчик попыток: "+previous);
for(let pick=0;pick<(key==="tl"?5:1);pick++) {
choices=choicesFor();
const answers=admGameAnswers(key,choices,panel,pool,responses);
const right=choices.filter(b=>answers.includes(b.dataset.a));
if(key!=="daily"&&right.length!==1) {
if(remote&&right.length===0) throw admSkip("ответ нельзя однозначно сверить с данными TMDB");
throw new Error("Правильных вариантов "+right.length+": "+answers.join(", "));
}
if(key==="daily"&&right.length!==(round===1?0:1)) throw new Error("Поиск загаданного фильма вернул "+right.length+" совпадений");
const pickButton=key==="daily"?choices[0]:key==="hl"&&round===rounds?choices.find(b=>b!==right[0]):right[0];
pickButton.click();
if(key==="tl"&&panel.querySelectorAll(".gm-t button.ok").length!==pick+1) throw new Error("Хронология не засчитала верный год");
if(["blur","crop","tag","odd","cast","act","quiz"].includes(key)&&(!pickButton.classList.contains("ok")||panel.querySelectorAll("[data-a].ok").length!==1)) throw new Error("Игра не отметила единственный верный ответ");
}
if(key==="daily"&&round===1) {
if(!panel.querySelector(".gm-dl > div:nth-child(2)")) throw new Error("После ошибки нет строки подсказок");
} else clock.next();
}
const score=panel.querySelector(".gm-end h2")?.textContent?.match(/^\d+/)?.[0];
const record=gmRaw()[key+"|"+level];
if(Number(score)!==points||record!==points||gmGet()[key]!==points) throw new Error("Уровень "+level+": очки "+score+", рекорд "+record+", ожидалось "+points);
open();
await wait();
if(!gmH) throw new Error("Повторный запуск не создал раунд");
if(["blur","crop","quiz"].includes(key)) {
if(!clock.pending.has(gmTm)) throw new Error("У раунда нет таймера");
} else if(key==="daily") {
const answerId=admGameAnswers(key,[],panel,pool,responses)[0];
const target=pool.find(m=>"p"+m.tmdb_id===answerId);
$("#gmIn").value=target.title;
$("#gmIn").dispatchEvent(new Event("input"));
choicesFor()[0].click();
} else if(key==="tl") {
for(let i=0;i<5;i++) {
const bs=choicesFor();
const [answer]=admGameAnswers(key,bs,panel,pool,responses);
bs.find(b=>b.dataset.a===answer).click();
}
} else choicesFor()[0].click();
const before=panel.innerHTML;
gmStop();
if(gmH||gmTm||gmNext||gmFrame||clock.gameTimers()||panel.innerHTML!==before) {
throw new Error("После остановки остались обработчики или таймеры: "+clock.gameTimers()+" "+JSON.stringify([...clock.pending.values()].map(x=>[x.type,x.delay,x.label])));
}
}
return "3 уровня × "+rounds+" раундов; очки и три рекорда: "+points+"; таймеров после остановки: 0";
}
/* ADM:games END */

/* ADM:progress START — ожидаемые результаты достижений, пасхалок, карты и статистики. */
function admAchievementThresholds({list}) {
const movie={status:"watched",media_type:"movie",year:"2026",genres:"",tmdb_rating:0};
const make=(n,fields={})=>Array.from({length:n},(_,i)=>({...movie,...(typeof fields==="function"?fields(i):fields)}));
const year=String(new Date().getFullYear());
const nEggs=11;
const medals=[
["watch",[25,100,250],n=>make(n)],["tv",[3,10,25],n=>make(n,{media_type:"tv"})],
["year",[12,52,100],n=>make(n,{watched_at:year+"-04-01"})],
["fresh",[3,10,20],n=>make(n,{year})],["classic",[5,15,30],n=>make(n,{year:"1980"})],
["decades",[3,5,8],n=>make(n,i=>({year:String(1930+10*i)}))],
["high",[5,20,50],n=>make(n,{tmdb_rating:8})],["trash",[1,5,15],n=>make(n,{tmdb_rating:4})],
["hours",[50,200,500],n=>make(n,{runtime:60})],
["binge",[2,3,5],n=>make(n,{watched_at:"2025-02-01"})],
["streak",[3,6,12],n=>make(n,i=>({watched_at:"2025-"+String(i+1).padStart(2,"0")+"-01"}))],
["weekend",[10,30,80],n=>make(n,{watched_at:"2025-01-04"})],
["long",[5,15,30],n=>make(n,{runtime:150})],["short",[5,15,30],n=>make(n,{runtime:95})],
["plan",[10,30,75],n=>make(n,{status:"watchlist"})],
["rate",[10,50,150],n=>make(n,{my_rating:8})],["note",[5,20,50],n=>make(n,{note:"текст"})],
["ten",[3,10,25],n=>make(n,{my_rating:10})],["nine",[20,60,120],n=>make(n,{my_rating:9})],
["mid",[10,40,100],n=>make(n,{my_rating:7})],["harsh",[1,5,15],n=>make(n,{my_rating:4})],
["gap",[3,10,25],n=>make(n,{my_rating:9,tmdb_rating:6})],
["genre",[8,12,16],n=>make(n,i=>({genres:String(i)}))],
...[["g_thr","триллер",5,20,50],["g_sf","фантастика",5,20,50],["g_com","комедия",5,20,50],["g_hor","ужасы",3,10,25],["g_det","детектив",3,10,25],["g_fan","фэнтези",3,10,25],["g_cart","мультфильм",3,10,25]]
.map(([id,genre,...levels])=>[id,levels,n=>make(n,{genres:genre})]),
["friends",[1,2],n=>{friends=Array.from({length:n},()=>({}));return [];}],
["card",[2,3,4],n=>{profile=Object.fromEntries(["display_name","bio","avatar_url","banner_url"].slice(0,n).map(k=>[k,"x"]));return [];}],
["world",[5,10,20],n=>{
const films=make(n,i=>({tmdb_id:i}));
cnC=Object.fromEntries(films.map((m,i)=>[cnKey(m),["C"+i]]));
return films;
}],
["ny",[1,3,7],n=>make(n,{watched_at:"2025-12-24"})],["hw",[1,3,7],n=>make(n,{watched_at:"2025-11-02"})],
["sum",[5,15,30],n=>make(n,{watched_at:"2025-08-31"})],
["first",[2],n=>n?make(1,{my_rating:8,note:n>=2?"текст":""}):[]],
...[["re","re",1,5,15],["hk","hk:date",10],["gs","gs",1,10,30],["warm","warm",1],["bk","bk",1,3]]
.map(([id,key,...levels])=>[id,levels,n=>{localStorage.setItem(actKey(),JSON.stringify({[key]:n}));return [];}]),
["eggs",[1,6,nEggs],n=>{localStorage.setItem(eggKey(),JSON.stringify(EGGS.slice(0,n).map(e=>e.id)));return [];}]
];
if(EGGS.length!==nEggs) throw new Error("Пасхалок "+EGGS.length+", ожидалось "+nEggs);
for(const [label,data] of [["пусто",[]],["DEMO",DEMO],["список",list]]) {
const values=achList({movies:data});
if(values.length!==medals.length-1+nEggs||new Set(values.map(a=>a.k)).size!==values.length||
values.some(a=>!Number.isFinite(a.v)||!Number.isFinite(a.lv)||a.t.some((x,i)=>i>0&&x<=a.t[i-1]))) {
throw new Error(label+": некорректные значения или число достижений "+values.length);
}
}
let runs=0;
friendsLoaded=true;
for(const [id,thresholds,build] of medals) {
thresholds.forEach((value,level)=>{
for(const n of [value-1,value]) {
movies=build(n);
const a=achList().find(x=>x.k===id);
const expected=level+Number(n===value);
if(!a||a.v!==n||a.lv!==expected||JSON.stringify(a.t)!==JSON.stringify(thresholds)) {
throw new Error(id+": на пороге "+n+" ожидался уровень "+expected+", получено "+JSON.stringify(a));
}
runs++;
}
});
}
return medals.length+" достижений: "+runs+" значений у порогов; пустой, DEMO и "+list.length+" записей списка";
}
function admEggActivation() {
const ids=["logo","konami","popcorn","matrix","night","trophy","rain","dark","rule","take2","time"];
if(new Set(EGGS.map(e=>e.id)).size!==ids.length||ids.some(id=>!EGGS.some(e=>e.id===id))) throw new Error("Набор пасхалок отличается от ожидаемого");
const verify=(id,fire)=>{
const before=eggSet().size;
const effects=document.querySelectorAll(".egg-fx,.proj").length;
fire();
if(!eggSet().has(id)||eggSet().size!==before+1) throw new Error("Пасхалка не открылась: "+id);
if(id==="dark"?typeof projFlash!=="function":!EGG_FX[id]?.[0]) throw new Error("Для пасхалки нет эффекта: "+id);
if(!reduceMo()&&document.querySelectorAll(".egg-fx,.proj").length<=effects) throw new Error("Эффект не появился: "+id);
const earned=achList().find(a=>a.k==="egg_"+id);
if(earned?.lv!==1) throw new Error("Пасхалке не выдано достижение: "+id);
};
const clicks=(el,n)=>{for(let i=0;i<n;i++) el.click();};
$("#logoHome").onclick=e=>e.preventDefault();
verify("logo",()=>clicks($("#logoHome"),7));
const keys={
konami:"ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight KeyB KeyA",
popcorn:"KeyP KeyO KeyP KeyC KeyO KeyR KeyN",matrix:"KeyM KeyA KeyT KeyR KeyI KeyX"
};
for(const [id,seq] of Object.entries(keys)) verify(id,()=>seq.split(" ").forEach(code=>document.body.dispatchEvent(new KeyboardEvent("keydown",{code,bubbles:true}))));
verify("night",()=>window.admStartupTimers.get(5000)?.());
isGuest=true;
$("#profileView").innerHTML='<div id="achTrophy"></div><div class="mstats"><span>средняя оценка</span></div>';
achBind();
verify("trophy",()=>clicks($("#achTrophy"),10));
verify("rain",()=>clicks($("#profileView .mstats span"),10));
verify("dark",()=>["dark","light","dark","light","dark"].forEach(setTheme));
const q=document.createElement("input");
q.id="fq";
document.querySelector("#fq")?.remove();
document.body.appendChild(q);
q.value="fight club";
verify("rule",()=>q.dispatchEvent(new Event("input",{bubbles:true})));
$("#mvBody").innerHTML='<img src="https://image.tmdb.org/t/p/w92/test.png" alt="">';
verify("take2",()=>clicks($("#mvBody img"),3));
isGuest=false;
rateDialog("Время",0,"",today(),true);
verify("time",()=>$("#dTimeEgg").click());
$("#dlg").close();
if(achList().find(a=>a.k==="eggs")?.lv!==3) throw new Error("Не получен золотой уровень за все пасхалки");
return "Открыто 11 пасхалок через события и часы; 11 достижений, золотой «Охотник»";
}
function admWorldMap() {
const host=document.createElement("div");
host.innerHTML=mapTab();
document.body.append(host);
movies=[
{status:"watched",media_type:"movie",tmdb_id:8,title:"Фильм",year:"2008"},
{status:"watched",media_type:"tv",tmdb_id:8,title:"Сериал",year:"2011"},
{status:"watched",media_type:"movie",tmdb_id:9,title:"Без координат",year:"2019"},
{status:"watchlist",media_type:"movie",tmdb_id:10,title:"Позже"}
];
cnC={"movie:8":["US","FR","US"],"tv:8":["FR"],"movie:9":["XX"],"movie:10":["JP"]};
const counts=()=>Object.fromEntries(Object.entries(cnAgg()).map(([k,v])=>[k,v.length]));
const data=counts();
if(data.US!==1||data.FR!==2||data.XX!==1||data.JP||Object.keys(data).length!==3) throw new Error("Агрегация стран: "+JSON.stringify(data));
let frames=0;
window.requestAnimationFrame=()=>++frames;
mapBind();
mapFrame(0);
const markers=mapB.map(b=>b.cc).sort().join(",");
const totals=[...$("#mapS").querySelectorAll("b")].slice(0,2).map(e=>Number(e.textContent));
if(markers!=="FR,US"||totals[0]!==3||totals[1]!==3) throw new Error("Точки: "+markers+"; стран/записей: "+totals.join("/"));
const c=$("#mapC"),rect=c.getBoundingClientRect();
if(!(rect.width>0&&rect.height>0)) throw new Error("Кадр карты не получил размеры");
c.setPointerCapture=()=>{};
const pointer=(type,x,y)=>c.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:y,pointerId:1,bubbles:true}));
const us=mapB.find(b=>b.cc==="US");
const x=rect.left+us.px*rect.width/MW,y=rect.top+us.py*rect.height/MH;
pointer("pointerdown",x,y);pointer("pointerup",x,y);
if(mapSel!=="US"||tZ!==2.6||!$("#mapL [data-mf='8']")) throw new Error("Щелчок по точке не выбрал США");
$("#mapL [data-cc='FR']").click();
if(mapSel!=="FR"||$("#mapL").querySelectorAll(".map-f [data-mf]").length!==2) throw new Error("Строка Франции не показала две записи");
c.dispatchEvent(new WheelEvent("wheel",{deltaY:-100,cancelable:true}));
if(Math.abs(tZ-3.12)>1e-8) throw new Error("Масштаб колеса мыши: "+tZ);
const oldX=mX;
pointer("pointerdown",x,y);pointer("pointermove",x+40,y+20);pointer("pointerup",x+40,y+20);
if(!(mX>oldX&&mDrag===null)) throw new Error("Карта не переместилась при перетаскивании");
$(".mp-ctl [data-z='0']").click();
if(tZ!==1||tX||tY||mapSel) throw new Error("Сброс карты не вернул исходные координаты");
return "3 страны, 3 записи, 2 точки; щелчки, масштаб 3,12×, перетаскивание и сброс";
}
function admWheelCheck() {
movies=admFixture();
tab="watched";
whOpen();
const close=$("#wheel [data-wh='x']");
if(!close||whL.length<2) throw new Error("Колесо не открылось");
const callbacks=[];
window.requestAnimationFrame=f=>callbacks.push(f);
let checked=0;
for(const size of [2,5,10]) {
whL=movies.slice(0,size);
for(let sector=0;sector<size;sector++) {
callbacks.length=0;
const samples=[(sector+.5)/size,.5];
const base=Math.random;
Math.random=()=>samples.length?samples.shift():base();
$("#wheel [data-wh='go']").click();
if(!whSpin||callbacks.length!==1) throw new Error("Старт не запланировал вращение");
callbacks.shift()(performance.now()+5000);
Math.random=base;
const angle=Math.atan2(-1,0)-whA;
const normalized=((angle%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
const actual=Math.floor(normalized*size/(2*Math.PI));
const winner=$("#whR [data-wh='open']")?.dataset.tid;
if(whSpin||actual!==sector||winner!==String(whL[actual].tmdb_id)) throw new Error(size+" секторов: ожидался "+sector+", стрелка "+actual+", победитель "+winner);
checked++;
}
}
close.click();
if(!$("#wheel").hidden) throw new Error("Колесо не закрылось");
return checked+" вращений на 2, 5 и 10 секторах; кнопка открывает фильм под стрелкой";
}
function admWeekCheck() {
const checks=[["2025-12-29","2026-01-04",0],["2026-01-04","2026-01-05",1],["1969-12-29","1970-01-05",1]];
for(const [a,b,wanted] of checks) if(weekNo(b)-weekNo(a)!==wanted) throw new Error(a+" / "+b+": разница недель "+(weekNo(b)-weekNo(a)));
const scenarios=[
[[["2025-12-29"],["2026-01-04"],["2026-01-07"],["2025-12-22"]],3,true],
[[["2025-12-29"],["2025-12-22"],["2026-01-05","watchlist"],["2026-01-06","watched",true]],2,false],
[[["2026-01-05"],["2025-12-22"]],1,true],
[[["2025-12-22"]],0,false],
[[],0,false]
];
for(const [rows,n,cur] of scenarios) {
movies=rows.map(([watched_at,status="watched",date_guess=false])=>({watched_at,status,date_guess}));
const result=weekStreak();
streakUpd();
const badge=$("#streak");
if(result.n!==n||result.cur!==cur||badge.hidden!==(n<2)||badge.textContent!=="🔥 "+n) throw new Error(JSON.stringify(rows)+": ожидалось "+n+"/"+cur+", получено "+JSON.stringify(result));
}
return "3 границы календаря и 5 серий; учтены пропуск, дубли недели, «Хочу» и примерная дата";
}
function admFeatureChecks(add) {
const addFrame=(name,group,where,expect,test,get=()=>({}),options={})=>{
const {needs=[],...frameOptions}=options;
add(name,ctx=>admInPreferencesFrame(ctx,test,get(ctx),frameOptions),false,{group,where,expect,needs});
};
for(const spec of ADM_GAME_CASES) {
const [key,label,rounds,points]=spec,net=["tag","act","cast"].includes(key);
add(label,ctx=>{
const real=net&&ctx.mode==="real";
const list=real?movies.filter(m=>m.poster&&m.year).slice(0,80):[];
return admInPreferencesFrame(ctx,admPlayGame,{spec,real,list},{tmdb:real});
},false,{group:"Игры",where:"GAMES, gmOpen(), gmStop(), игра "+key,expect:rounds+" раундов, рекорд "+points+" на каждом уровне",needs:net?["tmdb"]:[],timeout:net?45000:8000});
}
addFrame("Игры: ограничение списка и параметры сложности","Игры","gmPage(), gmOpts(), gmT(), gmQ(), gmHD()","Киноигры доступны сразу; игры по коллекции включаются с 8 фильмами. На трёх уровнях точные параметры",()=>{
const fixtures=admFixture();
for(const count of [0,7,8]) {
movies=fixtures.slice(0,count);
gmPage();gmMenu();
const buttons=Array.from(document.querySelectorAll("#gm .gm-c[data-g]"));
if(buttons.length!==GAMES.filter(game=>!game.menuOnly).length) throw new Error("Неполное меню при "+count+" фильмах");
for(const button of buttons) {
const locked=count<8&&!gmFeatured29.has(button.dataset.g);
if(button.disabled!==locked) throw new Error(button.dataset.g+" · "+count+" фильмов");
}
}
movies=fixtures;
const sample=movies[0],expected=[[3,20000,22000,.8],[4,12000,15000,.2],[6,7000,9000,.08]];
for(const [index,values] of expected.entries()) {
localStorage.setItem("gml",index+1);
const opts=gmOpts(sample),actual=[opts.length,gmT(),gmQ(),gmHD()];
if(!actual.every((n,i)=>n===values[i])||opts.filter(m=>m===sample).length!==1||new Set(opts.map(m=>m.title)).size!==opts.length) throw new Error("Уровень "+(index+1)+": "+actual.join("/"));
}
gmStop();
return "Киноигры доступны сразу, игры по коллекции — с 8 фильмами. Проверены 3 уровня сложности";
});
addFrame("Игры v36: бесконечная сложность и рекорд","Игры","games-v36.js, cinemaRun(), gmBest()","Три ошибки, очки, отдельный рекорд и повторная колода",()=>{
localStorage.setItem("gml","4");
localStorage.setItem(gmKey(),JSON.stringify({"casting|4":7,"casting|2":25}));
gmOpen();
$("#gm [data-g=casting]").click();
const click=selector=>{const button=$(selector);if(!button)throw Error("Нет кнопки "+selector);button.click();};
const answer=good=>{
 const actor=$("#gm .cinema-cast li").textContent;
 const film=cinemaDeck.find(item=>item.cast[0]===actor);
 const right="#gm [data-a='answer:"+film.id+"']";
 const wrong="#gm [data-a^='answer:']:not([data-a='answer:"+film.id+"'])";
 click(good?right:wrong);
};
click("#gm [data-a=hint]");
if(document.querySelectorAll("#gm .cinema-cast li").length!==2)throw Error("Кастинг не открыл второго актёра");
for(let i=0;i<cinemaDeck.length+1;i++){answer(true);click("#gm [data-a=advance]");}
if(!$("#gm .cinema-metrics").textContent.includes("Новый рекорд"))throw Error("Нет живого рекорда");
for(let i=2;i>=0;i--){
 answer(false);
 if(!$("#gm .cinema-metrics").textContent.includes(i+" / 3"))throw Error("Жизней должно остаться "+i);
 click("#gm [data-a=advance]");
}
if(!$("#gm .cinema-finale")||gmGet().casting!==cinemaDeck.length+1||gmRaw()["casting|2"]!==25)throw Error("Результат или отдельные рекорды не сохранены");
return "Колоде можно пройти больше одного цикла. Третья ошибка завершает забег, рекорды разделены по сложности";
});
addFrame("Игры v36: Кадр дня переживает перезагрузку","Игры","games-v36.js, cinemaDaily()","Четыре попытки и сохранение выбранных вариантов",()=>{
gmOpen();$("#gm [data-g=frame-daily]").click();
const film=cinemaDailyFilm();
const wrong="#gm [data-a^=daily-]:not([data-a='daily-"+film.id+"']):not(:disabled)";
$(wrong).click();cinemaDaily();
if(!$("#gm [role=status]").textContent.includes("2 из 4"))throw Error("Попытка потерялась");
for(let i=0;i<3;i++)$(wrong).click();
if(!$("#gm [data-a=share]")||$("#gm [data-a^=daily-]"))throw Error("После четырёх ошибок раунд не завершился");
return "Набор вариантов и число попыток сохранились. Поделиться результатом можно после окончания";
});
addFrame("Игры v36: Слепой топ-5 и топ-10","Игры","games-v36.js, cinemaBlind()","Свободные места заполняются один раз, потом виден весь топ",()=>{
for(const size of [5,10]){
 gmOpen();$("#gm [data-g=blind]").click();$("#gm [data-a=size-"+size+"]").click();
 for(let i=size-1;i>=0;i--)$("#gm [data-a=rank-"+i+"]").click();
 const titles=[...document.querySelectorAll("#gm .cinema-ranking li b")].map(item=>item.textContent);
 if(titles.length!==size||new Set(titles).size!==size||!$("#gm [data-a=share]"))throw Error("Итог топ-"+size+" неверен");
}
return "Оба размера топа проходят до итоговой карточки";
});
addFrame("Игры v36: комнаты и фильтры рейтинга","Игры","games-v36.js, cinemaTeam(), cinemaBoard()","Три вида подсказок, общий ответ и запросы фильтров",async()=>{
userId="game-fixture";gmOpen();
const films=cinemaDeck.slice(0,6),code="00000001-0000-0000-8000-000000000001",calls=[];
sb.rpc=async(name,args)=>{
 calls.push([name,args]);
 if(name==="cinema_team_guess")return {data:{code,type:"team",game:"double",films:films.map(f=>f.id),host:true,joined:true,round:args.p_round+1,score:args.p_round+1,last_good:true}};
 return {data:[{place:1,nickname:"Игрок",score:9,mine:true}]};
};
cinemaTeam({code,films,host:true,joined:true,round:0,score:0},gmRun);
if(!$("#gm [data-cinema-picture=crop]"))throw Error("Первый вид подсказки отсутствует");
for(let i=0;i<6;i++){
 if(!$("#gm [role=status]")?.textContent.includes(cinemaVariants[i%3]))throw Error("Пропущена вариация "+i);
 $("#gm [data-a='team:"+films[i].id+"']").click();await Promise.resolve();await Promise.resolve();
}
if($("#gm [data-a^=team]")||!$("#gm [role=status]").textContent.includes("завершён"))throw Error("Общая игра не закончилась");
gmStop();cinemaBoard("casting");
const filter=(name,value)=>{const control=$("#gm select[name="+name+"]");control.value=value;control.dispatchEvent(new Event("change"));};
filter("record-scope","friends");filter("record-period","week");
await Promise.resolve();await Promise.resolve();
const [name,params]=calls.at(-1);
if(name!=="cinema_leaderboard"||!params.p_friends||!params.p_week||!$("#gm .cinema-mine"))throw Error("Фильтры лидеров не переданы или строка потеряна");
return "Двойной сеанс: три вариации. Рейтинг: друзья и неделя поступают вместе, свой результат отмечен";
});
addFrame("Игры v36: без спойлеров и одинаковый вызов","Игры","games-v36.js, cinemaDescription(), cinemaRoomChoices()","Описание открывается явно, варианты у друзей совпадают",()=>{
const film=cinemaDeck[0],room={code:"00000001-0000-0000-8000-000000000001"};
const a=cinemaRoomChoices(room,film).map(f=>f.id),b=cinemaRoomChoices(room,film).map(f=>f.id);
if(a.join()!==b.join()||!a.includes(film.id)||new Set(a).size!==6)throw Error("Списки вариантов не совпадают");
const box=document.createElement("div");document.body.append(box);
box.innerHTML=cinemaDescription("Скрытое описание");
LSS("cinema:spoilers","1");cinemaOnSpoilers();
if(box.firstElementChild.open)throw Error("Описание осталось открыто");
box.querySelector("summary").click();
if(!box.firstElementChild.open)throw Error("Нельзя открыть описание вручную");
return "Оба участника получают одинаковые варианты. Описание можно раскрыть по желанию";
});
addFrame("Достижения: уровни и пороги","Достижения","achList(), actKey(), eggKey()","Значения у каждого порога, уникальные ключи",admAchievementThresholds,
()=>({list:movies.length?movies.slice():admFixture()}));
addFrame("Пасхалки: все способы активации","Достижения","EGGS, EGG_FX, eggFound(), themeEgg(), обработчики событий","11 разных пасхалок дают эффекты и достижения",admEggActivation,undefined,{date:"2026-11-24T03:00:00"});
addFrame("Карта: страны, точки и управление","Карта","cnAgg(), mapBind(), mapDraw(), mapSelect()","3 страны, 3 уникальные записи, 2 точки",admWorldMap);
addFrame("Колесо: победитель под стрелкой","Колесо","whGo(), whDone(), сектор canvas","17 вращений дают фильм из сектора под стрелкой",admWheelCheck);
addFrame("Серия недель: границы, пропуск и метка","Серия недель","weekNo(), weekStreak(), streakUpd()","Три календарные границы и пять сценариев",admWeekCheck,undefined,{date:"2026-01-07T12:00:00"});
}
/* ADM:progress END */
/* ADM:final START — импорт, гость, данные, файлы, экскурсия и обработчики. */
async function admCaptureDownload(action) {
let blob=null,file="";
URL.createObjectURL=value=>{blob=value;return "blob:adm-capture";};
URL.revokeObjectURL=()=>{};
HTMLAnchorElement.prototype.click=function() {file=this.download;};
action();
if(!blob||!file) throw new Error("Экспорт не создал файл");
return {file,blob,text:await blob.text()};
}
async function admCsvRoundtrip() {
userId="__adm_files";
movies=[
{...admFixture()[0],title:'  Название, "А"; (часть)  ',note:'строка 1, "цитата"\nстрока 2',genres:"драма, комедия",date_guess:true},
{...admFixture()[10],tmdb_id:ADM_FX_ID0,my_rating:null,watched_at:null,season:2,episode:5},
{...admFixture()[14],year:"",title:"В очереди",my_rating:null,note:null,watched_at:null}
];
const original=movies.slice();
const result=await admCaptureDownload(exportCsv);
if(!result.file.endsWith(".csv")) throw new Error("Имя экспорта: "+result.file);
const items=imReadCsv(result.text);
if(items.length!==original.length||items.some(i=>!i.saved)) throw new Error("Повторный импорт распознал строк: "+items.length);
const incoming=[];
sb.from=()=>({upsert:async rows=>{incoming.push(...rows);return {error:null};}});
load=async()=>{};
go=()=>{};
window.fetch=()=>{throw new Error("Собственный CSV обратился к сети");};
movies=[];
await imRun(items,"watched",{dir:"new",upd:false,n:items.length});
for(const m of original) {
const row=incoming.find(x=>keyOf(x)===keyOf(m));
const fields=["tmdb_id","media_type","title","year","status","my_rating","watched_at","tmdb_rating","runtime","genres","note","date_guess","poster","created_at","season","episode"];
const diff=fields.filter(key=>(row?.[key]??null)!==(m[key]===""&&key==="note"?null:m[key]??null));
if(diff.length) throw new Error(keyOf(m)+": изменились поля "+diff.join(", "));
}
const thirdParty=imReadCsv('name_rus;name_eng;rating;date\n"Фильм (2010)";Title;8;29.02.2024\n"Второй";Second;;29.02.2025');
if(thirdParty.length!==2||thirdParty[0].eng!=="Title"||thirdParty[0].date!=="2024-02-29"||thirdParty[1].date||thirdParty[0].saved) throw new Error("Обычный CSV: не сохранилось название или принята невозможная дата");
const legacy=imReadCsv('name_rus,name_eng,rating,date,status,type,tmdb_id,tmdb_rating,runtime,genres,note\nФильм (1975),,9,2026-01-01,watched,movie,900001,8.1,120,драма,заметка');
window.fetch=admFxFetch(()=>{throw new Error("Нет тестового адреса TMDB");},{calls:[],unrouted:[]});
incoming.length=0;
await imRun(legacy,"watched",{dir:"new",upd:false,n:1});
if(incoming.length!==1||incoming[0].poster!=="/__adm_stub_0.jpg"||incoming[0].note!=="заметка") throw new Error("Старый экспорт: не восстановлен постер");
return "3 записи прошли экспорт и повторный импорт, включая сериал, очередь и многострочную заметку. Обычный CSV: 2 строки; старый экспорт восстанавливает постер";
}
async function admJsonDryRun() {
userId="__adm_json";
const full=admFixture().slice(0,3);
movies=full;
localStorage.setItem("ign:"+userId,'["fixture"]');
const backup=await admCaptureDownload(exportJson);
const data=JSON.parse(backup.text);
if(!backup.file.endsWith(".json")||data.app!=="poisk-kadrov"||data.movies.length!==3||data.prefs["ign:@"]!=='["fixture"]') throw new Error("JSON-экспорт не сохранил записи и настройки");
movies=[full[0]];
const before=movies;
let confirmations=0;
window.confirm=()=>{confirmations++;return false;};
const ready=await restoreBackup(backup.blob,{dryRun:true});
if(ready.valid!==3||ready.existing!==1||ready.rows.length!==2||ready.invalid||ready.duplicates||movies!==before||admDbCalls||confirmations) throw new Error("Пробный прогон вернул "+JSON.stringify(ready));
for(const row of ready.rows) {
const original=full.find(m=>keyOf(m)===keyOf(row));
if(row.user_id!==userId||BK_COLS.some(k=>original[k]!==row[k])) throw new Error("Данные импорта отличаются: "+keyOf(row));
}
data.movies.push(data.movies[1],{...data.movies[2],tmdb_id:0});
const invalid=await restoreBackup(new Blob([JSON.stringify(data)]),{dryRun:true});
if(invalid.invalid!==1||invalid.duplicates!==1||invalid.rows.length!==2||admDbCalls||confirmations) throw new Error("Ошибки и повторы резервной копии не отсеяны");
return "3 записи в JSON; 1 уже есть, 2 готовы к добавлению; повтор и плохой ID отброшены; записей в БД: 0";
}
async function admGuestWrites() {
isGuest=true;
const initial=await sb.from("movies").select("*");
if(initial.error||initial.data.length!==DEMO.length||initial.data===DEMO||initial.data[0]===DEMO[0]) throw new Error("Гостевое чтение не вернуло копию DEMO");
for(const verb of ["insert","update","upsert","delete"]) {
const result=await sb.from("movies")[verb]({title:"Тест"}).eq("id",DEMO[0].id).select();
if(result.status!==401||!result.error||result.data!==null) throw new Error(verb+": запись не заблокирована");
}
const invite=await sb.rpc("add_friend",{code:"test"});
const upload=await sb.storage.from("avatars").upload("test",new Blob(["x"]));
const after=await sb.from("movies").select("*");
if(!invite.error||!upload.error||admDbCalls||JSON.stringify(initial.data)!==JSON.stringify(after.data)) throw new Error("Гость изменил данные или вышел в Supabase: "+admDbCalls);
return "4 операции записи, добавление друга и загрузка заблокированы; DEMO цел; обращений к Supabase: 0";
}
function admMovieData(list) {
const invalid=[],seen=new Set();
const allowedStatus=new Set(["watched","watchlist"]);
for(const [i,m] of list.entries()) {
const problems=[];
if(!m||typeof m!=="object") {invalid.push("строка "+(i+1)+": нет записи");continue;}
const id=m.tmdb_id,type=m.media_type??"movie";
if(!Number.isSafeInteger(id)||id<=0) problems.push("tmdb_id");
if(!["movie","tv"].includes(type)) problems.push("media_type");
if(typeof m.title!=="string"||!m.title.trim()) problems.push("название");
if(!allowedStatus.has(m.status)) problems.push("status");
if(m.my_rating!=null&&(!Number.isInteger(m.my_rating)||m.my_rating<1||m.my_rating>10)) problems.push("my_rating");
if(m.watched_at!=null&&!realCalendarDate(m.watched_at)) problems.push("watched_at");
if(m.created_at!=null&&(!realCalendarDate(String(m.created_at).slice(0,10))||!Number.isFinite(Date.parse(m.created_at)))) problems.push("created_at");
const key=keyOf(m);
if(seen.has(key)) problems.push("дубль "+key);
seen.add(key);
if(problems.length) invalid.push("строка "+(i+1)+": "+problems.join(", "));
}
if(invalid.length) throw new Error(invalid.length+" проблемных строк из "+list.length+": "+invalid.slice(0,6).join("; "));
return list.length+" записей, "+seen.size+" уникальных ключей; оценки, даты и статусы корректны";
}
function admExactYear() {
const item={...admFixture()[0],watched_at:"2026-02-20",runtime:120,my_rating:6,date_guess:false};
movies=[item,{...item,tmdb_id:102,watched_at:"2026-07-10",runtime:600,my_rating:10,date_guess:true},
{...item,tmdb_id:103,status:"watchlist",watched_at:"2026-03-10"},{...item,tmdb_id:104,watched_at:"2025-12-31"}];
let box=$("#yrBox");
if(!box) {box=document.createElement("div");box.id="yrBox";document.body.append(box);}
yearBox("2026");
const stats=[...box.querySelectorAll(".stat b")].map(x=>x.textContent);
const displayed=[...box.querySelectorAll(".strip [data-tid]")].map(x=>x.dataset.tid);
if(stats.slice(0,3).join("/")!=="1/2/6,0"||displayed.join()!==String(item.tmdb_id)||!box.querySelector(".hint")?.textContent.includes("1.")) throw new Error("Итог года: "+stats.join("/")+", лучшие: "+displayed.join(", "));
return "1 просмотр, 2 часа, средняя 6,0. Примерная дата не повлияла на итог и список лучших";
}
async function admFetchLocal(path) {
const url=new URL(path,location.href);
if(url.origin!==location.origin) throw new Error("Ожидается файл с того же сайта: "+url.pathname);
const response=await fetch(url.href,{cache:"no-store"});
if(!response.ok) throw new Error(url.pathname+": HTTP "+response.status);
return response;
}
async function admPng(path,width,height) {
const data=new DataView(await(await admFetchLocal(path)).arrayBuffer());
if(data.byteLength<24||data.getUint32(0)!==0x89504e47||
data.getUint32(4)!==0x0d0a1a0a||data.getUint32(12)!==0x49484452||
data.getUint32(16)!==width||data.getUint32(20)!==height) throw new Error(path+": требуется PNG "+width+"×"+height);
}
async function admManifestCheck() {
const link=document.querySelector('link[rel="manifest"][href]');
if(!link) throw new Error("Нет ссылки на manifest");
const url=new URL(link.getAttribute("href"),location.href);
const json=JSON.parse(await(await admFetchLocal(url)).text());
if(typeof json.name!=="string"||!json.name.trim()||typeof json.start_url!=="string"||!json.start_url.trim()||!Array.isArray(json.icons)) throw new Error("В manifest отсутствуют name, start_url или icons");
await admFetchLocal(new URL(json.start_url,url));
for(const px of [192,512]) {
const icon=json.icons.find(x=>x.sizes?.split(/\s+/).includes(px+"x"+px));
if(!icon?.src) throw new Error("В manifest нет иконки "+px);
await admPng(new URL(icon.src,url),px,px);
}
return json.name+": start_url отвечает, PNG 192×192 и 512×512 совпадают с объявлением";
}
async function admWorkerCheck() {
const source=await(await admFetchLocal("sw.js")).text();
const name=/\b(?:const|let)\s+C\s*=\s*["'](kadry-v[\w.-]+)["']/.exec(source)?.[1];
if(!name) throw new Error("В sw.js не найдена версия кэша kadry-v*");
if(!navigator.serviceWorker||!window.caches) throw admSkip("Браузер или режим запуска не поддерживает Service Worker/Cache Storage");
const reg=await navigator.serviceWorker.getRegistration(location.href);
if(!reg?.active) throw admSkip("Service Worker ещё не активирован в этой вкладке");
const active=new URL(reg.active.scriptURL),wanted=new URL("sw.js",location.href);
const all=await caches.keys();
if(active.origin!==wanted.origin||active.pathname!==wanted.pathname||!all.includes(name)) {
throw new Error("Версия в sw.js: "+name+"; активный файл: "+active.pathname+"; кэши приложения: "+(all.filter(x=>x.startsWith("kadry-v")).join(", ")||"нет"));
}
if(typeof MessageChannel!=="function"||typeof reg.active.postMessage!=="function") {
throw admSkip("Нельзя запросить версию активного Service Worker");
}
const channel=new MessageChannel();
let timer;
let activeName;
try {
activeName=await new Promise((resolve,reject)=>{
timer=setTimeout(()=>reject(admSkip("Активный sw.js не ответил. Если вы только обновили файлы, дождитесь активации нового воркера")),1800);
channel.port1.onmessage=event=>resolve(event.data?.cache);
reg.active.postMessage({type:"kadry-cache-version"},[channel.port2]);
});
} finally {clearTimeout(timer);channel.port1.close();}
if(activeName!==name) throw new Error("Версия в sw.js: "+name+"; активная версия: "+(activeName||"не указана"));
return name+" совпадает с версией активного воркера и кэшем";
}
async function admPageMeta() {
const lang=document.documentElement.lang;
const admin=document.querySelector('meta[name="admin-email"]')?.content?.trim();
const og=document.querySelector('meta[property="og:image"]')?.content?.trim();
if(lang!=="ru"||!admin||!og) throw new Error("html lang, admin-email или og:image не заполнены");
await admPng("og-image.png",1200,630);
await admPng("apple-touch-icon.png",180,180);
return "lang=ru, admin-email заполнен; og:image 1200×630 и Apple-иконка 180×180 доступны";
}
async function admTourCheck() {
window.fetch=admFxFetch(()=>{throw new Error("Сеть экскурсии отключена");},{calls:[],unrouted:[]});
isGuest=true;
$("#app").hidden=false;
$("#auth").hidden=true;
$("#guestBar").hidden=false;
userId="guest";
friendsLoaded=true;
movies=admFixture();
const titles=["Угадаешь фильм","Список, который","Есть идея","Твой сеанс"];
if(TOUR.length!==titles.length) throw new Error("Шагов экскурсии: "+TOUR.length);
const key=code=>document.body.dispatchEvent(new KeyboardEvent("keydown",{key:code,bubbles:true}));
tourStart();
if(!$("#trCard [data-tr=daily]"))throw Error("Вход в Кадр дня отсутствует на первом шаге");
let found=0;
for(const [i,title] of titles.entries()) {
if(i) key("ArrowRight");
const step=TOUR[i],card=$("#trCard");
if(ti!==i||!card.querySelector("h4")?.textContent.includes(title)||card.querySelectorAll(".tr-dots .on").length!==i+1) throw new Error("Шаг "+(i+1)+" отрисован неверно");
if(step.quiz){
card.querySelector('[data-tr-quiz="tron"]').click();
if(!card.querySelector("[role=status]").textContent.includes("ещё"))throw Error("Мини-раунд не даёт повторить");
card.querySelector('[data-tr-quiz="matrix"]').click();
if(!card.querySelector("[role=status]").textContent.includes("Верно"))throw Error("Мини-раунд не принял правильный ответ");
}
if(step.tag==="Обратная связь"&&!card.textContent.includes("ответить в чате"))throw Error("Шаг обратной связи пропал");
if(step.t&&tab!==step.t) throw new Error(title+": открылся экран "+tab);
if(i>0&&i<titles.length-1) {
const el=step.el?.();
if(!el||!el.isConnected||!el.getClientRects().length) throw new Error(title+": цель шага отсутствует");
found++;
}
}
key("ArrowLeft");
if(ti!==titles.length-2) throw new Error("Шаг назад не сработал");
$("#trNext").click();
if(ti!==titles.length-1) throw new Error("Кнопка «Далее» не вернула на финал");
key("Escape");
if(trOn||!$("#tour").hidden||localStorage.getItem("tour")!=="1") throw new Error("Экскурсия не закрылась или не сохранила признак прохождения");
return "Четыре шага, мини-раунд и Кадр дня на первом экране, обратная связь и навигация с клавиатуры";
}
function admHandlerNames({source}) {
const doc=new DOMParser().parseFromString(source,"text/html");
const names=new Set(),properties=new Set(),direct=new Set(),delegated=new Set(),inlineProps=/\bon(?:click|change|submit|input|keydown|error)\s*=\s*["']([^"'\n]*(?:\([^)]*\))?[^"'\n]*)/g;
const scripts=[...doc.querySelectorAll("script:not([src])")].map(e=>e.textContent);
const calls=value=>{
for(const [,name] of value.matchAll(/(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
if(!["if","switch","for","while","function","catch"].includes(name)) names.add(name);
}
};
for(const el of doc.querySelectorAll("*")) for(const attr of el.attributes) if(attr.name.startsWith("on")) calls(attr.value);
for(const script of scripts) {
for(const [,name] of script.matchAll(/\baddEventListener\(\s*["'][^"']+["']\s*,\s*([A-Za-z_$][\w$]*)\s*[,)]/g)) direct.add(name);
for(const [,name] of script.matchAll(/\.on(?:click|change|submit|input|keydown)\s*=\s*([A-Za-z_$][\w$]*)\s*[;}]/g)) properties.add(name);
for(const [,name] of script.matchAll(/\baddEventListener\(\s*["'][^"']+["']\s*,\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*(?:\{\s*(?:return\s+)?)?([A-Za-z_$][\w$]*)\s*\(/g)) {
if(!["if","switch","for","while","function","catch"].includes(name)) delegated.add(name);
}
for(const match of script.matchAll(inlineProps)) calls(match[1]);
}
const lookup=name=>{
try {return typeof window.eval(name)==="function";} catch(e) {return false;}
};
const local=name=>{
const id=name.replace(/[$]/g,"\\$");
const declaration=new RegExp("(?:^|[^\\w$.])"+id+"\\s*=\\s*(?:async\\s*)?(?:\\([^)]*\\)|[A-Za-z_$][\\w$]*)\\s*=>|\\bfunction\\s+"+id+"\\s*\\(");
return scripts.some(script=>declaration.test(script));
};
const missing=[...names].filter(name=>!lookup(name)).concat([...new Set([...properties,...direct,...delegated])].filter(name=>!lookup(name)&&!local(name)));
if(missing.length) throw new Error("Ссылки на отсутствующие функции: "+[...new Set(missing)].sort().join(", "));
const games=new Map(GAMES.map(g=>[g.k,g.run]));
const requiredGames=["frame-daily","casting","blind","double","board","duel","mind","odd-actor","atlas","roles","emojis","who","synopsis","grid","chain","handshakes","blur","crop","hl","tl","tag","odd","act","cast","quiz","daily"];
const gameCount=[...games.values()].filter(run=>typeof run==="function").length;
if(gameCount!==GAMES.length||requiredGames.some(key=>!games.has(key))||typeof go!=="function"||typeof restoreBackup!=="function") {
throw new Error("Обработчики игр, навигации или восстановления не найдены");
}
return(names.size+direct.size)+" имён в HTML/слушателях, "+properties.size+" обработчиков свойств, "+delegated.size+" прямых вызовов из слушателей, "+gameCount+" запусков игр";
}
async function admFeedbackCheck30() {
const user="feedback-fixture",other="other-fixture",timestamp="2026-01-01T09:00:00Z";
const ticket={id:"fixture-bug",user_id:user,kind:"bug",message:"Не открывается игра",status:"open",created_at:timestamp,updated_at:timestamp,sender_nickname:"Кинолюбитель"};
const tickets=[ticket,{...ticket,id:"other",user_id:other,message:"Чужая заявка"}],messages=[];
const oldFrom=sb.from,oldRpc=sb.rpc,oldStorage=sb.storage.from,oldConfirm=window.confirm;
const deletion=[];
sb.storage.from=()=>({remove:async paths=>{deletion.push(paths[0]);return {error:null};}});
let calls=0,admin=false;
userId=user;isGuest=false;profile={display_name:"Кинолюбитель"};
$("#auth").hidden=true;$("#app").hidden=false;
sb.from=table=>{
const filters={};
const query={
select(){return this;},eq(key,value){filters[key]=value;return this;},order(){return this;},range(){return this;},
insert(row){tickets.push({...row,status:"open",created_at:timestamp,updated_at:timestamp});return Promise.resolve({error:null});},
rows(){return(table==="site_feedback"?tickets:messages).filter(row=>Object.entries(filters).every(([key,value])=>row[key]===value));},
maybeSingle(){return Promise.resolve({data:this.rows()[0]||null,error:null});},
then(resolve){return Promise.resolve({data:this.rows(),error:null}).then(resolve);}
};
return query;
};
sb.rpc=async(name,args)=>{
if(name==="feedback_delete"){
 if(!admin)return {error:Error("Нет прав")};
 deletion.push(args.p_ticket);
 tickets.splice(tickets.findIndex(item=>item.id===args.p_ticket),1);
 messages.splice(0,messages.length);
 return {error:null};
}
if(name!=="feedback_reply")return {error:Error("Недопустимый RPC")};
calls++;
if(args.p_status)ticket.status=args.p_status;
messages.push({actor:admin?"admin":"user",body:args.p_message||"Исправлено",status:args.p_status,ticket_id:ticket.id,created_at:timestamp});
return {error:null};
};
const check=(ok,message)=>{if(!ok)throw Error(message);};
const waiting=(predicate,label)=>admWaitFor(predicate,{label,limit:2000});
let inbox;
try {
openFeedback();
const dialog=$("#feedbackDlg");
await waiting(()=>dialog.querySelector("[data-ticket]"),"История заявок недоступна");
check(dialog.querySelectorAll("[data-ticket]").length===1&&!dialog.textContent.includes("Чужая заявка"),"История не ограничена автором");
const filter=dialog.querySelector('.fb31-filters [name="kind"]');
filter.value="idea";filter.dispatchEvent(new Event("change"));
await waiting(()=>dialog.textContent.includes("Заявок по таким фильтрам нет"),"Фильтр не применился");
const restore=dialog.querySelector('.fb31-filters [name="kind"]');
restore.value="bug";restore.dispatchEvent(new Event("change"));
await waiting(()=>dialog.querySelector("[data-ticket]"),"Фильтр не вернул заявку");
dialog.querySelector("[data-ticket]").click();
await waiting(()=>dialog.querySelector(".fb30-bubble"),"Чат не открылся");
check(dialog.querySelector("[data-fb-list]").getAttribute("aria-pressed")==="true","Вкладка истории не активна в чате");
dialog.querySelector("[data-back]").click();
await waiting(()=>dialog.querySelector("[data-ticket]"),"Возврат к заявкам не работает");
check(dialog.querySelector('.fb31-filters [name="kind"]').value==="bug","Фильтр не восстановился");
dialog.querySelector("[data-ticket]").click();
await waiting(()=>dialog.querySelector(".fb30-bubble"),"Чат не открылся после возврата");
check(!dialog.querySelector("[data-fb-delete]"),"Автор видит удаление");
dialog.querySelector("textarea").value="Повторяется на другом экране";
dialog.querySelector('button[type="submit"]').click();
await waiting(()=>dialog.querySelector(".fb30-chat")?.textContent.includes("Повторяется"),"Ответ автора не появился");
dialog.close();
admin=true;
inbox=document.createElement("div");document.body.append(inbox);
await admFeedback(inbox);
await waiting(()=>inbox.querySelector("[data-ticket]"),"Входящие не открылись");
inbox.querySelector("[data-ticket]").click();
await waiting(()=>inbox.querySelector(".fb30-bubble"),"Админ не открыл заявку");
check(inbox.textContent.includes("Кинолюбитель"),"Ник автора пропал");
inbox.querySelector('[data-fb-state="fixed"]').click();
await waiting(()=>inbox.querySelector(".fb30-chat [data-state=fixed]"),"Статус не появился в чате");
check(calls===2,"Некорректное число отправок");
ticket.screenshot_path="owner/ticket.png";
inbox.querySelector("[data-refresh]").click();
await waiting(()=>inbox.querySelector("[data-fb-delete]"),"Кнопка удаления не появилась");
window.confirm=()=>false;
inbox.querySelector("[data-fb-delete]").click();
check(!deletion.length,"Отмена удаления изменила данные");
window.confirm=()=>true;
inbox.querySelector("[data-fb-delete]").click();
await waiting(()=>inbox.querySelector("[data-ticket]"),"После удаления не открылся список");
check(deletion.join(",")==="owner/ticket.png,fixture-bug"&&!inbox.textContent.includes("Не открывается игра"),"Удаление заявки или вложения не завершилось");
return "История, фильтры, переписка, статус, подтверждение и удаление с вложением";
}finally{$("#feedbackDlg")?.close();inbox?.remove();sb.from=oldFrom;sb.rpc=oldRpc;sb.storage.from=oldStorage;window.confirm=oldConfirm;}
}
async function admModernGames30() {
isGuest=true;userId="game-fixture";movies=admFixture();
const level=localStorage.getItem("gml");
$("#auth").hidden=true;$("#app").hidden=false;
go("games");
const waiting=(predicate,label)=>admWaitFor(predicate,{limit:3500,label});
try {
localStorage.setItem("gml","3");
gmMenu();
const displayed=["odd-actor","atlas","roles","emojis","who","synopsis","grid","chain","handshakes","mind"];
if(displayed.some(key=>!$("#gm [data-g='"+key+"']")))throw Error("Новая игра пропала из меню");
$("#gm [data-g='mind']").click();
$("#gm [data-a=start]").click();
const hero=gmCharacterBank29().find(row=>row.name==="Тоторо");
const run=gmRun;
for(let i=0;i<22&&gmRun===run;i++){
const action=$("#gm [data-a^='answer:']");
if(action){
const key=action.dataset.a.split(":")[1],value=hero.traits[key];
$("#gm [data-a='answer:"+key+":"+(value===true?"yes":value===false?"no":"unknown")+"']").click();
}else if($("#gm [data-a=correct]")&&$("#gm .gm-question29").textContent.includes("Тоторо")){
$("#gm [data-a=correct]").click();
}else if($("#gm [data-a=reject]"))$("#gm [data-a=reject]").click();
else break;
}
if(!$("#gm .gm-end")?.textContent.includes("Тоторо"))throw Error("Сайт не угадал тестового персонажа");
gmMenu();$("#gm [data-g='who']").click();$("#gm [data-a='type:anime']").click();
await waiting(()=>$("#gm .gm-typed29 input"),"На сложном уровне нужно вводить имя персонажа");
$("#gm [data-a^=hint-]").click();
if($("#gm [data-a^=hint-]:not([disabled])"))throw Error("Сложный уровень разрешил вторую подсказку");
$("#gm [data-a=skip]").click();$("#gm [data-a=next]").click();
if(!$("#gm .gm-status29")?.textContent.includes("2 из 8"))throw Error("Раунд не переключился");
const graph=gmConnections([
{id:1,title:"А",year:2000,cast:[{id:10,name:"Первый"},{id:11,name:"Второй"}]},
{id:2,title:"Б",year:2001,cast:[{id:11,name:"Второй"},{id:12,name:"Третий"}]},
{id:3,title:"В",year:2002,cast:[{id:12,name:"Третий"},{id:13,name:"Четвёртый"}]}
],false);
if(gmChainPaths(graph,1).get(3)?.join()!=="1,2,3"||gmChainPaths(graph,1,6,new Set([2])).has(3))throw Error("Проверка маршрута цепочки не прошла");
if(!gmGridAssignment([[{id:1},{id:2}],[{id:1}]],new Set())||gmGridAssignment([[{id:1}],[{id:1}]],new Set()))throw Error("Проверка единственности фильма в сетке не прошла");
return "10 игр в меню · угадывание персонажа · сложность · сетка и кратчайший маршрут";
}finally{gmStop();if(level===null)localStorage.removeItem("gml");else localStorage.setItem("gml",level);}
}

function admFinalChecks(add) {
const frame=(name,group,where,expect,check)=>
add(name,ctx=>admInPreferencesFrame(ctx,check),false,{group,where,expect});
frame("v37: подписи постеров, плотность и склонения","Интерфейс","tile(), word37(), profile-v37.css","Нет нативной подсказки, подписи скрываются, числа 1, 2, 5, 11 и 21 оформлены правильно",()=>{
const expected=["1 друг","2 друга","5 друзей","11 друзей","21 друг"];
if([1,2,5,11,21].map(n=>count37(n,"friend")).join()!==expected.join()||count37(23,"series")!=="23 сериала")throw Error("Ошибка склонения");
const wrap=document.createElement("div");$("#app").hidden=false;$("#app").append(wrap);
wrap.innerHTML=tile(admFixture()[0],0);
if(wrap.querySelector(".tile[title]")||!wrap.querySelector(".tile[aria-label]"))throw Error("Карточка вернула нативную подсказку");
setOpen();
const labels=$("#set [data-setting37=labels]"),density=$("#set [data-setting37=density]");
labels.value="hide";labels.dispatchEvent(new Event("change",{bubbles:true}));
density.value="compact";density.dispatchEvent(new Event("change",{bubbles:true}));
if(getComputedStyle(wrap.querySelector(".ov")).display!=="none"||document.documentElement.dataset.siteDensity!=="compact")throw Error("Настройка внешнего вида не применилась");
return "Числа склоняются. Нативной подсказки нет. Настройки подписей и плотности меняют вид";
});
frame("v37: активность, фильтры и страницы","Профиль","renderActivity37(), profile_activity_feed()","Пользователь, друг, дата и следующее событие отображаются с выбранными фильтрами",async()=>{
userId="test-actor";
const box=document.createElement("div");
document.body.append(box);
const items=Array.from({length:25},(_,i)=>({id:25-i,actor:i?"friend":"test-actor",nickname:"Киноман",kind:i?"achievement":"watched",title:i?"Критик":"Матрица",tmdb_id:i?null:603,value:1,happened_at:"2026-10-12T19:25:00Z",exact_time:!!i}));
const calls=[];
sb.rpc=async(name,args)=>{calls.push([name,args]);return{data:args.p_before_id?[]:items};};
const wait=async()=>{await Promise.resolve();await Promise.resolve();};
renderActivity37(box);
await wait();
if(box.querySelectorAll("li").length!==25||!box.textContent.includes("Вы")||!box.textContent.includes("Киноман"))throw Error("События или авторы исчезли");
if(box.querySelector("time").textContent!==activityDate37(items[0]))throw Error("Старая дата получила время");
box.querySelector(".activity-more37").click();await wait();
if(calls.at(-1)[1].p_before_id!==1)throw Error("Следующая страница не использует курсор");
const filter=box.querySelector("[name=who]");filter.value="friends";filter.dispatchEvent(new Event("change"));await wait();
if(calls.at(-1)[1].p_scope!=="friends"||calls.at(-1)[1].p_before_id!==null)throw Error("Фильтр не сбросил текущую страницу");
return "Рендерятся свои и чужие события, старые даты без времени, фильтр друзей и страницы работают";
});
frame("v37: кадр баннера и ссылки профиля","Профиль","profileCropDraw37(), profileUrl37(), profileBanner37()","Целиком сохраняются углы, ссылки отфильтрованы, новый баннер в кадре 3:1",()=>{
const source=document.createElement("canvas");
source.width=300;source.height=100;
const g=source.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,300,100);
g.fillStyle="#00ff00";g.fillRect(0,0,10,10);g.fillRect(290,90,10,10);
const frame=document.createElement("canvas");frame.width=1500;frame.height=500;
profileCropDraw37(frame,source,{fit:true,x:.5,y:.5,zoom:1});
const read=(x,y)=>frame.getContext("2d").getImageData(x,y,1,1).data;
if(read(1,1)[0]!==0||read(1498,498)[0]!==0||read(1,1)[1]!==255)throw Error("Потерялся угол баннера");
if(!profileBanner37({banner_url:"https://example.test/a.png",presentation:{bannerFrame:true}}).includes("framed37"))throw Error("Новый баннер не использует весь кадр");
if(profileUrl37("discord","javascript:alert(1)")||profileUrl37("discord","https://bad.test/users/123456789012")||!profileUrl37("discord","https://discord.com/users/123456789012"))throw Error("Проверка ссылки не прошла");
return "Углы баннера сохранены, ссылки платформ проверены";
});
frame("v37: итоги года в PNG","Импорт и экспорт","yearCard(), buildYearCard37()","Предпросмотр и кнопка PNG работают без системного меню",async()=>{
await yearCard({y:2026,n:22,hours:41,avg:"8,5",mon:[1,0,0,0,4,3,1,0,2,3,7,1],best:[],genre:"приключения"});
const dialog=$("#yearShare37"),preview=dialog?.querySelector("img");
if(!dialog?.open||!preview?.src.startsWith("blob:")||dialog.querySelector("[data-download]").disabled)throw Error("Карточка не готова");
let filename="";
HTMLAnchorElement.prototype.click=function(){filename=this.download;};
dialog.querySelector("[data-download]").click();
dialog.close();
if(filename!=="itogi-2026.png")throw Error("Нет файла PNG");
return "Предпросмотр готов. Кнопка скачивает itogi-2026.png";
});
frame("v37: фабрика вариантов Киноатласа","Игры","atlasRounds37(), atlasOptions37()","Разные страны и США среди неверных вариантов на каждом обычном уровне",()=>{
const countries=["JP","KR","FR","MX","DE","BR","IN","IT","CN","SE","ES","GB"];
const fixtures=[...Array.from({length:24},()=>["US"]),...countries.map(code=>[code])].map((codes,i)=>({film:{id:i},data:{codes,poster:"a.jpg"}}));
for(const [size,limit] of [[3,5],[4,6],[6,8]])for(let i=0;i<25;i++){
 const session=atlasRounds37(fixtures,limit),us=session.filter(row=>row.country==="US").length;
 if(session.length!==limit||us<1||us>2||new Set(session.map(row=>row.country)).size<limit-1)throw Error("Перекос в сторону США при размере "+size);
 for(const row of session){
  const options=atlasOptions37(row.country,row.data.codes,["US",...countries],size,["US","JP","KR"],true);
  if(options.length!==size-1||row.data.codes.some(code=>options.includes(code)))throw Error("Среди ответов есть ещё одна страна производства");
  if(row.country!=="US"&&!options.includes("US"))throw Error("США не используется как ложный вариант");
 }
}
return "75 партий: правильные ответы разных стран, США бывает отвлекающим вариантом";
});
frame("v37: форма коллекции и быстрые статусы","Коллекции и обратная связь","createCollection37(), feedbackActions37()","Создание внутри сайта, отдельные статусы идеи и ошибки",async()=>{
userId="fixture";
let name="";
sb.from=table=>({insert(payload){if(table==="collections")name=payload.name;return {select:()=>({single:async()=>({data:{id:1}})})};}});
createCollection37();
const dialog=$("#collectionDialog37"),form=dialog.querySelector("form");
form.elements.title.value="  Кино на выходные  ";form.requestSubmit();
await Promise.resolve();await Promise.resolve();
if(name!=="Кино на выходные"||dialog.open)throw Error("Форма не сохранила название");
if(!feedbackActions37({kind:"idea",status:"open"}).includes('data-fb-state="accepted"')||
 feedbackActions37({kind:"bug",status:"open"}).includes('data-fb-state="accepted"'))throw Error("Статусы идеи и ошибки перепутаны");
return "Название сохраняется без системного окна. Идеи получают «Интересно» и «Будет добавлено»";
});
frame("CSV: экспорт и повторный импорт","Импорт и экспорт","exportCsv(), imReadCsv(), imRun()","Тот же список после экспорта и импорта",admCsvRoundtrip);
frame("JSON: восстановление без записи","Импорт и экспорт","exportJson(), restoreBackup({dryRun:true})","План восстановления рассчитан, обращений к базе нет",admJsonDryRun);
frame("Гость: операции записи закрыты","Гость","guestQuery(), гостевые sb.from/rpc/storage","Чтение DEMO и отказ на четырёх операциях записи",admGuestWrites);
add("Данные списка: ключи, оценки, даты и статусы",()=>admMovieData(movies),false,{group:"Данные",where:"movies, keyOf(), realCalendarDate()",expect:"Дата существует в календаре; ключ уникален; поля валидны",needs:["data"]});
frame("Итоги года: фильтрация приблизительных дат","Данные","yearBox(), date_guess","Приблизительная дата исключена из итогов",admExactYear);
add("Manifest и иконки",admManifestCheck,false,{group:"PWA",where:"manifest.webmanifest, icon-192.png, icon-512.png",expect:"Стартовый URL отвечает, размеры PNG равны объявленным"});
add("PWA: версия кэша Service Worker",admWorkerCheck,false,{group:"PWA",where:"sw.js, navigator.serviceWorker, caches.keys()",expect:"Кэш версии из sw.js существует при активном воркере"});
add("Метаданные HTML и изображения",admPageMeta,false,{group:"PWA",where:"<html lang>, admin-email, og-image.png, apple-touch-icon.png",expect:"Метки заполнены, изображения доступны и нужного размера"});
frame("Экскурсия: переходы и цели шагов","Экскурсия","TOUR, tourStart(), tourStep(), tourEnd()","Четыре шага, мини-раунд и обратная связь",admTourCheck);
frame("История заявок, чат и статус","Обратная связь","feedbackDesk30(), feedback_reply()","Автор видит свои заявки, ответ и новый статус; запросы замоканы",admFeedbackCheck30);
frame("Новые игры и сложность","Игры","GAMES, gmReverseWho29(), gmChainPaths(), gmGridAssignment()","Игры запускаются, сложность меняет ответы и подсказки; задачи имеют корректное решение",admModernGames30);
add("HTML: ссылки на обработчики",async ctx=>{
const source=await admFetchCode(ctx.signal);
return admInPreferencesFrame(ctx,admHandlerNames,{source});
},false,{group:"Ссылки",where:"onclick/oninput, addEventListener(), GAMES",expect:"Все статические ссылки ведут на функции"});
}
/* ADM:final END */
/* ADM:journal START */
const admLogKinds={
error:"JavaScript",promise:"Promise",console:"Console",resource:"Ресурс",
csp:"CSP",fetch:"Fetch: ошибка",slow:"Fetch: медленно"
};
function admLogGroups(rows) {
const groups=new Map();
for(const row of rows) {
const key=JSON.stringify([row.k,row.m,(row.s||"").replace(/:\d+(?::\d+)?$/,"")]);
const group=groups.get(key);
if(!group) {
groups.set(key,{key,count:1,first:row.t,last:row.t,row});
continue;
}
group.count++;
group.first=Math.min(group.first,row.t);
if(row.t>=group.last) {group.last=row.t;group.row=row;}
}
return [...groups.values()].sort((a,b)=>b.count-a.count||b.last-a.last);
}
function admLogWhere(row) {
const fn=(row.stack||"").split("\n").map(line=>
/\bat ([A-Za-z_$][\w.$]*)(?:\s|$)/.exec(line)?.[1]||/^([A-Za-z_$][\w.$]*)@/.exec(line)?.[1]
).find(name=>name&&!["console.error","Object.record"].includes(name));
return [fn,row.s].filter(Boolean).join(" · ")||row.view||"консоль браузера";
}
function admExportRows() {
const safe=__adm.log.text;
const checks=(admR.checks||admR.tests).map(x=>({
id:safe(x.id,80),name:safe(x.name,150),group:safe(x.group,100),
status:x.status||x.cls,value:safe(x.value??x.msg,650),
where:safe(x.where,200),detail:x.id==="stress:chaos"?admStressTrace(x.detail):safe(x.detail,900),ms:x.ms
}));
const screens=admR.sweep.map(x=>({
key:safe(x.key,80),overflow:x.overflow,small:x.small,noName:x.noName,broken:x.broken,err:x.err
}));
return {checks,screens};
}
function admJournalJson() {
const log=__adm.log,{checks,screens}=admExportRows();
return JSON.stringify({type:"kadry-errors",version:1,created:new Date().toISOString(),
build:log.build,sw:log.sw||null,expectedCache:log.expectedCache,
rows:log.rows,checks,screens,health:admHealthExport(),themeMatrix:admR.themeMatrix||null,analysis:admR.analysis?.rows||[],budgets:admBudgetRows(),stress:(admR.stress||[]).map(row=>({...row,detail:row.id==="stress:chaos"?admStressTrace(row.detail):log.text(row.detail,900)})),mode:admR.mode||null},null,2);
}
function admCompactChecks(checks,safe) {
const families=new Map();
for(const row of checks){
if(!["bad","warn","skip"].includes(row.status))continue;
const key=row.status+"|"+(row.group||"Самотест");
const count=families.get(key)||{n:0,rows:[]};
count.n++;
if(count.rows.length<3)count.rows.push(row);
families.set(key,count);
}
return [...families].sort(([a],[b])=>["bad","warn","skip"].indexOf(a.split("|")[0])-["bad","warn","skip"].indexOf(b.split("|")[0]))
.flatMap(([key,entry])=>[admMark(key.split("|")[0])+" "+key.split("|")[1]+" · "+entry.n,
...entry.rows.map(row=>"- "+safe(row.name,88)+" · "+safe(row.value,105)),
...(entry.n>entry.rows.length?["Остальные проверки группы см. в JSON."]:[])]);
}
function admCompact() {
const log=__adm.log,{checks,screens}=admExportRows();
const groups=admLogGroups(log.rows.filter(row=>row.build===log.build)).slice(0,10),safe=log.text;
const sections=[
"Найди причину ошибок сайта «Поиск кадров», предложи точечное исправление и проверку.",
"Сборка "+log.build+" · SW "+(log.sw||"не определён")+
" · "+innerWidth+"×"+innerHeight+" · DPR "+devicePixelRatio+" · "+safe(navigator.userAgent,160),
"Группы ошибок (до 10):",
...groups.map(({row,count})=>"- "+(admLogKinds[row.k]||row.k)+" ×"+count+
" · "+safe(row.m,170)+" · где искать: "+safe(admLogWhere(row),120)),
...(!groups.length?["- нет записей"]:[]),
"Последний самотест ("+(admR.mode||"не запускался")+"), предупреждения, ошибки и пропуски:",
...admCompactChecks(checks,safe),
"Последний прогон экранов, проблемные:",
...screens.filter(x=>x.overflow>0||x.small||x.noName||x.broken||x.err).map(x=>
"- "+x.key+": ширина "+x.overflow+", мелкие "+x.small+", без имени "+x.noName+
", битые "+x.broken+", JS "+x.err)
];
const steps=groups.find(g=>g.row.steps?.length)?.row.steps?.slice(-9)||[];
const tail=steps.length?"\nШаги воспроизведения:\n"+steps.map(step=>"- "+safe(step,100)).join("\n"):"";
// Ограничение учитывает заголовки и оставляет место для действий.
return(sections.join("\n").length+tail.length<=6000?sections.join("\n")+tail:
sections.join("\n").slice(0,5965-tail.length).trimEnd()+"\n[Отчёт сокращён]\n"+tail).slice(0,6000);
}
function admExportBar() {
return '<div class="adm-bar"><button class="ab" type="button" data-adm-out="ai">Скопировать для ИИ</button>'+
'<button class="ab" type="button" data-adm-out="json">Скачать JSON</button></div>'+
'<details data-adm-fallback><summary>Показать текст для копирования</summary>'+
'<textarea readonly rows="9" aria-label="Текст отчёта" style="width:100%"></textarea></details>';
}
function admTextFallback(host,value,open) {
const box=host.querySelector("[data-adm-fallback]"),area=box?.querySelector("textarea");
if(!area) return;
area.value=value;
if(open) {box.open=true;area.focus();area.select();}
}
function admDownloadJson(filename,value,type="application/json") {
if(typeof URL.createObjectURL!=="function"||!("download" in HTMLAnchorElement.prototype)) return false;
let url;
try {
url=URL.createObjectURL(new Blob([value],{type}));
const anchor=document.createElement("a");
anchor.href=url;anchor.download=filename;
document.body.append(anchor);
try {anchor.click();} finally {anchor.remove();}
return true;
} catch(e) {return false;}
finally {if(url) setTimeout(()=>URL.revokeObjectURL(url),4500);}
}
function admBindExport(host) {
host.querySelector("[data-adm-fallback]").addEventListener("toggle",event=>{
const area=event.target.querySelector("textarea");
if(event.target.open&&!area.value) area.value=admCompact();
});
for(const button of host.querySelectorAll("[data-adm-out]")) {
button.onclick=async()=>{
const copy=button.dataset.admOut==="ai",value=copy?admCompact():admJournalJson();
const done=copy?await admCopy(value):admDownloadJson("kadry-errors-"+today()+".json",value);
admTextFallback(host,value,!done);
toast(done?(copy?"Отчёт скопирован":"JSON подготовлен. Текст доступен под кнопками."):"Текст выделен для ручного копирования");
};
}
}
function admErrors(body) {
const log=__adm.log;
body.innerHTML='<div id="admErrorExport">'+admExportBar()+'</div><div class="adm-bar">'+
'<label><input type="checkbox" id="admLogSave"> Сохранять журнал</label>'+
'<label><input type="checkbox" id="admLogSession"> Только новые за сессию</label>'+
'<select aria-label="Тип ошибки" id="admLogKind"></select>'+
'<select aria-label="Тема" id="admLogTheme"></select><select aria-label="Вкладка" id="admLogView"></select>'+
'<button class="ab" id="admLogRefresh">Обновить</button><button class="ab" id="admClr">Очистить журнал</button></div>'+
'<div id="admErrorCompare"></div><div id="admLogRows"></div>';
admBindExport(body.querySelector("#admErrorExport"));
const save=body.querySelector("#admLogSave"),recent=body.querySelector("#admLogSession");
save.checked=log.enabled;
save.onchange=()=>log.setEnabled(save.checked);
const fields=[["Kind","k","Все типы"],["Theme","theme","Все темы"],["View","view","Все вкладки"]];
const draw=()=>{
const filters=fields.map(([id,key,title])=>{
const element=body.querySelector("#admLog"+id),value=element.value;
const options=[...new Set(log.rows.map(row=>row[key]).filter(Boolean))].sort();
element.innerHTML='<option value="">'+title+'</option>'+options.map(x=>
'<option value="'+esc(x)+'">'+esc(admLogKinds[x]||x)+'</option>').join("");
if(options.includes(value)) element.value=value;
return [key,element.value];
});
const rows=log.rows.filter(row=>(!recent.checked||row.session===log.session)&&
filters.every(([key,value])=>!value||row[key]===value));
const groups=admLogGroups(rows);
const time=n=>new Date(n).toLocaleString("ru-RU");
body.querySelector("#admLogRows").innerHTML='<p class="hint">Записей: '+rows.length+' из '+log.rows.length+
' · групп: '+groups.length+'</p>'+(groups.map(({row,count,first,last})=>
'<div class="adm-card"><b>'+esc(admLogKinds[row.k]||row.k)+' ×'+count+'</b> · '+esc(row.m)+
'<div class="hint">'+esc(admLogWhere(row))+' · '+esc(row.theme||"без темы")+' · '+
esc(row.view)+'</div><div class="hint">Первое: '+time(first)+' · Последнее: '+time(last)+'</div></div>'
).join("")||"<p>По выбранным фильтрам записей нет.</p>");
};
for(const [id] of fields) body.querySelector("#admLog"+id).onchange=draw;
recent.onchange=draw;
body.querySelector("#admLogRefresh").onclick=draw;
body.querySelector("#admClr").onclick=()=>{if(confirm("Удалить записи журнала этого браузера?")) {log.clear();draw();}};
if(typeof admBindErrorCompare==="function") admBindErrorCompare(body.querySelector("#admErrorCompare"));
draw();
}
function admReportTools(body) {
const host=body.querySelector("#admToolExport"),preview=body.querySelector("#admRp");
host.innerHTML=admExportBar();
admBindExport(host);
if(typeof admTrailToggle==="function") admTrailToggle(host);
const size=document.createElement("p");
size.className="hint";
preview.before(size);
const draw=()=>{
const report=admReport();
preview.textContent=report;
size.textContent=report.length+" знаков · "+admBytes(__adm.log.bytes(report))+
(report.length>6000?" · Для чата: «Скопировать для ИИ» (до 6 000 знаков).":"");
return report;
};
draw();
body.querySelector("#admCp").onclick=async()=>{
const report=draw();
if(await admCopy(report)) toast("Полный отчёт скопирован");
else admTextFallback(host,report,true);
};
if(typeof admBindSnapshots==="function") admBindSnapshots(body,host);
}
/* ADM:journal END */
/* ADM:report START */
function admTrendStatus(value,good,warn=good) {
return !Number.isFinite(value)?"skip":value<=good?"ok":value<=warn?"warn":"bad";
}
function admReportData() {
const {checks,screens}=admExportRows(),log=__adm.log;
const nav=performance.getEntriesByType("navigation")[0]||{};
const source=admR.speed||{};
const speed=Object.fromEntries(Object.entries({
ttfb:source.ttfb??nav.responseStart,
fcp:source.fcp??__adm.vit.fcp,
lcp:source.lcp??__adm.vit.lcp,
cls:source.cls??__adm.vit.cls,
inp:source.inp||__adm.vit.inp||null
}).map(([key,n])=>[key,Number.isFinite(n)?Math.round(n*(key==="cls"?1000:1))/(key==="cls"?1000:1):null]));
const result=(id,group,name,status,value)=>({id,group,name,status,value});
const themes=admContrast().map(x=>result(x.th+":"+x.n,"Темы",x.th+" · "+x.n,
!Number.isFinite(x.r)?"skip":x.r>=4.5?"ok":"warn",Number.isFinite(x.r)?x.r.toFixed(2)+":1":"нет данных"));
for(const [key,skin] of Object.entries(SKINS)) {
const vars=Object.fromEntries(skin.v.split(";").filter(x=>x.includes(":")).map(x=>x.split(":").map(y=>y.trim())));
const pairs=[["--tx","--bg"],["--mut","--bg"],["--mut","--paper"],["--on-acc","--acc"],["--acc","--paper"]];
const ratios=pairs.map(([a,b])=>vars[a]&&vars[b]?admCr(vars[a],vars[b]):NaN);
const min=Math.min(...ratios);
themes.push(result("skin:"+key,"Темы",skin.n,!Number.isFinite(min)?"skip":min>=4.5?"ok":"warn",
Number.isFinite(min)?"минимальный контраст "+min.toFixed(2)+":1":"нет данных"));
}
const pages=screens.map(x=>result(x.key,"Экраны",x.key,
x.err||x.overflow>1?"bad":x.small||x.broken||x.noName?"warn":"ok",
"переполнение "+x.overflow+" · мелкие "+x.small+" · без имени "+x.noName+" · постеры "+x.broken+" · JS "+x.err));
const metrics=[["ttfb","TTFB",800,1800],["fcp","FCP",1800,3000],["lcp","LCP",2500,4000],
["cls","CLS",.10,.25],["inp","≈INP",200,500]].map(([key,name,good,warn])=>
result(key,"Скорость",name,admTrendStatus(speed[key],good,warn),
speed[key]==null?"нет данных":String(speed[key])+(key==="cls"?"":" мс")));
const journal=admLogGroups(log.rows).map(x=>result(x.key,"Журнал",admLogKinds[x.row.k]||x.row.k,
x.row.k==="slow"?"warn":"bad","×"+x.count+" "+x.row.m+" · "+admLogWhere(x.row)));
return {speed,checks,pages,themes,metrics,journal};
}
function admReport() {
const {checks,pages,themes,metrics,journal}=admReportData(),log=__adm.log;
const safe=log.text;
const lines=[
"ОТЧЁТ «Поиск кадров» "+new Date().toLocaleString("ru-RU"),
"Сборка "+log.build+" · Service Worker "+(log.sw||"не определён"),
"Устройство "+innerWidth+"×"+innerHeight+" · "+safe(navigator.userAgent,160)
];
const append=(title,rows)=>{
lines.push("",title);
const count=admCount(rows);
if(rows.length) lines.push(admCountText(count));
else lines.push("○ нет результатов");
for(const row of rows) lines.push("  "+admMark(row.status)+" "+safe(row.name,130)+": "+safe(row.value,700));
};
const groups=new Map();
for(const row of checks) {
const group=row.group||"Самотест";
if(!groups.has(group)) groups.set(group,[]);
groups.get(group).push(row);
}
lines.push("","Самотест ("+(admR.mode||"не запускался")+")");
if(!groups.size) lines.push("○ нет результатов");
for(const [group,rows] of groups) append("Самотест / "+group,rows);
append("Темы",themes);
append("Экраны",pages);
append("Скорость",metrics);
append("Журнал",journal);
if(admR.stress?.length)append("Стресс-тест",admR.stress);
if(admR.analysis?.rows?.length)append("Анализ",admR.analysis.rows);
append("Бюджеты скорости",admBudgetAsChecks(admBudgetRows()));
lines.push(...admThemeReportLines(admR.themeMatrix),...admHealthReport());
const chaos=[...checks,...(admR.stress||[])].filter(row=>row.id==="stress:chaos"&&row.status==="bad"&&row.detail);
if(chaos.length){
lines.push("","Хаос · последние действия");
for(const row of chaos)lines.push(safe(row.value,700),row.detail);
}
if(admR.runGroups) {
lines.push("","Время проверки по группам");
for(const [name,data] of Object.entries(admR.runGroups).sort((a,b)=>b[1].ms-a[1].ms))lines.push(name+": "+admSeconds(data.ms));
}
if(admR.monitor) {
const m=admR.monitor;
lines.push("","Живой монитор · 60 секунд","FPS в среднем "+m.fps+", минимум "+m.minFps+
"; TMDB "+m.tmdb+" запросов, Supabase "+m.supabase+" запросов",
"График [с, FPS, TMDB/с, Supabase/с]: "+JSON.stringify(m.samples.map(x=>[x.s,x.fps,x.tmdb,x.supabase])));
}
return lines.join("\n");
}
async function admReadExport(file) {
if(!file) return null;
if(file.size>3*1024*1024) throw new Error("Файл больше 3 МБ");
try {return JSON.parse(await file.text());}
catch(_) {throw new Error("Не удалось прочитать JSON");}
}
function admCompareErrors(previous,current) {
if(previous?.type!=="kadry-errors"||previous.version!==1||!Array.isArray(previous.rows)||previous.rows.length>200) {
throw new Error("Выберите JSON журнала «Поиск кадров»");
}
const safe=__adm.log.text;
const oldRows=previous.rows.map(row=>{
if(!row||!Object.prototype.hasOwnProperty.call(admLogKinds,row.k)||
typeof row.m!=="string"||!Number.isFinite(row.t)) throw new Error("JSON содержит некорректную запись");
return {k:row.k,m:safe(row.m),s:safe(row.s,200),t:row.t};
});
const before=new Map(admLogGroups(oldRows).map(x=>[x.key,x]));
const after=new Map(admLogGroups(current).map(x=>[x.key,x]));
return {
added:[...after.values()].filter(x=>!before.has(x.key)),
fixed:[...before.values()].filter(x=>!after.has(x.key)),
kept:[...after.values()].filter(x=>before.has(x.key)).map(x=>({...x,before:before.get(x.key).count}))
};
}
function admBindErrorCompare(host) {
host.innerHTML='<div class="adm-bar"><button class="ab" type="button">Сравнить с прошлым файлом</button>'+
'<input type="file" accept=".json,application/json" aria-label="Предыдущий журнал" hidden><label><input type="checkbox" data-compare-all> Учитывать все сессии</label></div><div aria-live="polite"></div>';
const file=host.querySelector('input[type="file"]'),output=host.querySelector("[aria-live]");
host.querySelector("button").onclick=()=>file.click();
file.onchange=async()=>{
const picked=file.files[0];
file.value="";
if(!picked) return;
const list=(name,rows)=>'<details open><summary>'+name+' ('+rows.length+')</summary>'+
rows.map(x=>'<p>'+esc(admLogKinds[x.row.k])+' · '+esc(x.row.m)+' · '+(x.before==null?'×'+x.count:x.before+' → '+x.count)+'</p>').join("")+'</details>';
try {
const data=await admReadExport(picked);
const log=__adm.log,all=host.querySelector("[data-compare-all]").checked;
const diff=admCompareErrors(data,all?log.rows:log.rows.filter(row=>row.session===log.session));
output.innerHTML='<div class="adm-card"><p class="hint">Сравнение с '+(all?'всем журналом':'ошибками этой сессии')+'. «Исправлено» означает, что группа не появилась в выбранных записях.</p>'+
list("Новые ошибки",diff.added)+list("Исправлено",diff.fixed)+list("Осталось",diff.kept)+'</div>';
} catch(e) {output.textContent=e.message;}
};
}
/* ADM:report END */
/* ADM:snapshots START */
const admSnapshotKey="adm:snapshots";
const admSnapshotFields={
speed:[["ttfb","TTFB","мс"],["fcp","FCP","мс"],["lcp","LCP","мс"],["cls","CLS",""],["inp","≈INP","мс"]],
sizes:[["html","HTML","Б"],["admin","Блок админки","Б"],["collector","Сборщик","Б"],["js","Встроенный JS","Б"],["css","Встроенный CSS","Б"]]
};
function admSnapshot(name) {
const log=__adm.log,{checks,pages,themes,metrics,speed}=admReportData();
const scripts=[...document.querySelectorAll("script:not([src])")].map(x=>x.textContent);
const adm=scripts.find(x=>x.trimStart().startsWith("/* ADM-START */"))||"";
const collector=scripts.find(x=>x.trimStart().startsWith("/* сбор метрик и ошибок"))||"";
const sizes={
html:log.htmlBytes,
admin:log.bytes(adm.split("/* ADM-END */")[0]),
collector:log.bytes(collector),
js:scripts.reduce((sum,x)=>sum+log.bytes(x),0),
css:[...document.querySelectorAll("style")].filter(x=>x.id!=="admResCss").reduce((sum,x)=>sum+log.bytes(x.textContent),0)
};
return {type:"kadry-snapshot",version:1,created:new Date().toISOString(),
id:Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),
name:log.text(name,80),build:log.build,sw:log.sw||null,expectedCache:log.expectedCache,
mode:admR.mode||null,speed,sizes,errors:log.rows.length,
budgets:admBudgetRows().map(({id,n,limit,baseline,source,baselineSource})=>({id,n,limit,baseline,source,baselineSource})),
checks:[...checks.slice().sort((a,b)=>Number(b.status==="bad")-Number(a.status==="bad")).slice(0,440),
...themes,...pages.slice(0,70),...metrics,...admBudgetAsChecks(admBudgetRows())]};
}
function admValidateSnapshot(raw) {
if(raw?.type!=="kadry-snapshot"||raw.version!==1||typeof raw.name!=="string"||
typeof raw.id!=="string"||!Number.isFinite(Date.parse(raw.created))||
!Array.isArray(raw.checks)||raw.checks.length>600||
!Number.isInteger(raw.errors)||raw.errors<0||raw.errors>200) throw new Error("Некорректный JSON снимка");
const safe=__adm.log.text;
const fields=category=>Object.fromEntries(admSnapshotFields[category].map(([key])=>{
const value=raw[category]?.[key];
return [key,Number.isFinite(value)&&value>=0?value:null];
}));
const checks=raw.checks.map(row=>{
if(!row||typeof row.name!=="string"||!ADM_ST.includes(row.status)) throw new Error("В снимке есть некорректная проверка");
return {id:safe(row.id,180),group:safe(row.group,100),name:safe(row.name,150),status:row.status,
value:safe(row.value,650),where:safe(row.where,200),detail:safe(row.detail,900),ms:Number.isFinite(row.ms)?row.ms:null};
});
return {type:"kadry-snapshot",version:1,created:new Date(raw.created).toISOString(),
id:safe(raw.id,80),name:safe(raw.name,80),build:safe(raw.build,24),sw:safe(raw.sw,32)||null,
expectedCache:safe(raw.expectedCache,32),mode:["stub","real"].includes(raw.mode)?raw.mode:null,
speed:fields("speed"),sizes:fields("sizes"),errors:raw.errors,checks,
budgets:admBudgetDefs().flatMap(([id])=>{
const row=Array.isArray(raw.budgets)?raw.budgets.find(x=>x?.id===id):null;
if(!row)return [];
const number=value=>Number.isFinite(value)&&value>=0?value:null;
return [{id,n:number(row.n),limit:number(row.limit),baseline:number(row.baseline),
source:safe(row.source,120),baselineSource:safe(row.baselineSource,120)}];
})};
}
function admLoadSnapshots() {
try {
const stored=JSON.parse(localStorage.getItem(admSnapshotKey)||"[]");
return Array.isArray(stored)?stored.slice(0,10).flatMap(item=>{
try {return [admValidateSnapshot(item)];} catch(e) {return [];}
}):[];
} catch(e) {return [];}
}
function admSaveSnapshot(item) {
const list=[item,...admLoadSnapshots().filter(x=>x.id!==item.id)].slice(0,10);
while(list.length) {
try {localStorage.setItem(admSnapshotKey,JSON.stringify(list));return list;}
catch(e) {if(list.length===1) break;list.pop();}
}
throw new Error("Не удалось сохранить снимок в этом браузере");
}
function admSnapshotDiff(before,after) {
const out={worse:[],better:[],same:[],unknown:[]};
const key=row=>row.group+"|"+(row.id||row.name);
const left=new Map(before.checks.map(row=>[key(row),row]));
const right=new Map(after.checks.map(row=>[key(row),row]));
const rank={ok:0,warn:1,bad:2};
for(const id of new Set([...left.keys(),...right.keys()])) {
const a=left.get(id),b=right.get(id),name=(b||a).name;
const desc=name+": "+(a?admMark(a.status)+" "+a.value:"нет данных")+" → "+(b?admMark(b.status)+" "+b.value:"нет данных");
if(a===undefined&&b&&["bad","warn"].includes(b.status)) out.worse.push("Новая проблема: "+desc);
else if(!a||!b||a.status==="skip"||b.status==="skip") out.unknown.push(desc);
else if(rank[a.status]===rank[b.status]) out.same.push(desc);
else(rank[b.status]>rank[a.status]?out.worse:out.better).push(desc);
}
const compareNumber=(title,a,b,unit)=>{
const line=title+": "+(a??"—")+" → "+(b??"—")+(unit?" "+unit:"");
if(a==null||b==null) out.unknown.push(line);
else(a===b?out.same:b>a?out.worse:out.better).push(line);
};
for(const category of ["speed","sizes"]) for(const [field,name,unit] of admSnapshotFields[category]) {
compareNumber(name,before[category][field],after[category][field],unit);
}
for(const [id,name,unit,lower] of admBudgetDefs()) {
const a=before.budgets?.find(row=>row.id===id),b=after.budgets?.find(row=>row.id===id);
if(!a&&!b)continue;
const line=name+" · замер "+(a?.n??"—")+" → "+(b?.n??"—")+" "+unit+
" · порог "+(a?.limit??"—")+" → "+(b?.limit??"—")+" "+unit;
if(a?.n==null||b?.n==null||a.source!==b.source)out.unknown.push(line);
else if(a.n===b.n)out.same.push(line);
else if(lower?a.n>b.n:a.n<b.n)out.worse.push(line);
else out.better.push(line);
}
compareNumber("Записей в журнале",before.errors,after.errors,"");
return out;
}
function admBindSnapshots(body,host) {
const pane=document.createElement("section");
pane.className="adm-card";
pane.innerHTML='<h4>Снимки состояния</h4><p class="hint">Перед выкладкой новой версии сохраните снимок «До». Повторите проверки после выкладки и сохраните «После». Сохраняются последние 10.</p>'+
'<div class="adm-bar"><input maxlength="80" aria-label="Имя снимка" placeholder="Например, До обновления" data-snap-name>'+
'<button class="ab" type="button" data-snap="save">Сделать снимок</button>'+
'<button class="ab" type="button" data-snap="upload">Загрузить снимок JSON</button>'+
'<input type="file" accept=".json,application/json" aria-label="Файл снимка" hidden></div>'+
'<div class="adm-bar"><label>До <select data-snap-before></select></label><label>После <select data-snap-after></select></label>'+
'<button class="ab" type="button" data-snap="compare">Сравнить два снимка</button>'+
'<button class="ab" type="button" data-snap="download">Скачать выбранный JSON</button></div>'+
'<p class="hint" role="status"></p><div data-snap-result></div>';
body.append(pane);
const before=pane.querySelector("[data-snap-before]"),after=pane.querySelector("[data-snap-after]");
const file=pane.querySelector('input[type="file"]'),notice=pane.querySelector("[role=status]");
const result=pane.querySelector("[data-snap-result]");
let list=admLoadSnapshots();
const draw=pick=>{
const prev=before.value;
for(const select of [before,after]) {
select.options.length=0;
for(const item of list) select.add(new Option(item.name+" · "+new Date(item.created).toLocaleString("ru-RU"),item.id));
}
if(list.length>1) before.value=list.some(x=>x.id===prev&&x.id!==pick)?prev:list[1].id;
if(pick) after.value=pick;
pane.querySelector('[data-snap="compare"]').disabled=list.length<2;
pane.querySelector('[data-snap="download"]').disabled=!list.length;
notice.textContent="Снимков: "+list.length+" из 10";
};
const add=item=>{
list=admSaveSnapshot(admValidateSnapshot(item));
draw(item.id);
notice.textContent="Сохранён снимок «"+item.name+"»";
};
draw();
pane.querySelector('[data-snap="save"]').onclick=()=>{
const input=pane.querySelector("[data-snap-name]");
try {add(admSnapshot(input.value.trim()||"Снимок "+new Date().toLocaleTimeString("ru-RU")));input.value="";}
catch(e) {notice.textContent=e.message;}
};
pane.querySelector('[data-snap="upload"]').onclick=()=>file.click();
file.onchange=async()=>{
const selected=file.files[0];file.value="";
if(!selected) return;
try {add(admValidateSnapshot(await admReadExport(selected)));}
catch(e) {notice.textContent=e.message;}
};
pane.querySelector('[data-snap="download"]').onclick=()=>{
const item=list.find(x=>x.id===after.value);
if(!item) return;
const value=JSON.stringify(item,null,2);
const done=admDownloadJson("kadry-snapshot-"+item.created.slice(0,10)+"-"+item.id+".json",value);
admTextFallback(host,value,!done);
notice.textContent=done?"JSON подготовлен. Текст также доступен под кнопками экспорта.":"Текст снимка выделен для копирования.";
};
pane.querySelector('[data-snap="compare"]').onclick=()=>{
const a=list.find(x=>x.id===before.value),b=list.find(x=>x.id===after.value);
if(!a||!b||a.id===b.id) {notice.textContent="Выберите два разных снимка";return;}
const diff=admSnapshotDiff(a,b);
const group=(label,rows,open)=>'<details '+(open?'open':'')+'><summary>'+label+' ('+rows.length+')</summary>'+
rows.map(line=>'<p>'+esc(line)+'</p>').join("")+'</details>';
result.innerHTML='<p>'+esc(a.name+' ('+a.build+' / '+(a.sw||"SW не определён")+') → '+b.name+' ('+b.build+' / '+(b.sw||"SW не определён")+')')+'</p>'+
group("Стало хуже",diff.worse,true)+group("Стало лучше",diff.better,true)+group("Статусы и метрики без изменений",diff.same,false)+group("Недостаточно данных",diff.unknown,false);
notice.textContent="Сравнение готово";
};
}
/* ADM:snapshots END */
/* ADM:trail START */
(()=>{
if(window.top!==window||!__adm.log) return;
const steps=__adm.trail=[];
let forced=false,lastInput="";
const signedAdmin=()=>Boolean(userEmail&&
ADMIN_EMAILS.some(email=>email.toLowerCase()===userEmail.toLowerCase()));
const enabled=()=>forced||signedAdmin();
const add=(message,field="")=>{
if(!enabled()) return;
const line=new Date().toLocaleTimeString("ru-RU")+" "+__adm.log.text(message,86);
if(field&&field===lastInput&&steps.length) steps[steps.length-1]=line;
else {
steps.push(line);
if(steps.length>50) steps.shift();
}
lastInput=field;
};
const selector=el=>{
const cls=typeof el.className==="string"?el.className.trim().split(/\s+/)[0]:"";
return el.id?"#"+el.id:cls?"."+cls:el.tagName.toLowerCase();
};
const privateField=el=>el?.matches?.('input[type="password"],input[type="email"],input[autocomplete*="password"],input[autocomplete*="email"],input[autocomplete="username"],#em,#pw');
document.addEventListener("click",event=>{
if(!enabled()||privateField(event.target)) return;
const el=event.target.closest?.("button,a,[role=button],input[type=checkbox],[data-t],[data-gm]");
if(!el||privateField(el)) return;
const label=el.getAttribute("aria-label")||el.textContent.trim();
add("Клик "+selector(el)+(label?" «"+__adm.log.text(label,20)+"»":""));
if(el.closest("#mv,#selBar,#qrate")) {
const action={del:"Удаление",seen:"Перенос / оценка",want:"Перенос в «Хочу»",rate:"Оценка"}[el.dataset.a];
if(action) add("Действие: "+action);
}
if(el.closest("#set")&&el.dataset.st) add("Настройки: "+selector(el)+" · "+el.dataset.st);
},true);
document.addEventListener("input",event=>{
if(!enabled()) return;
const el=event.target;
if(!el||privateField(el)) return;
if(el.matches('input[type="range"],select')) {
const field=selector(el);
add("Настройка "+field,field);
return;
}
if(el.matches("textarea,input:not([type])")) {
const field=selector(el);
add("Ввод в "+field+", "+el.value.length+" знаков",field);
return;
}
if(el.matches('input[type="text"],input[type="search"],input[type="url"],input[type="tel"],input[type="number"]')) {
const field=selector(el);
add("Ввод в "+field+", "+el.value.length+" знаков",field);
}
},true);
addEventListener("hashchange",()=>{
const hash=/^#[a-z-]{1,30}$/i.test(location.hash)?location.hash:"";
add("Hash: "+(hash||"без метки"));
},true);
const dialog='dialog[id],#wheel,#games,#set,#tour,#qrate,#thDlg,#adm';
const visible=new WeakMap();
const check=el=>{
const now=el.tagName==="DIALOG"?el.open:!el.hidden;
if(visible.has(el)?visible.get(el)!==now:now) add((now?"Открыто ":"Закрыто ")+selector(el));
visible.set(el,now);
};
document.querySelectorAll(dialog).forEach(el=>visible.set(el,el.tagName==="DIALOG"?el.open:!el.hidden));
const observer=new MutationObserver(records=>{
if(!enabled()) return;
for(const record of records) {
if(record.type==="attributes") {
if(record.target.matches?.(dialog)) check(record.target);
} else {
for(const el of record.addedNodes) if(el.matches?.(dialog)) check(el);
for(const el of record.removedNodes) if(el.matches?.(dialog)&&visible.get(el)) {
add("Закрыто "+selector(el));visible.set(el,false);
}
}
}
});
observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["open","hidden"]});
const wrap=(fn,describe)=>function(...args) {
if(enabled()) add(describe(args));
return Reflect.apply(fn,this,args);
};
go=wrap(go,([view])=>"Раздел: "+(Object.prototype.hasOwnProperty.call(VIEWS,view)?view:"другой"));
setTheme=wrap(setTheme,([id])=>"Тема: "+(id==="light"||id==="dark"||id==="auto"||Object.prototype.hasOwnProperty.call(SKINS,id)?id:"другая"));
addMovie=wrap(addMovie,([,status])=>"Вызов addMovie · "+(status==="watched"?"просмотрено":"список «Хочу»"));
rateDialog=wrap(rateDialog,()=>"Вызов rateDialog · оценка");
__adm.trailControl={
get enabled() {return enabled();},
get isAdmin() {return signedAdmin();},
get forced() {return forced;},
setForced(on) {forced=Boolean(on);}
};
})();
function admTrailToggle(host) {
const control=__adm.trailControl;
if(!control) return;
const row=document.createElement("p");
row.innerHTML='<label><input type="checkbox"> Записывать действия до закрытия вкладки</label> <small></small>';
host.before(row);
const input=row.querySelector("input"),state=row.querySelector("small");
const refresh=()=>{
input.checked=control.enabled;
input.disabled=control.isAdmin;
state.textContent=control.isAdmin?"У администратора включено автоматически. Ввод сохраняется только как длина.":"До 50 действий в памяти вкладки.";
};
input.onchange=()=>{control.setForced(input.checked);refresh();};
refresh();
}
/* ADM:trail END */
/* ADM:pool START */
let admJobController=null;
function admCancelRun() {
admRunId++;
admJobController?.abort();
admJobController=null;
}
function admStartRun() {
admCancelRun();
return admJobController=new AbortController();
}
function admFrameLimit(dev="desktop") {
const cores=navigator.hardwareConcurrency||4,memory=navigator.deviceMemory||4;
const cpu=cores>=8?4:3,memorySlots=memory<=1?1:memory<=2?2:4;
const [width,height]=ADM_DEV[dev];
return Math.max(1,Math.min(cpu,memorySlots,Math.floor(4*1280*800/(width*height))));
}
function admWaitFor(test,{signal,target,limit=3800,label="экран не готов"}={}) {
return new Promise((resolve,reject)=>{
let timer,poll,observer;
const done=(error,value)=>{
clearTimeout(timer);clearInterval(poll);observer?.disconnect();
signal?.removeEventListener("abort",abort);
error?reject(error):resolve(value);
};
const abort=()=>done(admSkip("Проверка отменена"));
const check=()=>{
try {const value=test();if(value) done(null,value);}
catch(e) {done(e);}
};
if(signal?.aborted) return abort();
signal?.addEventListener("abort",abort,{once:true});
timer=setTimeout(()=>done(admSkip(label)),limit);
if(target&&typeof MutationObserver==="function") {
observer=new MutationObserver(check);
observer.observe(target,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","open"]});
}
// Очередь запросов и шрифты могут измениться без мутации DOM.
poll=setInterval(check,35);
check();
});
}
async function admLoadLayout(dev,ctx,wrap=null) {
const frame=document.createElement("iframe"),[width,height]=ADM_DEV[dev];
frame.width=width;frame.height=height;frame.title="Кадр проверки экрана";
frame.dataset.admLayoutFixedZoom="";
if(!wrap) {
frame.dataset.admLayoutQuiet="";
frame.tabIndex=-1;
frame.setAttribute("aria-hidden","true");
frame.style.cssText="position:fixed;left:-12000px;top:0;pointer-events:none";
} else {
const scale=Math.min(1,wrap.clientWidth/width);
frame.style.transform="scale("+scale+")";
wrap.style.height=Math.round(height*scale)+"px";
}
let loaded=false;
const onload=()=>{loaded=true;};
frame.addEventListener("load",onload,{once:true});
const remove=()=>frame.remove();
if(ctx.mode==="stub") {
if(!ctx.preferencesSource)ctx.preferencesSource=admPreferencesSource();
const isolated=await ctx.preferencesSource;
frame.srcdoc=isolated.replace(/const IMG\s*=\s*"https:\/\/image\.tmdb\.org\/t\/p\/w342";/,'const IMG = "";')
.replace(/https:\/\/flagcdn\.com\/w40\/\$\{cc\.toLowerCase\(\)\}\.png/,
"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Crect width='10' height='6' fill='%23597491'/%3E%3C/svg%3E");
} else {
const url=new URL(location.pathname,location.href);
url.searchParams.set("kadry-check",__adm.log.build);
frame.src=url.href;
}
if(ctx.signal?.aborted)throw admSkip("Проверка отменена");
ctx.signal?.addEventListener("abort",remove,{once:true});
(wrap||document.body).append(frame);
try {
await admWaitFor(()=>loaded,{signal:ctx.signal,limit:6000,label:"кадр не загрузился"});
const w=frame.contentWindow,d=w.document;
if(ctx.mode==="real"&&w.__adm?.log?.build!==__adm.log.build){
throw admSkip("Кадр открыл другую сборку · ожидалась "+__adm.log.build+" · получена "+(w.__adm?.log?.build||"не определена"));
}
if(!wrap) {
const style=d.createElement("style");
style.dataset.admUtility="layout";
style.textContent="*, *::before, *::after { transition: none !important; animation: none !important; }";
d.head.append(style);
}
if(ctx.mode==="stub") {
const placeholder="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 180'%3E%3Crect width='120' height='180' fill='%2337475b'/%3E%3C/svg%3E";
const fetchStub=admFxFetch(async()=>new Response("Недоступно в заглушке",{status:404}),{calls:[],unrouted:[]});
w.fetch=async(url,options)=>{
const response=await fetchStub(url,options);
if(!response.ok)return response;
const record=await response.json();
if(record&&"poster_path" in record)record.poster_path=placeholder;
return {...response,json:async()=>record};
};
w.eval(`isGuest=false; userId="__adm_layout"; movies=admFixture().map(m=>({...m,poster:${JSON.stringify(placeholder)}}));
        sb.from=t=>guestQuery(t==="movies"?"__layout_movies":t); friendsLoaded=true;
        $("#auth").hidden=true; $("#app").hidden=false; localStorage.setItem("bg","0");`);
}
await admWaitFor(()=>d.querySelector("#app")&&!d.querySelector("#app").hidden,
{signal:ctx.signal,target:d.body,limit:6500,label:"сайт в кадре не открылся (проверьте авторизацию)"});
return {frame,w,d,close:()=>{ctx.signal?.removeEventListener("abort",remove);remove();}};
} catch(e) {ctx.signal?.removeEventListener("abort",remove);remove();throw e;}
}
function admLayoutTheme(w,theme,fixture) {
if(fixture) {
w.localStorage.setItem("th",theme);
w.eval("applyTheme()");
return;
}
w.eval("applyTheme("+JSON.stringify(theme)+")");
}
async function admLayoutGo(frame,job,ctx) {
const {w,d}=frame;
if(job.theme!==frame.theme) {
admLayoutTheme(w,job.theme,ctx.mode==="stub");
frame.theme=job.theme;
}
w.eval("document.querySelectorAll('dialog[open]').forEach(e=>e.close())");
const code=JSON.stringify(job.screen);
if(job.screen==="movie") {
const possible=await admWaitFor(()=>w.eval("movies.length > 0"),
{signal:ctx.signal,target:d.body,limit:2500,label:"в кадре нет фильма для карточки"});
if(possible)await Promise.race([
w.eval("go('home'); openMovie(movies[0].tmdb_id,movies[0].media_type || 'movie')"),
admWaitFor(()=>d.querySelector("#mv[open] #mvBody .pv")||d.querySelector("#mv[open] #mvBody .empty"),
{signal:ctx.signal,target:d.body,limit:3500,label:"карточка фильма не загрузилась"})
]);
} else if(job.matrix)await admThemeScene(frame,job,ctx);
else w.eval("go("+code+")");
await admWaitFor(()=>{
const ready=job.screen==="movie"?d.querySelector("#mv[open] #mvBody .pv"):
["colls","profile-friends"].includes(job.screen)?
Boolean(admThemeSceneRoot(d,job.screen)?.textContent.trim()&&!admThemeSceneRoot(d,job.screen)?.querySelector(".sk")):
job.matrix?Boolean(admThemeSceneRoot(d,job.screen)):w.eval("tab === "+code+" && Boolean(document.getElementById(VIEWS["+code+"])) && !document.getElementById(VIEWS["+code+"]).hidden");
if(ready)return true;
if(job.screen==="movie"&&d.querySelector("#mv[open] #mvBody .empty"))throw admSkip("TMDB не вернул карточку фильма");
return false;
},{signal:ctx.signal,target:d.body,limit:["colls","profile-friends"].includes(job.screen)?6000:1600,label:"экран не перешёл в нужное состояние"});
let fontsDone=!d.fonts;
d.fonts?.ready.then(()=>{fontsDone=true;},()=>{fontsDone=true;});
await admWaitFor(()=>fontsDone&&w.eval("TB.run===0 && TB.wait.length===0"),
{signal:ctx.signal,target:d.body,limit:2100,label:"не дождались шрифтов или освобождения очереди TMDB"});
}
function admLiveContrast(d,w) {
const read=css=>{
const match=/^(rgba?|color)\((.*)\)$/i.exec(css);
if(!match)return null;
const [,kind,body]=match,normalized=kind==="color";
if(normalized&&!/^srgb\s/i.test(body))return null;
const parts=(normalized?body.replace(/^srgb\s+/i,""):body).trim().split(/[\s,/]+/);
const number=(x,max)=>x?.endsWith("%")?Number.parseFloat(x)*max/100:Number(x);
const channels=parts.slice(0,3).map(x=>number(x,normalized?1:255));
const alpha=parts[3]===undefined?1:number(parts[3],1);
if(channels.length!==3||!channels.every(Number.isFinite)||!Number.isFinite(alpha))return null;
return channels.map(x=>Math.max(0,Math.min(255,x*(normalized?255:1)))).concat(Math.max(0,Math.min(1,alpha)));
};
const blend=(front,back)=>front.slice(0,3).map((v,i)=>v*front[3]+back[i]*(1-front[3]));
const light=rgb=>rgb.slice(0,3).reduce((sum,c,i)=>{
const p=c/255;return sum+[.2126,.7152,.0722][i]*(p<=.04045?p/12.92:((p+.055)/1.055)**2.4);
},0);
const dialogs=d.querySelectorAll("dialog[open]");
const scope=dialogs[dialogs.length-1]||d;
const samples=[...scope.querySelectorAll("h1,h2,h3,button,a,small,p,[role=button]")].filter(el=>
!el.closest("[hidden],dialog:not([open]),#adm,[data-adm-monitor],:disabled,[aria-disabled=true]")&&
w.getComputedStyle(el).visibility==="visible"&&el.textContent.trim()&&el.getClientRects().length).slice(0,32);
let measured=0,low=0,lowest=Infinity;
const notes=[];
for(const el of samples) {
const fg=read(w.getComputedStyle(el).color),layers=[];
let node=el,unknown=!fg;
while(node&&!unknown) {
const css=w.getComputedStyle(node),bg=read(css.backgroundColor);
if(!bg||css.backgroundImage!=="none"||Number(css.opacity)<1) {unknown=true;break;}
if(bg&&bg[3]>0)layers.push(bg);
if(bg?.[3]===1)break;
node=node.parentElement;
}
if(unknown)continue;
const bg=layers.reverse().reduce((back,front)=>blend(front,back),[255,255,255]);
const a=light(blend(fg,bg)),b=light(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const css=w.getComputedStyle(el),size=parseFloat(css.fontSize);
const threshold=size>=24||(size>=18.67&&Number(css.fontWeight)>=700)?3:4.5;
measured++;lowest=Math.min(lowest,ratio);
if(ratio<threshold) {low++;if(notes.length<3)notes.push(admDesc(el)+" "+ratio.toFixed(2)+"/"+threshold);}
}
return {measured,low,lowest,notes};
}
function admLayoutCheck(screen,theme,dev,detailed,matrix=false) {
const label=matrix?admThemeSceneName(screen):ADM_SCREENS.find(x=>x[0]===screen)?.[1]||screen,skin=SKINS[theme]?.n||(theme==="dark"?"Тёмная":theme==="auto"?"Системная":"Светлая");
const job={screen,theme,dev,matrix};
return {id:"layout:"+dev+":"+theme+":"+screen,group:"Экраны",name:label+" · "+skin+" · "+(dev==="phone"?"390 px":"ПК"),
layout:job,where:"Экран "+screen+", тема "+theme+", CSS и HTML",
expect:"Без горизонтального переполнения, ошибок JS и битых видимых изображений",timeout:16500,
run:async ctx=>{
if(matrix)return admThemeCell(job,ctx);
const frame=await ctx.frameFor(dev);
const before=frame.w.__adm?.err.length||0;
await admLayoutGo(frame,job,ctx);
const r=admAudit(frame.d,frame.w,dev==="phone");
r.err=Math.max(0,r.err-(frame.audited?before:0));frame.audited=true;
const key=screen+"/"+dev+"/"+theme;
if(ctx.sweep)ctx.sweep.push({key,...r});
const con=detailed?admLiveContrast(frame.d,frame.w):null;
const stats="Переполнение "+r.overflow+" px · без имени "+r.noName+" · битые "+r.broken+" · JS "+r.err;
const contrast=con?con.measured?" · контраст: "+con.low+"/"+con.measured+" ниже порога":" · контраст: нет измеряемых цветов":"";
const status=r.overflow>1||r.broken||r.err?"bad":r.noName||(r.phone&&r.small)||con?.low?"warn":
con&&!con.measured?"skip":"ok";
return {status,
value:stats+contrast,detail:[...r.smallEx,...r.noNameEx,...(con?.notes||[])].join("; ")};
}};
}
function admLayoutList(level,phone) {
const screens=level==="quick"?["home","watchlist","profile"]:ADM_SCREENS.map(r=>r[0]);
return(phone?["desktop","phone"]:["desktop"]).flatMap(dev=>["auto","dark","light",...Object.keys(SKINS)].flatMap(theme=>
screens.map(screen=>admLayoutCheck(screen,theme,dev,level!=="quick"))));
}
async function admLayoutBatch(jobs,ctx,onStep) {
const results=new Array(jobs.length);
// Фазы по устройствам не держат два набора кадров одновременно.
for(const dev of ["desktop","phone"]) {
if(ctx.signal?.aborted)break;
const indexes=jobs.map((job,i)=>job.layout.dev===dev?i:-1).filter(i=>i>=0);
if(!indexes.length)continue;
let cursor=0;
const limit=Math.min(indexes.length,admFrameLimit(dev),ctx.mode==="real"?2:Infinity);
const workers=Array.from({length:limit},async()=>{
let frame,error;
const source=Object.create(ctx);
const frameFor=async()=>{
if(error)throw error;
if(!frame)try {frame=await admLoadLayout(dev,source);} catch(e) {error=e;throw e;}
return frame;
};
try {
while(!ctx.signal?.aborted&&cursor<indexes.length) {
const i=indexes[cursor++],job=jobs[i];
const result=await admRunOne(job,Object.assign(Object.create(source),{frameFor}));
if(result.status==="skip"&&/таймаут /.test(result.value)){frame?.close();frame=null;}
results[i]=result;onStep?.(result);
}
} finally {frame?.close();}
});
await Promise.all(workers);
}
return results.filter(Boolean);
}
async function admPreview(screen,holder,phone,borders) {
const ctl=admStartRun(),ctx={signal:ctl.signal,mode:"real"};
holder.innerHTML="";
const cards=[];
for(const dev of phone?["desktop","phone"]:["desktop"]) for(const theme of ["dark","light"]) {
const card=document.createElement("div");
card.className="adm-card";
card.innerHTML="<b>"+ADM_DEV[dev][2]+" · "+(theme==="dark"?"тёмная":"светлая")+"</b><div class=\"adm-fr\"></div><p class=\"hint\">В очереди…</p>";
holder.append(card);
cards.push({dev,theme,card});
}
let next=0;
await Promise.all(Array.from({length:Math.min(cards.length,admFrameLimit())},async()=>{
while(!ctl.signal.aborted&&next<cards.length) {
const {dev,theme,card}=cards[next++],note=card.querySelector("p");
let frame;
try {
frame=await admLoadLayout(dev,ctx,card.querySelector(".adm-fr"));
if(cards.length>admFrameLimit())frame.ephemeral=true;
if(borders){const style=frame.d.createElement("style");style.textContent="*{outline:1px solid rgba(255,60,60,.35)!important}";frame.d.head.appendChild(style);}
await admLayoutGo(frame,{screen,theme},ctx);
const r=admAudit(frame.d,frame.w,dev==="phone");
note.textContent=admBadges(r).map(([name,value,status])=>admMark(status)+" "+name+": "+value).join(" · ");
if(frame.ephemeral){frame.close();note.textContent+=" · кадр закрыт по лимиту памяти";}
} catch(e) {frame?.close();if(!ctl.signal.aborted)note.textContent=admMark(e instanceof AdmSkip?"skip":"bad")+" "+e.message;}
}
}));
}
function admScreens(body) {admThemeMatrixPane(body);}
/* ADM:pool END */
/* ADM:runner START */
async function admRunChecks(list,opts={}) {
const controller=new AbortController(),signal=controller.signal;
const abort=()=>controller.abort(),rid=admRunId;
opts.signal?.addEventListener("abort",abort,{once:true});
if(opts.signal?.aborted)abort();
const ctx={tmdb:true,mode:admUi.get("mode","stub"),...opts.ctx,signal},results=[],groups={};
const began=performance.now(),layout=list.filter(item=>item.layout),checks=list.filter(item=>!item.layout);
const stopped=()=>signal.aborted||admRunId!==rid;
const progress=value=>{try{opts.onProgress?.(value);}catch(e){}};
const add=(result,ms)=>{
const group=result.group||"Самотест";
if(!groups[group])groups[group]={ms:0,count:0};
groups[group].ms+=ms;groups[group].count++;
results.push(result);
progress({phase:"done",res:result,i:results.length-1,n:list.length});
};
try {
for(const check of checks) {
if(stopped())break;
progress({phase:"start",check,i:results.length,n:list.length});
const t=performance.now(),result=await admRunOne(check,ctx);
if(!stopped())add(result,performance.now()-t);
}
if(layout.length&&!stopped()) {
ctx.sweep=[];
if(ctx.mode==="stub"&&!ctx.preferencesSource)ctx.preferencesSource=admPreferencesSource();
progress({phase:"start",check:{name:"Матрица экранов (пул кадров)"},i:results.length,n:list.length});
const t=performance.now();
await admLayoutBatch(layout,ctx,result=>{if(!stopped())add(result,0);});
if(groups["Экраны"])groups["Экраны"].ms+=performance.now()-t;
}
} finally {
opts.signal?.removeEventListener("abort",abort);
}
return {results,counts:admCount(results),aborted:stopped(),ms:Math.round(performance.now()-began),ctx,groups};
}
const ADM_LEVELS={quick:"Быстрый",deep:"Подробный",pick:"Выборочный"};
const admLevel=()=>{const chosen=admUi.get("runLevel","quick");return Object.prototype.hasOwnProperty.call(ADM_LEVELS,chosen)?chosen:"quick";};
const admSafeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch(e){return fallback;}};
const admSafeWrite=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));}catch(e){}};
function admRunFingerprint(list,ctx) {
const root=document.documentElement;
const input=[__adm.log.build,root.dataset.theme,root.dataset.skin,ctx.level,ctx.mode,userId,movies.length,list.map(x=>x.id).join(",")].join("|");
let h=2166136261;
for(let i=0;i<input.length;i++)h=Math.imul(h^input.charCodeAt(i),16777619);
return __adm.log.build+"-"+(h>>>0).toString(16);
}
function admPastRun(key) {
const old=admSafeRead("adm:run:last",{});
return old.key===key&&Date.now()-old.t>=0&&Date.now()-old.t<=10*60*1000&&Array.isArray(old.results)?old:null;
}
const admSeconds=ms=>ms<1000?(ms/1000).toFixed(1)+" с":Math.round(ms/1000)+" с";
function admEstimate(list) {
const known=admSafeRead("adm:timing",{});
const matrix=list.filter(x=>x.layout),other=list.filter(x=>!x.layout);
let ms=other.reduce((sum,x)=>sum+(known[x.id]??x.estimate??(x.id==="fps"?3000:450)),0);
for(const dev of ["desktop","phone"]) {
const jobs=matrix.filter(x=>x.layout.dev===dev);
if(jobs.length)ms+=1500+jobs.length*(known["layout:"+dev]??1550)/admFrameLimit(dev);
}
return ms;
}
function admRememberTiming(run) {
const prior=admSafeRead("adm:timing",{});
const update=(key,ms)=>{prior[key]=prior[key]==null?ms:Math.round(prior[key]*.6+ms*.4);};
const screens={};
for(const row of run.results) {
if(row.status==="skip")continue;
if(row.id.startsWith("layout:")) {
const k=row.id.split(":")[1];
if(!screens[k])screens[k]=[];screens[k].push(row.ms);
} else update(row.id,row.ms);
}
for(const [key,times] of Object.entries(screens))update("layout:"+key,times.reduce((a,b)=>a+b,0)/times.length);
admSafeWrite("adm:timing",prior);
}
function admEngineSelfCheck() {
let rejected=false;
try {admMovieData([{title:"Проверка",tmdb_id:1,my_rating:99,status:"watched"}]);}
catch(e) {rejected=/my_rating/.test(e.message);}
const sample=admAnalyzeText('<script>function fixtureDuplicate(){}</'+'script>\n<script>function fixtureDuplicate(){}</'+'script>');
if(!rejected||!sample.functions.some(row=>row.name==="fixtureDuplicate"&&row.blocks.length===2))throw Error("Намеренную ошибку не удалось обнаружить");
return "Пойманы оценка 99 и дубль функции в двух скриптах";
}
async function admFrameFps(ctx) {
const samples=[];
const started=performance.now();
return new Promise((resolve,reject)=>{
let frame=0,last;
const clear=()=>{
cancelAnimationFrame(frame);clearTimeout(timeout);ctx.signal?.removeEventListener("abort",abort);
};
const abort=()=>{clear();reject(admSkip("Замер FPS отменён"));};
const timeout=setTimeout(()=>{clear();reject(admSkip("Нет кадров от браузера"));},4200);
ctx.signal?.addEventListener("abort",abort,{once:true});
if(ctx.signal?.aborted)return abort();
const step=t=>{
if(last!=null&&t>last)samples.push(t-last);
last=t;
if(performance.now()-started>=3000&&samples.length) {
clear();
const fps=Math.round(samples.length*1000/samples.reduce((a,b)=>a+b,0));
resolve({status:fps<40?"warn":"ok",value:fps+" FPS за 3 с"});
} else frame=requestAnimationFrame(step);
};
frame=requestAnimationFrame(step);
});
}
function admQuickList(all) {
const preferred=["Темы: сохранение","Настройки: масштаб","Игры: ограничение","Киновикторина","Достижения: уровни",
"Карта:","Колесо:","Серия недель:","CSV:","Гость:","Итоги года:","Manifest","Экскурсия:","HTML:"];
const byGroup=new Map();
for(const ch of all)if(!byGroup.has(ch.group))byGroup.set(ch.group,ch);
return [...new Set([...byGroup.values(),...preferred.map(prefix=>all.find(x=>x.name.startsWith(prefix))).filter(Boolean)])];
}
function admTest(body,options={}) {
body.innerHTML='<div class="adm-bar"><button class="ab" id="admRun">Запустить проверки</button><button class="ab" id="admStop" disabled>Отмена</button>'+
'<label>Источник данных <select id="admMode"><option value="stub">Заглушки</option><option value="real">Настоящий TMDB</option></select></label>'+
'<label><input type="checkbox" id="admPhone"> + телефон</label>'+
'<label><input type="checkbox" id="admW"> Тест записи отдельно</label></div>'+
'<div id="admRunSelect"></div><p class="hint" id="admETA"></p><div id="admReuse"></div><p id="admProgress" aria-live="polite"></p>'+
'<div id="admTimes"></div><div id="admTR"></div>';
const level=admLevel(),pick=level==="pick",onlyLayout=options.layoutOnly===true;
function $(selector){return body.querySelector(selector);}
const mode=$("#admMode"),phone=$("#admPhone"),write=$("#admW"),pickPanel=$("#admRunSelect"),eta=$("#admETA"),reuse=$("#admReuse");
const resultBox=$("#admTR"),progress=$("#admProgress"),stats=$("#admTimes"),start=$("#admRun"),stop=$("#admStop");
mode.value=admUi.get("mode","stub");
phone.checked=admUi.get("phone",false);
write.disabled=level==="quick"||onlyLayout;
let all=[],matrix=[],selected=new Set(admUi.get("selected12",[])),preset=admUi.get("presets12",[]);
let active=false,configured=[],prior,cacheKey;
const details=()=>{
matrix=admLayoutList(level==="quick"?"quick":"deep",phone.checked);
const testing=onlyLayout?[]:level==="quick"?admQuickList(all):all;
const deep=level!=="quick"&&!onlyLayout?[
{id:"code",name:"Статический анализ исходника",group:"Код",run:admCodeResult,where:"index.html, вкладка «Код»"},
{id:"fps",name:"FPS (3 секунды)",group:"Скорость",run:admFrameFps,where:"requestAnimationFrame, вкладка «Скорость»"},
{id:"selfcheck",name:"Самопроверка анализатора и валидатора",group:"Самотест",run:admEngineSelfCheck,where:"admAnalyzeText(), admMovieData()"}
]:[];
return [...testing,...deep,...(onlyLayout?[]:[admThemeRegistryCheck(),...admAnalysisChecks()]),...(onlyLayout?[]:admStressChecks({level,seconds:level==="deep"?180:30})),...matrix];
};
const update=()=>{
configured=pick?details().filter(x=>selected.has(x.id)):details();
eta.textContent="Проверок: "+configured.length+" · оценка до старта: "+admSeconds(admEstimate(configured))+
" · до "+admFrameLimit()+" кадров одновременно на ПК";
start.disabled=active||!configured.length;
cacheKey=admRunFingerprint(configured,{level,mode:mode.value});
prior=write.checked?null:admPastRun(cacheKey);
reuse.innerHTML=prior?'<button class="ab" type="button">Использовать прошлый результат ('+
admSeconds(Date.now()-prior.t)+' назад)</button>':"";
if(prior)reuse.firstElementChild.onclick=()=>display(prior,true);
};
const selectedChanged=()=>{admUi.set("selected12",[...selected]);update();};
const tree=()=>{
if(!pick)return;
const groups=new Map();
for(const check of details()) {
if(!groups.has(check.group))groups.set(check.group,[]);
groups.get(check.group).push(check);
}
pickPanel.innerHTML='<div class="adm-bar"><button class="ab" data-pick="all">Выбрать всё</button><button class="ab" data-pick="none">Снять всё</button>'+
'<button class="ab" data-pick="bad">Только красные с прошлого раза</button><input aria-label="Название пресета" maxlength="32" data-preset-name>'+
'<button class="ab" data-pick="save">Сохранить пресет</button><select aria-label="Пресеты" data-preset-list><option value="">Пресеты</option>'+
preset.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join("")+'</select></div>'+
[...groups].map(([group,checks])=>'<details><summary><label><input type="checkbox" data-pick-group="'+esc(group)+'"> '+esc(group)+'</label> · '+checks.length+'</summary>'+
checks.map(ch=>'<label style="display:block"><input type="checkbox" data-pick-id="'+esc(ch.id)+'" '+(selected.has(ch.id)?"checked":"")+'> '+esc(ch.name)+'</label>').join("")+'</details>').join("");
const syncGroups=()=>{
for(const item of pickPanel.querySelectorAll("[data-pick-group]")){
const list=groups.get(item.dataset.pickGroup),count=list.filter(x=>selected.has(x.id)).length;
item.checked=count===list.length;item.indeterminate=count>0&&count<list.length;
}
};
syncGroups();
pickPanel.onchange=e=>{
const t=e.target,id=t.dataset.pickId,group=t.dataset.pickGroup;
if(id){t.checked?selected.add(id):selected.delete(id);syncGroups();}
if(group){for(const check of groups.get(group))t.checked?selected.add(check.id):selected.delete(check.id);tree();}
if(t.hasAttribute("data-preset-list")&&t.value!==""){selected=new Set(preset[+t.value].ids);tree();}
selectedChanged();
};
pickPanel.onclick=e=>{
const action=e.target.dataset.pick;
if(!action)return;
if(action==="save"){
const name=pickPanel.querySelector("[data-preset-name]").value.trim().slice(0,32);
if(!name)return toast("Введите название пресета");
preset=[{name,ids:[...selected]},...preset.filter(p=>p.name!==name)].slice(0,10);
admUi.set("presets12",preset);
}
if(action==="all")selected=new Set(details().map(x=>x.id));
if(action==="none")selected.clear();
if(action==="bad")selected=new Set(admSafeRead("adm:run:last",{}).results?.filter(x=>x.status==="bad").map(x=>x.id)||[]);
tree();selectedChanged();
};
};
const saveResults=rs=>{
admR.checks=rs;admR.tests=rs.map(x=>({name:x.name,group:x.group,cls:x.status,msg:x.value,where:x.where}));
};
const display=(run,cached)=>{
saveResults(run.results);
admR.runGroups=run.groups;admR.mode=mode.value;if(run.sweep)admR.sweep=run.sweep;
const ordered=Object.entries(run.groups||{}).sort((a,b)=>b[1].ms-a[1].ms);
const slow=ordered[0];
stats.innerHTML='<p class="hint">'+(cached?"Предыдущий прогон · ":"")+'Время: '+admSeconds(run.ms)+
(slow?" · самая медленная группа: "+esc(slow[0])+" ("+admSeconds(slow[1].ms)+")":"")+'</p>'+
(ordered.length?'<details><summary>Время по группам</summary>'+ordered.map(([name,t])=>
'<div class="adm-row"><span>'+esc(name)+'</span><span>'+t.count+' · '+admSeconds(t.ms)+'</span></div>').join("")+'</details>':"");
admResults(resultBox,{title:"Итог: "+ADM_LEVELS[level]+" · "+(mode.value==="real"?"Настоящий TMDB":"Заглушки"),
checks:configured,results:run.results,ctx:{mode:mode.value},aborted:run.aborted,onChange:saveResults});
};
let configVersion=0;
const reload=async()=>{
const version=++configVersion;
const list=await admTests(write.checked);if(version!==configVersion||active)return;
all=list;tree();update();
};
phone.onchange=()=>{admUi.set("phone",phone.checked);tree();update();};
mode.onchange=()=>{admUi.set("mode",mode.value);update();};
write.onchange=reload;
stop.onclick=()=>{admJobController?.abort();stop.disabled=true;};
start.onclick=async()=>{
if(active||!configured.length)return;
const ctl=admStartRun(),startedKey=cacheKey,journalStart=admHealthJournalStart();
active=true;reuse.innerHTML="";start.disabled=true;stop.disabled=false;
const controls=[mode,phone,write,...pickPanel.querySelectorAll("input,button,select")];
const disabled=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);
resultBox.innerHTML="";stats.innerHTML="";
if(typeof admMonitorSet==="function"&&document.querySelector("[data-adm-monitor]"))admMonitorSet(false);
try {
const run=await admRunChecks(configured,{signal:ctl.signal,ctx:{mode:mode.value},
onProgress:p=>{if(body.isConnected)progress.textContent=p.phase==="start"?
p.i+" / "+p.n+" · "+p.check.name:(p.i+1)+" / "+p.n+" · "+p.res.name;}});
if(!resultBox.isConnected)return;
const report={results:run.results,groups:run.groups,ms:run.ms,aborted:run.aborted,sweep:run.ctx.sweep};
if(!run.aborted&&!write.checked) {
admRememberTiming(run);
const safe=__adm.log.text;
admSafeWrite("adm:run:last",{...report,t:Date.now(),key:startedKey,results:report.results.map(x=>({
...x,name:safe(x.name,160),value:safe(x.value,850),detail:safe(x.detail,900),where:safe(x.where,220)
}))});
}
display(report,false);
if(!run.aborted)admHealthCommit(onlyLayout?"themes":"test",run.results,{level,mode:mode.value,
complete:!onlyLayout&&!write.checked&&level!=="pick",journalStart});
progress.textContent=run.aborted?"Прогон отменён. Кадры закрыты.":"Проверки завершены.";
} catch(e) {progress.textContent="Ошибка запуска: "+e.message;}
finally {
active=false;stop.disabled=true;
controls.forEach((x,i)=>x.disabled=disabled[i]);update();
}
};
reload().then(()=>{
if(options.autorun&&start.isConnected&&!start.disabled)start.click();
});
}
/* ADM:runner END */
/* ADM:code START */
function admCodeTokens(source) {
const tokens=[];
let i=0,line=1;
const step=()=>{const c=source[i++];if(c==="\n")line++;return c;};
const comment=(lineOnly)=>{
step();step();
while(i<source.length) {
if(lineOnly&&source[i]==="\n")break;
if(!lineOnly&&source[i]==="*"&&source[i+1]==="/"){step();step();break;}
step();
}
};
const string=q=>{
step();
while(i<source.length){const c=step();if(c==="\\"){if(i<source.length)step();}else if(c===q)break;}
};
const regexCanStart=last=>!last||/^(return|throw|case|yield|of|in|[=(:,;!&|?{\[>])$/.test(last);
const regex=()=>{
step();let charClass=false;
while(i<source.length) {
const c=step();
if(c==="\\"){if(i<source.length)step();continue;}
if(c==="[")charClass=true;
if(c==="]")charClass=false;
if(c==="/"&&!charClass)break;
if(c==="\n")break;
}
while(/[a-z]/i.test(source[i]||""))step();
};
const template=()=>{
step();
while(i<source.length) {
const c=step();
if(c==="\\"){if(i<source.length)step();}
else if(c==="`")return;
else if(c==="$"&&source[i]==="{"){step();scan(true);}
}
};
function scan(inTemplate) {
let depth=0,last="";
while(i<source.length){
const c=source[i],n=source[i+1],at=i,l=line;
if(/\s/.test(c)){step();continue;}
if(c==="/"&&(n==="/"||n==="*")){comment(n==="/");continue;}
if(c==="'"||c==='"')string(c);
else if(c==="`")template();
else if(c==="/"&&regexCanStart(last))regex();
else if(/[A-Za-z_$0-9]/.test(c)){
while(/[\w$]/.test(source[i]||""))step();
} else {
if(c==="{")depth++;
if(c==="}"&&depth--===0&&inTemplate){step();return;}
step();
}
last=(c==="'"||c==='"'||c==="`"||c==="/"&&i-at>1)?"literal":source.slice(at,i);
if(!inTemplate)tokens.push({v:last,line:l,at});
}
}
scan(false);
return tokens;
}
function admAnalyzeText(html) {
const locs=(map,key,record)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(record);};
const funcs=new Map(),lexical=new Map(),declared=new Set(),callCandidates=[],assets=[],cssRules=new Map(),ids=new Set(),idCandidates=[];
const reserved=new Set("if while for switch catch function return throw typeof new of in class super else do await async let const var with import export default void delete debugger finally yield instanceof".split(" "));
for(const [,id] of html.matchAll(/\bid\s*=\s*["']([\w:-]+)["']/g))ids.add(id);
for(const [,id] of html.matchAll(/\.id\s*=\s*["']([\w:-]+)["']/g))ids.add(id);
const lineAt=at=>html.slice(0,at).split("\n").length;
const total=__adm.log.bytes(html);
let jsIndex=0,cssIndex=0;
for(const match of html.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi)) {
const [,type,attrs,source]=match,id=/\bid\s*=\s*["']([^"']+)/i.exec(attrs)?.[1];
const start=lineAt(match.index+match[0].indexOf(">")+1),block=type==="script"?++jsIndex:++cssIndex;
const section=type+" #"+block+(id?" · "+id:""),bytes=__adm.log.bytes(source);
assets.push({type,section,start,bytes,share:total?bytes/total*100:0});
if(type==="style") {
if(!/^v(?:[6-9]|10)css$/.test(id||""))continue;
const without=source.replace(/\/\*[\s\S]*?\*\//g,x=>x.replace(/[^\n]/g," "));
const scopes=[];
const masked=without.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,x=>x.replace(/[^\n]/g," "));
let at=0;
for(const brace of masked.matchAll(/[{}]/g)) {
const header=without.slice(at,brace.index).trim();
at=brace.index+1;
if(brace[0]==="}") {scopes.pop();continue;}
const context=scopes.filter(Boolean).join(" / ");
scopes.push(header.startsWith("@")?header.replace(/\s+/g," "):"");
if(!header||header.startsWith("@")||/keyframes/.test(context))continue;
const selector=header.replace(/\s+/g," ");
const key=context?context+" → "+selector:selector;
locs(cssRules,key,{section,line:start+without.slice(0,brace.index).split("\n").length-1});
}
continue;
}
const tokens=admCodeTokens(source);
let braces=0,paren=0,brackets=0;
const bindings=new Map();
for(let i=0;i<tokens.length;i++){
const token=tokens[i],value=token.v,prev=tokens[i-1]?.v,next=tokens[i+1]?.v;
const top=!braces&&!paren&&!brackets,scope=braces+":"+paren+":"+brackets;
if(["function","class","let","const","var"].includes(value)&&prev!==".") {
const nameToken=tokens[i+(next==="*"?2:1)],name=nameToken?.v;
if(/^[A-Za-z_$][\w$]*$/.test(name||"")&&!reserved.has(name)) {
declared.add(name);
if(top) {
const note=source.slice(Math.max(0,token.at-370),token.at).split("\n").slice(-3).join("\n");
const record={section,block,line:start+token.line-1,intent:/(?:\/\*[^]*?намеренно[^]*?\*\/|\/\/[^\n]*намеренно[^\n]*)/i.test(note),kind:value};
if(value==="function")locs(funcs,name,record);
if(["let","const","class"].includes(value))locs(lexical,name,record);
}
}
if(["let","const","var"].includes(value))bindings.set(scope,value);
}
if([";",")","]","}"].includes(value))bindings.delete(scope);
const binding=bindings.get(scope);
if(value===","&&binding&&tokens[i+2]?.v==="="&&/^[A-Za-z_$][\w$]*$/.test(next||"")) {
declared.add(next);
if(top&&binding!=="var")locs(lexical,next,{section,block,line:start+tokens[i+1].line-1,kind:binding});
}
if((next==="=>"||(next==="="&&tokens[i+2]?.v===">"))&&/^[A-Za-z_$][\w$]*$/.test(value))declared.add(value);
if(next==="("&&/^[A-Za-z_$][\w$]*$/.test(value)&&!reserved.has(value)&&
![".","function","class","new","*"].includes(prev)) {
// Объявления методов и параметры локальных колбэков.
let nesting=1,j=i+2;
for(;j<tokens.length&&nesting&&j<i+180;j++){
if(tokens[j].v==="(")nesting++;
if(tokens[j].v===")")nesting--;
}
if(tokens[j]?.v==="{"&&!nesting)declared.add(value);
else callCandidates.push({name:value,section,line:start+token.line-1});
}
if((value==="function"||value==="catch"||value==="(")&&tokens[i+(value==="("?0:1)]){
const offset=tokens.slice(i+1,i+4).findIndex(t=>t.v==="(");
const k=value==="("?i:offset<0?-1:i+1+offset;
if(k>=0&&tokens[k]?.v==="("){
let j=k+1;
for(;j<tokens.length&&j<k+30&&tokens[j].v!==")";j++){}
const tail=tokens[j+1]?.v;
if(tail==="{"||(tail==="="&&tokens[j+2]?.v===">"))for(const t of tokens.slice(k+1,j))if(/^[A-Za-z_$][\w$]*$/.test(t.v))declared.add(t.v);
}
}
if(value==="{")braces++;if(value==="}")braces=Math.max(0,braces-1);
if(value==="(")paren++;if(value===")")paren=Math.max(0,paren-1);
if(value==="[")brackets++;if(value==="]")brackets=Math.max(0,brackets-1);
}
for(const hit of source.matchAll(/(?:\bgetElementById\(\s*["']([\w:-]+)["']|\$\(\s*["']#([\w:-]+)["'])\s*\)/g))
idCandidates.push({name:hit[1]||hit[2],section,line:start+source.slice(0,hit.index).split("\n").length-1});
}
for(const hit of html.matchAll(/\bon(?:click|input|change|submit)\s*=\s*["']\s*([A-Za-z_$][\w$]*)\(/g))callCandidates.push({name:hit[1],section:"HTML",line:lineAt(hit.index)});
const available=name=>{try{return typeof window.eval(name)==="function";}catch(e){return false;}};
const unique=rows=>[...new Map(rows.map(row=>[row.name,row])).values()];
const duplicates=map=>[...map].filter(([,a])=>new Set(a.map(x=>x.block)).size>1).map(([name,blocks])=>({name,blocks}));
return {total,assets,functions:duplicates(funcs),lexical:duplicates(lexical),
calls:unique(callCandidates.filter(x=>!declared.has(x.name)&&!available(x.name))),
missingIds:unique(idCandidates.filter(x=>!ids.has(x.name))),
css:[...cssRules].filter(([,blocks])=>blocks.length>=3).map(([name,blocks])=>({name,blocks}))};
}
async function admFetchCode(signal) {
const r=await fetch(location.pathname,{cache:"no-store",signal});
if(!r.ok)throw Error("Не удалось загрузить исходник: HTTP "+r.status);
return admCodeDocument(await r.text(),signal);
}
let admCodeModule,admCinemaModule,admCinemaCss,admProfileModule,admProfileCss;
async function admCodeDocument(html,signal){
 if(!/<script[^>]+id="adm-loader34"/.test(html))return html;
 if(!admCodeModule){
  const response=await fetch("admin-v37.js",{signal});
  if(!response.ok)throw Error("Не удалось загрузить модуль админки: HTTP "+response.status);
  admCodeModule=await response.text();
 }
 const marker=/<script id="adm-loader34">[\s\S]*?<\/script>/;
 if(/<script src="games-v36\.js"><\/script>/.test(html)&&!admCinemaModule){
  const [script,style]=await Promise.all([fetch("games-v36.js",{signal}),fetch("games-v36.css",{signal})]);
  if(!script.ok||!style.ok)throw Error("Не удалось загрузить ресурсы игр");
  [admCinemaModule,admCinemaCss]=await Promise.all([script.text(),style.text()]);
 }
 if(/<script src="profile-v37\.js"><\/script>/.test(html)&&!admProfileModule){
  const [script,style]=await Promise.all([fetch("profile-v37.js",{signal}),fetch("profile-v37.css",{signal})]);
  if(!script.ok||!style.ok)throw Error("Не удалось загрузить ресурсы профиля");
  [admProfileModule,admProfileCss]=await Promise.all([script.text(),style.text()]);
 }
 return html.replace(/<script src="profile-v37\.js"><\/script>/,()=>"<script>\n"+admProfileModule+"\n</scr"+"ipt>")
  .replace('<link rel="stylesheet" href="profile-v37.css">',()=>"<style>\n"+admProfileCss+"\n</style>")
  .replace(/<script src="games-v36\.js"><\/script>/,()=>"<script>\n"+admCinemaModule+"\n</scr"+"ipt>")
  .replace('<link rel="stylesheet" href="games-v36.css">',()=>"<style>\n"+admCinemaCss+"\n</style>")
  .replace(marker,loader=>loader+"\n<script>\nadmLoad34=true;\n"+admCodeModule+"\n</scr"+"ipt>");
}
async function admCodeResult(ctx) {
const data=admAnalyzeText(await admFetchCode(ctx.signal));admR.code=data;
const unmarked=data.functions.filter(x=>!x.blocks[x.blocks.length-1].intent).length;
return {status:data.lexical.length?"bad":unmarked||data.calls.length||data.missingIds.length?"warn":"ok",
value:data.functions.length+" дублей функций ("+unmarked+" без пометки), "+data.lexical.length+" конфликтов let/const/class, "+
data.calls.length+" возможных отсутствующих функций, "+data.missingIds.length+" возможных отсутствующих ID, "+data.css.length+" CSS-кандидатов",
detail:[...data.lexical,...data.functions].map(x=>x.name).join(", ")};
}
function admCodePane(body) {
body.innerHTML='<div class="adm-bar"><button class="ab" data-code-run>Разобрать исходник</button></div><p class="hint">Проверка статическая. ID и вызовы, появляющиеся через динамический код, показаны как кандидаты.</p><div aria-live="polite"></div>';
const output=body.querySelector("[aria-live]"),button=body.querySelector("button");
const draw=data=>{
const places=blocks=>blocks.map(x=>esc(x.section)+":"+x.line).join(" → ");
const part=(title,rows)=>'<details open><summary>'+title+' ('+rows.length+')</summary>'+
(rows.map(row=>'<div class="adm-row"><span>'+esc(row.name)+'</span><span>'+row.text+'</span></div>').join("")||"<p>Совпадений нет.</p>")+'</details>';
output.innerHTML='<p class="hint">Исходник: '+admBytes(data.total)+'</p>'+
part("Функции в нескольких скриптах",data.functions.map(row=>{
const win=row.blocks[row.blocks.length-1];
return {...row,text:places(row.blocks)+" · побеждает "+esc(win.section)+":"+win.line+
(win.intent?" · намеренно":' · <span class="warn">⚠ без пометки</span>')};
}))+
part("Повторные let / const / class",data.lexical.map(row=>({...row,text:'<span class="bad">✗ '+places(row.blocks)+'</span>'})))+
part("Возможные отсутствующие функции",data.calls.map(row=>({...row,text:esc(row.section)+":"+row.line})))+
part("Возможные отсутствующие ID",data.missingIds.map(row=>({...row,text:esc(row.section)+":"+row.line})))+
part("Размеры блоков",data.assets.map(row=>({name:row.section,text:admBytes(row.bytes)+" · "+row.share.toFixed(1)+"% · строка "+row.start})))+
part("CSS-селекторы от 3 повторов",data.css.map(row=>({...row,text:places(row.blocks)})));
};
button.onclick=async()=>{
const controller=admStartRun();button.disabled=true;output.textContent="Разбираю исходник…";
try {await admCodeResult({signal:controller.signal});if(!controller.signal.aborted)draw(admR.code);}
catch(e){if(!controller.signal.aborted)output.textContent=e.message;}
finally {button.disabled=false;}
};
if(admR.code)draw(admR.code);
}
/* ADM:code END */
/* ADM:monitor START */
let admMonitor=null;
function admMonitorSet(on) {
const toggle=document.querySelector("#admMonitorToggle");
if(!on) {
admMonitor?.close();
admMonitor=null;
if(toggle)toggle.checked=false;
return;
}
if(window.top!==window||admMonitor)return;
const panel=document.createElement("aside");
panel.dataset.admMonitor="";
panel.setAttribute("aria-label","Живой монитор");
panel.style.cssText="position:fixed;right:16px;bottom:16px;z-index:9970;width:290px;max-width:calc(100vw - 12px);padding:9px;border:1px solid #64748b;border-radius:10px;background:#111827;color:#f1f5f9;box-shadow:0 5px 18px #0008;font:12px/1.35 system-ui";
panel.innerHTML='<div data-mon-handle style="cursor:grab;touch-action:none;display:flex;align-items:center;justify-content:space-between"><b>Живой монитор</b><button class="ab" type="button" data-mon-close aria-label="Закрыть монитор">×</button></div>'+
'<div data-mon-info></div><details data-mon-errors><summary>Ошибки JS</summary><pre style="white-space:pre-wrap;max-height:135px;overflow:auto"></pre></details>'+
'<button class="ab" type="button" data-mon-record>Записать 60 секунд</button><p class="hint" data-mon-status></p><canvas width="270" height="48" hidden aria-label="График FPS и запросов"></canvas>';
document.body.append(panel);
const info=panel.querySelector("[data-mon-info]"),errors=panel.querySelector("[data-mon-errors]");
const start=panel.querySelector("[data-mon-record]"),status=panel.querySelector("[data-mon-status]"),canvas=panel.querySelector("canvas");
const handle=panel.querySelector("[data-mon-handle]");
let elapsed=0,drawing=0,fpsCount=0,fpsStart=performance.now(),recorded=null,drag=null;
const count=()=>{fpsCount++;drawing=requestAnimationFrame(count);};
drawing=requestAnimationFrame(count);
const paint=rows=>{
canvas.hidden=false;
const g=canvas.getContext("2d");
if(!g)return;
g.clearRect(0,0,canvas.width,canvas.height);
for(const [key,color] of [["fps","#7dd3fc"],["tmdb","#facc15"],["supabase","#4ade80"]]){
const max=Math.max(1,...rows.map(x=>x[key]));
g.beginPath();
rows.forEach((x,i)=>{
const px=i*canvas.width/Math.max(1,rows.length-1),py=canvas.height-3-x[key]*(canvas.height-6)/max;
i?g.lineTo(px,py):g.moveTo(px,py);
});
g.strokeStyle=color;g.stroke();
}
};
const tick=()=>{
const now=performance.now(),t=Date.now(),step=Math.max(1,now-fpsStart)/1000;
const fps=Math.round(fpsCount/step);
fpsStart=now;fpsCount=0;
const network=__adm.net.filter(x=>x.t>t-1000);
let tmdb=0,supabase=0,storage=0;
for(const row of network) {
try {
const host=new URL(row.u).hostname;
if(host==="api.themoviedb.org")tmdb++;
if(host.endsWith(".supabase.co"))supabase++;
} catch(e) {}
}
try {for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);storage+=(key.length+(localStorage.getItem(key)||"").length)*2;}}catch(e){}
const theme=document.documentElement.dataset.skin||document.documentElement.dataset.theme||"—";
info.textContent=fps+" FPS · долгих задач "+__adm.vit.lt+" · TMDB "+tmdb+"/с · Supabase "+supabase+
"/с · очередь "+TB.wait.length+" ("+TB.run+" в работе) · "+admBytes(storage)+" · "+theme+" / "+tab;
errors.querySelector("summary").textContent="Ошибки JS ("+__adm.err.length+")";
if(errors.open)errors.querySelector("pre").textContent=__adm.err.slice(-5).map(x=>x.m).join("\n")||"Нет ошибок";
if(!recorded)return;
recorded.push({s:Math.min(60,Math.round((now-elapsed)/1000)),fps,tmdb,supabase});
status.textContent="Запись «FPS · TMDB · Supabase»: "+recorded[recorded.length-1].s+" / 60 с";
paint(recorded);
if(now-elapsed>=60000) {
admR.monitor={time:Date.now(),samples:recorded,fps:Math.round(recorded.reduce((n,x)=>n+x.fps,0)/recorded.length),
minFps:Math.min(...recorded.map(x=>x.fps)),tmdb:recorded.reduce((n,x)=>n+x.tmdb,0),supabase:recorded.reduce((n,x)=>n+x.supabase,0)};
status.textContent="Запись добавлена в отчёт · средний FPS "+admR.monitor.fps;
recorded=null;start.disabled=false;
}
};
const timer=setInterval(tick,1000);
handle.onpointerdown=e=>{
if(e.target.closest("button"))return;
const box=panel.getBoundingClientRect();
drag={id:e.pointerId,x:e.clientX-box.left,y:e.clientY-box.top};
try{handle.setPointerCapture(e.pointerId);}catch(_){}
};
handle.onpointermove=e=>{
if(!drag||drag.id!==e.pointerId)return;
panel.style.right="auto";panel.style.bottom="auto";
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+"px";
panel.style.top=Math.max(0,Math.min(innerHeight-panel.offsetHeight,e.clientY-drag.y))+"px";
};
handle.onpointercancel=handle.onpointerup=handle.onlostpointercapture=()=>{drag=null;};
panel.querySelector("[data-mon-close]").onclick=()=>admMonitorSet(false);
start.onclick=()=>{recorded=[];elapsed=performance.now();start.disabled=true;canvas.hidden=true;status.textContent="Запись началась…";};
admMonitor={close:()=>{
clearInterval(timer);cancelAnimationFrame(drawing);recorded=null;
if(drag)try{handle.releasePointerCapture(drag.id);}catch(_){}
handle.onpointerdown=handle.onpointermove=handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=null;
panel.remove();
}};
if(toggle)toggle.checked=true;
tick();
}
function admMonitorHotkey(e) {
if(e.code!=="KeyM"||!e.altKey||!e.shiftKey||e.ctrlKey||e.metaKey||e.repeat||
e.target.closest?.("input,textarea,select,[contenteditable=true]")||window.top!==window)return;
if(!userEmail||!ADMIN_EMAILS.some(email=>email.toLowerCase()===userEmail.toLowerCase()))return;
e.preventDefault();
admMonitorSet(!admMonitor);
}
function admLightStart(header) {
const check=(name,run)=>({id:"light:"+name,name,group:"Готовность",run});
const tasks=[
check("Темы",()=>{const mode=themeMode(),skin=SKINS[mode],root=document.documentElement.dataset;
const expected=skin?.b||(mode==="auto"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):mode);
if(root.theme!==expected||(skin?root.skin!==mode:Boolean(root.skin)))throw Error("Атрибуты темы расходятся с настройками");
return mode;}),
check("Данные",()=>movies.length?admMovieData(movies):{status:"skip",value:"список пуст или ещё загружается"})
];
Promise.all(tasks.map(task=>admRunOne(task,{mode:"stub"}))).then(rows=>{
if(header.isConnected)header.textContent=rows.map(r=>admMark(r.status)+" "+r.name+": "+r.value).join(" · ");
});
}
/* ADM:monitor END */
/* ADM:stress START */
const ADM_STRESS_PROFILES=[
["normal","Без сбоя"],["slow1500","Задержка 1,5 с"],["slow5000","Задержка 5 с"],
["offline","Офлайн"],["tm500","TMDB HTTP 500"],["tmTimeout","Таймаут TMDB"],
["tmEmpty","Пустой ответ TMDB"],["db401","Supabase HTTP 401"],["db500","Supabase HTTP 500"],
["dbTimeout","Таймаут Supabase"],["quota","localStorage переполнен"]
];
const ADM_STRESS_DATA=[0,5,200,2000];
function admStressSource(source) {
const svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 180'><rect width='120' height='180' fill='#37475b'/></svg>";
const poster="data:image/svg+xml,"+encodeURIComponent(svg);
return source.replace(/const IMG\s*=\s*"https:\/\/image\.tmdb\.org\/t\/p\/w342";/,
'const IMG="";window.admStressPoster='+JSON.stringify(poster)+';');
}
function admStressDataset(size) {
const base=admFixture(),titles=["🍿 Вечер","Д".repeat(200),"فيلم / סרט",'Фильм < > & "кавычки"'];
return Array.from({length:size},(_,i)=>{
const source=base[i%base.length];
return {...source,id:i+1,tmdb_id:source.tmdb_id+18*Math.floor(i/18),
title:i<titles.length?titles[i]:source.title+" "+(i+1),poster:i%3?source.poster:null,
watched_at:i%7===0?null:i%11===0?"2099-12-31":source.watched_at,
date_guess:i%13===0,my_rating:i%5===0?null:source.status==="watched"?10:null};
});
}
function admStressSetup({size=200,profile:condition="normal",interactive=false}={}) {
let rows=admStressDataset(size),serial=rows.length+1;
// Keep the original fixture IDs and titles for the ten game scenarios.
if(size===18)rows=admFixture();
const state={condition,requests:0,pending:0,peak:0};
const poster=window.admStressPoster;
if(poster)rows=rows.map(row=>row.poster?{...row,poster}:row);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const response=(data,status=200)=>({status,ok:status<400,json:async()=>data});
const title="Тестовый сеанс",ticket=991001,other=991002;
const makeMovie=id=>({id,title:id===other?"Архивный сеанс":title,media_type:"movie",release_date:"2020-10-12",
vote_average:7.5,runtime:102,genres:[],overview:"Данные сценария"});
const stub=admFxFetch(async()=>response({results:[]}),{calls:[],unrouted:[]});
fetch=async(url,options)=>{
const requested=new URL(url,location.href),path=requested.pathname;
if(!path.startsWith("/3/"))return response({},404);
const current=state.condition;
state.requests++;state.pending++;state.peak=Math.max(state.peak,state.pending);
try {
if(current==="slow1500"||current==="slow5000")await wait(Number(current.slice(4)));
if(current==="tmTimeout"){await wait(1200);throw Error("Время ожидания TMDB истекло");}
if(current==="offline")throw Error("Нет подключения к сети");
if(current==="tm500")return response({status_message:"TMDB временно недоступен (HTTP 500)"},500);
if(current==="tmEmpty")return response({});
if(path.includes("/search/")){
const query=(requested.searchParams.get("query")||"").toLowerCase();
return response({results:[makeMovie(ticket),makeMovie(other)].filter(x=>x.title.toLowerCase().includes(query))});
}
if(path==="/3/movie/"+ticket||path==="/3/movie/"+other)return response(makeMovie(Number(path.split("/").pop())));
const result=await stub(url,options);
if(!poster||!result.ok)return result;
const data=await result.json();
if(data?.poster_path)data.poster_path=poster;
return response(data);
} finally {state.pending--;}
};
const store=localStorage,originalSet=store.setItem.bind(store);
store.setItem=(key,value)=>{
if(state.condition==="quota")throw new DOMException("Хранилище заполнено","QuotaExceededError");
originalSet(key,value);
};
const table=name=>{
let verb="select",value,single=false,count=false;
const predicates=[];
const q={
select(_fields,options){count=Boolean(options?.count);return q;},
eq(key,val){if(key!=="user_id")predicates.push(row=>row[key]===val);return q;},
in(key,vals){predicates.push(row=>vals.includes(row[key]));return q;},
order(){return q;},limit(){return q;},or(){return q;},
maybeSingle(){single=true;return q;},single(){single=true;return q;},
insert(data){verb="upsert";value=data;return q;},
upsert(data){verb="upsert";value=data;return q;},
update(data){verb="update";value=data;return q;},
delete(){verb="delete";return q;},
then(resolve,reject){return execute().then(resolve,reject);}
};
async function execute() {
const current=state.condition;
if(current==="dbTimeout"){await wait(1200);return {data:null,error:{message:"Время ожидания Supabase истекло"}};}
if(current==="db401"||current==="db500"||current==="offline"){
const code=current.slice(2);
return {data:null,error:{message:current==="offline"?"Нет подключения к сети":"Supabase HTTP "+code}};
}
if(name==="profiles")return {data:single?{display_name:"Тестовый профиль"}:[],error:null};
if(name!=="movies")return {data:single?null:[],error:null};
const match=row=>predicates.every(fn=>fn(row));
if(verb==="delete")rows=rows.filter(row=>!match(row));
if(verb==="update")rows=rows.map(row=>match(row)?{...row,...value}:row);
if(verb==="upsert")for(const item of Array.isArray(value)?value:[value]){
const n=rows.findIndex(row=>keyOf(row)===keyOf(item));
if(n<0)rows.push({...item,id:serial++});
else rows[n]={...rows[n],...item};
}
const result=rows.filter(match).map(row=>({...row}));
return {data:single?result[0]||null:result,count:count?result.length:null,error:null};
}
return q;
};
sb.from=table;sb.rpc=async()=>({data:"TEST",error:null});
sb.storage.from=()=>({getPublicUrl:()=>({data:{publicUrl:""}}),upload:async()=>({data:null,error:{message:"Файлы на стенде не загружаются"}})});
const notice=document.createElement("p");
notice.setAttribute("role","status");
notice.style.cssText="margin:0;padding:8px;background:#23263b;color:#fff";
document.body.prepend(notice);
const warn=msg=>{notice.textContent="Тестовый стенд · "+msg;};
window.alert=msg=>{state.alert=String(msg);warn(state.alert);};
window.confirm=()=>true;
window.prompt=()=>null;
window.open=()=>null;
window.print=()=>{};
const lockLinks=event=>{
if(event.target.closest?.("a[href]")&&!event.target.closest("#logoHome"))event.preventDefault();
};
document.addEventListener("click",lockLinks,true);
document.addEventListener("submit",event=>{
if(!event.target.matches('form[method="dialog"]'))event.preventDefault();
},true);
isGuest=false;userId="__adm_stress";userEmail="";profile={display_name:"Тестовый профиль"};
friendsLoaded=true;friends=[];myCode="TEST";
$("#app").hidden=false;$("#auth").hidden=true;
movies=rows.slice();originalSet("bg","0");
state.ticket=ticket;state.other=other;state.title=title;
state.normal=()=>{state.condition="normal";warn("Сбой отключён");};
if(interactive) {
const button=document.createElement("button");
button.type="button";button.textContent="Отключить сбой";
button.onclick=()=>{state.normal();button.disabled=true;};
notice.after(button);
}
warn(ADM_STRESS_PROFILES.find(([id])=>id===state.condition)?.[1]||"Без сбоя");
go("watchlist");
return state;
}
async function admStressFault(input) {
const state=admStressSetup({size:5,profile:input.profile});
const condition=input.profile;
if(condition.startsWith("db")||condition==="quota"||condition==="offline")await load();
if(condition==="quota") {
let failed=false;
try{localStorage.setItem("fixture","1");}catch(e){failed=e.name==="QuotaExceededError";}
if(!failed||movies.length!==5)throw Error("Приложение не пережило переполнение хранилища");
}
if((condition.startsWith("db")||condition==="offline")&&!/ошиб|401|500|истекло|подключени/i.test(state.alert||""))throw Error("Нет сообщения об ошибке базы");
for(const screen of ["home","watchlist","watched","profile"]) {
go(screen);
const view=document.getElementById(VIEWS[screen]);
if(!view||view.hidden||!view.textContent.trim()||view.textContent.includes("undefined"))throw Error("Пустой или неверный экран: "+screen);
}
// Do not start several delayed searches in the background.
go("search");
$("#q").value=state.title;
const start=performance.now();
await doSearch();
const output=$("#found").textContent;
if(["tm500","tmTimeout","offline","tmEmpty"].includes(condition)) {
if(!/не удалось|ничего не найдено/i.test(output))throw Error("Поиск не сообщил о проблеме: "+output.slice(0,150));
} else if(!output.includes(state.title))throw Error("Поиск не показал результаты");
if(condition.startsWith("slow")&&performance.now()-start<Number(condition.slice(4))-50)throw Error("Задержка не применилась к поиску");
if(condition==="tmEmpty"||condition==="tm500"||condition==="offline"){
await openMovie(state.ticket);
if(!$("#mvBody .empty")?.textContent.includes("Не удалось загрузить"))throw Error("Карточка не объяснила сбой TMDB");
$("#mv").close();
}
state.normal();
localStorage.setItem("fixture","recovered");
await load();
await doSearch();
if(!$("#found").textContent.includes(state.title)||localStorage.getItem("fixture")!=="recovered"||movies.length!==5)throw Error("Стенд не восстановился после отключения сбоя");
return "Главная, списки и профиль открылись. Поиск: "+output.trim().slice(0,85)+" · после отключения сбоя поиск и список восстановились.";
}
async function admStressData(input) {
admStressSetup({size:input.size});
const results={};
const screens=input.screens||["home","watchlist","watched"];
for(const screen of screens) {
const start=performance.now();
go(screen);
const view=document.getElementById(VIEWS[screen]);
if(!view||view.hidden||!view.getClientRects().length)throw Error("Экран "+screen+" пуст");
void view.offsetHeight;
const expected=screen==="home"?null:movies.filter(row=>row.status===screen).length;
if(expected!==null&&view.querySelectorAll("#list [data-tid]").length!==expected)throw Error("Карточки "+screen+" разошлись со списком");
if(view.scrollWidth>view.clientWidth+5&&screen!=="home")throw Error("Длинное название расширило "+screen);
results[screen]=Math.round(performance.now()-start);
}
if(movies.length!==input.size||new Set(movies.map(keyOf)).size!==input.size)throw Error("Неверный размер или повтор ключей");
const names={home:"главная",watchlist:"хочу посмотреть",watched:"просмотрено"};
return {status:"ok",value:movies.length+" фильмов · "+screens.map(screen=>names[screen]+" "+results[screen]+" мс").join(" · "),detail:JSON.stringify(results)};
}
function admStressClick(selector) {
const target=$(selector);
if(!target||target.disabled)throw Error("Кнопка недоступна: "+selector);
target.click();
}
function admStressUntil(test,limit=1800) {
return admWaitFor(test,{target:document.body,limit,label:"Ожидаемое изменение не появилось за "+limit+" мс"});
}
function admStressDialogEvent(dialog) {
// Hidden frames in older engines can defer the native dialog close event until painting.
if(dialog.open)return;
let delivered=false;
dialog.addEventListener("close",()=>{delivered=true;},{once:true});
setTimeout(()=>{if(!delivered&&!dialog.open)dialog.dispatchEvent(new Event("close"));},55);
}
function admStressClose() {
document.querySelectorAll("dialog[open]").forEach(d=>d.close());
for(const id of ["set","thm","wheel","games","qrate","tour"]) {
const node=document.getElementById(id);
if(node)node.hidden=true;
}
gmStop();qrClose();fxStop();
}
async function admStressScenario({scenario}) {
const state=admStressSetup({size:18}),steps=[];
const click=admStressClick,until=admStressUntil;
const step=async(name,action,expect)=>{
steps.push(name);
let timer;
try {
await Promise.race([Promise.resolve().then(action).then(()=>until(expect)),
new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("таймаут шага")),5000);})]);
if(admPreferencesErrors.length)throw Error(admPreferencesErrors[admPreferencesErrors.length-1]);
} catch(e) {
const windows=[...document.querySelectorAll("dialog[open],#qrate:not([hidden]),#set:not([hidden]),#thm:not([hidden])")].map(x=>x.id);
throw Error("Шаг "+steps.length+" «"+name+"» · экран "+tab+" · окна "+(windows.join(", ")||"—")+" · "+e.message+
(scenario==="journey"?" · карточка: "+JSON.stringify(get(state.ticket))+" · оценка: "+$("#dlg").returnValue:"")+
(admPreferencesErrors.length?" · JS: "+admPreferencesErrors.slice(-3).join(" | "):""));
} finally {clearTimeout(timer);}
};
const get=id=>movies.find(m=>m.tmdb_id===id);
if(scenario==="journey") {
await step("Найти фильм",async()=>{go("search");$("#q").value=state.title;click("#qBtn");},()=>!!$("#found [data-tid='"+state.ticket+"']"));
await step("Добавить в «Хочу»",()=>click('#found [data-id="'+state.ticket+'"][data-s="watchlist"]'),()=>get(state.ticket)?.status==="watchlist");
await step("Открыть карточку фильма",()=>{go("watchlist");click('#list [data-tid="'+state.ticket+'"]');},()=>!!$("#mv[open] #mvBody [data-a=seen]"));
await step("Открыть оценку",()=>click("#mvBody [data-a=seen]"),()=>$("#dlg").open);
await step("Оценить и перенести в «Просмотрено»",()=>{
click("#dNums [data-v='8']");$("#dNote").value="Сценарий";
const form=$("#dlg form");
click("#dOk");
// Older WebEngine builds omit the submitter's value for a synthetic dialog submission.
if($("#dlg").open&&typeof form.requestSubmit!=="function")$("#dlg").close("ok");
admStressDialogEvent($("#dlg"));
},
()=>get(state.ticket)?.status==="watched"&&get(state.ticket)?.my_rating===8&&get(state.ticket)?.note==="Сценарий");
await step("Проверить перенос в списке",()=>{$("#mv").close();go("watched");},()=>!!$("#list [data-tid='"+state.ticket+"']"));
await step("Удалить фильм",async()=>{await openMovie(state.ticket);click("#mvBody [data-a=del]");},()=>!get(state.ticket)&&!$("#list [data-tid='"+state.ticket+"']"));
} else if(scenario==="longPress") {
go("watchlist");
const tile=$("#list [data-tid]"),id=Number(tile.dataset.tid);
await step("Долгое касание",()=>{
const event=new Event("touchstart",{bubbles:true});
Object.defineProperty(event,"touches",{value:[{clientX:5,clientY:5}]});
tile.dispatchEvent(event);
},()=>!$("#qrate").hidden);
tile.dispatchEvent(new Event("touchend",{bubbles:true}));
await step("Отпустить касание и выбрать оценку",async()=>{await new Promise(r=>setTimeout(r,420));click("#qrate [data-qv='7']");},
()=>get(id)?.my_rating===7&&get(id)?.status==="watched"&&$("#qrate").hidden);
} else if(scenario==="profile") {
go("profile");
for(const tabId of [...$("#pfTabs").querySelectorAll("[data-pt]")].map(x=>x.dataset.pt)){
await step("Профиль: "+tabId,()=>click('#pfTabs [data-pt="'+tabId+'"]'),()=>pfTab===tabId&&$("#pfBody").textContent.trim());
}
} else if(scenario==="settings") {
for(const theme of ["auto","light","dark",...Object.keys(SKINS)])await step("Тема "+theme,()=>{thOpen();click('#thm [data-th="'+theme+'"]');$("#thm").hidden=true;},()=>themeMode()===theme);
setOpen();
for(const [key,value] of [["zm","110"],["vol","0.4"],["fxd","1.5"]])await step("Настройка "+key,()=>{
const input=$('#set [data-r="'+key+'"]');
input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));
},()=>localStorage.getItem(key)===value);
for(const [key,test] of [["bg",bgOn],["snd",sndOn]]) {
const previous=test();
await step("Переключатель "+key,()=>click('#set [data-st="'+key+'"]'),()=>test()!==previous);
}
await step("Сохранение настроек",()=>{click('#set [data-st="x"]');setOpen();},()=>$('#set [data-r="zm"]').value==="110");
click('#set [data-st="x"]');
} else if(scenario==="csv") {
await step("Предпросмотр CSV",()=>{openImport();imPreview("name_rus,name_eng,rating\nТестовый сеанс,,8\nАрхивный сеанс,,");},()=>!!$("#imGo"));
await step("Подтвердить импорт",()=>click("#imGo"),()=>get(state.ticket)?.my_rating===8&&get(state.other));
}
if(!steps.length)throw Error("Сценарий без шагов: "+scenario);
return {status:"ok",value:steps.length+" шагов выполнено",detail:steps.join(" → ")};
}
function admStressLeakTracker() {
const active=new Map(),events=new WeakMap();
const add=EventTarget.prototype.addEventListener,remove=EventTarget.prototype.removeEventListener;
const capture=o=>typeof o==="boolean"?o:!!o?.capture;
EventTarget.prototype.addEventListener=function(type,fn,opts){
if(fn&&!opts?.once&&!opts?.signal) {
const list=events.get(this)||[];
if(!list.some(x=>x.type===type&&x.fn===fn&&x.capture===capture(opts)))list.push({type,fn,capture:capture(opts)});
events.set(this,list);
}
return add.call(this,type,fn,opts);
};
EventTarget.prototype.removeEventListener=function(type,fn,opts){
if(events.has(this))events.set(this,events.get(this).filter(x=>x.type!==type||x.fn!==fn||x.capture!==capture(opts)));
return remove.call(this,type,fn,opts);
};
for(const [schedule,cancel,kind] of [["setTimeout","clearTimeout","timeout"],["setInterval","clearInterval","interval"],["requestAnimationFrame","cancelAnimationFrame","raf"]]) {
const start=window[schedule].bind(window),stop=window[cancel].bind(window);
window[schedule]=(fn,...args)=>{
if(typeof fn!=="function")return start(fn,...args);
const label=String(fn);
const ignore=kind==="timeout"&&((args[0]===400&&label.includes("aria-label"))||(args[0]===2600&&label.match(/x\.hidden\s*=\s*true/)));
const id=start((...values)=>{if(kind!=="interval")active.delete(kind+":"+id);fn(...values);},...args);
if(!ignore)active.set(kind+":"+id,{kind,label:label.slice(0,95)});
return id;
};
window[cancel]=id=>{active.delete(kind+":"+id);if(kind!=="raf"){active.delete("timeout:"+id);active.delete("interval:"+id);}stop(id);};
}
return()=>{
const nodes=[...document.querySelectorAll("*")];
let storage=0;
for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);storage+=2*(key.length+localStorage.getItem(key).length);}
const list=[...active.values()];
const counts=Object.fromEntries(["timeout","interval","raf"].map(kind=>[kind,list.filter(x=>x.kind===kind).length]));
return {dom:nodes.length,...counts,list,listeners:[window,document,...nodes].reduce((n,node)=>n+(events.get(node)?.length||0),0),
storage,memory:performance.memory?.usedJSHeapSize??null};
};
}
async function admStressLeaks({target,inject=false}) {
const state=admStressSetup({size:18});
const measure=admStressLeakTracker();
const idle=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let opened=0;
const cycle=async()=>{
if(target.startsWith("game:")){
go("games");
const key=target.slice(5),panel=$("#gm");
admStressClick('#gm [data-g="'+key+'"]');
await admStressUntil(()=>gmH&&panel.textContent.trim());
go("watchlist");
} else if(target==="movie") {
await openMovie(state.ticket);
if(!$("#mvBody h2"))throw Error("Карточка не открылась");
} else if(target==="rate"){
const result=rateDialog(state.title,0,null,null);
if(!$("#dlg").open)throw Error("Оценка не открылась");
$("#dlg").close();admStressDialogEvent($("#dlg"));await result;
} else if(target==="settings"){setOpen();if($("#set").hidden)throw Error("Настройки не открылись");}
else if(target==="themes"){thOpen();if($("#thm").hidden)throw Error("Темы не открылись");}
else if(target==="theme"){setTheme("light");setTheme("dark");}
else if(target==="tabs"){go("home");go("profile");go("watchlist");}
opened++;
admStressClose();
if(inject)setInterval(()=>{},60000);
await idle(0);
};
await cycle();
// Warm the theme egg and allow the resulting animation to expire before the baseline.
if(target==="theme"){localStorage.setItem(eggKey(),'["dark"]');thT=[];}
await idle(550);
const before=measure();
const every=[];
for(let i=0;i<20;i++) {
await cycle();
if(i===9)every.push(measure());
}
await idle(target==="theme"?5750:550);
const after=measure();
const delta=key=>after[key]-before[key];
const domLimit=Math.max(5,Math.ceil(before.dom*.05));
const growth=delta("dom")>domLimit||delta("interval")>0||delta("raf")>0||delta("timeout")>0||delta("listeners")>0;
const summary=(opened-1)+" циклов · DOM "+before.dom+" → "+after.dom+" · таймеры "+delta("timeout")+"/"+delta("interval")+
" · rAF "+delta("raf")+" · слушатели "+delta("listeners")+" · localStorage "+delta("storage")+" Б";
return {status:growth?"bad":delta("storage")>20000?"warn":"ok",value:summary,
detail:"Память: "+(before.memory==null?"не поддерживается":before.memory+" → "+after.memory)+
" · середина "+every[0].dom+" узлов · активные: "+after.list.slice(-5).map(x=>x.kind+" "+x.label).join(" | ")};
}
async function admStressChaos({seconds,seed}) {
const state=admStressSetup({size:18});
const random=()=>{
seedState=(Math.imul(seedState,1664525)+1013904223)>>>0;
return seedState/4294967296;
};
let seedState=seed>>>0;
let siteSeed=(seed^0x51f27197)>>>0;
Math.random=()=>{siteSeed=(Math.imul(siteSeed,1664525)+1013904223)>>>0;return siteSeed/4294967296;};
const pick=list=>list[Math.floor(random()*list.length)];
const start=performance.now(),duration=seconds*1000;
let previous=start,actions=0,longest=0,longestGap=0,lateTicks=0,unstable=0,blank=0;
let previousRequests=0,previousSample=start;
const trail=[];
go("home");
const domSamples=new Map();
let domScene="",domFrames=0;
const sampleDom=()=>{
const dialog=document.querySelector("dialog[open]");
const scene=[tab,tab==="profile"?pfTab:"",dialog?.id??""].join("/");
domFrames=scene===domScene?domFrames+1:1;
domScene=scene;
// Elapsed frames let async placeholders settle and keep different screens comparable.
if(domFrames<4)return;
const view=document.getElementById(VIEWS[tab]);
const total=view?.querySelectorAll("*").length??0;
const shell=document.querySelectorAll("*").length-
[...new Set(Object.values(VIEWS))].reduce((count,id)=>count+(document.getElementById(id)?.querySelectorAll("*").length??0),0);
for(const [key,count] of [[scene,total],["Оболочка/"+(dialog?.id??""),shell]]){
const sample=domSamples.get(key)??{base:count,high:0};
sample.base=Math.min(sample.base,count);
const growth=count-sample.base;
sample.high=growth>850?sample.high+1:0;
if(sample.high>=8)throw Error("Устойчивый рост DOM на "+growth+" узлов ("+key+")");
domSamples.set(key,sample);
}
};
const ready=()=>{
const view=document.getElementById(VIEWS[tab]);
return !$("#app").hidden&&view&&!view.hidden&&!!view.textContent.trim();
};
const keys=["Escape","Tab","ArrowLeft","ArrowRight","ArrowDown","ArrowUp"];
const screens=["home","watchlist","watched","search","profile","games","recs","colls"];
const visible=el=>el.getClientRects().length&&!el.disabled&&getComputedStyle(el).visibility==="visible"&&
!el.closest("[hidden],dialog:not([open]),#adm,#auth")&&
!el.matches("[data-logout],[data-a=watch],[data-a=tr],[data-a=vid],#mOut,[data-m=out]");
let observer,interrupted=document.hidden;
const readTasks=entries=>{
for(const entry of entries){
if(entry.startTime<start)continue;
if(!entry.name||entry.name==="self")longest=Math.max(longest,entry.duration);
else if(entry.duration>2000){lateTicks++;longestGap=Math.max(longestGap,entry.duration);}
}
};
const visibility=()=>{if(document.hidden)interrupted=true;};
document.addEventListener("visibilitychange",visibility);
try {
observer=new PerformanceObserver(list=>readTasks(list.getEntries()));
observer.observe({entryTypes:["longtask"]});
} catch(_){}
const keyDown=key=>{
const dlg=document.querySelector("dialog[open]");
(document.activeElement||document.body).dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));
if(key==="Escape"&&dlg?.open)dlg.close();
if(key==="Tab"){
const fields=[...(dlg||document).querySelectorAll("button,input,select,textarea")].filter(visible);
if(fields.length)fields[(fields.indexOf(document.activeElement)+1)%fields.length].focus();
}
};
try {
while(performance.now()-start<duration){
await new Promise(r=>setTimeout(r,120));
const now=performance.now(),gap=now-previous;
previous=now;
longestGap=Math.max(longestGap,gap-120);
if(gap-120>2000)lateTicks++;
if(admPreferencesErrors.length)throw Error(admPreferencesErrors.slice(-3).join(" | "));
if(longest>2000)throw Error("Длинная задача "+Math.round(longest)+" мс");
if(interrupted)throw admSkip("Во время хаос-теста вкладка была скрыта. Результат неполный.");
const workStart=performance.now();
if(!ready()){
if(++blank>=4)throw Error("Приложение оставило пустой экран: "+tab);
} else blank=0;
sampleDom();
if(now-previousSample>=1000){
const rate=(state.requests-previousRequests)*1000/(now-previousSample);
unstable=state.pending>24||rate>55?unstable+1:0;
if(unstable>=3)throw Error("Не затихает поток запросов: "+Math.round(rate)+"/с, активных "+state.pending);
previousSample=now;previousRequests=state.requests;
}
const action=Math.floor(random()*6),dlg=document.querySelector("dialog[open]");
let label;
if(action===0&&!dlg){const scene=pick(screens);go(scene);label="Экран "+scene;}
else if(action===1&&!dlg){const skin=pick(["auto","light","dark",...Object.keys(SKINS)]);setTheme(skin);label="Тема "+skin;}
else if(action===2&&!dlg){
setOpen();
const controls=[...$("#set").querySelectorAll("[data-r]")];
const input=pick(controls);
input.value=String(+input.min+random()*(+input.max-+input.min));
input.dispatchEvent(new Event("input",{bubbles:true}));
label="Настройка "+input.dataset.r+" "+input.value;
$("#set").hidden=true;
} else if(action===3) {
const input=pick([...(dlg||document).querySelectorAll('input:not([type]),input[type="text"],input[type="search"],textarea')].filter(visible));
if(input){
const value=pick(["🍿 фильм","עברית / українська",'Кадр < > & "2026"',"Ж".repeat(120)]);
input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));
label="Ввод #"+input.id+" ("+value.length+" знаков)";
}
} else if(action===4) {
const candidates=[...(dlg||document).querySelectorAll("button,[role=button]")].filter(visible);
const control=pick(candidates);
if(control&&!/выйти|удалить кэш|перезагрузить/i.test(control.textContent)){
label="Клик "+(control.id||control.className||control.tagName)+" "+control.textContent.trim().slice(0,24);
control.click();
}
}
if(!label){const key=pick(keys);keyDown(key);label="Клавиша "+key;}
actions++;trail.push(actions+". "+label);
if(trail.length>50)trail.shift();
longest=Math.max(longest,performance.now()-workStart);
if(longest>2000)throw Error("Длинное действие "+Math.round(longest)+" мс · "+label);
}
readTasks(observer?.takeRecords()||[]);
if(longest>2000)throw Error("Длинная задача "+Math.round(longest)+" мс");
return {status:lateTicks?"warn":"ok",value:"Seed "+seed+" · "+actions+" действий · "+state.requests+" запросов · работа до "+
Math.round(longest)+" мс"+(lateTicks?" · задержки таймера: "+lateTicks+", максимум "+Math.round(longestGap)+" мс":""),
detail:(lateTicks?"Задержка таймера без подтверждённой длинной задачи. Повторите с активной вкладкой.\n":"")+trail.join("\n")};
} catch(e) {
return {status:e.name==="AdmSkip"?"skip":"bad",value:"Seed "+seed+" · "+e.message,detail:trail.join("\n")};
} finally {document.removeEventListener("visibilitychange",visibility);observer?.disconnect();admStressClose();}
}
function admStressTrace(detail) {
return String(detail||"").split("\n").slice(-50).map(line=>__adm.log.text(line,160)).join("\n");
}
function admStressChecks({level="deep",seed=14729,seconds=30}={}) {
const expectations={
"Сбои":"Экраны открываются, ошибка понятна, поиск и список восстанавливаются",
"Тестовые данные":"Карточки соответствуют набору, размеры и время отрисовки измерены",
"Сценарии":"Все шаги выполнены, результат подтверждён на экране",
"Утечки":"После 20 циклов активные ресурсы и DOM остаются в пределах порога",
"Хаос":"Нет ошибок JavaScript, зависаний, пустого экрана, роста DOM и потока запросов"
};
const targetEstimate=id=>id==="leak:theme"?6900:id==="leak:rate"?2500:1500;
const make=(id,name,group,test,input,timeout=13000)=>({
id:"stress:"+id,name,group,timeout,mode:"stub",expect:expectations[group],
estimate:group==="Хаос"?seconds*1000+700:group==="Утечки"?targetEstimate(id):id==="profile:slow5000"?6000:650,
where:"Стенд в изолированном кадре · "+id,
run:ctx=>admInPreferencesFrame(ctx,test,input,{stress:test!==admPlayGame&&test!==admWheelCheck&&test!==admTourCheck})
});
const items=[
...ADM_STRESS_PROFILES.map(([profile,name])=>make("profile:"+profile,name,"Сбои",admStressFault,{profile},30000)),
...ADM_STRESS_DATA.map(size=>make("data:"+size,"Список из "+size+" фильмов","Тестовые данные",admStressData,{size})),
...[["journey","Фильм: поиск → оценка → удаление"],["longPress","Быстрая оценка долгим нажатием"],["profile","Все разделы профиля"],
["settings","Темы и настройки"],["csv","Импорт CSV"]].map(([scenario,name])=>make("scenario:"+scenario,name,"Сценарии",admStressScenario,{scenario},29000)),
...ADM_GAME_CASES.map(spec=>make("scenario:game:"+spec[0],"Игра: "+spec[1],"Сценарии",admPlayGame,{spec,real:false,list:[]},12000)),
make("scenario:wheel","Колесо: полный цикл","Сценарии",admWheelCheck,{}),
make("scenario:tour","Экскурсия: 12 шагов","Сценарии",admTourCheck,{})
];
for(const [target,name] of [["movie","Карточка фильма"],["rate","Оценка"],["settings","Настройки"],["themes","Выбор тем"],["theme","Смена темы"],["tabs","Вкладки"],
...ADM_GAME_CASES.map(spec=>["game:"+spec[0],spec[1]])]){
items.push(make("leak:"+target,"Утечки: "+name,"Утечки",admStressLeaks,{target},26000));
}
items.push(make("chaos","Хаос · "+seconds+" с","Хаос",admStressChaos,{seconds,seed},seconds*1000+9000));
if(level==="quick")return items.filter(item=>["profile:tm500","data:2000","scenario:journey","leak:movie","chaos"].some(x=>item.id==="stress:"+x));
return items;
}
function admStressPane(body) {
body.innerHTML='<p class="hint">Стенд использует отдельный кадр. Все изменения списка и настроек происходят внутри него.</p>'+
'<div class="adm-bar"><label>Сбой <select id="admStressProfile">'+ADM_STRESS_PROFILES.map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join("")+
'</select></label><label>Фильмов <select id="admStressSize">'+ADM_STRESS_DATA.map(n=>'<option>'+n+'</option>').join("")+
'</select></label><button class="ab" data-stress="preview">Открыть стенд</button><button class="ab" data-stress="profile">Проверить выбранный сбой</button><button class="ab" data-stress="profiles">Прогнать все профили</button>'+
'<button class="ab" data-stress="data">Проверить этот список</button><button class="ab" data-stress="datasets">Прогнать все списки</button></div>'+
'<div class="adm-bar"><label>Seed <input id="admStressSeed" type="number" value="14729" min="0" max="4294967295"></label>'+
'<label>Хаос <select id="admStressDuration"><option>30</option><option>60</option><option>180</option></select> с</label>'+
'<button class="ab" data-stress="run">Прогнать режим</button><button class="ab" data-stress="chaos">Запустить хаос</button>'+
'<button class="ab" data-stress="cancel">Отмена / закрыть стенд</button></div>'+
'<div class="adm-bar" id="admStressDataScreens"><span>Для прогонов списков</span>'+
'<label><input type="checkbox" data-stress-screen="home" checked> Главная</label>'+
'<label><input type="checkbox" data-stress-screen="watchlist" checked> Хочу посмотреть</label>'+
'<label><input type="checkbox" data-stress-screen="watched" checked> Просмотрено</label></div>'+
'<div id="admStressPick"></div><p id="admStressStatus" role="status"></p><div id="admStressFrame"></div><div id="admStressResults"></div>';
const find=sel=>body.querySelector(sel);
const size=find("#admStressSize"),profile=find("#admStressProfile"),seed=find("#admStressSeed"),duration=find("#admStressDuration");
const output=find("#admStressResults"),note=find("#admStressStatus"),preview=find("#admStressFrame"),pick=find("#admStressPick");
const level=admLevel();
duration.value=level==="deep"?"180":"30";
const selections=()=>new Set(admUi.get("stressSelected",[]));
if(level==="pick"){
const selection=selections();
const groups=new Map();
for(const check of admStressChecks()){
if(!groups.has(check.group))groups.set(check.group,[]);
groups.get(check.group).push(check);
}
pick.innerHTML=[...groups].map(([group,checks])=>'<details><summary>'+esc(group)+'</summary>'+
checks.map(x=>'<label style="display:block"><input type="checkbox" data-stress-choice="'+esc(x.id)+'" '+(selection.has(x.id)?"checked":"")+'> '+esc(x.name)+'</label>').join("")+'</details>').join("");
pick.onchange=e=>{
const id=e.target.dataset.stressChoice;
if(!id)return;
const chosen=selections();
e.target.checked?chosen.add(id):chosen.delete(id);
admUi.set("stressSelected",[...chosen]);
};
}
body.onclick=async e=>{
const action=e.target.closest("[data-stress]")?.dataset.stress;
if(!action)return;
if(action==="cancel"){admCancelRun();preview.replaceChildren?.();preview.innerHTML="";note.textContent="Остановлено";return;}
const ctl=admStartRun(),signal=ctl.signal;
preview.innerHTML="";output.innerHTML="";
const options={level,seconds:level==="quick"?30:level==="deep"?180:Number(duration.value),seed:Number(seed.value)>>>0};
if(action==="preview"){
note.textContent="Открываю стенд…";
try {
const html=await admPreferencesSource();
if(signal.aborted)return;
const frame=document.createElement("iframe");
frame.title="Тестовый сайт";frame.style.cssText="width:100%;height:650px;border:1px solid var(--line)";
signal.addEventListener("abort",()=>frame.remove(),{once:true});
frame.onload=()=>{
try {
const w=frame.contentWindow;
w.eval("admStressSetup("+JSON.stringify({size:Number(size.value),profile:profile.value,interactive:true})+")");
note.textContent="Стенд открыт. Сбой можно отключить в самом кадре.";
} catch(err){note.textContent=err.message;frame.remove();}
};
frame.srcdoc=admStressSource(html);preview.append(frame);
}catch(e){if(!signal.aborted)note.textContent=e.message;}
return;
}
let list=admStressChecks(options);
if(action==="profiles")list=admStressChecks().filter(x=>x.group==="Сбои");
else if(action==="profile")list=admStressChecks().filter(x=>x.id==="stress:profile:"+profile.value);
else if(action==="datasets")list=admStressChecks().filter(x=>x.group==="Тестовые данные");
else if(action==="data")list=admStressChecks().filter(x=>x.id==="stress:data:"+size.value);
else if(action==="chaos")list=admStressChecks({...options,level:"deep",seconds:Number(duration.value)}).filter(x=>x.group==="Хаос");
else if(level==="pick"){const selected=selections();list=list.filter(x=>selected.has(x.id));}
if(action==="data"||action==="datasets"){
const screens=[...body.querySelectorAll("[data-stress-screen]:checked")].map(el=>el.dataset.stressScreen);
if(!screens.length){note.textContent="Выберите хотя бы один экран";return;}
list=list.map(check=>({...check,run:ctx=>admInPreferencesFrame(ctx,admStressData,
{size:Number(check.id.split(":").pop()),screens},{stress:true})}));
}
if(!list.length){note.textContent="Выберите хотя бы одну проверку";return;}
try {
const run=await admRunChecks(list,{signal,ctx:{mode:"stub"},onProgress:p=>{if(p.phase==="start")note.textContent=(p.i+1)+" / "+p.n+" · "+p.check.name;}});
if(signal.aborted||!body.isConnected)return;
note.textContent="Готово за "+admSeconds(run.ms);
admR.stress=run.results;
admHealthCommit("stress",run.results,{level,mode:"stub",scope:"stress:"+action,
complete:true,chaosAllowed:(action==="run"&&level==="deep")||(action==="chaos"&&Number(duration.value)===180)});
admResults(output,{title:"Стресс-тест",checks:list,results:run.results,ctx:{mode:"stub"},
onChange:results=>{admR.stress=results;}});
} catch(e){if(!signal.aborted)note.textContent=e.message;}
};
}
/* ADM:stress END */
/* ADM:analysis START */
const ADM_ANALYSIS_PIXEL="adm:analysis:rects";
const ADM_ANALYSIS_BUDGET="adm:analysis:budget";
const ADM_ANALYSIS_IGNORE="adm:analysis:ignore";
const ADM_ANALYSIS_TARGETS="#app, #logoHome, header, nav, .tabs, .tile, .card, .rowcard, .gm-c, dialog, [role=dialog], button, a[href], input, select, [role=button]";
function admAnalysisVisible(el,w) {
return w.appShown(el)&&!el.closest("#adm,dialog:not([open]),[data-adm-monitor]")&&
!["hidden","collapse"].includes(w.getComputedStyle(el).visibility);
}
function admAnalysisAnchor(el,d,scoped=false) {
const escape=d.defaultView.CSS.escape;
if(el.id)return "#"+escape(el.id);
const tag=el.localName;
const ordinal=node=>{
let index=1;
for(let prev=node.previousElementSibling;prev;prev=prev.previousElementSibling)if(prev.localName===node.localName)index++;
return node.localName+":nth-of-type("+index+")";
};
if(!scoped) {
for(const attr of ["data-tid","data-t","data-g","data-pt","data-th","data-act","data-a","data-v","data-gm","data-st","data-tab","name"]) {
const value=el.getAttribute(attr);
if(!value||value.length>60)continue;
const candidate=tag+"["+attr+"="+escape(value)+"]";
if(d.querySelectorAll(candidate).length===1)return candidate;
}
}
const parts=[ordinal(el)];
for(let node=el.parentElement;node&&node!==d.body;node=node.parentElement){
if(node.id){parts.unshift("#"+escape(node.id));return parts.join(" > ");}
parts.unshift(ordinal(node));
}
return "body > "+parts.join(" > ");
}
function admAnalysisCssRules(d,map,sample=true) {
const state=/:((?::)?backdrop|hover|active|focus(?:-visible|-within)?|visited|checked|indeterminate|required|optional|valid|invalid|enabled|disabled|placeholder-shown|target|open|modal|popover-open|user-invalid|user-valid|playing|paused|fullscreen|autofill|read-only|read-write|defined|default|out-of-range|in-range|blank|has-slotted|current|past|future|-webkit-autofill)(?![\w-])/i;
const pseudo=/(::[\w-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter)\b)/gi;
for(const [i,style] of [...d.querySelectorAll("style")].entries()){
if(style.dataset.admUtility||/^(admResCss|admAnalysisCss)$/.test(style.id)||!style.sheet)continue;
const layer=style.id||(i===0?"Основной CSS":"style #"+(i+1));
const walk=(rules,conditions=[])=>{
for(const [slot,rule] of Array.from(rules).entries()){
if(rule.selectorText){
const key=JSON.stringify([layer,slot,...conditions,rule.selectorText,rule.style?.cssText]);
let item=map.get(key);
if(!item){item={layer,selector:rule.selectorText,conditions,state:state.test(rule.selectorText.replace(/"[^"]*"|'[^']*'/g,"")),matched:false,eligible:false};map.set(key,item);}
if(!sample||item.state||item.matched)continue;
const allowed=conditions.every(([kind,test])=>kind==="media"?d.defaultView.matchMedia(test).matches:
kind==="supports"?d.defaultView.CSS.supports(test):false);
if(!allowed)continue;
item.eligible=true;
try {item.matched=!!d.querySelector(rule.selectorText.replace(pseudo,""));}catch(_){item.unsupported=true;}
} else if(rule.cssRules&&!/keyframes/i.test(rule.constructor.name)){
let condition;
if(rule.type===4)condition=["media",rule.conditionText];
else if(rule.type===12)condition=["supports",rule.conditionText];
else if(/container|scope/i.test(rule.constructor.name))condition=["other",rule.conditionText||rule.cssText.split("{")[0]];
walk(rule.cssRules,condition?[...conditions,condition]:conditions);
}
}
};
walk(style.sheet.cssRules);
}
}
function admAnalysisCssReport(css,partial=false) {
const layers=new Map();
for(const item of css.values()){
if(!layers.has(item.layer))layers.set(item.layer,{total:0,matched:0,state:0,conditional:0,missing:[]});
const row=layers.get(item.layer);row.total++;
if(item.state)row.state++;
else if(item.matched)row.matched++;
else if(!item.eligible||item.unsupported)row.conditional++;
else row.missing.push((item.conditions.map(x=>x[1]).join(" / ")||"")+(item.conditions.length?" · ":"")+item.selector);
}
return [...layers].map(([layer,row])=>({id:"css:"+layer,name:layer,group:"Покрытие CSS",where:"<style> · "+layer,
status:!row.matched&&!row.missing.length||partial?"skip":"ok",
expect:"Снимок покрытия пройденных экранов. Для проверки неиспользуемых правил нужны дополнительные состояния.",
value:row.total+" правил · совпало "+row.matched+" ("+Math.round(100*row.matched/row.total)+"%) · без совпадений "+row.missing.length+
" ("+Math.round(100*row.missing.length/row.total)+"%) · зависит от состояния "+row.state+" · условие не проверено "+row.conditional+
(partial?" · матрица неполная":""),
detail:row.missing.join("\n")}));
}
function admAnalysisRects(d,w) {
const scene=d.querySelector("dialog[open]");
const root=d.getElementById(w.eval("VIEWS[tab]"))||d.querySelector("#app");
const header=d.querySelector("header"),nav=d.querySelector(".tabs");
const nodes=[...d.querySelectorAll(ADM_ANALYSIS_TARGETS)].filter(el=>
(scene?.contains(el)||root?.contains(el)||header?.contains(el)||nav?.contains(el)||el.id==="app")&&!el.closest("#adm"));
const priority=el=>el===scene||el===root||el.matches("header,nav,.tabs,#app,.tile")?0:el.id?1:2;
const sampled=[...new Set([scene,root,header,nav,...nodes.sort((a,b)=>priority(a)-priority(b))])].filter(Boolean);
let tiles=0;
return sampled.filter(el=>!el.matches(".tile")||++tiles<=16).slice(0,60).map(el=>{
const r=el.getBoundingClientRect(),yes=admAnalysisVisible(el,w);
return [admAnalysisAnchor(el,d),...([r.x+w.scrollX,r.y+w.scrollY,r.width,r.height].map(Math.round)),+yes];
});
}
function admAnalysisRectDiff(before,after,px) {
const a=new Map(before.map(([key,...r])=>[key,r])),b=new Map(after.map(([key,...r])=>[key,r]));
const out=[];
for(const key of new Set([...a.keys(),...b.keys()])){
const old=a.get(key),now=b.get(key);
if(!old&&now[4]||old&&!old[4]&&now?.[4])out.push({key,why:"Появился"});
else if(!now&&old[4]||now&&!now[4]&&old?.[4])out.push({key,why:"Пропал"});
else if(old?.[4]&&now?.[4]){
const changes=now.slice(0,4).map((value,index)=>value-old[index]);
if(changes.some(n=>Math.abs(n)>px))out.push({key,why:changes.map((n,i)=>Math.abs(n)>px?"xywh"[i]+" "+(n>0?"+":"")+n+" px":"").filter(Boolean).join(" · ")});
}
}
return out;
}
function admAnalysisStrings(d,w,ignored) {
const checks=[
["placeholder",/\b(?:undefined|null|NaN|Infinity)\b|\[object Object\]|\{\{[^}]*\}\}|\$\{[^}]*\}/i,"Служебная строка"],
["negative",/[−-]\s*\d+[.,]?\d*\s*(?:ч|мин|сек|дней)(?=$|[^\p{L}])/u,"Отрицательная длительность"],
["double",/\S {2,}\S/,"Двойной пробел"]
];
const out=[],seen=new Set();
const secret=__adm.log.text;
const add=(el,kind,why,value,attr)=>{
const key=admAnalysisAnchor(el,d,true);
const text=secret(value,120);
const signature=JSON.stringify([kind,key,attr,text]);
if(!seen.has(signature)&&!ignored.has(signature)){seen.add(signature);out.push({key,why,text,attr,signature});}
};
const inspect=(el,value,attr)=>{
const text=value.trim();
if(!text)return;
for(const [code,re,why] of checks)if(re.test(text))add(el,code,why,text,attr);
const r=[...text.matchAll(/(?:★\s*([−-]?\d+(?:[.,]\d+)?)|([−-]?\d+(?:[.,]\d+)?)\s*\/\s*10\b|(?:рейтинг|оценка|TMDB)\s*[:≈]?\s*([−-]?\d+(?:[.,]\d+)?))/gi)];
if(r.some(m=>{const n=Number((m[1]||m[2]||m[3]).replace(",",".").replace("−","-"));return n<0||n>10;}))add(el,"rating","Рейтинг вне 0–10",text,attr);
if(attr==="Текст"&&(el.matches(".yr,.year,[data-year],.tile .ov i,#mv h2 .meta")||
el.matches("#found .body .meta")&&/^(?:Сериал,\s*)?\d{4}(?:,\s*TMDB|$)/u.test(text)||
el.matches("h2,h3")&&/\(\d{4}\)$/.test(text))){
const limit=new Date().getFullYear()+1;
if([...text.matchAll(/\b\d{4}\b/g)].some(m=>+m[0]<1888||+m[0]>limit))add(el,"year","Подозрительный год",text,attr);
}
if(/\b0\s*ч\s*0\s*мин(?=$|[^\p{L}])/u.test(text)){
const tile=el.closest("[data-tid]");
const runtime=tile?w.eval("movies").find(m=>m.tmdb_id===Number(tile.dataset.tid))?.runtime:null;
const mv=el.closest("#mv");
if(runtime>0||Number(mv?.querySelector("#mvBody")?.dataset.runtime)>0)add(el,"duration","Нулевая длительность",text,attr);
}
};
const walker=d.createTreeWalker(d.body,4);
for(let node=walker.nextNode();node;node=walker.nextNode()){
const el=node.parentElement;
if(el&&!el.closest("script,style,noscript,textarea")&&node.nodeValue.trim()&&admAnalysisVisible(el,w))inspect(el,node.nodeValue,"Текст");
}
for(const el of d.querySelectorAll("[aria-label],[title],[alt],[placeholder],button,a[role=button],[role=button],.chip,.chip2")){
if(!admAnalysisVisible(el,w))continue;
for(const attr of ["aria-label","title","alt","placeholder"])if(el.hasAttribute(attr))inspect(el,el.getAttribute(attr),attr);
const name=el.textContent.trim()||el.getAttribute("aria-label")?.trim()||el.getAttribute("title")?.trim()||
el.querySelector("img[alt]")?.alt?.trim()||el.getAttribute("aria-labelledby")?.split(/\s+/).some(id=>d.getElementById(id)?.textContent.trim());
if(el.matches("button,[role=button],.chip,.chip2")&&!name)add(el,"empty","Пустая подпись","","Имя элемента");
}
return out;
}
function admAnalysisData(list,date=today()) {
const rows=[],keys=new Map();
const validPoster=/^(?:\/[\w-]+\.(?:jpe?g|png|webp|avif)|https:\/\/image\.tmdb\.org\/t\/p\/(?:w\d+|original)\/[\w-]+\.(?:jpe?g|png|webp|avif))$/i;
for(const [i,m] of list.entries()){
if(!m||typeof m!=="object"){rows.push({i,issues:["запись пуста"]});continue;}
const issues=[];
if(typeof m.title!=="string"||!m.title.trim())issues.push("нет названия");
if(!Number.isSafeInteger(m.tmdb_id)||m.tmdb_id<=0)issues.push("некорректный tmdb_id");
if(!["movie","tv"].includes(m.media_type))issues.push("неизвестный media_type");
if(!["watched","watchlist"].includes(m.status))issues.push("неизвестный статус");
if(m.my_rating!=null&&(!Number.isInteger(m.my_rating)||m.my_rating<1||m.my_rating>10))issues.push("оценка "+m.my_rating+" вне целых 1–10");
if(m.watched_at!=null){
if(!realCalendarDate(m.watched_at)||m.watched_at<"1900-01-01")issues.push("подозрительная дата просмотра");
else if(m.watched_at>date)issues.push("просмотр в будущем");
}
if(m.created_at!=null){
const day=String(m.created_at).slice(0,10);
if(!realCalendarDate(day)||day<"1900-01-01"||!Number.isFinite(Date.parse(m.created_at)))issues.push("подозрительная дата добавления");
}
if([m.season,m.episode].some(n=>n!=null&&(!Number.isInteger(n)||n<0)))issues.push("некорректный сезон или эпизод");
if(m.episode!=null&&m.season==null)issues.push("эпизод без сезона");
const added=String(m.created_at||"").slice(0,10);
if(m.date_guess&&(m.status!=="watched"||!realCalendarDate(m.watched_at)||
realCalendarDate(added)&&m.watched_at>added))issues.push("проверить признак приблизительной даты");
if(m.poster!=null&&m.poster!==""&&(typeof m.poster!=="string"||!validPoster.test(m.poster)))issues.push("необычный путь постера");
const key=keyOf(m);
if(keys.has(key))issues.push("дубль строки "+(keys.get(key)+1)+" ("+key+")");
else keys.set(key,i);
if(issues.length)rows.push({i,issues,m});
}
return rows;
}
const ADM_BUDGETS=[
["lcp","LCP","мс"],["fcp","FCP","мс"],["cls","CLS",""],["inp","≈INP","мс"],
["html","index.html","Б"],["dom","DOM на Главной","узлов"],["requests","Ресурсы при загрузке","запросов"],
["storage","localStorage","Б"],["home2000","Главная на 2 000 фильмов","мс"]
];
function admAnalysisThemeName(id) {
return SKINS[id]?.n||({auto:"Как в системе",dark:"Тёмная",light:"Светлая"})[id]||id;
}
function admBudgetDefs() {
return [...ADM_BUDGETS,...["auto","dark","light",...Object.keys(SKINS)].map(theme=>["fps:"+theme,"FPS · "+admAnalysisThemeName(theme),"FPS",true])];
}
function admBudgetLimit(n,lower) {
const limit=lower?n*.82:n*1.18;
return Number(Math.max(limit,.001).toPrecision(4));
}
function admBudgetRows(measurements=admR.analysisBudget||{},config=admSafeRead(ADM_ANALYSIS_BUDGET,{})) {
const standards={fcp:[1800,3000],lcp:[2500,4000],cls:[.10,.25],inp:[200,500],home2000:[100,200]};
return admBudgetDefs().map(([id,name,unit,lower=false])=>{
const measured=measurements[id],saved=config[id],n=measured?.value;
const preset=lower?[40,30]:standards[id];
const legacyAuto=saved?.baseline!=null&&saved.limit===admBudgetLimit(saved.baseline,lower);
const usePreset=preset&&(!saved||(!saved.manual&&legacyAuto));
const limit=usePreset?preset[1]:saved?.limit;
const available=Number.isFinite(n)&&Number.isFinite(limit);
const exceeds=available&&(lower?n<limit:n>limit);
const near=available&&(usePreset?(lower?n<preset[0]:n>preset[0]):(lower?n<=limit*1.1:n>=limit*.9));
return {id,name,unit,lower,n,limit,customLimit:usePreset?null:limit,baseline:saved?.baseline,
source:measured?.source,baselineSource:saved?.source,status:!available?"skip":exceeds?"bad":near?"warn":"ok"};
});
}
function admBudgetAsChecks(rows) {
return rows.map(row=>({id:"budget:"+row.id,name:row.name,group:"Бюджеты",status:row.status,where:"Анализ → Бюджеты",
value:(row.n??"—")+" / "+(row.limit??"—")+" "+row.unit,
detail:row.source||"Нет замера",expect:(row.lower?"Минимум ":"Максимум ")+(row.limit??"не задан")+" "+row.unit}));
}
function admBudgetPageData() {
const data={},nav=performance.getEntriesByType("navigation")[0],v=__adm.vit;
const observers=window.PerformanceObserver?.supportedEntryTypes||[];
const add=(id,value,source)=>{if(Number.isFinite(value)&&value>=0)data[id]={value:Number(value.toFixed(3)),source};};
add("lcp",v.lcp,"Текущая вкладка");
add("fcp",v.fcp??performance.getEntriesByName("first-contentful-paint")[0]?.startTime,"Текущая вкладка");
if(nav?.loadEventEnd&&observers.includes("layout-shift"))add("cls",v.cls,"Текущая вкладка");
if(v.inp)add("inp",v.inp,"Текущая вкладка,после взаимодействия");
add("html",__adm.log.htmlBytes,"Размер файла сборки");
if(__adm.startup){
const {count,cache}=__adm.startup;
if(!cache)add("requests",count,"Начальная загрузка,локальный кэш не обнаружен");
else data.requests={source:"Начальная загрузка из кэша · измерено "+count+" ресурсов · нужен свежий запуск"};
}
let bytes=0;
for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i);
if(key.startsWith("adm:"))continue;
bytes+=(key.length+(localStorage.getItem(key)||"").length)*2;
}
add("storage",bytes,"Данные сайта в localStorage без журнала и отчётов админки");
return data;
}
async function admBudgetFps(w,signal) {
return new Promise((resolve,reject)=>{
let first,until,raf=0,frames=0;
const clean=()=>{clearTimeout(until);w.cancelAnimationFrame(raf);signal?.removeEventListener("abort",abort);};
const abort=()=>{clean();reject(admSkip("Замер FPS отменён"));};
const sample=now=>{
if(first==null)first=now;
else frames++;
if(now-first>=900){clean();resolve(Math.round(frames*1000/(now-first)));return;}
raf=w.requestAnimationFrame(sample);
};
if(signal?.aborted)return abort();
signal?.addEventListener("abort",abort,{once:true});
until=setTimeout(()=>{clean();reject(admSkip("Браузер не выдал кадры для замера FPS"));},3500);
raf=w.requestAnimationFrame(sample);
});
}
const ADM_KB_INTERACTIVE="a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex],[contenteditable=true],[role=button]";
function admKbScope(d) {
return d.defaultView.eval("appFocusStack.map(item=>item.element).filter(element=>element.isConnected&&!element.hidden&&!element.classList.contains('pg')&&(element.tagName!=='DIALOG'||element.open)).slice(-1)[0]")||
[...d.querySelectorAll("dialog[open]")].slice(-1)[0]||null;
}
function admKbOrder(d,w) {
const modal=admKbScope(d);
return [...(modal||d).querySelectorAll(ADM_KB_INTERACTIVE)].filter(el=>el.tabIndex>=0&&!el.matches(":disabled")&&
w.appShown(el)&&admAnalysisVisible(el,w)).sort((a,b)=>
(a.tabIndex||32768)-(b.tabIndex||32768));
}
function admKbFocus(d,w) {
const elements=admKbOrder(d,w),noRing=[],unfocusable=[],jumps=[];
const off=[...(admKbScope(d)||d).querySelectorAll("[role=button],[role=link],[onclick]")].filter(el=>el.tabIndex<0&&
!el.matches("button,a[href],input,select,textarea,:disabled")&&w.appShown(el)&&admAnalysisVisible(el,w));
const before=d.activeElement,root=d.documentElement;
const wasKeyboard=root.hasAttribute("data-kadry-keyboard");
root.dataset.kadryKeyboard="";
let last;
const isColor=value=>!!value&&!/transparent|rgba\([^)]*,\s*0\s*\)$/i.test(value);
try {for(const el of elements){
el.focus({preventScroll:true});
if(d.activeElement!==el){unfocusable.push(el);continue;}
// An inactive iframe can update activeElement without firing focusin or matching :focus.
// Apply the same marker used by keyboard navigation and measure the actual site CSS.
const marked=el.hasAttribute("data-kadry-focused");
if(!marked)el.setAttribute("data-kadry-focused","");
try {
const style=w.getComputedStyle(el);
if(!(Number.parseFloat(style.outlineWidth)>0&&style.outlineStyle!=="none"&&isColor(style.outlineColor))&&
(style.boxShadow==="none"||!isColor(style.boxShadow)))noRing.push(el);
} finally {
if(!marked)el.removeAttribute("data-kadry-focused");
}
const r=el.getBoundingClientRect();
// Moving from the content to the fixed navigation is a change of region.
const sameRegion=el.closest("nav")===last?.el.closest("nav");
if(last&&sameRegion&&last.y-r.y>120&&Math.abs(last.x-r.x)>25&&!el.closest(".tile")&&!last.el.closest(".tile"))jumps.push(el);
last={x:r.x,y:r.y,el};
}
} finally {
if(before===d.body)d.activeElement?.blur();
else before?.focus?.({preventScroll:true});
if(!wasKeyboard)root.removeAttribute("data-kadry-keyboard");
}
const positives=elements.filter(el=>el.tabIndex>0);
const summary="Tab:"+elements.length+" · без видимого фокуса "+noRing.length+" · вне порядка "+(unfocusable.length+off.length)+
" · tabindex > 0:"+positives.length+" · обратные переходы "+jumps.length;
const issues=[...noRing.map(el=>["Фокус",el]),...unfocusable.concat(off).map(el=>["Вне порядка",el]),
...positives.map(el=>["tabindex",el]),...jumps.map(el=>["Порядок",el])];
return {status:!elements.length?"skip":noRing.length||unfocusable.length||off.length||positives.length?"bad":jumps.length?"warn":"ok",
value:summary,detail:issues.slice(0,25).map(([label,el])=>label+" "+admAnalysisAnchor(el,d)).join("\n"),
first:issues.length?admAnalysisAnchor(issues[0][1],d):null};
}
function admKbKey(w,el,key,extra={}) {
const codes={" ":"Space",k:"KeyK","/":"Slash"};
const event=new w.KeyboardEvent("keydown",{key,code:codes[key]||key,bubbles:true,cancelable:true,...extra});
el.dispatchEvent(event);
return event;
}
async function admKbControls({kind}) {
const data=admStressSetup({size:18}),w=window,d=document;
go("home");
if(kind==="keys"){
const errors=[];
for(const [key,options] of [["/",{}],["k",{ctrlKey:true}]]){
go("home");$("#logoHome").focus();
const event=admKbKey(w,d.activeElement,key,options);
await admSleep(45);
if(!event.defaultPrevented||tab!=="search"||d.activeElement.id!=="q")errors.push(key+" не открыл поиск и не перевёл фокус");
go("profile");$("#pfEdit")?.focus();
const field=d.createElement("input");d.body.append(field);field.focus();
const typing=admKbKey(w,field,key,options);
await admSleep(45);
if(typing.defaultPrevented||tab!=="profile")errors.push(key+" сработал при вводе текста");
field.remove();
}
go("search");
$("#q").value="как";SG.input=$("#q");SG.ctx="search";
sgRender([],[{title:"Тест",id:7,media_type:"movie"}],"как",false);
admKbKey(w,$("#q"),"Escape");
if(!SG.el.hidden||tab!=="search")errors.push("Esc не закрыл подсказки поиска");
return {status:errors.length?"bad":"ok",value:"Проверены /,Ctrl+K,Escape и поля ввода",detail:errors.join("\n")};
}
if(kind==="buttons"){
const errors=[];
for(const key of ["Enter"," "]){
let activated=0;
const control=$("#logoHome");
go("profile");
control.focus();
const event=admKbKey(w,control,key);
if(!event.defaultPrevented||tab!=="home")errors.push("Логотип:"+key+" не активирует пользовательский обработчик");
const native=d.createElement("button");native.type="button";native.onclick=()=>activated++;
d.body.append(native);native.focus();
const press=admKbKey(w,native,key);
const up=new KeyboardEvent("keyup",{key,bubbles:true,cancelable:true});native.dispatchEvent(up);
if(!press.defaultPrevented&&!up.defaultPrevented&&d.activeElement===native)native.click();
native.remove();
if(activated!==1)errors.push("Нативная кнопка:"+key+" не активирует один клик");
}
return {status:errors.length?"bad":"ok",value:"Enter и Space · обработчик логотипа,модель активации кнопки",detail:errors.join("\n")};
}
const modals={
mv:[()=>openMovie(data.ticket),"#logoHome"],
dlg:[()=>{rateDialog("Клавиатурная проверка",7,"",today());},"#logoHome"],
set:[()=>setOpen(),"#logoHome"],
thm:[()=>thOpen(),"#logoHome"],
games:[()=>gmOpen(),"#gmBtn"],
wheel:[()=>{go("watchlist");return whOpen();},"#wheelBtn"],
tour:[()=>{isGuest=true;return tourStart();},"#logoHome"]
};
const [open,selector]=modals[kind];
if(kind==="wheel")go("watchlist");
const opener=$(selector);
opener?.focus({preventScroll:true});
await open();
const modal=$("#"+kind);
const isOpen=()=>modal&&(modal.tagName==="DIALOG"?modal.open:!modal.hidden);
if(!isOpen())throw admSkip("Окно не открылось");
const errors=[];
const inside=()=>modal.contains(d.activeElement);
const native=modal.tagName==="DIALOG";
if(!inside())errors.push("Открытие не перевело фокус в окно");
const all=admKbOrder(d,w),inner=all.filter(el=>modal.contains(el));
if(!inner.length)errors.push("В окне нет доступных для Tab элементов");
if(inner.length)for(const back of [false,true]){
const start=inner[back?0:inner.length-1];
start.focus({preventScroll:true});
const event=admKbKey(w,start,"Tab",{shiftKey:back});
if(!event.defaultPrevented&&d.activeElement===start){
const order=native?inner:all;
const index=order.indexOf(start);
order[(index+(back?-1:1)+order.length)%order.length]?.focus({preventScroll:true});
}
if(!inside())errors.push(back?"Shift+Tab вышел из окна":"Tab вышел из окна");
}
const escEvent=admKbKey(w,d.activeElement||d.body,"Escape");
if(native&&isOpen()&&!escEvent.defaultPrevented&&modal.dispatchEvent(new Event("cancel",{cancelable:true})))modal.close();
await admSleep(50);
if(isOpen())errors.push("Escape не закрыл окно");
if(d.activeElement!==opener)errors.push("Фокус не вернулся на кнопку открытия");
admStressClose();
return {status:errors.length?"bad":"ok",value:inner.length+" элементов Tab · проверены обе границы,Escape и возврат",
detail:errors.join("\n")+(native?"\nНативное действие Escape моделируется событием cancel.":"")};
}
function admAnalysisRow(id,name,group,result,where="Анализ") {
return {id,name,group,status:result.status,value:result.value,detail:result.detail||"",where,ms:result.ms||0};
}
function admAnalysisPair(job,mode) {
return [mode,job.dev,job.theme,job.screen].join(":");
}
function admAnalysisLabel(job) {
return ADM_SCREENS.find(item=>item[0]===job.screen)[1]+" · "+admAnalysisThemeName(job.theme)+" · "+(job.dev==="phone"?"390 px":"ПК");
}
function admAnalysisSave(key,value) {
try {localStorage.setItem(key,JSON.stringify(value));}
catch(e){throw Error("Не удалось сохранить:"+e.message);}
}
function admAnalysisShowBudget(holder,notice,onChange) {
const config=admSafeRead(ADM_ANALYSIS_BUDGET,{});
const rows=admBudgetRows(admR.analysisBudget,config);
holder.innerHTML='<div class="adm-bar"><button class="ab" data-budget="save">Сохранить пороги</button>'+
'<button class="ab" data-budget="calibrate">Взять замеры + запас 18%</button></div>'+
'<table class="adm-analysis-table"><thead><tr><th>Метрика</th><th>Замер</th><th>Порог</th><th>Источник / исходный замер</th></tr></thead><tbody>'+
rows.map(({id,name,unit,lower,n,limit,customLimit,status,source,baseline,baselineSource})=>
'<tr><td>'+esc(name)+'</td><td class="'+status+'">'+admMark(status)+' '+(n??"—")+' '+unit+'</td>'+
'<td><label>'+(lower?"от ":"до ")+'<input aria-label="Порог '+esc(name)+'" type="number" min="0" step="any" data-limit="'+id+'" placeholder="'+(limit??"")+'" value="'+(customLimit??"")+'"></label></td>'+
'<td>'+esc(source||"Ожидает замера")+(baseline==null?"":" · исходный "+baseline+" "+unit+" ("+esc(baselineSource||"")+")")+'</td></tr>').join("")+
'</tbody></table>';
holder.onclick=e=>{
const action=e.target.closest("[data-budget]")?.dataset.budget;
if(!action)return;
try {
if(action==="calibrate"){
const data=admR.analysisBudget||{};
for(const [id,,,lower] of admBudgetDefs()){
if(Number.isFinite(data[id]?.value))config[id]={limit:admBudgetLimit(data[id].value,lower),baseline:data[id].value,source:data[id].source,manual:true};
}
} else for(const field of holder.querySelectorAll("[data-limit]")){
if(field.value==="")delete config[field.dataset.limit];
else if(field.checkValidity())config[field.dataset.limit]={...config[field.dataset.limit],limit:field.valueAsNumber,manual:true};
else {field.reportValidity();return;}
}
admAnalysisSave(ADM_ANALYSIS_BUDGET,config);
admAnalysisShowBudget(holder,notice,onChange);
onChange();
notice.textContent="Пороги сохранены";
} catch(e){notice.textContent=e.message;}
};
}
async function admAnalysisBudgetRun(ctx,themes,onProgress) {
const data=admBudgetPageData(),failures=[];
const measure=async(id,run,timeout=15000)=>{
const result=await admRunOne({id:"measure:"+id,name:id,timeout,run},ctx);
if(ctx.signal?.aborted)return;
if(result.status==="ok"&&Number.isFinite(Number(result.value)))data[id]={value:Number(result.value),source:result.detail};
else failures.push(result);
};
await measure("home2000",async task=>{
const result=await admInPreferencesFrame(task,admStressData,{size:2000,screens:["home"]},{stress:true});
return {status:result.status,value:JSON.parse(result.detail).home,detail:"Стенд · 2 000 фильмов"};
});
let frame;
const surface=document.createElement("div");
surface.className="adm-fr";
surface.style.cssText="position:fixed;right:14px;bottom:14px;width:min(460px,40vw);z-index:2147483000;pointer-events:none";
surface.setAttribute("aria-hidden","true");
document.body.append(surface);
try {
frame=await admLoadLayout("desktop",ctx,surface);
frame.frame.tabIndex=-1;
if(ctx.mode==="stub")frame.w.localStorage.setItem("bg","1");
const source=ctx.mode==="stub"?"Стенд 1280×800":"Сайт 1280×800";
for(const [i,theme] of themes.entries()){
if(ctx.signal.aborted)break;
const id="fps:"+theme;
onProgress(i+1,themes.length,admAnalysisThemeName(theme));
await measure(id,async task=>{
await admLayoutGo(frame,{screen:"home",theme},task);
if(!data.dom)data.dom={value:frame.d.querySelectorAll("#app *").length,source:source+" · "+admAnalysisThemeName(theme)};
const fps=await admBudgetFps(frame.w,task.signal);
return {value:fps,detail:source+" · Главная"};
},10500);
}
} catch(e) {
failures.push(admAnalysisRow("measure:frame","Кадр для замеров","Бюджеты",{status:e instanceof AdmSkip?"skip":"bad",value:e.message}));
} finally {frame?.close();surface.remove();}
return {data,failures};
}
function admAnalysisChecks() {
return [{
id:"analysis:data",name:"Аномалии текущего списка",group:"Анализ данных",where:"movies,keyOf(),watched_at,date_guess",
run:()=>{
if(!userId&&!isGuest)return {status:"skip",value:"Откройте свой список или гостевой режим"};
const rows=admAnalysisData(movies);
return {status:rows.length?"bad":"ok",value:rows.length+" проблемных записей из "+movies.length,
detail:rows.slice(0,20).map(row=>"Строка "+(row.i+1)+" · "+row.issues.join(",")).join("\n")};
}
}];
}
function admAnalysisPane(body) {
const level=admLevel();
const themes=["auto","dark","light",...Object.keys(SKINS)];
const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
body.innerHTML='<style id="admAnalysisCss">.adm-analysis-table{border-collapse:collapse;width:100%;text-align:left}.adm-analysis-table th,.adm-analysis-table td{padding:6px;border-bottom:1px solid var(--line)}.adm-analysis-table input{width:8rem}.adm-analysis-lines{white-space:pre-wrap;overflow-wrap:anywhere}</style>'+
'<div class="adm-bar"><label>Источник кадров <select data-analysis-mode><option value="stub">Заглушки</option><option value="real">Текущий сайт</option></select></label>'+
'<label>Экран <select data-analysis-screen>'+option("","Все по режиму")+ADM_SCREENS.map(([id,name])=>option(id,name)).join("")+'</select></label>'+
'<label>Тема <select data-analysis-theme>'+option("","Все по режиму")+themes.map(id=>option(id,admAnalysisThemeName(id))).join("")+'</select></label>'+
'<label><input type="checkbox" data-analysis-phone> + телефон для экранов</label>'+
'<label>Допуск <input type="number" min="0" max="200" step="1" data-analysis-px style="width:5rem"> px</label></div>'+
'<div class="adm-bar"><button class="ab" data-analysis="css">Покрытие CSS</button><button class="ab" data-analysis="rect">Раскладка</button>'+
'<button class="ab" data-analysis="strings">Мусорные строки</button><button class="ab" data-analysis="focus">Клавиатура и фокус</button>'+
'<button class="ab" data-analysis="budget">Замерить бюджеты</button><button class="ab" data-analysis="data">Аномалии списка</button>'+
'<button class="ab" data-analysis="stop">Отмена</button></div>'+
'<p class="hint" role="status" data-analysis-status></p><div data-analysis-results></div><div data-analysis-preview></div>'+
'<details data-analysis-budgets><summary>Таблица бюджетов</summary><div data-analysis-budget-table></div></details>'+
'<details><summary>Исключения сканера строк</summary><div data-analysis-ignores></div></details>';
const find=selector=>body.querySelector(selector);
const mode=find("[data-analysis-mode]"),screen=find("[data-analysis-screen]"),theme=find("[data-analysis-theme]"),phone=find("[data-analysis-phone]"),
tolerance=find("[data-analysis-px]"),note=find("[data-analysis-status]"),output=find("[data-analysis-results]"),
preview=find("[data-analysis-preview]"),budgets=find("[data-analysis-budgets]"),budgetTable=find("[data-analysis-budget-table]"),
ignores=find("[data-analysis-ignores]");
mode.value=admUi.get("analysisMode","stub");
phone.checked=admUi.get("phone",false);
tolerance.value=admUi.get("analysisPx",4);
mode.onchange=()=>admUi.set("analysisMode",mode.value);
phone.onchange=()=>admUi.set("phone",phone.checked);
tolerance.onchange=()=>{if(tolerance.checkValidity()&&tolerance.value!=="")admUi.set("analysisPx",tolerance.valueAsNumber);};
const px=()=>tolerance.value!==""&&tolerance.checkValidity()?tolerance.valueAsNumber:4;
const currentThemes=()=>theme.value?[theme.value]:themes;
const jobsFor=keyboard=>{
if(level==="pick"&&!theme.value&&!screen.value)throw Error("В выборочном режиме укажите экран или тему");
const screens=screen.value?[screen.value]:level==="quick"?["home","watchlist","profile"]:ADM_SCREENS.map(row=>row[0]);
return(phone.checked&&!keyboard?["desktop","phone"]:["desktop"]).flatMap(dev=>currentThemes().flatMap(theme=>screens.map(screen=>({screen,theme,dev}))));
};
let activeAction="",budgetFailures=[];
const storeRows=(rows,render=true)=>{
const mapped=rows.map(row=>({...row,mode:row.mode||mode.value}));
const groups=new Set(mapped.map(row=>row.group));
const prior=(admR.analysis?.rows||[]).filter(row=>!groups.has(row.group));
admR.analysis={...admR.analysis,rows:[...prior,...mapped]};
if(render)admResults(output,{title:"Анализ",results:mapped,ctx:{mode:mode.value}});
};
const syncBudget=()=>storeRows([...admBudgetAsChecks(admBudgetRows()),...budgetFailures],activeAction==="budget");
const drawIgnore=()=>{
const values=admSafeRead(ADM_ANALYSIS_IGNORE,[]);
ignores.innerHTML=values.length?values.map((text,index)=>'<div class="adm-row"><span>'+esc(JSON.parse(text).join(" · "))+
'</span><button class="ab" data-analysis-unignore="'+index+'">Вернуть в проверку</button></div>').join(""):'<p class="hint">Исключений пока нет.</p>';
};
drawIgnore();admAnalysisShowBudget(budgetTable,note,syncBudget);
let findings=[],rects=new Map(),lastRun=null;
const show=async(item,key)=>{
const ctl=admStartRun(),ctx={mode:item.mode,signal:ctl.signal};
preview.innerHTML='<p class="hint">Открываю '+esc(admAnalysisLabel(item.job))+'…</p><div class="adm-fr"></div>';
let frame;
try {
frame=await admLoadLayout(item.job.dev,ctx,preview.querySelector(".adm-fr"));
await admLayoutGo(frame,item.job,ctx);
if(ctl.signal.aborted)return;
const selected=key&&frame.d.querySelector(key);
if(selected&&admAnalysisVisible(selected,frame.w)){
selected.style.setProperty("outline","3px solid #ff5d61","important");
selected.style.setProperty("outline-offset","3px","important");
selected.scrollIntoView({block:"center"});
}
preview.firstElementChild.textContent=admAnalysisLabel(item.job)+(key&&!selected?" · элемент сейчас отсутствует":"");
preview.scrollIntoView({block:"nearest"});
} catch(e) {frame?.close();if(!ctl.signal.aborted)preview.firstElementChild.textContent=e.message;}
};
const addTools=html=>{
const section=document.createElement("section");section.innerHTML=html;output.append(section);
};
const previewButton=(index,text="Показать")=>'<button class="ab" data-analysis-show="'+index+'">'+text+'</button>';
const drawScan=(pairs,nSkipped)=>{
findings=[];
const rows=pairs.map(item=>{
const hits=item.result;
for(const hit of hits)findings.push({...item,...hit});
return admAnalysisRow("strings:"+admAnalysisPair(item.job,item.mode),admAnalysisLabel(item.job),"Мусорные строки",
{status:hits.length?"warn":"ok",value:hits.length+" совпадений",detail:hits.slice(0,10).map(hit=>hit.why+" · "+hit.key).join("\n")});
});
storeRows([...rows,...nSkipped]);
if(hitsForDisplay().length)addTools('<details open><summary>Совпадения · '+findings.length+'</summary>'+
hitsForDisplay().map(({job,key,why,text,attr},i)=>'<div class="adm-row"><span>'+esc(admAnalysisLabel(job)+" · "+key+" · "+attr+" · "+why+" · "+text)+'</span><span>'+
previewButton(i)+' <button class="ab" data-analysis-ignore="'+i+'">Так и должно быть</button></span></div>').join("")+
(findings.length>250?'<p class="hint">Первые 250. Для оставшихся сузьте экран или тему.</p>':"")+'</details>');
};
const hitsForDisplay=()=>findings.slice(0,250);
const drawRects=(pairs,skipped)=>{
findings=[];
const saved=admSafeRead(ADM_ANALYSIS_PIXEL,{});
const rows=pairs.map(({job,mode,result})=>{
const id=admAnalysisPair(job,mode),old=saved[id],changes=old?admAnalysisRectDiff(old.rows,result,px()):[];
findings.push({job,mode});
const index=findings.length-1;
const detail=changes.map(change=>admAnalysisAnchorNote(change)).join("\n");
const row=admAnalysisRow("rect:"+id,admAnalysisLabel(job),"Раскладка",
{status:!old?"skip":changes.length?"warn":"ok",value:!old?"Эталон не принят · элементов "+result.length:
changes.length+" изменений · допуск "+px()+" px · эталон "+old.build,detail});
return {id,row,changes,index};
});
storeRows([...rows.map(x=>x.row),...skipped]);
if(pairs.length)addTools('<div class="adm-bar"><button class="ab" data-analysis-accept="all">Принять все замеры как эталон</button></div>'+
rows.map(({id,row,changes,index})=>'<details><summary>'+esc(row.name)+" · "+esc(row.value)+'</summary><div class="adm-bar">'+
previewButton(index,"Показать этот экран")+'<button class="ab" data-analysis-accept="'+esc(id)+'">Принять как эталон</button></div>'+
changes.map(change=>{
findings.push({...pairs[index],key:change.key});
return '<div class="adm-row"><span>'+esc(admAnalysisAnchorNote(change))+'</span>'+previewButton(findings.length-1)+'</div>';
}).join("")+'</details>').join(""));
};
const admAnalysisAnchorNote=({key,why})=>key+" · "+why;
const drawCss=(css,skipped)=>{
const rows=admAnalysisCssReport(css,skipped.length>0);
storeRows([...rows,...skipped]);
addTools('<p class="hint">Покрытие зависит от пройденных экранов, тем и состояния интерфейса. Объединение слоёв требует отдельной проверки по скриншотам.</p>'+
rows.filter(row=>row.detail).map(row=>'<details><summary>'+esc(row.name)+' · селекторы без совпадений</summary><pre class="adm-analysis-lines">'+esc(row.detail)+'</pre></details>').join(""));
};
const drawData=async signal=>{
if(!userId&&!isGuest){storeRows([admAnalysisRow("analysis:data","Список фильмов","Анализ данных",{status:"skip",value:"Войдите для проверки списка"})]);return;}
const rows=admAnalysisData(movies);
if(signal.aborted)return;
storeRows([admAnalysisRow("analysis:data","Список фильмов","Анализ данных",
{status:rows.length?"bad":"ok",value:rows.length+" проблемных записей из "+movies.length,detail:rows.slice(0,20).map(row=>"Строка "+(row.i+1)+" · "+row.issues.join(", ")).join("\n")})]);
findings=rows;
addTools(rows.map(({m,i,issues},index)=>{
const open=Number.isSafeInteger(m?.tmdb_id)&&m.tmdb_id>0;
return '<div class="adm-row"><span>'+esc("Строка "+(i+1)+" · "+(m?.title||"Без названия")+" · "+issues.join(", "))+'</span><span>'+
(open?'<button class="ab" data-analysis-movie="'+index+'">Открыть фильм</button> ':'')+
'<button class="ab" data-analysis-copy="'+index+'">Скопировать для ИИ</button></span></div>';
}).join(""));
};
const runMatrix=async(action,ctx)=>{
const pairs=[],css=new Map();
const ignored=new Set(admSafeRead(ADM_ANALYSIS_IGNORE,[]));
if(action==="css")admAnalysisCssRules(document,css,false);
const jobs=jobsFor(action==="focus").map(job=>({
id:"analysis:"+action+":"+admAnalysisPair(job,ctx.mode),name:admAnalysisLabel(job),group:"Анализ экранов",layout:job,timeout:21000,
where:"Экран "+job.screen+" · "+job.theme,
run:async local=>{
const frame=await local.frameFor(job.dev);
await admLayoutGo(frame,job,local);
frame.w.scrollTo(0,0);
let result;
if(action==="css")admAnalysisCssRules(frame.d,css);
else if(action==="rect")result=admAnalysisRects(frame.d,frame.w);
else if(action==="strings")result=admAnalysisStrings(frame.d,frame.w,ignored);
else result=admKbFocus(frame.d,frame.w);
pairs.push({job,mode:ctx.mode,result});
return action==="focus"?result:"Экран измерен";
}
}));
let count=0;
const run=await admRunChecks(jobs,{signal:ctx.signal,ctx,onProgress:p=>{
if(p.phase==="done")note.textContent=(++count)+" / "+jobs.length+" · "+p.res.name;
}});
if(ctx.signal.aborted)return;
const sequence=new Map(jobs.map((check,i)=>[admAnalysisPair(check.layout,ctx.mode),i]));
pairs.sort((a,b)=>sequence.get(admAnalysisPair(a.job,a.mode))-sequence.get(admAnalysisPair(b.job,b.mode)));
const skipped=run.results.filter(row=>row.status==="skip"||row.status==="bad"&&action!=="focus");
if(action==="css")drawCss(css,skipped);
if(action==="strings"){lastRun={pairs,skipped};drawScan(pairs,skipped);}
if(action==="rect"){
rects=new Map(pairs.map(item=>[admAnalysisPair(item.job,item.mode),item]));
lastRun={pairs,skipped};drawRects(pairs,skipped);
}
if(action==="focus"){
const names={mv:"Фильм",dlg:"Оценка",set:"Настройки",thm:"Темы",games:"Игры",wheel:"Колесо",tour:"Экскурсия",keys:"Горячие клавиши",buttons:"Enter и Space"};
const extras=Object.entries(names).map(([kind,name])=>({
id:"analysis:keyboard:"+kind,name,group:"Клавиатура",mode:"stub",where:"Фокус и клавиши · "+kind,timeout:9500,
run:local=>admInPreferencesFrame(local,admKbControls,{kind},{stress:true})
}));
const other=await admRunChecks(extras,{signal:ctx.signal,ctx:{mode:"stub"},onProgress:p=>{
if(p.phase==="start")note.textContent="Клавиатура · "+p.check.name;
}});
if(!ctx.signal.aborted){
storeRows([...run.results,...other.results]);
findings=pairs.filter(item=>item.result.first).map(item=>({...item,key:item.result.first}));
addTools('<p class="hint">Tab и действия браузера в окнах моделируются. Реальные обработчики сайта получают события.</p>'+
findings.map(({job},i)=>'<div class="adm-row"><span>'+esc(admAnalysisLabel(job))+'</span>'+previewButton(i)+'</div>').join(""));
}
}
};
body.onclick=async e=>{
const button=e.target.closest("button");
if(!button)return;
const action=button.dataset.analysis;
const showIndex=button.dataset.analysisShow;
if(showIndex!==undefined){const item=findings[+showIndex];if(item)await show(item,item.key);return;}
try {
if(button.dataset.analysisAccept!==undefined){
const saved=admSafeRead(ADM_ANALYSIS_PIXEL,{});
const selected=button.dataset.analysisAccept==="all"?[...rects]:[[button.dataset.analysisAccept,rects.get(button.dataset.analysisAccept)]];
for(const [id,item] of selected)if(item)saved[id]={build:__adm.log.build,rows:item.result};
admAnalysisSave(ADM_ANALYSIS_PIXEL,saved);
drawRects(lastRun.pairs,lastRun.skipped);
note.textContent="Эталон сохранён";
return;
}
if(button.dataset.analysisIgnore!==undefined){
const item=findings[+button.dataset.analysisIgnore];
const saved=new Set(admSafeRead(ADM_ANALYSIS_IGNORE,[]));saved.add(item.signature);admAnalysisSave(ADM_ANALYSIS_IGNORE,[...saved]);
lastRun.pairs.forEach(pair=>pair.result=pair.result.filter(hit=>hit.signature!==item.signature));
drawScan(lastRun.pairs,lastRun.skipped);drawIgnore();return;
}
if(button.dataset.analysisUnignore!==undefined){
const saved=admSafeRead(ADM_ANALYSIS_IGNORE,[]);saved.splice(+button.dataset.analysisUnignore,1);admAnalysisSave(ADM_ANALYSIS_IGNORE,saved);
drawIgnore();note.textContent="Исключение снято. Повторите прогон.";return;
}
if(button.dataset.analysisCopy!==undefined){
const item=findings[+button.dataset.analysisCopy];
const prompt="Поиск кадров · аудит данных\nСтрока "+(item.i+1)+" · "+(item.m?.title||"Без названия")+"\n"+
item.issues.join("\n")+"\nПроверь источник полей в index.html, включая импорт и редактирование фильма.";
note.textContent=await admCopy(__adm.log.text(prompt,2500))?"Запрос скопирован":"Не удалось скопировать запрос";
return;
}
if(button.dataset.analysisMovie!==undefined){
const item=findings[+button.dataset.analysisMovie];admClose();
await openMovie(item.m.tmdb_id,item.m.media_type==="tv"?"tv":"movie");return;
}
if(action==="stop"){admCancelRun();preview.innerHTML="";note.textContent="Остановлено";return;}
if(!action)return;
activeAction=action;
const controller=admStartRun(),ctx={mode:mode.value,signal:controller.signal};
findings=[];output.innerHTML="";preview.innerHTML="";note.textContent="Проверяю…";
if(action==="data")await drawData(ctx.signal);
else if(action==="budget"){
const result=await admAnalysisBudgetRun(ctx,currentThemes(),(i,n,name)=>{note.textContent=i+" / "+n+" · FPS · "+name;});
if(ctx.signal.aborted)return;
const config=admSafeRead(ADM_ANALYSIS_BUDGET,{});
for(const [id,,,lower] of admBudgetDefs()){
const item=result.data[id];
if(Number.isFinite(item?.value)&&!config[id])config[id]={limit:admBudgetLimit(item.value,lower),baseline:item.value,source:item.source};
}
admR.analysisBudget=result.data;
admAnalysisSave(ADM_ANALYSIS_BUDGET,config);
budgetFailures=result.failures.map(row=>({...row,group:"Бюджеты"}));
syncBudget();
budgets.open=true;
admAnalysisShowBudget(budgetTable,note,syncBudget);
} else await runMatrix(action,ctx);
if(!ctx.signal.aborted){
const rows=output._admSt?.results||[];
if(action==="budget")admHealthCommit("budget",rows,{level,mode:ctx.mode,complete:currentThemes().length===admThemeIds().length});
else if(rows.length)admHealthCommit("analysis",rows,{level,mode:ctx.mode,scope:"analysis:"+action});
note.textContent="Готово";
}
} catch(err) {if(body.isConnected)note.textContent=err.message;}
};
}
/* ADM:analysis END */
/* ADM:themes START */
const ADM_THEME_SCENES=[
...ADM_SCREENS.filter(([id])=>id!=="movie").map(([id,label])=>[id,id==="profile"?"Профиль · обзор":label]),
["daily","Фильм дня"],["profile-stats","Профиль · статистика"],["profile-friends","Профиль · друзья"],
["profile-ach","Профиль · достижения"],["profile-map","Профиль · карта"],
["movie","Окно фильма"],["rating","Оценка"],["settings","Настройки"],["picker","Выбор темы"]
];
const ADM_THEME_QUICK=["home","watchlist","profile"];
const ADM_THEME_PAIRS=["Основной текст","Серый на фоне","Серый на карточке","Акцент на фоне","Акцент на карточке",
"Кнопка акцента","Оценка","Подпись года","Ссылка","Поле ввода","Плейсхолдер","Игровая кнопка","Фильм дня"];
function admThemeIds() {return ["auto","dark","light",...Object.keys(SKINS)];}
function admThemeSceneName(id) {return ADM_THEME_SCENES.find(row=>row[0]===id)?.[1]||id;}
function admThemeRows(level,phone,themes=admThemeIds(),scenes=level==="quick"?ADM_THEME_QUICK:ADM_THEME_SCENES.map(([id])=>id)) {
return(phone&&level!=="quick"?["desktop","phone"]:["desktop"]).flatMap(dev=>themes.flatMap(theme=>
scenes.map(screen=>admLayoutCheck(screen,theme,dev,true,true))));
}
function admThemeAuditRegistry(skins,th,head,picker,css) {
const notes=[],expected=Object.keys(skins);
for(const [label,values] of [["TH",Object.keys(th)],["_k",Object.keys(head)],["Выбор тем",picker],["v10th",css]]){
const extra=values.filter(key=>!expected.includes(key));
const missing=expected.filter(key=>!values.includes(key));
if(missing.length||extra.length||new Set(values).size!==values.length)
notes.push(label+" · отсутствуют "+(missing.join(", ")||"—")+" · лишние "+(extra.join(", ")||"—")+" · повторов "+(values.length-new Set(values).size));
}
for(const key of expected){
const skin=skins[key],style=th[key];
if(!skin.n?.trim()||!["light","dark"].includes(skin.b)||head[key]!==Number(skin.b==="light"))notes.push(key+" · название или база");
const vars=new Map((skin.v||"").split(";").map(pair=>pair.split(":")));
const missing=["--bg","--paper","--tx","--mut","--acc","--on-acc","--line","--field","--glass"].filter(name=>!vars.get(name)?.trim());
if(missing.length)notes.push(key+" · отсутствуют "+missing.join(", "));
if(!style?.fb||!style?.fh||![style.fb,style.fh].every(stack=>stack.split(",").length>=2&&
/(?:^|,\s*)(?:serif|sans-serif|monospace|system-ui)\s*$/.test(stack)))notes.push(key+" · шрифт или запасной шрифт");
}
return notes;
}
function admThemeRegistryFrame() {
thOpen();
const picker=[...document.querySelectorAll("#thm .th-c")].map(button=>button.dataset.th).filter(key=>!["auto","dark","light"].includes(key));
const css=[...new Set([...$("#v10th").textContent.matchAll(/html\[data-skin=(\w+)\]/g)].map(m=>m[1]))];
const notes=admThemeAuditRegistry(SKINS,TH,window._k||{},picker,css);
const theme=localStorage.getItem("th");
if(theme!==null||themeMode()!=="auto"||document.documentElement.dataset.skin)notes.push("При запуске устаревшая тема не сбросилась на системную");
return {status:notes.length?"bad":"ok",value:admThemeIds().length+" вариантов · меню, SKINS, TH, _k и CSS",detail:notes.join("\n")};
}
function admThemeRegistryCheck() {
return {id:"theme-registry",name:"Синхронность тем",group:"Темы",mode:"stub",where:"SKINS, TH, _k, thOpen(), #v10th",
run:ctx=>admInPreferencesFrame(ctx,admThemeRegistryFrame,{})};
}
const ADM_THEME_EXTRA={
daily:'go("games"); document.querySelector(\'[data-g="daily"]\')?.click()',
rating:'go("home"); rateDialog("Проверка карточки",8,"",today());',
settings:'go("home"); setOpen()',
picker:'go("home"); thOpen()'
};
function admThemeSceneRoot(d,screen) {
const ids={home:"homeView",watchlist:"listView",watched:"listView",recs:"recsView",colls:"collView",search:"searchView",
games:"gamesView",daily:"gm",movie:"mv",rating:"dlg",settings:"set",picker:"thm"};
return d.getElementById(screen.startsWith("profile")?"pfBody":ids[screen]);
}
async function admThemeScene(frame,job,ctx) {
const {w,d}=frame,screen=job.screen;
w.eval('for(const id of ["set","thm"])if(document.getElementById(id))document.getElementById(id).hidden=true;');
if(screen==="profile"||screen.startsWith("profile-")){
const part=screen==="profile"?"overview":screen.slice(8);
w.eval('go("profile");renderProfile('+JSON.stringify(part)+')');
return;
}
if(ADM_THEME_EXTRA[screen]){
w.eval(ADM_THEME_EXTRA[screen]);
if(screen==="daily"){
if(!d.querySelector("#gm input"))throw admSkip("Для игры требуется минимум восемь фильмов с постерами");
w.eval('(()=>{const pool=gmPool().slice().sort((a,b)=>a.tmdb_id-b.tmdb_id);let hash=0;for(const ch of today())hash=(hash*31+ch.charCodeAt(0))>>>0;const answer=pool[hash%pool.length];const control=[...document.querySelectorAll("#gmSg [data-a]")].find(el=>el.dataset.a!=="p"+answer.tmdb_id);control?.click();})()');
}
return;
}
w.eval("go("+JSON.stringify(screen)+")");
}
function admThemeVisible(el,w) {
return el.getClientRects().length>0&&!el.closest("[hidden],#adm,dialog:not([open]),[data-adm-monitor]")&&
w.getComputedStyle(el).visibility==="visible";
}
function admThemeGeometry(d,w,job) {
const scope=admThemeSceneRoot(d,job.screen);
const modal=scope?.matches("dialog,#set,#thm");
const root=d.documentElement;
const notes=[],warn=[];
if(!scope||!admThemeVisible(scope,w)||(!scope.textContent.trim()&&!scope.querySelector("input,canvas,img")))notes.push("Пустой экран или окно");
const under=scope?.querySelectorAll("#pfBody,#gm,#dNums,.th-g,.st-in,.pv");
for(const el of under||[])if(admThemeVisible(el,w)&&!el.textContent.trim()&&!el.querySelector("input,canvas,img"))notes.push("Пустой обязательный блок · "+admDesc(el));
const shown=el=>admThemeVisible(el,w)&&(!modal||scope.contains(el));
const inter=[...d.querySelectorAll("button,a[href],[role=button],[role=switch],[role=link],select,input:not([type=hidden]),textarea")].filter(shown);
const limit=job.dev==="phone"?44:32;
const small=inter.filter(el=>{
const r=el.getBoundingClientRect();
// Layout engines can round a control down by a fraction of a CSS pixel.
return !el.matches('input[type="checkbox"],input[type="radio"],a:not([role=button])')&&
(r.width<limit-.5||r.height<limit-.5);
});
const overlap=[],background=[];
for(const el of inter){
if(el.matches(":disabled")||w.getComputedStyle(el).pointerEvents==="none"||!el.getBoundingClientRect().width||!el.getBoundingClientRect().height)continue;
const r=el.getBoundingClientRect();
let left=Math.max(0,r.left),right=Math.min(w.innerWidth,r.right),top=Math.max(0,r.top),bottom=Math.min(w.innerHeight,r.bottom);
for(let parent=el.parentElement;parent&&parent!==d.body;parent=parent.parentElement){
const style=w.getComputedStyle(parent);
if(style.overflowX==="visible"&&style.overflowY==="visible")continue;
const clip=parent.getBoundingClientRect();
if(style.overflowX!=="visible"){left=Math.max(left,clip.left);right=Math.min(right,clip.right);}
if(style.overflowY!=="visible"){top=Math.max(top,clip.top);bottom=Math.min(bottom,clip.bottom);}
}
if(right-left<Math.min(r.width,7)||bottom-top<Math.min(r.height,7))continue;
const hitAt=(x,y)=>d.elementFromPoint(x,y);
const hit=hitAt((left+right)/2,(top+bottom)/2);
const reaches=target=>target&&(el.contains(target)||target.contains(el));
if(hit&&!reaches(hit)&&hit.closest("#bnav,.top")&&!el.closest("#bnav,.top")){
const x=w.scrollX,y=w.scrollY;
const visibleCenter=(top+bottom)/2;
w.scrollBy(0,visibleCenter-w.innerHeight/2);
const next=el.getBoundingClientRect();
const reachable=reaches(hitAt((left+right)/2,visibleCenter+next.top-r.top));
w.scrollTo(x,y);
if(reachable)continue;
}
if(!hit||el.contains(hit)||hit.contains(el))continue;
if(hit.closest("#tbg,#tbc,.hero-bg,.bk"))background.push(admDesc(el));
else if(hit.closest("button,a[href],[role=button],[role=switch],input")){
const reachable=[.18,.5,.82].some(fx=>[.18,.5,.82].some(fy=>
reaches(hitAt(left+(right-left)*fx,top+(bottom-top)*fy))));
if(!reachable)overlap.push(admDesc(el)+" ← "+admDesc(hit));
}
}
const ellipses=[...(scope||d).querySelectorAll("button,a,h1,h2,h3,span,p,small,div")].filter(el=>{
if(!shown(el)||!el.textContent.trim()||!el.clientWidth)return false;
if(el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+2)return false;
const css=w.getComputedStyle(el);
return(css.overflowX==="hidden"||css.overflowX==="clip")&&(css.textOverflow==="ellipsis"||parseInt(css.webkitLineClamp)>0);
});
const r=admAudit(d,w,job.dev==="phone");
const images=[...d.images].filter(el=>shown(el)&&el.complete&&!el.naturalWidth&&el.getAttribute("src"));
const overflow=Math.max(0,root.scrollWidth-w.innerWidth);
if(overflow>1)notes.push("Горизонтальная прокрутка "+overflow+" px");
if(images.length)notes.push("Битые картинки "+images.length+" · "+images.slice(0,3).map(admDesc).join(", "));
if(overlap.length)notes.push("Перекрыты элементы "+overlap.length+" · "+overlap.slice(0,4).join(", "));
const backdrop=d.getElementById("tbg");
if(backdrop&&admThemeVisible(backdrop,w)){
const css=w.getComputedStyle(backdrop),box=backdrop.getBoundingClientRect();
if(Number(css.zIndex)>0&&Number(css.opacity)>0&&box.width>=w.innerWidth*.9&&box.height>=w.innerHeight*.9)
background.push("#tbg выше содержимого");
}
if(background.length)notes.push("Фон закрывает "+background.length+" элементов · "+background.slice(0,3).join(", "));
if(ellipses.length)warn.push("Обрезка текста "+ellipses.length+" · "+ellipses.slice(0,4).map(admDesc).join(", "));
if(small.length)warn.push("Цели меньше "+limit+" px: "+small.length+" · "+small.slice(0,4).map(admDesc).join(", "));
if(!modal&&r.noName)warn.push("Без имени "+r.noName+" · "+r.noNameEx.join(", "));
if(modal){
const bare=inter.filter(el=>!el.textContent.trim()&&!el.getAttribute("aria-label")&&!el.getAttribute("aria-labelledby")&&!el.title&&
!el.labels?.length&&!el.querySelector("img[alt]:not([alt=''])"));
if(bare.length)warn.push("Без имени "+bare.length+" · "+bare.slice(0,4).map(admDesc).join(", "));
}
return {...r,overflow,small:small.length,broken:images.length,notes,warn};
}
function admThemePair(el,placeholder,css,colors) {
if(placeholder)return "Плейсхолдер";
if(el.matches("input,textarea,select"))return "Поле ввода";
if(el.closest("#gm .gm-dl"))return "Фильм дня";
if(el.closest("#gm button,.gm-c"))return "Игровая кнопка";
if(el.matches(".main,button.primary"))return "Кнопка акцента";
if(el.matches(".star,.rating,.badge,.rt")&&/★|\d/.test(el.textContent))return "Оценка";
if(el.matches(".yr,.tile .meta,.tile .yr,.tile .ov i")||el.closest(".tile")&&/^\d{4}$/.test(el.textContent.trim()))return "Подпись года";
if(el.matches("a[href]"))return "Ссылка";
const card=el.closest(".card,.tile,.panel,.stat,dialog,.st-in,.th-in,.gm-c");
const is=name=>colors[name]===css.color;
if(el.matches(".mut,.meta,.hint,.sub,small")||is("--mut"))return card?"Серый на карточке":"Серый на фоне";
if(el.matches(".acc,.lnk")||is("--acc"))return card?"Акцент на карточке":"Акцент на фоне";
return "Основной текст";
}
const admThemeColors=new WeakMap();
function admThemeNormalize(d,probe,value) {
if(!admThemeColors.has(d))admThemeColors.set(d,new Map());
const cache=admThemeColors.get(d);
if(!cache.has(value)){
probe.style.color=value;d.body.append(probe);
cache.set(value,d.defaultView.getComputedStyle(probe).color);probe.remove();
}
return cache.get(value);
}
function admThemeContrast(d,w,screen) {
const area=admThemeSceneRoot(d,screen);
const scope=area?.matches("dialog,#set,#thm")?area:d;
const textSelectors="h1,h2,h3,h4,p,small,label,button,a[href],input,textarea,select,.meta,.mut,.hint,.star,.rt,.tile .ov i,.yr,.lnk,.chip,.chip2,.tile span,#gm td,#gm th,#gm span";
const entries=[...scope.querySelectorAll(textSelectors)].filter(el=>admThemeVisible(el,w)&&!el.closest(":disabled,[aria-disabled=true]")&&
(el.matches("input,textarea,select")||[...el.childNodes].some(node=>node.nodeType===3&&node.textContent.trim())));
const read=value=>{
const match=/^(rgba?|color)\((.*)\)$/i.exec(value);
if(!match)return null;
const srgb=match[1]==="color";
if(srgb&&!/^srgb\s/i.test(match[2]))return null;
const parts=match[2].replace(/^srgb\s+/i,"").trim().split(/[\s,/]+/).map((part,i)=>
part.endsWith("%")?parseFloat(part)*(i<3?2.55:.01):Number(part)*(srgb&&i<3?255:1));
return parts.length>=3&&parts.every(Number.isFinite)?[...parts.slice(0,3),parts[3]??1]:null;
};
const blend=(front,back)=>front.slice(0,3).map((channel,i)=>channel*front[3]+back[i]*(1-front[3]));
const lum=rgb=>rgb.reduce((sum,value,i)=>{
const v=Math.max(0,Math.min(255,value))/255;
return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
},0);
const pairs=Object.create(null),root=w.getComputedStyle(d.documentElement),probe=d.createElement("span");
const colors=Object.fromEntries(["--mut","--acc"].map(name=>[name,admThemeNormalize(d,probe,root.getPropertyValue(name).trim())]));
const siteBg=d.getElementById("tbg"),siteBgStyle=siteBg&&w.getComputedStyle(siteBg);
const complexSiteBg=siteBgStyle&&siteBgStyle.display!=="none";
for(const el of entries){
const normal=w.getComputedStyle(el);
const samples=[[normal,false]];
if(el.matches("input[placeholder],textarea[placeholder]")&&!el.value)
samples.push([w.getComputedStyle(el,"::placeholder"),true]);
for(const [style,placeholder] of samples){
const pair=admThemePair(el,placeholder,normal,colors);
const row=pairs[pair]||(pairs[pair]={n:0,unknown:0,low:0,min:null,worst:[]});
const fg=read(style.color),layers=[];
if(fg&&placeholder)fg[3]*=Number(style.opacity);
let unknown=fg?"":"цвет не определён";
for(let p=el;p&&!unknown;p=p.parentElement){
const bg=w.getComputedStyle(p),color=read(bg.backgroundColor);
if(bg.backgroundImage!=="none"||complexSiteBg&&p===d.body)unknown="фон не однотонный";
else if(!color||Number(bg.opacity)<1||bg.backdropFilter&&bg.backdropFilter!=="none")unknown="фон меняется при наложении";
else if(color[3]>0)layers.push(color);
if(color?.[3]===1)break;
}
if(unknown){
row.unknown++;
if(row.worst.length<4)row.worst.push({label:admDesc(el),why:unknown});
continue;
}
const base=layers.reverse().reduce((back,front)=>blend(front,back),[255,255,255]);
const a=lum(blend(fg,base)),b=lum(base),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const size=parseFloat(style.fontSize),threshold=size>=24||size>=18.67&&Number(style.fontWeight)>=700?3:4.5;
row.n++;row.min=row.min==null?ratio:Math.min(row.min,ratio);
if(ratio<threshold){
row.low++;
row.worst.push({label:admDesc(el),ratio,threshold});
row.worst.sort((x,y)=>(x.ratio??999)-(y.ratio??999));
row.worst.length=Math.min(row.worst.length,5);
}
}
}
return pairs;
}
function admThemeFontState(frame,theme) {
const {d}=frame;
const expected=admThemeFamilies(theme);
const faces=d.fonts?[...d.fonts]:[];
const cyrillic="Поиск кадров";
const latin="Cinema";
return expected.map(family=>{
const matches=faces.filter(face=>face.family.replace(/['"]/g,"")===family);
const desc='16px "'+family+'"';
const loaded=matches.some(face=>face.status==="loaded")&&d.fonts.check(desc,latin);
return {family,loaded,cyrillic:loaded&&d.fonts.check(desc,cyrillic)};
});
}
async function admThemeFontCheck(frame,theme,ctx) {
const {d,w}=frame;
await admLayoutGo(frame,{screen:"home",theme},ctx);
const original=admThemeFontState(frame,theme);
const link=d.querySelector("link[data-skin-fonts]");
const served=link?new URL(link.href).searchParams.getAll("family").map(value=>value.split(":")[0]):[];
const foreign=served.filter(name=>!original.some(item=>item.family===name));
const nodes=[...d.querySelectorAll("header,#tabs,#homeView h1,#homeView h2,#homeView button")].filter(el=>admThemeVisible(el,w)).slice(0,45);
if(!nodes.length)throw admSkip("Нет текста для проверки шрифтов");
const measure=()=>nodes.map(el=>el.getBoundingClientRect());
const before=measure();
const css=d.createElement("style");
css.dataset.admUtility="fonts";
const dropFirst=stack=>stack.split(",").slice(1).join(",").trim()||"system-ui,sans-serif";
const look=TH[theme];
const bodyFamily=dropFirst(look?.fb||"Manrope,system-ui,sans-serif");
const headingFamily=dropFirst(look?.fh||"Oswald,Manrope,sans-serif");
css.textContent="html body,html body :is(button,input,select,textarea){font-family:"+bodyFamily+
"!important}html body :is(h1,h2,h3,h4,.logo){font-family:"+headingFamily+"!important}";
let cls=0,observer;
try{
observer=new w.PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)cls+=entry.value;});
observer.observe({type:"layout-shift"});
}catch(_){observer=null;}
d.head.append(css);
let fallback,shift=0,moved=0,fallbackBroken=false;
try {
fallback=measure();
for(const [i,r] of before.entries()){
const next=fallback[i],delta=Math.max(Math.abs(r.x-next.x),Math.abs(r.y-next.y));
if(delta<=1)continue;
moved++;
const width=Math.max(r.width,next.width),height=Math.max(r.height,next.height);
const growth=Math.min(1,((width+delta)*(height+delta))/(w.innerWidth*w.innerHeight));
shift+=growth*(delta/Math.max(w.innerWidth,w.innerHeight));
}
fallbackBroken=fallback.some((r,i)=>before[i].width>0&&(!r.width||!r.height))||d.documentElement.scrollWidth>w.innerWidth+1;
if(observer)await admSleep(115);
} finally {observer?.disconnect();css.remove();}
const noFont=original.some(row=>!row.loaded);
return {status:foreign.length||fallbackBroken?"bad":shift>.1||cls>.1||noFont&&ctx.mode==="real"?"warn":noFont?"skip":"ok",
value:original.map(row=>row.family+" "+(row.loaded?"загружен":"запасной")).join(" · ")+" · оценка сдвига "+shift.toFixed(3)+(observer?" · CLS "+cls.toFixed(3):" · CLS недоступен"),
detail:["Смена шрифта: "+moved+" элементов сдвинулись; геометрия сравнивается с запасным стеком.",
ctx.mode==="stub"?"Сеть шрифтов в стенде отключена.":"Запрошенные семейства темы: "+(served.join(", ")||"базовые"),
foreign.length?"Лишние семейства: "+foreign.join(", "):"",fallbackBroken?"Запасной шрифт нарушил раскладку":""].filter(Boolean).join("\n")};
}
function admThemeFxLifecycle({theme}) {
const errors=[],expect=Boolean(FX[theme]);
fxStop();
const pending=new Set();
let next=0,hidden=false,reduced=false;
const original=window.matchMedia.bind(window);
Object.defineProperty(document,"hidden",{configurable:true,get:()=>hidden});
window.matchMedia=query=>query.includes("prefers-reduced-motion")?{matches:reduced}:original(query);
window.requestAnimationFrame=callback=>{const id=++next;if(callback.name==="loop")pending.add(id);return id;};
window.cancelAnimationFrame=id=>pending.delete(id);
localStorage.setItem("bg","1");
localStorage.setItem("th",theme);
applyTheme();
if(expect&&(!$("#tbc")?.width||!fxRaf)||pending.size!==Number(expect))errors.push("Запуск canvas");
for(const id of [theme,"dark",theme]){localStorage.setItem("th",id);applyTheme();}
if(pending.size!==Number(expect))errors.push("Повторная смена оставила "+pending.size+" циклов");
hidden=true;document.dispatchEvent(new Event("visibilitychange"));
if(fxRaf||pending.size)errors.push("FX продолжает работать в скрытой вкладке");
hidden=false;document.dispatchEvent(new Event("visibilitychange"));
if(Boolean(fxRaf)!==expect||pending.size!==Number(expect))errors.push("FX не восстановился после возвращения");
reduced=true;fxMotion.dispatchEvent(new Event("change"));
if(fxRaf||pending.size)errors.push("FX работает при уменьшенном движении");
reduced=false;fxMotion.dispatchEvent(new Event("change"));
if(Boolean(fxRaf)!==expect||pending.size!==Number(expect))errors.push("FX не восстановился после изменения движения");
fxStop();
return {status:errors.length?"bad":"ok",
value:expect?"Один цикл · пауза и восстановление":"Canvas не предусмотрен · лишних циклов нет",
detail:errors.join("\n")};
}
function admThemePaintFps(w,signal) {
return new Promise((resolve,reject)=>{
let id=0,first,frames=0;
const done=(error,value)=>{
w.cancelAnimationFrame(id);clearTimeout(timeout);signal.removeEventListener("abort",abort);
if(error)reject(error);else resolve(value);
};
const abort=()=>done(admSkip("Замер отменён"));
const timeout=setTimeout(()=>done(admSkip("Браузер не выдал кадры для 5-секундного замера")),7300);
if(signal.aborted)return abort();
signal.addEventListener("abort",abort,{once:true});
const sample=now=>{
if(first==null)first=now;else frames++;
if(now-first>=5000){done(null,Math.round(frames*1000/(now-first)));return;}
id=w.requestAnimationFrame(sample);
};
id=w.requestAnimationFrame(sample);
});
}
function admThemeDiagnostics(themes,mode,measure,surface) {
const withFrame=async(ctx,check)=>{
const frame=await admLoadLayout("desktop",ctx,surface);
frame.frame.tabIndex=-1;
try {return await check(frame);}finally{frame.close();}
};
const checks=[admThemeRegistryCheck()];
if(!measure)return checks;
for(const theme of themes){
const label=admAnalysisThemeName(theme);
checks.push({
id:"theme-font:"+theme,name:label+" · шрифты",group:"Шрифты тем",where:"TH, #v10th, Google Fonts",
timeout:14000,run:ctx=>withFrame(ctx,frame=>admThemeFontCheck(frame,theme,ctx))
},{
id:"theme-fx:"+theme,name:label+" · цикл FX",group:"Анимации тем",mode:"stub",where:"fxStart(), fxStop(), #tbc",
run:ctx=>admInPreferencesFrame(ctx,admThemeFxLifecycle,{theme})
},{
id:"theme-fps:"+theme,name:label+" · FPS",group:"Анимации тем",where:"#tbc, requestAnimationFrame",timeout:16500,
run:ctx=>withFrame(ctx,async frame=>{
if(mode==="stub")frame.w.localStorage.setItem("bg","1");
await admLayoutGo(frame,{screen:"home",theme},ctx);
const settled=frame.d.querySelector("#tbg");
settled?.classList.remove("v7f");
if(mode==="real")frame.w.eval("fxStart("+JSON.stringify(theme)+")");
const fps=await admThemePaintFps(frame.w,ctx.signal);
return {status:fps<30?"warn":"ok",value:fps+" FPS за 5 с",
detail:frame.w.eval("Boolean(fxRaf)")?"Canvas запущен":"Canvas выключен настройкой, устройством или базовой темой"};
})
});
}
return checks;
}
async function admThemeCell(job,ctx) {
const frame=await ctx.frameFor(job.dev);
const {d,w}=frame;
const sequence=w.__adm?.err?.slice()||[];
const visual=d.createElement("style");
visual.dataset.admUtility="theme-matrix";
visual.textContent="*,*::before,*::after{animation:none!important;transition:none!important}.tile .ov,.poster-actions{opacity:1!important}";
d.head.append(visual);
let r,pairs,js;
try {
await admLayoutGo(frame,job,ctx);
w.scrollTo(0,0);
d.getAnimations?.().forEach(item=>item.finish?.());
await admSleep(36);
if(ctx.signal?.aborted)throw admSkip("Проверка отменена");
r=admThemeGeometry(d,w,job);
pairs=admThemeContrast(d,w,job.screen);
js=(w.__adm?.err||[]).filter(item=>["error","promise"].includes(item.k)&&(!frame.themeAudited||!sequence.includes(item)));
frame.themeAudited=true;
} finally {visual.remove();}
if(js.length)r.notes.push("Ошибка JavaScript · "+js.slice(0,3).map(item=>item.m).join(" · "));
const counts=Object.values(pairs).reduce((total,row)=>[total[0]+row.n,total[1]+row.low,total[2]+row.unknown],[0,0,0]);
const contrast=counts[0]+" измерено · "+counts[1]+" ниже порога · "+counts[2]+" на неоднозначном фоне";
const hints=Object.entries(pairs).flatMap(([pair,row])=>row.worst.map(hit=>pair+" · "+hit.label+" · "+(hit.why||hit.ratio.toFixed(2)+"/"+hit.threshold)));
const status=r.notes.length||counts[1]?"bad":r.warn.length||counts[2]?"warn":counts[0]?"ok":"skip";
const value="Контраст: "+contrast+" · цели "+r.small+" · JS "+js.length;
const detail=[...r.notes,...r.warn,...hints.slice(0,12)].join("\n");
ctx.themeCells?.set(admThemeCellKey(job),{job,pairs});
return {status,value,detail};
}
function admThemeCellKey({dev,theme,screen}) {return [dev,theme,screen].join(":");}
function admThemeContrastTable(frames) {
const all=new Map();
for(const {job,pairs} of frames.values()){
const row=all.get(job.theme)||{};
for(const [key,value] of Object.entries(pairs)){
const prev=row[key]||{n:0,unknown:0,low:0,min:null,worst:[]};
row[key]={
n:prev.n+value.n,unknown:prev.unknown+value.unknown,low:prev.low+value.low,
min:value.min==null?prev.min:Math.min(prev.min??Infinity,value.min),
worst:[...prev.worst,...value.worst.map(x=>({...x,screen:job.screen,dev:job.dev}))]
.sort((a,b)=>(a.ratio??100)-(b.ratio??100)).slice(0,4)
};
}
all.set(job.theme,row);
}
return [...all].map(([theme,pairs])=>({theme,pairs}));
}
function admThemeMatrixPane(body) {
const level=admLevel(),ids=admThemeIds();
const checkbox=(kind,rows,selected)=>rows.map(([id,label])=>
'<label><input type="checkbox" data-theme-'+kind+'="'+esc(id)+'" '+(selected.includes(id)?"checked":"")+'> '+esc(label)+'</label>').join("");
body.innerHTML='<style id="admThemeMatrixCss">.adm-theme-scroll{overflow:auto}.adm-theme-matrix{border-collapse:collapse;text-align:center;width:100%}.adm-theme-matrix th,.adm-theme-matrix td{padding:4px;border-bottom:1px solid var(--line)}.adm-theme-matrix th{font-size:.8em}.adm-theme-matrix td button{min-width:36px;padding:3px 6px}.adm-theme-matrix button.ok{background:#143724;color:#b8ffca}.adm-theme-matrix button.warn{background:#42330a;color:#ffe2a0}.adm-theme-matrix button.bad{background:#572027;color:#ffd3d6}.adm-theme-matrix button.skip{background:var(--field);color:var(--mut)}.adm-theme-picks{display:flex;flex-wrap:wrap;gap:8px 15px;padding:8px 0}.adm-theme-detail{white-space:pre-wrap;overflow-wrap:anywhere}</style>'+
'<div class="adm-bar"><label>Данные <select data-theme-mode><option value="stub">Заглушки</option><option value="real">Текущий сайт</option></select></label>'+
'<label><input type="checkbox" data-theme-phone '+(level==="quick"?"disabled":"")+'> + телефон</label>'+
'<label><input type="checkbox" data-theme-measure '+(level==="quick"?"disabled":level==="deep"?"checked":"")+'> Шрифты и FX (+5 с на тему)</label>'+
'<button class="ab" data-theme-action="start">Проверить темы и экраны</button><button class="ab" data-theme-action="stop">Отмена</button></div>'+
(level==="pick"?'<details open><summary>Темы</summary><div class="adm-theme-picks">'+checkbox("skin",ids.map(id=>[id,admAnalysisThemeName(id)]),admUi.get("matrixThemes",ids))+
'</div></details><details open><summary>Экраны</summary><div class="adm-theme-picks">'+checkbox("scene",ADM_THEME_SCENES,admUi.get("matrixScenes",ADM_THEME_QUICK))+'</div></details>':"")+
'<details><summary>Предпросмотр тёмной и светлой тем</summary><div class="adm-bar">'+ADM_SCREENS.map(([id,label])=>
'<button class="ab" data-theme-direct="'+id+'">'+esc(label)+'</button>').join("")+
'<label><input type="checkbox" data-theme-border> Границы элементов</label></div></details>'+
'<p class="hint" data-theme-estimate></p><p role="status" aria-live="polite" data-theme-progress></p><div data-theme-table></div><div data-theme-details></div><div data-theme-preview></div><div data-theme-results></div>';
const find=selector=>body.querySelector(selector);
const mode=find("[data-theme-mode]"),phone=find("[data-theme-phone]"),measure=find("[data-theme-measure]"),
table=find("[data-theme-table]"),detail=find("[data-theme-details]"),preview=find("[data-theme-preview]"),progress=find("[data-theme-progress]");
mode.value=admUi.get("matrixMode","stub");
phone.checked=level!=="quick"&&admUi.get("phone",false);
const chosen=(kind,all)=>level==="pick"?[...body.querySelectorAll("[data-theme-"+kind+"]:checked")].map(input=>input.getAttribute("data-theme-"+kind)):all;
const matrix=()=>admThemeRows(level,phone.checked,chosen("skin",ids),chosen("scene",level==="quick"?ADM_THEME_QUICK:ADM_THEME_SCENES.map(row=>row[0])));
const estimate=()=>{
const n=matrix().length,count=chosen("skin",ids).length;
find("[data-theme-estimate]").textContent=n+" сочетаний · "+(measure.checked?count+" замеров FPS по 5 с":"без длительного замера FPS");
};
body.onchange=e=>{
if(e.target===mode)admUi.set("matrixMode",mode.value);
if(e.target===phone)admUi.set("phone",phone.checked);
if(level==="pick"){
admUi.set("matrixThemes",chosen("skin",ids));admUi.set("matrixScenes",chosen("scene",[]));
}
estimate();
};
estimate();
let state=admR.themeMatrix;
const render=()=>{
if(!state)return;
const byKey=new Map(state.cells.map(item=>[admThemeCellKey(item.job),item]));
const headings=[...new Set(state.cells.map(item=>item.job.screen))];
const devices=[...new Set(state.cells.map(item=>item.job.dev))];
const themes=[...new Set(state.cells.map(item=>item.job.theme))];
const worst=state.contrast.flatMap(({theme,pairs})=>Object.entries(pairs).flatMap(([pair,row])=>row.worst
.filter(hit=>hit.ratio!=null).map(hit=>({...hit,theme,pair})))).sort((a,b)=>a.ratio-b.ratio).slice(0,20);
table.innerHTML=devices.map(dev=>'<h4>'+ADM_DEV[dev][2]+'</h4><div class="adm-theme-scroll"><table class="adm-theme-matrix"><thead><tr><th>Тема</th>'+
headings.map(screen=>'<th scope="col">'+esc(admThemeSceneName(screen))+'</th>').join("")+'</tr></thead><tbody>'+
themes.map(theme=>'<tr><th scope="row">'+esc(admAnalysisThemeName(theme))+'</th>'+headings.map(screen=>{
const key=admThemeCellKey({dev,theme,screen}),item=byKey.get(key);
return '<td>'+(item?'<button class="ab '+item.result.status+'" data-theme-cell="'+key+'" aria-label="'+esc(admAnalysisThemeName(theme)+" · "+admThemeSceneName(screen)+" · "+item.result.value)+'">'+admMark(item.result.status)+'</button>':"—")+'</td>';
}).join("")+'</tr>').join("")+'</tbody></table></div>').join("")+
'<details><summary>Контраст по темам и типам текста · минимальные отношения</summary><div class="adm-theme-scroll"><table class="adm-theme-matrix"><thead><tr><th>Тема</th>'+
ADM_THEME_PAIRS.map(pair=>'<th scope="col">'+esc(pair)+'</th>').join("")+'</tr></thead><tbody>'+
state.contrast.map(({theme,pairs})=>'<tr><th scope="row">'+esc(admAnalysisThemeName(theme))+'</th>'+ADM_THEME_PAIRS.map(pair=>{
const r=pairs[pair];
return '<td class="'+(r?.low?"bad":r?.unknown?"warn":r?"ok":"skip")+'">'+(r?((r.min?.toFixed(2)??"—")+(r.unknown?" ⚠":"")):"—")+'</td>';
}).join("")+'</tr>').join("")+'</tbody></table></div>'+
(worst.length?'<h4>Худшие элементы</h4>'+worst.map(hit=>'<div class="adm-row"><span>'+esc(
admAnalysisThemeName(hit.theme)+" · "+admThemeSceneName(hit.screen)+" · "+hit.pair+" · "+hit.label
)+'</span><span>'+hit.ratio.toFixed(2)+' / '+hit.threshold+'</span></div>').join(""):"")+'</details>';
admResults(find("[data-theme-results]"),{title:"Проверки тем",results:state.diagnostics,ctx:{mode:state.mode}});
};
render();
body.onclick=async e=>{
const button=e.target.closest("button");if(!button)return;
const action=button.dataset.themeAction;
if(action==="stop"){admCancelRun();progress.textContent="Остановлено";return;}
if(button.dataset.themeDirect){
await admPreview(button.dataset.themeDirect,preview,phone.checked,find("[data-theme-border]").checked);
return;
}
if(button.dataset.themeCell){
const hit=state?.cells.find(item=>admThemeCellKey(item.job)===button.dataset.themeCell);
if(!hit)return;
detail.innerHTML='<h4>'+esc(admAnalysisThemeName(hit.job.theme)+" · "+admThemeSceneName(hit.job.screen))+'</h4><p>'+
esc(admMark(hit.result.status)+" "+hit.result.value)+'</p><pre class="adm-theme-detail">'+esc(hit.result.detail||"Нет дополнительных замечаний")+
'</pre><button class="ab" data-theme-preview-key="'+button.dataset.themeCell+'">Показать этот экран в этой теме</button>';
return;
}
if(button.dataset.themePreviewKey){
const item=state?.cells.find(x=>admThemeCellKey(x.job)===button.dataset.themePreviewKey);
if(!item)return;
const ctl=admStartRun(),ctx={signal:ctl.signal,mode:state.mode};
preview.innerHTML='<h4>Предпросмотр</h4><div class="adm-fr"></div>';
let frame;
try{frame=await admLoadLayout(item.job.dev,ctx,preview.querySelector(".adm-fr"));await admLayoutGo(frame,item.job,ctx);preview.scrollIntoView({block:"nearest"});}
catch(err){frame?.close();if(!ctl.signal.aborted)preview.firstElementChild.textContent=err.message;}
return;
}
if(action!=="start")return;
const jobs=matrix(),selected=chosen("skin",ids);
if(!jobs.length){progress.textContent="Выберите хотя бы один экран и одну тему";return;}
const ctl=admStartRun();
const surface=document.createElement("div");
surface.className="adm-fr";surface.setAttribute("aria-hidden","true");
surface.style.cssText="position:fixed;right:14px;bottom:14px;width:min(460px,40vw);z-index:2147483000;pointer-events:none";
const activeMode=mode.value,takeMeasures=measure.checked;
const themeCells=new Map(),byId=new Map(jobs.map(check=>[check.id,check.layout]));
preview.innerHTML="";detail.innerHTML="";
button.disabled=true;progress.textContent="Загружаю…";
let checked=[];
try {
const run=await admRunChecks(jobs,{signal:ctl.signal,ctx:{mode:activeMode,themeCells},onProgress:p=>{
if(p.phase==="done")progress.textContent=(p.i+1)+" / "+jobs.length+" · "+p.res.name;
}});
checked=run.results;
if(takeMeasures&&!ctl.signal.aborted)document.body.append(surface);
const diag=await admRunChecks(admThemeDiagnostics(selected,activeMode,takeMeasures,surface),{signal:ctl.signal,
ctx:{mode:activeMode},onProgress:p=>{if(p.phase==="start")progress.textContent=p.check.name;}});
if(ctl.signal.aborted&&admTab!=="screens")return;
const found=new Map(checked.map(result=>[result.id,result]));
const cells=[...byId].map(([id,job])=>({job,result:found.get(id)||{status:"skip",value:"Проверка остановлена",detail:""},
pairs:themeCells.get(admThemeCellKey(job))?.pairs||{}}));
state=admR.themeMatrix={mode:activeMode,level,cells,diagnostics:diag.results,contrast:admThemeContrastTable(themeCells)};
if(!ctl.signal.aborted)admHealthCommit("themes",[...checked,...diag.results],{level,mode:activeMode,complete:level==="deep"});
render();
if(!ctl.signal.aborted)progress.textContent="Готово · "+admCountText(admCount(checked));
} catch(e){if(!ctl.signal.aborted)progress.textContent=e.message;}
finally{surface.remove();button.disabled=false;}
};
}
function admThemeReportLines(matrix) {
if(!matrix)return [];
return ["","Матрица тем · "+(matrix.mode==="stub"?"заглушки":"текущий сайт"),admCountText(admCount(matrix.cells.map(item=>item.result))),
...matrix.cells.filter(x=>x.result.status!=="ok").map(({job,result})=>
admMark(result.status)+" "+admAnalysisThemeName(job.theme)+" · "+admThemeSceneName(job.screen)+" · "+ADM_DEV[job.dev][2]+" · "+
__adm.log.text(result.value,160)+(result.detail?" · "+__adm.log.text(result.detail,450):"")),
...matrix.diagnostics.map(row=>admMark(row.status)+" "+row.name+" · "+row.value+(row.detail?" · "+__adm.log.text(row.detail,240):""))];
}
/* ADM:themes END */
/* ADM:health START */
const ADM_HEALTH_WEIGHTS=[
["js","Ошибки JavaScript",20,true],["functions","Работа функций",12,true],["data","Вход, запись и данные",16,true],
["games","Игры",12,true],["speed","Скорость и бюджеты",2,false],["leaks","Утечки",4,false],
["layout","Раскладка и доступность",0.35,false],["contrast","Контраст и шрифты",0.15,false],["other","Прочие проверки",2,false]
];
const ADM_HEALTH_SOURCES={test:"Самотест",themes:"Матрица тем",stress:"Стресс-тест",budget:"Бюджеты",analysis:"Анализ",full:"Полная проверка"};
const ADM_HEALTH_DAY=86400000;
function admHealthDay(now) {
const date=new Date(now);
return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/ADM_HEALTH_DAY;
}
function admHealthWeights() {
const stored=admSafeRead("adm:health:weights",{});
return Object.fromEntries(ADM_HEALTH_WEIGHTS.map(([key,,val])=>[key,
typeof stored?.[key]==="number"&&Number.isFinite(stored[key])?Math.max(0,Math.min(100,stored[key])):val]));
}
function admHealthGroup(row) {
const id=row.id||"",group=row.group||"",name=row.name||"";
if(/^health:js:/.test(id)||/ошибки javascript/i.test(group))return "js";
if(/^stress:leak:|^leak:/i.test(id)||/утеч/i.test(group))return "leaks";
if(/^budget:|^theme-fps:/.test(id)||/^(Бюджеты|Скорость)$/.test(group))return "speed";
if(/игры|game|^stress:scenario:game/i.test(group+" "+id))return "games";
if(/вход|запись|список фильмов|данные и статусы/i.test(name)||/^(Данные|Анализ данных)$/i.test(group))return "data";
if(/^theme-font:/.test(id)||/контраст|шрифты/i.test(group))return "contrast";
if(/^layout:|^rect:|^analysis:focus:/.test(id)||/экраны|раскладка|клавиатура|доступность|мусорные строки|покрытие css/i.test(group)){
const detail=row.detail||"";
if(/ошибка javascript/i.test(detail))return "js";
if(/^(?:[^\n]*перекрыт|[^\n]*горизонтальн|[^\n]*обрезка|[^\n]*цели|[^\n]*без имени|[^\n]*пустой)/im.test(detail))return "layout";
if(/контраст|фон не однотонный|фон меняется при наложении/i.test(detail)||/ниже порога/i.test(row.value||""))return "contrast";
return "layout";
}
if(/код|pwa|метаданные|скорость/.test(group.toLowerCase()))return "other";
return "functions";
}
function admHealthScore(rows,weights=admHealthWeights()) {
const groups=Object.fromEntries(ADM_HEALTH_WEIGHTS.map(([key,label,,critical])=>[key,{key,label,critical,weight:weights[key],ok:0,warn:0,bad:0,skip:0,minus:0}]));
let checked=0,total=0;
for(const row of rows){
if(!ADM_ST.includes(row.status))continue;
const stats=groups[admHealthGroup(row)];
stats[row.status]++;total++;
if(row.status!=="skip")checked++;
}
const all=Object.values(groups);
for(const group of all)group.minus=(group.bad+group.warn/3)*group.weight;
const deducted=all.reduce((sum,group)=>sum+group.minus,0);
const cap=all.some(group=>group.critical&&group.bad>0)?79:100;
const score=checked?Math.min(cap,Math.max(0,Math.round((100-deducted)*100)/100)):null;
const coverage=total?Math.floor(100*checked/total):0;
const level=score==null?["Нет оценённых проверок","skip"]:score<35?["Критично","bad"]:score<60?["Шатко","warn"]:
score<80?["Нормально","warn"]:score<95?["Хорошо","ok"]:["Отлично","ok"];
return {score,coverage,checked,total,incomplete:!total||checked*100<total*60,level,cap,deducted,groups:all};
}
function admHealthImpact(row) {
if(row.screen||row.theme)return {screen:row.screen,theme:row.theme};
const id=(row.id||"").split(":");
if(id[0]==="layout")return {screen:id[3],theme:id[2]};
if(["theme-font","theme-fps","theme-fx"].includes(id[0]))return {theme:id[1]};
if(["rect","strings"].includes(id[0]))return {screen:id[id.length-1],theme:id[id.length-2]};
if(id[0]==="analysis"&&id[1]==="focus")return {screen:id[id.length-1],theme:id[id.length-2]};
if(id[0]==="budget"&&id[1]==="fps")return {theme:id[2]};
return {};
}
const ADM_HEALTH_ISSUES=[
["js",/Ошибка JavaScript/i,"Ошибки JavaScript",3,"Исключения могут остановить обработчики экрана"],
["overflow",/горизонтальная прокрутка|переполнение/i,"Горизонтальное переполнение",2,"Часть элементов может выйти за границы экрана"],
["overlap",/перекрыты элементы|фон закрывает/i,"Перекрытия элементов",2,"Кнопки могут перестать принимать нажатия"],
["small",/цели меньше|мелкие цели/i,"Мелкие цели",1,"По элементам сложнее попасть с телефона"],
["names",/без имени|пустая подпись/i,"Элементы без имени",1,"Управление сложнее с экранным диктором"],
["clip",/обрезка текста/i,"Обрезка текста",2,"Могут пропасть важные части подписи"],
["image",/битые картин/i,"Битые изображения",2,"Карточки теряют постеры и оформление"],
["empty",/пустой экран|пустой обязательный блок/i,"Пустые экраны и блоки",3,"Экран может не показать данные или действия"],
["contrast",/\d[.,]\d+\/(?:3|4\.5)|низкий контраст|[1-9]\d* ниже порога/i,"Недостаточный контраст",1,"Текст труднее прочитать"],
["background",/фон не однотонный|фон меняется при наложении/i,"Контраст на сложном фоне",2,"Нужна проверка читаемости на градиентах и изображениях"],
["leak",/утеч/i,"Утечки ресурсов",3,"Повторные переходы могут замедлять сайт"]
];
function admHealthTasks(rows,weights=admHealthWeights()) {
const tasks=new Map(),known=Object.fromEntries(ADM_HEALTH_WEIGHTS.map(([id,label])=>[id,label]));
for(const row of rows){
if(row.status!=="bad"&&row.status!=="warn")continue;
const detail=(row.detail||"").split("\n");
const candidates=detail.length&&detail.some(Boolean)?detail:[row.value||""];
let issues=ADM_HEALTH_ISSUES.filter(([,re])=>candidates.some(line=>re.test(line)));
const group=admHealthGroup(row),{screen,theme}=admHealthImpact(row);
if(!issues.length)issues=[group==="leaks"?ADM_HEALTH_ISSUES[ADM_HEALTH_ISSUES.length-1]:
[row.id||row.name,null,row.name||known[group],group==="speed"?2:3,
group==="speed"?"Замер вышел за допустимый диапазон":"Проверка выявила сбой в группе «"+known[group]+"»"]];
for(const [id,re,title,effort,reason] of issues){
const category=id==="js"?"js":id==="contrast"||id==="background"?"contrast":
["overflow","overlap","small","names","clip","image","empty"].includes(id)?"layout":group;
const task=tasks.get(id)||{id,title,effort,reason,category,bad:0,warn:0,screens:new Set(),themes:new Set(),where:new Set(),samples:[]};
task[row.status]++;
if(screen)task.screens.add(screen);
if(theme)task.themes.add(theme);
if(row.where)task.where.add(row.where);
const example=re?candidates.find(line=>re.test(line)):row.value;
if(example&&task.samples.length<4&&!task.samples.includes(example))task.samples.push(example);
tasks.set(id,task);
}
}
return [...tasks.values()].map(task=>{
const nScreens=task.screens.size,nThemes=task.themes.size,weight=weights[task.category];
const priority=weight*Math.max(1,nScreens)*Math.max(1,nThemes)/task.effort;
return {...task,nScreens,nThemes,weight,priority,screens:[...task.screens],themes:[...task.themes],where:[...task.where].slice(0,4)};
}).sort((a,b)=>b.priority-a.priority||b.bad-a.bad||a.title.localeCompare(b.title,"ru")).slice(0,5);
}
function admHealthCompactRow(row) {
const safe=__adm.log.text;
const source=admHealthImpact(row);
return {id:safe(row.id,120),name:safe(row.name,150),group:safe(row.group,90),status:row.status,
where:row.status==="bad"||row.status==="warn"?safe(row.where,130):"",
value:safe(row.value,140),detail:row.status==="bad"||row.status==="warn"?
String(row.detail||"").split("\n").slice(0,8).map(line=>safe(line,120)).join("\n"):"",
mode:safe(row.mode,12),screen:source.screen,theme:source.theme};
}
function admHealthRecords() {
const data=admSafeRead("adm:health",{});
return {history:Array.isArray(data?.history)?data.history:[],batches:data?.batches&&typeof data.batches==="object"?data.batches:{}};
}
function admHealthFingerprint() {return {build:__adm.log.build,cache:__adm.log.expectedCache,active:__adm.log.sw||""};}
function admHealthJournal() {
if(!__adm.log.enabled)return [{id:"health:js:journal",name:"Журнал JavaScript",group:"Ошибки JavaScript",status:"skip",value:"Журнал выключен"}];
const byIssue=admLogGroups(__adm.log.rows.filter(row=>["error","promise","console"].includes(row.k)&&row.build===__adm.log.build));
if(!byIssue.length)return [{id:"health:js:journal",name:"Журнал JavaScript",group:"Ошибки JavaScript",status:"ok",value:"Ошибок текущей сборки нет"}];
return byIssue.map(({key,row,count})=>({
id:"health:js:"+key,name:admLogKinds[row.k]||"Ошибка JavaScript",group:"Ошибки JavaScript",status:"bad",
where:admLogWhere(row),value:"×"+count+" · "+row.m,detail:"Ошибка JavaScript · "+row.m,
screen:row.view,theme:row.theme
}));
}
function admHealthCurrent(records=admHealthRecords()) {
const batches=Object.values(records.batches).filter(batch=>batch?.build===__adm.log.build&&Array.isArray(batch.rows)).sort((a,b)=>a.t-b.t);
const rows=new Map();
for(const batch of batches){
for(const row of batch.rows){
const key=row.id+"|"+(row.mode||batch.mode);
const prior=rows.get(key);
if(!prior||row.status!=="skip"||prior.status==="skip")rows.set(key,row);
}
}
if(batches.length)for(const row of admHealthJournal())rows.set(row.id,row);
return {rows:[...rows.values()],sources:[...new Set(batches.map(batch=>ADM_HEALTH_SOURCES[batch.source]||batch.source))]};
}
const ADM_HEALTH_ACH=[
["first","Первый зелёный прогон",[1],"Подробный самотест на настоящих данных без красных и жёлтых"],
["streak","Серия зелёных прогонов",[3,10,30],"Максимальная непрерывная серия подробных зелёных самотестов"],
["week","Неделя без красных",[7],"Семь календарных дней подряд с подробным самотестом без красных"],
["hunter","Охотник на баги",[5,25,100],"Красная проверка стала зелёной при повторе в том же подробном режиме"],
["themes","Все 18 тем в зелёном",[18],"Вся подробная матрица ПК на текущем сайте без красных, жёлтых и пропусков"],
["journal","Чистый журнал",[1],"Журнал включён и пуст до и после подробного самотеста"],
["chaos","Обезьяна не сломала сайт",[1],"180 секунд хаоса на изолированном стенде с зелёным результатом"],
["budget","В бюджете скорости",[1],"Подробный замер текущего сайта. Все бюджеты оценены и зелёные"]
];
function admHealthAchState(raw=admSafeRead("adm:ach",{})) {
return {progress:{...raw?.progress},awards:{...raw?.awards},days:{...raw?.days},fixed:{...raw?.fixed},
previous:{...raw?.previous},streak:Number(raw?.streak)||0};
}
function admHealthAdvance(state,entry,rows) {
const progress=state.progress;
const actual=rows.filter(row=>row.status!=="skip").length;
const realDeep=entry.mode==="real"&&entry.level==="deep"&&entry.complete&&rows.length>0&&actual*100>=rows.length*60;
const clean=entry.jsClean!==false&&rows.every(row=>row.status==="ok"||row.status==="skip");
if(realDeep&&(entry.source==="test"||entry.source==="full")){
state.streak=clean?state.streak+1:0;
if(clean)progress.first=1;
progress.streak=Math.max(progress.streak||0,state.streak);
const day=admHealthDay(entry.t),red=entry.jsClean===false||rows.some(row=>row.status==="bad");
state.days[day]=state.days[day]!==false&&!red;
for(const key of Object.keys(state.days))if(Number(key)<day-30)delete state.days[key];
let chain=0;
for(let n=day;state.days[n]===true;n--)chain++;
progress.week=Math.max(progress.week||0,chain);
if(entry.journalClean)progress.journal=1;
}
if(realDeep&&["test","full","themes","budget"].includes(entry.source)){
const comparable=entry.source+":"+entry.mode;
const bad=new Set(state.previous[comparable]||[]);
for(const row of rows)if(row.status==="ok"&&bad.has(row.id))state.fixed[comparable+":"+row.id]=true;
for(const row of rows){
if(row.status==="bad")bad.add(row.id);
else if(row.status==="ok"||row.status==="warn")bad.delete(row.id);
}
state.previous[comparable]=[...bad];
progress.hunter=Object.keys(state.fixed).length;
}
if(realDeep&&(entry.source==="themes"||entry.source==="full")){
const layout=new Map(rows.filter(row=>row.id?.startsWith("layout:")).map(row=>[row.id,row.status]));
const passed=admThemeIds().filter(theme=>ADM_THEME_SCENES.every(([screen])=>layout.get("layout:desktop:"+theme+":"+screen)==="ok")).length;
progress.themes=Math.max(progress.themes||0,passed);
}
if(realDeep&&(entry.source==="budget"||entry.source==="full")){
const budgets=new Map(rows.filter(row=>row.id?.startsWith("budget:")).map(row=>[row.id,row.status]));
if(admBudgetDefs().every(([id])=>budgets.get("budget:"+id)==="ok"))progress.budget=1;
}
if(entry.complete&&entry.chaosAllowed&&rows.some(row=>row.id==="stress:chaos"&&row.status==="ok"))progress.chaos=1;
const earned=[];
for(const [key,title,levels] of ADM_HEALTH_ACH){
for(const [index,target] of levels.entries()){
const id=key+":"+target;
if((progress[key]||0)<target||state.awards[id])continue;
state.awards[id]=entry.t;
earned.push({title,target,medal:["Бронза","Серебро","Золото"][index]});
}
}
return earned;
}
function admHealthJournalStart() {
const log=__adm.log;
return {enabled:log.enabled,clean:!log.rows.length,changed:log.healthRevision||0,
stable:Date.now()-admSafeRead("adm:health:journal-change",0)>=ADM_HEALTH_DAY};
}
let admHealthLive=null;
function admHealthCommit(source,results,options={}) {
if(options.aborted||!results?.length)return;
const fingerprint=admHealthFingerprint();
const safeRows=results.filter(row=>ADM_ST.includes(row.status)).map(admHealthCompactRow);
if(!safeRows.length)return;
const records=admHealthLive?.storageFailed?admHealthLive:admHealthRecords();
const since=options.journalStart;
admHealthLive=records;
const entry={...fingerprint,t:Date.now(),source,level:options.level||admLevel(),mode:options.mode||"stub",
complete:options.complete!==false,chaosAllowed:options.chaosAllowed===true,jsClean:!admHealthJournal().some(row=>row.status==="bad"),journalClean:Boolean(since?.enabled&&since.clean&&since.stable&&
__adm.log.enabled&&!__adm.log.rows.length&&since.changed===(__adm.log.healthRevision||0))};
const scope=options.scope||source;
for(const [key,batch] of Object.entries(records.batches))if(batch.build!==fingerprint.build)delete records.batches[key];
const batchKey=scope+":"+entry.mode;
const old=records.batches[batchKey];
const storedRows=new Map((options.complete===false||options.merge?old?.rows||[]:[]).map(row=>[row.id,row]));
for(const row of safeRows)storedRows.set(row.id,row);
records.batches[batchKey]={...entry,rows:[...storedRows.values()]};
const full=admHealthCurrent(records),summary=admHealthScore(full.rows);
records.history=[...records.history,{t:entry.t,source,level:entry.level,mode:entry.mode,...fingerprint,
score:summary.score,coverage:summary.coverage,checked:summary.checked,total:summary.total}].slice(-24);
delete records.storageFailed;
try {localStorage.setItem("adm:health",JSON.stringify(records));}
catch(_){records.storageFailed=true;}
try{
const state=admHealthAchState();
const earned=admHealthAdvance(state,entry,safeRows);
localStorage.setItem("adm:ach",JSON.stringify(state));
if(earned.length&&admUi.get("healthAchievements",true))toast(earned.length===1?
earned[0].medal+" · "+earned[0].title:"Достижения администратора: "+earned.length);
}catch(_){records.achStorageFailed=true;}
const reminder=document.querySelector("#admHealthReminder");
if(reminder)reminder.innerHTML="";
if(admTab==="health"&&!$("#adm").hidden)admHealthPane($("#admBody"));
}
function admHealthState() {
const records=admHealthLive?.storageFailed?admHealthLive:admHealthRecords();
const data=admHealthCurrent(records);
return {...data,summary:admHealthScore(data.rows),tasks:admHealthTasks(data.rows),history:records.history};
}
function admHealthExport() {
const {summary,tasks,history,sources}=admHealthState();
return {summary,tasks,history,sources,achievements:admHealthAchState().awards};
}
function admHealthReport() {
const {summary,tasks}=admHealthState();
if(!summary.total)return [];
return ["","Здоровье сайта · "+(summary.score??"—")+"/100 · покрытие "+summary.coverage+"%"+
(summary.incomplete?" · неполная оценка":""),
...summary.groups.filter(group=>group.minus).map(group=>group.label+" · −"+group.minus.toFixed(2)),
...tasks.map((task,i)=>(i+1)+". "+task.title+" · приоритет "+task.priority.toFixed(2))];
}
let admHealthReminderDay=null;
function admHealthNotice(last,now,fingerprint) {
if(!last?.t)return "Прогонов ещё не было.";
const days=Math.max(0,admHealthDay(now)-admHealthDay(last.t));
const changes=[];
if(last.build&&last.build!==fingerprint.build)changes.push("index.html");
if(last.cache&&last.cache!==fingerprint.cache||last.active&&fingerprint.active&&last.active!==fingerprint.active)changes.push("версия sw.js");
if(!changes.length&&days<7)return "";
return "Последний прогон: "+days+" дн. назад."+(changes.length?" С тех пор изменились: "+changes.join(" и ")+".":"");
}
function admHealthReminder(host) {
if(!host||!host.isConnected||$("#adm").hidden)return;
const now=Date.now(),day=admHealthDay(now);
if(admHealthReminderDay===day||admSafeRead("adm:health:reminder",null)===day)return;
const history=(admHealthLive?.storageFailed?admHealthLive:admHealthRecords()).history;
const cached=admSafeRead("adm:run:last",{});
const last=history[history.length-1]||(cached.t?{t:cached.t,build:cached.key?.split("-")[0]}:null);
const content=admHealthNotice(last,now,admHealthFingerprint());
if(!content)return;
admHealthReminderDay=day;
admSafeWrite("adm:health:reminder",day);
host.innerHTML='<div class="adm-bar" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>'+esc(content)+'</span>'+
'<button class="ab" data-health-reminder="go">Быстрый прогон сейчас</button><button class="ab" data-health-reminder="later">Позже</button></div>';
host.onclick=e=>{
const button=e.target.closest("[data-health-reminder]");
if(!button)return;
host.innerHTML="";
if(button.dataset.healthReminder!=="go")return;
admUi.set("runLevel","quick");$("#admRunLevel").value="quick";admShow("full",{autorun:true});
};
}
function admHealthChart(history) {
const points=history.filter(entry=>Number.isFinite(entry.score)).slice(-16);
if(!points.length)return '<p class="hint">График появится после первого прогона.</p>';
const pos=points.map((entry,index)=>[40+index*(560/Math.max(1,points.length-1)),118-entry.score*1.02]);
return '<svg role="img" aria-label="Здоровье по последним прогонам" viewBox="0 0 632 139" style="width:min(100%,680px);height:auto;color:var(--acc)">'+
'<path d="M39 16H601M39 67H601M39 118H601" stroke="currentColor" opacity=".35" fill="none"/>'+
'<g fill="currentColor" font-size="12"><text x="6" y="20">100</text><text x="13" y="71">50</text><text x="20" y="122">0</text></g>'+
'<polyline fill="none" stroke="currentColor" stroke-width="2" points="'+pos.map(pair=>pair.join(",")).join(" ")+'"/>'+
pos.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="currentColor"><title>'+
esc(new Date(points[i].t).toLocaleString()+" · "+points[i].score+"/100 · "+points[i].coverage+"%")+'</title></circle>').join("")+'</svg>'+
'<details><summary>Замеры по прогонам</summary>'+points.slice().reverse().map(entry=>admRow(
esc(new Date(entry.t).toLocaleString()+" · "+(ADM_HEALTH_SOURCES[entry.source]||entry.source)),
entry.score+"/100 · покрытие "+entry.coverage+"%")).join("")+'</details>';
}
function admHealthTaskPrompt(task) {
return admAiPrompt({id:"health:"+task.id,name:task.title,group:ADM_HEALTH_WEIGHTS.find(([id])=>id===task.category)?.[1],
status:task.bad?"bad":"warn",expect:task.reason,value:"Красных "+task.bad+", жёлтых "+task.warn,
where:[...task.where,...task.screens.map(admThemeSceneName),...task.themes.map(admAnalysisThemeName)].join(" · "),
detail:task.samples.join("\n")});
}
function admHealthPane(body) {
const {summary,tasks,history,sources}=admHealthState();
const state=admHealthAchState(),achOn=admUi.get("healthAchievements",true),
effort=["","Простое","Среднее","Сложное"];
const measure=value=>Number.isInteger(value)?String(value):value.toFixed(2);
body.innerHTML='<style id="admHealthCss">.adm-health-table{border-collapse:collapse;width:100%;text-align:left}.adm-health-table td,.adm-health-table th{padding:6px;border-bottom:1px solid var(--line)}.adm-health-table input{width:6rem}.adm-health-score{font-size:2rem;font-weight:800}.adm-health-ach{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px}.adm-health-ach progress{width:100%;accent-color:var(--acc)}.adm-health-medal{font-weight:700;border:1px solid currentColor;border-radius:5px;padding:3px 6px;display:inline-block;margin-right:5px}.adm-health-medal[data-rank="0"]{color:#bb7848}.adm-health-medal[data-rank="1"]{color:#8d9cb5}.adm-health-medal[data-rank="2"]{color:#c69825}</style>'+
'<section class="adm-card"><h3>Здоровье сайта</h3><p class="adm-health-score '+summary.level[1]+'">'+
(summary.score??"—")+' / 100</p><p>'+summary.level[0]+(summary.incomplete?' · <b>Неполная оценка</b>':'')+
'</p><p>Покрытие запланированных проверок '+summary.coverage+'% ('+summary.checked+' из '+summary.total+')'+
(sources.length?' · '+esc(sources.join(", ")):'')+'</p>'+
'<p class="hint">100 минус вес за каждую красную и треть веса за каждую жёлтую. Пропуски снижают покрытие. '+
'Красная критичная проверка ограничивает итог 79 баллами.</p>'+
(summary.score==null?'':'<p>Вычтено '+measure(summary.deducted)+' баллов · действует потолок '+summary.cap+'</p>')+
(admHealthLive?.storageFailed?'<p class="warn">Места для сохранения истории не хватило. Текущий итог доступен до перезагрузки.</p>':'')+
'<details><summary>Разбор оценки и веса</summary><form data-health-weights><table class="adm-health-table"><thead><tr><th>Группа</th><th>Вес красной</th>'+
'<th>Зелёных</th><th>Жёлтых</th><th>Красных</th><th>Пропущено</th><th>Вычтено</th></tr></thead><tbody>'+
summary.groups.map(group=>'<tr><th scope="row">'+esc(group.label)+(group.critical?' · критичная':'')+'</th>'+
'<td><input type="number" min="0" max="100" step="0.01" required aria-label="Вес '+esc(group.label)+'" name="'+group.key+'" value="'+group.weight+'"></td>'+
'<td>'+group.ok+'</td><td>'+group.warn+'</td><td>'+group.bad+'</td><td>'+group.skip+'</td><td>'+measure(group.minus)+'</td></tr>').join("")+
'</tbody></table><div class="adm-bar"><button class="ab" type="submit">Сохранить веса</button>'+
'<button class="ab" type="button" data-health-reset>Веса по умолчанию</button><span class="hint" role="status" data-health-status></span></div></form></details></section>'+
'<section class="adm-card"><h3>Что чинить первым</h3><p class="hint">Приоритет = вес × экраны × темы ÷ усилие. Множитель без данных равен 1. Усилие — от 1 до 3.</p>'+
(tasks.length?tasks.map((task,index)=>'<article class="adm-card"><h4>'+esc(task.title)+'</h4><p>'+esc(task.reason)+'</p>'+
'<p>Приоритет '+measure(task.priority)+' · усилие '+effort[task.effort].toLowerCase()+' · красных '+task.bad+' · жёлтых '+task.warn+
' · экранов '+(task.nScreens||"—")+' · тем '+(task.nThemes||"—")+'</p>'+
(task.where.length?'<p class="hint">Где искать · '+esc(task.where.join(" · "))+'</p>':'')+
(task.samples.length?'<details><summary>Примеры</summary><ul>'+task.samples.map(line=>'<li>'+esc(line)+'</li>').join("")+'</ul></details>':'')+
'<button class="ab" data-health-task="'+index+'">Скопировать запрос для ИИ</button></article>').join(""):'<p class="hint">После проверки здесь появятся найденные проблемы.</p>')+'</section>'+
'<section class="adm-card"><h3>История здоровья</h3>'+admHealthChart(history)+'</section>'+
'<section class="adm-card"><h3>Достижения администратора</h3><label><input type="checkbox" data-health-ach '+(achOn?'checked':'')+'> Показывать достижения</label>'+
(admHealthLive?.achStorageFailed?'<p class="warn">Не удалось сохранить достижения в браузере.</p>':'')+
(achOn?'<div class="adm-health-ach">'+ADM_HEALTH_ACH.map(([key,title,levels,how])=>{
const value=state.progress[key]||0,target=levels.find(n=>n>value)||levels[levels.length-1];
return '<article class="adm-card"><h4>'+esc(title)+'</h4><p class="hint">'+esc(how)+'</p>'+
'<progress value="'+Math.min(value,target)+'" max="'+target+'" aria-label="'+esc(title)+'"></progress><p>'+value+' / '+target+'</p>'+
levels.map((n,i)=>state.awards[key+":"+n]?'<span class="adm-health-medal" data-rank="'+i+'">'+["Бронза","Серебро","Золото"][i]+'</span>':'').join("")+'</article>';
}).join("")+'</div>':'')+'</section>';
const form=body.querySelector("[data-health-weights]");
form.onsubmit=e=>{
e.preventDefault();
const next=Object.fromEntries(ADM_HEALTH_WEIGHTS.map(([key])=>[key,form.elements.namedItem(key).valueAsNumber]));
try {
localStorage.setItem("adm:health:weights",JSON.stringify(next));
admHealthPane(body);
body.querySelector("[data-health-weights]").parentElement.open=true;
body.querySelector("[data-health-status]").textContent="Веса сохранены";
} catch(_){body.querySelector("[data-health-status]").textContent="Не удалось сохранить веса";}
};
body.onchange=e=>{
if(!e.target.matches("[data-health-ach]"))return;
admUi.set("healthAchievements",e.target.checked);
admHealthPane(body);
body.querySelector("[data-health-ach]").focus();
};
body.onclick=e=>{
const button=e.target.closest("button");
if(!button)return;
if(button.hasAttribute("data-health-reset")){
try{localStorage.removeItem("adm:health:weights");admHealthPane(body);body.querySelector("[data-health-weights]").parentElement.open=true;}
catch(_){body.querySelector("[data-health-status]").textContent="Не удалось удалить сохранённые веса";}
}else if(button.dataset.healthTask!==undefined){
const task=tasks[Number(button.dataset.healthTask)];
if(task)admCopy(admHealthTaskPrompt(task)).then(ok=>toast(ok?"Запрос для ИИ скопирован":"Не удалось скопировать"));
}
};
}
/* ADM:health END */
/* ADM:final-release START */
const ADM_TABS=[["full","Полная проверка"],["release","Выкладка"],["health","Здоровье"],["screens","Экраны"],
["speed","Скорость"],["errors","Ошибки"],["test","Самотест"],["a11y","Доступность"],["code","Код"],
["stress","Стресс"],["analysis","Анализ"],["tools","Инструменты"],["feedback","Обратная связь"]];
const ADM_FULL_STAGES=[
["test","Самотест"],["chaos","Хаос"],["strings","Мусорные строки"],["focus","Клавиатура и фокус"],
["code","Код и покрытие CSS"],["stress","Стресс-профили и сценарии"],["leaks","Утечки"],
["data","Аномалии данных"],["budget","Бюджеты"],["rect","Отпечаток раскладки"],["themes","Темы и экраны"],
["a11y","Доступность"],["speed","Скорость"],["pwa","Manifest, иконки и Service Worker"]
];
const ADM_FULL_STAGE_NAMES=Object.fromEntries(ADM_FULL_STAGES);
function admFullKey(e) {
const panel=$("#adm");
if(!panel||panel.hidden||document.querySelector("dialog[open]")||e.defaultPrevented||e.isComposing)return;
if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();admClose();return;}
if(e.altKey||e.metaKey)return;
if(e.ctrlKey&&e.key==="Enter"&&!e.target?.closest?.("textarea,[contenteditable]")){
const primary=panel.querySelector('#admBody [data-full-start],#admRun,#admBody [data-theme-action="start"],#admBody [data-stress="run"]');
if(primary&&!primary.disabled){e.preventDefault();e.stopImmediatePropagation();primary.click();}
}else if(!e.ctrlKey&&!e.target?.closest?.("input,textarea,select,[contenteditable]")){
const index=e.shiftKey?(e.code==="Digit1"?10:e.code==="Digit2"?11:-1):
/^[0-9]$/.test(e.key)?(e.key==="0"?9:Number(e.key)-1):-1;
const id=ADM_TABS[index]?.[0];
if(id){e.preventDefault();e.stopImmediatePropagation();admShow(id);}
}
}
function admFullGuard(error) {
const panel=$("#adm");
if(!panel)return;
admCancelRun();
admTab=admTab==="full"?"health":"full";
panel.querySelectorAll("iframe").forEach(frame=>frame.remove());
const detail=__adm.log.text(error?.stack||error?.message||String(error),1800);
panel.hidden=false;
document.body.style.overflow="hidden";
panel.innerHTML='<section class="adm-card adm-crash" role="alert"><h2>Панель упала</h2><pre></pre>'+
'<div class="adm-bar"><button type="button" class="ab" data-adm-crash-copy>Скопировать</button>'+
'<button type="button" class="ab" data-adm-crash-close>Закрыть панель</button></div><p role="status"></p></section>';
panel.onclick=()=>{};
panel.querySelector("pre").textContent=detail;
panel.querySelector("[data-adm-crash-copy]").onclick=async()=>{
panel.querySelector("[role=status]").textContent=await admCopy(detail)?"Ошибка скопирована":"Выделите текст ошибки и скопируйте вручную";
};
panel.querySelector("[data-adm-crash-close]").onclick=()=>admClose();
}
function admFullNumber(id,name,value,good,bad,unit) {
return {id,name,group:"Скорость",status:admTrendStatus(value,good,bad),
value:Number.isFinite(value)?(Math.round(value*1000)/1000)+" "+unit:"Нет замера",
expect:"Хорошо до "+good+" "+unit+" · красное выше "+bad+" "+unit,where:"PerformanceObserver, __adm.vit"};
}
function admFullSpeedRows() {
const vit=__adm.vit,nav=performance.getEntriesByType("navigation")[0];
return [
admFullNumber("full:speed:ttfb","TTFB",nav?.responseStart,800,1800,"мс"),
admFullNumber("full:speed:fcp","FCP",vit.fcp,1800,3000,"мс"),
admFullNumber("full:speed:lcp","LCP",vit.lcp,2500,4000,"мс"),
admFullNumber("full:speed:cls","CLS",window.PerformanceObserver?.supportedEntryTypes?.includes("layout-shift")?vit.cls:null,.10,.25,""),
admFullNumber("full:speed:inp","≈INP",vit.inp||null,200,500,"мс")
];
}
const ADM_FULL_KEYS={mv:"Фильм",dlg:"Оценка",set:"Настройки",thm:"Темы",games:"Игры",wheel:"Колесо",tour:"Экскурсия",keys:"Горячие клавиши",buttons:"Enter и Space"};
function admFullKeyboardChecks(quick) {
return Object.entries(ADM_FULL_KEYS).filter(([kind])=>!quick||["mv","set","keys","buttons"].includes(kind)).map(([kind,name])=>({
id:"analysis:keyboard:"+kind,name,group:"Клавиатура",mode:"stub",where:"Фокус и клавиши · "+kind,timeout:9500,
run:ctx=>admInPreferencesFrame(ctx,admKbControls,{kind},{stress:true})
}));
}
function admFullConfig(level) {
const quick=level==="quick",pick=level==="pick";
const themes=admThemeIds();
const allowed=ADM_THEME_SCENES.map(([id])=>id);
return {level,mode:admUi.get("fullMode","stub"),phone:!quick&&admUi.get("phone",false),
stages:pick?admUi.get("fullStages",ADM_FULL_STAGES.map(([id])=>id)):ADM_FULL_STAGES.map(([id])=>id),
themes:pick?admUi.get("fullThemes",themes).filter(id=>themes.includes(id)):themes,
scenes:pick?admUi.get("fullScenes",ADM_THEME_QUICK).filter(id=>allowed.includes(id)):
quick?ADM_THEME_QUICK:allowed,
seconds:quick?30:pick?admUi.get("fullChaos",30):180};
}
function admFullRenderJobs(config,action,ctx,shared) {
const base=new Set(ADM_SCREENS.map(([id])=>id));
const screens=config.level==="pick"?config.scenes:config.scenes.filter(id=>base.has(id));
const targets=config.level==="quick"?["auto","dark","light"]:config.themes;
const devices=config.phone&&action!=="focus"&&action!=="a11y"?["desktop","phone"]:["desktop"];
const ignore=new Set(admSafeRead(ADM_ANALYSIS_IGNORE,[]));
const saved=admSafeRead(ADM_ANALYSIS_PIXEL,{});
const rawPx=Number(admUi.get("analysisPx",4));
const px=Number.isFinite(rawPx)?Math.max(0,Math.min(200,rawPx)):4;
return devices.flatMap(dev=>targets.flatMap(theme=>screens.map(screen=>{
const job={dev,theme,screen,matrix:!base.has(screen)},key=admAnalysisPair(job,ctx.mode);
const name=base.has(screen)?admAnalysisLabel(job):admThemeSceneName(screen)+" · "+admAnalysisThemeName(theme)+" · "+(dev==="phone"?"390 px":"ПК");
const groups={strings:"Мусорные строки",focus:"Клавиатура",css:"Покрытие CSS",rect:"Раскладка",a11y:"Доступность"};
const id=action==="strings"||action==="rect"?action+":"+key:"analysis:"+action+":"+key;
return {id,name,layout:job,group:groups[action],timeout:21000,where:"Экран "+screen+" · "+theme,run:async local=>{
const frame=await local.frameFor(dev);
await admLayoutGo(frame,job,local);
frame.w.scrollTo(0,0);
const {d,w}=frame;
if(action==="strings"){
const hits=admAnalysisStrings(d,w,ignore);
return {status:hits.length?"warn":"ok",value:hits.length+" совпадений",detail:hits.slice(0,10).map(hit=>hit.why+" · "+hit.key+" · "+hit.text).join("\n")};
}
if(action==="focus")return admKbFocus(d,w);
if(action==="css"){admAnalysisCssRules(d,shared.css);return "Источник CSS проверен";}
if(action==="rect"){
const shape=admAnalysisRects(d,w),old=saved[key];
if(!old)return {status:"skip",value:"Эталон ещё не сохранён · элементов "+shape.length};
const changes=admAnalysisRectDiff(old.rows,shape,px);
return {status:changes.length?"warn":"ok",value:changes.length+" изменений · допуск "+px+" px",
detail:changes.slice(0,12).map(change=>change.key+" · "+change.why).join("\n")};
}
const result=admAudit(d,w,false),lang=d.documentElement.lang;
const pos=[...d.querySelectorAll("[tabindex]")].filter(el=>el.tabIndex>0&&admAnalysisVisible(el,w)).length;
return {status:result.dupIds.length||!lang?"bad":result.noName||pos||result.noAlt?"warn":"ok",
value:"Без имени "+result.noName+" · без alt "+result.noAlt+" · tabindex > 0: "+pos+" · дубли ID "+result.dupIds.length,
detail:[...result.dupIds,...result.noNameEx].join(" · ")};
}};
})));
}
function admFullMissing(id,name,group,value) {return {id,name,group,status:"skip",value,detail:"",where:name};}
function admFullNormalize(row,stage,mode) {
const safe=__adm.log.text;
return {id:safe(row.id,150),name:safe(row.name,160),group:safe(row.group||ADM_FULL_STAGE_NAMES[stage],100),
status:ADM_ST.includes(row.status)?row.status:"skip",value:safe(row.value,400),
detail:String(row.detail||"").split("\n").slice(0,20).map(line=>safe(line,240)).join("\n"),
where:safe(row.where,250),expect:safe(row.expect,240),mode:row.mode||mode,stage,ms:Number(row.ms)||0};
}
async function admFullCode(ctx) {
const code=admAnalyzeText(await admFetchCode(ctx.signal));
admR.code=code;
const duplicated=[...code.functions,...code.lexical];
return {status:duplicated.length?"bad":code.calls.length||code.missingIds.length?"warn":"ok",
value:duplicated.length+" дублей · возможных отсутствующих функций "+code.calls.length+" · возможных ID "+code.missingIds.length,
detail:[...duplicated.map(row=>"Дубль · "+row.name),...code.calls.map(row=>"Вызов · "+row.name+" · строка "+row.line),
...code.missingIds.map(row=>"ID · "+row.name+" · строка "+row.line)].join("\n")};
}
function admFullPwaChecks() {
return [{
id:"full:pwa:manifest",name:"Manifest и иконки",group:"PWA",timeout:25000,where:"manifest.webmanifest, PNG",
run:async()=>{const status=await admManifestCheck();const icon=document.querySelector('link[rel="apple-touch-icon"][href]');
if(!icon)throw Error("Нет ссылки на Apple Touch Icon");
await admPng(new URL(icon.getAttribute("href"),location.href),180,180);
return status+" · Apple 180×180";}
},{
id:"full:pwa:worker",name:"Файл и активный Service Worker",group:"PWA",timeout:12000,where:"sw.js и его регистрация",
run:async()=>{const raw=await(await admFetchLocal("sw.js")).text();
const found=/\bconst\s+C\s*=\s*["'](kadry-v[\w.-]+)["']/.exec(raw)?.[1];
if(found!==__adm.log.expectedCache)throw Error("У HTML "+__adm.log.expectedCache+", в sw.js "+(found||"нет версии"));
return admWorkerCheck();}
}];
}
async function admFullExecute(config,ctl,onProgress) {
const signal=ctl.signal,ctx={signal,mode:config.mode};
const quick=config.level==="quick",selected=ADM_FULL_STAGES.filter(([id])=>config.stages.includes(id));
const themes=config.themes,rows=[],stages=[];
const journal=admHealthJournalStart(),journalRevision=__adm.log.healthRevision||0;
const run={...config,build:__adm.log.build,cache:__adm.log.expectedCache,active:__adm.log.sw||"",id:Date.now()+"-"+Math.random().toString(36).slice(2,8),
started:Date.now(),page:location.pathname,rows,stages,js:[],jsCount:0,aborted:false};
const observe=event=>{
const row=event.detail;
if(!["error","promise","console"].includes(row.k))return;
run.jsCount++;
if(run.js.length<160)run.js.push({kind:row.k,value:row.m,where:admLogWhere(row)});
};
const shared={css:new Map(),themeCells:new Map()};
const stress=admStressChecks({level:quick?"quick":"deep",seconds:config.seconds});
const surface=document.createElement("div");
surface.className="adm-fr";surface.setAttribute("aria-hidden","true");
surface.style.cssText="position:fixed;right:14px;bottom:14px;width:min(460px,40vw);z-index:2147483000;pointer-events:none";
const modeLabel=()=>ctx.mode==="real"?"Текущий сайт":"Заглушки";
const stageJobs=async id=>{
if(id==="test"){
const all=await admTests(false);
const chosen=quick?admQuickList(all):all;
return config.stages.includes("pwa")?chosen.filter(check=>!["Manifest и иконки","PWA: версия кэша Service Worker"].includes(check.name)):chosen;
}
if(id==="chaos")return stress.filter(check=>check.id==="stress:chaos");
if(id==="stress")return stress.filter(check=>!/^stress:(?:chaos|leak:)/.test(check.id));
if(id==="leaks")return stress.filter(check=>check.id.startsWith("stress:leak:"));
if(id==="data")return admAnalysisChecks();
if(id==="pwa")return admFullPwaChecks();
if(id==="code"){
admAnalysisCssRules(document,shared.css,false);
return [{id:"full:code",name:"Статический анализ исходника",group:"Код",where:"Встроенные скрипты index.html",
timeout:10000,run:admFullCode},...admFullRenderJobs(config,"css",ctx,shared)];
}
if(id==="themes")return admThemeRows(config.level,config.phone,themes,config.scenes);
return admFullRenderJobs(config,id,ctx,shared);
};
document.addEventListener("adm-log-record",observe);
try {
for(const [index,[id,name]] of selected.entries()){
if(signal.aborted)break;
let result=[];
const started=performance.now();
const tick=(text,done=0,total=0)=>onProgress({index,total:selected.length,name,text,done,count:total});
const exec=async jobs=>{
if(!jobs.length)return;
const batch=await admRunChecks(jobs,{signal,ctx:{...ctx,themeCells:shared.themeCells},
onProgress:p=>tick(p.check?.name||p.res?.name||"",p.i+(p.phase==="done"?1:0),p.n)});
result.push(...batch.results);
};
tick(modeLabel());
try {
if(id==="speed")result.push(...admFullSpeedRows());
else if(id==="budget"){
const budget=await admAnalysisBudgetRun(ctx,quick?["auto"]:themes,(i,n,t)=>tick("FPS · "+t,i,n));
if(!signal.aborted){
const saved=admSafeRead(ADM_ANALYSIS_BUDGET,{});
for(const [key,,,lower] of admBudgetDefs()){
const item=budget.data[key];
if(Number.isFinite(item?.value)&&!saved[key])saved[key]={limit:admBudgetLimit(item.value,lower),baseline:item.value,source:item.source};
}
admAnalysisSave(ADM_ANALYSIS_BUDGET,saved);
admR.analysisBudget=budget.data;
run.budgets=admBudgetRows(budget.data,saved);
result.push(...admBudgetAsChecks(run.budgets),...budget.failures);
}
}else{
const jobs=await stageJobs(id);
await exec(jobs);
if(id==="focus"&&!signal.aborted)await exec(admFullKeyboardChecks(quick));
if(id==="code"&&!signal.aborted&&jobs.length>1)result.push(...admAnalysisCssReport(shared.css,result.some(row=>row.status==="skip"||row.status==="bad")));
if(id==="themes"&&!signal.aborted){
if(!quick)document.body.append(surface);
const offset=result.length;
await exec(admThemeDiagnostics(themes,ctx.mode,!quick,surface));
surface.remove();
const byId=new Map(result.slice(0,offset).map(row=>[row.id,row]));
const cells=jobs.map(job=>({job:job.layout,result:byId.get(job.id)||admFullMissing(job.id,job.name,job.group,"Проверка остановлена"),
pairs:shared.themeCells.get(admThemeCellKey(job.layout))?.pairs||{}}));
admR.themeMatrix=run.matrix={mode:ctx.mode,level:config.level,cells,diagnostics:result.slice(offset),
contrast:admThemeContrastTable(shared.themeCells)};
}
}
if(!result.length&&!signal.aborted)result.push(admFullMissing("full:missing:"+id,name,name,"Нет выбранных измерений этапа"));
}catch(error){
if(!signal.aborted)result.push({id:"full:stage:"+id,name,group:name,status:error instanceof AdmSkip?"skip":"bad",
value:error.message||String(error),where:"Полная проверка · "+name});
}
rows.push(...result.map(row=>admFullNormalize(row,id,ctx.mode)));
stages.push({id,name,ms:Math.round(performance.now()-started),counts:admCount(result)});
}
} finally {
document.removeEventListener("adm-log-record",observe);
surface.remove();
}
run.aborted=signal.aborted;
run.ended=Date.now();run.active=__adm.log.sw||run.active;
run.journalVerified=journal.enabled&&__adm.log.enabled&&journalRevision===(__adm.log.healthRevision||0);
run.counts=admCount(rows);run.health=admHealthScore([...rows,...admHealthJournal()]);
if(!run.aborted){
admR.checks=rows;admR.mode=run.mode;
admHealthCommit("full",rows,{level:run.level,mode:run.mode,complete:run.level!=="pick",
journalStart:journal,chaosAllowed:config.seconds===180&&config.stages.includes("chaos")});
}
return run;
}
const ADM_FULL_HISTORY="adm:full:history";
let admFullLast=null;
function admFullGetLast() {
const stored=admFullLast||admSafeRead("adm:full:last",null);
return stored?.id&&Array.isArray(stored.rows)&&Array.isArray(stored.stages)?stored:null;
}
function admFullHistory() {
const items=admSafeRead(ADM_FULL_HISTORY,[]);
return Array.isArray(items)?items.filter(item=>item&&Array.isArray(item.rows)).slice(0,10):[];
}
function admFullSummary(run) {
const releases=new Set(["full:code","full:pwa:manifest","full:pwa:worker"]);
const rows=run.rows.map(row=>{
const {id,name,status,mode,stage,group}=row;
return [id,name,status,mode,stage,group,releases.has(id)||status==="bad"||status==="warn"?__adm.log.text(row.value,150):""];
});
const {id,ended,build,cache,active,page,level,mode,counts,jsCount,journalVerified,stages}=run;
return {id,ended,build,cache,active,page,level,mode,counts,jsCount,journalVerified,stages,rows,
score:run.health.score,coverage:run.health.coverage};
}
function admFullSave(run) {
if(run.aborted)return false;
admFullLast=run;
const current=admFullSummary(run);
if(["quick","deep"].includes(current.level)){
const evidence=admSafeRead("adm:release:failures",{});
const bad=new Map((evidence.build===current.build&&Array.isArray(evidence.rows)?evidence.rows:[])
.map(row=>[row[0]+"|"+row[3],row]));
for(const row of current.rows){
const key=row[0]+"|"+row[3];
if(row[2]==="bad")bad.set(key,row);
else if(row[2]!=="skip")bad.delete(key);
}
admSafeWrite("adm:release:failures",{build:current.build,rows:[...bad.values()]});
}
const list=[current,...admFullHistory().filter(item=>item.id!==run.id)].slice(0,10);
const maxRows=26000;
while(list.length>1&&list.reduce((n,item)=>n+item.rows.length,0)>maxRows)list.pop();
while(list.length){
try{localStorage.setItem(ADM_FULL_HISTORY,JSON.stringify(list));break;}
catch(_){list.pop();}
}
if(list.length){
const matrix=run.matrix?{...run.matrix,cells:run.matrix.cells.map(({job,result})=>({job,status:result.status}))}:null;
const slim={...run,matrix,rows:run.rows.map(row=>({...row,detail:row.detail.slice(0,row.status==="bad"?1000:420)}))};
try{localStorage.setItem("adm:full:last",JSON.stringify(slim));}
catch(_){try{localStorage.removeItem("adm:full:last");}catch(_ignored){}}
}
return list.length>0;
}
function admFullLatestHistory() {
const list=admFullHistory();
if(admFullLast&&!admFullLast.aborted&&!list.some(item=>item.id===admFullLast.id))
return [admFullSummary(admFullLast),...list].sort((a,b)=>b.ended-a.ended).slice(0,10);
return list;
}
function admFullCompare(before,after) {
const left=new Map(before.rows.map(row=>[row[0]+"|"+row[3],row])),right=new Map(after.rows.map(row=>[row[0]+"|"+row[3],row]));
const rank={ok:0,warn:1,bad:2};
const worse=[],better=[];let matched=0;
for(const [key,row] of right){
const prev=left.get(key),now=rank[row[2]],old=rank[prev?.[2]];
if(now==null||old==null)continue;
matched++;
if(now>old)worse.push(row[1]+" · "+admMark(prev[2])+" → "+admMark(row[2]));
if(now<old)better.push(row[1]+" · "+admMark(prev[2])+" → "+admMark(row[2]));
}
return {matched,worse,better};
}
function admFullCacheNumber(value) {
const match=/^kadry-v(\d+)$/.exec(value||"");
return match?Number(match[1]):null;
}
function admFullKnownBad(history) {
const latest=new Map();
for(const run of history.slice().reverse()){
for(const row of run.rows){
if(row[2]==="skip")continue;
latest.set(row[0]+"|"+row[3],row);
}
}
return [...latest.values()].filter(row=>row[2]==="bad");
}
function admReleaseEvaluate(history,snapshot,current,retained=[]) {
const candidates=history.filter(item=>item.build===current.build&&item.cache===current.cache&&["quick","deep"].includes(item.level));
const latest=candidates[0];
const rows=[],add=(id,name,status,value)=>rows.push({id,name,status,value});
const bad=[...new Map([...admFullKnownBad(candidates),...retained].map(row=>[row[0]+"|"+row[3],row])).values()];
if(!latest)add("run","Быстрый или подробный прогон","bad","Запустите полную проверку этой сборки");
else add("run","Быстрый или подробный прогон",bad.length?"bad":"ok",bad.length?
bad.length+" красных · "+bad.slice(0,5).map(x=>x[1]).join(", "):"У текущей сборки нет красных в сохранённых прогонах");
const validate=(id,name)=>{
const row=latest?.rows.find(item=>item[0]===id);
const status=row?.[2]==="ok"?"ok":row?.[2]==="warn"?"warn":"bad";
add(id,name,status,row?.[6]||(row?.[2]==="ok"?"Проверка пройдена":"Нет подтверждённого результата"));
};
validate("full:code","Дубли объявлений");
validate("full:pwa:manifest","Manifest и иконки");
validate("full:pwa:worker","Файл и активный Service Worker");
if(!snapshot)add("snapshot","Снимок «До»","bad","Выберите снимок предыдущей сборки из раздела «Инструменты»");
else add("snapshot","Снимок «До»",snapshot.build&&snapshot.build!==current.build?"ok":"bad",
snapshot.name+" · "+(snapshot.build||"хэш не определён")+(snapshot.build===current.build?" · снят уже на этой сборке":""));
const previous=admFullCacheNumber(snapshot?.expectedCache||snapshot?.sw),next=admFullCacheNumber(current.cache);
const increase=previous!=null&&next!=null&&next>previous;
add("version","Версия кэша увеличилась",increase?"ok":"bad",
(snapshot?.expectedCache||snapshot?.sw||"—")+" → "+(current.cache||"—"));
if(current.active&&current.active!==current.cache)add("active","Активный кэш","bad","Активен "+current.active+", ожидается "+current.cache);
add("journal","Ошибки JavaScript за прогон",latest?.journalVerified&&!latest.jsCount?"ok":"bad",
!latest?.journalVerified?"Нет полного наблюдения журнала за прогон":latest.jsCount?latest.jsCount+" ошибок JavaScript":"За прогон ошибок JavaScript не было");
add("testpage","Страница прогона",/\/test\.html$/.test(latest?.page||"")?"ok":"warn",
latest?.page?latest.page:"Путь прогона пока неизвестен");
if(latest?.mode==="stub")add("mode","Режим источника","warn","Проверки на заглушках. Отклик опубликованного приложения оценивается отдельно.");
if(latest?.counts.skip)add("coverage","Пропуски","warn",latest.counts.skip+" проверок без результата. Посмотрите причины в отчёте.");
const budget=latest?.rows.filter(row=>row[0].startsWith("budget:"))||[];
const budgetBad=budget.filter(row=>row[2]==="bad").length;
const budgetMeasured=budget.filter(row=>row[2]!=="skip").length;
add("budget","Бюджеты скорости",budgetBad?"bad":budgetMeasured===budget.length&&budget.length?"ok":"warn",
budgetBad?budgetBad+" превышений":budgetMeasured+" из "+budget.length+" оценено");
return {allowed:rows.every(row=>row.status!=="bad"),rows,snapshot:snapshot?{id:snapshot.id,name:snapshot.name,build:snapshot.build}:null,
run:latest?.id||null};
}
function admReleaseSnapshot(snapshots=admLoadSnapshots()) {
const chosen=admUi.get("releaseSnapshot","");
return snapshots.find(item=>item.id===chosen)||null;
}
function admReleaseCurrent() {
return {build:__adm.log.build,cache:__adm.log.expectedCache,active:__adm.log.sw||""};
}
function admReleaseVerdict(snapshots) {
const current=admReleaseCurrent(),evidence=admSafeRead("adm:release:failures",{});
return admReleaseEvaluate(admFullLatestHistory(),admReleaseSnapshot(snapshots),current,
evidence.build===current.build&&Array.isArray(evidence.rows)?evidence.rows:[]);
}
function admReleaseText(verdict) {
return [(verdict.allowed?"МОЖНО ВЫКЛАДЫВАТЬ":"НЕЛЬЗЯ ВЫКЛАДЫВАТЬ"),"",
...verdict.rows.map(row=>admMark(row.status)+" "+row.name+" · "+row.value)].join("\n");
}
function admReleasePane(body) {
const snapshots=admLoadSnapshots();
const verdict=admReleaseVerdict(snapshots);
const saved=admReleaseSnapshot(snapshots)?.id;
body.innerHTML='<section class="adm-card"><h2 class="'+(verdict.allowed?"ok":"bad")+'">'+
(verdict.allowed?"МОЖНО ВЫКЛАДЫВАТЬ":"НЕЛЬЗЯ ВЫКЛАДЫВАТЬ")+'</h2>'+
'<div class="adm-bar"><label>Снимок «До» <select data-release-snapshot><option value="">Выберите снимок</option>'+
snapshots.map(item=>'<option value="'+esc(item.id)+'" '+(item.id===saved?"selected":"")+'>'+esc(item.name+" · "+(item.expectedCache||item.sw||"—")+" · "+new Date(item.created).toLocaleDateString())+'</option>').join("")+
'</select></label><button class="ab" data-release-tools>Открыть снимки</button><button class="ab" data-release-run>Открыть полную проверку</button></div>'+
'<div class="adm-bar"><button class="ab" data-release-copy>Скопировать итог выкладки</button><span role="status"></span></div>'+
verdict.rows.map(row=>admRow(admMark(row.status)+" "+esc(row.name),esc(row.value),row.status)).join("")+
'<details data-adm-fallback><summary>Текст итога</summary><textarea readonly rows="8" aria-label="Итог выкладки"></textarea></details></section>';
body.querySelector("[data-release-snapshot]").onchange=e=>{admUi.set("releaseSnapshot",e.target.value);admReleasePane(body);};
body.querySelector("[data-release-run]").onclick=()=>admShow("full");
body.querySelector("[data-release-tools]").onclick=()=>admShow("tools");
body.querySelector("[data-release-copy]").onclick=async()=>{
const value=admReleaseText(verdict),done=await admCopy(value);
admTextFallback(body,value,!done);
const label=body.querySelector("[role=status]");
if(label)label.textContent=done?"Итог скопирован":"Текст выделен";
};
}
function admFullExportData() {
return {type:"kadry-full-report",version:1,created:new Date().toISOString(),current:admReleaseCurrent(),
full:admFullGetLast(),history:admFullLatestHistory(),release:admReleaseVerdict(),
diagnostics:JSON.parse(admJournalJson()),snapshots:admLoadSnapshots()};
}
function admFullMarkdown(data) {
const head=["# Полный отчёт · Поиск кадров","",data.created+" · сборка "+data.current.build,"",
"## Выкладка","",admReleaseText(data.release),""];
if(data.full){
const full=data.full;
head.push("## Прогон",full.page+" · "+(ADM_LEVELS[full.level]||full.level)+" · "+full.mode,admCountText(full.counts),
"Здоровье "+(full.health.score??"—")+"/100 · покрытие "+full.health.coverage+"%","","### Этапы","",
...full.stages.map(stage=>"- "+stage.name+" · "+admCountText(stage.counts)+" · "+admSeconds(stage.ms)),
"","### Результаты","");
for(const row of full.rows)head.push("- "+admMark(row.status)+" "+row.name+" · "+row.value+
(row.detail?"\n  "+row.detail.replace(/\n/g,"\n  "):""));
if(full.js.length)head.push("","### Ошибки JS за прогон","",...full.js.map(row=>"- "+row.value+" · "+row.where));
}else if(data.history.length){
const item=data.history[0];
head.push("## Последний сохранённый прогон",admCountText(item.counts),"Здоровье "+(item.score??"—")+"/100 · покрытие "+item.coverage+"%","","### Результаты","",
...item.rows.map(row=>"- "+admMark(row[2])+" "+row[1]+(row[6]?" · "+row[6]:"")));
}
head.push("","## История прогонов","",...data.history.map(run=>"- "+new Date(run.ended).toLocaleString()+" · "+run.build+" · "+admCountText(run.counts)));
if(data.snapshots.length)head.push("","## Снимки","",...data.snapshots.map(item=>"- "+item.created+" · "+item.name+" · "+item.build+" · "+(item.expectedCache||item.sw||"—")));
head.push("","## Диагностика","",admReport());
return head.join("\n");
}
function admFullBrief() {
const last=admFullGetLast(),history=admFullLatestHistory(),latest=history[0];
const full=last?.rows||latest?.rows.map(row=>({id:row[0],name:row[1],status:row[2],mode:row[3],stage:row[4],group:row[5],value:row[6]}))||[];
const previous=history.find(item=>item.id!==(last?.id||latest?.id)&&item.mode===(last?.mode||latest?.mode));
const old=new Map((previous?.rows||[]).map(row=>[row[0]+"|"+row[3],row[2]]));
const clean=value=>__adm.log.text(value,400);
const sections=["Поиск кадров · отчёт для разбора",
"Сборка "+(last?.build||latest?.build||__adm.log.build)+" · "+(last?.cache||latest?.cache||__adm.log.expectedCache),
"Режим "+(last?.mode||latest?.mode||"—")+" · экран "+innerWidth+" × "+innerHeight,
last||latest?admCountText(last?.counts||latest.counts):"Полный прогон ещё не запускался."];
for(const status of ["bad","warn"]){
 const rows=full.filter(row=>row.status===status);
 sections.push("",(status==="bad"?"Красные":"Жёлтые")+" · "+rows.length);
 rows.slice(0,20).forEach(row=>{
  const before=old.get(row.id+"|"+row.mode);
  sections.push(admMark(status)+" "+clean(row.name)+" ["+clean(row.id)+"]"+(before&&before!==status?" · было "+admMark(before):""),
  "  Получилось: "+clean(row.value),row.expect?"  Ожидалось: "+clean(row.expect):"",
  row.where?"  Где искать: "+clean(row.where):"",row.detail&&row.detail!==row.value?"  Подробности: "+clean(row.detail):"");
 });
 if(rows.length>20)sections.push("  Остальные строки доступны в полном JSON.");
}
return sections.filter(line=>line!=="").join("\n");
}
function admFullPane(body,options={}) {
const config=admFullConfig(admLevel());
const picks=(kind,rows,values)=>rows.map(([id,label])=>'<label><input type="checkbox" data-full-pick="'+kind+'" value="'+esc(id)+'" '+
(values.includes(id)?"checked":"")+'> '+esc(label)+'</label>').join("");
body.innerHTML='<section class="adm-card"><h2>Полная проверка</h2><div class="adm-bar">'+
'<button class="ab" data-full-start>Запустить проверки</button><button class="ab" data-full-stop disabled>Отмена</button>'+
'<label>Источник <select data-full-source><option value="stub">Заглушки</option><option value="real">Текущий сайт</option></select></label>'+
'<label><input type="checkbox" data-full-phone '+(config.level==="quick"?"disabled":"")+'> + телефон</label></div>'+
'<p class="hint" data-full-plan></p>'+
(config.level==="pick"?'<details open><summary>Этапы</summary><div class="adm-full-picks">'+picks("stages",ADM_FULL_STAGES,config.stages)+'</div></details>'+
'<details open><summary>Темы и экраны</summary><div class="adm-full-picks">'+picks("themes",admThemeIds().map(id=>[id,admAnalysisThemeName(id)]),config.themes)+
'</div><div class="adm-full-picks">'+picks("scenes",ADM_THEME_SCENES,config.scenes)+'</div><label>Хаос <select data-full-chaos>'+
[30,60,180].map(n=>'<option '+(n===config.seconds?"selected":"")+'>'+n+'</option>').join("")+'</select> с</label></details>':"")+
'<progress data-full-progress aria-label="Прогресс полной проверки" value="0" max="1"></progress><p data-full-status role="status"></p></section>'+
'<div data-full-result></div><section class="adm-card" data-full-history></section><section class="adm-card"><h3>Отчёт</h3><div class="adm-bar">'+
'<label>Формат <select data-full-format><option value="json">JSON</option><option value="md">Markdown</option></select></label>'+
'<button class="ab" data-full-export="download">Скачать полный отчёт</button><button class="ab" data-full-export="ai">Скопировать для ИИ</button>'+
'</div><details data-adm-fallback><summary>Текст отчёта</summary><textarea readonly rows="9" aria-label="Текст отчёта"></textarea></details></section>';
const find=selector=>body.querySelector(selector),source=find("[data-full-source]"),phone=find("[data-full-phone]"),
progress=find("[data-full-progress]"),status=find("[data-full-status]"),start=find("[data-full-start]"),stop=find("[data-full-stop]"),
output=find("[data-full-result]"),historyBox=find("[data-full-history]");
source.value=config.mode;phone.checked=config.phone;
const configRead=()=>{
const next={...config,mode:source.value,phone:phone.checked};
if(next.level!=="pick")return next;
for(const kind of ["stages","themes","scenes"])next[kind]=[...body.querySelectorAll('[data-full-pick="'+kind+'"]:checked')].map(el=>el.value);
next.seconds=Number(find("[data-full-chaos]").value);
return next;
};
const refreshPlan=()=>{
const value=configRead();
const cells=value.themes.length*value.scenes.length*(value.phone?2:1);
find("[data-full-plan]").textContent=ADM_LEVELS[value.level]+" · этапов "+value.stages.length+
(value.stages.includes("themes")?" · "+cells+" сочетаний матрицы":"")+
(value.stages.includes("chaos")?" · хаос "+value.seconds+" с":"")+
" · Ctrl+Enter запускает, Esc закрывает панель.";
start.disabled=!value.stages.length;
};
const drawHistory=()=>{
const entries=admFullLatestHistory();
historyBox.innerHTML='<h3>История прогонов</h3>'+
(entries.length?'<table class="adm-full-table"><thead><tr><th>Дата и сборка</th><th>Режим</th><th>Итог</th><th>Здоровье</th><th>Сравнить</th></tr></thead><tbody>'+
entries.map((run,i)=>'<tr><td>'+esc(new Date(run.ended).toLocaleString()+" · "+run.build)+'</td><td>'+esc((ADM_LEVELS[run.level]||run.level)+" · "+run.mode)+'</td>'+
'<td>'+esc(admCountText(run.counts))+'</td><td>'+esc((run.score??"—")+"/100 · "+run.coverage+"%")+'</td><td>'+
(i+1<entries.length?'<button class="ab" data-full-compare="'+i+'">Сравнить с предыдущим</button>':"—")+
'</td></tr>').join("")+'</tbody></table>':'<p class="hint">Сохраняется до 10 завершённых прогонов.</p>')+
'<div data-full-diff></div>';
historyBox.onclick=e=>{
const button=e.target.closest("[data-full-compare]");
if(!button)return;
const i=Number(button.dataset.fullCompare),a=entries[i+1],b=entries[i];
const diff=admFullCompare(a,b);
const changes=(label,list)=>'<details '+(list.length?"open":"")+'><summary>'+label+' · '+list.length+'</summary>'+
list.map(item=>'<div>'+esc(item)+'</div>').join("")+'</details>';
find("[data-full-diff]").innerHTML='<p>Сопоставимо '+diff.matched+' проверок · здоровье '+esc((a.score??"—")+" → "+(b.score??"—"))+'</p>'+
changes("Стало хуже",diff.worse)+changes("Стало лучше",diff.better);
};
};
const show=run=>{
const heading=document.createElement("section");heading.className="adm-card";
const score=run.health?.score??"—",coverage=run.health?.coverage??0;
const failures=run.rows.filter(row=>row.status==="bad");
const warnings=run.rows.filter(row=>row.status==="warn");
const previous=admFullLatestHistory().find(item=>item.id!==run.id&&item.mode===run.mode&&item.level===run.level);
const delta=previous?admFullCompare(previous,admFullSummary(run)):null;
heading.innerHTML='<h3>'+(run.aborted?"Прогон отменён":"Итог прогона")+'</h3><p class="hint">'+
esc(run.build+" · "+new Date(run.ended).toLocaleString())+'</p><p>'+esc(admCountText(run.counts))+
' · Здоровье '+score+'/100 · покрытие '+coverage+'%'+(run.health?.incomplete?" · неполная оценка":"")+'</p>'+
(failures.length?'<h4 class="bad">Красные проверки · '+failures.length+'</h4><ul>'+failures.slice(0,12).map(row=>
'<li>'+esc(row.name+" · "+row.value)+'</li>').join("")+'</ul>':"")+
(warnings.length?'<details><summary class="warn">Жёлтые проверки · '+warnings.length+'</summary><ul>'+warnings.slice(0,12).map(row=>
'<li>'+esc(row.name+" · "+row.value)+'</li>').join("")+'</ul></details>':"")+
(delta?'<details><summary>Изменения с прошлым прогоном · хуже '+delta.worse.length+' · лучше '+delta.better.length+'</summary>'+
[...delta.worse,...delta.better].map(item=>'<p>'+esc(item)+'</p>').join("")+'</details>':"")+
'<details><summary>Этапы</summary>'+run.stages.map(stage=>admRow(esc(stage.name),esc(admCountText(stage.counts)+" · "+admSeconds(stage.ms)))).join("")+'</details>';
const details=document.createElement("div");
output.innerHTML="";output.append(heading,details);
admResults(details,{title:"Все результаты",results:run.rows,ctx:{mode:run.mode},aborted:run.aborted});
};
body.onchange=e=>{
if(!e.target.matches("[data-full-source],[data-full-phone],[data-full-pick],[data-full-chaos]"))return;
const next=configRead();
admUi.set("fullMode",next.mode);
if(next.level!=="quick")admUi.set("phone",next.phone);
if(next.level==="pick"){
admUi.set("fullStages",next.stages);admUi.set("fullThemes",next.themes);
admUi.set("fullScenes",next.scenes);admUi.set("fullChaos",next.seconds);
}
refreshPlan();
};
refreshPlan();drawHistory();
const savedRun=admFullGetLast();
if(savedRun)show(savedRun);
let controller=null;
start.onclick=async()=>{
const selected=configRead();
if(controller||!selected.stages.length)return;
const ctl=controller=admStartRun();
const inputs=[...body.querySelectorAll("input,select")],states=inputs.map(el=>el.disabled);
inputs.forEach(el=>el.disabled=true);start.disabled=true;stop.disabled=false;
output.innerHTML="";progress.value=0;progress.max=selected.stages.length;status.textContent="Подготовка…";
const wanted=$("#admRunLevel");if(wanted)wanted.disabled=true;
try{
const run=await admFullExecute(selected,ctl,p=>{
if(!body.isConnected||ctl.signal.aborted)return;
progress.value=p.index+(p.count?Math.min(.99,p.done/p.count):0);
status.textContent=(p.index+1)+" / "+p.total+" · "+p.name+(p.count?" · "+p.done+"/"+p.count:"")+(p.text?" · "+p.text:"");
});
if(!body.isConnected)return;
show(run);
if(run.aborted){status.textContent="Прогон отменён. Кадры закрыты.";return;}
const saved=admFullSave(run);
progress.value=progress.max;status.textContent=saved?"Прогон завершён.":"Прогон завершён. Браузер не сохранил историю.";
drawHistory();
}catch(error){if(body.isConnected)status.textContent=__adm.log.text(error.message,300);}
finally{
controller=null;stop.disabled=true;
if(wanted)wanted.disabled=false;
inputs.forEach((el,i)=>el.disabled=states[i]);refreshPlan();
}
};
stop.onclick=()=>{controller?.abort();stop.disabled=true;status.textContent="Останавливаю…";};
body.querySelectorAll("[data-full-export]").forEach(button=>{
button.onclick=async()=>{
const kind=button.dataset.fullExport,type=find("[data-full-format]").value;
const data=kind==="ai"?null:admFullExportData();
const value=kind==="ai"?admFullBrief():type==="json"?JSON.stringify(data,null,2):admFullMarkdown(data);
const done=kind==="ai"?await admCopy(value):admDownloadJson("poisk-kadrov-"+today()+"."+type,value,type==="md"?"text/markdown":"application/json");
admTextFallback(body,value,!done);
toast(done?(kind==="ai"?"Отчёт скопирован":"Отчёт подготовлен"):"Текст выделен для копирования");
};
});
if(options.autorun&&!start.disabled)start.click();
}
/* ADM:final-release END */
/* ADM-END */
/* если вход завершился раньше, чем загрузился этот скрипт, откроем панель сейчас */
try {admGate();} catch(e) {}
