import { useEffect, useRef, useState } from 'react'

export function useStudyPwa() {
  const [offlineReady,setOfflineReady] = useState(false)
  const [needsRefresh,setNeedsRefresh] = useState(false)
  const [applying,setApplying] = useState(false)
  const [updateError,setUpdateError] = useState(false)
  const registration = useRef<ServiceWorkerRegistration>(null)
  const requested = useRef(false)
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const workers = navigator.serviceWorker
    const hadController = Boolean(workers.controller)
    let disposed = false
    let installing: ServiceWorker | null = null
    const checkWaiting = () => {
      if (registration.current?.waiting) setNeedsRefresh(true)
    }
    const followInstall = () => {
      installing?.removeEventListener('statechange',checkWaiting)
      installing = registration.current?.installing ?? null
      installing?.addEventListener('statechange',checkWaiting)
      checkWaiting()
    }
    const onController = () => {
      if (requested.current) {
        clearTimeout(timeout.current)
        window.location.reload()
      } else if (!hadController) {
        setOfflineReady(true)
      } else {
        setNeedsRefresh(true)
      }
    }
    const checkForUpdate = () => {
      if (document.visibilityState === 'visible' && navigator.onLine)
        void registration.current?.update().catch(() => undefined)
    }

    workers.addEventListener('controllerchange',onController)
    window.addEventListener('online',checkForUpdate)
    document.addEventListener('visibilitychange',checkForUpdate)
    void workers.register('/sw.js',{ updateViaCache:'none' }).then(worker => {
      if (disposed) return
      registration.current = worker
      worker.addEventListener('updatefound',followInstall)
      followInstall()
    }).catch(() => undefined)
    return () => {
      disposed = true
      clearTimeout(timeout.current)
      installing?.removeEventListener('statechange',checkWaiting)
      registration.current?.removeEventListener('updatefound',followInstall)
      workers.removeEventListener('controllerchange',onController)
      window.removeEventListener('online',checkForUpdate)
      document.removeEventListener('visibilitychange',checkForUpdate)
    }
  },[])

  function applyUpdate() {
    if (requested.current) return
    const waiting = registration.current?.waiting
    if (!waiting) { window.location.reload(); return }
    requested.current = true
    setApplying(true)
    setUpdateError(false)
    timeout.current = setTimeout(() => {
      requested.current = false
      setApplying(false)
      setUpdateError(true)
    },10000)
    waiting.postMessage({ type:'SKIP_WAITING' })
  }
  return { needsRefresh, offlineReady, setOfflineReady, applyUpdate, applying, updateError }
}
