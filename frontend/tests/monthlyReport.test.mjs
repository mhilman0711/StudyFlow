import test from 'node:test'
import assert from 'node:assert/strict'
import { monthlyReport, completionDate, reportDate } from '../src/lib/monthlyReport.js'

test('deadline month boundaries and disjoint groups preserve totals', () => {
  const tasks = [
    { id:'1',title:'A',deadline:'2026-12-01',status:'completed' },
    { id:'2',title:'B',deadline:'2026-12-31',status:'active' },
    { id:'3',title:'C',deadline:'2026-12-14',status:'active' },
    { id:'4',title:'D',deadline:'2026-12-15',status:'active' },
    { id:'5',title:'E',deadline:'2026-11-30',status:'completed' },
    { id:'6',title:'F',deadline:'2027-01-01',status:'active' },
    { id:'7',title:'G',deadline:'2026-12-32',status:'active' },
  ]
  const r = monthlyReport(tasks,2026,12,new Date('2026-12-14T16:00Z'))
  assert.equal(r.total,4)
  assert.equal(r.completed,1)
  assert.equal(r.incomplete,3)
  assert.equal(r.overdue,1)
  assert.equal(r.groups.incomplete.length,2)
  assert.equal(r.groups.overdue[0].id,'3')
  assert.equal(r.filename,'StudyFlow_Laporan_Tugasan_Bulanan_December_2026.pdf')
})
test('empty months and valid leap days', () => {
  assert.equal(monthlyReport([],2026,12).total,0)
  const r=monthlyReport([{title:'A',deadline:'2028-02-29',status:'active'},{title:'B',deadline:'2026-02-29',status:'active'}],2028,2)
  assert.equal(r.total,1)
  assert.throws(()=>monthlyReport([],2026,13))
})
test('completion date keeps old unknown dates honest and resets on reopening', () => {
  const now=new Date('2026-12-20T10:00Z')
  assert.equal(completionDate({status:'completed'},{status:'active'},now),now.toISOString())
  assert.equal(completionDate({status:'completed'},{status:'completed'}),null)
  assert.equal(completionDate({status:'completed'},{status:'completed',completedAt:'2026-12-01'}),'2026-12-01')
  assert.equal(completionDate({status:'active'},{status:'completed'}),null)
  assert.equal(reportDate(null),'Tidak direkodkan')
  assert.equal(reportDate('2026-12-14T16:00:00Z'),'15 December 2026')
})
