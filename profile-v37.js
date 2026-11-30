"use strict";

const words37={
 friend:["друг","друга","друзей"], film:["фильм","фильма","фильмов"], series:["сериал","сериала","сериалов"],
 hour:["час","часа","часов"], rating:["оценка","оценки","оценок"], country:["страна","страны","стран"],
 question:["вопрос","вопроса","вопросов"], attempt:["попытка","попытки","попыток"],
 point:["очко","очка","очков"], answer:["ответ","ответа","ответов"], option:["вариант","варианта","вариантов"]
};
function word37(number,key) {
 const n=Math.abs(Number(number)),last=n%10,teen=n%100;
 return words37[key][!Number.isInteger(n)?1:teen>=11&&teen<=14?2:last===1?0:last>=2&&last<=4?1:2];
}
const count37=(n,key)=>n+" "+word37(n,key);

const profileAccents37={theme:"Цвет темы",amber:"Янтарный",violet:"Фиолетовый",mint:"Мятный",blue:"Голубой"};
const profileNetworks37={
 discord:{label:"Discord",hosts:["discord.com","discord.gg"],valid:url=>
  url.hostname==="discord.com"?/^\/(?:users\/\d{10,25}|invite\/[\w-]+)\/?$/.test(url.pathname):/^\/[\w-]+\/?$/.test(url.pathname)},
 telegram:{label:"Telegram",hosts:["t.me"],valid:url=>/^\/[\w+_-]+\/?$/.test(url.pathname)},
 letterboxd:{label:"Letterboxd",hosts:["letterboxd.com","www.letterboxd.com"],valid:url=>/^\/[\w-]+\/?$/.test(url.pathname)},
 site:{label:"Сайт"}
};
function profileUrl37(key,value) {
 try{
  const url=new URL(value);
  const network=profileNetworks37[key];
  if(url.protocol!=="https:"||url.username||url.password||url.port||!network)return "";
  if(network.hosts&&!network.hosts.includes(url.hostname))return "";
  if(network.valid&&!network.valid(url))return "";
  return url.href.length<=220?url.href:"";
 }catch{return "";}
}
function profilePresentation37(row) {
 const data=row?.presentation;
 return data&&typeof data==="object"&&!Array.isArray(data)?data:{};
}
function profileBanner37(row) {
 if(!row?.banner_url)return "";
 const data=profilePresentation37(row);
 return `<div class="pf-banner${data.bannerFrame?" framed37":""}${data.bannerView==="whole"?" whole39":""}"><img src="${esc(row.banner_url)}" alt=""></div>`;
}
function discordName39(value) {
 const text=String(value||"").trim();
 const oldLink=/^(?:https:\/\/)?discord\.com\/username\/([^/?#]+)\/?$/i.exec(text);
 const name=(oldLink?.[1]||text).replace(/^@/,"").toLowerCase();
 return /^[a-z0-9_.]{2,32}$/.test(name)&&!name.includes("..")?name:"";
}
function profileDetails37(row) {
 const data=profilePresentation37(row);
 const links=Object.entries(profileNetworks37).map(([key,network])=>{
  const href=profileUrl37(key,data[key]);
  const nick=key==="discord"&&!href?discordName39(data[key]):"";
  const icon=cinemaIcon(key==="site"?"chain":key);
  if(nick)return `<button type="button" class="discord-copy39" data-discord-name="${esc(nick)}" aria-label="Скопировать ник Discord: ${esc(nick)}">${icon}<span>${esc(nick)}</span>${cinemaIcon("copy")}</button>`;
  return href?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon}<span>${network.label}</span>${cinemaIcon("external")}</a>`:"";
 }).join("");
 const bio=row.bio||"";
 const about=bio||data.motto||data.favorites;
 if(!about&&!links)return "";
 return `<div class="pf-custom37">
  ${about?`<div class="pf-about40">
   ${data.motto?`<strong>${esc(String(data.motto).slice(0,80))}</strong>`:""}
   ${bio?`<p class="pf-bio">${esc(bio)}</p>`:""}
   ${data.favorites?`<div><small>Кино, к которому возвращаюсь</small> ${esc(String(data.favorites).slice(0,120))}</div>`:""}
  </div>`:""}
  ${links?`<nav aria-label="Ссылки профиля">${links}</nav>`:""}
 </div>`;
}
function profileEditor37() {
 const dialog=$("#pfDlg"), owner=userId,data=profilePresentation37(profile);
 const input=(name,label,max,value,placeholder="")=>`<label>${label}<input name="${name}" maxlength="${max}" value="${esc(value||"")}" placeholder="${esc(placeholder)}"></label>`;
 dialog.innerHTML=`<form class="pf-edit37"><header><h2>Редактировать профиль</h2><button type="button" class="close37" aria-label="Закрыть">✕</button></header>
  ${input("display","Имя",40,profile.display_name,"Как вас называть")}
  <label>О себе<textarea name="bio" rows="3" maxlength="400">${esc(profile.bio||"")}</textarea></label>
  <fieldset><legend>Оформление</legend><div class="profile-fields37">
   ${input("motto","Подпись под именем",80,data.motto,"Например, «Смотрю ради саундтреков»")}
   ${input("favorites","Любимое кино",120,data.favorites,"Фильм, режиссёр или жанр")}
   <label>Акцент профиля<select name="accent">${Object.entries(profileAccents37).map(([id,label])=>`<option value="${id}" ${data.accent===id?"selected":""}>${label}</option>`).join("")}</select></label>
   ${profile.banner_url?`<label>Показ баннера<select name="bannerView"><option value="fill">На всю ширину</option><option value="whole" ${data.bannerView==="whole"?"selected":""}>Весь кадр</option></select></label>`:""}
   <label>Форма аватара<select name="avatarShape"><option value="circle">Круг</option><option value="square" ${data.avatarShape==="square"?"selected":""}>Скруглённый квадрат</option></select></label>
   </div></fieldset>
  <fieldset><legend>Ссылки</legend><div class="profile-fields37">${Object.entries(profileNetworks37).map(([key,network])=>input(key,network.label,220,data[key],key==="discord"?"Ник или ссылка":"https://…")).join("")}</div></fieldset>
  <label class="catalog-check"><input type="checkbox" name="activity" ${profile.activity_visible===false?"":"checked"}> Показывать мою активность друзьям</label>
  <p class="meta" role="status"></p><div class="acts"><button type="button" data-cancel>Отмена</button><button type="submit" class="main">Сохранить</button></div></form>`;
 const form=dialog.querySelector("form"),status=form.querySelector("[role=status]"),save=form.querySelector('[type="submit"]');
 for(const close of dialog.querySelectorAll(".close37,[data-cancel]"))close.onclick=()=>dialog.close();
 form.onsubmit=async event=>{
  event.preventDefault();
  if(owner!==userId||save.disabled)return;
  const fields=form.elements,presentation={...profilePresentation37(profile)};
  for(const name of ["motto","favorites","accent","avatarShape"])presentation[name]=fields[name].value.trim();
  if(fields.bannerView)presentation.bannerView=fields.bannerView.value;
  for(const key of Object.keys(profileNetworks37)){
   const raw=fields[key].value.trim(),url=raw?(profileUrl37(key,raw)||(key==="discord"?discordName39(raw):"")):"";
   if(raw&&!url){status.textContent=key==="discord"?"Введи ник Discord или ссылку на профиль или приглашение.":"Проверьте ссылку "+profileNetworks37[key].label+". Нужен полный адрес HTTPS.";fields[key].focus();return;}
   presentation[key]=url;
  }
  save.disabled=true;status.textContent="Сохраняем…";
  try{
   const saved=await saveProfile({display_name:fields.display.value.trim()||null,bio:fields.bio.value.trim()||null,
    presentation,activity_visible:fields.activity.checked});
   if(owner!==userId||!dialog.open)return;
   if(saved){dialog.close();if(tab==="profile")renderProfile();toast("Профиль сохранён");}
   else status.textContent="Не удалось сохранить. Проверьте связь и миграцию v37.";
  }catch(error){if(dialog.open)status.textContent="Профиль не сохранился. Попробуйте ещё раз.";}
  finally{save.disabled=false;}
 };
 appModalOpen(dialog);
}

function profileCropDraw37(canvas,image,options) {
 const {width,height}=canvas,ctx=canvas.getContext("2d");
 const ratioX=width/image.width,ratioY=height/image.height;
 const scale=(options.fit?Math.min(ratioX,ratioY):Math.max(ratioX,ratioY))*options.zoom;
 const w=image.width*scale,h=image.height*scale;
 const x=w<=width?(width-w)/2:(width-w)*options.x;
 const y=h<=height?(height-h)/2:(height-h)*options.y;
 ctx.fillStyle="#101014";ctx.fillRect(0,0,width,height);
 ctx.save();
 if(options.flip){ctx.translate(width,0);ctx.scale(-1,1);}
 ctx.drawImage(image,x,y,w,h);ctx.restore();
 return {x:Math.max(0,w-width),y:Math.max(0,h-height)};
}
function profileCrop37(image,kind,avatarShape=profilePresentation37(profile).avatarShape) {
 const avatar=kind==="avatar";
 return new Promise(resolve=>{
  const dialog=document.createElement("dialog");
  dialog.id="profileCrop";
  dialog.setAttribute("aria-label",avatar?"Кадрирование аватара":"Кадрирование баннера");
  dialog.innerHTML=`<form method="dialog" class="crop37">
   <header><h2>${avatar?"Аватар":"Баннер"}</h2><button value="cancel" aria-label="Закрыть">✕</button></header>
   <canvas class="crop-preview" data-crop="${kind}" width="${avatar?512:1500}" height="${avatar?512:500}" tabindex="0"
    role="img" aria-label="Предпросмотр. Кадр можно перемещать стрелками или перетаскивать." data-shape="${avatarShape==="square"?"square":"circle"}"></canvas>
   <div class="crop-toolbar37"><div role="group" aria-label="Режим кадра"><button type="button" data-fit="whole">Целиком</button><button type="button" data-fit="fill">Заполнить</button></div>
   <label>Масштаб <input type="range" name="zoom" min="100" max="250" step="5" value="100"><output>100%</output></label>
   <button type="button" data-reset>Сбросить</button></div>
   <p class="meta">Перетащите изображение или используйте стрелки. Режим «Целиком» сохраняет края.</p>
   <label class="catalog-check"><input type="checkbox" name="flip"> Отразить</label>
   <div class="acts"><button value="cancel">Отмена</button><button class="main" value="save">Сохранить</button></div></form>`;
  const form=dialog.querySelector("form"),canvas=form.querySelector("canvas");
  const zoom=form.elements.zoom,mirror=form.elements.flip;
  const state={fit:!avatar,x:.5,y:.5,zoom:1,flip:false};
  const clamp=value=>Math.min(1,Math.max(0,value));
  let bounds={x:0,y:0},drag=null;
  const paint=()=>{
   state.zoom=Number(zoom.value)/100;state.flip=mirror.checked;
   form.querySelector("output").value=zoom.value+"%";
   bounds=profileCropDraw37(canvas,image,state);
   form.querySelectorAll("[data-fit]").forEach(button=>button.setAttribute("aria-pressed",String((button.dataset.fit==="whole")===state.fit)));
  };
  const reset=fit=>{Object.assign(state,{fit,x:.5,y:.5});zoom.value=100;paint();};
  form.oninput=paint;
  for(const button of form.querySelectorAll("[data-fit]"))button.onclick=()=>reset(button.dataset.fit==="whole");
  form.querySelector("[data-reset]").onclick=()=>{mirror.checked=false;reset(!avatar);};
  canvas.onpointerdown=event=>{
   if(event.button!==0)return;
   drag={id:event.pointerId,x:event.clientX,y:event.clientY};
   canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove=event=>{
   if(!drag||drag.id!==event.pointerId)return;
   const rect=canvas.getBoundingClientRect();
   if(bounds.x)state.x=clamp(state.x-(event.clientX-drag.x)/rect.width*canvas.width/bounds.x*(state.flip?-1:1));
   if(bounds.y)state.y=clamp(state.y-(event.clientY-drag.y)/rect.height*canvas.height/bounds.y);
   drag.x=event.clientX;drag.y=event.clientY;paint();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=event=>{
   const key=event.key;
   if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key))return;
   event.preventDefault();
   if(key==="ArrowLeft"||key==="ArrowRight")state.x=clamp(state.x+(key==="ArrowLeft"?1:-1)*.08*(state.flip?-1:1));
   else state.y=clamp(state.y+(key==="ArrowUp"?1:-1)*.08);
   paint();
  };
  dialog.addEventListener("close",()=>{
   dialog.remove();
   if(dialog.returnValue==="save")canvas.toBlob(resolve,"image/jpeg",.91);
   else resolve(null);
  },{once:true});
  document.body.append(dialog);paint();appModalOpen(dialog);
 });
}

function profileAchievementSync37(achievements) {
 if(isGuest||!userId||Array.isArray(window.admPreferencesErrors))return;
 const owner=userId,payload=Object.fromEntries(achievements.filter(row=>!row.sec)
  .map(row=>[row.k,{title:row.n,level:row.lv}]));
 const value=JSON.stringify(payload);
 if(LS("activity37:sent:"+owner,"")===value)return;
 Promise.resolve(sb.rpc("profile_activity_achievements",{p_levels:payload})).then(({error})=>{
  if(!error&&userId===owner)LSS("activity37:sent:"+owner,value);
 }).catch(()=>{});
}
function activityDate37(item) {
 const date=new Date(item.happened_at);
 return item.exact_time?date.toLocaleString("ru",{dateStyle:"medium",timeStyle:"short"}):
  date.toLocaleDateString("ru",{dateStyle:"medium",timeZone:"UTC"});
}
function renderActivity37(host,actor=null) {
 if(!host)return;
 if(isGuest||!userId){host.innerHTML=guestLock("Активность","Отметки о фильмах, оценки и достижения появятся здесь после входа.");return;}
 const owner=userId;
 let scope="all",kind="",cursor=null,generation=0;
 host.innerHTML=`<section class="activity37">
  <div class="activity-head37"><div><h3>Активность</h3><p class="meta">${actor?"Недавние события друга":"Просмотры, оценки и достижения в одной ленте."}</p></div>
  <button type="button" data-activity-refresh>Обновить</button></div>
  <div class="activity-filters37">
   ${actor?"":'<label>Кто<select name="who"><option value="all">Все</option><option value="mine">Моя</option><option value="friends">Друзья</option></select></label>'}
   <label>Событие<select name="kind"><option value="">Все события</option><option value="watched">Просмотры</option><option value="watchlist">Хочу посмотреть</option><option value="rating">Оценки</option><option value="achievement">Достижения</option></select></label>
  </div><div role="status" class="meta"></div>
  <ol class="activity-list37"></ol><button type="button" class="activity-more37" hidden>Показать ещё</button></section>`;
 const list=host.querySelector("ol"),status=host.querySelector("[role=status]"),more=host.querySelector(".activity-more37");
 const text={watched:["seen","Отметка о просмотре"],watchlist:["watch","В списке «Хочу посмотреть»"],rating:["odd","Новая оценка"],achievement:["daily","Достижение"]};
 const draw=item=>{
  const own=item.actor===owner,[icon,label]=text[item.kind]||["games","Событие"];
  const title=item.tmdb_id?`<button class="lnk activity-title37" type="button" data-activity-film="${Number(item.tmdb_id)}" data-type="${item.media_type==="tv"?"tv":"movie"}">${esc(item.title)}</button>`:
   `<strong class="activity-title37">${esc(item.title)}</strong>`;
  const value=item.value&&item.kind==="achievement"?["","Бронза","Серебро","Золото"][item.value]:
   item.value?"★ "+item.value+"/10":"";
  return `<li><span class="activity-symbol37">${cinemaIcon(icon)}</span><div><span class="meta">${esc(own?"Вы":item.nickname)} · ${label}</span>${title}
   ${value?`<span class="activity-value37">${value}</span>`:""}</div><time datetime="${esc(item.happened_at)}">${esc(activityDate37(item))}</time></li>`;
 };
 const load=async reset=>{
  if(reset){cursor=null;list.textContent="";}
  const token=++generation;
  const same=()=>host.isConnected&&host.contains(list)&&owner===userId&&token===generation;
  more.disabled=true;status.textContent="Загружаем…";
  try{
   const {data,error}=await sb.rpc("profile_activity_feed",{p_scope:scope,p_kind:kind||null,p_actor:actor,
    p_before_time:cursor?.happened_at??null,p_before_id:cursor?.id??null});
   if(!same())return;
   if(error)throw error;
   if(!Array.isArray(data))throw Error("Не удалось прочитать ленту");
   list.insertAdjacentHTML("beforeend",data.map(draw).join(""));
   cursor=data.at(-1)||cursor;
   more.hidden=data.length<25;
   status.textContent=list.childElementCount?"":actor?"Нет видимых событий.":"Событий по этим фильтрам пока нет.";
  }catch(error){
   if(same())status.textContent=/PGRST20|schema cache/i.test(String(error.code)+" "+String(error.message))?
    "Лента станет доступна после миграции v37.":"Не удалось загрузить ленту. Нажмите «Обновить».";
  }finally{if(same())more.disabled=false;}
 };
 const who=host.querySelector('[name="who"]');
 if(who)who.onchange=event=>{scope=event.target.value;load(true);};
 host.querySelector('[name="kind"]').onchange=event=>{kind=event.target.value;load(true);};
 host.querySelector("[data-activity-refresh]").onclick=()=>load(true);
 more.onclick=()=>load(false);
 list.onclick=event=>{
  const button=event.target.closest("[data-activity-film]");
  if(button)openMovie(Number(button.dataset.activityFilm),button.dataset.type);
 };
 load(true);
}

function createCollection37() {
 if($("#collectionDialog37"))return;
 const owner=userId,dialog=document.createElement("dialog");
 dialog.id="collectionDialog37";dialog.setAttribute("aria-label","Новая коллекция");
 dialog.innerHTML=`<form class="collection-form37"><header><div><h2>Новая коллекция</h2><p class="meta">После создания можно добавить фильмы и пригласить друга.</p></div><button type="button" data-close aria-label="Закрыть">✕</button></header>
  <label>Название коллекции<input name="title" maxlength="80" required placeholder="Фильмы на выходные" autocomplete="off"></label>
  <p class="meta" role="status"></p><div class="acts"><button type="button" data-close>Отмена</button><button type="submit" class="main">Создать</button></div></form>`;
 document.body.append(dialog);appModalOpen(dialog);
 const form=dialog.querySelector("form"),field=form.elements.title,status=dialog.querySelector("[role=status]"),submit=form.querySelector('[type="submit"]');
 field.focus();
 for(const close of dialog.querySelectorAll("[data-close]"))close.onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>dialog.remove(),{once:true});
 form.onsubmit=async event=>{
  event.preventDefault();
  const name=field.value.trim();
  if(!name){status.textContent="Введите название.";field.focus();return;}
  if(submit.disabled||owner!==userId)return;
  submit.disabled=true;status.textContent="Создаём коллекцию…";
  try{
   const {data,error}=await sb.from("collections").insert({name}).select().single();
   if(error)throw error;
   if(owner!==userId||!dialog.open)return;
   dialog.close();if(tab==="colls"){colOpen=data.id;renderColls(true);}
  }catch(error){if(dialog.open)status.textContent="Коллекция не создалась. Попробуйте ещё раз.";}
  finally{submit.disabled=false;}
 };
}

/* ---------- картинка «Итоги года» для друзей (рисуется в браузере, без сервера) ---------- */
const ycImg=src=>new Promise(res=>{const i=new Image(),t=setTimeout(()=>res(null),6000);i.crossOrigin="anonymous";i.onload=()=>{clearTimeout(t);res(i);};i.onerror=()=>{clearTimeout(t);res(null);};i.src=src;});
const ycPoster=async p=>(await ycImg("https://image.tmdb.org/t/p/w185"+p))||(await ycImg("https://image.tmdb.org/t/p/w185"+p+"?cors=1"));
async function buildYearCard37(d) {
const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");

const disp='Oswald,"Arial Narrow",Impact,sans-serif',ui='Manrope,system-ui,sans-serif',A="#f5b041",MUT="#8a8a96",TX="#f2f2f4";
const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
g.fillStyle="#0b0b0f";g.fillRect(0,0,W,H);
const rg=g.createRadialGradient(160,40,0,160,40,980);rg.addColorStop(0,"rgba(245,176,65,.20)");rg.addColorStop(1,"rgba(245,176,65,0)");g.fillStyle=rg;g.fillRect(0,0,W,H);
g.strokeStyle=A;g.lineWidth=6;g.lineCap="round";
const br=(x,y,dx,dy)=>{g.beginPath();g.moveTo(x+dx*80,y);g.lineTo(x,y);g.lineTo(x,y+dy*80);g.stroke();};
br(56,56,1,1);br(W-56,56,-1,1);br(56,H-56,1,-1);br(W-56,H-56,-1,-1);
g.fillStyle=A;g.beginPath();g.arc(112,128,9,0,7);g.fill();
g.font="800 28px "+ui;g.fillText("ПОИСК КАДРОВ · ЛИЧНЫЙ КИНОТРЕКЕР",140,138);
g.fillStyle=TX;g.font="700 170px "+disp;g.fillText("ИТОГИ",100,330);
g.fillStyle=A;g.fillText(String(d.y),100,490);
[[d.n,"просмотрено"],[d.hours,word37(d.hours,"hour")+" кино"],[d.avg,"средняя оценка"]].forEach((s,i)=>{
const x=100+i*300;g.fillStyle=TX;g.font="700 112px "+disp;g.fillText(String(s[0]),x,640);g.fillStyle=MUT;g.font="600 26px "+ui;g.fillText(s[1],x,684);
});
if(d.genre) {
g.fillStyle=MUT;g.font="600 30px "+ui;g.fillText("Любимый жанр",100,748);
let px=60;g.font="700 "+px+"px "+disp;while(px>30&&g.measureText(d.genre).width>420) {px-=4;g.font="700 "+px+"px "+disp;}
g.fillStyle=TX;g.fillText(d.genre,100,812);
}
const mx=Math.max(1,...d.mon);g.fillStyle=MUT;g.font="600 30px "+ui;g.fillText("По месяцам",580,748);
d.mon.forEach((n,i)=>{const h=n?Math.max(8,Math.round(n/mx*74)):4;g.fillStyle=n?A:"#26262f";rr(580+i*33,836-h,22,h,Math.min(5,h/2));g.fill();});
if(d.best.length) {
g.fillStyle=MUT;g.font="600 30px "+ui;g.fillText("Лучшее за год",100,930);
const list=d.best.slice(0,5),imgs=await Promise.all(list.map(m=>m.poster?ycPoster(m.poster):null));
list.forEach((m,i)=>{
const x=100+i*180,y=960;g.save();rr(x,y,160,240,14);g.clip();
if(imgs[i]) g.drawImage(imgs[i],x,y,160,240);
else {g.fillStyle="#16161d";g.fillRect(x,y,160,240);g.fillStyle=MUT;g.font="700 20px "+ui;const w=String(m.title||"").slice(0,40).split(" ");let line="",ly=y+40;w.forEach(t=>{if(g.measureText(line+t).width>130) {g.fillText(line,x+14,ly);ly+=26;line="";} line+=t+" ";});g.fillText(line,x+14,ly);}
g.restore();
g.fillStyle="rgba(0,0,0,.78)";rr(x+8,y+198,62,34,17);g.fill();g.fillStyle=A;g.font="800 22px "+ui;g.fillText("★ "+m.my_rating,x+18,y+222);
});
}
g.fillStyle=MUT;g.font="600 28px "+ui;g.textAlign="center";g.fillText("xsite-alt.github.io/kadr",W/2,1272);g.textAlign="left";
return new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error("PNG")), "image/png"));
}

async function yearCard(d) {
 if($("#yearShare37"))return;
 const dialog=document.createElement("dialog");
 dialog.id="yearShare37";dialog.setAttribute("aria-label","Картинка с итогами года");
 dialog.innerHTML='<form method="dialog" class="year37"><header><h2>Итоги '+Number(d.y)+'</h2><button aria-label="Закрыть">✕</button></header><p role="status" class="meta">Готовим картинку…</p><img alt="Карточка с итогами года" hidden><div class="acts" hidden><button type="button" class="main" data-download>Скачать PNG</button><button type="button" data-copy hidden>Копировать картинку</button><button type="button" data-share hidden>Поделиться</button></div></form>';
 document.body.append(dialog);appModalOpen(dialog);
 const status=dialog.querySelector("[role=status]"),image=dialog.querySelector("img");
 let url="";
 dialog.addEventListener("close",()=>{if(url)URL.revokeObjectURL(url);dialog.remove();},{once:true});
 try{
  const blob=await buildYearCard37(d);
  if(!dialog.open)return;
  url=URL.createObjectURL(blob);
  image.src=url;image.hidden=false;
  const file=new File([blob],"itogi-"+d.y+".png",{type:"image/png"});
  const save=dialog.querySelector("[data-download]"),share=dialog.querySelector("[data-share]"),copy=dialog.querySelector("[data-copy]");
  status.textContent="Карточка готова. Скачайте PNG или скопируйте картинку.";
  dialog.querySelector(".acts").hidden=false;
  download37(save,file.name,()=>url,status);
  if(navigator.clipboard?.write&&window.ClipboardItem){
   copy.hidden=false;copy.onclick=async()=>{
    try{await navigator.clipboard.write([new ClipboardItem({"image/png":blob})]);status.textContent="Картинка скопирована.";}
    catch{status.textContent="Не удалось скопировать. Картинку можно скачать.";}
   };
  }
  if(matchMedia("(pointer: coarse)").matches&&navigator.canShare?.({files:[file]})){
   share.hidden=false;share.onclick=async()=>{
    try{await navigator.share({files:[file],title:"Мои итоги "+d.y});}
    catch(error){if(error.name!=="AbortError")status.textContent="Меню отправки недоступно. Скачайте PNG или скопируйте картинку.";}
   };
  }
 }catch(error){if(dialog.open)status.textContent="Не удалось создать картинку. Закройте окно и попробуйте ещё раз.";}
}
function download37(button,name,getUrl,status) {
 button.onclick=()=>{
  const anchor=document.createElement("a");anchor.href=getUrl();anchor.download=name;
  document.body.append(anchor);anchor.click();anchor.remove();status.textContent="Скачивание началось.";
 };
}


const options37={
 labels:{default:"hover",label:"Подписи на постерах",values:{hover:"При наведении",always:"Всегда",hide:"Скрыть"}},
 density:{default:"normal",label:"Плотность списка",values:{normal:"Обычная",compact:"Компактная"}},
 motion:{default:"system",label:"Движение интерфейса",values:{system:"Как в системе",calm:"Минимум анимации"}}
};
function preference37(id) {
 const entry=options37[id];
 let value;
 try{value=localStorage.getItem("ui37:"+id);}catch{}
 return Object.hasOwn(entry.values,value)?value:entry.default;
}
function applyPreferences37() {
 for(const id of Object.keys(options37))document.documentElement.dataset["site"+id[0].toUpperCase()+id.slice(1)]=preference37(id);
}
function settings37() {
 return `<section><h4>Чтение и навигация</h4><div class="profile-fields37">${Object.entries(options37).map(([id,entry])=>
  `<label>${entry.label}<select data-setting37="${id}">${Object.entries(entry.values).map(([value,label])=>
   `<option value="${value}" ${preference37(id)===value?"selected":""}>${label}</option>`).join("")}</select></label>`).join("")}</div></section>`;
}
function bindPreferences37() {
 applyPreferences37();
 addEventListener("change",event=>{
  const field=event.target.closest("[data-setting37]");
  if(!field||!Object.hasOwn(options37,field.dataset.setting37))return;
  LSS("ui37:"+field.dataset.setting37,field.value);applyPreferences37();
  if(field.dataset.setting37==="motion")fxRe();
 });
}
const feedbackFast37={
 idea:[["interesting","Интересно"],["accepted","Будет добавлено"],["planned","Займусь этим"],["need_details","Нужны подробности"],["fixed","Добавлено"]],
 bug:[["planned","Займусь этим"],["need_details","Нужны подробности"],["fixed","Исправлено"]]
};
const feedbackReplies37={
 idea:["Спасибо за идею! Возьму её на заметку.","Можешь рассказать, как это должно работать на твоём примере?"],
 bug:["Спасибо! Уже проверяю.","Уточни, пожалуйста, на каком устройстве это произошло и как повторить ошибку."]
};
function feedbackActions37(item) {
 const entries=[...(feedbackFast37[item.kind]||feedbackFast37.bug),[item.status==="closed"?"open":"closed",item.status==="closed"?"Открыть снова":"Закрыть"]];
 return entries.map(([state,label])=>`<button type="button" data-fb-state="${state}" ${state===item.status?"disabled":""}>${label}</button>`).join("");
}

function atlasRounds37(rows,limit) {
 const ranked=gmMix(rows).filter(({data})=>data.poster&&data.codes.some(code=>CNP[code]));
 const local=[],international=[];
 for(const row of ranked){
  const codes=gmMix(row.data.codes.filter(code=>code!=="US"&&CNP[code]));
  if(codes.length)international.push({row,codes});
  if(row.data.codes.includes("US"))local.push(row);
 }
 const distinct=new Set(),used=new Set(),rounds=[];
 const take=(row,country)=>{
  rounds.push({...row,country});used.add(row.film.id);distinct.add(country);
 };
 const quota=local.length?Math.min(local.length,limit>=8&&Math.random()<.5?2:1):0;
 for(const row of local.slice(0,quota))take(row,"US");
 for(const allowRepeat of [false,true]){
  for(const {row,codes} of international){
   if(rounds.length>=limit)break;
   if(used.has(row.film.id))continue;
   const fresh=codes.find(code=>!distinct.has(code));
   if(fresh||allowRepeat)take(row,fresh||codes[0]);
  }
 }
 for(const row of local){
  if(rounds.length>=limit)break;
  if(!used.has(row.film.id))take(row,"US");
 }
 return gmMix(rounds);
}
function atlasOptions37(country,production,all,size,nearby,showUs) {
 const regional=gmMix(nearby.filter(code=>code!=="US"&&!production.includes(code))).slice(0,Math.max(0,size-3));
 const us=showUs&&country!=="US"&&!production.includes("US")?["US"]:[];
 const global=gmMix(all.filter(code=>code!=="US"&&!production.includes(code)));
 return [...new Set([...us,...regional,...global])].slice(0,size-1);
}

const characterTypes37={all:"Все",live:"Кино и сериалы",cartoon:"Мультфильмы",anime:"Аниме"};
function characterCategory37(hero,kind) {
 return kind==="all"||kind==="anime"&&hero.traits.anime===true||
  kind==="cartoon"&&hero.traits.animated===true&&hero.traits.anime!==true||
  kind==="live"&&hero.traits.animated!==true;
}
function characterChoiceMenu37() {
 $("#gm").innerHTML=`<section class="cinema-stage"><h2>Кто я?</h2><p>Сайт загадывает героя, а вы узнаёте его по описанию и подсказкам.</p>
 <div class="acts">${Object.entries(characterTypes37).map(([key,label])=>`<button type="button" data-a="type:${key}">${label}</button>`).join("")}</div></section>`;
 gmH=button=>{const type=button.dataset.a.split(":")[1];if(Object.hasOwn(characterTypes37,type))gmCharacterChoice29(type);};
}

function applyProfileDecor37(root,row) {
 const data=profilePresentation37(row);
 root.dataset.profileAccent=Object.hasOwn(profileAccents37,data.accent)?data.accent:"theme";
 root.dataset.avatarShape=data.avatarShape==="square"?"square":"circle";
}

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

function bindBackup38() {
 $("#bkFile").onchange=async e=>{
const file=e.target.files[0];
e.target.value="";
if(file) await restoreBackup(file);
};
}


document.addEventListener("click",async event=>{
 const button=event.target.closest("[data-discord-name]");
 if(!button)return;
 const name=button.dataset.discordName;
 try{await navigator.clipboard.writeText(name);toast("Ник Discord скопирован");}
 catch{toast("Ник Discord: "+name);}
});
