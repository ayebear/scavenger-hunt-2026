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
  // Keep the simulator's classic scripts usable when opening design.html from disk.
  plugins:[{
    name:'publish-simulator',
    apply:'build',
    generateBundle(){
      for(const fileName of ['design.html','src/design.css','src/rules.js','src/graph.js','src/art.js','src/design.js','src/sound.js']){
        this.emitFile({type:'asset',fileName,source:readFileSync(fileName)})
      }
    }
  }],
  base:'./',server:{https:command==='serve'?certificate():undefined,fs:{deny:['**/.cert/**','**/.env*','**/*.pem','**/.git/**']}}
})
