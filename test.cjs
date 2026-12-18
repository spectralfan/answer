const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const {retry,judge}=require('./server.cjs')
const reason=require('./rules.js')
const script=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
function setup(){
 const nodes={},cache=new Map()
 const document={getElementById:id=>nodes[id]??={options:[],add(o){this.options.push(o)},replaceChildren(){this.options=[]}}}
 const ctx=vm.createContext({document,Option:class{},Blob,reason,assert,
 localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}})
 const run=s=>vm.runInContext(s,ctx)
 run(script)
 run(`
 const questions=Array.from({length:100},(_,n)=>({题号:'T'+n,自然语言输入:n<5?'搜索开放 70001 端口的资产。':'其他'}))
 const template={选手名称:'测试',参赛包编号:'demo',答案:questions.map(x=>({题号:x.题号,查询语句:''})).reverse()}
 openPack(questions,template)
 `)
 return {nodes,run,ctx}
}
test('validate, merge by ID, serialize and reject bad input',()=>{
 const {run}=setup()
 run(`
 assert.equal(d.答案[0].题号,'T0')
 assert.throws(()=>validate(d,true))
 const part={参赛包编号:'demo',答案:[{题号:'T7',查询语句:'已有答案'}]}
 merge(part);part.答案[0].查询语句='冲突';merge(part)
 assert.equal(d.答案[7].查询语句,'已有答案')
 assert.throws(()=>openPack(questions.slice(1),template))
 assert.throws(()=>openPack([...questions,questions[0]],template))
 d.答案.forEach(x=>x.查询语句=fixed)
 const result=JSON.parse(JSON.stringify(validate(d,true)))
 assert.equal(result.答案.length,100)
 assert.equal(result.参赛包编号,'demo')
 for(const change of [v=>v.答案.pop(),v=>v.答案[0]=v.答案[1],v=>v.答案[0].题号='X',v=>v.参赛包编号='X',v=>v.选手名称='',v=>v.答案[0].查询语句='x'.repeat(8000001)]){
 const v=validate(d);change(v);assert.throws(()=>validate(v,true))
 }
 `)
})
test('interrupt and resume without repeating saved answers',async()=>{
 const {ctx,run,nodes}=setup()
 let calls=0
 ctx.fetch=async()=>({json:async()=>++calls===3?{error:'offline'}:{invalid:true,reason:'test'}})
 run('show(7)')
 await nodes.ai.onclick()
 assert.equal(nodes.bar.value,2)
 run('openPack(questions,template);assert.equal(i,7)')
 await nodes.ai.onclick()
 assert.equal(nodes.bar.value,5)
 assert.equal(calls,6)
})
test('model failures and retry limit',async()=>{
 const input='搜索开放 70001 端口的资产。'
 assert.equal(reason('搜索开放 443 端口的资产。'),'')
 await assert.rejects(judge('other'))
 await assert.rejects(judge(input,fetch,''))
 await assert.rejects(judge(input,async()=>({ok:true,json:async()=>({choices:[{message:{content:'{}'}}]})}),'fake'))
 let count=0
 await assert.rejects(retry(input,async()=>{count++;throw Error('HTTP 429')},async()=>{}))
 assert.equal(count,3)
})
