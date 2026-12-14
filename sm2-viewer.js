import * as THREE from "./static/vendor/three/three.module.js";
import { OrbitControls } from "./static/vendor/three/OrbitControls.js";
import { GLTFLoader } from "./static/vendor/three/GLTFLoader.js";

const video = document.querySelector("#sm2-video");
const panel = document.querySelector("#sm2-viewer");
const status = document.querySelector("#sm2-status");
const frameLabel = document.querySelector("#sm2-frame");
const reset = document.querySelector("#sm2-reset");
const buttons = [...document.querySelectorAll("[data-sm2-method]")];
const sequences = [...document.querySelectorAll("[data-sequence]")];
const metadataFor = (name) => new URL(`./assets/ho3d-eval/${name}.json`, import.meta.url);

function report(message) {
  status.textContent = message;
  status.hidden = !message;
}

async function setup() {
  let data;
  let sequence;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    throw new Error("3D viewing requires WebGL. The pose video can still play.");
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute("aria-label", "3D model synchronized to the pose video");
  renderer.domElement.tabIndex = 0;
  panel.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf5f5f5);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd1d1d1, 2.3));
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const light = new THREE.DirectionalLight(0xffffff, 2.1);
  light.position.set(1, 2, 3);
  scene.add(light);

  const camera = new THREE.PerspectiveCamera(40, 1, .005, 10);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.listenToKeyEvents(renderer.domElement);
  const loader = new GLTFLoader();
  const models = new Map();
  const pose = new THREE.Matrix4();
  const previousCenter = new THREE.Vector3();
  const movement = new THREE.Vector3();
  let active;
  let group;
  let selected = 0;
  let request = 0;
  let resumeAt = null;
  let clearMetadataHandler;

  function render() {
    renderer.render(scene, camera);
  }
  controls.addEventListener("change", render);
  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = panel;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    render();
  }).observe(panel);

  function applyPose(time) {
    if (!active) return;
    selected = THREE.MathUtils.clamp(Math.floor(time * data.fps + 0.0001), 0, data.frames.length - 1);
    const currentPose = active.poses[selected];
    frameLabel.textContent = `Frame ${data.frames[selected]} of ${data.frames.at(-1)}`;
    group.visible = Boolean(currentPose);
    reset.disabled = !group.visible;
    if (!currentPose) {
      frameLabel.textContent += " · Pose unavailable";
      render();
      return;
    }
    group.matrix.set(...currentPose);
    group.matrixWorldNeedsUpdate = true;
    // Follow the evaluation object without undoing the user's orbit or zoom.
    movement.set(...active.center).applyMatrix4(group.matrix).sub(previousCenter);
    previousCenter.add(movement);
    controls.target.add(movement);
    camera.position.add(movement);
    render();
  }

  function resetView() {
    if (!active || !active.poses[selected]) return;
    const center = new THREE.Vector3(...active.center);
    const target = center.clone().applyMatrix4(pose.set(...active.poses[selected]));
    const distance = active.axisLength * 8;
    controls.target.copy(target);
    camera.position.copy(target).add(new THREE.Vector3(0, 0, distance));
    controls.minDistance = distance * .25;
    controls.maxDistance = distance * 5;
    controls.update();
    render();
  }
  reset.addEventListener("click", resetView);

  function loadModel(method, key) {
    if (!models.has(key)) {
      const pending = loader.loadAsync(key).then(({ scene: mesh }) => {
        const object = new THREE.Group();
        object.matrixAutoUpdate = false;
        object.add(mesh);
        const axes = new THREE.AxesHelper(method.axisLength);
        axes.setColors(0xf44336, 0x149348, 0x2474eb);
        axes.material.depthTest = false;
        axes.renderOrder = 1;
        axes.position.set(...method.center);
        object.add(axes);
        return object;
      }).catch((error) => {
        models.delete(key);
        throw error;
      });
      models.set(key, pending);
    }
    return models.get(key);
  }

  async function choose(name, key) {
    const attempt = ++request;
    report("Loading 3D model…");
    try {
      const switching = name !== sequence;
      const url = metadataFor(name);
      let next = data;
      if (switching) {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Missing sequence");
        next = await response.json();
        if (attempt !== request) return;
      }
      key ??= next.methods.ours ? "ours" : "ground-truth";
      const method = next.methods[key];
      const loaded = await loadModel(method, new URL(method.mesh, url).href);
      if (attempt !== request) return;
      const time = switching ? 0 : (resumeAt?.time ?? video.currentTime);
      const playing = resumeAt?.playing ?? !video.paused;
      if (group) scene.remove(group);
      group = loaded;
      data = next;
      sequence = name;
      active = method;
      video.setAttribute("aria-label", `HO3D ${name} pose tracking`);
      panel.setAttribute("aria-label", `Interactive HO3D ${name} model`);
      for (const button of sequences) {
        const current = button.dataset.sequence === name;
        button.setAttribute("aria-pressed", String(current));
        button.classList.toggle("is-info", current);
      }
      scene.add(group);
      for (const button of buttons) {
        button.disabled = !data.methods[button.dataset.sm2Method];
        button.title = button.disabled ? "Only Ground Truth is available for this sequence" : "";
        const isActive = button.dataset.sm2Method === key;
        button.setAttribute("aria-pressed", String(isActive));
        button.classList.toggle("is-info", isActive);
      }
      if (video.src !== new URL(active.video, url).href) {
        clearMetadataHandler?.();
        resumeAt = { time, playing };
        const loadedMetadata = () => {
          resumeAt = null;
          video.currentTime = Math.min(time, video.duration);
          if (playing) video.play().catch(() => {});
        };
        video.addEventListener("loadedmetadata", loadedMetadata, { once: true });
        clearMetadataHandler = () => video.removeEventListener("loadedmetadata", loadedMetadata);
        video.poster = new URL(active.poster, url).href;
        video.src = new URL(active.video, url).href;
      }
      applyPose(time);
      resetView();
      report("");
    } catch {
      if (attempt === request) report("The selected 3D model could not be loaded.");
    }
  }

  if ("requestVideoFrameCallback" in video) {
    const update = (_now, { mediaTime }) => {
      if (!resumeAt) applyPose(mediaTime);
      video.requestVideoFrameCallback(update);
    };
    video.requestVideoFrameCallback(update);
  } else {
    const update = () => {
      if (!resumeAt) applyPose(video.currentTime);
      if (!video.paused) requestAnimationFrame(update);
    };
    video.addEventListener("play", () => requestAnimationFrame(update));
  }
  video.addEventListener("seeked", () => applyPose(video.currentTime));
  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") !== "true") choose(sequence, button.dataset.sm2Method);
    });
  }
  for (const button of sequences) {
    button.disabled = false;
    button.addEventListener("click", () => choose(button.dataset.sequence));
  }
  await choose("SM1");
}

new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  setup().catch((error) => report(error.message));
}, { rootMargin: "400px" }).observe(panel);
