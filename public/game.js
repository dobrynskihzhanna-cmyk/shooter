const $ = (s, root = document) => root.querySelector(s);
const uid = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const esc = value => String(value ?? "").replace(/[&<>'"]/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[char]));
const shuffle = items => [...items].sort(() => Math.random() - .5);
const makeQ = (sentence, correct, a, b) => ({id:uid(), sentence, correct, wrong:[a,b]});
const blankQ = () => makeQ("", "", "", "");
const TRACKER_TOPICS = Object.freeze({
  "to-be": "TO BE",
  "can": "CAN",
  "have-got": "HAVE GOT"
});

const BUILTIN = [
  {id:"to-be",title:"To Be",description:"am, is или are?",icon:"★",color:"lime",builtin:true,questions:[
    makeQ("I _____ eleven years old.","am","is","are"),makeQ("My sister _____ at school.","is","am","are"),makeQ("They _____ good friends.","are","am","is"),makeQ("We _____ from Russia.","are","is","am"),makeQ("It _____ a funny cat.","is","am","are"),makeQ("You _____ very kind.","are","is","am"),makeQ("My name _____ Alex.","is","are","am"),makeQ("The books _____ on the desk.","are","is","am"),makeQ("I _____ ready for school.","am","are","is"),makeQ("Mum and Dad _____ at home.","are","am","is")
  ]},
  {id:"can",title:"Can",description:"can, can’t и вопросы",icon:"⚡",color:"violet",builtin:true,questions:[
    makeQ("Birds _____ fly.","can","can’t","cans"),makeQ("A fish _____ walk.","can’t","can","cans"),makeQ("_____ you swim?","Can","Are","Do can"),makeQ("My baby brother _____ read yet.","can’t","can","isn’t"),makeQ("We _____ play football after school.","can","cans","are"),makeQ("_____ Kate speak English?","Can","Does can","Is"),makeQ("Dogs _____ climb trees.","can’t","can","don’t can"),makeQ("I _____ help you with the bag.","can","am","cans"),makeQ("You _____ park here. It is forbidden.","can’t","can","aren’t"),makeQ("_____ your friend ride a bike?","Can","Is","Does")
  ]},
  {id:"have-got",title:"Have Got",description:"have got или has got?",icon:"◆",color:"orange",builtin:true,questions:[
    makeQ("I _____ a new bike.","have got","has got","am got"),makeQ("Tom _____ blue eyes.","has got","have got","is got"),makeQ("We _____ a car.","haven’t got","hasn’t got","isn’t got"),makeQ("My dog _____ a long tail.","has got","have got","got has"),makeQ("They _____ two sisters.","have got","has got","are got"),makeQ("She _____ a red pencil case.","has got","have got","is got"),makeQ("I _____ any homework today.","haven’t got","hasn’t got","don’t got"),makeQ("Ben _____ a skateboard.","hasn’t got","haven’t got","isn’t got"),makeQ("_____ you got a pet?","Have","Has","Are"),makeQ("_____ Anna got a brother?","Has","Have","Is")
  ]}
];

const state = {
  screen:"home", sound:localStorage.getItem("gs-sound") !== "off",
  custom:read("gs-topics",[]), records:read("gs-records",{}), topic:null, deck:[], index:0,
  answers:[], lives:3, score:0, clean:0, mistakes:0, mistake:false, locked:false, result:"win", editing:null, errors:{}
};
let audio;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function save(){localStorage.setItem("gs-topics",JSON.stringify(state.custom));localStorage.setItem("gs-records",JSON.stringify(state.records));localStorage.setItem("gs-sound",state.sound?"on":"off")}
function tone(kind="click"){
  if(!state.sound)return;
  try{audio ||= new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain(),hz={click:360,shot:180,hit:620,bad:110,win:780}[kind];o.type=kind==="bad"?"sawtooth":"sine";o.frequency.setValueAtTime(hz,audio.currentTime);if(kind==="win")o.frequency.exponentialRampToValueAtTime(1100,audio.currentTime+.18);g.gain.setValueAtTime(.06,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.2);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.21)}catch{}
}
function topbar(back=false){return `<header class="topbar"><button class="brand brand-logo" data-go="home" aria-label="Grammar Shooter — на главный экран"><img src="neurostars-logo.png" alt="NeuroStars Grammar Shooter"></button><div class="top-actions">${back?'<button class="ghost" data-back>← Назад</button>':''}<button class="sound" data-sound aria-label="${state.sound?'Выключить':'Включить'} звук">${state.sound?'🔊':'🔇'}</button></div></header>`}
function toast(message){let node=$(".toast");if(node)node.remove();document.body.insertAdjacentHTML("beforeend",`<div class="toast">${esc(message)}</div>`);setTimeout(()=>$(".toast")?.remove(),2500)}
function go(screen){state.screen=screen;render();scrollTo(0,0)}
function allTopics(){return [...BUILTIN,...state.custom]}

function render(){
  const views={home:renderHome,game:renderGame,result:renderResult,"editor-list":renderEditorList,editor:renderEditor};
  $("#app").innerHTML=views[state.screen](); bindCommon();
}
function bindCommon(){
  $("[data-sound]")?.addEventListener("click",()=>{state.sound=!state.sound;save();render()});
  document.querySelectorAll("[data-go='home']").forEach(button=>button.addEventListener("click",()=>go("home")));
  $("[data-back]")?.addEventListener("click",()=>{if(state.screen==="game"&&!confirm("Текущий результат будет потерян. Выйти?"))return;go(state.screen==="game"?"home":state.screen==="editor"?"editor-list":"home")});
}

function renderHome(){return `<main class="app home">${topbar()}<section class="hero"><div class="hero-orbit orbit-a"></div><div class="hero-orbit orbit-b"></div><div class="eyebrow"><span>●</span> АНГЛИЙСКИЙ В ИГРЕ</div><h1>Целься. Думай.<br><em>Побеждай!</em></h1><p>Подстрели два неправильных ответа и сохрани правильный. У тебя 3 жизни и 10 заданий!</p><div class="hero-badges"><span class="life">♥ ♥ ♥</span><span>10 заданий</span><span>5 класс</span></div></section><section class="topics-section"><div class="section-head"><div><span class="kicker">ВЫБЕРИ МИССИЮ</span><h2>Грамматические темы</h2></div><button class="editor-button" id="open-editor"><span>✎</span><span><small>СОЗДАВАЙ СВОЁ</small>Редактор тем</span><b>→</b></button></div><div class="topic-grid">${allTopics().map(topicCard).join("")}</div></section><footer><span>Учись играя</span><a class="author-link" href="https://vk.ru/english_neurostars" target="_blank" rel="noopener noreferrer"><b>★</b><span><small>АВТОР ИГРЫ</small>English NeuroStars</span><strong>↗</strong></a><span>Grammar Shooter © 2026</span></footer></main>`}
function topicCard(t,i){const playable=t.questions.length>=10;return `<article class="topic-card ${esc(t.color)}" data-topic="${esc(t.id)}"><div class="mission-art" aria-hidden="true"></div><div class="card-top"><span class="number">${String(i+1).padStart(2,"0")}</span><span class="topic-icon">${esc(t.icon)}</span><span class="ready ${t.builtin?'':'custom'}">${t.builtin?'ГОТОВО':'МОЯ ТЕМА'}</span></div><div class="mission-copy"><h3>${esc(t.title)}</h3></div><p class="mission-description">${esc(t.description)}</p><div class="card-meta"><span class="record-star">★</span><span>РЕКОРД: <b>${state.records[t.id]||0}</b></span></div><button class="play-button" data-play="${esc(t.id)}" ${playable?'':'disabled'}><span>▶</span>${playable?'Начать миссию':'Нужно 10 вопросов'}</button></article>`}

function startGame(id){
  const topic=allTopics().find(t=>t.id===id);if(!topic||topic.questions.length<10)return;
  Object.assign(state,{screen:"game",topic,deck:shuffle(topic.questions).slice(0,10),index:0,lives:3,score:0,clean:0,mistakes:0,mistake:false,locked:false});prepareAnswers();window.grammarShooterTracker?.startAttempt(TRACKER_TOPICS[topic.id]||topic.title,topic.id,topic.title);tone();render();
}
function prepareAnswers(){const q=state.deck[state.index];state.answers=shuffle([{text:q.correct,correct:true,hit:false},...q.wrong.map(text=>({text,correct:false,hit:false}))])}
function renderGame(){
  const q=state.deck[state.index], sentence=esc(q.sentence).replace("_____",'<b class="blank">_____</b>');
  return `<main class="app game-page">${topbar(true)}<section class="game-hud"><div><small>МИССИЯ</small><strong>${esc(state.topic.title)}</strong></div><div class="progress"><span>Вопрос ${state.index+1} из 10</span><i><b style="width:${(state.index+1)*10}%"></b></i></div><div class="hud-stats"><span class="score">★ ${state.score}</span><span class="hearts">${[0,1,2].map(i=>`<i class="${i<state.lives?'alive':'lost'}">♥</i>`).join("")}</span></div></section><section class="arena"><div class="mission-tip"><b>ПОДСКАЗКА</b> Подстрели два неправильных ответа</div><div class="sentence-card"><small>ЗАПОЛНИ ПРОПУСК</small><h2>${sentence}</h2></div><div class="targets">${state.answers.map((a,i)=>`<button class="target target-${i} ${a.hit?'hit':''}" data-shoot="${i}" ${a.hit?'disabled':''}><span class="key">${i+1}</span><span class="target-ring"><span>${a.hit?'✦':esc(a.text)}</span></span></button>`).join("")}</div><div class="feedback-slot"></div></section></main>`
}
function impactBurst(arena,x,y,type){
  const burst=document.createElement("span");
  burst.className=`impact-burst ${type}`;burst.setAttribute("aria-hidden","true");
  burst.style.left=`${x}px`;burst.style.top=`${y}px`;
  burst.innerHTML=Array.from({length:12},(_,n)=>`<i style="--spark-angle:${n*30}deg"></i>`).join("");
  arena.append(burst);setTimeout(()=>burst.remove(),560);
}
function launchProjectile(target,type,onImpact){
  const arena=$(".game-page .arena");if(!arena){onImpact();return}
  const arenaRect=arena.getBoundingClientRect(),targetRect=target.getBoundingClientRect();
  aimCannon(targetRect.left+targetRect.width/2,targetRect.top+targetRect.height/2);
  const cannonStyle=getComputedStyle(arena,"::after");
  const cannonHeight=parseFloat(cannonStyle.height)||330,cannonBottom=parseFloat(cannonStyle.bottom)||-190;
  const angle=parseFloat(arena.style.getPropertyValue("--cannon-angle"))||0;
  const shift=parseFloat(arena.style.getPropertyValue("--cannon-shift"))||0;
  const radians=angle*Math.PI/180,pivotY=cannonHeight*.88,muzzleY=cannonHeight*.025;
  const cannonTop=arenaRect.height-cannonBottom-cannonHeight,relativeY=muzzleY-pivotY;
  const startX=arenaRect.width/2+shift-relativeY*Math.sin(radians);
  const startY=cannonTop+pivotY+relativeY*Math.cos(radians);
  const endX=targetRect.left-arenaRect.left+targetRect.width/2;
  const endY=targetRect.top-arenaRect.top+targetRect.height/2;
  const dx=endX-startX,dy=endY-startY,flightAngle=Math.atan2(dy,dx)*180/Math.PI+90;
  const shot=document.createElement("span");shot.className="plasma-shot";shot.setAttribute("aria-hidden","true");shot.innerHTML="<i></i>";
  shot.style.left=`${startX}px`;shot.style.top=`${startY}px`;arena.append(shot);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animation=shot.animate([
    {transform:`translate(-50%,-50%) rotate(${flightAngle}deg) scale(.65)`,opacity:.75},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${flightAngle}deg) scale(1.15)`,opacity:1}
  ],{duration:reduced?80:Math.max(280,Math.min(440,Math.hypot(dx,dy)*.55)),easing:"cubic-bezier(.18,.78,.22,1)",fill:"forwards"});
  animation.onfinish=()=>{shot.remove();impactBurst(arena,endX,endY,type);onImpact()};
}
function resolveShot(i,btn){
  if(state.screen!=="game")return;const a=state.answers[i];if(!a)return;
  if(a.correct){
    state.mistake=true;state.mistakes++;state.lives--;tone("bad");btn?.classList.add("mistake");showFeedback("Ой! Этот ответ нужно оставить","bad");updateHud();
    if(state.lives<=0)setTimeout(()=>finish("lose"),900);
    else setTimeout(()=>{state.locked=false;btn?.classList.remove("mistake")},800);
    return;
  }
  a.hit=true;state.score+=100;tone("hit");btn?.classList.add("hit");if(btn){btn.disabled=true;const label=btn.querySelector(".target-ring span");if(label)label.textContent="✦"}updateHud();
  if(state.answers.filter(x=>!x.correct&&x.hit).length===2){
    if(!state.mistake){state.score+=200;state.clean++}updateHud();const q=state.deck[state.index];showFeedback(`Верно! ${q.sentence.replace("_____",q.correct)}`,"good");
    setTimeout(()=>{if(state.index===9)finish("win");else{state.index++;state.mistake=false;state.locked=false;prepareAnswers();render()}},1450);
  }else setTimeout(()=>{state.locked=false},260);
}
function shoot(i){
  const answer=state.answers[i],btn=$(`[data-shoot='${i}']`);if(state.locked||!answer||answer.hit||!btn)return;
  state.locked=true;tone("shot");launchProjectile(btn,answer.correct?"warning":"destroy",()=>resolveShot(i,btn));
}
function showFeedback(text,type){const slot=$(".feedback-slot");slot.innerHTML=`<div class="feedback ${type}">${esc(text)}</div>`;if(type==="bad")setTimeout(()=>{if(slot)slot.innerHTML=""},800)}
function updateHud(){$(".score").textContent=`★ ${state.score}`;$(".hearts").innerHTML=[0,1,2].map(i=>`<i class="${i<state.lives?'alive':'lost'}">♥</i>`).join("")}
function finish(kind){if(state.screen!=="game")return;state.result=kind;state.screen="result";if(kind==="win"){state.score+=500;if(state.score>(state.records[state.topic.id]||0))state.records[state.topic.id]=state.score;window.grammarShooterTracker?.finishAttempt({correct:state.clean,total:10,mistakes:state.mistakes,percent:Math.round(state.clean/10*100),score:state.score})}save();tone(kind==="win"?"win":"bad");render()}
function renderResult(){const win=state.result==="win",last=state.deck[state.index];return `<main class="app result-page">${topbar()}<section class="result-card"><span class="kicker">${win?'МИССИЯ ВЫПОЛНЕНА':'МИССИЯ НА ПАУЗЕ'}</span><h1>${win?'Тема пройдена!':'Попробуем ещё раз?'}</h1><p>${win?'Отличная работа! Ты спас правильные ответы.':'Ошибки помогают учиться. В следующий раз точно получится!'}</p>${win?'':`<div class="answer-reveal">Правильный ответ: <b>${esc(last.correct)}</b></div>`}<div class="result-stats"><div><small>СЧЁТ</small><strong>${state.score}</strong></div><div><small>БЕЗ ОШИБОК</small><strong>${state.clean} / 10</strong></div><div><small>ЖИЗНИ</small><strong class="life">${state.lives?'♥'.repeat(state.lives):'—'}</strong></div></div><div class="result-actions"><button class="primary" data-replay>↻ Сыграть ещё раз</button><button class="secondary" data-go="home">На главный экран</button></div></section></main>`}

function renderEditorList(){return `<main class="app editor-page">${topbar(true)}<section class="editor-wrap"><div class="editor-title"><div><span class="kicker">МАСТЕРСКАЯ</span><h1>Редактор тем</h1><p>Создай свою грамматическую миссию — это займёт всего несколько минут.</p></div><button class="primary" data-new>＋ Новая тема</button></div><div class="editor-tools"><button class="secondary" data-import>⇧ Импортировать JSON</button><input id="import-file" hidden type="file" accept="application/json"><span>Стандартные темы можно копировать и менять под себя.</span></div><div class="topic-list"><h2>Мои темы <span>${state.custom.length}</span></h2>${state.custom.length?state.custom.map(topicRow).join(""):'<div class="empty"><b>✎</b><h3>Здесь появятся твои темы</h3><p>Создай первую тему или импортируй готовую.</p><button data-new>Создать тему</button></div>'}</div><div class="topic-list builtins"><h2>Стандартные темы</h2>${BUILTIN.map(topicRow).join("")}</div></section></main>`}
function topicRow(t){return `<div class="topic-row"><span class="mini-icon ${esc(t.color)}">${esc(t.icon)}</span><div class="row-copy"><h3>${esc(t.title)}</h3><p>${t.questions.length} вопросов · ${esc(t.description||"Без описания")}</p></div><div class="row-actions"><button data-play="${esc(t.id)}" ${t.questions.length<10?'disabled':''}>Играть</button><button data-edit="${esc(t.id)}">${t.builtin?'Создать копию':'Редактировать'}</button>${t.builtin?'':`<button data-export="${esc(t.id)}">Скачать</button><button class="danger" data-delete="${esc(t.id)}">Удалить</button>`}</div></div>`}
function newTopic(){state.editing={id:uid(),title:"",description:"",icon:"✦",color:"blue",questions:[blankQ()]};state.errors={};go("editor")}
function editTopic(id){let t=allTopics().find(x=>x.id===id);if(!t)return;t=structuredClone(t);if(t.builtin){t.id=uid();t.title+=" — копия";delete t.builtin}state.editing=t;state.errors={};go("editor")}
function validate(){const t=state.editing,e={};if(!t.title.trim())e.title="Введите название темы";if(t.questions.length<10)e.questions=`Добавьте ещё ${10-t.questions.length} вопрос(а)`;const seen=new Set();t.questions.forEach((q,i)=>{const answers=[q.correct,...q.wrong].map(v=>v.trim().toLowerCase());if((q.sentence.match(/_____/g)||[]).length!==1)e[i]="Добавьте ровно один пропуск _____";else if(answers.some(v=>!v))e[i]="Заполните все три варианта";else if(new Set(answers).size<3)e[i]="Все варианты должны отличаться";else if(seen.has(q.sentence.trim().toLowerCase()))e[i]="Такой вопрос уже есть";seen.add(q.sentence.trim().toLowerCase())});state.errors=e;return !Object.keys(e).length}
function renderEditor(){const t=state.editing,errCount=Object.keys(state.errors).length;return `<main class="app editor-page">${topbar(true)}<section class="editor-wrap form-wrap"><div class="editor-title"><div><span class="kicker">КОНСТРУКТОР</span><h1>${esc(t.title||"Новая тема")}</h1><p>Заполни тему и добавь минимум 10 вопросов.</p></div><div class="save-actions"><button class="secondary" data-draft>Черновик</button><button class="secondary" data-save>Сохранить</button><button class="primary" data-save-play>Сохранить и играть</button></div></div>${errCount?`<div class="error-summary">Нужно исправить: ${errCount}</div>`:""}<div class="topic-basics"><label>Название темы<input data-field="title" maxlength="40" value="${esc(t.title)}" placeholder="Например: Present Simple">${state.errors.title?`<em>${esc(state.errors.title)}</em>`:""}</label><label>Короткое описание<input data-field="description" maxlength="120" value="${esc(t.description)}" placeholder="Что мы тренируем?"></label></div><div class="questions-head"><div><h2>Вопросы <span>${t.questions.length}/10</span></h2><p>В каждом вопросе один правильный и два неправильных ответа.</p>${state.errors.questions?`<em>${esc(state.errors.questions)}</em>`:""}</div><button data-add>＋ Добавить вопрос</button></div><div class="question-list">${t.questions.map(questionEditor).join("")}</div><button class="add-question" data-add>＋ Добавить ещё вопрос</button></section></main>`}
function questionEditor(q,i){return `<article class="question-editor"><div class="question-number">${String(i+1).padStart(2,"0")}</div><div class="question-fields"><label>Предложение с пропуском<input data-q="${i}" data-qfield="sentence" value="${esc(q.sentence)}" placeholder="She _____ my friend."></label><div class="answer-fields"><label class="right-answer">Правильный ответ<input data-q="${i}" data-qfield="correct" value="${esc(q.correct)}" placeholder="is"></label><label>Неправильный ответ<input data-q="${i}" data-qfield="wrong0" value="${esc(q.wrong[0])}" placeholder="am"></label><label>Неправильный ответ<input data-q="${i}" data-qfield="wrong1" value="${esc(q.wrong[1])}" placeholder="are"></label></div>${state.errors[i]?`<em class="field-error">${esc(state.errors[i])}</em>`:""}</div><div class="question-actions"><button data-clone="${i}" title="Создать копию">⧉</button><button data-remove="${i}" title="Удалить" ${state.editing.questions.length===1?'disabled':''}>×</button></div></article>`}
function exportTopic(id){const t=state.custom.find(x=>x.id===id);if(!t)return;const blob=new Blob([JSON.stringify({version:1,...t},null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`${t.title.replace(/\W+/g,"-")||"topic"}.json`;a.click();URL.revokeObjectURL(a.href)}
async function importTopic(file){try{const data=JSON.parse(await file.text()),valid=typeof data.title==="string"&&Array.isArray(data.questions)&&data.questions.every(q=>typeof q.sentence==="string"&&typeof q.correct==="string"&&Array.isArray(q.wrong)&&q.wrong.length===2&&q.wrong.every(x=>typeof x==="string"));if(!valid)throw 0;state.editing={...data,id:uid(),builtin:false,title:`${data.title} — импорт`,icon:data.icon||"✦",color:data.color||"blue",questions:data.questions.map(q=>({...q,id:uid()}))};state.errors={};go("editor");toast("Тема импортирована — проверьте и сохраните")}catch{toast("Не удалось импортировать файл")}}
function saveTopic(play=false){if(!validate()){render();return}const t={...state.editing,builtin:false};state.custom=[...state.custom.filter(x=>x.id!==t.id),t];save();if(play)startGame(t.id);else go("editor-list")}

document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.id==="open-editor")go("editor-list");
  if(b.dataset.play)startGame(b.dataset.play);
  if(b.dataset.replay!==undefined)startGame(state.topic.id);
  if(b.dataset.shoot!==undefined)shoot(Number(b.dataset.shoot));
  if(b.dataset.new!==undefined)newTopic();
  if(b.dataset.edit)editTopic(b.dataset.edit);
  if(b.dataset.export)exportTopic(b.dataset.export);
  if(b.dataset.delete&&confirm("Удалить эту тему?")){state.custom=state.custom.filter(t=>t.id!==b.dataset.delete);save();render()}
  if(b.dataset.import!==undefined)$("#import-file").click();
  if(b.dataset.add!==undefined){state.editing.questions.push(blankQ());render()}
  if(b.dataset.clone!==undefined){const i=Number(b.dataset.clone),copy=structuredClone(state.editing.questions[i]);copy.id=uid();state.editing.questions.splice(i+1,0,copy);render()}
  if(b.dataset.remove!==undefined){state.editing.questions.splice(Number(b.dataset.remove),1);render()}
  if(b.dataset.draft!==undefined){localStorage.setItem("gs-draft",JSON.stringify(state.editing));toast("Черновик сохранён")}
  if(b.dataset.save!==undefined)saveTopic(false);
  if(b.dataset.savePlay!==undefined)saveTopic(true);
});
document.addEventListener("input",e=>{const input=e.target;if(input.dataset.field)state.editing[input.dataset.field]=input.value;if(input.dataset.q!==undefined){const q=state.editing.questions[Number(input.dataset.q)],field=input.dataset.qfield;if(field==="wrong0")q.wrong[0]=input.value;else if(field==="wrong1")q.wrong[1]=input.value;else q[field]=input.value}if(state.editing)localStorage.setItem("gs-draft",JSON.stringify(state.editing))});
document.addEventListener("change",e=>{if(e.target.id==="import-file"&&e.target.files[0])importTopic(e.target.files[0])});
document.addEventListener("keydown",e=>{if(state.screen==="game"&&["1","2","3"].includes(e.key))shoot(Number(e.key)-1);if(e.key==="Escape"&&state.screen==="game"&&confirm("Текущий результат будет потерян. Выйти?"))go("home")});

let cannonAimFrame=0;
function aimCannon(clientX,clientY){
  const arena=$(".game-page .arena");if(!arena)return;
  const rect=arena.getBoundingClientRect(),centerX=rect.left+rect.width/2,pivotY=rect.bottom+40;
  const angle=Math.max(-32,Math.min(32,Math.atan2(clientX-centerX,Math.max(120,pivotY-clientY))*180/Math.PI));
  const shift=Math.max(-20,Math.min(20,(clientX-centerX)/rect.width*40));
  arena.style.setProperty("--cannon-angle",`${angle.toFixed(2)}deg`);
  arena.style.setProperty("--cannon-shift",`${shift.toFixed(2)}px`);
}
document.addEventListener("pointermove",event=>{if(state.screen!=="game")return;cancelAnimationFrame(cannonAimFrame);cannonAimFrame=requestAnimationFrame(()=>aimCannon(event.clientX,event.clientY))});
document.addEventListener("pointerleave",()=>{const arena=$(".game-page .arena");if(arena){arena.style.setProperty("--cannon-angle","0deg");arena.style.setProperty("--cannon-shift","0px")}});
render();
