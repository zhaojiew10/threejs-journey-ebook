import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()
scene.background = new THREE.Color('#05070d')

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(12, 9, 16)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.minDistance = 7
controls.maxDistance = 35

const count = 5000

function createParticlesGeometry() {
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)

  for (let i = 0; i < count * 3; i++) {
    positions[i] = (Math.random() - 0.5) * 10
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geometry
}

const particlesMaterial = new THREE.PointsMaterial({
  color: '#a5e7ff',
  size: 0.055,
  sizeAttenuation: true,
})

const particles = new THREE.Points(createParticlesGeometry(), particlesMaterial)
scene.add(particles)

const bounds = new THREE.Box3(
  new THREE.Vector3(-5, -5, -5),
  new THREE.Vector3(5, 5, 5),
)
const boundsHelper = new THREE.Box3Helper(bounds, '#27445a')
boundsHelper.material.transparent = true
boundsHelper.material.opacity = 0.45
scene.add(boundsHelper)

// 红色为 X 轴，绿色为 Y 轴，蓝色为 Z 轴
const axesHelper = new THREE.AxesHelper(6)
scene.add(axesHelper)

document.querySelector('#regenerate').addEventListener('click', () => {
  particles.geometry.dispose()
  particles.geometry = createParticlesGeometry()
})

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
document.documentElement.dataset.rendered = 'true'
