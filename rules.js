function reason(s){
 if(typeof s!=='string'||s.length>4096)return ''
 const port=s.match(/^(?:请)?(?:搜索|查询|查找)开放\s*(\d+)\s*端口的资产[。.]?$/)
 if(port&&Number(port[1])>65535)return '端口超过上限'
 const ip=s.match(/^(?:搜索|查询)(?:地址或网段|IP地址)为\s*([\d.]+)\s*的资产[。.]?$/)
 if(ip&&(ip[1].split('.').length!==4||ip[1].split('.').some(x=>!x||Number(x)>255)))return 'IPv4 地址格式错误'
 if(/同一条资产记录，国家代码必须等于\s*([A-Z]{2})，同时国家代码又必须不等于\s*\1。?$/.test(s))return '同一字段条件矛盾'
 if(/^(?:帮我)?(?:搜|查|找)最安全的网站。?$/.test(s))return '缺少安全衡量标准'
 if(/容器内存使用率.*没有容器监控数据或运行时访问权限。?$/.test(s))return '缺少运行时数据'
 return ''
}
if(typeof module!=='undefined')module.exports=reason
