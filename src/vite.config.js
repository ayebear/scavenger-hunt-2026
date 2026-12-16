import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {execFileSync} from 'node:child_process'

function certificate(){
  const ips=Object.values(networkInterfaces()).flat().filter(a=>a.family==='IPv4')
  mkdirSync('.cert',{recursive:true})
  const key='.cert/key.pem',cert='.cert/cert.pem'
  const hosts='DNS:localhost,'+ips.map(a=>'IP:'+a.address).join(',')
  try{
    if(readFileSync('.cert/hosts','utf8')!==hosts)throw Error()
    execFileSync('openssl',['x509','-in',cert,'-checkend','86400'])
    readFileSync(key)
  }catch{
    execFileSync('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes','-days','30','-subj','/CN=localhost','-addext','subjectAltName='+hosts,'-keyout',key,'-out',cert])
    writeFileSync('.cert/hosts',hosts)
  }
  return {key:readFileSync(key),cert:readFileSync(cert)}
}
export default ({command})=>({
  base:'./',server:{https:command==='serve'?certificate():undefined,fs:{deny:['**/.cert/**','**/.env*','**/*.pem','**/.git/**']}}
})
