// three.js から使う部品だけをまとめる入口（ビルド時に window.THREE になります）
export {
  ACESFilmicToneMapping, Raycaster, AdditiveBlending, AmbientLight, BackSide, Bone, Box3, BoxGeometry, BufferAttribute, BufferGeometry,
  CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CustomBlending, CylinderGeometry, CircleGeometry, OctahedronGeometry, PointsMaterial, DataTexture, DirectionalLight, DoubleSide,
  DynamicDrawUsage, EquirectangularReflectionMapping, Euler, ExtrudeGeometry, Fog, FrontSide, Group, HalfFloatType, HemisphereLight,
  IcosahedronGeometry, DodecahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter,
  LinearMipmapLinearFilter, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial,
  NearestFilter, NoColorSpace, NormalBlending, Object3D, OneFactor, OneMinusSrcAlphaFactor,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Points, Quaternion, RepeatWrapping, RingGeometry,
  Path, Scene, ShaderMaterial, Shape, Skeleton, SkinnedMesh, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry,
  UniformsUtils, UniformsLib, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, MathUtils
} from 'three';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
export { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
export { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
