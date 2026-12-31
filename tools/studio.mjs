// Studio recording only. A separate local page uses the real guide replay,
// with a stream from the game canvas and the Web Audio master bus.
import {createServer} from 'node:http'
import {readFile,writeFile} from 'node:fs/promises'
const origin='http://127.0.0.1:4389'
const getPage=()=>readFile('releases/Floor-87.html','utf8')
const path='evidence/run-'+process.pid+'.webm'
const studio=`<script>
 const demo=document.getElementById('demo')
 demo.textContent="Record studio run"
 let capture,track,recording=false
 window.addEventListener('f87Audio',e=>{track=e.detail})
 demo.addEventListener('click',()=>{
  if(recording)return
  recording=true
  setTimeout(()=>{
    const screen=document.getElementById('city').captureStream(30)
    if(track)screen.addTrack(track)
    const data=[]
    capture=new MediaRecorder(screen,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:12000000})
    capture.ondataavailable=e=>{if(e.data.size)data.push(e.data)}
    capture.onstop=async()=>{
     const b=new Blob(data,{type:'video/webm'})
     const reply=await fetch('/film',{method:'POST',body:b})
     document.getElementById('tag').textContent=reply.ok?'Saved film':'Export failed'
    }
    capture.start(1200)
   },0)
 })
 const end=new MutationObserver(()=>{
  if(capture?.state==='recording'&&['won','lost','empty'].includes(document.body.dataset.state)){
   end.disconnect()
   setTimeout(()=>capture.stop(),1120)
  }
 })
 end.observe(document.body,{attributes:true,attributeFilter:['data-state']})
</script>`
const page=async()=> (await getPage()).replace('<script type="module">',()=>studio+'<script type="module">')
const server=createServer(async(req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:4389')throw Error()
  if(req.method==='GET'&&req.url==='/'){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(await page());return
  }
  if(req.url!=='/film'||req.method!=='POST'||req.headers.origin!==origin)throw Error()
  let size=0;const bytes=[]
  for await(const chunk of req){size+=chunk.length;if(size>140000000)throw Error();bytes.push(chunk)}
  const data=Buffer.concat(bytes)
  if(data.readUInt32BE(0)!==0x1a45dfa3)throw Error()
  await writeFile(path,data,{flag:'wx'})
  console.log('Saved',path,size);res.end('OK');server.close()
 }catch{res.writeHead(400);res.end()}
})
server.listen(4389,'127.0.0.1',()=>console.log(origin,path))
setTimeout(()=>server.close(),300000).unref()
