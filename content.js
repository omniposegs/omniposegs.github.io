// Fill in the empty paths and URLs as project materials become available.
const project = {
  name: "OmniPoseGS",
  subtitle: "Joint Online 3D Surface Reconstruction and 6DoF Object Pose Tracking via 2D Gaussian Splatting",
  authors: [{ name: "Sriram Srinivasan", url: "", affiliation: "" }],
  affiliations: [],
  resources: [
    { label: "Paper", icon: "fas fa-file-pdf", url: "" },
    { label: "arXiv", icon: "ai ai-arxiv", url: "" },
    { label: "Code", icon: "fab fa-github", url: "" }
  ],
  teaser: { label: "OmniPoseGS project teaser", type: "video", src: "assets/teaser.mp4?v=ba71efc9" },
  abstract: ["Online 6DoF pose tracking and 3D reconstruction of previously unseen objects remain challenging due to partial observations, occlusions, and accumulated pose drift. We present OmniPoseGS, a unified framework for online object pose tracking and surface reconstruction from RGB-D sequences without requiring prior object models. Our approach combines feature-based pose estimation, geometric pose graph optimization, and incremental 2D Gaussian Splatting. A dynamically maintained keyframe memory supports local pose refinement, tracking recovery, and global consistency through geometrically verified loop closures. We introduce a viewpoint-aware keyframe selection strategy that promotes surface coverage while reducing redundant observations. Object geometry and appearance are incrementally learned through differentiable rendering of oriented 2D Gaussians, guided by photometric, depth, normal, and geometric regularization losses. The Gaussian representation adapts to subsequent pose corrections, maintaining consistency between the reconstructed surface and the estimated trajectory. On the HO3D v3 dataset, OmniPoseGS achieves an ADD AUC of 88.699%, an ADD-S AUC of 95.630%, and a raw Chamfer distance of 0.499 cm. These results demonstrate the effectiveness of our approach in achieving accurate 6DoF object tracking and geometrically precise surface reconstruction within a unified online framework."],
  method: {
    description: "OmniPoseGS jointly tracks and reconstructs objects from segmented RGB-D sequences. First, feature correspondences are lifted into 3D to estimate an initial pose using RANSAC. A local pose graph then refines the current pose alongside selected keyframes through geometric alignment. Refined poses are stored in a keyframe memory, while loop closure ensures global consistency. Representative views are selected across viewing directions to incrementally reconstruct the object using 2D Gaussian Splatting. The Gaussian representation is optimized through differentiable rendering, capturing both surface geometry and appearance. Together, these components produce a 6DoF pose trajectory, a detailed Gaussian representation, and a metric 3D mesh.",
    label: "OmniPoseGS pose tracking and 2D Gaussian Splatting reconstruction pipeline", type: "image", src: "assets/OmniPoseGS_architecture.svg"
  },
  bibtex: ""
};
