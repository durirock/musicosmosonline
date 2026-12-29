const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const d='./ent/';for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.svg')).sort()){const t=fs.readFileSync(d+f,'utf8');const [, , ,w,h]=[0,...t.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number)];const k=2200/Math.max(w,h),W=Math.round(w*k),H=Math.round(h*k);
const p=await b.newPage({viewport:{width:W,height:H}});await p.setContent(`<body style="margin:0;background:#fff"><img style="width:${W}px;height:${H}px;display:block" src="data:image/svg+xml;base64,${Buffer.from(t).toString('base64')}">`);await p.waitForTimeout(300);await p.screenshot({path:f.replace('.svg','.png')});await p.close();}
await b.close()})()
