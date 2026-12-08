import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

function files(dir: string): string[] {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=dir+'/'+entry.name
    return entry.isDirectory()?files(path):entry.isFile()&&!path.endsWith('.test.ts')?[path]:[]
  })
}
const revision=()=>{
  if(process.env.WORKERS_CI_COMMIT_SHA)return process.env.WORKERS_CI_COMMIT_SHA
  try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}
  catch{return 'local'}
}
export function buildVersion():Plugin {
  const builtAt=new Date().toISOString()
  const commit=revision()
  const hash=createHash('sha256')
  const content=['src/content.ts','src/topics.ts','src/exam-rules.json','src/learning/bank.ts',
    'src/learning/diversity-bank.ts',...files('src/units')].sort()
  for(const path of content)hash.update(path+'\0').update(readFileSync(path)).update('\0')
  const info={id:commit.slice(0,12)+'-'+builtAt,commit,builtAt,contentVersion:hash.digest('hex').slice(0,12)}
  return {
    name:'study-build-version',
    config:()=>({define:{__STUDY_RELEASE__:JSON.stringify(info)}}),
    generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify(info)+'\n'})},
  }
}
