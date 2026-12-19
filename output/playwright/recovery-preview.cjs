require('tsx/cjs');
const next=require('next'), http=require('node:http');
const config=require('../../next.config.ts').default;
const app=next({dev:true,dir:process.cwd(),conf:{...config,distDir:'.next/recovery-review'}});
app.prepare().then(()=>http.createServer(app.getRequestHandler()).listen(3003,'127.0.0.1',()=>console.log('Recovery preview ready on 3003')));
