const http=require('node:http'),fs=require('node:fs')
const reason=require('./rules.js')
const origin='http://127.0.0.1:18762'
async function judge(i,request=fetch,key=process.env.DEEPSEEK_API_KEY){
 if(!reason(i))throw Error('不属于复核范围')
 if(!key?.trim())throw Error('未读取到 DEEPSEEK_API_KEY，请重新启动服务')
 const response=await request('https://api.deepseek.com/chat/completions',{
 method:'POST',headers:{Authorization:'Bearer '+key.trim(),'Content-Type':'application/json'},
 signal:AbortSignal.timeout(45000),
 body:JSON.stringify({model:'deepseek-flash',thinking:{type:'disabled'},max_tokens:180,response_format:{type:'json_object'},messages:[
 {role:'system',content:'先逐项检查：端口必须在 0 到 65535 内，IPv4 必须恰有四段，等于与不等于同值属于矛盾，主观最高级缺少标准，实时指标需要监控。判断用户的搜索需求是否因输入非法、条件矛盾、缺少可衡量标准或缺少必要数据而明确不可转换。不要产生任何查询语句。仅返回 JSON 对象，invalid 为布尔值，reason 为一句中文原因。不确定时 invalid 为 false。'},
 {role:'user',content:i}]})})
 if(!response.ok)throw Error('DeepSeek HTTP '+response.status)
 const result=JSON.parse((await response.json()).choices[0].message.content)
 if(typeof result.invalid!=='boolean'||typeof result.reason!=='string'||!result.reason.trim())throw Error('模型返回格式异常')
 return {invalid:result.invalid,reason:result.reason.slice(0,250)}
}
async function retry(input,fn=judge,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 for(let n=0;;n++){
 try{return await fn(input)}
 catch(e){
 if(n>=2||!(/HTTP (429|5[0-9]{2})/.test(e.message)||['TimeoutError','TypeError'].includes(e.name)))throw e
 await delay(1000*2**n)
 }
 }
}
module.exports={judge,retry}
if(require.main===module){
 http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!==origin.slice(7))return res.writeHead(403).end()
 if(req.method==='GET'&&req.url==='/')return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(fs.readFileSync(__dirname+'/index.html'))
 if(req.method==='GET'&&req.url==='/rules.js')return res.writeHead(200,{'Content-Type':'text/javascript;charset=utf-8'}).end(fs.readFileSync(__dirname+'/rules.js'))
 if(req.method!=='POST'||req.headers.origin!==origin||req.url!=='/judge')return res.writeHead(403).end()
 let input=''
 req.setEncoding('utf8')
 for await(const chunk of req){input+=chunk;if(input.length>4096)return res.writeHead(413).end()}
 res.setHeader('Content-Type','application/json')
 try{res.end(JSON.stringify(await retry(input)))}
 catch(e){res.end(JSON.stringify({error:e.name==='Error'?e.message:'网络超时、连接失败或返回格式异常，请重试'}))}
 }).listen(18762,'127.0.0.1',()=>{console.log(origin,process.env.DEEPSEEK_API_KEY?'Key loaded':'Missing DEEPSEEK_API_KEY');if(process.platform==='win32'&&!process.env.NO_BROWSER)require('node:child_process').execFile('explorer.exe',[origin],()=>{})})
}

