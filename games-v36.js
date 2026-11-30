"use strict";

// The built-in deck keeps guest and shared games independent of personal lists.
const cinemaDeck = [
 [603,"Матрица","The Matrix",1999,"/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg","💊🕶️💻","Джо Пантольяно|Хьюго Уивинг|Кэрри-Энн Мосс|Лоренс Фишбёрн|Киану Ривз","Хакер узнаёт, что реальность, в которой он живёт, устроена совсем не так, как он думал.","Лана и Лилли Вачовски","Выбор между двумя таблетками"],
 [157336,"Интерстеллар","Interstellar",2014,"/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg","🌽⌚🪐","Мэтт Деймон|Джессика Честейн|Майкл Кейн|Энн Хэтэуэй|Мэттью Макконахи","Бывший пилот отправляется за пределы Солнечной системы искать новый дом для людей.","Кристофер Нолан","Время по-разному течёт для героев"],
 [27205,"Начало","Inception",2010,"/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg","🌀💤🏙️","Кэн Ватанабэ|Том Харди|Джозеф Гордон-Левитт|Эллиот Пейдж|Леонардо Ди Каприо","Команда пробирается в чужие сны, чтобы внедрить одну идею.","Кристофер Нолан","Волчок служит личным тотемом"],
 [550,"Бойцовский клуб","Fight Club",1999,"/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg","🧼🥊🏚️","Мит Лоуф|Джаред Лето|Хелена Бонэм Картер|Брэд Питт|Эдвард Нортон","Измученный бессонницей рассказчик знакомится с продавцом мыла и открывает подпольный клуб.","Дэвид Финчер","У клуба есть первое правило"],
 [807,"Семь","Se7en",1995,"/6yoghtyTpznpBik8EngEmJskVUO.jpg","🕵️7️⃣📦","Ричард Раундтри|Кевин Спейси|Гвинет Пэлтроу|Морган Фримен|Брэд Питт","Два детектива расследуют серию преступлений, связанных с семью смертными грехами.","Дэвид Финчер","Один из детективов скоро уходит на пенсию"],
 [597,"Титаник","Titanic",1997,"/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg","🚢🧊💎","Кэти Бейтс|Билл Пэкстон|Билли Зейн|Кейт Уинслет|Леонардо Ди Каприо","Двое молодых людей знакомятся на борту большого трансатлантического лайнера.","Джеймс Кэмерон","Важную роль играет синее ожерелье"],
 [329,"Парк юрского периода","Jurassic Park",1993,"/oU7Oq2kFAAlGqbU4VoAE36g4hoI.jpg","🦖🦟🏝️","Боб Пек|Уэйн Найт|Джефф Голдблюм|Лора Дерн|Сэм Нилл","Палеонтологов приглашают на закрытый показ нового парка на острове.","Стивен Спилберг","Учёные находят нужную ДНК в янтаре"],
 [105,"Назад в будущее","Back to the Future",1985,"/fNOH9f1aA7XRTzl1sAOx9iF553Q.jpg","🚗⚡⌚","Клаудия Уэллс|Томас Ф. Уилсон|Лиа Томпсон|Кристофер Ллойд|Майкл Джей Фокс","Подросток случайно оказывается в прошлом и знакомится со своими родителями до их первой встречи.","Роберт Земекис","Машина должна разогнаться до 88 миль в час"],
 [13,"Форрест Гамп","Forrest Gump",1994,"/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg","🏃🍫🪶","Майкелти Уильямсон|Салли Филд|Гэри Синиз|Робин Райт|Том Хэнкс","Мужчина на автобусной остановке рассказывает незнакомцам историю своей жизни.","Роберт Земекис","Коробка конфет становится метафорой жизни"],
 [680,"Криминальное чтиво","Pulp Fiction",1994,"/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg","💼🍔🕺","Кристофер Уокен|Винг Рэймс|Ума Турман|Сэмюэл Л. Джексон|Джон Траволта","Несколько историй о преступниках Лос-Анджелеса пересекаются в необычном порядке.","Квентин Тарантино","Танцевальный конкурс в тематическом ресторане"],
 [155,"Тёмный рыцарь","The Dark Knight",2008,"/qJ2tW6WMUDux911r6m7haRef0WH.jpg","🦇🃏🌃","Мэгги Джилленхол|Майкл Кейн|Аарон Экхарт|Хит Леджер|Кристиан Бэйл","Защитник Готэма сталкивается с преступником, который хочет столкнуть город с хаосом.","Кристофер Нолан","Злодея узнают по гриму и игральным картам"],
 [120,"Властелин колец: Братство кольца","The Fellowship of the Ring",2001,"/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg","💍🧙‍♂️⛰️","Кристофер Ли|Шон Бин|Шон Эстин|Иэн Маккеллен|Элайджа Вуд","Маленький путешественник получает в наследство вещь, за которой охотятся тёмные силы.","Питер Джексон","Путешествие начинается в Шире"],
 [496243,"Паразиты","Parasite",2019,"/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg","🏠⬇️🍑","Чан Хе Джин|Пак Со Дам|Чо Ё Джон|Чхве У Шик|Сон Кан Хо","Одна семья постепенно устраивается на работу в дом другой, гораздо более состоятельной.","Пон Джун Хо","Пароль Wi-Fi важен в первых сценах"],
 [244786,"Одержимость","Whiplash",2014,"/7fn624j5lj3xTme2SgiLCeuedmO.jpg","🥁🎷🩸","Остин Стоуэлл|Мелисса Бенойст|Пол Райзер|Дж. К. Симмонс|Майлз Теллер","Студент музыкальной школы пытается добиться места в оркестре требовательного преподавателя.","Дэмьен Шазелл","Герой играет на ударных"],
 [329865,"Прибытие","Arrival",2016,"/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg","🛸✍️⏳","Майкл Стулбарг|Ци Ма|Форест Уитакер|Джереми Реннер|Эми Адамс","Лингвист пытается установить контакт с прибывшими на Землю незнакомцами.","Дени Вильнёв","Письменные знаки похожи на чернильные круги"],
 [438631,"Дюна","Dune",2021,"/d5NXSklXo0qyIYkgV94XAgMIckC.jpg","🏜️🐛🌶️","Хавьер Бардем|Джейсон Момоа|Оскар Айзек|Ребекка Фергюсон|Тимоти Шаламе","Семья юного наследника получает контроль над пустынной планетой, где добывают редкое вещество.","Дени Вильнёв","Гигантские черви чувствуют вибрации песка"],
 [546554,"Достать ножи","Knives Out",2019,"/pThyQovXQrw2m0s9x82twj48Jq4.jpg","🔪🕵️☕","Дон Джонсон|Джейми Ли Кёртис|Ана де Армас|Крис Эванс|Дэниел Крэйг","Детектив расследует смерть известного писателя после семейного праздника.","Райан Джонсон","На стене дома висит круг из ножей"],
 [11324,"Остров проклятых","Shutter Island",2010,"/4GDy0PHYX3VRXUtwK5ysFbg3kEx.jpg","🏝️🏥⚡","Макс фон Сюдов|Мишель Уильямс|Бен Кингсли|Марк Руффало|Леонардо Ди Каприо","Два маршала приезжают на остров расследовать исчезновение пациентки.","Мартин Скорсезе","Шторм прерывает сообщение с берегом"],
 [1124,"Престиж","The Prestige",2006,"/bdN3gXuIZYaJP7ftKK2sU0nPtEA.jpg","🎩⚡🪄","Дэвид Боуи|Майкл Кейн|Скарлетт Йоханссон|Кристиан Бэйл|Хью Джекман","Два иллюзиониста соревнуются за право показать самый впечатляющий сценический трюк.","Кристофер Нолан","Герой отправляется за помощью к Николе Тесле"],
 [335983,"Веном","Venom",2018,"/2uNW4WbgBXL25BAbXGLnLqX71Sw.jpg","🖤👅🏙️","Дженни Слейт|Рид Скотт|Риз Ахмед|Мишель Уильямс|Том Харди","Журналист сталкивается с инопланетной формой жизни и обнаруживает, что делит с ней тело.","Рубен Фляйшер","Герой работает репортёром"]
].map(([id,title,alias,year,poster,emoji,cast,clue,director,detail])=>({id,title,alias,year,poster,emoji,cast:cast.split("|"),clue,director,detail}));

const cinemaIconPaths = {
 home:"M3 10.5 12 3l9 7.5M5.5 9v11h5v-5h3v5h5V9",
 collections:"M3 7h8l2 2h8v10H3zM5 7V4h7l2 2h5",
 image:"M3 4h18v16H3zM4 16l5-5 4 4 3-3 4 4M15.5 8h.01",
 edit:"M14 5l5 5M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19z",
 award:"M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 14l-2 7 5-2 5 2-2-7",
 activity:"M3 12h4l3-6 4 12 3-6h4",
 plus:"M12 5v14M5 12h14",
 discord:"M9 6l-3 1c-2 3-3 6-3 9 2 1.5 4 2 5 2l1-2m6-10 3 1c2 3 3 6 3 9-2 1.5-4 2-5 2l-1-2M8 15q4 2 8 0M9 12h.01M15 12h.01",
 telegram:"m3 11 18-7-3 16-6-5-3 3v-5zM9 13l8-6",
 letterboxd:"M3 7h18v10H3zM7 12h.01M12 12h.01M17 12h.01",
 copy:"M8 8h12v12H8zM16 4H4v12",
 external:"M13 5h6v6m0-6-9 9m7-1v6H5V7h6",
 games:"M7 7h10a4 4 0 0 1 4 3l1 5a2.4 2.4 0 0 1-4 2l-2-2H8l-2 2a2.4 2.4 0 0 1-4-2l1-5a4 4 0 0 1 4-3z M7 9v5m-2-2h4m6-1h.01m3 2h.01",
 mind:"M12 2v4m0 12v4M2 12h4m12 0h4M12 6l2 4 4 2-4 2-2 4-2-4-4-2 4-2z",
 "odd-actor":"M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20v-3a6 6 0 0 1 10-4m2 2 6 6m0-6-6 6",
 atlas:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM2 12h20m-10-10c6 5 6 15 0 20-6-5-6-15 0-20z",
 roles:"M3 3h13v10H3zM8 11v10h13V11h-3M8 6l3 2-3 2zm6 8 3 2-3 2z",
 emojis:"M3 5h18v14H3zM3 9h18M3 15h18M8 5v4m8-4v4M8 15v4m8-4v4M8 12h.01m4 0h.01m4 0h.01",
 who:"M6 20v-2a6 6 0 0 1 7-6M12 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0zm4 8a2 2 0 1 1 4 0c0 1-2 1-2 3m0 3h.01",
 synopsis:"M5 3h10l4 4v14H5zM15 3v5h4M8 11h8m-8 4h8m-8 3h4",
 grid:"M3 3h18v18H3zm0 6h18M3 15h18M9 3v18m6-18v18",
 chain:"M9 16l6-8m-7 3-2 2a4 4 0 0 0 6 6l2-2m2-4 2-2a4 4 0 0 0-6-6l-2 2",
 handshakes:"M5 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm14 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 15v-2l3-2 3 2v2m8 0v-2l3-2 3 2v2M4 20h.01m4 0h.01m4 0h.01m4 0h.01m4 0h.01",
 blur:"M4 4h16v16H4zM7 8h10M8 12h8m-6 4h4",
 crop:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m5 1 4-5 3 3 2-2",
 hl:"M6 20V5m-3 3 3-3 3 3m9-4v15m-3-3 3 3 3-3",
 tl:"M3 12h18M5 8v8m7-11v14m7-11v8",
 tag:"M3 5h18v11H9l-4 4v-4H3zM7 10h4m3 0h3",
 odd:"M12 3a9 9 0 1 0 9 9m-3 0a6 6 0 1 1-6-6m0 9a3 3 0 0 1 0-6m0 3 7-7m-1-2v3h3",
 act:"M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9v-2a7 7 0 0 1 14 0v2",
 cast:"M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20v-3a6 6 0 0 1 10-4m4-3a3 3 0 1 0-1-6m0 9a5 5 0 0 1 5 5v2",
 casting:"M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4m8-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-4 4a4 4 0 0 1 8 0",
 blind:"M3 20h18M4 20v-6h4v6m2 0V8h4v12m2 0v-9h4v9M9 4l3-2 3 2",
 double:"M2 6h9v12H2zm11 0h9v12h-9zM5 10l3 2-3 2m11-4 3 2-3 2",
 daily:"M3 4h18v17H3zM3 9h18m-13-7v4m8-4v4m-6 8 4 2-4 2z",
 "frame-daily":"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m7-6 5 3-5 3z",
 quiz:"M5 3h14v18H5zM8 7h8m-8 5 2 2 3-3m2 4h1m-8 3h8",
 watch:"M6 3h12v18l-6-4-6 4zM9 7h6",
 seen:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m4-3 3 3 7-7",
 feedback:"M3 4h18v12H8l-4 4v-4H3zm4 5h10m-10 3h7"
};
function cinemaIcon(key) {
 return `<svg class="cinema-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${cinemaIconPaths[key]||cinemaIconPaths.games}"/></svg>`;
}

const cinemaEndless = ["emojis","blur","crop","synopsis","cast","casting","odd-actor"];
const cinemaVariants = ["Кадр + эмодзи","Кастинг + завязка","Режиссёр + деталь"];
const cinemaName = key=>GAMES.find(g=>g.k===key)?.n||"Игры";
const cinemaDate = ()=>new Date().toISOString().slice(0,10);
function cinemaDailyFilm(date=cinemaDate()) {
 const day=Math.floor(Date.parse(date+"T00:00:00Z")/86400000);
 return cinemaDeck[((day%cinemaDeck.length)+cinemaDeck.length)%cinemaDeck.length];
}
function cinemaOptions(film,count=4) {
 return gmMix([film,...gmMix(cinemaDeck.filter(item=>item!==film)).slice(0,count-1)]);
}
function cinemaPicture(film,kind,step=0) {
 const zoom=[3.7,2.7,1.8,1.25][step]||1;
 const file=film.poster?IMG+film.poster:"";
 return `<div class="cinema-picture" data-cinema-picture="${kind}"><img src="${esc(file)}" alt="" draggable="false" style="${kind==="blur"?`filter:blur(${[27,18,10,4][step]||0}px);transform:scale(1.15)`:kind==="crop"?`transform:scale(${zoom});transform-origin:${32+film.id%34}% ${30+film.id%39}%`:""}"></div>`;
}
function cinemaHeader(score,lives,best) {
 return `<div class="cinema-metrics" aria-live="polite"><span><b>${score}</b> ${word37(score,"point")}</span>${lives===null?"":`<span>Жизни <b>${lives} / 3</b></span>`}<span>Рекорд <b>${best}</b></span>${score>best?`<span>${cinemaIcon("seen")} Новый рекорд</span>`:best>score?`<span>До повтора рекорда: <b>${best-score}</b></span>`:""}</div>`;
}
function cinemaRound(key,film,step=0) {
 if(key==="crop"||key==="blur"||key==="daily")return cinemaPicture(film,key==="daily"?"crop":key,step);
 if(key==="emojis")return `<p class="cinema-emoji">${film.emoji}</p>`;
 if(key==="casting"||key==="cast")return `<ol class="cinema-cast">${film.cast.slice(0,key==="cast"?3:step+1).map(actor=>`<li>${esc(actor)}</li>`).join("")}</ol>`;
 return `<p class="cinema-clue">${esc(key==="synopsis"?film.clue:film.detail)}</p>`;
}
function cinemaShare(text,url) {
 if(navigator.share)return navigator.share({title:"Поиск кадров",text,url}).catch(error=>{if(error.name!=="AbortError")toast("Не удалось поделиться");});
 return cinemaCopy(text+"\n"+url);
}
async function cinemaCopy(value) {
 try{await navigator.clipboard.writeText(value);toast("Скопировано");}
 catch{const input=document.createElement("textarea");input.value=value;input.readOnly=true;$("#gm").append(input);input.select();}
}
function cinemaUrl(value) {
 const url=new URL(location.href);
 url.search="";
 url.hash=value;
 return url.href;
}
function cinemaResult(key,score,best,actions="",detail="") {
 gmH=null;
 $("#gm").innerHTML=`<section class="cinema-stage cinema-finale">${cinemaIcon(key)}<h2>${detail||esc(cinemaName(key))}</h2>${cinemaHeader(score,null,best)}<div class="acts">${actions}<button type="button" data-gm="back">К играм</button></div></section>`;
}
function cinemaSave(key,score) {
 if(score>0)gmBest(key,score);
}
function cinemaDaily() {
 const date=cinemaDate(), film=cinemaDailyFilm(date);
 const key="cinema:daily:"+gmKey();
 let result;
 try{result=JSON.parse(LS(key,"{}"));}catch{result={};}
 if(result?.date!==date||!Array.isArray(result?.options)||!Array.isArray(result?.tries)){
  const code=date.replace(/-/g,"");
  result={date,tries:[],solved:false,options:cinemaRoomChoices({code},film).map(item=>item.id)};
 }
 const options=result.options.map(id=>cinemaDeck.find(item=>item.id===id)).filter(Boolean);
 const draw=()=>{
  const done=result.solved||result.tries.length>=4;
  const attempts=result.tries.length;
  const optionsHtml=done?"":`<div class="gm-o">${options.map(item=>`<button type="button" data-a="daily-${item.id}" ${result.tries.includes(item.id)?"disabled":""}>${esc(item.title)}</button>`).join("")}</div>`;
  $("#gm").innerHTML=`<section class="cinema-stage"><div class="cinema-eyebrow">${cinemaIcon("frame-daily")} Кадр дня · ${esc(new Date(date+"T12:00:00Z").toLocaleDateString("ru",{day:"numeric",month:"long",timeZone:"UTC"}))}</div>
   <h2>${done?(result.solved?"Кадр угадан":"Попытки закончились"):"Какой фильм на постере?"}</h2>
   ${cinemaPicture(film,"crop",done?4:attempts)}<p role="status">${done?esc(film.title):`Попытка ${attempts+1} из 4`}</p>
   <div class="cinema-strip" aria-label="Результат">${Array.from({length:4},(_,i)=>`<span data-mark="${i<attempts?(result.solved&&i===attempts-1?"win":"miss"):"idle"}">${i+1}</span>`).join("")}</div>
   ${optionsHtml}<div class="acts">${done?'<button type="button" class="main" data-a="share">Поделиться результатом</button>':""}<button type="button" data-gm="back">К играм</button></div></section>`;
  gmH=button=>{
   if(button.dataset.a==="share"&&done){
    const strip=Array.from({length:4},(_,i)=>i>=attempts?"⬜":result.solved&&i===attempts-1?"🟨":"⬛").join("");
    return cinemaShare(`Кадр дня · ${result.solved?attempts:"—"} из 4 попыток\n${strip}`,cinemaUrl("daily"));
   }
   const id=Number(button.dataset.a.slice(6));
   if(done||!options.some(item=>item.id===id)||result.tries.includes(id))return;
   result.tries.push(id);result.solved=id===film.id;
   LSS(key,JSON.stringify(result));draw();
  };
 };
 draw();
}
function cinemaRun(key,endless=gmLv()===4,room=null) {
 const supported=cinemaEndless.includes(key);
 if(!supported)return;
 const limit=endless?Infinity:room?room.films.length:[0,5,6,8][gmLv()];
 const record=gmGet()[key]||0;
 let remaining=3,score=0,number=0,deck=[],done=false;
 let lastFilm;
 const token=gmRun,owner=userId;
 const finish=()=>{
  if(done)return;
  done=true;
  if(!room)cinemaSave(key,score);
  const actions=`<button type="button" data-g="${key}">Играть ещё</button>${endless?'<button type="button" data-a="board">Таблица лидеров</button>':""}
    ${["emojis","crop","casting"].includes(key)&&!room?'<button type="button" data-a="challenge">Бросить вызов другу</button>':""}`;
  cinemaResult(key,score,record,room?"":actions,endless?"Забег завершён":"Раунд завершён");
  gmH=button=>{
   if(button.dataset.a==="board")cinemaBoard(key);
   if(button.dataset.a==="challenge")cinemaCreateRoom("duel",key);
  };
  if(room){cinemaDuelFinish(room,score,token);return;}
  if(endless&&score&&owner&&!isGuest)cinemaRpc("cinema_save_score",{p_game:key,p_score:score}).catch(()=>{if(token===gmRun)toast("Личный рекорд сохранён. Таблица недоступна.");});
 };
 const next=()=>{
  if(remaining===0||number>=limit)return finish();
  if(!deck.length){
   deck=gmMix(cinemaDeck);
   if(deck.at(-1)===lastFilm)[deck[0],deck[deck.length-1]]=[deck.at(-1),deck[0]];
  }
  const film=room?room.films[number]:deck.pop();
  const posterRound=key==="crop"||key==="blur";
  const stage=key==="casting"?4:posterRound?3:0, choices=room?cinemaRoomChoices(room,film):cinemaOptions(film,endless?6:gmLv()+2);
  const other=cinemaDeck.find(item=>item!==film&&item.cast.some(actor=>!film.cast.includes(actor)));
  const actorChoices=room?[]:gmMix([film.cast[0],...film.cast.slice(2,5),...other.cast.filter(actor=>!film.cast.includes(actor)).slice(0,1)]);
  const odd=actorChoices.find(actor=>!film.cast.includes(actor));
  let hint=0,answered=false,good=false,picked="",gain=0;
  const rejected=new Set();
  lastFilm=film;number++;
  const draw=()=>{
   const options=key==="odd-actor"?actorChoices.map(actor=>[actor,actor,actor===odd]):choices.map(item=>[String(item.id),item.title,item===film]);
   const question=key==="odd-actor"?"Кто не снимался в этом фильме?":"Какой это фильм?";
   const clue=key==="odd-actor"?`<h3>${esc(film.title)}</h3>`:cinemaRound(key,film,hint);
   $("#gm").innerHTML=`<section class="cinema-stage">${cinemaHeader(score,endless?remaining:null,record)}
    <p class="meta">Раунд ${number}${endless?"":" из "+limit}</p><h2>${question}</h2>${clue}
    <div class="gm-o">${options.map(([id,label,ok])=>`<button type="button" data-a="answer:${esc(id)}" ${answered||rejected.has(id)?"disabled":""} class="${answered&&ok?"ok":rejected.has(id)||answered&&id===picked?"bad":""}">${esc(label)}</button>`).join("")}</div>
    <p role="status" class="cinema-status">${answered?(good?`Верно · +${gain}`:`Ответ: ${esc(key==="odd-actor"?odd:film.title)}`):rejected.size?"Мимо. Открылось ещё одно имя.":""}</p>
    <div class="acts">${!answered&&hint<stage?`<button type="button" data-a="hint">${posterRound?"Открыть больше постера":"Показать ещё актёра"}</button>`:""}
    ${answered?'<button type="button" class="main" data-a="advance">'+(remaining===0||number===limit?"Результат":"Следующий раунд")+'</button>':""}
    ${endless?'<button type="button" data-a="leave">Завершить забег</button>':""}</div></section>`;
   gmH=button=>{
    const action=button.dataset.a;
    if(action==="leave")return finish();
    if(action==="advance"&&answered){next();return;}
    if(answered)return;
    if(action==="hint"&&hint<stage){hint++;draw();$("#gm [data-a=hint]")?.focus();return;}
    const choice=options.find(([id])=>action==="answer:"+id);
    if(!choice||rejected.has(choice[0]))return;
    if(!choice[2]&&key==="casting"&&!endless&&!room&&hint<stage&&rejected.size<options.length-2){
     rejected.add(choice[0]);hint++;draw();$("#gm .gm-o button:not(:disabled)")?.focus({preventScroll:true});return;
    }
    picked=choice[0];good=choice[2];answered=true;
    if(room)room.picks.push(Number(picked));
    if(good){gain=endless||room?1:key==="casting"?5-hint:1;score+=gain;}
    else if(endless)remaining--;
    sfx(good?"ding":"tick");draw();$("#gm [data-a=advance]")?.focus({preventScroll:true});
   };
  };
  draw();
 };
 next();
}
function cinemaBlind() {
 const source=gmMix(cinemaDeck), selection=[];
 let size=0;
 const draw=()=>{
  if(!size){
   $("#gm").innerHTML='<section class="cinema-stage"><h2>Слепой топ</h2><p>Поставьте каждый фильм на свободное место. Следующий станет известен только после выбора.</p><div class="acts"><button type="button" class="main" data-a="size-5">Топ-5</button><button type="button" data-a="size-10">Топ-10</button></div></section>';
   gmH=button=>{size=button.dataset.a==="size-10"?10:5;draw();};
   return;
  }
  const film=source[selection.filter(Boolean).length];
  const complete=selection.filter(Boolean).length===size;
  $("#gm").innerHTML=`<section class="cinema-stage"><h2>${complete?"Ваш топ-"+size:"Куда поставить этот фильм?"}</h2>
   ${complete?"":`<p class="meta">Фильм ${selection.filter(Boolean).length+1} из ${size}</p>${cinemaPicture(film,"full")}<b>${esc(film.title)} · ${film.year}</b>`}
   <ol class="cinema-ranking">${Array.from({length:size},(_,i)=>`<li>${selection[i]?`<b>${esc(selection[i].title)}</b>`:`<button type="button" data-a="rank-${i}">Поставить на ${i+1}-е место</button>`}</li>`).join("")}</ol>
   <div class="acts">${complete?'<button type="button" class="main" data-a="share">Поделиться топом</button><button type="button" data-g="blind">Новый топ</button>':""}</div></section>`;
  gmH=button=>{
   if(button.dataset.a==="share"&&complete)return cinemaShare(`Мой слепой топ-${size}\n`+selection.map((item,i)=>`${i+1}. ${item.title}`).join("\n"),cinemaUrl("games"));
   const slot=Number(button.dataset.a.slice(5));
   if(!complete&&Number.isInteger(slot)&&slot>=0&&slot<size&&!selection[slot]){selection[slot]=film;draw();$("#gm .cinema-ranking button")?.focus({preventScroll:true});}
  };
 };
 draw();
}

const cinemaUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function cinemaRpc(name,args={}) {
 const {data,error}=await sb.rpc(name,args);
 if(error)throw error;
 return data;
}
function cinemaOnlineError(error) {
 const messages={
  CINEMA_ROOM_MISSING:"Ссылка недействительна или комната уже закрылась.",
  CINEMA_ROOM_LIMIT:"Слишком много приглашений за час. Воспользуйтесь уже созданной ссылкой.",
  CINEMA_ROOM_FULL:"В комнате уже играют два человека.",
  CINEMA_ROOM_WAIT:"Сначала должен присоединиться второй игрок.",
  CINEMA_ROOM_UPDATED:"Второй игрок уже отправил ответ. Обновляем раунд."
 };
 if(messages[error?.message])return messages[error.message];
 if(/PGRST20[245]|schema cache|does not exist/i.test(String(error?.code)+" "+String(error?.message)))return "Владельцу сайта нужно применить миграцию v36 в Supabase.";
 return "Онлайн-сервис сейчас недоступен. Попробуйте ещё раз.";
}
function cinemaBoard(initial=cinemaEndless[0]) {
 const run=gmRun;
 let game=initial,scope="all",period="all",revision=0;
 const draw=async()=>{
  const request=++revision;
  $("#gm").innerHTML=`<section class="cinema-stage"><h2>Таблица лидеров</h2>
   <div class="cinema-filters"><label>Игра<select name="record-game">${cinemaEndless.map(key=>`<option value="${key}" ${game===key?"selected":""}>${esc(cinemaName(key))}</option>`).join("")}</select></label>
   <label>Участники<select name="record-scope"><option value="all">Все</option><option value="friends" ${scope==="friends"?"selected":""}>Друзья</option></select></label>
   <label>Период<select name="record-period"><option value="all">За всё время</option><option value="week" ${period==="week"?"selected":""}>За неделю</option></select></label></div>
   <p class="meta">Сложность «Бесконечная» · 1 очко за верный ответ · публикуется имя профиля</p>
   <div class="cinema-board" aria-live="polite">${isGuest||!userId?"Войдите, чтобы открыть рейтинг.":"Загружаем рекорды…"}</div>
   <div class="acts"><button type="button" data-gm="back">К играм</button></div></section>`;
  $("#gm").querySelector('[name=record-game]').onchange=event=>{game=event.target.value;draw();};
  $("#gm").querySelector('[name=record-scope]').onchange=event=>{scope=event.target.value;draw();};
  $("#gm").querySelector('[name=record-period]').onchange=event=>{period=event.target.value;draw();};
  gmH=null;
  if(isGuest||!userId)return;
  try{
   const rows=await cinemaRpc("cinema_leaderboard",{p_game:game,p_friends:scope==="friends",p_week:period==="week"});
   if(run!==gmRun||request!==revision)return;
   $("#gm .cinema-board").innerHTML=rows.length?`<table><caption>Лучшие результаты · до 50 игроков</caption>
   <thead><tr><th>Место</th><th>Игрок</th><th>Очки</th></tr></thead><tbody>${rows.map(row=>`<tr${row.mine?' class="cinema-mine"':""}><td>${row.place}</td><th scope="row">${esc(row.nickname)}${row.mine?" (вы)":""}</th><td>${row.score}</td></tr>`).join("")}</tbody></table>`:"Результатов пока нет.";
  }catch(error){if(run===gmRun&&request===revision)$("#gm .cinema-board").textContent=cinemaOnlineError(error);}
 };
 draw();
}

function cinemaRoomView(type) {
 const team=type==="team";
 $("#gm").innerHTML=`<section class="cinema-stage">${cinemaIcon(team?"double":"games")}<h2>${team?"Двойной сеанс":"Дружеский вызов"}</h2>
   <p>${team?"У каждого игрока своя подсказка. Обсудите версии и дайте один ответ на двоих. За игру меняются все три вида подсказок.":"Отправьте другу ссылку. Вы получите одинаковые вопросы и варианты ответов и сыграете каждый в своём темпе."}</p>
   ${team?`<ul>${cinemaVariants.map(name=>`<li>${name}</li>`).join("")}</ul>`:""}
   <div class="acts">${(team?["double"]:["emojis","crop","casting"]).map((key,i)=>`<button type="button" ${i?"":'class="main"'} data-a="create:${key}">${team?"Создать комнату":esc(cinemaName(key))}</button>`).join("")}
   <button type="button" data-gm="back">К играм</button></div><p role="status"></p></section>`;
 gmH=button=>{if(button.dataset.a.startsWith("create:"))cinemaCreateRoom(type,button.dataset.a.slice(7));};
}
function cinemaRoomChoices(room,film) {
 const counter=(room.code||"").replace(/-/g,"").slice(0,8);
 let seed=(parseInt(counter,16)^film.id)>>>0;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 const choices=cinemaDeck.filter(item=>item!==film);
 for(let i=choices.length-1;i>0;i--){const j=next()%(i+1);[choices[i],choices[j]]=[choices[j],choices[i]];}
 const options=choices.slice(0,5);
 options.splice(next()%6,0,film);
 return options;
}
async function cinemaCreateRoom(type,game) {
 if(isGuest||!userId)return guestNeed("Комнаты и дружеские вызовы");
 gmStop();
 const token=gmRun;
 $("#gm").innerHTML='<section class="cinema-stage"><p role="status">Создаём приглашение…</p><button type="button" data-gm="back">К играм</button></section>';
 try{
  const code=await cinemaRpc("cinema_create_room",{p_type:type,p_game:game,p_films:gmMix(cinemaDeck).slice(0,6).map(film=>film.id)});
  if(token!==gmRun)return;
  if(location.hash!=="#cinema-"+code)location.hash="cinema-"+code;
  else cinemaOpenRoom(code);
 }catch(error){
  if(token!==gmRun)return;
  cinemaRoomView(type);
  $("#gm [role=status]").textContent=cinemaOnlineError(error);
 }
}
function cinemaRoomData(row) {
 return {...row, films:row.films.map(id=>cinemaDeck.find(item=>item.id===id))};
}
async function cinemaOpenRoom(code) {
 if(!cinemaUuid.test(code))return;
 gmStop();
 const token=gmRun;
 const panel=$("#gm");
 panel.innerHTML='<section class="cinema-stage"><h2>Приглашение в киноигру</h2><p role="status">Открываем комнату…</p><button type="button" data-gm="back">К играм</button></section>';
 if(!userId||isGuest){
  panel.querySelector("[role=status]").textContent="Войдите в аккаунт, чтобы присоединиться. Приглашение откроется после входа.";
  panel.querySelector("[data-gm=back]").insertAdjacentHTML("beforebegin",'<button type="button" class="main" data-a="login">Войти</button>');
  gmH=()=>guestNeed("Дружеские киноигры");
  return;
 }
 try{
  const room=cinemaRoomData(await cinemaRpc("cinema_join_room",{p_code:code}));
  if(token!==gmRun)return;
  if(room.films.some(item=>!item))throw Error("Unknown film");
  if(room.type==="team")cinemaTeam(room,token);
  else cinemaDuel(room,token);
 }catch(error){if(token===gmRun)panel.querySelector("[role=status]").textContent=cinemaOnlineError(error);}
}
function cinemaInviteButtons(room) {
 return `<button type="button" data-a="invite">Скопировать приглашение</button><button type="button" data-gm="back">К играм</button>`;
}
function cinemaDuel(room,token) {
 const draw=()=>{
  const finished=room.mine!==null;
  $("#gm").innerHTML=`<section class="cinema-stage"><h2>Дружеский вызов · ${esc(cinemaName(room.game))}</h2>
   <p role="status">Ваш результат: <b>${room.mine??"—"}</b> · Друг: <b>${room.other??(room.joined?"ещё играет":"не присоединился")}</b></p>
   ${room.mine!==null&&room.other!==null?`<p>${room.mine===room.other?"Ничья":room.mine>room.other?"Вы выиграли":"Друг выиграл"}</p>`:""}
   <div class="acts">${finished?'<button type="button" data-a="refresh">Обновить результаты</button>':'<button type="button" class="main" data-a="play">Начать игру</button>'}${cinemaInviteButtons(room)}</div></section>`;
  gmH=async button=>{
   if(button.dataset.a==="invite")return cinemaCopy(cinemaUrl("cinema-"+room.code));
   if(button.dataset.a==="play")return cinemaRun(room.game,false,{...room,picks:[]});
   if(button.dataset.a!=="refresh")return;
   button.disabled=true;
   try{const fresh=await cinemaRpc("cinema_join_room",{p_code:room.code});if(token===gmRun){room=cinemaRoomData(fresh);draw();}}
   catch(error){if(token===gmRun){button.disabled=false;$("#gm [role=status]").textContent=cinemaOnlineError(error);}}
  };
 };
 draw();
}
async function cinemaDuelFinish(room,score,token) {
 const panel=$("#gm"), status=document.createElement("p"), retry=document.createElement("button");
 status.setAttribute("role","status");status.textContent="Сохраняем результат…";
 retry.type="button";retry.textContent="Повторить отправку";retry.hidden=true;
 panel.querySelector(".cinema-stage").append(status,retry);
 const submit=async()=>{
  retry.hidden=true;
  try{
   await cinemaRpc("cinema_finish_duel",{p_code:room.code,p_picks:room.picks});
   const result=await cinemaRpc("cinema_join_room",{p_code:room.code});
   if(token===gmRun)cinemaDuel(cinemaRoomData(result),token);
  }catch(error){if(token===gmRun){status.textContent="На экране "+score+" очков. "+cinemaOnlineError(error);retry.hidden=false;}}
 };
 retry.onclick=submit;
 await submit();
}
function cinemaTeam(room,token) {
 let busy=false;
 const draw=()=>{
  const complete=room.round===room.films.length;
  const active=room.joined&&!complete;
  const film=room.films[room.round];
  const kind=room.round%3;
  const first=(room.host?0:1)===room.round%2;
  const clue=!active?"":kind===0?(first?cinemaPicture(film,"crop",1):cinemaRound("emojis",film)):
   kind===1?(first?cinemaRound("cast",film):cinemaRound("synopsis",film)):
   `<p class="cinema-clue">${esc(first?film.director+" · "+film.year:film.detail)}</p>`;
  const options=active?cinemaRoomChoices(room,film):[];
  const previous=room.round?room.films[room.round-1]:null;
  $("#gm").innerHTML=`<section class="cinema-stage"><h2>Двойной сеанс</h2>
   <p><b>${room.score}</b> верных ответов</p>
   <p role="status">${complete?"Сеанс завершён.":!room.joined?"Отправьте ссылку второму игроку.":`Раунд ${room.round+1} из ${room.films.length} · ${cinemaVariants[kind]}`}</p>
   ${previous?`<p>Прошлый ответ: <b>${esc(previous.title)}</b> · ${room.last_good?"верно":"мимо"}</p>`:""}
   ${clue}${active?`<div class="gm-o">${options.map(item=>`<button type="button" data-a="team:${item.id}">${esc(item.title)}</button>`).join("")}</div>
   <p class="meta">Сначала обсудите подсказки, затем один из вас выбирает ответ.</p>`:""}
   <div class="acts">${cinemaInviteButtons(room)}</div></section>`;
  gmH=async button=>{
   const action=button.dataset.a;
   if(action==="invite")return cinemaCopy(cinemaUrl("cinema-"+room.code));
   if(!active||busy||!action.startsWith("team:"))return;
   button.disabled=true;busy=true;
   try{
    const next=await cinemaRpc("cinema_team_guess",{p_code:room.code,p_round:room.round,p_pick:Number(action.slice(5))});
    if(token===gmRun){room=cinemaRoomData(next);draw();}
   }catch(error){if(token===gmRun){button.disabled=false;$("#gm [role=status]").textContent=cinemaOnlineError(error);}}
   finally{busy=false;}
  };
 };
 const poll=async()=>{
  if(token!==gmRun)return;
  if(!busy)try{
   const fresh=await cinemaRpc("cinema_join_room",{p_code:room.code});
   if(token!==gmRun)return;
   if(!busy&&(fresh.round!==room.round||fresh.joined!==room.joined)){room=cinemaRoomData(fresh);draw();}
  }catch(error){if(token===gmRun)$("#gm [role=status]").textContent=cinemaOnlineError(error);}
  if(token===gmRun&&room.round<room.films.length)gmLater(poll,3500);
 };
 draw();
 if(room.round<room.films.length)gmLater(poll,3500);
}

function cinemaOnSpoilers() {
 const enabled=LS("cinema:spoilers","0")==="1";
 document.documentElement.classList.toggle("cinema-spoilers",enabled);
 document.querySelectorAll("#cinema-spoiler,input[data-cinema-setting]").forEach(input=>input.checked=enabled);
 document.querySelectorAll("details.cinema-description").forEach(item=>item.open=!enabled);
}
function cinemaDescription(content) {
 return `<details class="cinema-description"${LS("cinema:spoilers","0")==="1"?"":" open"}><summary>Показать описание</summary><p>${esc(content)}</p></details>`;
}
function cinemaToggleSpoilers(input) {
 LSS("cinema:spoilers",input.checked?"1":"0");
 cinemaOnSpoilers();
}
function cinemaMenu() {
 const panel=$("#gm");
 const daily=`<div class="cinema-menu-feature"><div><span class="cinema-eyebrow">${cinemaIcon("frame-daily")} Кадр дня</span><h2>Узнаете фильм по одному фрагменту?</h2><p>Четыре попытки. Один кадр для всех.</p></div><button type="button" data-g="frame-daily" class="main">Угадать фильм</button></div>`;
 panel.insertAdjacentHTML("afterbegin",daily);
 panel.querySelector(".gm-lv").insertAdjacentHTML("afterend",`<div class="cinema-menu-actions"><button type="button" data-g="board">Таблица лидеров</button><button type="button" data-g="duel">Дружеский вызов</button>
  <label><input type="checkbox" id="cinema-spoiler"> Без спойлеров</label></div>`);
 
 cinemaOnSpoilers();
}
let cinemaRouteKey="";
function cinemaRoute() {
 const hash=location.hash.slice(1);
 const room=hash.startsWith("cinema-")&&cinemaUuid.test(hash.slice(7));
 if(!room&&hash!=="daily"&&hash!=="games"){cinemaRouteKey="";return;}
 if(!userId&&!isGuest){
  if(room)return;
  guestGo();
 }
 const key=hash+"|"+(userId||(isGuest?"guest":""));
 if(key===cinemaRouteKey)return;
 cinemaRouteKey=key;
 go("games");
 if(!$("#gm"))return;
 if(room)cinemaOpenRoom(hash.slice(7));
 else if(hash==="daily")$("#gm [data-g=frame-daily]")?.click();
}
function cinemaClearLink() {
 if(location.hash==="#daily"||location.hash==="#games"||location.hash.startsWith("#cinema-")){
  history.replaceState(null,"",location.pathname+location.search);
  cinemaRouteKey="";
 }
}
function cinemaInit() {
 for(const [tab,key] of [["home","home"],["recs","mind"],["colls","collections"]]){
  for(const button of document.querySelectorAll(`#tabs [data-t="${tab}"],#bnav [data-t="${tab}"]`)){
   button.querySelector("svg")?.remove();
   button.insertAdjacentHTML("afterbegin",cinemaIcon(key));
  }
 }
 for(const [query,key] of [[':is(#tabs,#bnav) [data-t="watchlist"]',"watch"],[':is(#tabs,#bnav) [data-t="watched"]',"seen"],['[data-m="feedback"]',"feedback"]]){
  for(const el of document.querySelectorAll(query)){
   el.querySelector("svg")?.remove();
   el.insertAdjacentHTML("afterbegin",cinemaIcon(key));
  }
 }
 cinemaOnSpoilers();
 document.addEventListener("change",event=>{if(event.target.matches("#cinema-spoiler,input[data-cinema-setting]"))cinemaToggleSpoilers(event.target);});
 $("#cinemaGuestDaily").onclick=()=>{tourEnd();go("games");$("#gm [data-g=frame-daily]")?.click();};
 addEventListener("hashchange",()=>{cinemaRoute();cinemaFeedbackLink();});
 addEventListener("load",()=>{cinemaRoute();cinemaFeedbackLink();},{once:true});
}

async function cinemaFeedbackBadge() {
 const owner=userId;
 if(!owner||isGuest)return new Map();
 let rows;
 try{rows=await cinemaRpc("feedback_unread");}catch{return new Map();}
 if(owner!==userId||!Array.isArray(rows))return new Map();
 const counts=new Map(rows.map(row=>[row.ticket,Number(row.unread)]));
 const total=[...counts.values()].reduce((a,b)=>a+b,0);
 for(const el of document.querySelectorAll("[data-feedback-unread]")){
  el.hidden=total===0;el.textContent=total>99?"99+":String(total);
  el.setAttribute("aria-label",total+" непрочитанных ответов");
 }
 return counts;
}
function cinemaFeedbackLink() {
 const match=location.hash.match(/^#feedback-(.+)$/);
 if(!match||!cinemaUuid.test(match[1])||!userId||isGuest)return;
 history.replaceState(null,"",location.pathname+location.search);
 openFeedback(match[1]);
}
