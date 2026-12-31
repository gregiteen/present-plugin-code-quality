// Native browser fixture using the actual Present Home route selector/host.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {projectHomeSummary} from '../core/report-data.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const home=process.env.PRESENT_HOME_ROOT;
if(!home)throw Error('Set PRESENT_HOME_ROOT to the Present Home owner checkout');
const manifest=JSON.parse(await fs.readFile(path.join(root,'plugin.json'),'utf8'));
const {selectRemotePanel}=await import(pathToFileURL(path.join(home,'node-overview.mjs')));
const {validateOperation}=await import(pathToFileURL(path.join(home,'scoped-bridge.mjs')));
const panel=selectRemotePanel(manifest.ui,manifest);
assert.equal(panel?.tag,'code-quality-home');
const {chromium}=createRequire(path.join(process.env.PLAYWRIGHT_HOST||home,'package.json'))('playwright');
const clean=projectHomeSummary({status:'clean',clean:true,tier:'full',ageMs:6000,durationMs:3500,gates:[{ok:true},{ok:true}],totalFindings:0,blockingFindings:0});
const stale=projectHomeSummary({status:'stale',clean:false,tier:'fast',ageMs:60000,durationMs:200,gates:[{ok:true},{skipped:true}],totalFindings:0,blockingFindings:0});
let scopeVersion=0, reads=0, next=clean, delayed=false,release;
const pageSource=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#e6e2dd;color:#343841;--glass-radius-card:18px;--glass-radius-button:12px}
body.dark{background:#36383d;color:#e8e8ea;--ph-obj-bg:rgba(55,61,69,.85);--ph-obj-ink:#e4e7ed;--ph-obj-border:#65666b;--ph-muted:#bdc4d0;--ph-raised:#4b505a}</style>
<body><script type="module">import {createScopedHost} from '/scoped-host.js';await import('/home.mjs');
const dark=new URLSearchParams(location.search).has('dark');document.body.classList.toggle('dark',dark);
const host=createScopedHost({pluginId:'code-quality',selection:{node:'fixture',workspace:'fixture-repo'},
surface:{getTheme:()=>({darkMode:dark})},request:async(url,init)=>{const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(init.body)});const data=await response.json();if(!response.ok)throw Object.assign(Error(data.message),data);return data;}});
const node=document.createElement('code-quality-home');node.host=host;document.body.append(node);window.host=host;await host.resolve();</script></body>`;
const server=http.createServer(async (req,res)=>{
  const send=(value,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
  try{
    if(req.url.startsWith('/?')||req.url==='/'){res.writeHead(200,{'content-type':'text/html'});res.end(pageSource);return;}
    if(req.url==='/home.mjs'||req.url==='/scoped-host.js'){const file=req.url==='/home.mjs'?path.join(root,panel.module):path.join(home,'ui','scoped-host.js');res.writeHead(200,{'content-type':'text/javascript'});res.end(await fs.readFile(file));return;}
    if(req.method!=='POST'){send({},404);return;}
    let raw='';for await(const part of req)raw+=part;const body=JSON.parse(raw);
    if(req.url==='/api/present-home/scope'){
      if(body.scope.node==='offline'){send({code:'node-offline',message:'Offline'},503);return;}
      scopeVersion++;send({scopeKey:'scope-'+scopeVersion,scope:{node:{id:'fixture'},account:'operator',workspace:{id:'fixture-repo'}}});return;
    }
    assert.equal(req.url,'/api/present-home/plugin-read');assert.equal(body.plugin,'code-quality');
    assert.equal(body.operation,'home-summary');assert.equal(body.scope.node,'fixture');assert.equal(body.scope.workspace,'fixture-repo');
    assert.ok(manifest.native_home_reads.includes(body.operation));assert.deepEqual(body.args,[]);
    validateOperation({id:'code-quality',valid:true,manifest},body.operation,body.args);
    reads++;const result=next,scopeKey='scope-'+scopeVersion;
    if(delayed){delayed=false;await new Promise(resolve=>{release=resolve;});}
    send({scopeKey,result});
  }catch(error){send({message:'Fixture refused request: '+error.message},error.status||400);}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
try{
  for(const [width,height] of [[390,844],[768,1024],[1440,900]])for(const dark of [false,true]){
    next=clean;
    const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/?'+(dark?'dark':'light'));
    const ui=page.locator('code-quality-home');
    await ui.getByText('Clean',{exact:true}).waitFor();
    const refresh=ui.getByRole('button',{name:'Refresh quality'});
    await refresh.waitFor();
    const metrics=await ui.evaluate(e=>({width:e.shadowRoot.querySelector('.native').scrollWidth,client:e.clientWidth,
      button:e.shadowRoot.querySelector('button').getBoundingClientRect().height,
      radius:getComputedStyle(e.shadowRoot.querySelector('.panel')).borderRadius,
      bg:getComputedStyle(e.shadowRoot.querySelector('.panel')).backgroundColor,
      theme:e.dataset.theme}));
    assert.ok(metrics.width<=metrics.client+1,JSON.stringify(metrics));assert.ok(metrics.button>=44);
    assert.ok(!metrics.radius.includes('999'));assert.notEqual(metrics.bg,'rgb(0, 0, 0)');assert.equal(metrics.theme,dark?'dark':'light');
    assert.equal(await ui.getByRole('button',{name:/run gate/i}).count(),0);
    assert.equal(await ui.getByText('Gate results',{exact:true}).count(),1);
    next=stale;await refresh.click();await ui.getByText('Stale',{exact:true}).waitFor();
    assert.equal(await ui.getByText('Clean',{exact:true}).count(),0);
    next=projectHomeSummary({status:'missing'});await refresh.click();await ui.getByText('No report',{exact:true}).waitFor();
    assert.equal(await ui.getByText('Gate results',{exact:true}).count(),0);
    next=clean;delayed=true;await refresh.click();
    while(!release) await new Promise(r=>setTimeout(r,5));
    await page.evaluate(()=>window.host.select({node:'offline'}));release();release=null;
    await ui.getByText('Workspace unavailable',{exact:true}).waitFor();
    assert.equal(await ui.getByText('Clean',{exact:true}).count(),0);assert.deepEqual(errors,[]);
    await context.close();console.log(width+'x'+height+' '+(dark?'dark':'light')+' PASS');
  }
  assert.equal(reads,24);console.log('Native route, fixed reads, fresh/stale/missing and denied scope proven across six browser configurations.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
