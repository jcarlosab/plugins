const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const script = fs.readFileSync(path.join(__dirname, '../popup.js'), 'utf8')

function setup(fetch, pageRequest) {
  const elements = new Map()
  const $ = id => {
    if (!elements.has(id)) elements.set(id, {})
    return elements.get(id)
  }
  let fallbackCalls = 0
  let nextUrl = 0
  const revoked = []
  const ctx = vm.createContext({
    document: { getElementById: $, querySelector: $ },
    chrome: { runtime: { getManifest: () => ({ version: 'test' }) },
      scripting: { executeScript: async () => { fallbackCalls++; return [{ result: await pageRequest() }] } } },
    fetch, AbortSignal,
    URL: { createObjectURL: () => 'blob:test/' + ++nextUrl, revokeObjectURL: url => revoked.push(url) },
    IntersectionObserver: class { constructor(cb) { this.cb = cb } }
  })
  vm.runInContext(script, ctx, { filename: 'popup.js' })
  ctx.img = {
    dataset: { page: '0' },
    alt: '',
    parentElement: { setAttribute(key, value) { this[key] = value } },
    removeAttribute(key) { delete this[key] },
    async decode() {}
  }
  return {
    ctx, img: ctx.img, revoked, fallbackCalls: () => fallbackCalls,
    run: code => vm.runInContext(code, ctx),
    preview: () => vm.runInContext("urls=['https://images.example/page.webp']; queue.push(img); drain()", ctx)
  }
}

async function main() {
  const ok = setup(async () => new Response(new Blob(['test'], { type: 'image/webp' })))
  await ok.preview()
  assert.equal(ok.img.alt, '')
  assert.equal(ok.img.src, 'blob:test/1')
  assert.deepEqual(ok.revoked, ['blob:test/1'])
  assert.equal(ok.fallbackCalls(), 0)

  for (const status of [401, 403, 429]) {
    const blocked = setup(async () => new Response('Not available', { status }))
    await blocked.preview()
    assert.equal(blocked.img.alt, 'Sin vista previa')
    assert.match(blocked.img.parentElement['aria-label'], new RegExp('Página 1: .*' + status))
    assert.equal(blocked.fallbackCalls(), 0, 'must stop on explicit denial')
    assert.equal(blocked.img.src, undefined)
  }

  const fallback = setup(async () => { throw TypeError('Network error') }, async () => ({status:403}))
  await fallback.preview()
  assert.match(fallback.img.parentElement.title, /403/)
  assert.equal(fallback.fallbackCalls(), 1)

  const invalid = setup(async () => new Response('<html/>', { headers: {'content-type':'text/html'} }),
    async () => ({notImage:true}))
  await invalid.preview()
  assert.match(invalid.img.parentElement.title, /no devolvió una imagen/)
  assert.deepEqual(invalid.revoked, [])

  const decode = setup(async () => new Response(new Blob(['bad'], { type: 'image/webp' })))
  decode.img.decode = async () => { throw Error('EncodingError') }
  await decode.preview()
  assert.match(decode.img.parentElement.title, /formato de imagen/)
  assert.equal(decode.img.src, undefined)
  assert.deepEqual(decode.revoked, ['blob:test/1'])
  console.log('ImgToComic preview: success, explicit refusals, incorrect MIME and decode failures')
}

main().catch(error => { console.error(error); process.exitCode = 1 })
