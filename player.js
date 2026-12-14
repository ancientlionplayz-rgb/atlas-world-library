// Let the browser handle playback, sound, fullscreen, and seeking.
const video=document.querySelector('video');
const play=document.querySelector('.start');
const problem=document.querySelector('.error');
function failed(){
  play.hidden=true;
  problem.hidden=false;
}
video.addEventListener('error',failed);
video.addEventListener('play',()=>{play.hidden=true});
video.addEventListener('ended',()=>{play.hidden=false});
if(video.error)failed();else play.hidden=false;
play.onclick=async()=>{
  play.hidden=true;
  try{await video.play()}catch{if(video.error)failed();else play.hidden=false}
};
const copy=document.getElementById('copy');
let timer;
copy.onclick=async()=>{
  const link=location.origin+location.pathname;
  try{
    await navigator.clipboard.writeText(link);
    const message=copy.querySelector('span');
    message.textContent='Copied';
    clearTimeout(timer);timer=setTimeout(()=>message.textContent='Copy link',1800);
  }catch{prompt('Copy the video link',link)}
};
