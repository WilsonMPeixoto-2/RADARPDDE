import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../../../', import.meta.url));
const output=path.resolve(process.argv[2] || path.join(root,'artifacts/tooling/mcp-catalogue-smoke.json'));
const config=JSON.parse(readFileSync(path.join(root,'.mcp.json'),'utf8'));
const results=[];
async function catalogue(name) {
  const entry=config.mcpServers[name];
  const child=spawn(entry.command,entry.args,{cwd:root,stdio:['pipe','pipe','pipe'],env:{...process.env,CI:'1'}});
  let pending=''; let stderr=''; let counter=0;
  const requests=new Map();
  const send=(method,params)=>new Promise((resolve,reject)=>{
    const id=++counter;
    const timer=setTimeout(()=>{requests.delete(id);reject(new Error(`${name}: ${method} timeout`));},45000);
    requests.set(id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject:e=>{clearTimeout(timer);reject(e);}});
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  });
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk=>{
    pending+=chunk;
    while(pending.includes('\n')){
      const end=pending.indexOf('\n'); const line=pending.slice(0,end);pending=pending.slice(end+1);
      if(!line.trim())continue;
      let msg;try{msg=JSON.parse(line);}catch{continue;}
      const req=requests.get(msg.id);if(!req)continue;
      requests.delete(msg.id);
      if(msg.error)req.reject(new Error(JSON.stringify(msg.error)));else req.resolve(msg.result);
    }
  });
  child.stderr.setEncoding('utf8');child.stderr.on('data',chunk=>stderr+=chunk);
  child.on('exit',(code,signal)=>{
    for(const req of requests.values())req.reject(new Error(`${name}: process ended (${code},${signal})`));
    requests.clear();
  });
  try {
    const init=await send('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'radar-mcp-catalogue-validation',version:'1.0.0'}});
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
    const response=await send('tools/list',{});
    if(response.nextCursor)throw new Error('Unexpected pagination; catalogue incomplete');
    if(!Array.isArray(response.tools)||!response.tools.length)throw new Error('Empty tool catalogue');
    const required=name.startsWith('chrome')?['list_pages','new_page','take_snapshot','set_logpoints','list_network_requests','take_heapsnapshot']:['browser_navigate','browser_snapshot','browser_tabs','browser_find'];
    const names=response.tools.map(t=>t.name).sort();
    for(const tool of required)if(!names.includes(tool))throw new Error(`Required tool absent: ${tool}`);
    if(name==='chrome-devtools'&&!names.includes('install_pwa'))throw new Error('PWA tool missing in isolated profile');
    if(name==='chrome-devtools-session'&&names.includes('install_pwa'))throw new Error('PWA unexpectedly exposed to session profile');
    const item={server:name,command:entry.command,args:entry.args,initialization:init,toolCount:names.length,toolNames:names,catalogue:response.tools,passed:true,browserOpened:false,toolsCalled:[],scope:'MCP initialization and tools/list over stdio only; no browser session, URLs, institutional data or credentials.'};
    results.push(item);console.log(JSON.stringify({server:name,passed:true,toolCount:names.length,serverInfo:init.serverInfo}));
  } finally {
    child.stdin.end();
    await new Promise(resolve=>{const timer=setTimeout(()=>{child.kill('SIGTERM');resolve();},1500);child.once('exit',()=>{clearTimeout(timer);resolve();});});
  }
}
for (const name of Object.keys(config.mcpServers)) await catalogue(name);
const report={schemaVersion:1,generatedAt:new Date().toISOString(),runtime:{node:process.version},evidenceScope:'protocol-only',results};
mkdirSync(path.dirname(output),{recursive:true});
writeFileSync(output,JSON.stringify(report,null,2)+'\n');
