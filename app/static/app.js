import {setupContact} from './contact.js?v=7';
import {transitionTheme} from './motion.js?v=6';
import {handwriting} from './handwriting.js?v=7';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const base=document.body.dataset.base||'', isStatic=document.body.dataset.static==='true',preview=location.pathname.endsWith('/preview');
const asset=url=>url?.startsWith('/')?base+url:url;
const localUrl=section=>`${base}/#${section}`;
const projectUrl=id=>isStatic?`${base}/?project=${encodeURIComponent(id)}`:`/projects/${encodeURIComponent(id)}`;
function el(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n}
function link(text,href,className='text-link'){const a=el('a',className,text);a.href=href;return a}
let site;
// The portfolio uses the same presentation motion at phone and desktop sizes.
document.body.classList.add('site-motion');
let theme;try{theme=localStorage.getItem('portfolio-theme')}catch{}if(!theme)theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
function setTheme(){document.documentElement.dataset.theme=theme;$('.theme-toggle').setAttribute('aria-label',`Current theme: ${theme==='light'?'Light':'Dark'} mode. Switch to ${theme==='light'?'dark':'light'} mode`);$('.theme-label').textContent=`${theme==='light'?'Light':'Dark'} mode`;$('meta[name=theme-color]').content=theme==='light'?'#f7f7f5':'#1e1e1e'}setTheme();
$('.theme-toggle').onclick=()=>{theme=theme==='light'?'dark':'light';try{localStorage.setItem('portfolio-theme',theme)}catch{}transitionTheme($('.theme-toggle'),setTheme,false)};
const sidebar=$('.sidebar'),mobile=el('button','mobile-menu');sidebar.id='site-sidebar';mobile.type='button';mobile.innerHTML='<span></span><span></span><span></span>';mobile.setAttribute('aria-controls','site-sidebar');document.body.append(mobile);
function setMobileNavigation(open){sidebar.classList.toggle('open',open);document.body.classList.toggle('nav-open',open);sidebar.inert=matchMedia('(max-width:760px)').matches&&!open;mobile.setAttribute('aria-expanded',String(open));mobile.setAttribute('aria-label',open?'Close navigation':'Open navigation')}
setMobileNavigation(false);mobile.onclick=()=>setMobileNavigation(!sidebar.classList.contains('open'));
window.addEventListener('resize',()=>{if(innerWidth>760&&sidebar.classList.contains('open'))setMobileNavigation(false);else sidebar.inert=innerWidth<=760&&!sidebar.classList.contains('open')});
const mobileStyle=document.createElement('style');mobileStyle.textContent='@media(min-width:761px){.mobile-menu{display:none}}';document.head.append(mobileStyle);
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMobileNavigation(false)});
document.addEventListener('pointerdown',e=>{if(sidebar.classList.contains('open')&&!sidebar.contains(e.target)&&!mobile.contains(e.target))setMobileNavigation(false)});
$$('a[href^="/#"]').forEach(a=>a.href=localUrl(a.hash.slice(1)));
$$('.sidebar nav a').forEach(a=>a.addEventListener('click',()=>{if(innerWidth<=760)setMobileNavigation(false)}));
function observe(){
 const io=new IntersectionObserver(entries=>entries.forEach(e=>{e.target.classList.toggle('is-visible',e.isIntersecting)}),{threshold:.07});$$('.reveal').forEach(n=>io.observe(n));
 const navObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){$$('[data-section]').forEach(a=>{const active=a.dataset.section===e.target.id;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}},{rootMargin:'-20% 0px -55% 0px'});$$('main section[id]').forEach(n=>navObserver.observe(n));
 document.body.classList.add('motion-ready');
}
if(matchMedia('(pointer:fine)').matches){document.addEventListener('pointermove',e=>{const halo=$('.cursor-halo');halo.style.left=e.clientX+'px';halo.style.top=e.clientY+'px';const card=e.target.closest('.spotlight');if(card){const r=card.getBoundingClientRect();card.style.setProperty('--x',e.clientX-r.left+'px');card.style.setProperty('--y',e.clientY-r.top+'px')}})}
function tags(items){const list=el('div','small-tags');for(const t of items||[])list.append(el('span','',t));return list}
function renderProjects(filter='All'){
 const grid=$('#project-grid');grid.replaceChildren();const all=site.projects.filter(p=>p.visible!==false),projects=all.filter(p=>filter==='All'||p.tags?.includes(filter));$('.empty-project').hidden=all.length>0;
 for(const p of projects){const card=el('article','project-card spotlight');card.dataset.project=p.id;if(p.image){const image=el('img');image.src=asset(p.image);image.alt=p.image_alt||p.title;image.loading='lazy';card.append(image)}card.append(el('span','eyebrow',p.status||'PROJECT'),el('h3','',p.title),el('p','',p.card_line||p.summary||''),tags(p.tags));card.append(link('View full project',projectUrl(p.id),'button project-open'));grid.append(card)}
 if(all.length&&!projects.length)grid.append(el('p','empty-course','No projects match this filter.'));
}
function renderCourses(status='Current'){
 $$('#course-tabs button').forEach(b=>{$('span',b).textContent=site.courses.filter(c=>c.status===b.dataset.course&&c.visible!==false).length;b.setAttribute('aria-selected',b.dataset.course===status);b.tabIndex=b.dataset.course===status?0:-1});
 const list=$('#course-list');list.replaceChildren();const courses=site.courses.filter(c=>c.status===status&&c.visible!==false);
 if(!courses.length){list.append(el('p','empty-course',`No ${status.toLowerCase()} courses listed yet. This space will grow with my learning.`));return}
 for(const c of courses){
  const row=el('article','course-row featured-course'),body=el('div','featured-course-copy');
  if(c.image){
   const visual=el('div','featured-course-visual'),image=el('img','featured-course-image');image.src=asset(c.image);image.alt=c.image_alt||`${c.title} course progress`;image.loading='lazy';visual.append(image);row.append(visual);
  }
  body.append(el('p','featured-course-kicker',`${status.toUpperCase()} COURSE`));
  body.append(el('h3','',c.title),el('p','',[c.provider,c.date].filter(Boolean).join(' · ')));
  if(status==='Current'&&Number.isFinite(Number(c.progress))){
   const value=Math.max(0,Math.min(100,Number(c.progress))),progress=el('div','course-progress'),heading=el('div','course-progress-heading'),track=el('div','course-progress-track'),fill=el('span','course-progress-fill');
   heading.append(el('span','','Course progress'),el('strong','',`${value}% complete`));track.setAttribute('role','progressbar');track.setAttribute('aria-label',`${c.title} completion`);track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(value));fill.style.setProperty('--course-progress',`${value}%`);track.append(fill);progress.append(heading,track);body.append(progress);
  }
  row.append(body);
  if(c.url){const a=link(status==='Completed'?'View certificate':'View course',c.url);a.target='_blank';a.rel='noreferrer';body.append(a)}
  list.append(row)
 }
}
function renderHome(){
 $$('[data-field]').forEach(n=>n.textContent=site.profile[n.dataset.field]||'');
 const names=site.profile.name.split(' '), heading=$('.hero h1');heading.replaceChildren(document.createTextNode(names.shift()||'Awab'),el('br'),document.createTextNode(names.join(' ')||'Yasin'),el('span','red','.'));$('.side-portrait>span').replaceChildren(document.createTextNode(site.profile.name),el('small','',site.profile.role));
 $$('[data-portrait],.side-portrait img').forEach(n=>n.src=asset(site.profile.portrait));
 $$('[data-social]').forEach(n=>{n.href=site.profile[n.dataset.social]||'#';if(!site.profile[n.dataset.social])n.hidden=true});
 const email=$('[data-email]');email.textContent=site.profile.email;email.href='mailto:'+site.profile.email;
 if(site.profile.hero_video){const video=el('video','case-video');video.src=asset(site.profile.hero_video);video.controls=true;video.loop=true;video.muted=true;video.playsInline=true;video.preload='metadata';video.setAttribute('aria-label','Project film');$('.portrait-frame').replaceChildren(video)}
 const filters=$('#project-filters'),all=site.projects.filter(p=>p.visible!==false);filters.hidden=!all.length;
 for(const tag of ['All',...new Set(all.flatMap(p=>p.tags||[]))]){const b=el('button','',tag);b.setAttribute('aria-pressed',tag==='All');b.onclick=()=>{$$('button',filters).forEach(n=>n.setAttribute('aria-pressed',n===b));renderProjects(tag)};filters.append(b)}renderProjects();
 const icons=['⌘','◎','⌁'];site.skills.filter(s=>s.visible!==false).forEach((s,i)=>{const card=el('article','skill-card spotlight');card.append(el('span','skill-icon',icons[i%icons.length]),el('h3','',s.title),el('p','',s.description));const items=el('div','skill-items');s.items.forEach(t=>items.append(el('span','',t)));card.append(items);$('#skills-grid').append(card)});
 renderCourses();$$('[data-course]').forEach(b=>{b.onclick=()=>renderCourses(b.dataset.course);b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const tabs=$$('[data-course]'),i=(tabs.indexOf(b)+(e.key==='ArrowRight'?1:2))%3;tabs[i].click();tabs[i].focus()}}});
 for(const name of ['skills','courses'])if(site.settings[`show_${name}`]===false){$('#'+name).hidden=true;$$(`[data-section=${name}]`).forEach(n=>n.hidden=true)}
 $('#contact-form').hidden=site.settings.contact_form===false;
 setupContact($('#contact-form'),site.profile,{isStatic});
}
const chapters=[['problem','Why this project exists'],['research','Research & reasoning'],['design','Design & build'],['architecture','System architecture'],['simulation','Simulation & experiments'],['results','Results & validation'],['operation','Using the system'],['reflection','Lessons & next iteration']];
async function renderProject(id){
 $('#home-content').hidden=true;const article=$('#project-detail');article.hidden=false;article.dataset.project=id;const p=site.projects.find(p=>p.id===id&&p.visible!==false);
 article.classList.add('case-page');article.append(link('← All projects',localUrl('projects'),'case-back'));
 if(!p){article.append(el('h1','project-detail-title','Project not found.'),el('p','project-lead','This project may be unpublished.'));document.title='Project not found — Awab Yasin';return}
 document.title=p.title+' — Awab Yasin';article.append(el('p','eyebrow case-status',p.status||'PROJECT'),el('h1','project-detail-title',p.title),el('p','project-lead',p.summary||''));
 const meta=[p.contribution&&'Contribution: '+p.contribution,p.duration&&'Duration: '+p.duration].filter(Boolean);article.append(el('p','project-time',meta.join(' · ')));
 const navigation=el('nav','case-jump');navigation.setAttribute('aria-label','Project sections');
 if(p.story?.length)navigation.append(link('See the work ↓','#case-evidence'));
 if(p.explorer||p.system_showcase)navigation.append(link('Explore the system ↓','#case-explorer'));
 if(p.explorer)navigation.append(link('See wheel motion ↓','#case-motion'));
 article.append(navigation);
 if(p.image){
  const figure=el('figure','case-hero-media'),img=el('img','project-cover');img.src=asset(p.image);img.alt=p.image_alt||p.title;figure.append(img);if(p.hero_caption)figure.append(el('figcaption','',p.hero_caption));
  if(p.project_poster?.image&&p.project_poster?.pdf){
   const gallery=el('div','case-hero-gallery'),poster=el('figure','case-poster-media'),preview=el('img','project-poster-preview');
   const posterUrl=asset(p.project_poster.pdf),posterLink=link('',posterUrl,'case-poster-link');posterLink.target='_blank';posterLink.rel='noreferrer';posterLink.setAttribute('aria-label','Open project poster PDF');
   preview.src=asset(p.project_poster.image);preview.alt=p.project_poster.alt||`${p.title} project poster`;preview.loading='lazy';posterLink.append(preview);
   const caption=el('figcaption','case-poster-caption');caption.append(el('strong','','Project poster'));const open=link('Open PDF ↗',posterUrl);open.target='_blank';open.rel='noreferrer';caption.append(open);
   poster.append(posterLink,caption);gallery.append(figure,poster);article.append(gallery);
  }else article.append(figure);
 }
 const story=p.story||[];
 const storyHighlights={
  power:'<rect x="28" y="53" width="42" height="26" rx="3"/>',
  control:'<rect x="36" y="42" width="29" height="36" rx="3"/>',
  'compute-layer':'<rect x="41" y="29" width="22" height="29" rx="3"/>',
  'mecanum-drive':'<ellipse cx="19" cy="30" rx="17" ry="18"/><ellipse cx="78" cy="30" rx="17" ry="18"/><ellipse cx="20" cy="73" rx="17" ry="18"/><ellipse cx="78" cy="73" rx="17" ry="18"/>'
 };
 function addChargingCallouts(open,kind){
  open.classList.add('charging-annotated',`charging-${kind}`);
  const overlay=el('span','charging-overlay');overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML=kind==='port'
   ? '<svg viewBox="0 0 1200 1600" preserveAspectRatio="none"><defs><marker id="charging-port-arrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M1 1 L11 6 L1 11 Z" fill="#ff7785"/></marker></defs><path class="callout-line" d="M850 1010 C790 1070 700 1115 615 1130" marker-end="url(#charging-port-arrow)"/><circle class="callout-target" cx="595" cy="1137" r="18"/></svg><span class="charging-label charging-label-port">USB-C charging port</span>'
   : '<svg viewBox="0 0 1008 662" preserveAspectRatio="none"><defs><marker id="charging-dashboard-arrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M1 1 L11 6 L1 11 Z" fill="#ff7785"/></marker></defs><path class="callout-line" d="M210 118 C260 142 315 178 375 204" marker-end="url(#charging-dashboard-arrow)"/><path class="callout-line" d="M820 116 C775 135 720 174 675 204" marker-end="url(#charging-dashboard-arrow)"/><circle class="callout-target" cx="383" cy="208" r="12"/><circle class="callout-target" cx="660" cy="211" r="16"/></svg><span class="charging-label charging-label-lidar">2D LiDAR points</span><span class="charging-label charging-label-battery">Live battery status</span>';
  open.append(overlay);
 }
 function appendBeats(beats,start){for(const [offset,beat] of beats.entries()){
  const section=el('section','story-beat reveal');section.dataset.storyLabel=(beat.label||'').toLowerCase().replace(/\s+/g,'-');if(start===0&&offset===0)section.id='case-evidence';
  if(beat.presentation==='charging-monitoring'){section.classList.add('charging-story');section.id='case-charging'}
  const copy=el('div','story-copy');copy.append(el('p','eyebrow',`${String(start+offset+1).padStart(2,'0')} / ${beat.label||'PROJECT EVIDENCE'}`),el('h2','',beat.title),el('p','',beat.caption||''));
  if(beat.points?.length){const points=el('ul','story-points');for(const point of beat.points)points.append(el('li','',point));copy.append(points)}
  const figure=el('figure','story-media');if(beat.presentation==='charging-monitoring')figure.classList.add('charging-media');if(beat.image){const imageUrl=asset(beat.image),open=link('',imageUrl,'story-image-link'),img=el('img');open.target='_blank';open.rel='noreferrer';open.setAttribute('aria-label',`Open full-size image: ${beat.alt||beat.title}`);img.src=imageUrl;img.alt=beat.alt||beat.title;img.loading='lazy';open.append(img);const shapes=storyHighlights[section.dataset.storyLabel];if(p.explorer&&shapes){open.classList.add('story-part-highlight');const overlay=el('svg','story-part-overlay');overlay.setAttribute('viewBox','0 0 100 100');overlay.setAttribute('preserveAspectRatio','none');overlay.setAttribute('aria-hidden','true');overlay.innerHTML=shapes;open.append(overlay)}if(beat.presentation==='charging-monitoring')addChargingCallouts(open,'port');figure.append(open)}
  if(beat.video){if(beat.video_label)figure.append(el('p','media-label',beat.video_label));const video=el('video');video.src=asset(beat.video);video.controls=true;video.playsInline=true;video.preload='metadata';if(beat.poster)video.poster=asset(beat.poster);video.setAttribute('aria-label',beat.video_alt||beat.alt||beat.title);figure.append(video)}
  if(beat.second_video){figure.append(el('p','media-label',beat.second_video_label||'Second recording'));const video=el('video');video.src=asset(beat.second_video);video.controls=true;video.playsInline=true;video.preload='metadata';video.setAttribute('aria-label',beat.second_video_alt||beat.title);figure.append(video)}
  if(beat.secondary_image){const open=link('',asset(beat.secondary_image),'story-image-link secondary-image'),img=el('img');open.target='_blank';open.rel='noreferrer';open.setAttribute('aria-label',`Open full-size image: ${beat.secondary_alt||beat.title}`);img.src=asset(beat.secondary_image);img.alt=beat.secondary_alt||beat.title;img.loading='lazy';open.append(img);if(beat.presentation==='charging-monitoring')addChargingCallouts(open,'dashboard');figure.append(open)}
  const wideCaption=['power','control'].includes(section.dataset.storyLabel);
  for(const media of beat.additional_images||[]){const item=el('div','story-extra-media'),open=link('',asset(media.image),'story-image-link'),img=el('img');open.target='_blank';open.rel='noreferrer';open.setAttribute('aria-label',`Open full-size image: ${media.alt||media.caption}`);img.src=asset(media.image);img.alt=media.alt||media.caption;img.loading='lazy';open.append(img);item.append(open);if(!wideCaption)item.append(el('p','media-label',media.caption||''));figure.append(item)}
  if(wideCaption&&beat.additional_images?.length)figure.append(el('p','media-label media-label-wide',beat.additional_images.map(media=>media.caption).filter(Boolean).join(' · ')));
  if(beat.credit)figure.append(el('figcaption','',beat.credit+(beat.image?' · Open full size ↗':'')));
  section.append(copy,figure);
  article.append(section)
 }}
 function renderFabrication(fabrication){
  const section=el('section','case-section fabrication-study reveal');section.id='case-fabrication';
  section.append(el('p','eyebrow','FROM CAD TO PHYSICAL PART'),el('h2','','Design, print, inspect, revise.'),el('p','fabrication-intro',fabrication.intro));
  const process=el('div','fabrication-process');for(const item of fabrication.process){const figure=el('figure','fabrication-process-item'),img=el('img');img.src=asset(item.image);img.alt=item.alt;img.loading='lazy';figure.append(img,el('figcaption','',item.caption));process.append(figure)}section.append(process);
  if(fabrication.settings)section.append(el('p','fabrication-settings',fabrication.settings));if(fabrication.note)section.append(el('p','fabrication-note',fabrication.note));article.append(section)
 }
 const firstBreak=p.explorer?Math.max(4,story.findIndex(beat=>beat.label==='MECANUM DRIVE')):story.length;
 if(p.system_showcase){const section=el('section','case-section system-case');section.id='case-explorer';section.append(el('p','eyebrow','INTERACTIVE DESIGN STUDY'),el('h2','','From sensing to a safe command.'));const mount=el('div','tekno-showcase');section.append(mount);article.append(section);
  if(!document.getElementById('tekno-showcase-style')){const css=el('link');css.id='tekno-showcase-style';css.rel='stylesheet';css.href=asset('/static/tekno/embedded.css?v=5');document.head.append(css)}
  const {mountTeknoShowcase}=await import('./tekno/explorer.js?v=4');mountTeknoShowcase(mount);
 }
 if(p.fabrication){appendBeats(story.slice(0,1),0);renderFabrication(p.fabrication);appendBeats(story.slice(1,firstBreak),1)}else appendBeats(story.slice(0,firstBreak),0);
 if(p.model){const section=el('section','case-section');section.append(el('h2','','Explore the assembly'));const mount=el('div','model-mount');section.append(mount);article.append(section);const {modelViewer}=await import('./experiments.js');modelViewer(mount,asset(p.model))}
 if(p.explorer){const section=el('section','case-section graduation-case');section.id='case-explorer';section.append(el('p','eyebrow','INTERACTIVE ASSEMBLY'),el('h2','','Every part has a place.'),el('p','','Select each component to compare its 3D position with the real build. The sloped bumper is the front.'));const mount=el('div','graduation-explorer');section.append(mount);article.insertBefore(section,article.querySelector('.story-beat'));
  if(!document.getElementById('graduation-explorer-style')){const css=el('link');css.id='graduation-explorer-style';css.rel='stylesheet';css.href=asset('/static/graduation/embedded.css?v=6');document.head.append(css)}
  const response=await fetch(asset(p.explorer)+'?v=8');if(!response.ok)throw Error('Unable to load the robot showcase.');
  const source=new DOMParser().parseFromString(await response.text(),'text/html');
  const placement=source.querySelector('#placement'),motion=source.querySelector('#motion');if(!placement||!motion)throw Error('The robot showcase is incomplete.');mount.append(document.importNode(placement,true));
  appendBeats(story.slice(firstBreak,firstBreak+1),firstBreak);
  const motionSection=el('section','case-section graduation-case motion-case');motionSection.id='case-motion';motionSection.append(el('p','eyebrow',`${String(firstBreak+1).padStart(2,'0')} / MECANUM DRIVE · INTERACTIVE STUDY`),el('h2','','Move the whole robot in every direction.'),el('p','','Scroll through paired movements and watch the assembled robot, wheel commands and path change together. The sloped bumper points forward.'));const motionMount=el('div','graduation-explorer');motionMount.append(document.importNode(motion,true));motionSection.append(motionMount);article.append(motionSection);
  try{
   await import('./graduation/robot-3d.js?v=4');
   await import('./graduation/explorer-ui.js?v=8');
  }catch(error){
   console.error('Interactive robot view unavailable:',error);
   for(const viewport of article.querySelectorAll('#placement-viewport,#robot-viewport')){
    viewport.classList.add('model-unavailable');
    viewport.replaceChildren(el('p','','3D view unavailable on this device. The project photos and story remain below.'));
   }
   const status=article.querySelector('#robot-status');if(status)status.hidden=true;
  }
 }
 if(p.enable_demo){const section=el('section','case-section');section.append(el('h2','','Try the motion'),el('p','','Illustrative differential-drive model. Ideal motion, no slip or collision physics; this is not measured project performance.'));const mount=el('div');section.append(mount);article.append(section);const {driveDemo}=await import('./experiments.js');driveDemo(mount)}
 appendBeats(story.slice(p.explorer?firstBreak+1:firstBreak),p.explorer?firstBreak+1:firstBreak);
 const filledChapters=chapters.filter(([key])=>p[key]);if(filledChapters.length){const notes=el('section','case-details reveal');notes.setAttribute('aria-label','Engineering notes and limitations');notes.append(el('h2','','Engineering notes & limitations'));const body=el('div','case-notes-grid');for(const [key,title] of filledChapters){const note=el('section');note.append(el('h3','',title),el('p','',p[key]));body.append(note)}notes.append(body);article.append(notes)}
 if(p.video){const section=el('section','case-section');section.append(el('h2','','From idea to system'));const v=el('video','case-video');v.src=asset(p.video);v.controls=true;v.playsInline=true;v.preload='metadata';section.append(v);article.append(section)}
 if(p.notes?.length){const section=el('section','case-section');section.append(el('h2','','Field notes'));for(const note of p.notes){const d=el('details','notes-disclosure');d.append(el('summary','',note.title),el('p','',note.body));section.append(d)}article.append(section)}
 if(p.gallery?.length&&!story.length){const section=el('section','case-section');section.append(el('h2','','Media & working views'));const grid=el('div','case-gallery');for(const media of p.gallery){const fig=el('figure'),img=el('img');img.src=asset(media.image);img.alt=media.caption||p.title;img.loading='lazy';fig.append(img,el('figcaption','',media.caption));grid.append(fig)}section.append(grid);article.append(section)}
 if(p.document){const section=el('section','case-section');section.append(el('h2','','Drawings & documentation'),el('p','','Open the document to inspect drawings, dimensions and technical notes.'));const a=link('Open document',asset(p.document),'button');a.target='_blank';a.rel='noreferrer';section.append(a);article.append(section)}
 if(p.github){const a=link('View repository',p.github,'button');a.target='_blank';a.rel='noreferrer';article.append(a)}
 const closing=el('div','case-closing');closing.append(link('Let’s talk about this project',localUrl('contact'),'button solid'));article.append(closing);
}
try{
 const contentVersion=new URL(import.meta.url).searchParams.get('v')||'1';
 const response=await fetch(preview?'/api/admin/content':isStatic?`${base}/content.json?v=${encodeURIComponent(contentVersion)}`:'/api/site');if(!response.ok)throw Error('Unable to load portfolio content. Please refresh.');site=await response.json();
 renderHome();
 if(preview){const banner=el('div','preview-banner','Private draft preview — changes are not public until published.');document.body.prepend(banner)}
 const projectId=new URLSearchParams(location.search).get('project')||location.pathname.match(/\/projects\/([^/]+)/)?.[1];if(projectId)await renderProject(decodeURIComponent(projectId));
 $$('.handwriting:not(.submission-writing)').forEach(svg=>handwriting(svg,(svg.dataset.words||'').split('|'),svg.hasAttribute('data-signature'),{persistentPrefix:svg.dataset.persistentPrefix||''}));
 observe();if(location.hash){requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'}))}
}catch(e){$('#site-status').textContent=e.message;observe()}
