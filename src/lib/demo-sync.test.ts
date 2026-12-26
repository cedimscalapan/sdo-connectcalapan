import { describe, expect, it } from 'vitest';
import { seed } from './seed';
import { diffState, overlay, type Operation } from './demo-sync';
import { recordScan, surveyGate, publicTrack, setPartnerPublic, slotsFor } from './actions';
const now = new Date('2026-12-28T08:00:00');
const ctx={now:now.getTime(),actor:'Demo tester',token:'TEST-TEST-TEST'};
describe('Shared offline demo',()=>{
 it('replays queued edits without losing unrelated remote changes',()=>{
  const base=seed(now);const changed=structuredClone(base);
  const office=changed.offices[0];if(!office)throw new Error('Seed office missing');office.head='Offline edit';
  const changes=diffState(base,changed);
  const remote=structuredClone(base);const other=remote.offices[1];if(!other)throw new Error('Seed office missing');other.head='Remote edit';
  const op:Operation={id:'test',changes,counters:{seq:changed.seq,apptSeq:changed.apptSeq,docSeq:changed.docSeq}};
  const merged=overlay(remote,[op]);
  expect(merged.offices[0]?.head).toBe('Offline edit');expect(merged.offices[1]?.head).toBe('Remote edit');
 });
 it('replays inserts only once',()=>{
  const base=seed(now);const changed=structuredClone(base);changed.holidays.push({date:'2027-02-01',name:'Test closure'});
  const op:Operation={id:'test',changes:diffState(base,changed),counters:base};
  expect(overlay(base,[op,op]).holidays.filter(h=>h.date==='2027-02-01')).toHaveLength(1);
 });
 it('records a scan without changing document status',()=>{
  const state=seed(now);const doc=state.documents[0];if(!doc)throw new Error('Missing seed');
  const result=recordScan(state,doc.token,ctx);expect(result.state.documents[0]?.status).toBe(doc.status);expect(result.result?.kind).toBe('document');
 });
 it('blocks surveys before completion',()=>{
  const state=seed(now);const visit=state.visits[0];if(!visit)throw new Error('Missing seed');visit.status='checked_in';expect(surveyGate(state,visit.token).gate).toBe('not_complete');
 });
 it('excludes document content from public tracking',()=>{
  const state=seed(now);const doc=state.documents[0];if(!doc)throw new Error('Missing seed');expect(Object.keys(publicTrack(state,doc.tracking)??{}).sort()).toEqual(['office','status','tracking','updatedAt']);
 });
 it('keeps unapproved partners private',()=>{
  const state=seed(now);const partner=state.partners[0];if(!partner)throw new Error('Missing seed');partner.approved=false;expect(setPartnerPublic(state,partner.id,true,ctx).result).toBe(false);
 });
 it('offers no slots on a blackout date',()=>{
  const state=seed(now);state.holidays.push({date:'2026-12-28',name:'Closure'});expect(slotsFor(state,'records','2026-12-28',ctx.now)).toEqual([]);
 });
});
