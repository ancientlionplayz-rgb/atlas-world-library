import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {routes} from './editions.mjs';
const catalog=JSON.parse(readFileSync(new URL('catalog.json',import.meta.url)));
const rev=readFileSync(new URL('library.js',import.meta.url),'utf8').match(/const revision='([a-f0-9]{40})'/)[1];
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const palettes={
 'cloud-nine':['#091831','#9edaff'],'velvet-party':['#2a0512','#ffc998'],'velvet':['#210c20','#efbcd4'],
 'birthday-in-the-stars':['#07142b','#ecd6a0'],'wildflower':['#112824','#fff1c1'],'starlight':['#0c1031','#aabdfc'],
 'open-sky':['#0b2742','#ace9ff'],'iris':['#1c0d17','#f5ce8a'],'cherry':['#350819','#ffabb8'],
 'portraits':['#201815','#fee4ba'],'for-you':['#061344','#cde4ff'],'love-note':['#1e1137','#ffd9de'],
 'friendship':['#092343','#ffe475'],'friendship-3d':['#113650','#a5edff'],'friendship-classic':['#263747','#ffdfa3'],
 'dayraft-classic':['#faf9f6','#e95c2c'],
 'dayraft-video':['#faf9f6','#e95c2c'],
 'dayraft':['#faf9f6','#e95c2c']
};
const names={'friendship':'The Four of Us','friendship-3d':'The Short Trip','friendship-classic':'The First Trip'};
let total=0;
const urls=[];
for(const item of catalog.filter(s=>s.mime==='text/html')){
 const slug=routes[item.id];
 if(!slug||!/^[a-z0-9-]+$/.test(slug+item.id)||!/^[\da-f]{64}$/.test(item.digest)||!Number.isSafeInteger(item.bytes))throw Error('Invalid edition metadata');
 const [bg,accent]=palettes[slug.replace(/-countdown$/,'')];
 const title=escape(names[slug]||item.title.split(' · ')[0]);
 const date=slug.endsWith('-countdown')?' · Countdown':'';
 const dir=new URL(slug+'/',import.meta.url);
 mkdirSync(dir,{recursive:true});
 urls.push(item.title.replace(' · Instant preview',' · Opens now')+'\nhttps://ancientlionplayz-rgb.github.io/atlas-world-library/'+slug+'/');
 // Only this reviewed, self-contained app needs top-level storage and exports.
 // A checkout without the staging cache must already contain the identical file.
 if(['dayraft-studio','dayraft-video-studio','dayraft-ai-studio'].includes(item.id)){
   if(slug!==(item.id==='dayraft-studio'?'dayraft-classic':item.id==='dayraft-video-studio'?'dayraft-video':'dayraft')||item.name!==item.id+'.html')throw Error('Invalid Dayraft route');
   const target=new URL('index.html',dir);
   let data,staged=true;
   try{data=readFileSync(new URL('../cache/public-files/'+item.name,import.meta.url))}
   catch(error){
     if(error.code!=='ENOENT')throw error;
     staged=false;
     data=readFileSync(target);
   }
   if(!data.length||data.length!==item.bytes||createHash('sha256').update(data).digest('hex')!==item.digest)
     throw Error('Dayraft does not match the reviewed catalog');
   if(staged)writeFileSync(target,data);
   total++;
   continue;
 }
 const doc='<!doctype html>\n<html lang="en">\n<head>\n'+
 '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+
 '<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, nofollow">\n'+
 '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'; script-src \'self\' \'unsafe-inline\' blob: data:; style-src \'self\' \'unsafe-inline\' blob: data:; connect-src \'self\' https://raw.githubusercontent.com blob: data:; img-src \'self\' data: blob:; media-src blob: data:; font-src \'self\' blob: data:; frame-src blob:; worker-src blob:">\n'+
 '<title>'+title+date+'</title>\n<meta property="og:title" content="'+title+date+'">\n'+
 '<meta name="theme-color" content="'+bg+'"><style>:root{--back:'+bg+';--ink:'+accent+'}</style>\n'+
 '<link rel="icon" href="data:,"><link rel="preload" href="../fonts/instrument.woff2" as="font" crossorigin>\n'+
 '<link rel="stylesheet" href="../edition.css"><script src="../edition.js" defer></script>\n</head>\n'+
 '<body data-id="'+item.id+'" data-commit="'+rev+'" data-sha="'+item.digest+'" data-length="'+item.bytes+'">\n'+
 '<main id="opening" role="status" aria-label="Opening '+title+'">'+
 '<svg aria-hidden="true" viewBox="-64 -51 128 102"><g class="orbit"><ellipse rx="56" ry="22" transform="rotate(-25)"/><ellipse rx="56" ry="22" transform="rotate(26)"/><circle cx="48" cy="-28" r="2.6"/></g><path d="M0 -35Q3 -3 26 0Q3 3 0 35Q-3 3 -26 0Q-3 -3 0 -35"/></svg>'+
 '<h1>'+title+'</h1><div class="bar"><i></i></div><p id="percent" aria-hidden="true"></p>'+
 '<noscript>Enable JavaScript to open this website.</noscript></main>\n'+
 '<div id="problem" hidden><p>The site couldn’t load. Check your connection.</p><button>Try again</button></div>\n'+
 '<iframe hidden title="'+title+date+'" sandbox="allow-scripts" allow="fullscreen" allowfullscreen></iframe>\n'+
 '<div id="glint" aria-hidden="true"></div></body></html>\n';
 writeFileSync(new URL('index.html',dir),doc);total++;
}
writeFileSync(new URL('website-links.txt',import.meta.url),urls.join('\n\n')+'\n');
console.log('Generated',total,'direct website addresses.');
