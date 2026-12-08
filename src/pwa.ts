import { useEffect, useRef, useState } from 'react'

type Release = { id:string; commit:string; builtAt:string; contentVersion:string }
declare const __STUDY_RELEASE__: Release
export const runningRelease = __STUDY_RELEASE__
function parseRelease(payload:unknown):Release {
  if(!payload || typeof payload!=='object')throw Error('version')
  const record=payload as Record<string,unknown>
  if(typeof record.id!=='string'||typeof record.commit!=='string'||typeof record.builtAt!=='string'||
      !Number.isFinite(Date.parse(record.builtAt))||typeof record.contentVersion!=='string')throw Error('version')
  return {id:record.id,commit:record.commit,builtAt:record.builtAt,contentVersion:record.contentVersion}
}
const lastCheckKey='mechanical-pwa-last-check'
function priorCheck() {
  try {
    const saved=JSON.parse(localStorage.getItem(lastCheckKey)??'null')
    return saved && Number.isFinite(saved.at) ? {at:saved.at as number,latest:parseRelease(saved.latest)}:undefined
  }catch{return undefined}
}
export function useStudyPwa() {
  const [offlineReady,setOfflineReady]=useState(false)
  const [ready,setReady]=useState(false)
  const [deferred,setDeferred]=useState(false)
  const [previous]=useState(priorCheck)
  const [latest,setLatest]=useState<Release|undefined>(previous?.latest)
  const [lastChecked,setLastChecked]=useState<number|undefined>(previous?.at)
  const [checkError,setCheckError]=useState(false)
  const [checking,setChecking]=useState(false)
  const [applying,setApplying]=useState(false)
  const [updateError,setUpdateError]=useState(false)
  const registration=useRef<ServiceWorkerRegistration>(null)
  const requested=useRef(false)
  const changedController=useRef(false)
  const busyCheck=useRef(false)
  const timeout=useRef<ReturnType<typeof setTimeout>>(undefined)
  const checkRef=useRef<(manual:boolean)=>void>(()=>undefined)

  useEffect(()=>{
    if(!import.meta.env.PROD||!('serviceWorker' in navigator))return
    const container=navigator.serviceWorker
    let controller=container.controller
    let disposed=false
    let installing:ServiceWorker|null=null
    const checkWaiting=()=>{
      if(disposed)return
      if(registration.current?.waiting)setReady(true)
      if(installing?.state==='redundant'&&!registration.current?.waiting)setCheckError(true)
    }
    const followInstall=()=>{
      installing?.removeEventListener('statechange',checkWaiting)
      installing=registration.current?.installing??null
      installing?.addEventListener('statechange',checkWaiting)
      checkWaiting()
    }
    const onController=()=>{
      const next=container.controller
      if(!next||next===controller)return
      const initial=!controller
      controller=next
      if(requested.current){
        clearTimeout(timeout.current)
        window.location.reload()
      }else if(initial){setOfflineReady(true)}
      else {changedController.current=true;setReady(true)}
    }
    const check=async(manual=false)=>{
      if(manual)setDeferred(false)
      if(disposed||busyCheck.current)return
      if(!navigator.onLine){if(manual){setCheckError(true);setLastChecked(Date.now())}return}
      busyCheck.current=true
      setChecking(true)
      setCheckError(false)
      const signal=new AbortController()
      const checkTimeout=setTimeout(()=>signal.abort(),10000)
      const refresh=registration.current?.update()
      const [metadata,worker]=await Promise.allSettled([
        fetch('/version.json',{cache:'no-store',signal:signal.signal}).then(async result=>{
          if(!result.ok)throw Error('version unavailable')
          return parseRelease(await result.json())
        }),refresh,
      ])
      clearTimeout(checkTimeout)
      busyCheck.current=false
      if(disposed)return
      setChecking(false)
      const at=Date.now()
      setLastChecked(at)
      if(metadata.status==='fulfilled'){
        setLatest(metadata.value)
        try{localStorage.setItem(lastCheckKey,JSON.stringify({latest:metadata.value,at}))}catch{/* optional display history */}
      }
      if(metadata.status==='rejected'||worker.status==='rejected')setCheckError(true)
      checkWaiting()
    }
    checkRef.current=check
    const wake=()=>{if(document.visibilityState==='visible')void check()}
    container.addEventListener('controllerchange',onController)
    window.addEventListener('online',wake)
    window.addEventListener('pageshow',wake)
    window.addEventListener('focus',wake)
    document.addEventListener('visibilitychange',wake)
    void container.register('/sw.js',{updateViaCache:'none'}).then(worker=>{
      if(disposed)return
      registration.current=worker
      worker.addEventListener('updatefound',followInstall)
      followInstall()
      void check()
    }).catch(()=>{
      if(!disposed){setCheckError(true);void check()}
    })
    return ()=>{
      disposed=true
      clearTimeout(timeout.current)
      installing?.removeEventListener('statechange',checkWaiting)
      registration.current?.removeEventListener('updatefound',followInstall)
      container.removeEventListener('controllerchange',onController)
      window.removeEventListener('online',wake)
      window.removeEventListener('pageshow',wake)
      window.removeEventListener('focus',wake)
      document.removeEventListener('visibilitychange',wake)
    }
  },[])

  async function applyUpdate(save:()=>Promise<void>){
    if(requested.current)return
    requested.current=true
    setApplying(true)
    setUpdateError(false)
    try {
      await save()
      const waiting=registration.current?.waiting
      if(changedController.current&&!waiting){window.location.reload();return}
      if(!waiting)throw Error('worker is not ready')
      timeout.current=setTimeout(()=>{
        requested.current=false
        setApplying(false)
        setUpdateError(true)
      },10000)
      waiting.postMessage({type:'SKIP_WAITING'})
    }catch{
      clearTimeout(timeout.current)
      requested.current=false
      setApplying(false)
      setUpdateError(true)
    }
  }
  return {needsRefresh:ready&&!deferred,ready,offlineReady,setOfflineReady,applyUpdate,applying,updateError,
    checking,latest,lastChecked,checkError,checkForUpdate:()=>checkRef.current(true),defer:()=>setDeferred(true)}
}
