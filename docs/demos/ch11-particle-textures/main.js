import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()
scene.background = new THREE.Color('#05070d')

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(0, 4.5, 14)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.minDistance = 7
controls.maxDistance = 28

function createCircleTexture() {
  const textureCanvas = document.createElement('canvas')
  textureCanvas.width = 64
  textureCanvas.height = 64

  const context = textureCanvas.getContext('2d')
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.5, 'rgba(255,255,255,1)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')

  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(textureCanvas)
}

const count = 1400
const positions = new Float32Array(count * 3)
for (let i = 0; i < count * 3; i++) {
  positions[i] = (Math.random() - 0.5) * 3.6
}

const geometry = new THREE.BufferGeometry()
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

const squareMaterial = new THREE.PointsMaterial({
  color: '#a5e7ff',
  size: 0.14,
  sizeAttenuation: true,
})

const texturedMaterial = new THREE.PointsMaterial({
  color: '#a5e7ff',
  size: 0.14,
  sizeAttenuation: true,
  map: createCircleTexture(),
  transparent: true,
  alphaTest: 0.01,
  depthWrite: false,
})

const squareParticles = new THREE.Points(geometry, squareMaterial)
squareParticles.position.x = -3
scene.add(squareParticles)

const texturedParticles = new THREE.Points(geometry, texturedMaterial)
texturedParticles.position.x = 3
scene.add(texturedParticles)

const modeSelect = document.querySelector('#depth-mode')
const modeDescription = document.querySelector('#mode-description')
const descriptions = {
  depthWrite: '保留深度测试，但不写入粒子深度',
  default: '透明粒子会写入深度，可能遮挡后方粒子',
  alphaTest: '丢弃 alpha 低于 0.2 的纹理像素',
  depthTest: '忽略前后遮挡关系，始终绘制粒子',
}

modeSelect.addEventListener('change', () => {
  texturedMaterial.depthTest = true
  texturedMaterial.depthWrite = true
  texturedMaterial.alphaTest = 0.01

  if (modeSelect.value === 'default') texturedMaterial.alphaTest = 0
  if (modeSelect.value === 'alphaTest') texturedMaterial.alphaTest = 0.2
  if (modeSelect.value === 'depthTest') texturedMaterial.depthTest = false
  if (modeSelect.value === 'depthWrite') texturedMaterial.depthWrite = false

  texturedMaterial.needsUpdate = true
  modeDescription.textContent = descriptions[modeSelect.value]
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
