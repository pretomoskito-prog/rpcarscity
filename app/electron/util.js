// Funções puras (testáveis sem Electron): tipo de arquivo e caminho seguro dentro de www/.
const path=require('path');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.mp4':'video/mp4','.webm':'video/webm','.glb':'model/gltf-binary','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
exports.mime=f=>MIME[path.extname(f).toLowerCase()]||'application/octet-stream';
// transforma "app://game/carros/x.js?v=1" em um caminho dentro de root; devolve null se tentar sair da pasta
exports.resolve=function(root,urlStr){
  let p;try{p=decodeURIComponent(new URL(urlStr).pathname)}catch(e){return null}
  if(p==='/'||p==='')p='/Arrancada_3D.html';
  const f=path.normalize(path.join(root,p));
  const r=path.normalize(root+path.sep);
  return (f===path.normalize(root)||f.startsWith(r))?f:null};
