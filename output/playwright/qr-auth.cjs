async (page) => {
 const fs = await import('node:fs');
 const dotenv = await import(process.cwd() + '/node_modules/dotenv/lib/main.js');
 const env = {...dotenv.parse(fs.readFileSync('.env')), ...dotenv.parse(fs.readFileSync('.env.local'))};
 if (!env.ADMIN_API_TOKEN) throw new Error('Local admin token unavailable');
 await page.context().addCookies([{name:'admin_token',value:env.ADMIN_API_TOKEN,url:'http://localhost:3002',httpOnly:true}]);
 await page.goto('http://localhost:3002/admin/qr-generator');
}
