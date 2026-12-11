import { chromium, devices } from "playwright"; import sharp from "sharp"; const [S,n]=process.argv.slice(2);
const b=await chromium.launch({channel:"chrome",args:["--ignore-gpu-blocklist"]});const im=[];
for(const o of [{viewport:{width:1440,height:900}},devices["iPhone 13"]]){const p=await(await b.newContext(o)).newPage();p.on("console",m=>m.type()==="error"&&console.log("ERRO",m.text().slice(0,300)));p.on("pageerror",e=>console.log("ERRO",String(e)));
await p.goto("http://localhost:3001/");await p.waitForTimeout(9000);await p.addStyleTag({content:"nextjs-portal{display:none}"});
for(const y of [0,2,3.4,5.6]){await p.evaluate(v=>scrollTo({top:v*innerHeight,behavior:"instant"}),y);await p.waitForTimeout(2200);im.push(await sharp(await p.screenshot()).resize({height:o.isMobile?460:360}).toBuffer({resolveWithObject:true}))}}
const rows=[im.slice(0,2),im.slice(2,4),im.slice(4)];let H=0;const c=[];let W=0;for(const r of rows){let x=0;for(const i of r){c.push({input:i.data,left:x,top:H});x+=i.info.width+6}W=Math.max(W,x);H+=r[0].info.height+6}
await sharp({create:{width:W,height:H,channels:3,background:"#888"}}).composite(c).png().toFile(`${S}/${n}.png`);await b.close();
