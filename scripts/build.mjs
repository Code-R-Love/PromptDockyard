import {cp,mkdir,rm} from 'node:fs/promises';
// Only the generated dist directory inside this checkout is replaced.
await rm(new URL('../dist/',import.meta.url),{recursive:true,force:true});
await mkdir(new URL('../dist/',import.meta.url));
for(const path of ['index.html','styles.css','app.js','src','data','assets','sw.js','manifest.webmanifest']) await cp(new URL('../'+path,import.meta.url),new URL('../dist/'+path,import.meta.url),{recursive:true});
console.log('Built static site in dist/');
