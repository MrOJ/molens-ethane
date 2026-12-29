import { readFileSync as read, writeFileSync, unlinkSync } from 'node:fs'
const page = 'dist/index.html',
  html = read(page, 'utf8')
const moduleTag = /<script type="module"[^>]*src="\.\/(assets\/[\w.-]+\.js)"[^>]*><\/script>/
const [, src] = html.match(moduleTag)
const script = read('dist/' + src, 'utf8').replaceAll('</script', '<\\/script')
const notice = read('node_modules/three/LICENSE', 'utf8')
const out = html.replace(
  moduleTag,
  () => '<script type="module">/*\n' + notice + '\n*/\n' + script + '</script>',
)
if (out.includes('./assets/')) throw Error('External asset')
writeFileSync(page, out)
unlinkSync('dist/' + src)
console.log('Offline HTML', Buffer.byteLength(out), 'bytes')
