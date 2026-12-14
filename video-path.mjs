// Permanent watch links for release assets. Keep the format out of short URLs.
export function watchPath(item){
  if(item.mime!=='video/mp4'||!/^[a-z0-9-]+$/.test(item.id))return '';
  const slug=item.id.replace(/-phone-reel$/,'').replace(/-reel-master$/,'-hd')
    .replace(/-walkthrough$/,'').replace(/^love-me-not-(?!edit$)/,'');
  return 'watch/'+slug+'/';
}
