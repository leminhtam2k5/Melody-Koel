const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const base=path.join(__dirname,'catalog-stage');fs.mkdirSync(base,{recursive:true});
const urls={
 woodward:'https://freemusicarchive.org/music/Josh_Woodward/The_Beautiful_Machine',
 dirty:'https://freemusicarchive.org/music/Josh_Woodward/Dirty_Wings',
 softpop:'https://freemusicarchive.org/music/amarent/free-soft-pop',
 electronic:'https://freemusicarchive.org/music/amarent/free-electronic-music',
 jazz:'https://freemusicarchive.org/music/Quantum_Jazz/End_of_Line',
 buckley:'https://www.scottbuckley.com.au/library/'
};
for(const [key,url] of Object.entries(urls)){const out=path.join(base,key+'.html');const r=spawnSync('curl.exe',['-LsS','--max-time','30','-f','-o',out,url],{encoding:'utf8',windowsHide:true});if(r.status!==0){console.log(key+' FAIL '+r.stderr);continue;}const html=fs.readFileSync(out,'utf8');
const lines=html.split(/\r?\n/).filter(l=>/data-track|\.mp3|license|og:image|play-button|data-url|track-url|download-link/i.test(l)).filter(l=>l.length<3000);
console.log('\n'+key+' bytes '+html.length+' hits '+lines.length+'\n'+lines.slice(0,35).join('\n'));}
