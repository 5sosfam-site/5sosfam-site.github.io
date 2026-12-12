const $ = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (symbol) =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[symbol]);
const key = (value) => String(value).normalize('NFD').replace(/\p{Diacritic}/gu,'')
  .toLowerCase().replace(/[^a-z0-9]+/g,'');
const cityName = (event) => event.city.replace(/\s*\(N[123]\)$/,'');
const labelKind = (kind) => kind;
const formatDate = (date, options) => new Intl.DateTimeFormat('en-GB',
  {...options,timeZone:'UTC'}).format(new Date(date));
const dateLabel = (date) => formatDate(date,{day:'numeric',month:'short'});
const fullDate = (date) => formatDate(date,{day:'numeric',month:'long',year:'numeric'});
const dialog = $('details');
const content = $('detail-content');
const sources = {
  '2026-04-28': ['Assago setlist source','https://www.setlist.fm/setlist/5-seconds-of-summer/2026/unipol-forum-assago-italy-634e129b.html'],
  '2026-11-29': ['Manila setlist source','https://www.setlist.fm/setlist/5-seconds-of-summer/2026/mall-of-asia-arena-pasay-city-philippines-6372a68b.html'],
  '2026-12-06': ['@DigestEASTour post','https://x.com/DigestEASTour/status/2129596373771366778']
};
const solo = TOUR.base.slice(14,18);
const main = new Set([...TOUR.base.filter((song) => !solo.includes(song)), "Don't Stop"].map(key));
const concertEvents = TOUR.events.filter((event) => event.kind === 'Concert');
const pastEvents = [...TOUR.events];
TOUR.events.push(...TOUR.upcoming);
const appearances = new Map();
for(const event of TOUR.events) {
  if(event.date === '2026-04-28') {
    event.surprise = ['Start Over'];
    event.solo = true;
  }
  event.region = event.upcoming ? (event.city==='Mumbai'?'Asia':['Tempe','Austin','Las Vegas (Paradise)'].includes(event.city)?'North America':'Europe') : event.date < '2026-05-15' ? 'Europe' : event.date < '2026-09-01' ? 'North America'
    : event.date < '2026-10-01' ? 'Latin America' : event.date < '2026-11-08' ? 'Oceania' : 'Asia';
  for(const song of event.surprise) {
    const id = key(song);
    if(!appearances.has(id)) appearances.set(id,{song,events:[]});
    appearances.get(id).events.push(event);
  }
}
const chart = [...appearances.values()].filter(({song})=>song !== 'SOLOSOS')
  .sort((a,b)=>b.events.length-a.events.length || a.song.localeCompare(b.song,'en'));
const lolla = ["Not OK","No. 1 Obsession","Teeth","Easier","More","She’s Kinda Hot","Boyband","Telephone Busy","Evolve","Everyone’s a Star!","Amnesia","Ghost of You","I'm Scared I'll Never Sleep Again","Teenage Dream","She Looks So Perfect","Youngblood"];
const extra = new Set([...solo,'High'].map(key));
const groups = [
 ['surprise','Played as a surprise'],['main','Main set / encore'],['other','Festival / extra / solo'],['notyet','Not yet recorded']
];
const seenTracks = new Set();
const catalog = ALBUMS.map(([title,id,listing])=>({title,id,songs:listing.split('|').filter(song=>{
  const songId = key(song);
  if(seenTracks.has(songId)) return false;
  seenTracks.add(songId);
  return true;
})}));

const encoreSongs=new Set([key('Everyone’s a Star!'),key('Youngblood')]);
const encoreLabel=song=>encoreSongs.has(key(song))?'Encore':'';
function setlist(event) {
  if(event.date === '2026-07-05') return TOUR.cowboys.map(song=>({song,type:encoreLabel(song)}));
  if(event.date === '2026-07-30') return lolla.map((song,index)=>({song,type:index===15?'Encore':index===13?'Cover':''}));
  if(event.kind === 'Afterparty') return [];
  const rows = [];
  for(const [index,original] of TOUR.base.entries()){
    if(index>=14 && index<18 && !event.solo) continue;
    let song = original;
    if(index===10 && event.date>'2026-08-08') song = 'Evolve (Extended Remix)';
    if(index===21 && event.date>='2026-07-22' && event.date<'2026-12-03') song = "Don’t Stop";
    const type = encoreSongs.has(key(song)) ? 'Encore' : index>=14 && index<18 ? 'SOLOSOS' : '';
    rows.push({song,type});
    if(original==='Amnesia'){
      if(event.date==='2026-11-19') rows.push({song:'High',type:'Extra'});
      for(const surprise of event.surprise){
        if(surprise==='SOLOSOS') rows.push(...solo.map(song=>({song,type:'Surprise · SOLOSOS'})));
        else rows.push({song:surprise,type:'Surprise'});
      }
    }
  }
  return rows;
}

const localDay=()=>{
  const now=new Date();
  return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
};
const isPast=event=>!event.upcoming||Date.parse(event.end||event.date)<localDay();
let tourStatus='all';
function renderTour(){
  const query=key($('tour-search').value);
  const region=$('region').value;
  const kind=$('kind').value;
  const list=TOUR.events.filter(event=>
    (tourStatus==='all'||(tourStatus==='past')===isPast(event))&&(!region||event.region===region)&&(!kind||event.kind===kind)&&
    (!query||key([event.city,countryFor(cityName(event)),event.venue,event.festival||'',event.surprise.join(' '),
      event.club?'CLUBSOS':'',event.date==='2026-07-30'?'Lollapalooza':event.date==='2026-07-05'?'Cowboys Music Fest':''].join(' ')).includes(query)));
  const regions=new Map();
  for(const event of list){
    if(!regions.has(event.region)) regions.set(event.region,new Map());
    const cities=regions.get(event.region);
    const city=cityName(event);
    if(!cities.has(city)) cities.set(city,{past:[],upcoming:[]});
    const status=isPast(event)?'past':'upcoming';
    cities.get(city)[status].push(event);
  }
  $('tour-count').textContent=list.length+(list.length===1?' event':' events');
  $('events').innerHTML=[...regions].map(([name,cities])=>'<section class="tour-region"><h3 class="month">'+name+
    '</h3><div class="city-grid">'+[...cities].flatMap(([city,groups])=>
      Object.entries(groups).filter(([,events])=>events.length).map(([status,events])=>{
      const upcoming=status==='upcoming';
      const songs=upcoming?[]:[...new Set(events.flatMap(event=>event.surprise))];
      const dates=events.map(event=>event.end?dateLabel(event.date)+' – '+fullDate(event.end):fullDate(event.date));
      const places=[...new Set(events.map(event=>event.festival||event.venue).filter(venue=>venue&&venue!=='TBA'))];
      const badges=[...new Set(events.filter(event=>event.kind!=='Concert').map(event=>event.kind))];
      return '<button class="city-card" data-show-status="'+status+'" data-event="'+TOUR.events.indexOf(events[0])+'"><span class="city-copy"><span class="city-title"><strong>'+
        escapeHTML(city)+'</strong><small>'+escapeHTML(countryFor(city))+'</small></span><span class="city-meta">'+escapeHTML(dates.join(' · '))+'</span>'+
        (places.length?'<span class="city-meta">'+escapeHTML(places.join(' · '))+'</span>':'')+
        (songs.length?'<span class="event-song">♥ '+escapeHTML(songs.join(' · '))+'</span>':'')+'</span><span class="city-badges"><span class="pill">'+
        (upcoming?'Upcoming':'Done')+'</span>'+badges.map(badge=>'<span class="pill special">'+badge+'</span>').join('')+'</span></button>';
    })).join('')+'</div></section>').join('')||'<p class="muted">No events match these filters.</p>';
}
$('show-filters').addEventListener('click',event=>{
  const button=event.target.closest('[data-status]');
  if(!button) return;
  tourStatus=button.dataset.status;
  $('show-filters').querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  renderTour();
});

function status(song){
  const id = key(song);
  const states = [];
  if(appearances.has(id)) states.push('surprise');
  if(main.has(id)) states.push('main');
  if(extra.has(id) || id===key('Teenage Dream')) states.push('other');
  return states.length ? states : ['notyet'];
}
function renderSongs(){
  const query = key($('song-search').value);
  const filter = $('song-filter').value;
  for(const button of $('song-quick-filters').querySelectorAll('button')){
    button.setAttribute('aria-pressed',String(button.dataset.songFilter===filter));
  }
  let count=0;
  $('albums').innerHTML=catalog.map(album=>{
    const tracks=album.songs.filter(song=>key(song).includes(query)&&(!filter||status(song).includes(filter)));
    if(!tracks.length) return '';
    count+=tracks.length;
    const albumPlayed=album.songs.filter(song=>status(song).includes('surprise')).length;
    const albumProgress='<p class="album-progress"><span>'+albumPlayed+' / '+album.songs.length+' played</span><progress value="'+albumPlayed+'" max="'+album.songs.length+'" aria-label="Album tracks played as surprise songs"></progress></p>';
    return '<details class="album" '+(query||filter||album===catalog[0]?'open':'')+'><summary>'+escapeHTML(album.title)+' <small>· '+tracks.length+' songs</small></summary>'+albumProgress+'<div class="tracks">'+tracks.map(song=>{
      const hits=appearances.get(key(song))?.events||[];
      const count=hits.length;
      const places=hits.slice(0,3).map(event=>cityName(event)+' '+dateLabel(event.date)).join(' · ');
      const labels=groups.filter(([id])=>status(song).includes(id)).map(([id,label])=>id==='surprise'?count+'× surprise':label);
      return '<button class="song" data-song="'+escapeHTML(song)+'"><span>'+escapeHTML(song)+(places?'<small class="track-places">'+escapeHTML(places)+(count>3?' · +'+(count-3)+' more':'')+'</small>':'')+'</span><span>'+labels.join(' · ')+'</span></button>';
    }).join('')+(album.id?'<a href="https://open.spotify.com/album/'+album.id+'" target="_blank" rel="noopener">Open album on Spotify</a>':'')+'</div></details>';
  }).join('')||'<p class="muted">No songs match these filters.</p>';
  $('song-count').textContent=count+' songs';
}
function showDetail(html,mode="show"){
  dialog.dataset.mode=mode;
  $('message-label').textContent=mode==='song'?'MESSAGE.EXE':'SHOW_DETAILS';
  content.innerHTML=html;
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function showCity(event){
  const city=cityName(event);
  const past=isPast(event);
  const dates=TOUR.events.filter(item=>cityName(item)===city&&isPast(item)===past);
  showDetail('<p class="tag">'+event.region+' · '+(past?'Past Shows':'Upcoming Shows')+'</p><h2 id="detail-title">'+escapeHTML(city)+'</h2>'+dates.map(item=>{
    const index=TOUR.events.indexOf(item);
    const selected=event===item;
    const soloNote=item.solo?'SOLOSOS in the main set':item.surprise.includes('SOLOSOS')?'SOLOSOS as the surprise segment':item.solo===false?'SOLOSOS absent from the main set':'SOLOSOS status unavailable';
    const special=item.date==='2026-07-30'?'Lollapalooza':item.date==='2026-07-05'?'Cowboys Music Fest':item.club?'CLUBSOS afterparty':item.festival || '';
    return '<article class="detail-card"><h3>'+fullDate(item.date)+(item.end?' – '+dateLabel(item.end):'')+'</h3><p class="detail-meta">'+escapeHTML((item.venue==='TBA'?'Venue unavailable':item.venue)+' · '+labelKind(item.kind))+
      (special?' · '+special:'')+'</p><p>'+(item.surprise.length?'★ '+escapeHTML(item.surprise.join(' + ')):(item.kind==='Concert'?'No surprise song on record':''))+
      '</p>'+(item.kind==='Concert'&&!item.upcoming?'<p class="muted">'+soloNote+'</p>':'')+
      (item.upcoming?'<p class="muted">Upcoming show · setlist available after the event.</p>':'<button class="set-button" data-set="'+index+'" aria-expanded="false" aria-controls="set-'+index+'"'+(selected?' autofocus':'')+'>Setlist</button><div id="set-'+index+'" hidden></div>')+'</article>';
  }).join(''));
}
function showSong(song){
  const hits=appearances.get(key(song))?.events||[];
  const album=catalog.find(item=>item.songs.some(track=>key(track)===key(song)));
  const dates=hits.map(event=>{
    const nights=pastEvents.filter(item=>item.kind===event.kind&&cityName(item)===cityName(event));
    const night=nights.length>1?' · Night '+(nights.indexOf(event)+1)+'/'+nights.length:'';
    return '<li><time datetime="'+event.date+'">'+fullDate(event.date)+'</time><button type="button" data-event="'+TOUR.events.indexOf(event)+
      '"><strong>'+escapeHTML(cityName(event))+'</strong><span>'+night+'</span><small>'+escapeHTML(event.venue==='TBA'?'Venue unavailable':event.venue)+'</small></button></li>';
  }).join('');
  const query=encodeURIComponent('5 Seconds of Summer '+song);
  showDetail('<h2 id="detail-title">'+escapeHTML(song)+'</h2>'+
    (album?'<p class="song-album">'+escapeHTML(album.title)+'</p>':'')+
    '<p>Played as a surprise song <b class="song-frequency">'+hits.length+'</b> '+(hits.length===1?'time':'times')+'</p>'+
    (dates?'<ul class="song-dates">'+dates+'</ul>':'<p class="muted">No surprise performances on record.</p>')+
    '<div class="listen-links"><a href="https://open.spotify.com/search/'+query+'" target="_blank" rel="noopener">♫ Spotify</a>'+
    '<a href="https://www.youtube.com/results?search_query='+query+'" target="_blank" rel="noopener">▶ YouTube</a></div>','song');
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button) return;
  if(button.dataset.event!==undefined) showCity(TOUR.events[+button.dataset.event]);
  if(button.dataset.song) showSong(button.dataset.song);
  if(button.dataset.set!==undefined){
    const index=+button.dataset.set;
    const item=TOUR.events[index];
    const panel=$('set-'+index);
    panel.hidden=!panel.hidden;
    button.setAttribute('aria-expanded',String(!panel.hidden));
    if(!panel.hidden && !panel.hasChildNodes()){
      const rows=setlist(item);
      panel.innerHTML=(rows.length?'<ol class="setlist">'+rows.map(({song,type})=>'<li>'+escapeHTML(song)+(type?' <small>· '+type+'</small>':'')+'</li>').join('')+'</ol>'
        :'<img class="set-poster" src="clubsos.jpg" alt="Chicago CLUBSOS afterparty setlist poster">')+
        (item.date==='2026-07-30'?'<details><summary>View festival setlist poster</summary><img class="set-poster" src="lollapalooza.jpg" alt="July 30 Lollapalooza setlist poster"></details>':'')+
        (item.kind==='Concert'&&!sources[item.date]?'<p class="muted">Reconstructed from the tour’s base set, dated changes and show notes.</p>':'')+
        (sources[item.date]?'<p><a target="_blank" rel="noopener" href="'+sources[item.date][1]+'">'+sources[item.date][0]+'</a></p>':'');
    }
  }
});
for(const id of ['tour-search','region','kind']) $(id).addEventListener('input',renderTour);
for(const id of ['song-search','song-filter']) $(id).addEventListener('input',renderSongs);
function navigate(){
  const songs=location.hash==='#songs';
  const passport=location.hash==='#passport';
  const ticket=location.hash==='#ticket';
  const star=location.hash==='#your-star';
  $('star-panel').hidden=!star;
  $('tour-panel').hidden=songs||passport||ticket||star;
  $('ticket-panel').hidden=!ticket;
  $('passport-panel').hidden=!passport;
  $('songs-panel').hidden=!songs;
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.getAttribute('href')===(songs?'#songs':passport?'#passport':ticket?'#ticket':star?'#your-star':'#tour')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  if(songs || passport || ticket || star || location.hash==='#tour-content') $('tour-content').scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',navigate);
$('songs-played').textContent=catalog.flatMap(album=>album.songs).filter(song=>status(song).includes('surprise')).length;
$('songs-notyet').textContent=catalog.flatMap(album=>album.songs).filter(song=>status(song).includes('notyet')).length;
$('song-quick-filters').addEventListener('click',event=>{
  const button=event.target.closest('[data-song-filter]');
  if(!button) return;
  const select=$('song-filter');
  select.value=select.value===button.dataset.songFilter?'':button.dataset.songFilter;
  $('song-search').value='';
  renderSongs();
});
const rankedGroups=new Map();
for(const entry of chart){
  const frequency=entry.events.length;
  if(!rankedGroups.has(frequency)) rankedGroups.set(frequency,[]);
  rankedGroups.get(frequency).push(entry.song);
}
$('ranking').innerHTML=[...rankedGroups].map(([frequency,songs])=>{
  const chips=songs.map(song=>'<button class="rank-chip" type="button" data-song="'+escapeHTML(song)+'">'+escapeHTML(song)+'</button>');
  return '<section class="rank-group"><h4><strong>×'+frequency+'</strong><span class="count-meter" aria-hidden="true"><i style="width:'+
    (frequency/chart[0].events.length*100)+'%"></i></span><span>'+songs.length+(songs.length===1?' song':' songs')+'</span></h4>'+
    '<div class="rank-chips">'+chips.slice(0,8).join('')+'</div>'+
    (chips.length>8?'<details class="rank-more"><summary>+'+(chips.length-8)+' more</summary><div class="rank-chips">'+chips.slice(8).join('')+'</div></details>':'')+
    '</section>';
}).join('');
$('stats').innerHTML=[[concertEvents.length,'Played concerts'],[new Set(concertEvents.map(cityName)).size,'Visited concert cities'],[chart.length,'Unique surprise songs']]
  .map(([value,label])=>'<div><strong>'+value+'</strong><span>'+label+'</span></div>').join('');
renderSongs();
navigate();
