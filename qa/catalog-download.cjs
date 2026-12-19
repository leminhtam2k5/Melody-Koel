// Download only selected freely licensed original recordings; archive metadata, license and checksum.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const stage=path.join(__dirname,'catalog-stage'),root=path.resolve(__dirname,'..'),media=path.join(root,'catalog-media');
fs.mkdirSync(stage,{recursive:true});fs.mkdirSync(media,{recursive:true});
const groups=[
 {key:'woodward',genre:'Indie Pop',titles:['California Lullabye','Shot Down','Evolution','Memory Replaced','Tick Tock','Airplane Mode']},
 {key:'dirty',genre:'Indie Rock',titles:['Stickybee','Insomnia','Gravity','The Vagabond','The Raven and the Swan']},
 {key:'softpop',genre:'Pop',titles:['Never Let Go','Silent Grey','Caught in the Middle','To the Moon','Ulua Beach','Shine']},
 {key:'electronic',genre:'Electronic',titles:['Hachimantai Snow','Some Bass & Drums','Before the Countdown','D2','Riviera','Marathon']},
 {key:'jazz',genre:'Jazz',titles:['Intro','If I Can\'t Dance It\'s Not My Revolution','Jingle Jazz','Balcarabic Chicken']},
 {key:'kuddel',url:'https://freemusicarchive.org/music/Jahzzar/Kuddelmuddel',genre:'Synth Pop',titles:['2014','Forgiven Not Forgotten','Invisible','Missing You','Superconductivity']},
 {key:'super',url:'https://freemusicarchive.org/music/Jahzzar/Super_1222',genre:'Synth Pop',titles:['Shake It!','Chiefs','No Control','Wall']}
];
function curl(url,file,seconds=50){return new Promise((ok,fail)=>{
 const p=spawn('curl.exe',['--fail','--location','--silent','--show-error','--max-time',String(seconds),'--retry','1','--max-filesize','28000000','-o',file,url],{windowsHide:true});
 let err='';p.stderr.on('data',x=>err+=x);p.on('error',fail);p.on('exit',code=>code===0?ok():fail(Error('curl '+code+' '+err.trim().slice(0,140))));
 });}
function text(t){return t.replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"');}
function getTracks(html){let tracks=[];for(const m of html.matchAll(/data-track-info='(.*?)'/gs)){try{tracks.push(JSON.parse(m[1]));}catch{}}return tracks;}
function duration(buf){
 let pos=0;
 if(buf.toString('ascii',0,3)==='ID3'&&buf.length>10){pos=10+((buf[6]&127)<<21)+((buf[7]&127)<<14)+((buf[8]&127)<<7)+(buf[9]&127);if(buf[5]&16)pos+=10;}
 function header(i){if(i+4>buf.length||buf[i]!==255||(buf[i+1]&224)!==224)return null;const v=(buf[i+1]>>3)&3,l=(buf[i+1]>>1)&3,b=(buf[i+2]>>4)&15,s=(buf[i+2]>>2)&3;
 if(v===1||l!==1||b===0||b===15||s===3)return null;
 const br=(v===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[b];
 const sr=[44100,48000,32000][s]/(v===3?1:v===2?2:4);
 return {size:Math.floor((v===3?144:72)*br*1000/sr)+((buf[i+2]>>1)&1),time:(v===3?1152:576)/sr};}
 let found=false;for(let i=pos;i<Math.min(pos+65536,buf.length-4);i++){let h=header(i);if(h&&header(i+h.size)){pos=i;found=true;break;}}if(!found)throw Error('no continuous MP3 frames');
 let secs=0,count=0;for(let h;(h=header(pos))&&pos+h.size<=buf.length;){secs+=h.time;count++;pos+=h.size;}
 if(count<100||secs<30)throw Error('MP3 too short or truncated');if(buf.length-pos>8192)throw Error('unparsed trailing audio bytes '+(buf.length-pos));return Math.round(secs);
}
function uuid(id){return '6d656c6f-6479-4200-9000-'+String(id).padStart(12,'0');}
async function main(){
 const tasks=[];
 for(const g of groups){
  const a=path.join(stage,g.key+'.html');if(!fs.existsSync(a)){await curl(g.url,a);}
  const tracks=getTracks(fs.readFileSync(a,'utf8'));
  for(const title of g.titles){const t=tracks.find(t=>text(t.title)===title);if(t)tasks.push({...t,...{group:g.key,genre:g.genre}});else console.log('MISSING '+g.key+' '+title);}
 }
 let cursor=0;const results=[];
 async function worker(){for(;;){const index=cursor++;if(index>=tasks.length)return;const t=tasks[index],title=text(t.title),file=uuid(t.id)+'.mp3',dest=path.join(media,file);try{
   const page=path.join(stage,'track-'+t.id+'.html');if(!fs.existsSync(page))await curl(t.url,page);
   const html=fs.readFileSync(page,'utf8');
   const licenseLinks=[...html.matchAll(/href=["'](https?:\/\/creativecommons\.org\/licenses\/(?:by|by-sa)\/[0-9.]+\/?(?:[a-z]{2}\/)?)(?:["'])/gi)].map(m=>m[1].replace(/^http:/,'https:'));
   const license=licenseLinks.find(Boolean);
   if(!license)throw Error('track has no acceptable CC BY / BY-SA licence');
   if(!fs.existsSync(dest)) {const tmp=dest+'.part';await curl(t.fileUrl,tmp,120);const data=fs.readFileSync(tmp);duration(data);fs.renameSync(tmp,dest);}
   const bytes=fs.readFileSync(dest), seconds=duration(bytes);
   results.push({id:t.id,title,artist:text(t.artistName),album:text(t.albumTitle),genre:t.genre,group:t.group,seconds,audioFile:file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),source:t.url,download:t.fileUrl,license});
   console.log('OK '+title+' — '+t.artistName+' '+seconds+'s '+(bytes.length/1024/1024).toFixed(1)+'MB '+license);
 }catch(e){console.log('SKIP '+title+' — '+e.message);}}}
 await Promise.all(Array.from({length:4},worker));results.sort((a,b)=>tasks.findIndex(x=>x.id===a.id)-tasks.findIndex(x=>x.id===b.id));
 fs.writeFileSync(path.join(root,'catalog-manifest.json'),JSON.stringify(results,null,2));console.log('CATALOG_DOWNLOAD_DONE '+results.length+'/'+tasks.length+' tracks '+Math.round(results.reduce((n,t)=>n+t.bytes,0)/1024/1024)+'MB');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
