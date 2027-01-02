// Build with ImageMagick 7. Pass extracted folders oldest first, so later revisions win.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const {tmpdir}=require('node:os');
const root=path.resolve(__dirname,'..');
const sources=new Map();
for(const folder of process.argv.slice(2)){
  for(const file of fs.readdirSync(folder)){
    const match=/^red_(.+)\.png$/i.exec(file);
    if(match)sources.set(match[1].replace(/\s/g,''),path.resolve(folder,file));
  }
}
const html=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
const keys=JSON.parse(html.match(/const FACE_TILES=(\[.*?\]);/)[1]);
if(keys.length!==21||new Set([...keys,'normal2']).size!==22)throw Error('Invalid portrait atlas order');
const magick=(...args)=>execFileSync('magick',args,{encoding:'utf8'});
for(const key of ['normal2',...keys]){
  const file=sources.get(key);
  if(!file||magick('identify','-ping','-format','%wx%h:%[channels]',file).trim().split(' ')[0]!=='2508x4069:srgba')
    throw Error('Expected transparent 2508x4069 PNG for '+key);
}
const temp=fs.mkdtempSync(path.join(tmpdir(),'daisy-portraits-'));
try{
  // Preserve the previous 1911x3920 layout and 70px crown inset, with no resampling.
  magick(sources.get('normal2'),'-crop','1911x3906+344+163','+repage','-background','none',
    '-extent','1911x3920','-strip','PNG32:'+path.join(temp,'base.png'));
  const tiles=keys.map(key=>{
    const out=path.join(temp,key+'.png');
    magick(sources.get(key),'-crop','496x384+1080+476','+repage','-strip','PNG32:'+out);
    return out;
  });
  magick('montage',...tiles,'-background','none','-tile','7x3','-geometry','+0+0',
    '-define','webp:lossless=true',path.join(temp,'atlas.webp'));
  fs.copyFileSync(path.join(temp,'base.png'),path.join(root,'xiaohong-normal.png'));
  fs.copyFileSync(path.join(temp,'atlas.webp'),path.join(root,'xiaohong-faces.webp'));
}finally{fs.rmSync(temp,{recursive:true,force:true})}
