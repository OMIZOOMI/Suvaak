import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {readAssets} from './assets.mjs';
const code=await readFile(new URL('./server.mjs',import.meta.url),'utf8');
const target=new URL('../dist/server/',import.meta.url);
await mkdir(target,{recursive:true});
await writeFile(new URL('index.js',target),code+'\nexport default appHandler('+JSON.stringify(await readAssets())+');\n');

// Keep the standalone demo in sync with the server-delivered app.
const standalone=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const css=await readFile(new URL('../public/style.css',import.meta.url),'utf8');
const favicon=await readFile(new URL('../assets/brand/suvaak-icon.svg',import.meta.url),'base64');
const modules=await Promise.all(['model','parse','whatsapp','app'].map(name=>readFile(new URL('../public/'+name+'.mjs',import.meta.url),'utf8')));
const js=modules.map(source=>source.replace(/^import .*?;\s*$/gm,'').replace(/^export /gm,'')).join('\n');
const demo=standalone.replace('<link rel="stylesheet" href="/style.css">',()=>'<style>'+css+'</style>')
  .replace('<html lang="en">','<html lang="en" data-local-only="true">')
  .replace('href="/suvaak-icon.svg"','href="data:image/svg+xml;base64,'+favicon+'"')
  .replace('src="/suvaak-icon.svg"','src="data:image/svg+xml;base64,'+favicon+'"')
  .replace('<script type="module" src="/app.mjs"></script>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
  .replace(/\s*<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g,'');
await writeFile(new URL('../app/index.html',import.meta.url),demo);
