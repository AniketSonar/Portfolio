import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { PGlite } from "@electric-sql/pglite"
import { readFileSync } from "node:fs"
import type { Stats } from "../lib/model"
const db = new PGlite()
const schema = readFileSync("supabase/setup.sql", "utf8")
async function scalar<T>(sql: string) {
  return (await db.query<{ v: T }>(sql)).rows[0].v
}
before(async () => {
  await db.exec(`
 create role anon; create role authenticated; create role service_role bypassrls;
 create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 `)
  await db.exec(schema)
  await db.exec(schema)
})
after(() => db.close())
test("all six application tables have RLS and one private storage bucket", async () => {
  assert.equal(
    await scalar("select count(*)::int v from pg_tables where schemaname='public' and rowsecurity"),
    6,
  )
  assert.equal(await scalar("select count(*)::int v from storage.buckets where not public"), 1)
})
test("neither anonymous nor ordinary authenticated clients can access the inbox, revisions or RPCs", async () => {
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role)
    try {
      await assert.rejects(db.exec("select * from public.contact_messages"), /permission denied/i)
      await assert.rejects(db.exec("select * from public.portfolio_revisions"), /permission denied/i)
      await assert.rejects(db.exec("select public.portfolio_stats(7)"), /permission denied/i)
      await assert.rejects(db.exec("select public.portfolio_publish('{}',0)"), /permission denied/i)
    } finally {
      await db.exec("reset role")
    }
  }
})
test("publishing checks the expected revision and keeps 20 versions", async () => {
  await db.exec("set role service_role")
  try {
    assert.equal(await scalar("select public.portfolio_publish('{}',0) v"), 1)
    assert.equal(await scalar("select public.portfolio_publish('{}',0) v"), -1)
    for (let i = 1; i < 22; i++)
      assert.equal(await scalar("select public.portfolio_publish('{}'," + i + ") v"), i + 1)
    assert.equal(await scalar("select count(*)::int v from public.portfolio_revisions"), 20)
    assert.equal(await scalar("select count(*)::int v from public.portfolio_audit"), 22)
  } finally {
    await db.exec("reset role")
  }
})
test("rate limiting persists across calls, scopes independently, then resets", async () => {
  const ok = (k: string) => scalar("select public.portfolio_allow('" + k + "',2,60) v")
  assert.equal(await ok("one"), true)
  assert.equal(await ok("one"), true)
  assert.equal(await ok("one"), false)
  assert.equal(await ok("two"), true)
  await db.exec("update public.portfolio_limits set expires_at=now()-interval '2 seconds'")
  assert.equal(await ok("one"), true)
})
test("IST reports count distinct visitors, page views and clicks without leaking fingerprints", async () => {
  await db.exec("set role service_role")
  try {
    const before = await scalar<Stats>("select public.portfolio_stats(7) v")
    assert.equal(before.series.length, 7)
    assert.equal(before.views, 0)
    await db.exec(`insert into public.analytics_events(visitor,event,path,target,referrer,country,city,device,os,browser)
 select visitor,event,'/',target,'Direct','IN','Pune','Desktop','Linux','Firefox'
 from (values ('hashed-one','view',''),('hashed-one','view',''),('hashed-two','view',''),('hashed-one','download',''),('hashed-two','project','rail'),('hashed-two','contact','')) v(visitor,event,target);`)
    const s = await scalar<Stats>("select public.portfolio_stats(7) v")
    assert.deepEqual([s.views, s.visitors, s.contacts, s.projects, s.downloads], [3, 2, 1, 1, 1])
    assert.equal(s.series.at(-1)?.views, 3)
    assert.equal(s.breakdowns.Devices[0].count, 3)
    assert.equal(s.breakdowns["Project opens"][0].label, "rail")
    assert.equal(s.recent.length, 6)
    assert.equal(JSON.stringify(s).includes("hashed-one"), false)
    assert.equal((await scalar<Stats>("select public.portfolio_stats(999) v")).series.length, 90)
  } finally {
    await db.exec("reset role")
  }
})
