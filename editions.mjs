// Each address loads just one edition. Keep the public URL independent of filenames.
export const routes = {
  'cloud-nine-instant-preview':'cloud-nine',
  'cloud-nine-countdown':'cloud-nine-countdown',
  'velvet-party-instant-preview':'velvet-party',
  'velvet-party-countdown':'velvet-party-countdown',
  'velvet-instant-preview':'velvet',
  'velvet-countdown':'velvet-countdown',
  'birthday-in-the-stars-instant-preview':'birthday-in-the-stars',
  'birthday-in-the-stars-countdown':'birthday-in-the-stars-countdown',
  'starlight-website':'starlight',
  'wildflower-website':'wildflower',
  'open-sky-website':'open-sky',
  'iris-website':'iris',
  'cherry-website':'cherry',
  'portraits-website':'portraits',
  'for-you-website':'for-you',
  'love-note-website':'love-note',
  'friendship-full-trip':'friendship',
  'friendship-short-3d-edition':'friendship-3d',
  'friendship-classic':'friendship-classic',
  'dayraft-studio':'dayraft-classic',
  'dayraft-video-studio':'dayraft-video',
  'dayraft-ai-studio':'dayraft'
};
export const editionPath = item => routes[item.id] ? routes[item.id]+'/' : '';
