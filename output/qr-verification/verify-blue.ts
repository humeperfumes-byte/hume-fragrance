import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { makeQrSvg } from '../../lib/qr-svg';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const jsQR=require('./node_modules/jsqr');
async function main(){
 const url='https://www.humefragrance.com/q/qr-28aeeac5-572f-4442-b8d0-8685d17cefad';
 const svg=makeQrSvg(url);
 writeFileSync('output/qr-verification/blue-style.svg',svg);
 await sharp(Buffer.from(svg)).resize(1600,1600).png().toFile('output/qr-verification/blue-style.png');
 for(const size of [200,266,320,600]){
  const {data,info}=await sharp(Buffer.from(svg)).resize(size,size).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const result=jsQR(new Uint8ClampedArray(data),info.width,info.height);
  if(result?.data!==url)throw new Error('Decode failed at '+size+'px');
  console.log('PASS blue QR decodes to unchanged tracking link at '+size+'px');
 }
 await sharp(Buffer.from(svg)).resize(400,400).png().toFile('output/qr-verification/blue-style-preview.png');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
