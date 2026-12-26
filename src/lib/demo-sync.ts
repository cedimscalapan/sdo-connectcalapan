import type { State } from './types';
export const TABLES = ['offices','people','appointments','visits','documents','surveys','tasks','partners','holidays','notifications','audit'] as const;
export type Table = typeof TABLES[number];
export interface Change { table: Table; id: string; before: unknown; after: unknown }
export interface Operation { id: string; changes: Change[]; counters: {seq:number; apptSeq:number; docSeq:number} }
export interface Snapshot { revision: number; state: State }
export interface LocalDemo { snapshot: Snapshot; queue: Operation[] }
const key = (row: unknown) => { const r=row as {id?:string;date?:string}; return r.id ?? r.date ?? ''; };
export function diffState(before: State, after: State): Change[] {
 const changes: Change[]=[];
 for(const table of TABLES){
  const a=new Map(before[table].map(row=>[key(row),row]));
  const b=new Map(after[table].map(row=>[key(row),row]));
  for(const id of new Set([...a.keys(),...b.keys()])){
   const old=a.get(id)??null, next=b.get(id)??null;
   if(JSON.stringify(old)!==JSON.stringify(next)) changes.push({table,id,before:old,after:next});
  }
 }
 return changes;
}
export function overlay(snapshot: State, queue: Operation[]): State {
 const next=structuredClone(snapshot);
 for(const op of queue){
  for(const change of op.changes){
   const rows=next[change.table] as unknown[];
   const at=rows.findIndex(row=>key(row)===change.id);
   if(change.after===null){if(at>=0)rows.splice(at,1);}
   else if(at>=0) rows[at]=change.after; else rows.push(change.after);
  }
  next.seq=Math.max(next.seq,op.counters.seq);
  next.apptSeq=Math.max(next.apptSeq,op.counters.apptSeq);
  next.docSeq=Math.max(next.docSeq,op.counters.docSeq);
 }
 return next;
}
