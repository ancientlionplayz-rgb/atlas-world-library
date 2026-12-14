import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {watchPath} from './video-path.mjs';
const at=path=>new URL(path,import.meta.url);
const videos=JSON.parse(readFileSync(at('catalog.json'))).filter(i=>i.mime==='video/mp4');
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entry='https://ancientlionplayz-rgb.github.io/atlas-world-library/';
const source='https://github.com/ancientlionplayz-rgb/atlas-world-library/releases/download/editions-1/';
const records=new Map(),byGroup=new Map();
function head(title,depth){
  return '<!doctype html>\n<html lang="en"><head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\'; script-src \'self\'; font-src \'self\'; img-src \'self\' data:; media-src https://github.com https://*.githubusercontent.com; base-uri \'none\'; form-action \'none\'; object-src \'none\'">\n'+
    '<title>'+safe(title)+'</title><meta property="og:title" content="'+safe(title)+'"><meta name="referrer" content="no-referrer">\n'+
    '<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#060a13"><link rel="icon" href="'+depth+'mark.svg">\n'+
    '<link rel="stylesheet" href="'+depth+'player.css"></head>\n';
}
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const play=icon('M6 4.5v15L19 12Z');
const download=icon('M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3');
const share=icon('M9 15l6-6M8 11l-3 3a4 4 0 0 0 6 6l3-3m-4-10 3-3a4 4 0 0 1 6 6l-3 3');
for(const item of videos){
  const route=watchPath(item);
  if(!route||records.has(route)||item.name!==item.id+'.mp4')throw Error('Invalid video route');
  const url=source+encodeURIComponent(item.name);
  const [title,label]=item.title.split(' · ');
  const [duration,resolution]=item.note.split(' · ');
  const [w,h]=resolution.split(' × ').map(Number);
  if(!w||!h||![w,h].every(Number.isSafeInteger))throw Error('Invalid dimensions');
  const name=title==='Love Me Not'?label:title;
  const edition=title==='Love Me Not'?title:label;
  const size=(item.bytes/1e6).toFixed(1)+' MB';
  const html=head(item.title,'../../')+
    '<body class="watch '+(h>w?'portrait':'landscape')+'"><main>\n'+
    '<header><h1>'+safe(name)+'</h1><p>'+safe(edition)+' <span>·</span> '+safe(duration)+'</p></header>\n'+
    '<div class="screen"><video src="'+url+'" width="'+w+'" height="'+h+'" preload="metadata" playsinline controls aria-label="'+safe(item.title)+'"></video>'+
    '<button class="start" aria-label="Play video" hidden>'+play+'</button><p class="error" role="alert" hidden>Playback unavailable. Download the MP4 below to watch it.</p></div>\n'+
    '<footer><button id="copy">'+share+'<span aria-live="polite">Copy link</span></button><a href="'+url+'" rel="noopener noreferrer">'+download+'Download <small>'+size+'</small></a></footer>\n'+
    '</main><script src="../../player.js"></script></body></html>\n';
  mkdirSync(at(route),{recursive:true});
  writeFileSync(at(route+'index.html'),html);
  records.set(route,item.title);
  if(!byGroup.has(item.category))byGroup.set(item.category,[]);
  byGroup.get(item.category).push('<a href="'+route.slice(6)+'">'+play+'<span>'+safe(item.title)+'</span><small>'+safe(duration)+'</small></a>');
}
const groups=[...byGroup].map(([label,links])=>'<section><h2>'+safe(label)+'</h2>'+links.join('\n')+'</section>').join('\n');
writeFileSync(at('watch/index.html'),head('Films and reels','../')+'<body class="list"><main><h1>Films &amp; reels</h1>'+groups+'</main></body></html>\n');
writeFileSync(at('video-links.txt'),[...records].map(([route,title])=>title+'\n'+entry+route).join('\n\n')+'\n');
console.log('Generated',records.size,'standalone video pages.');
