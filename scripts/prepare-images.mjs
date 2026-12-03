import sharp from 'sharp';
const S='C:/Users/DELL/AppData/Local/Temp/claude/s/670387260852/scratchpad/site/imgs/';
const O='C:/Users/DELL/medwell-website/public/img/';
// photo: strip metadata (sharp drops EXIF/GPS by default), resize
await sharp(S+'IMG_3935-YVqgaZ4P.JPG').rotate().resize({width:1800}).jpeg({quality:80,mozjpeg:true}).toFile(O+'clinic-photo.jpg');
await sharp(S+'IMG_3935-YVqgaZ4P.JPG').rotate().resize({width:900}).webp({quality:72}).toFile(O+'clinic-photo-sm.webp');
// site logo transparent PNG -> trim, check
const meta=await sharp(S+'Medwell_logo_PNG-DpynTXuf.png').stats();
console.log('logo channels', meta.channels.map(c=>[c.min,c.max,c.mean|0]), meta.isOpaque);
const trimmed=sharp(S+'Medwell_logo_PNG-DpynTXuf.png').trim().resize({height:300});
await trimmed.clone().png().toFile(O+'medwell-logo.png');
// reversed: keep alpha, set rgb to near-white
const {data,info}=await sharp(S+'Medwell_logo_PNG-DpynTXuf.png').trim().resize({height:300}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let i=0;i<data.length;i+=4){data[i]=248;data[i+1]=243;data[i+2]=252;}
await sharp(data,{raw:info}).png().toFile(O+'medwell-logo-light.png');
console.log(info.width,info.height);
