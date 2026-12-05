import * as THREE from 'three'
import gsap from 'gsap'

const canvas = document.querySelector('#scene')
const scene = new THREE.Scene()

const parameters = { materialColor: '#ff8fd8' }
const sizes = { width: window.innerWidth, height: window.innerHeight }

// 三个色阶组成卡通材质的渐变纹理，无需外部图片
const gradientTexture = new THREE.DataTexture(
  new Uint8Array([80, 160, 255]),
  3,
  1,
  THREE.RedFormat,
)
gradientTexture.minFilter = THREE.NearestFilter
gradientTexture.magFilter = THREE.NearestFilter
gradientTexture.generateMipmaps = false
gradientTexture.needsUpdate = true

const material = new THREE.MeshToonMaterial({
  color: parameters.materialColor,
  gradientMap: gradientTexture,
})

const mesh1 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.4, 16, 60), material)
const mesh2 = new THREE.Mesh(new THREE.ConeGeometry(1, 2, 32), material)
const mesh3 = new THREE.Mesh(new THREE.TorusKnotGeometry(0.8, 0.35, 100, 16), material)
const sectionMeshes = [mesh1, mesh2, mesh3]
scene.add(mesh1, mesh2, mesh3)

const objectsDistance = 4
mesh1.position.set(2, -objectsDistance * 0, 0)
mesh2.position.set(-2, -objectsDistance * 1, 0)
mesh3.position.set(2, -objectsDistance * 2, 0)

const directionalLight = new THREE.DirectionalLight('#ffffff', 3)
directionalLight.position.set(1, 1, 0)
scene.add(directionalLight)

const particlesCount = 200
const positions = new Float32Array(particlesCount * 3)
for (let i = 0; i < particlesCount; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 10
  positions[i * 3 + 1] = objectsDistance * 0.5
    - Math.random() * objectsDistance * sectionMeshes.length
  positions[i * 3 + 2] = (Math.random() - 0.5) * 10
}

const particlesGeometry = new THREE.BufferGeometry()
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
const particlesMaterial = new THREE.PointsMaterial({
  color: parameters.materialColor,
  sizeAttenuation: true,
  size: 0.03,
})
scene.add(new THREE.Points(particlesGeometry, particlesMaterial))

const cameraGroup = new THREE.Group()
scene.add(cameraGroup)

const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 100)
camera.position.z = 7.5
cameraGroup.add(camera)

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setClearAlpha(0)

let scrollY = window.scrollY
let currentSection = 0
const progressLinks = [...document.querySelectorAll('.progress a')]
const sectionIndicator = document.querySelector('#section-indicator')

function updateCurrentSection(newSection) {
  progressLinks.forEach((link, index) => link.classList.toggle('active', index === newSection))
  sectionIndicator.textContent = `0${newSection + 1} / 03`
}

window.addEventListener('scroll', () => {
  scrollY = window.scrollY
  const newSection = Math.round(scrollY / sizes.height)

  if (newSection !== currentSection && sectionMeshes[newSection]) {
    currentSection = newSection
    updateCurrentSection(currentSection)

    gsap.to(sectionMeshes[currentSection].rotation, {
      duration: 1.5,
      ease: 'power2.inOut',
      x: '+=6',
      y: '+=3',
      z: '+=1.5',
    })
  }
})

const cursor = { x: 0, y: 0 }
window.addEventListener('mousemove', (event) => {
  cursor.x = event.clientX / sizes.width - 0.5
  cursor.y = event.clientY / sizes.height - 0.5
})

window.addEventListener('resize', () => {
  sizes.width = window.innerWidth
  sizes.height = window.innerHeight
  camera.aspect = sizes.width / sizes.height
  camera.updateProjectionMatrix()
  renderer.setSize(sizes.width, sizes.height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

const clock = new THREE.Clock()

function tick() {
  const deltaTime = Math.min(clock.getDelta(), 0.05)

  for (const mesh of sectionMeshes) {
    mesh.rotation.x += deltaTime * 0.1
    mesh.rotation.y += deltaTime * 0.12
  }

  camera.position.y = -scrollY / sizes.height * objectsDistance

  const parallaxX = cursor.x * 0.5
  const parallaxY = -cursor.y * 0.5
  cameraGroup.position.x += (parallaxX - cameraGroup.position.x) * 5 * deltaTime
  cameraGroup.position.y += (parallaxY - cameraGroup.position.y) * 5 * deltaTime

  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}

tick()
document.documentElement.dataset.rendered = 'true'
