const backgrounds=[['#090f20','#202f58'],['#20182d','#49375b'],['#10251f','#345a49'],['#302027','#67434a'],['#102632','#285c6a'],['#252933','#515b70'],['#45114e','#bd42a1'],['#102d65','#347ef5'],['#104d48','#20bca2'],['#572b16','#ed913c'],['#51152b','#f05b83'],['#39276a','#9265ee'],['#35465b','#8096b4'],['#52445e','#a58eb5'],['#354d47','#8eb6a3'],['#654d50','#c69b99'],['#36535e','#8bbbc6'],['#515662','#a5adbd']],orbs=[['#8ba7e5','#27365e'],['#c5a6eb','#49355f'],['#9acbb1','#315849'],['#eab19d','#75434c'],['#8bdce5','#245b6c'],['#d4dce8','#50596c'],['#ff64ad','#a32267'],['#ffb52e','#a95a10'],['#4cf0bb','#087e68'],['#5b9fff','#244da8'],['#bc75ff','#6733a9'],['#ff705f','#a62e38'],['#f5ed65','#8a7920'],['#ff9cde','#a7499b'],['#b7c5e2','#65799e'],['#d8c8e8','#87769e'],['#b9d6c5','#688f7a'],['#e8c8b9','#a57970'],['#b7dce1','#63939e'],['#e0e1e6','#888c9b']];let bgChoice=read('bgChoice',0),orbChoice=read('orbChoice',0);function theme(){let r=document.documentElement;r.style.setProperty('--base',backgrounds[bgChoice][0]);r.style.setProperty('--light',backgrounds[bgChoice][1]);r.style.setProperty('--sphere',orbs[orbChoice][0]);r.style.setProperty('--shade',orbs[orbChoice][1]);document.querySelector('meta[name=theme-color]').content=backgrounds[bgChoice][0];for(let [id,arr,choice] of [['bgColors',backgrounds,bgChoice],['orbColors',orbs,orbChoice]]){$(id).replaceChildren();arr.forEach((c,i)=>{let b=document.createElement('button');b.style.background=c[0];b.setAttribute('aria-label','Вариант '+(i+1));b.setAttribute('aria-pressed',i===choice);b.onclick=()=>{if(id==='bgColors'){bgChoice=i;write('bgChoice',i)}else{orbChoice=i;write('orbChoice',i)}theme()};$(id).append(b)})}}theme();
let unlocked=read('gardenUnlocked',1),days=read('gardenDays',[]);
function localDay(){let d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}function reward(){let d=localDay();if(!days.includes(d)){days.push(d);unlocked=Math.max(unlocked,Math.min(25,unlocked+1));write('gardenDays',days);write('gardenUnlocked',unlocked);$('remaining').textContent=unlocked<25?'Практика завершена · новое растение ♡':'Практика завершена ♡';renderGarden()}} 
// The greenhouse is loaded on the first visit. The other screens keep their own lifecycle.
let loadingGlass96=false,loadedGlass96=false;
function renderGarden(){
 const garden=$('garden');
 if(garden.hidden)return;
 const nav=document.querySelector('nav');
 if(nav&&nav.offsetHeight)garden.style.setProperty('--bar96',nav.offsetHeight+'px');
 if(loadedGlass96){window.dispatchEvent(new Event('garden96show'));return}
 if(loadingGlass96)return;
 loadingGlass96=true;
 const host=$('glass96'),script=document.createElement('script');
 script.src='./garden3d.js?v=098';
 script.onload=()=>{loadingGlass96=false;loadedGlass96=true;window.dispatchEvent(new Event('garden96show'))};
 script.onerror=()=>{
  loadingGlass96=false;script.remove();
  const retry=document.createElement('button');
  retry.textContent='Открыть оранжерею ещё раз';
  retry.onclick=()=>{host.textContent='Открываем оранжерею…';renderGarden()};
  host.replaceChildren(retry)
 };
 document.head.appendChild(script)
}
new MutationObserver(renderGarden).observe($('garden'),{attributes:true,attributeFilter:['hidden']});
if(window.ResizeObserver&&document.querySelector('nav'))new ResizeObserver(renderGarden).observe(document.querySelector('nav'));
renderGarden();
const backupKeys=['breatheGarden98','breatheGarden97','breatheGarden96','flightCompleted','messages','logs','quiet','sound-v3','soundType','volume','remind','bgChoice','orbChoice','gardenUnlocked','gardenDays','gardenPositions','gardenLight','breathingCompanion','breathingAtmosphere'];$('backup').onclick=()=>{let data={};backupKeys.forEach(k=>data[k]=read(k,null));let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='breathe-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};$('restore').onchange=async()=>{try{let data=JSON.parse(await $('restore').files[0].text());if(!data||typeof data!=='object'||!Array.isArray(data.logs)||!Array.isArray(data.messages))throw Error();if(confirm('Заменить текущий прогресс резервной копией?')){if(!data.breatheGarden98)localStorage.removeItem('breatheGarden98');if(!data.breatheGarden97)localStorage.removeItem('breatheGarden97');if(!data.breatheGarden96)localStorage.removeItem('breatheGarden96');backupKeys.forEach(k=>{if(data[k]!=null)write(k,data[k])});window.breatheRestoring97=true;location.reload()}}catch{alert('Не удалось открыть резервную копию.')}};
