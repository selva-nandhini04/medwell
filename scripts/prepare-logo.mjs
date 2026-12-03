// Derives transparent variants from the official uploaded logo (white background).
// Geometry is untouched: alpha is solved against the two brand inks (purple #643A93, grey #727272).
import sharp from 'sharp';
const O='public/img/';
const {data,info}=await sharp(O+'medwell-logo-original.png').flatten({background:'#fff'}).raw().toBuffer({resolveWithObject:true});
const W=info.width,H=info.height,ch=info.channels;
const PURPLE=[100,58,147], GREY=[114,114,114];
const color=Buffer.alloc(W*H*4), light=Buffer.alloc(W*H*4);
for(let p=0;p<W*H;p++){
  const r=data[p*ch],g=data[p*ch+1],b=data[p*ch+2];
  const sat=Math.max(r,g,b)-Math.min(r,g,b);
  const ink=sat>18?PURPLE:GREY;
  // solve c = 255*(1-a) + ink*a per channel; average using the most informative channel
  let a=0;for(let k=0;k<3;k++){const d=255-ink[k];if(d>40)a=Math.max(a,(255-[r,g,b][k])/d)}
  a=Math.max(0,Math.min(1,a));const A=a<0.03?0:Math.round(a*255);
  color.set([...ink,A],p*4);
  light.set(ink===PURPLE?[244,238,251,A]:[196,184,212,A],p*4);
}
for(const [buf,name] of [[color,'medwell-logo.png'],[light,'medwell-logo-light.png']]){
  await sharp(buf,{raw:{width:W,height:H,channels:4}}).trim().resize({height:260}).png({compressionLevel:9}).toFile(O+name);
}
console.log('ok');
