import postgres from '../../node_modules/postgres/src/index.js';
export default {async fetch(request,env){const client=postgres(env.HYPERDRIVE.connectionString,{max:1,prepare:true,fetch_types:false,connect_timeout:10,idle_timeout:1});try{await client`select 1 as ok`;return Response.json({ok:true});}catch(e){return Response.json({ok:false,name:e.name,code:e.code,message:e.message,cause:e.cause?.message},{status:500});}finally{await client.end({timeout:1});}}};

