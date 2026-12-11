const pastShows = pastEvents.filter(event => event.kind !== 'Afterparty');
const futureShows = TOUR.upcoming;
const allShows = [...pastShows, ...futureShows];
const tourPercent = Math.round(100 * pastShows.length / allShows.length);
$('tour-progress').value = tourPercent;
$('progress-pct').textContent = tourPercent + '%';
$('progress-label').textContent = pastShows.length + ' / ' + allShows.length + ' shows played · ' +
  futureShows.length + ' upcoming · 2026–27';
function showSummary(element, label, show) {
  element.innerHTML = '<small>' + label + '</small><strong>' + escapeHTML(show.city) + '</strong><span>' +
    fullDate(show.date) + ' · ' + escapeHTML(show.festival || show.venue) + '</span>' +
    (show.surprise.length ? '<span>Surprise song · ' + escapeHTML(show.surprise.join(' + ')) + '</span>' : '');
}
showSummary($('next-show'),'NEXT STOP',futureShows[0]);
showSummary($('last-show'),'LAST SHOW',pastShows.at(-1));

const map = $('world-map');
const mapViews = {world:'0 0 900 350',americas:'125 40 250 320',europe:'365 22 204 128',asia:'614 100 280 224'};
const playedCities = new Set(pastShows.map(cityName));
const upcomingCities = new Set(futureShows.map(cityName));
map.innerHTML = '<title>5SOS world tour stops</title><path class="land" fill-rule="evenodd" d="' + TOUR.land + '"/>' +
  [...new Set([...playedCities,...upcomingCities])].map(city=>{
    const [lat,lon] = TOUR.locations[city];
    const x = (lon+180)*2.5;
    const y = (83-lat)*2.5;
    const played = playedCities.has(city);
    const upcoming = upcomingCities.has(city);
    return (upcoming?'<circle cx="'+x+'" cy="'+y+'" r="'+(played?'5':'3')+
      '" fill="none" stroke="#ededed" stroke-width="1.45" vector-effect="non-scaling-stroke"/>':'')+
      (played?'<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="#ff6da9" stroke="#231327" stroke-width=".8"/>':'');
  }).join('');
$('map-controls').addEventListener('click',event=>{
  const button = event.target.closest('[data-map]');
  if(!button) return;
  map.setAttribute('viewBox',mapViews[button.dataset.map]);
  $('map-controls').querySelectorAll('button').forEach(control=>control.setAttribute('aria-pressed',String(control===button)));
});

const stampKey = event => event.date + '|' + event.city;
const stampable = new Map(pastShows.map(event=>[stampKey(event),event]));
const passportStorage='eas-passport-v1';
const passportPrefix='5SOS-';
const stampsPerPage=4;
let chosenStamps=[];
let passportPage=0;
function validStamps(values) {
  if(!Array.isArray(values) || values.some(value=>typeof value!=='string'||!stampable.has(value))) {
    throw new Error('Invalid show stamp');
  }
  return [...new Set(values)].sort();
}
try { chosenStamps=validStamps(JSON.parse(localStorage.getItem(passportStorage)||'[]')); }
catch { chosenStamps=[]; }
$('stamp-date').innerHTML=pastShows.map(show=>'<option value="'+escapeHTML(stampKey(show))+'">'+
  escapeHTML(fullDate(show.date)+' · '+show.city)+'</option>').join('');
function makeCode(){
  const bytes=new TextEncoder().encode(JSON.stringify(chosenStamps));
  return passportPrefix+btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join(''));
}
function passportPages(){return Math.max(1,Math.ceil(chosenStamps.length/stampsPerPage));}
function pageStamps(page){return chosenStamps.slice((page-1)*stampsPerPage,page*stampsPerPage).map(id=>stampable.get(id));}
function passportSheet(page,removable){
  const shows=pageStamps(page);
  return '<div class="book-page"><h3>Tour stamps · '+page+'</h3>'+(shows.length?
    '<div class="stamp-grid">'+shows.map(show=>'<div class="stamp"><span aria-hidden="true">★</span><strong>'+escapeHTML(show.city)+
      '</strong><span>'+fullDate(show.date)+'</span>'+(removable?'<button type="button" data-remove-stamp="'+escapeHTML(stampKey(show))+'">Remove stamp</button>':'')+
      '</div>').join('')+'</div>':'<p>Your concert stamps will appear here.</p>')+'</div>';
}
function updatePassport(){
  passportPage=Math.max(0,Math.min(passportPage,passportPages()));
  $('passport-book').innerHTML=passportPage===0?
    '<div class="book-cover"><b aria-hidden="true">★</b><h3>5SOS PASSPORT</h3><p>EVERYONE’S A STAR! WORLD TOUR</p></div>':
    passportSheet(passportPage,true);
  $('page-prev').disabled=passportPage===0;
  $('page-next').disabled=passportPage===passportPages();
  $('page-next').textContent=passportPage===0?'Open passport':'Next';
  $('page-label').textContent=passportPage===0?chosenStamps.length+' stamps':passportPage+' / '+passportPages();
  $('passport-code').value=makeCode();
}
function savePassport(message){
  try { localStorage.setItem(passportStorage,JSON.stringify(chosenStamps)); }
  catch { message+=' Browser storage is unavailable. Copy your passport code to keep your stamps.'; }
  $('passport-note').textContent=message;
  updatePassport();
}
$('page-prev').addEventListener('click',()=>{passportPage--;updatePassport();});
$('page-next').addEventListener('click',()=>{passportPage++;updatePassport();});
$('stamp-add').addEventListener('click',()=>{
  const id=$('stamp-date').value;
  if(!stampable.has(id)) return;
  if(chosenStamps.includes(id)){
    $('passport-note').textContent='This show already has a stamp.';
    return;
  }
  chosenStamps=validStamps([...chosenStamps,id]);
  passportPage=Math.floor(chosenStamps.indexOf(id)/stampsPerPage)+1;
  savePassport('Stamp added.');
});
$('passport-book').addEventListener('click',event=>{
  const id=event.target.closest('[data-remove-stamp]')?.dataset.removeStamp;
  if(!id) return;
  chosenStamps=chosenStamps.filter(stamp=>stamp!==id);
  savePassport('Stamp removed.');
});
$('passport-copy').addEventListener('click',async ()=>{
  try { await navigator.clipboard.writeText($('passport-code').value);$('passport-note').textContent='Passport code copied.'; }
  catch { $('passport-code').select();$('passport-note').textContent='Select and copy your passport code.'; }
});
$('passport-restore').addEventListener('click',()=>{
  try{
    const code=$('passport-import').value.trim();
    if(!code.startsWith(passportPrefix)||code.length>20000) throw new Error('Invalid passport code');
    const bytes=Uint8Array.from(atob(code.slice(passportPrefix.length)),ch=>ch.charCodeAt(0));
    const imported=validStamps(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
    chosenStamps=validStamps([...chosenStamps,...imported]);
    passportPage=1;
    savePassport('Passport stamps restored.');
  }catch{$('passport-note').textContent='That passport code could not be restored.';}
});
$('passport-print').addEventListener('click',()=>{
  const printout=document.createElement('div');
  printout.id='print-passport';
  printout.hidden=true;
  printout.innerHTML='<h1>5SOS Passport</h1>'+Array.from({length:passportPages()},(_,i)=>passportSheet(i+1,false)).join('');
  document.body.append(printout);
  try { window.print(); }
  finally { printout.remove(); }
});
$('passport-png').addEventListener('click',()=>{
  const canvas=document.createElement('canvas');
  canvas.width=1200;
  canvas.height=760;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#30223e';ctx.fillRect(0,0,1200,760);
  ctx.textAlign='center';ctx.fillStyle='#e6fa7b';ctx.font='bold 68px sans-serif';ctx.fillText('★ 5SOS PASSPORT ★',600,108);
  ctx.fillStyle='#faf7ee';ctx.font='30px sans-serif';ctx.fillText(passportPage?'TOUR STAMPS · PAGE '+passportPage:'EVERYONE’S A STAR! WORLD TOUR',600,160);
  if(passportPage) pageStamps(passportPage).forEach((show,index)=>{
    const x=80+index%2*535,y=225+Math.floor(index/2)*230;
    ctx.strokeStyle=index%2?'#7edee4':'#ff6da9';ctx.lineWidth=4;ctx.strokeRect(x,y,485,178);
    ctx.fillStyle='#faf7ee';ctx.font='bold 32px sans-serif';ctx.fillText(show.city,x+242,y+73,455);
    ctx.font='26px sans-serif';ctx.fillText(fullDate(show.date),x+242,y+126);
  });
  const link=document.createElement('a');
  link.download='5SOS-Passport-'+(passportPage||'cover')+'.png';
  link.href=canvas.toDataURL('image/png');
  link.click();
});
updatePassport();

const stars=['#ff6da9','#e6fa7b','#7edee4','#ff965c'];
const effects=window.matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
let lastStar=0;
document.addEventListener('pointermove',event=>{
  if(!effects.matches || event.pointerType!=='mouse' || performance.now()-lastStar<45) return;
  lastStar=performance.now();
  const star=document.createElement('span');
  const color=stars[Math.floor(Math.random()*stars.length)];
  star.className='trail-star';
  star.setAttribute('aria-hidden','true');
  star.textContent='✦';
  star.style.cssText='left:'+event.clientX+'px;top:'+event.clientY+'px;color:'+color+';--drift:'+(Math.random()*24-12)+'px;';
  const parent=dialog.open?dialog:document.body;
  parent.append(star);
  setTimeout(()=>star.remove(),600);
},{passive:true});
