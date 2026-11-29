import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {readAssets} from './assets.mjs';
import {appHandler} from './server.mjs';
const port=Number(process.env.CHALAO_PORT||4173);
const host=process.env.CHALAO_HOST||'127.0.0.1';
createServer(async(req,res)=>{
  try{
    const method=req.method;
    const request=new Request('http://localhost:'+port+req.url,{
      method,headers:req.headers,...(['GET','HEAD'].includes(method)?{}:{body:Readable.toWeb(req),duplex:'half'})
    });
    const response=await appHandler(await readAssets()).fetch(request,process.env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{
    res.writeHead(500);
    res.end('Suvaak could not process this request.');
  }
}).listen(port,host,()=>console.log('Suvaak is ready at http://localhost:'+port+(host==='0.0.0.0'?' (local network enabled)':'')));
