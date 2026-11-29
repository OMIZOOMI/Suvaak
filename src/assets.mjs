import {readFile} from 'node:fs/promises';
const files={
  '/':'../public/index.html', '/style.css':'../public/style.css', '/app.mjs':'../public/app.mjs',
  '/parse.mjs':'../public/parse.mjs', '/model.mjs':'../public/model.mjs',
  '/whatsapp.mjs':'../public/whatsapp.mjs',
  '/chalao-logo.png':'../assets/brand/chalao-logo.png', '/chalao.webmanifest':'../public/chalao.webmanifest',
  '/suvaak-icon.svg':'../assets/brand/suvaak-icon.svg'
};
const contentTypes={
  html:'text/html; charset=utf-8', css:'text/css; charset=utf-8',
  mjs:'text/javascript; charset=utf-8', png:'image/png', svg:'image/svg+xml',
  webmanifest:'application/manifest+json; charset=utf-8'
};
export async function readAssets() {
  const assets={};
  for(const [url,file] of Object.entries(files)){
    const extension=file.split('.').at(-1);
    const binary=extension==='png';
    const body=await readFile(new URL(file,import.meta.url),binary?'base64':'utf8');
    assets[url]={type:contentTypes[extension],body,binary};
  }
  return assets;
}
