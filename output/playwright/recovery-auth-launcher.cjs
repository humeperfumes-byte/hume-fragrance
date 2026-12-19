const fs=require('node:fs'),{spawnSync}=require('node:child_process'),dotenv=require('dotenv');
const env={...dotenv.parse(fs.readFileSync('.env')),...(fs.existsSync('.env.local')?dotenv.parse(fs.readFileSync('.env.local')):{})};
if(!env.ADMIN_API_TOKEN)throw Error('No local admin credential');
const path='output/playwright/recovery-private-auth.cjs';
fs.writeFileSync(path,`async (page) => { await page.context().addCookies([{name:'admin_token',value:${JSON.stringify(env.ADMIN_API_TOKEN)},url:'http://localhost:3002',httpOnly:true}]); await page.goto('http://localhost:3002/admin/checkouts'); }`);
try {const result=spawnSync('cmd.exe',['/c','npx','--yes','--package','@playwright/cli','playwright-cli','--session','recovery-review','run-code','--filename',path],{encoding:'utf8'});console.log((result.stdout+result.stderr).split(env.ADMIN_API_TOKEN).join('[REDACTED]'));process.exitCode=result.status;}finally{fs.unlinkSync(path);}
