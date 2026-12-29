import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ids, pairs, type Points } from './geometry'
const vertex = `
varying vec3 n;
void main(){
 n=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment = `
varying vec3 n;
uniform float type;
uniform float selection;
void main(){
 vec3 N=normalize(n);
 vec3 L=normalize(vec3(-.5,.84,.62));
 vec3 H=normalize(L+vec3(0.,0.,1.));
 float key=dot(N,L)*.5+.5;
 float edge=pow(1.-max(N.z,0.),2.4);
 vec3 steel=vec3(.12,.21,.35)+vec3(.73,.80,.88)*pow(key,3.);
 vec3 graphite=vec3(.048,.091,.166)+vec3(.25,.325,.42)*pow(key,3.5);
 vec3 pearl=mix(vec3(.32,.46,.67),vec3(1.06,1.075,1.1),smoothstep(.13,.94,key));
 vec3 color=type<.5?graphite:(type<1.5?pearl:steel);
 float s=max(dot(N,H),0.);
 color+=vec3(.76,.93,1.)*(.19*pow(s,14.)+.42*pow(s,88.));
 float rim=pow(max(dot(N,normalize(vec3(1.,.34,.22))),0.),8.);
 color+=vec3(.17,.46,.68)*rim;
 color+=vec3(.28,.52,.75)*edge;
 color+=vec3(.1,.21,.35)*pow(max(dot(N,normalize(vec3(-.57,-.8,.24))),0.),18.);
 color=mix(color,vec3(.17,.92,1.),selection*(.24+.76*smoothstep(.15,.85,edge)));
 gl_FragColor=vec4(color,1.);
}`
function finish(type: number) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { type: { value: type }, selection: { value: 0 } },
  })
}
export function createScene(
  canvas: HTMLCanvasElement,
  pick: (id: string) => void,
  onManual: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 80)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.62
  controls.maxZoom = 2.75
  controls.rotateSpeed = 0.72
  const sphere = new T.SphereGeometry(1, 56, 40)
  const cylinder = new T.CylinderGeometry(1, 1, 1, 36)
  const atoms = ids.map((id) => {
    const node = new T.Mesh(sphere, finish(id.startsWith('C') ? 0 : 1))
    node.name = id
    scene.add(node)
    return node
  })
  const bonds = pairs.map(() => {
    const b = new T.Mesh(cylinder, finish(2))
    scene.add(b)
    return b
  })
  const y = new T.Vector3(0, 1, 0)
  const halo = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0x5aeaff, side: T.BackSide }))
  scene.add(halo)
  const tags = document.getElementById('tags')!
  const labels = ids.map((id) => {
    const e = document.createElement('button')
    e.textContent = id
    e.onclick = () => pick(id)
    tags.append(e)
    return e
  })
  let numbered = false,
    marked = '',
    width = 1,
    height = 1,
    dirty = true,
    large = false
  const pos = (id: string) => atoms[ids.indexOf(id)].position
  function populate(points: Points, fill: boolean, selected: string, numbers: boolean) {
    large = fill
    marked = selected
    numbered = numbers
    for (const a of atoms) {
      const carbon = a.name.startsWith('C')
      a.position.fromArray(points[a.name])
      a.scale.setScalar(carbon ? (fill ? 0.905 : 0.493) : fill ? 0.64 : 0.317)
      a.material.uniforms.selection.value = +(selected === a.name)
      if (selected === a.name) {
        halo.position.copy(a.position)
        halo.scale.setScalar(a.scale.x + 0.026)
      }
    }
    halo.visible = !!selected
    pairs.forEach(([a, b], i) => {
      const bond = bonds[i],
        direction = pos(b).clone().sub(pos(a))
      bond.position.copy(pos(a)).lerp(pos(b), 0.5)
      bond.scale.set(i ? 0.107 : 0.137, direction.length(), i ? 0.107 : 0.137)
      bond.quaternion.setFromUnitVectors(y, direction.normalize())
      bond.visible = !fill
    })
    tags.hidden = !numbered
    updateFrustum()
    dirty = true
  }
  const look = new T.Vector3(5, 2.65, 3.5)
  function view(name: string, rev: boolean) {
    controls.autoRotate = false
    camera.position
      .copy(
        name === 'axial'
          ? new T.Vector3(0, 0, rev ? -1 : 1)
          : name === 'side'
            ? new T.Vector3(1, 0, 0)
            : look,
      )
      .setLength(9)
    camera.zoom = 1
    camera.updateProjectionMatrix()
    controls.update()
    dirty = true
  }
  function updateFrustum() {
    const ratio = width / height,
      half = Math.max(1.85, 1.95 / ratio) * (large ? 1.17 : 1)
    Object.assign(camera, { left: -half * ratio, right: half * ratio, top: half, bottom: -half })
    camera.updateProjectionMatrix()
  }
  function resize() {
    width = canvas.clientWidth || 1
    height = canvas.clientHeight || 1
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.sqrt(1750000 / width / height)))
    renderer.setSize(width, height, false)
    updateFrustum()
    dirty = true
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  controls.addEventListener('change', () => (dirty = true))
  controls.addEventListener('start', () => {
    if (controls.autoRotate) onManual()
    controls.autoRotate = false
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons && down && Math.hypot(down.x - e.clientX, down.y - e.clientY) > 5) onManual()
  })
  const ray = new T.Raycaster()
  let down: { x: number; y: number; id: number } | undefined
  canvas.addEventListener('pointerdown', (e) => {
    down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined
  })
  canvas.addEventListener('pointercancel', () => (down = undefined))
  canvas.addEventListener('pointerup', (e) => {
    const start = down
    down = undefined
    if (!start || start.id !== e.pointerId || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 5)
      return
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - r.left)) / width - 1, 1 - (2 * (e.clientY - r.top)) / height),
      camera,
    )
    pick(ray.intersectObjects(atoms, false)[0]?.object.name || '')
  })
  function screen(a: (typeof atoms)[number]) {
    const p = a.position.clone().project(camera)
    return [((p.x + 1) * width) / 2, ((1 - p.y) * height) / 2, p.z]
  }
  function labelPass() {
    const used: number[][] = []
    atoms
      .map((a, i) => ({ i, p: screen(a) }))
      .sort((a, b) => a.p[2] - b.p[2])
      .forEach(({ i, p: [x, y] }) => {
        const el = labels[i]
        for (
          let n = 0;
          n < 10 && used.some(([a, b]) => Math.abs(x - a) < 38 && Math.abs(y - b) < 29);
          n++
        ) {
          const angle = n * 2.4
          x += Math.cos(angle) * 41
          y += Math.sin(angle) * 32
        }
        used.push([x, y])
        el.style.left = x + 'px'
        el.style.top = y + 'px'
        el.classList.toggle('marked', marked === ids[i])
      })
  }
  const frames: number[] = []
  function draw(time: number, dt: number, spin: boolean) {
    controls.autoRotate = spin
    if (spin) controls.update(dt)
    if (!dirty) return
    renderer.render(scene, camera)
    if (numbered) labelPass()
    frames.push(time)
    if (frames.length > 360) frames.shift()
    dirty = false
  }
  return {
    populate,
    view,
    draw,
    info: () => ({
      eye: camera.position.toArray(),
      zoom: camera.zoom,
      frames: [...frames],
      triangles: renderer.info.render.triangles,
      screen: Object.fromEntries(atoms.map((a) => [a.name, screen(a)])),
      xyz: Object.fromEntries(atoms.map((a) => [a.name, a.position.toArray()])),
    }),
  }
}
