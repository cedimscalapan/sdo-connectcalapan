import { useCallback, useEffect, useRef, useState } from 'react';
import { get, set } from 'idb-keyval';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { diffState, overlay, type LocalDemo, type Snapshot, type Operation } from './demo-sync';
import type { Ctx, Out } from './actions';
import type { State } from './types';

const CACHE='sdo-shared-demo-v1';
export function useDemoSync(){
 const [state,setState]=useState<State|null>(null);
 const [pending,setPending]=useState(0);
 const [online,setOnline]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [conflict,setConflict]=useState(false);
 const local=useRef<LocalDemo|null>(null);
 const view=useRef<State|null>(null);
 const active=useRef(false);
 const stopped=useRef(false);
 const blocked=useRef(false);
 const disk=useRef<Promise<void>>(Promise.resolve());
 const publish=useCallback(()=>{
  if(!local.current)return;
  view.current=overlay(local.current.snapshot.state,local.current.queue);
  setState(view.current);setPending(local.current.queue.length);
 },[]);
 const persist=useCallback(()=>{
  const copy=structuredClone(local.current);
  disk.current=disk.current.then(()=>set(CACHE,copy));
  return disk.current;
 },[]);
 const sync=useCallback(async()=>{
  if(active.current||stopped.current||blocked.current||!navigator.onLine)return;
  active.current=true;setBusy(true);
  try{
   await disk.current;
   const read=await supabase.rpc('demo_snapshot');
   if(read.error)throw read.error;
   const snapshot=read.data as unknown as Snapshot;
   if(!snapshot?.state)throw new Error('Shared records are not ready.');
   if(!local.current)local.current={snapshot,queue:[]};
   else local.current.snapshot=snapshot;
   publish();await persist();
   while(local.current.queue.length){
    const op=local.current.queue[0];if(!op)break;
    const result=await supabase.rpc('demo_commit',{operation_id:op.id,changes:op.changes as unknown as Json,counters:op.counters});
    if(result.error)throw result.error;
    const reply=result.data as {ok?:boolean;conflict?:string};
    if(!reply.ok){blocked.current=true;setConflict(true);setError('Another device changed a record you edited. Your pending changes are kept on this device. Review them before starting again.');break;}
    const refreshed=await supabase.rpc('demo_snapshot');
    if(refreshed.error)throw refreshed.error;
    local.current.snapshot=refreshed.data as unknown as Snapshot;
    local.current.queue.shift();publish();await persist();
   }
   if(!blocked.current)setError('');
  }catch{
   setError('Could not sync. Your saved pending changes will retry when you reconnect or tap Retry.');
  }finally{active.current=false;setBusy(false);}
 },[persist,publish]);
 useEffect(()=>{
  stopped.current=false;
  void (async()=>{
   try{const saved=await get<LocalDemo>(CACHE);if(saved){local.current=saved;publish();}}catch{setError('Device storage is unavailable. Do not make offline changes on this device.');blocked.current=true;}
   setOnline(navigator.onLine);await sync();
  })();
  const reconnect=()=>{setOnline(navigator.onLine);if(navigator.onLine)void sync();};
  const focus=()=>{void sync();};
  window.addEventListener('online',reconnect);window.addEventListener('offline',reconnect);window.addEventListener('focus',focus);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const channel=supabase.channel(`demo-sync-${crypto.randomUUID()}`).on('postgres_changes',{event:'UPDATE',schema:'public',table:'demo_sync_meta',filter:'id=eq.1'},()=>{
   clearTimeout(timer);timer=setTimeout(()=>void sync(),200);
  }).subscribe(status=>{if(status==='SUBSCRIBED')void sync();});
  return()=>{stopped.current=true;clearTimeout(timer);window.removeEventListener('online',reconnect);window.removeEventListener('offline',reconnect);window.removeEventListener('focus',focus);void supabase.removeChannel(channel);};
 },[publish,sync]);
 const run=useCallback(<R,>(fn:(s:State,ctx:Ctx)=>Out<R>,ctx:Ctx):R=>{
  if(!view.current||!local.current)throw new Error('Shared records are not ready.');
  if(blocked.current)throw new Error('Resolve the sync warning before making more changes.');
  // Independent devices must never allocate the same internal entity IDs.
  const current={...view.current,seq:Date.now()*1000+Math.floor(Math.random()*1000)};
  const out=fn(current,ctx);
  const changes=diffState(current,out.state);
  if(changes.length){
   const op:Operation={id:crypto.randomUUID(),changes,counters:{seq:out.state.seq,apptSeq:out.state.apptSeq,docSeq:out.state.docSeq}};
   local.current.queue.push(op);publish();
   void persist().then(()=>sync()).catch(()=>{blocked.current=true;setError('Could not save pending changes on this device. Keep this page open and free device storage.');});
  }
  return out.result;
 },[persist,publish,sync]);
 const discard=useCallback(async()=>{
  if(!local.current||!window.confirm('Discard ALL pending changes on this device and load the shared records?'))return;
  local.current.queue=[];blocked.current=false;setConflict(false);publish();await persist();await sync();
 },[persist,publish,sync]);
 return {state,run,pending,online,busy,error,conflict,retry:sync,discard};
}
