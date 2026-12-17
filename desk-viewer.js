import * as THREE from "./static/vendor/three/three.module.js";
import { OrbitControls } from "./static/vendor/three/OrbitControls.js";
import { GLTFLoader } from "./static/vendor/three/GLTFLoader.js";
import { MeshoptDecoder } from "./static/vendor/meshoptimizer/meshopt_decoder.module.js";

export async function showDesk(panel, toggle) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("./assets/desk2/scene.glb");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xf3f6f8);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-label", "Interactive TUM Desk2 reconstruction");
  const camera = new THREE.PerspectiveCamera(53, 1, 0.02, 50);
  camera.up.set(0, -1, 0);
  camera.position.set(-1.55, -2.1, -3.2);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(-1.55, 0, 1.45);
  controls.update();
  const rgb = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const surface = new THREE.MeshStandardMaterial({ color: 0xc9d5dc, side: THREE.DoubleSide, flatShading: true });
  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(2, -4, -3);
  scene.add(light, new THREE.AmbientLight(0xffffff, 1));
  const render = () => renderer.render(scene, camera);
  function setMode() {
    scene.traverse(obj => { if (obj.isMesh) obj.material = toggle.checked ? surface : rgb; });
    render();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = panel;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    render();
  }
  controls.addEventListener("change", render);
  toggle.addEventListener("change", setMode);
  resize();
  setMode();
  panel.replaceChildren(canvas);
  new ResizeObserver(resize).observe(panel);
}
