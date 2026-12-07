import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import GUI from 'lil-gui'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()
scene.background = new THREE.Color('#111827')

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(5.5, 3.4, 7)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.1
renderer.outputColorSpace = THREE.SRGBColorSpace

const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 1, 0)
controls.enableDamping = true

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: '#273449', roughness: 0.85 }),
)
floor.rotation.x = -Math.PI * 0.5
floor.receiveShadow = true
scene.add(floor)

const directionalLight = new THREE.DirectionalLight('#ffffff', 2)
directionalLight.position.set(3, 5, 4)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.set(2048, 2048)
scene.add(directionalLight)

let flightHelmet = null
let hdrTexture = null
const materials = new Set()

new GLTFLoader().load('./assets/FlightHelmet/glTF/FlightHelmet.gltf', (gltf) => {
  flightHelmet = gltf.scene
  flightHelmet.scale.setScalar(5)
  flightHelmet.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true
      object.receiveShadow = true
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material)
      }
    }
  })

  const bounds = new THREE.Box3().setFromObject(flightHelmet)
  flightHelmet.position.y = -bounds.min.y
  scene.add(flightHelmet)
  controls.target.set(0, 2, 0)
  updateStatus()
})

const pmremGenerator = new THREE.PMREMGenerator(renderer)
pmremGenerator.compileEquirectangularShader()

new RGBELoader().load('./assets/studio_small_09_1k.hdr', (texture) => {
  hdrTexture = texture
  hdrTexture.mapping = THREE.EquirectangularReflectionMapping

  const environmentTarget = pmremGenerator.fromEquirectangular(hdrTexture)
  scene.environment = environmentTarget.texture
  scene.environmentIntensity = 1.0
  scene.background = hdrTexture
  scene.backgroundBlurriness = 0
  scene.backgroundIntensity = 0.75

  pmremGenerator.dispose()
  updateStatus()
})

const parameters = {
  exposure: 1.1,
  environmentIntensity: 1.0,
  roughness: 0.24,
  metalness: 0.85,
  background: true,
}

const gui = new GUI({ title: '写实渲染参数', width: 275 })
gui.add(parameters, 'exposure').name('曝光').min(0.1).max(3).step(0.01).onChange((value) => {
  renderer.toneMappingExposure = value
})
gui.add(parameters, 'environmentIntensity').name('环境强度').min(0).max(3).step(0.01).onChange((value) => {
  scene.environmentIntensity = value
})
gui.add(parameters, 'roughness').name('粗糙度').min(0).max(1).step(0.01).onChange((value) => {
  for (const material of materials) material.roughness = value
})
gui.add(parameters, 'metalness').name('金属度').min(0).max(1).step(0.01).onChange((value) => {
  for (const material of materials) material.metalness = value
})
gui.add(parameters, 'background').name('显示 HDRI 背景').onChange((value) => {
  scene.background = value ? hdrTexture : new THREE.Color('#111827')
})

function updateStatus() {
  const modelLoaded = Boolean(flightHelmet)
  const environmentLoaded = Boolean(hdrTexture)
  document.querySelector('#status').textContent = modelLoaded && environmentLoaded
    ? 'HDRI 环境照明已启用 · 右侧调整渲染参数'
    : `模型 ${modelLoaded ? '✓' : '加载中'} · HDRI ${environmentLoaded ? '✓' : '加载中'}`
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

function animate() {
  controls.update()
  renderer.render(scene, camera)
  requestAnimationFrame(animate)
}

animate()
