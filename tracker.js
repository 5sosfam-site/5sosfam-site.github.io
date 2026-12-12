const pastShows = pastEvents.filter(event => event.kind !== 'Afterparty');
const futureShows = TOUR.upcoming;
const allShows = [...pastShows, ...futureShows];
const tourPercent = Math.round(100 * pastShows.length / allShows.length);
$('tour-progress').value = tourPercent;
const tourComet=$('tour-comet');
tourComet.style.setProperty('--tour-completion',tourPercent+'%');
tourComet.classList.add('tour-comet-playing');
$('progress-pct').textContent = tourPercent + '%';
$('progress-label').textContent = pastShows.length + ' / ' + allShows.length + ' shows played · ' +
  futureShows.length + ' upcoming · 2026–27';
function showSummary(element, label, show) {
  element.innerHTML = '<small>' + label + '</small><strong>' + escapeHTML(show.city) + '</strong><span>' +
    fullDate(show.date) + ' · ' + escapeHTML(show.festival || show.venue) + '</span>' +
    (show.surprise.length ? '<span>Surprise song · ' + escapeHTML(show.surprise.join(' + ')) + '</span>' : '');
}
const activeShow=()=>futureShows.find(item=>!isPast(item));
function renderNextStop(){
  const next=$('next-show');
  const today=localDay();
  const show=activeShow();
  if(!show){next.innerHTML='<div class="ticket-body"><small>NEXT STOP</small><strong>No upcoming shows</strong></div>';return;}
  const days=Math.max(0,Math.round((Date.parse(show.date)-today)/86400000));
  next.innerHTML='<div class="ticket-body"><small>✈ &nbsp; NEXT STOP</small><strong>'+escapeHTML(show.city)+'</strong><span>'+
    (show.end?dateLabel(show.date)+' – '+fullDate(show.end):fullDate(show.date))+' · '+escapeHTML(show.festival||show.venue)+
    '</span></div><div class="ticket-stub"><strong>'+(days||'Today')+'</strong><span>'+
    (days===1?'day to go':days>1?'days to go':'show day')+'</span></div>';
}
showSummary($('last-show'),'LAST STOP',pastShows.at(-1));

const map = $('world-map');
const mapViews = {world:[0,0,900,350],americas:[125,34,235,322],europe:[408,34,126,104],asia:[565,81,335,238]};
const countryGroups = [
 ['United Kingdom','europe',55,-5,'Belfast|Glasgow|Birmingham, UK|London|Manchester|Cardiff|Donington Park|Halifax|Newport, Isle of Wight|Cornwall'],
 ['Ireland','europe',52,-12,'Dublin'],
 ['Belgium','europe',49,1,'Antwerp|Werchter'],
 ['Netherlands','europe',54,5,'Amsterdam|Landgraaf'],
 ['France','europe',46,1,'Paris'],
 ['Germany','europe',51,12,'Cologne|Hamburg|Berlin|Munich|Mainz'],
 ['Norway','europe',62,8,'Oslo (Bærum)'],
 ['Sweden','europe',62,21,'Stockholm'],
 ['Denmark','europe',57,10,'Copenhagen'],
 ['Poland','europe',53,23,'Łódź|Gdynia'],
 ['Czechia','europe',49,17,'Ostrava'],
 ['Austria','europe',46,14,'Graz|Vienna'],
 ['Hungary','europe',46,23,'Budapest|Debrecen'],
 ['Romania','europe',49,28,'Bonțida'],
 ['Bulgaria','europe',42,23,'Sofia'],
 ['Türkiye','europe',39,34,'Istanbul'],
 ['Italy','europe',42,13,'Assago (Milan)|Mantova|Rome'],
 ['Spain','europe',40,-2,'Madrid|Valencia'],
 ['Portugal','europe',37,-10,'Lisbon|Oeiras'],
 ['Canada','americas',59,-105,'Hamilton|Montreal|Vancouver|Calgary|Toronto'],
 ['United States','americas',36,-101,''],
 ['Mexico','americas',21,-100,'Mexico City|Guadalajara (Zapopan)'],
 ['Colombia','americas',6,-72,'Bogotá'],
 ['Peru','americas',-11,-67,'Lima'],
 ['Brazil','americas',-14,-49,'São Paulo|Belo Horizonte'],
 ['Chile','americas',-39,-78,'Santiago'],
 ['Argentina','americas',-42,-61,'Buenos Aires'],
 ['India','asia',24,79,'Mumbai'],
 ['Thailand','asia',18,99,'Bangkok'],
 ['Malaysia','asia',6,100,'Kuala Lumpur'],
 ['Singapore','asia',-2,106,'Singapore'],
 ['Indonesia','asia',-10,116,'Jakarta'],
 ['Philippines','asia',12,128,'Manila (Pasay)'],
 ['South Korea','asia',38,123,'Seoul (Goyang)'],
 ['Japan','asia',41,145,'Tokyo'],
 ['Taiwan','asia',27,124,'Taipei'],
 ['Hong Kong','asia',24,109,'Hong Kong'],
 ['Australia','asia',-27,133,'Brisbane|Sydney|Melbourne|Adelaide|Perth'],
 ['New Zealand','asia',-44,168,'Auckland']
];
const countryByCity = new Map(countryGroups.flatMap(([country,,,,cities])=>cities?cities.split('|').map(city=>[city,country]):[]));
const countryFor = city => countryByCity.get(city)||'United States';
const playedCities = new Set(pastShows.map(cityName));
const upcomingCities = new Set(futureShows.map(cityName));
const project = ([lat,lon]) => [(lon+180)*2.5,(83-lat)*2.5];
const coordinates = event => project(TOUR.locations[cityName(event)]);
function route(shows){
  return shows.slice(1).map((show,index)=>{
    const [x,y]=coordinates(shows[index]);
    const [nx,ny]=coordinates(show);
    if(Math.abs(nx-x)<=450) return 'M'+x+','+y+'L'+nx+','+ny;
    const wrap=nx>x?-900:900;
    return 'M'+x+','+y+'L'+(nx+wrap)+','+ny+'M'+(x-wrap)+','+y+'L'+nx+','+ny;
  }).join('');
}
const mapBackground='<title>5SOS world tour stops</title><path class="land" fill-rule="evenodd" d="'+TOUR.land+'"/>'+
  '<path class="route-played" d="'+route(pastShows)+'"/><path class="route-upcoming" d="'+route([pastShows.at(-1),...futureShows])+'"/>';
const mapDots=[...new Set([...playedCities,...upcomingCities])].map(city=>{
  const [x,y]=project(TOUR.locations[city]);
  const played=playedCities.has(city);
  return (upcomingCities.has(city)?'<circle class="map-dot-upcoming" cx="'+x+'" cy="'+y+'" r="'+(played?3.4:2.2)+'"/>':'')+
    (played?'<circle class="map-dot-played" cx="'+x+'" cy="'+y+'" r="1.7"/>':'');
}).join('');
let currentMap='world';
let mapView=mapViews.world;
let mapScale=1;
const mapMaxScale=6;
const zoomIn=$('map-zoom-in');
const zoomOut=$('map-zoom-out');
function applyMapView(){
  map.setAttribute('viewBox',mapView.join(' '));
  map.classList.toggle('map-can-pan',mapScale>1);
  zoomIn.disabled=mapScale===mapMaxScale;
  zoomOut.disabled=mapScale===1;
}
function zoomMap(factor,anchor,destination=anchor){
  const scale=Math.min(mapMaxScale,Math.max(1,mapScale*factor));
  const [baseX,baseY,baseWidth,baseHeight]=mapViews[currentMap];
  const [x,y,width,height]=mapView;
  const newWidth=baseWidth/scale;
  const newHeight=baseHeight/scale;
  const [ax,ay]=anchor||[x+width/2,y+height/2];
  const [dx,dy]=destination||[ax,ay];
  const nextView=[
    Math.max(baseX,Math.min(baseX+baseWidth-newWidth,ax-(dx-x)*newWidth/width)),
    Math.max(baseY,Math.min(baseY+baseHeight-newHeight,ay-(dy-y)*newHeight/height)),
    newWidth,newHeight
  ];
  if(nextView.every((value,index)=>Math.abs(value-mapView[index])<.00001)) return false;
  mapView=nextView;
  mapScale=scale;
  applyMapView();
  return true;
}
function renderMap(region){
  applyMapView();
  map.setAttribute('data-region',region);
  const labels=countryGroups.filter(([,area])=>area===region).map(([name,,lat,lon])=>{
    const [x,y]=project([lat,lon]);
    return '<text class="map-label" x="'+x+'" y="'+y+'">'+escapeHTML(name)+'</text>';
  });
  const active=activeShow();
  let marker='';
  if(active){
    const [x,y]=coordinates(active);
    const [left,top,width,height]=mapViews[region];
    if(x>=left&&x<=left+width&&y>=top&&y<=top+height){
      const nearRight=x>left+width*.74;
      const font=region==='world'?12:region==='europe'?3.8:7;
      marker='<circle class="map-current" cx="'+x+'" cy="'+y+'" r="'+font*.52+'"/>'+
        '<text class="map-city-label" x="'+(x+(nearRight?-1:1)*font*.7)+'" y="'+Math.max(top+font,y-font*.42)+
        '" font-size="'+font+'" text-anchor="'+(nearRight?'end':'start')+'">'+escapeHTML(cityName(active))+'</text>';
    }
  }
  map.innerHTML=mapBackground+mapDots+labels.join('')+marker;
}
renderMap(currentMap);
renderTour();
renderNextStop();
let lastCalendarDay=localDay();
window.setInterval(()=>{
  if(lastCalendarDay===localDay()) return;
  lastCalendarDay=localDay();
  renderNextStop();
  renderMap(currentMap);
  renderTour();
  renderStampOptions();
},60000);
$('map-controls').addEventListener('click',event=>{
  const button=event.target.closest('[data-map]');
  if(!button) return;
  currentMap=button.dataset.map;
  mapView=mapViews[currentMap];
  mapScale=1;
  renderMap(currentMap);
  $('map-controls').querySelectorAll('button').forEach(control=>control.setAttribute('aria-pressed',String(control===button)));
});
zoomIn.addEventListener('click',()=>zoomMap(1.35));
zoomOut.addEventListener('click',()=>zoomMap(1/1.35));
function mapPoint(x,y){
  const matrix=map.getScreenCTM();
  if(!matrix) return null;
  const point=map.createSVGPoint();
  point.x=x;
  point.y=y;
  const location=point.matrixTransform(matrix.inverse());
  return [location.x,location.y];
}
map.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.metaKey||!event.deltaY) return;
  const point=mapPoint(event.clientX,event.clientY);
  if(!point) return;
  const [x,y,width,height]=mapView;
  const anchor=point[0]>=x&&point[0]<=x+width&&point[1]>=y&&point[1]<=y+height?point:null;
  const unit=event.deltaMode===1?16:event.deltaMode===2?map.clientHeight:1;
  const delta=Math.max(-240,Math.min(240,event.deltaY*unit));
  if(zoomMap(Math.exp(-delta*.0024),anchor)) event.preventDefault();
},{passive:false});
const mapPointers=new Map();
function mapGesture(){
  const [first,second]=mapPointers.values();
  if(!second) return {center:first,span:1};
  return {
    center:[(first[0]+second[0])/2,(first[1]+second[1])/2],
    span:Math.max(8,Math.hypot(first[0]-second[0],first[1]-second[1]))
  };
}
map.addEventListener('pointerdown',event=>{
  if(event.button!==0||mapPointers.size===2||(event.pointerType==='mouse'&&mapScale===1)) return;
  mapPointers.set(event.pointerId,[event.clientX,event.clientY]);
  map.setPointerCapture(event.pointerId);
  map.classList.add('map-dragging');
});
map.addEventListener('pointermove',event=>{
  if(!mapPointers.has(event.pointerId)) return;
  const before=mapGesture();
  mapPointers.set(event.pointerId,[event.clientX,event.clientY]);
  const after=mapGesture();
  const anchor=mapPoint(...before.center);
  const destination=mapPoint(...after.center);
  if(anchor&&destination) zoomMap(after.span/before.span,anchor,destination);
});
function releaseMapPointer(event){
  mapPointers.delete(event.pointerId);
  if(!mapPointers.size) map.classList.remove('map-dragging');
}
for(const type of ['pointerup','pointercancel','lostpointercapture']) map.addEventListener(type,releaseMapPointer);


const stampKey = event => event.date + '|' + event.city;
const stampable = new Map(allShows.map(event=>[stampKey(event),event]));
const passportStorage='eas-passport-v1';
const passportPrefix='5SOS-';
const stampsPerPage=4;
let chosenStamps=[];
let stampPositions=Object.create(null);
let passportPage=0;
let editingPassport=false;
let selectedStamp=null;
let passportId;
function validStamps(values) {
  if(!Array.isArray(values)) {
    throw new Error('Invalid show stamp');
  }
  return [...new Set(values.filter(value=>typeof value==='string'&&stampable.has(value)))];
}
function readPassport(value){
  const stamps=validStamps(Array.isArray(value)?value:value?.stamps);
  const positions=Object.create(null);
  for(const id of stamps){
    const point=value?.positions?.[id];
    if(Array.isArray(point)&&point.length===2&&point.every(n=>Number.isFinite(n)&&n>=0&&n<=1)) positions[id]=point;
  }
  return {stamps,positions,id:/^[A-Z0-9]{6}$/.test(value?.id||'')?value.id:null};
}
try {
  const saved=readPassport(JSON.parse(localStorage.getItem(passportStorage)||'[]'));
  chosenStamps=saved.stamps;
  stampPositions=saved.positions;
  passportId=saved.id;
}catch { chosenStamps=[]; }
const idAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
if(!passportId) passportId=Array.from(crypto.getRandomValues(new Uint8Array(6)),byte=>idAlphabet[byte%idAlphabet.length]).join('');
const idText=()=> '5SOSFam - '+passportId;
const passportState=()=>({stamps:chosenStamps,positions:stampPositions,id:passportId});
try{localStorage.setItem(passportStorage,JSON.stringify(passportState()));}catch{}
if(chosenStamps.length) passportPage=1;
const stampColors=['#ff5da4','#e8f578','#67e0e5','#ff975d','#c6a2fa','#ffd884','#90dfba','#fa8cbf'];
function stampColor(show){
  const country=countryFor(cityName(show));
  let hash=2166136261;
  for(const char of country) hash=Math.imul(hash^char.codePointAt(0),16777619);
  return stampColors[(hash>>>0)%stampColors.length];
}
const stampOutline='M90 5 112 46 167 52 130 87 140 149 90 125 40 149 50 87 13 52 68 46Z';
const stampPlate='M54 72 127 69 131 114 49 118Z';
const stampFlash='M125 53 128 61 136 64 128 67 125 75 122 67 114 64 122 61Z';
const stampInk='#211826';
const stampPaper='#fff3e3';
function stampLabel(show){
  const city=cityName(show).toLocaleUpperCase('en');
  if(city.length<=12) return [city];
  const spaces=[...city.matchAll(/ /g)].map(match=>match.index);
  if(!spaces.length) return [city];
  const split=spaces.reduce((best,index)=>Math.abs(city.length/2-index)<Math.abs(city.length/2-best)?index:best);
  return [city.slice(0,split),city.slice(split+1)];
}
function stampTypography(show){
  const lines=stampLabel(show);
  return [...lines.map((label,index)=>[label,lines.length===1?94:86+11*index,lines.length===1?13:10.5]),
    ['5SOS WORLD TOUR',lines.length===1?108:109,6.4]];
}
function stampArtwork(show){
  const color=stampColor(show);
  const label=stampTypography(show).map(([line,y,size])=>{
    const fit=[...line].length*size*.7>69?' textLength="69" lengthAdjust="spacingAndGlyphs"':'';
    return '<text x="90" y="'+y+'" font-size="'+size+'"'+fit+'>'+escapeHTML(line)+'</text>';
  }).join('');
  return '<svg class="stamp-artwork" viewBox="0 0 180 160" role="img" aria-label="'+escapeHTML(cityName(show)+' · '+fullDate(show.date)+' · 5SOS World Tour')+'">'+
    '<path d="'+stampOutline+'" transform="translate(3 4)" fill="'+stampInk+'"/>'+
    '<path d="'+stampOutline+'" fill="'+color+'" stroke="'+stampInk+'" stroke-width="4" stroke-linejoin="round"/>'+
    '<path d="'+stampOutline+'" transform="translate(12 11) scale(.87)" fill="none" stroke="'+stampInk+'" stroke-width="1.3" stroke-dasharray="2 3"/>'+
    '<path d="'+stampPlate+'" fill="'+stampInk+'"/><path d="'+stampFlash+'" fill="'+stampPaper+'" stroke="'+stampInk+'" stroke-width="1.5"/>'+
    '<g fill="'+stampPaper+'" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900">'+label+'</g></svg>';
}
function paintPassportStamp(ctx,show){
  const outline=new Path2D(stampOutline);
  ctx.lineJoin='round';
  ctx.save();ctx.translate(3,4);ctx.fillStyle=stampInk;ctx.fill(outline);ctx.restore();
  ctx.fillStyle=stampColor(show);ctx.fill(outline);ctx.lineWidth=4;ctx.strokeStyle=stampInk;ctx.stroke(outline);
  ctx.save();ctx.translate(12,11);ctx.scale(.87,.87);ctx.lineWidth=1.3;ctx.setLineDash([2,3]);ctx.stroke(outline);ctx.restore();
  ctx.fillStyle=stampInk;ctx.fill(new Path2D(stampPlate));
  const flash=new Path2D(stampFlash);
  ctx.fillStyle=stampPaper;ctx.fill(flash);ctx.lineWidth=1.5;ctx.stroke(flash);
  for(const [line,y,size] of stampTypography(show)){
    ctx.font='900 '+size+'px Arial Black, Arial, sans-serif';ctx.fillText(line,90,y,69);
  }
}

const stampPosition=(id,index)=>stampPositions[id]||[index%2,Math.floor(index/2)];
function renderStampOptions(){
  const picker=$('stamp-date');
  const selected=picker.value;
  picker.innerHTML='<option value="" disabled selected>Select a city and date</option>'+allShows.filter(isPast).map(show=>'<option value="'+escapeHTML(stampKey(show))+'">'+
    escapeHTML(cityName(show)+' · '+fullDate(show.date))+'</option>').join('');
  if(stampable.has(selected)&&isPast(stampable.get(selected))) picker.value=selected;
}
renderStampOptions();
function makeCode(){
  const bytes=new TextEncoder().encode(JSON.stringify(passportState()));
  return passportPrefix+btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join(''));
}
function passportPages(){return Math.max(1,Math.ceil(chosenStamps.length/stampsPerPage));}
function pageStamps(page){return chosenStamps.slice((page-1)*stampsPerPage,page*stampsPerPage).map(id=>stampable.get(id));}
function passportSheet(page,editable){
  const shows=pageStamps(page);
  return '<div class="book-page"><h3>Tour stamps · '+page+'</h3>'+
    '<div class="stamp-paper">'+(!shows.length?'<p class="stamp-empty">Your concert stamps will appear here.</p>':'')+
    '<span class="passport-oval-logo stamp-watermark" aria-hidden="true"><img src="'+coverLogoSources[1]+'" alt=""></span>'+
    '<img class="stamp-tally" src="'+coverLogoSources[0]+'" alt=""><div class="stamp-field">'+shows.map((show,index)=>{
      const id=stampKey(show);
      const [x,y]=stampPosition(id,index);
      const name=escapeHTML(cityName(show));
      return '<div class="star-stamp'+(id===selectedStamp&&editable?' selected-stamp':'')+'" style="left:'+x*100+'%;top:'+y*100+'%" '+
        (editable?'data-stamp="'+escapeHTML(id)+'" tabindex="0" aria-label="Move '+name+' stamp"':'')+
        '>'+stampArtwork(show)+'</div>';
    }).join('')+'</div></div></div>';
}
const coverFigures=[
  "M58 200Q46 187 50 170L45 161 52 154 47 144 59 140 58 128 70 131 78 120 89 127 102 122 112 132 124 135 124 146 133 152 130 169Q134 192 115 207L126 220 132 263 123 294 127 338 104 339 96 282 89 299 92 337 68 337 69 291 60 261 58 225 68 207Z",
  "M157 205Q137 184 143 160L132 149 147 150 133 131 151 139 142 109 164 126 168 96 183 122 198 99 201 125 225 111 217 138 234 132 222 150 235 154 222 164Q228 186 207 205L200 217 220 232 218 266 206 276 225 346 212 357 157 357 142 347 155 275 143 266 145 231 165 215Z",
  "M245 204Q225 189 227 166L233 144 248 131 271 129 281 137 296 142 305 156 307 179 297 198 285 206 289 216 306 231 309 262 295 276 305 325 280 331 266 279 249 328 226 324 238 272 224 250 229 226 252 213Z",
  "M347 204L328 223 315 213 319 193 314 178 319 158 314 145 323 127 336 121 351 123 362 115 378 119 388 129 401 134 410 150 409 169 415 185 408 204 398 218 383 214 379 222 398 241 399 275 387 285 389 339 364 344 355 298 348 342 325 340 329 284 320 269 323 235 341 220Z"
];
const coverInk='#291631';
const coverPaper='#ee83ae';
function coverMark(){
  return '<svg viewBox="0 95 460 264" role="img" aria-label="Four oversized silhouettes inspired by the Everyone’s a Star! album cover">'+
    '<g fill="'+coverInk+'">'+coverFigures.map(path=>'<path d="'+path+'"/>').join('')+'</g></svg>';
}
const coverLogoSources=['passport-tally.jpg','passport-oval.jpg'];
const coverOvalCrop=[.253,.21,.496,.312];
function passportCover(){
  return '<div class="book-cover passport-cover"><div class="cover-frame"><img class="passport-tally-logo" src="'+coverLogoSources[0]+'" alt="5SOS tally logo">'+
    '<h3>PASSPORT</h3><div class="cover-mark">'+coverMark()+'</div>'+
    '<div class="cover-signature"><span class="passport-oval-logo"><img src="'+coverLogoSources[1]+'" alt="Oval star logo"></span>'+
    '<p class="cover-tour">EVERYONE’S A STAR!<br><span>WORLD TOUR</span></p></div></div></div>';
}

function updatePassport(){
  passportPage=Math.max(0,Math.min(passportPage,passportPages()));
  $('passport-book').innerHTML=passportPage===0?passportCover():passportSheet(passportPage,editingPassport);
  $('passport-id').value=idText();
  $('passport-edit').textContent=editingPassport?'Done':'Add or edit stamps';
  $('passport-edit').setAttribute('aria-expanded',String(editingPassport));
  $('stamp-editor').hidden=!editingPassport;
  $('stamp-help').hidden=!editingPassport;
  $('stamp-delete').disabled=!selectedStamp||!editingPassport;
  $('page-prev').disabled=passportPage===0;
  $('page-next').disabled=passportPage===passportPages();
  $('page-next').textContent=passportPage===0?'Open passport':'Next';
  $('page-label').textContent=passportPage===0?'Cover':'Page '+passportPage+' / '+passportPages();
  $('passport-code').value=makeCode();
}
$('passport-edit').addEventListener('click',()=>{
  editingPassport=!editingPassport;
  selectedStamp=null;
  if(editingPassport&&passportPage===0) passportPage=1;
  updatePassport();
});
function savePassport(message){
  try { localStorage.setItem(passportStorage,JSON.stringify(passportState())); }
  catch { message+=' Browser storage is unavailable. Copy your passport code to keep your stamps.'; }
  $('passport-note').textContent=message;
  updatePassport();
}
$('page-prev').addEventListener('click',()=>{passportPage--;selectedStamp=null;updatePassport();});
$('page-next').addEventListener('click',()=>{passportPage++;selectedStamp=null;updatePassport();});
$('stamp-add').addEventListener('click',()=>{
  const id=$('stamp-date').value;
  if(!editingPassport) return;
  if(!stampable.has(id)||!isPast(stampable.get(id))){
    $('passport-note').textContent='Choose a city and date first.';
    $('stamp-date').focus();
    return;
  }
  const existing=chosenStamps.includes(id);
  if(!existing){
    const page=Math.floor(chosenStamps.length/stampsPerPage)+1;
    const used=pageStamps(page).map((show,index)=>stampPosition(stampKey(show),index));
    const slots=[[0,0],[1,0],[0,1],[1,1]];
    const clearance=slot=>Math.min(...used.map(point=>Math.hypot(point[0]-slot[0],point[1]-slot[1])));
    stampPositions[id]=slots.reduce((best,slot)=>clearance(slot)>clearance(best)?slot:best,slots[0]);
  }
  chosenStamps=validStamps([...chosenStamps,id]);
  passportPage=Math.floor(chosenStamps.indexOf(id)/stampsPerPage)+1;
  selectedStamp=id;
  savePassport((existing?'Your saved stamp · ':'Stamp added · ')+cityName(stampable.get(id)));
  const stamp=[...passportBook.querySelectorAll('[data-stamp]')].find(item=>item.dataset.stamp===id);
  stamp?.focus({preventScroll:true});
  stamp?.scrollIntoView({block:'nearest'});

});
$('stamp-delete').addEventListener('click',()=>{
  if(!editingPassport||!selectedStamp) return;
  chosenStamps=chosenStamps.filter(stamp=>stamp!==selectedStamp);
  delete stampPositions[selectedStamp];
  selectedStamp=null;
  savePassport('Stamp removed.');
});
const passportBook=$('passport-book');
function selectStamp(stamp){
  selectedStamp=stamp.dataset.stamp;
  passportBook.querySelectorAll('[data-stamp]').forEach(item=>item.classList.toggle('selected-stamp',item===stamp));
  $('stamp-delete').disabled=false;
}
passportBook.addEventListener('focusin',event=>{
  if(editingPassport&&event.target.dataset.stamp) selectStamp(event.target);
});
const clampStamp=value=>Math.max(0,Math.min(1,value));
let dragStamp=null;
function placeStamp(stamp,x,y){
  const point=[clampStamp(x),clampStamp(y)];
  stampPositions[stamp.dataset.stamp]=point;
  stamp.style.left=point[0]*100+'%';
  stamp.style.top=point[1]*100+'%';
}
function commitStampPosition(){
  try {localStorage.setItem(passportStorage,JSON.stringify(passportState()));}
  catch {$('passport-note').textContent='Browser storage unavailable. Copy your updated passport code.';}
  $('passport-code').value=makeCode();
}
passportBook.addEventListener('pointerdown',event=>{
  const stamp=event.target.closest('[data-stamp]');
  if(!editingPassport||!stamp||event.target.closest('button')||event.button!==0||dragStamp) return;
  const field=stamp.parentElement.getBoundingClientRect();
  if(!field.width||!field.height) return;
  const rect=stamp.getBoundingClientRect();
  dragStamp={stamp,field,pointer:event.pointerId,dx:event.clientX-(rect.left+rect.width/2),dy:event.clientY-(rect.top+rect.height/2)};
  selectStamp(stamp);
  stamp.focus({preventScroll:true});
  stamp.setPointerCapture(event.pointerId);
});
passportBook.addEventListener('pointermove',event=>{
  if(dragStamp?.pointer!==event.pointerId) return;
  const {stamp,field,dx,dy}=dragStamp;
  placeStamp(stamp,(event.clientX-field.left-dx)/field.width,(event.clientY-field.top-dy)/field.height);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  passportBook.addEventListener(type,event=>{
    if(dragStamp?.pointer!==event.pointerId) return;
    dragStamp=null;
    commitStampPosition();
  });
}
passportBook.addEventListener('keydown',event=>{
  const shift={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[event.key];
  const stamp=event.target;
  if(!editingPassport||!shift||!stamp.dataset.stamp) return;
  event.preventDefault();
  placeStamp(stamp,parseFloat(stamp.style.left)/100+shift[0],parseFloat(stamp.style.top)/100+shift[1]);
  commitStampPosition();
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
    const imported=readPassport(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
    chosenStamps=validStamps([...chosenStamps,...imported.stamps]);
    Object.assign(stampPositions,imported.positions);
    if(imported.id) passportId=imported.id;
    selectedStamp=null;
    passportPage=1;
    savePassport('Passport stamps restored.');
  }catch{$('passport-note').textContent='That passport code could not be restored.';}
});
function loadPassportLogos(){
  return Promise.all(coverLogoSources.map(src=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=reject;
    image.src=src;
  })));
}
const passportExportWidth=1200;
const passportExportHeight=1500;
function drawPassportPage(page,logos){
  const canvas=document.createElement('canvas');
  canvas.width=passportExportWidth;
  canvas.height=passportExportHeight;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=page?'#faf0d9':coverPaper;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.textAlign='center';
  const [tally,oval]=logos;
  const [ox,oy,ow,oh]=coverOvalCrop;
  const drawOval=(x,y,width,height)=>ctx.drawImage(oval,ox*oval.width,oy*oval.height,ow*oval.width,oh*oval.height,x,y,width,height);
  if(!page){
    ctx.strokeStyle=coverInk;ctx.lineWidth=9;ctx.strokeRect(55,55,1090,1390);
    ctx.globalCompositeOperation='multiply';
    ctx.drawImage(tally,460,110,280,213);
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle=coverInk;
    ctx.font='900 154px Impact, Arial Black, sans-serif';ctx.fillText('PASSPORT',600,486,1040);
    ctx.save();ctx.translate(140,390);ctx.scale(2,2);
    coverFigures.forEach(path=>ctx.fill(new Path2D(path)));
    ctx.restore();
    ctx.globalCompositeOperation='multiply';
    drawOval(485,1128,230,105);
    ctx.globalCompositeOperation='source-over';
    ctx.font='bold 66px sans-serif';ctx.fillText('EVERYONE’S A STAR!',600,1307);
    ctx.font='bold 40px sans-serif';ctx.fillText('WORLD TOUR',600,1372);
  }else{
    ctx.fillStyle='#30223e';ctx.font='bold 58px sans-serif';
    ctx.fillText('TOUR STAMPS · '+page,600,105);
    ctx.save();
    ctx.globalCompositeOperation='multiply';
    ctx.globalAlpha=.11;
    drawOval(440,717,320,146);
    ctx.globalAlpha=.17;
    ctx.drawImage(tally,1055,1370,92,70);
    ctx.restore();
    pageStamps(page).forEach((show,index)=>{
      const [px,py]=stampPosition(stampKey(show),index);
      const x=240+720*px,y=355+880*py;
      ctx.save();ctx.translate(x-153,y-136);ctx.scale(1.7,1.7);
      paintPassportStamp(ctx,show);
      ctx.restore();
    });
  }
  return canvas;
}
function exportPages(){
  return chosenStamps.length ? Array.from({length:passportPages()},(_,index)=>index+1) : [0];
}
function downloadPassport(blob,extension){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.download='5SOSFam-'+passportId+'.'+extension;
  link.href=url;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('passport-png').addEventListener('click',async ()=>{
  try{
    const logos=await loadPassportLogos();
    const pages=exportPages();
    let image;
    if(pages[0]===0) image=drawPassportPage(0,logos);
    else{
      image=document.createElement('canvas');
      image.width=passportExportWidth;
      image.height=passportExportHeight*pages.length;
      const context=image.getContext('2d');
      pages.forEach((page,index)=>context.drawImage(drawPassportPage(page,logos),0,index*passportExportHeight));
    }
    image.toBlob(blob=>{
      if(blob) downloadPassport(blob,'png');
      else $('passport-note').textContent='Could not export the image in this browser.';
    },'image/png');
  }
  catch{$('passport-note').textContent='Could not export the image in this browser.';}
});
function makePassportPDF(canvases){
  // Use one JPEG image per PDF page to preserve the same stamp positions as the PNG.
  const encoder=new TextEncoder();
  const parts=[];
  const offsets=[0];
  let size=0;
  const write=value=>{
    const bytes=typeof value==='string'?encoder.encode(value):value;
    parts.push(bytes);
    size+=bytes.length;
  };
  const object=(id,...contents)=>{
    offsets[id]=size;
    write(id+' 0 obj\n');
    contents.forEach(write);
    write('\nendobj\n');
  };
  write('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+canvases.length+' /Kids ['+canvases.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
  canvases.forEach((canvas,index)=>{
    const page=3+3*index;
    const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.9).split(',')[1]),char=>char.charCodeAt(0));
    const height=canvas.height/2;
    const drawing='q 600 0 0 '+height+' 0 0 cm /Image Do Q\n';
    object(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 '+height+'] /Resources << /XObject << /Image '+(page+1)+' 0 R >> >> /Contents '+(page+2)+' 0 R >>');
    object(page+1,'<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream');
    object(page+2,'<< /Length '+drawing.length+' >>\nstream\n'+drawing+'endstream');
  });
  const xref=size;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(offset=>write(String(offset).padStart(10,'0')+' 00000 n \n'));
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
$('passport-print').addEventListener('click',async ()=>{
  try{
    const logos=await loadPassportLogos();
    const pages=exportPages();
    downloadPassport(makePassportPDF(pages.map(page=>drawPassportPage(page,logos))),'pdf');
  }
  catch{$('passport-note').textContent='Could not export the PDF in this browser.';}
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

const ticketCities=new Map();
for(const show of allShows){
  const city=cityName(show);
  if(!ticketCities.has(city)) ticketCities.set(city,[]);
  ticketCities.get(city).push(show);
}
const ticketCity=$('ticket-city');
ticketCity.innerHTML=[...ticketCities.keys()].sort((a,b)=>countryFor(a).localeCompare(countryFor(b))||a.localeCompare(b))
  .map(city=>'<option value="'+escapeHTML(city)+'">'+escapeHTML(countryFor(city)+' · '+city)+'</option>').join('');
if(ticketCities.has('Jakarta')) ticketCity.value='Jakarta';
let ticketDateIndex=0;
function renderTicketDates(){
  const shows=ticketCities.get(ticketCity.value)||[];
  $('ticket-dates').innerHTML=shows.map((show,index)=>'<button type="button" data-ticket-date="'+index+'" aria-pressed="'+
    String(index===ticketDateIndex)+'">'+escapeHTML(show.end?dateLabel(show.date)+' – '+dateLabel(show.end):
      formatDate(show.date,{day:'numeric',month:'short',year:'numeric'}))+'</button>').join('');
}
const ticketPreview=$('ticket-preview');
const ticketMotion=$('ticket-motion');
const ticketTurn=ticketPreview.querySelector('.ticket-turn');
const ticketFront=ticketPreview.querySelector('.ticket-front');
const ticketBack=ticketPreview.querySelector('.ticket-back');
const ticketFlip=$('ticket-flip');
let ticketYaw=0;
let ticketDrag;
function setTicketAngle(yaw,pitch=0){
  ticketYaw=yaw;
  ticketTurn.style.setProperty('--ticket-yaw',yaw+'deg');
  ticketTurn.style.setProperty('--ticket-pitch',pitch+'deg');
  const backVisible=Math.cos(yaw*Math.PI/180)<0;
  ticketFront.setAttribute('aria-hidden',String(backVisible));
  ticketBack.setAttribute('aria-hidden',String(!backVisible));
  ticketFlip.textContent=backVisible?'Show Front':'Show Back';
}
ticketFlip.addEventListener('click',()=>{
  setTicketAngle(Math.round(ticketYaw/180)*180+180);
});
ticketPreview.addEventListener('pointerdown',event=>{
  if(event.button!==0||ticketDrag||!event.target.closest('.ticket-card')) return;
  ticketDrag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:ticketYaw};
  ticketPreview.classList.add('ticket-dragging');
  ticketPreview.setPointerCapture(event.pointerId);
});
ticketPreview.addEventListener('pointermove',event=>{
  if(event.pointerId!==ticketDrag?.id) return;
  const pitch=Math.max(-25,Math.min(25,(ticketDrag.y-event.clientY)*.35));
  setTicketAngle(ticketDrag.yaw+(event.clientX-ticketDrag.x)*1.35,pitch);
});
function releaseTicketPointer(event){
  if(event.pointerId!==ticketDrag?.id) return;
  ticketDrag=null;
  ticketPreview.classList.remove('ticket-dragging');
  setTicketAngle(ticketYaw);
}
for(const type of ['pointerup','pointercancel','lostpointercapture']) ticketPreview.addEventListener(type,releaseTicketPointer);
ticketMotion.addEventListener('click',()=>{
  const paused=ticketPreview.classList.toggle('motion-paused');
  ticketMotion.textContent=paused?'Resume Animation':'Pause Animation';
});
const clearTicketPreview=()=>{
  ticketPreview.hidden=true;
  $('ticket-actions').hidden=true;
  $('ticket-hint').hidden=false;
};
ticketCity.addEventListener('change',()=>{ticketDateIndex=0;renderTicketDates();clearTicketPreview();});
$('ticket-dates').addEventListener('click',event=>{
  const button=event.target.closest('[data-ticket-date]');
  if(!button) return;
  ticketDateIndex=Number(button.dataset.ticketDate);
  for(const item of $('ticket-dates').querySelectorAll('button')){
    item.setAttribute('aria-pressed',String(item===button));
  }
  clearTicketPreview();
});
$('ticket-form').addEventListener('input',clearTicketPreview);
renderTicketDates();

function drawSouvenir(show,fan,seating,liveFoil=false){
  const canvas=document.createElement('canvas');
  canvas.width=680;
  canvas.height=1090;
  const ctx=canvas.getContext('2d');
  const city=cityName(show);
  const venue=show.venue==='TBA'?(show.festival||'Venue TBA'):show.venue;
  const date=show.end?dateLabel(show.date)+' – '+fullDate(show.end):fullDate(show.date);
  const ink='#201629',pink='#ff7bae',paper='#f5efe3';
  const write=(value,x,y,font,fill=ink,max=590,align='center')=>{
    ctx.font=font;ctx.fillStyle=fill;ctx.textAlign=align;ctx.fillText(value,x,y,max);
  };
  ctx.beginPath();ctx.roundRect(6,6,668,1078,49);ctx.fillStyle=paper;ctx.fill();
  ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke();ctx.save();ctx.clip();
  if(liveFoil){
    ctx.clearRect(24,24,632,571);
  }else{
    const foil=ctx.createLinearGradient(35,32,650,600);
    foil.addColorStop(0,'#ef759b');
    foil.addColorStop(.27,'#ffe5dd');
    foil.addColorStop(.52,'#99e8f8');
    foil.addColorStop(.76,'#c29ae5');
    foil.addColorStop(1,'#ff9fbb');
    ctx.fillStyle=foil;ctx.fillRect(24,24,632,571);
  }
  ctx.fillStyle=ink;ctx.fillRect(24,24,632,8);ctx.fillRect(24,587,632,8);
  write('5 SECONDS OF SUMMER',340,111,'bold 26px monospace',ink,565);
  write('EVERYONE’S',340,255,'900 94px Impact, sans-serif',ink,568);
  write('A STAR!',340,356,'900 132px Impact, sans-serif',ink,555);
  write('WORLD TOUR',340,419,'bold 31px monospace',ink);
  write('★   ✦   ★',340,482,'bold 37px sans-serif',ink);
  write('FAN-MADE SOUVENIR · NOT VALID FOR ENTRY',340,537,'bold 19px monospace',ink);
  ctx.strokeStyle='#887b8b';ctx.lineWidth=3;ctx.setLineDash([10,9]);
  ctx.beginPath();ctx.moveTo(31,640);ctx.lineTo(650,640);ctx.stroke();ctx.setLineDash([]);
  write('LIVE IN',48,708,'bold 24px monospace',ink,550,'left');
  write(city.toLocaleUpperCase('en'),48,775,'900 63px Impact, sans-serif',ink,582,'left');
  write(venue,48,828,'bold 27px sans-serif',ink,580,'left');
  write(date,48,870,'bold 25px monospace',ink,580,'left');
  if(fan) write(fan,48,927,'bold 25px sans-serif',ink,580,'left');
  if(seating) write(seating,48,967,'bold 22px monospace',ink,580,'left');
  ctx.fillStyle=pink;ctx.fillRect(42,1004,596,41);
  write('5SOSFAM   ✦   SOUVENIR TICKET',340,1031,'bold 19px monospace',ink,570);
  ctx.restore();
  ctx.globalCompositeOperation='destination-out';
  for(const x of [6,674]){ctx.beginPath();ctx.arc(x,640,20,0,2*Math.PI);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
  return canvas.toDataURL('image/png');
}
$('ticket-form').addEventListener('submit',event=>{
  event.preventDefault();
  const show=(ticketCities.get(ticketCity.value)||[])[ticketDateIndex];
  if(!show) return;
  const values=new FormData(event.currentTarget);
  const fan=String(values.get('fan')||'').trim();
  const seating=['section','row','seat'].flatMap(field=>{
    const value=String(values.get(field)||'').trim();
    return value?[field.toUpperCase()+' '+value]:[];
  }).join('  ·  ');
  const source=drawSouvenir(show,fan,seating);
  const preview=$('ticket-image');
  preview.src=drawSouvenir(show,fan,seating,true);
  preview.alt='5SOS souvenir ticket for '+cityName(show)+' on '+fullDate(show.date);
  $('ticket-save').href=source;
  $('ticket-save').download='5SOS-'+key(cityName(show))+'-'+show.date+'.png';
  $('ticket-hint').hidden=true;
  $('ticket-actions').hidden=false;
  ticketPreview.hidden=false;
  setTicketAngle(Math.round(ticketYaw/360)*360);
  preview.scrollIntoView({block:'nearest'});
});
$('ticket-print').addEventListener('click',()=>{
  const printable=$('ticket-image').cloneNode();
  printable.src=$('ticket-save').href;
  printable.id='ticket-print-sheet';
  document.body.append(printable);
  document.body.classList.add('printing-ticket');
  try {window.print();}
  finally {document.body.classList.remove('printing-ticket');printable.remove();}
});

const backdrop=$('site-backdrop');
const backdropToggle=$('backdrop-motion');
const backdropPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
let backdropPaused=false;
async function syncBackdrop(){
  if(backdropPreference.matches||backdropPaused) backdrop.pause();
  else{
    try{await backdrop.play();}
    catch{ /* The background control remains available if autoplay is blocked. */ }
  }
  backdropToggle.hidden=backdropPreference.matches;
  backdropToggle.textContent=backdrop.paused?'Play Background':'Pause Background';
}
backdropToggle.addEventListener('click',()=>{
  backdropPaused=!backdrop.paused;
  syncBackdrop();
});
backdropPreference.addEventListener('change',syncBackdrop);
syncBackdrop();
