import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()
scene.background = new THREE.Color('#05070d')

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(7, 5, 8)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.minDistance = 4
controls.maxDistance = 30

const count = 5000
const particlesGeometry = new THREE.BufferGeometry()
const positions = new Float32Array(count * 3)

for (let i = 0; i < count; i++) {
  const i3 = i * 3
  positions[i3] = (Math.random() - 0.5) * 10
  positions[i3 + 1] = 0
  positions[i3 + 2] = (Math.random() - 0.5) * 10
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

const particlesMaterial = new THREE.PointsMaterial({
  color: '#67e8f9',
  size: 0.055,
  sizeAttenuation: true,
})

const particles = new THREE.Points(particlesGeometry, particlesMaterial)
scene.add(particles)

const grid = new THREE.GridHelper(10, 20, '#334155', '#1e293b')
grid.position.y = -0.6
scene.add(grid)

const axesHelper = new THREE.AxesHelper(5.5)
scene.add(axesHelper)

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

const clock = new THREE.Clock()

const tick = () => {
  const elapsedTime = clock.getElapsedTime()

  for (let i = 0; i < count; i++) {
    const i3 = i * 3
    const x = particlesGeometry.attributes.position.array[i3]
    particlesGeometry.attributes.position.array[i3 + 1]
      = Math.sin(elapsedTime + x) * 0.5
  }

  particlesGeometry.attributes.position.needsUpdate = true

  controls.update()
  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}

tick()
