import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()
scene.background = new THREE.Color('#111827')
scene.fog = new THREE.Fog('#111827', 9, 20)

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(3.5, 2.4, 5.5)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true

const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 0.8, 0)
controls.enableDamping = true

scene.add(new THREE.HemisphereLight('#dbeafe', '#273449', 2))
const directionalLight = new THREE.DirectionalLight('#ffffff', 3)
directionalLight.position.set(3, 6, 4)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.set(2048, 2048)
scene.add(directionalLight)

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 }),
)
floor.rotation.x = -Math.PI * 0.5
floor.receiveShadow = true
scene.add(floor)

let mixer = null
let currentAction = null
let playing = true
let playbackSpeed = 1
const actions = new Map()
const clipInfo = document.querySelector('#clip-info')
const toggleButton = document.querySelector('#toggle')
const clipButtons = [...document.querySelectorAll('[data-clip]')]

function updateButtonState(name) {
  for (const button of clipButtons) {
    button.classList.toggle('active', button.dataset.clip === name)
  }
}

function playClip(name) {
  const nextAction = actions.get(name)
  if (!nextAction || nextAction === currentAction) return

  nextAction.reset()
  nextAction.setEffectiveTimeScale(1)
  nextAction.setEffectiveWeight(1)
  nextAction.play()

  if (currentAction) currentAction.crossFadeTo(nextAction, 0.35, false)
  currentAction = nextAction
  clipInfo.textContent = `当前动画：${name} · 共 ${actions.size} 段动画`
  updateButtonState(name)
}

for (const button of clipButtons) {
  button.addEventListener('click', () => playClip(button.dataset.clip))
}

toggleButton.addEventListener('click', () => {
  playing = !playing
  if (mixer) mixer.timeScale = playing ? playbackSpeed : 0
  toggleButton.textContent = playing ? '暂停动画' : '继续动画'
})

document.querySelector('#speed').addEventListener('input', (event) => {
  playbackSpeed = Number(event.target.value)
  document.querySelector('#speed-value').textContent = `${playbackSpeed.toFixed(1)}×`
  if (mixer && playing) mixer.timeScale = playbackSpeed
})

const loader = new GLTFLoader()
loader.load(
  './assets/Fox.glb',
  (gltf) => {
    const model = gltf.scene
    model.scale.setScalar(0.025)
    model.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    scene.add(model)

    mixer = new THREE.AnimationMixer(model)
    mixer.timeScale = playbackSpeed

    for (const clip of gltf.animations) {
      actions.set(clip.name, mixer.clipAction(clip))
    }

    clipInfo.textContent = `已加载 ${actions.size} 段动画`
    playClip(gltf.animations[0].name)
  },
  undefined,
  (error) => {
    console.error(error)
    clipInfo.textContent = '模型加载失败，请检查本地资源路径'
  },
)

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

const clock = new THREE.Clock()
function tick() {
  const deltaTime = clock.getDelta()
  if (mixer) mixer.update(deltaTime)

  controls.update()
  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}

tick()
