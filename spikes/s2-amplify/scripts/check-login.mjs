import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'
const password = process.env.CHECK_LOGIN_PASSWORD
if (!password) throw new Error('CHECK_LOGIN_PASSWORD not set')
async function user(tag) {
  const backend = createClientFromEnv()
  const email = `check-${tag}-${Date.now()}@example.com`
  console.log('test user:', email)
  for (const r of [await backend.auth.signUp.email({ email, password, name: tag }), await backend.auth.signIn.email({ email, password })])
    if (r.error) throw new Error(r.error.message)
  return backend
}
const a = await user('a'), b = await user('b')
const ins = await a.from('spike_note').insert({ body: 'only a sees this' }).select()
if (ins.error) throw new Error(`${ins.error.code} ${ins.error.message}`)
try {
  const own = (await a.from('spike_note').select('body')).data?.length
  const other = (await b.from('spike_note').select('body')).data?.length
  const anon = (await createClientFromEnv().from('spike_note').select('body')).data?.length ?? 0
  const bInsertAsA = await b.from('spike_note').insert({ body: 'b writes', owner_id: 'someone-else' })
  const ok = own === 1 && other === 0 && anon === 0 && !!bInsertAsA.error
  console.log({ own, other, anon, bInsertAsOtherOwnerBlocked: !!bInsertAsA.error, bInsertError: bInsertAsA.error?.code }, ok ? 'OK' : 'FAIL')
  process.exitCode = ok ? 0 : 1
} finally {
  console.log('cleanup: the test row is left for the user delete; spike_note has no delete policy')
}
