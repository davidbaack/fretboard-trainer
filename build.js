const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'src',n),'utf8');
const html=read('template.html').replace('/*__CSS__*/',()=>read('style.css')).replace('/*__ENGINE__*/',()=>read('engine.js')).replace('/*__APP__*/',()=>read('app.js'));
fs.writeFileSync(path.join(__dirname,'index.html'),html);console.log('Built index.html');
