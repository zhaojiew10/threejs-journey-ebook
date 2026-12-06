import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import * as CANNON from 'cannon-es'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()
scene.background = new THREE.Color('#0b1018')

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(6, 4.5, 8)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true

const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 1, 0)
controls.enableDamping = true

scene.add(new THREE.HemisphereLight('#dbeafe', '#172033', 2))
const directionalLight = new THREE.DirectionalLight('#ffffff', 3)
directionalLight.position.set(3, 7, 4)
directionalLight.castShadow = true
scene.add(directionalLight)

const sphere = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 32, 32),
  new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.25, metalness: 0.1 }),
)
sphere.castShadow = true
scene.add(sphere)

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 12),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 }),
)
floor.rotation.x = -Math.PI * 0.5
floor.receiveShadow = true
scene.add(floor)

const grid = new THREE.GridHelper(12, 12, '#475569', '#334155')
grid.position.y = 0.005
scene.add(grid)

const world = new CANNON.World()
world.gravity.set(0, -9.82, 0)

const defaultMaterial = new CANNON.Material('default')
const defaultContactMaterial = new CANNON.ContactMaterial(
  defaultMaterial,
  defaultMaterial,
  { friction: 0.1, restitution: 0.7 },
)
world.addContactMaterial(defaultContactMaterial)
world.defaultContactMaterial = defaultContactMaterial

const sphereBody = new CANNON.Body({
  mass: 1,
  position: new CANNON.Vec3(0, 4, -1.5),
  shape: new CANNON.Sphere(0.5),
  material: defaultMaterial,
})
world.addBody(sphereBody)

const floorBody = new CANNON.Body({ mass: 0, material: defaultMaterial })
floorBody.addShape(new CANNON.Plane())
floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(-1, 0, 0), Math.PI * 0.5)
world.addBody(floorBody)

const boxStates = []

function createBox(x, color, syncRotation) {
  const size = 0.9
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(size, size, size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.45 }),
  )
  mesh.castShadow = true
  scene.add(mesh)

  const body = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(x, 3, 1.3),
    shape: new CANNON.Box(new CANNON.Vec3(size * 0.5, size * 0.5, size * 0.5)),
    material: defaultMaterial,
  })
  world.addBody(body)

  const initialPosition = body.position.clone()
  const initialQuaternion = new CANNON.Quaternion()
  initialQuaternion.setFromEuler(0.45, 0.2, 0.35)
  const state = { mesh, body, syncRotation, initialPosition, initialQuaternion }
  boxStates.push(state)
  return state
}

createBox(-1.4, '#34d399', true)
createBox(1.4, '#fb923c', false)

let running = false
let stepCount = 0
let collisionCount = 0
const toggleButton = document.querySelector('#toggle')
const status = document.querySelector('#status')

function updateInterface() {
  document.querySelector('#body-y').textContent = sphereBody.position.y.toFixed(3)
  document.querySelector('#mesh-y').textContent = sphere.position.y.toFixed(3)
  document.querySelector('#step-count').textContent = stepCount.toString()
  document.querySelector('#collision-count').textContent = collisionCount.toString()
}

function handleCollision() {
  collisionCount++
  status.textContent = '检测到碰撞：比较两个箱体接触地面后的视觉姿态'
}

sphereBody.addEventListener('collide', handleCollision)
for (const state of boxStates) state.body.addEventListener('collide', handleCollision)

function resetSimulation() {
  sphereBody.position.set(0, 4, -1.5)
  sphereBody.velocity.set(0, 0, 0)
  sphereBody.angularVelocity.set(0, 0, 0)
  sphereBody.force.set(0, 0, 0)
  sphereBody.torque.set(0, 0, 0)
  sphereBody.wakeUp()
  sphere.position.copy(sphereBody.position)

  for (const state of boxStates) {
    const { mesh, body, initialPosition, initialQuaternion } = state
    body.position.copy(initialPosition)
    body.quaternion.copy(initialQuaternion)
    body.velocity.set(0, 0, 0)
    body.angularVelocity.set(0.8, 0.4, 0.5)
    body.force.set(0, 0, 0)
    body.torque.set(0, 0, 0)
    body.wakeUp()

    mesh.position.copy(body.position)
    mesh.quaternion.copy(body.quaternion)
  }

  stepCount = 0
  collisionCount = 0
  status.textContent = running
    ? '物理世界运行中'
    : '点击开始，观察碰撞、弹跳与旋转同步'
  updateInterface()
}

toggleButton.addEventListener('click', () => {
  running = !running
  toggleButton.textContent = running ? '暂停模拟' : '继续模拟'
  status.textContent = running ? '物理世界运行中' : '模拟已暂停'
})
document.querySelector('#reset').addEventListener('click', resetSimulation)

document.querySelector('#apply-force').addEventListener('click', () => {
  if (!running) {
    running = true
    toggleButton.textContent = '暂停模拟'
  }

  sphereBody.wakeUp()
  sphereBody.applyForce(
    new CANNON.Vec3(150, 100, 0),
    sphereBody.position,
  )
  status.textContent = '已对球体施加作用力：X = 150，Y = 100，Z = 0'
})

document.querySelector('#restitution').addEventListener('input', (event) => {
  const value = Number(event.target.value)
  defaultContactMaterial.restitution = value
  document.querySelector('#restitution-value').textContent = value.toFixed(2)
})

document.querySelector('#friction').addEventListener('input', (event) => {
  const value = Number(event.target.value)
  defaultContactMaterial.friction = value
  document.querySelector('#friction-value').textContent = value.toFixed(2)
})

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

const clock = new THREE.Clock()
let oldElapsedTime = 0

function tick() {
  const elapsedTime = clock.getElapsedTime()
  const deltaTime = elapsedTime - oldElapsedTime
  oldElapsedTime = elapsedTime

  if (running) {
    world.step(1 / 60, deltaTime, 3)
    stepCount++

    sphere.position.copy(sphereBody.position)

    for (const state of boxStates) {
      state.mesh.position.copy(state.body.position)
      if (state.syncRotation) {
        state.mesh.quaternion.copy(state.body.quaternion)
      }
    }
  }

  updateInterface()
  controls.update()
  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}

resetSimulation()

if (new URLSearchParams(window.location.search).get('autostart') === '1') {
  running = true
  toggleButton.textContent = '暂停模拟'
  status.textContent = '物理世界运行中'
}

tick()
document.documentElement.dataset.rendered = 'true'
