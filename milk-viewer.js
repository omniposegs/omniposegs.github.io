import * as THREE from "./static/vendor/three/three.module.js";
import { OrbitControls } from "./static/vendor/three/OrbitControls.js";
import { GLTFLoader } from "./static/vendor/three/GLTFLoader.js";

const panel = document.querySelector("#milk-viewer");
const status = document.querySelector("#milk-status");
const video = document.querySelector("#in-the-wild video");

async function showModel() {
  status.textContent = "Loading reconstruction…";
  const assets = new URL("./assets/milk-jug/", import.meta.url);
  const [response, { scene: model }] = await Promise.all([
    fetch(new URL("sequence.json", assets)),
    new GLTFLoader().loadAsync(new URL("reconstruction.glb", assets).href),
  ]);
  if (!response.ok) throw new Error("Milk jug pose data could not be loaded.");
  const timeline = await response.json();
  const bounds = new THREE.Box3().setFromObject(model);
  const { center, radius } = bounds.getBoundingSphere(new THREE.Sphere());
  const matrices = timeline.poses.map((pose) => new THREE.Matrix4().set(...pose));
  const path = new THREE.Box3().setFromPoints(matrices.map((matrix) => center.clone().applyMatrix4(matrix)));
  const target = path.getCenter(new THREE.Vector3());
  const viewingRadius = radius + path.getSize(new THREE.Vector3()).length() / 2;
  const posedModel = new THREE.Group();
  posedModel.matrixAutoUpdate = false;
  const axes = new THREE.AxesHelper(timeline.axisLength);
  axes.setColors(0xf44336, 0x149348, 0x2474eb);
  axes.material.depthTest = false;
  axes.renderOrder = 1;
  axes.matrixAutoUpdate = false;
  axes.matrix.set(...timeline.axisMatrix);
  posedModel.add(model, axes);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  scene.add(posedModel, new THREE.HemisphereLight(0xffffff, 0xd1d1d1, 2.3),
    new THREE.AmbientLight(0xffffff, 0.8));
  const light = new THREE.DirectionalLight(0xffffff, 2.1);
  light.position.copy(center).add(new THREE.Vector3(1, 2, 3));
  scene.add(light);

  const camera = new THREE.PerspectiveCamera(38, 1, radius * .02, viewingRadius * 40);
  camera.position.copy(target).add(new THREE.Vector3(0, 0, viewingRadius * 3.5));
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("aria-label", "Orbitable 3D mesh of the milk jug");
  panel.prepend(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enablePan = false;
  controls.minDistance = radius * 1.4;
  controls.maxDistance = viewingRadius * 10;
  controls.listenToKeyEvents(renderer.domElement);
  const render = () => renderer.render(scene, camera);
  controls.addEventListener("change", render);
  controls.update();

  function applyPose(time) {
    const index = THREE.MathUtils.clamp(Math.floor(time * timeline.fps + 0.0001), 0, matrices.length - 1);
    posedModel.matrix.copy(matrices[index]);
    posedModel.matrixWorldNeedsUpdate = true;
    render();
  }

  if ("requestVideoFrameCallback" in video) {
    const update = (_now, { mediaTime }) => {
      applyPose(mediaTime);
      video.requestVideoFrameCallback(update);
    };
    video.requestVideoFrameCallback(update);
  } else {
    const update = () => {
      applyPose(video.currentTime);
      if (!video.paused) requestAnimationFrame(update);
    };
    video.addEventListener("play", () => requestAnimationFrame(update));
    if (!video.paused) requestAnimationFrame(update);
  }
  video.addEventListener("seeked", () => applyPose(video.currentTime));
  applyPose(video.currentTime);

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = panel;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    render();
  }).observe(panel);
  status.hidden = true;
}

new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  showModel().catch(() => {
    status.textContent = "The reconstruction could not be displayed. Check that WebGL is enabled.";
  });
}, { rootMargin: "400px" }).observe(panel);
