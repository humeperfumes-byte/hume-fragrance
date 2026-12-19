const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process'),dotenv=require('dotenv');
const env=dotenv.parse(fs.readFileSync('.env'));
if(!env.ADMIN_API_TOKEN)throw Error('No admin credential in .env');
const authPath=path.join(os.tmpdir(),'hume-motion-release-auth-'+Date.now()+'.js');
fs.writeFileSync(authPath,`async (page) => { await page.context().addCookies([{name:'admin_token',value:${JSON.stringify(env.ADMIN_API_TOKEN)},url:'http://localhost:3002',httpOnly:true}]); await page.goto('http://localhost:3002/admin/motion'); }`,{mode:0o600});
try {const result=spawnSync('cmd.exe',['/d','/c','npx','--yes','--package','@playwright/cli','playwright-cli','-s=combined-review','run-code','--filename',authPath],{encoding:'utf8',timeout:60000});let output=(result.stdout||'')+(result.stderr||'');output=output.split(JSON.stringify(env.ADMIN_API_TOKEN)).join('"[REDACTED]"').split(env.ADMIN_API_TOKEN).join('[REDACTED]');console.log(output);process.exitCode=result.status??1;}finally{fs.unlinkSync(authPath);}
