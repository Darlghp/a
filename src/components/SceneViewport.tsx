import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraMode,
  CharacterConfig,
  EndingId,
  GameSettings,
  LocationId,
  NpcId,
  TimePeriod,
  YandereExpression,
} from '../types/game';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createLunge, createStealthMemory, updateLunge, updateStealth, type AlertState } from '../engine/stealth';
import { LIGHTING_BY_TIME, LOCATIONS, NPC_PROFILES } from '../data/world';
import { CASSETTE_TAPES, ENDING_3D_CONFIGS } from '../data/deepLore';
import { createProceduralTextures } from '../engine/textures';
import { buildCharacterMesh, type CharacterRig } from '../engine/characterMesh';
import { buildLocationWorld, type BuiltWorld, type WorldDecorConfig } from '../engine/worldBuilder';
import { soundEngine } from '../audio/soundEngine';

export interface InteractableTarget {
  type: 'door' | 'clue' | 'npc' | 'yandere' | 'hide' | 'tape' | 'endprop' | 'houseprop';
  id: string;
  label: string;
  sublabel?: string;
}

interface SceneViewportProps {
  location: LocationId;
  timePeriod: TimePeriod;
  cameraMode: CameraMode;
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  yandereExpression: YandereExpression;
  chapter: number;
  hiddenTension: number; // 0-1 silent tension value
  flashlightOn: boolean;
  lookBehind: boolean;
  phoneMuted?: boolean;
  sanity?: number;
  throwCoinSignal?: number;
  flashStunSignal?: number;
  capturePhotoRef?: MutableRefObject<(() => string | null) | null>;
  flags: string[];
  settings: GameSettings;
  spawnPos: [number, number, number];
  interactionPaused: boolean;
  onNearbyTargetChange: (target: InteractableTarget | null) => void;
  onTriggerInteract: (target: InteractableTarget) => void;
  onYandereCatch?: () => void;
  onStaminaChange?: (stamina: number, crouching: boolean) => void;
  onSanityDrain?: (delta: number) => void;
  jealousy?: number;
  distrust?: number;
  control?: number;
  abandonmentFear?: number;
  focusId?: string | null; // personagem que a câmera enquadra durante a conversa
  alarmSignal?: number;
  obsession?: number;
  holdingBreath?: boolean;
  onChaseEvent?: (event: 'lunge' | 'found') => void;
  peaceful?: boolean; // sem perseguição (pós-final)
  hideYandere?: boolean; // oculta ela no pós-final da Liberdade
  onAlertChange?: (state: AlertState, suspicion: number) => void;
  onHidingChange?: (hiding: boolean, spotLabel?: string) => void;
  onStunFeedback?: (hit: boolean) => void;
  onPlayerMove?: (
    pos: [number, number, number],
    yaw: number,
    yanderePos?: [number, number, number]
  ) => void;
  onChaseStateChange?: (chasing: boolean, distance: number) => void;
  obsessionLevel?: number;
  blackoutActive?: boolean;
  endingId?: EndingId | null;
  forceRain?: boolean;
  decorConfig?: WorldDecorConfig;
  houseObjects?: { id: string; label: string; sublabel: string; pos: [number, number, number] }[];
  endingCheckedIds?: string[];
}

const _dummy = new THREE.Object3D();
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

const BASE_EXPOSURE = 0.84; // deixa a cena um pouco menos clara

const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function SceneViewport({
  location,
  timePeriod,
  cameraMode,
  protagonist,
  yandere,
  yandereExpression,
  chapter,
  hiddenTension,
  flashlightOn,
  lookBehind,
  phoneMuted = false,
  sanity = 100,
  throwCoinSignal = 0,
  flashStunSignal = 0,
  capturePhotoRef,
  flags,
  settings,
  spawnPos,
  interactionPaused,
  onNearbyTargetChange,
  onTriggerInteract,
  onYandereCatch,
  onStaminaChange,
  onSanityDrain,
  jealousy,
  distrust,
  control,
  abandonmentFear,
  peaceful,
  hideYandere,
  focusId,
  alarmSignal,
  obsession,
  holdingBreath,
  onChaseEvent,
  onAlertChange,
  onHidingChange,
  onStunFeedback,
  onPlayerMove,
  onChaseStateChange,
  obsessionLevel = 0,
  blackoutActive = false,
  endingId = null,
  endingCheckedIds = [],
  forceRain = false,
  decorConfig,
  houseObjects,
}: SceneViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isHiding, setIsHiding] = useState(false);
  const stealthRef = useRef(createStealthMemory());
  const lungeRef = useRef(createLunge());
  const alarmRef = useRef<{ x: number; z: number; delay: number } | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const fpsRef = useRef<HTMLDivElement | null>(null);
  const fpsCounter = useRef({ frames: 0, since: 0 });
  const [flashBurst, setFlashBurst] = useState(false);

  const propsRef = useRef({
    location,
    timePeriod,
    cameraMode,
    protagonist,
    yandere,
    yandereExpression,
    chapter,
    hiddenTension,
    flashlightOn,
    lookBehind,
    phoneMuted,
    sanity,
    flags,
    settings,
    interactionPaused,
    onNearbyTargetChange,
    onTriggerInteract,
    onYandereCatch,
    onStaminaChange,
    onSanityDrain,
    jealousy,
    distrust,
    control,
    abandonmentFear,
    peaceful,
    hideYandere,
    focusId,
    obsession,
    holdingBreath,
    onChaseEvent,
    onAlertChange,
    onHidingChange,
    onStunFeedback,
    onPlayerMove,
    onChaseStateChange,
    obsessionLevel,
    blackoutActive,
    endingId,
    endingCheckedIds,
    forceRain,
    decorConfig,
    houseObjects,
  });

  propsRef.current = {
    location,
    timePeriod,
    cameraMode,
    protagonist,
    yandere,
    yandereExpression,
    chapter,
    hiddenTension,
    flashlightOn,
    lookBehind,
    phoneMuted,
    sanity,
    flags,
    settings,
    interactionPaused,
    onNearbyTargetChange,
    onTriggerInteract,
    onYandereCatch,
    onStaminaChange,
    onSanityDrain,
    jealousy,
    distrust,
    control,
    abandonmentFear,
    peaceful,
    hideYandere,
    focusId,
    obsession,
    holdingBreath,
    onChaseEvent,
    onAlertChange,
    onHidingChange,
    onStunFeedback,
    onPlayerMove,
    onChaseStateChange,
    obsessionLevel,
    blackoutActive,
    endingId,
    endingCheckedIds,
    forceRain,
    decorConfig,
    houseObjects,
  };

  const playerStateRef = useRef({
    x: spawnPos[0],
    z: spawnPos[2],
    vx: 0,
    vz: 0,
    camYaw: Math.PI,
    facingYaw: Math.PI,
    pitch: -0.05,
    walkPhase: 0,
    stamina: 100,
    crouching: false,
    hiding: false,
    hidingLabel: '',
    yandereCatchCooldown: 0,
    yandereTeleportCooldown: 12,
    yandereStunTimer: 0,
    lureTarget: null as { x: number; z: number; timer: number } | null,
    sanityAccum: 0,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const virtualMoveRef = useRef<{ f: number; s: number }>({ f: 0, s: 0 });
  const nearbyRef = useRef<InteractableTarget | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const worldRef = useRef<{
    scene: THREE.Scene;
    builtWorld: BuiltWorld | null;
    playerRig: CharacterRig | null;
    yandereRig: CharacterRig | null;
    npcRigs: { id: NpcId; rig: CharacterRig; pos: [number, number, number] }[];
    yanderePos: [number, number, number];
    textures: ReturnType<typeof createProceduralTextures> | null;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    flashlight: THREE.SpotLight;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    redStringLine: THREE.Line;
    lureRing: THREE.Mesh;
  } | null>(null);

  // Clear stuck keys whenever pause state toggles (prevents runaway walking bug!)
  useEffect(() => {
    if (interactionPaused) {
      keysRef.current = {};
      dragRef.current.active = false;
      virtualMoveRef.current = { f: 0, s: 0 };
      playerStateRef.current.vx = 0;
      playerStateRef.current.vz = 0;
    }
  }, [interactionPaused]);

  // Sync spawn on location change
  useEffect(() => {
    playerStateRef.current.x = spawnPos[0];
    playerStateRef.current.z = spawnPos[2];
    playerStateRef.current.vx = 0;
    playerStateRef.current.vz = 0;
    playerStateRef.current.camYaw = Math.PI;
    playerStateRef.current.facingYaw = Math.PI;
    playerStateRef.current.yandereCatchCooldown = 4.0;
    playerStateRef.current.hiding = false;
    playerStateRef.current.lureTarget = null;
    playerStateRef.current.yandereStunTimer = 0;
    stealthRef.current = createStealthMemory();
    alarmRef.current = null;
    lungeRef.current = createLunge();
    propsRef.current.onAlertChange?.('calm', 0);
    setIsHiding(false);
    propsRef.current.onHidingChange?.(false);
  }, [location, spawnPos[0], spawnPos[2]]);

  // Alarme de distração: o celular toca alguns segundos depois, onde foi deixado
  useEffect(() => {
    if (!alarmSignal) return;
    const ps = playerStateRef.current;
    alarmRef.current = { x: ps.x, z: ps.z, delay: 4 };
  }, [alarmSignal]);

  // Coin lure throw trigger
  useEffect(() => {
    if (throwCoinSignal === 0) return;
    const ps = playerStateRef.current;
    const locDef = LOCATIONS[propsRef.current.location];
    const lx = THREE.MathUtils.clamp(ps.x + Math.sin(ps.camYaw) * 7.5, locDef.bounds.minX + 0.8, locDef.bounds.maxX - 0.8);
    const lz = THREE.MathUtils.clamp(ps.z + Math.cos(ps.camYaw) * 7.5, locDef.bounds.minZ + 0.8, locDef.bounds.maxZ - 0.8);
    ps.lureTarget = { x: lx, z: lz, timer: 7.5 };
    soundEngine.playCoin();
    if (worldRef.current?.lureRing) {
      worldRef.current.lureRing.position.set(lx, 0.06, lz);
      worldRef.current.lureRing.scale.set(0.3, 0.3, 1);
      worldRef.current.lureRing.visible = true;
    }
  }, [throwCoinSignal]);

  // Flashlight strobe stun trigger
  useEffect(() => {
    if (flashStunSignal === 0) return;
    const ps = playerStateRef.current;
    const wr = worldRef.current;
    setFlashBurst(true);
    window.setTimeout(() => setFlashBurst(false), 180);
    soundEngine.playFlashStun();
    if (!wr) return;
    const dx = wr.yanderePos[0] - ps.x;
    const dz = wr.yanderePos[2] - ps.z;
    const dist = Math.hypot(dx, dz);
    const dot =
      (Math.sin(ps.camYaw) * dx + Math.cos(ps.camYaw) * dz) / Math.max(0.01, dist);
    if (dist < 10.5 && dot > 0.2) {
      ps.yandereStunTimer = 4.6;
      ps.yandereCatchCooldown = Math.max(ps.yandereCatchCooldown, 5.5);
      propsRef.current.onStunFeedback?.(true);
    } else {
      propsRef.current.onStunFeedback?.(false);
    }
  }, [flashStunSignal]);

  // Robust keyboard listeners with blur clearing & preventDefault on arrows
  useEffect(() => {
    const clearKeys = () => {
      keysRef.current = {};
      dragRef.current.active = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE' && !propsRef.current.interactionPaused) {
        if (playerStateRef.current.hiding) {
          playerStateRef.current.hiding = false;
          setIsHiding(false);
          propsRef.current.onHidingChange?.(false);
          return;
        }
        if (nearbyRef.current?.type === 'hide') {
          playerStateRef.current.hiding = true;
          playerStateRef.current.hidingLabel = nearbyRef.current.label;
          setIsHiding(true);
          propsRef.current.onHidingChange?.(true, nearbyRef.current.label);
          soundEngine.playDoor();
          return;
        }
        if (nearbyRef.current) {
          propsRef.current.onTriggerInteract(nearbyRef.current);
        }
      }
      if (e.code === 'KeyC' && !propsRef.current.interactionPaused && !e.repeat) {
        playerStateRef.current.crouching = !playerStateRef.current.crouching;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, []);

  // Main Three.js lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'grab';
    container.innerHTML = '';
    container.appendChild(canvas);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);

    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.interactionPaused) return;
      soundEngine.ensureInit();
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      canvas.style.cursor = 'grabbing';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.interactionPaused) return;
      const locked = document.pointerLockElement === canvas;
      if (!dragRef.current.active && !locked) return;
      const dx = locked ? e.movementX : e.clientX - dragRef.current.lastX;
      const dy = locked ? e.movementY : e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      const sens = 0.005 * propsRef.current.settings.mouseSensitivity;
      playerStateRef.current.camYaw -= dx * sens;
      const ySign = propsRef.current.settings.invertY ? 1 : -1;
      playerStateRef.current.pitch = THREE.MathUtils.clamp(
        playerStateRef.current.pitch + dy * sens * 0.65 * ySign,
        -0.46,
        0.4
      );
    };
    const onPointerUp = () => {
      dragRef.current.active = false;
      canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.1,
      200
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const sunLight = new THREE.DirectionalLight('#ffe7c4', 1.9);
    sunLight.position.set(18, 22, 16);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 75;
    const d = 24;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight('#a8c6ed', '#4a4350', 0.85);
    scene.add(hemiLight);

    // Subtle cool rim backlight so anime 3D characters pop dramatically against shadows
    const rimLight = new THREE.DirectionalLight('#d99eb4', 0.65);
    rimLight.position.set(-16, 10, -18);
    scene.add(rimLight);

    // Phone Flashlight spotlight
    const flashlight = new THREE.SpotLight('#fff1d4', 0, 18, Math.PI / 5.5, 0.45, 1.4);
    scene.add(flashlight);
    scene.add(flashlight.target);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Eerie 3D Red String of Fate tether connecting protagonist & Yandere at high obsession
    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -10, 0),
      new THREE.Vector3(0, -10, 0),
    ]);
    const stringMat = new THREE.LineBasicMaterial({
      color: '#e01b42',
      transparent: true,
      opacity: 0,
    });
    const redStringLine = new THREE.Line(stringGeo, stringMat);
    redStringLine.frustumCulled = false;
    scene.add(redStringLine);

    // Sound ripple ring for thrown distraction coins
    const lureRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.56, 28),
      new THREE.MeshBasicMaterial({ color: '#ffd98a', side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    lureRing.rotation.x = -Math.PI / 2;
    lureRing.visible = false;
    scene.add(lureRing);

    if (capturePhotoRef) {
      capturePhotoRef.current = () => {
        try {
          renderer.render(scene, camera);
          return canvas.toDataURL('image/jpeg', 0.72);
        } catch {
          return null;
        }
      };
    }

    worldRef.current = {
      scene,
      builtWorld: null,
      playerRig: null,
      yandereRig: null,
      npcRigs: [],
      yanderePos: [2.8, 0, -6.0],
      textures,
      sunLight,
      hemiLight,
      flashlight,
      renderer,
      camera,
      redStringLine,
      lureRing,
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composerRef.current?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let reportAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const timeSec = now * 0.001;
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      const p = propsRef.current;
      const wr = worldRef.current;
      const ps = playerStateRef.current;
      const locDef = LOCATIONS[p.location];

      if (ps.yandereCatchCooldown > 0) ps.yandereCatchCooldown -= dt;
      if (ps.yandereTeleportCooldown > 0) ps.yandereTeleportCooldown -= dt;

      // Movement with smooth acceleration, diagonal normalization & stamina
      let targetVx = 0;
      let targetVz = 0;
      let moving = false;
      const sprintingWanted = Boolean(keysRef.current.ShiftLeft || keysRef.current.ShiftRight);
      const isSprinting = sprintingWanted && ps.stamina > 8 && !ps.crouching;

      if (!p.interactionPaused && !ps.hiding) {
        const k = keysRef.current;
        const turnKeys = (k.KeyQ ? 1 : 0) - (k.KeyR ? 1 : 0);
        if (turnKeys !== 0) {
          ps.camYaw += turnKeys * 2.1 * dt;
        }

        let fInput =
          (k.KeyW || k.ArrowUp ? 1 : 0) -
          (k.KeyS || k.ArrowDown ? 1 : 0) +
          virtualMoveRef.current.f;
        let sInput =
          (k.KeyD || k.ArrowRight ? 1 : 0) -
          (k.KeyA || k.ArrowLeft ? 1 : 0) +
          virtualMoveRef.current.s;

        // Normalize diagonal input so moving diagonally isn't 1.41x faster
        const mag = Math.hypot(fInput, sInput);
        if (mag > 1) {
          fInput /= mag;
          sInput /= mag;
        }

        if (mag > 0.04) {
          moving = true;
          const baseSpeed = ps.crouching ? 2.2 : isSprinting ? 6.4 : 4.2;
          _vForward.set(Math.sin(ps.camYaw), 0, Math.cos(ps.camYaw));
          _vRight.crossVectors(_vForward, _vUp).normalize();
          targetVx = (_vForward.x * fInput + _vRight.x * sInput) * baseSpeed;
          targetVz = (_vForward.z * fInput + _vRight.z * sInput) * baseSpeed;

          // Smooth third-person character facing toward travel direction
          const desiredFacing = Math.atan2(targetVx, targetVz);
          const diff = normalizeAngle(desiredFacing - ps.facingYaw);
          ps.facingYaw += diff * (1 - Math.exp(-12 * dt));
        }
      }

      // Exponential velocity smoothing for silky movement
      const accel = moving ? 14 : 16;
      ps.vx = THREE.MathUtils.lerp(ps.vx, targetVx, 1 - Math.exp(-accel * dt));
      ps.vz = THREE.MathUtils.lerp(ps.vz, targetVz, 1 - Math.exp(-accel * dt));

      const nextX = THREE.MathUtils.clamp(ps.x + ps.vx * dt, locDef.bounds.minX, locDef.bounds.maxX);
      const nextZ = THREE.MathUtils.clamp(ps.z + ps.vz * dt, locDef.bounds.minZ, locDef.bounds.maxZ);

      // Axis-separated AABB collision response
      let hitX = false;
      let hitZ = false;
      const rad = 0.4;
      if (wr?.builtWorld) {
        for (const c of wr.builtWorld.colliders) {
          if (nextX + rad > c.minX && nextX - rad < c.maxX && ps.z + rad > c.minZ && ps.z - rad < c.maxZ) {
            hitX = true;
          }
          if (ps.x + rad > c.minX && ps.x - rad < c.maxX && nextZ + rad > c.minZ && nextZ - rad < c.maxZ) {
            hitZ = true;
          }
        }
      }
      if (!hitX) ps.x = nextX;
      if (!hitZ) ps.z = nextZ;

      // Stamina update
      if (moving && isSprinting) {
        ps.stamina = Math.max(0, ps.stamina - 28 * dt);
      } else {
        ps.stamina = Math.min(100, ps.stamina + 20 * dt);
      }

      const speedNow = Math.hypot(ps.vx, ps.vz);
      if (speedNow > 0.35) {
        ps.walkPhase += dt * (isSprinting ? 14 : ps.crouching ? 6 : 9.5);
        if (!ps.crouching) {
          soundEngine.playFootstep(locDef.indoor);
        }
      }

      if (wr?.playerRig) {
        wr.playerRig.group.position.set(ps.x, ps.crouching || ps.hiding ? -0.22 : 0, ps.z);
        wr.playerRig.group.rotation.y = p.cameraMode === 'first_person' ? ps.camYaw : ps.facingYaw;
        wr.playerRig.group.visible = p.cameraMode === 'third_person' && !ps.hiding;
        wr.playerRig.setWalkPhase(ps.walkPhase, speedNow > 0.35 ? 1 : 0, timeSec);
      }

      if (alarmRef.current && !p.interactionPaused) {
        alarmRef.current.delay -= dt;
        if (alarmRef.current.delay <= 0) {
          ps.lureTarget = { x: alarmRef.current.x, z: alarmRef.current.z, timer: 9 };
          wr?.lureRing?.position.set(alarmRef.current.x, 0.06, alarmRef.current.z);
          if (wr?.lureRing) wr.lureRing.visible = true;
          stealthRef.current = createStealthMemory();
          alarmRef.current = null;
          soundEngine.playNotification();
        }
      }

      // Coin lure timer & ripple animation
      if (ps.lureTarget) {
        ps.lureTarget.timer -= dt;
        if (wr?.lureRing) {
          const rs = 0.6 + ((timeSec * 2.2) % 2.2);
          wr.lureRing.scale.set(rs, rs, 1);
          (wr.lureRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - ((rs - 0.6) / 2.2) * 0.85);
        }
        if (ps.lureTarget.timer <= 0) {
          ps.lureTarget = null;
          if (wr?.lureRing) wr.lureRing.visible = false;
        }
      }

      if (ps.yandereStunTimer > 0) ps.yandereStunTimer -= dt;

      // Dynamic Yandere stalking, ending behaviors, lure investigation, stun & active chase AI
      let isChasingNow = false;
      let currentYandereDist = 99;
      const endCfg = p.endingId ? ENDING_3D_CONFIGS[p.endingId] : null;
      if (wr?.yandereRig) {
        wr.yandereRig.group.visible = !p.hideYandere;
        const yx = wr.yanderePos[0];
        const yz = wr.yanderePos[2];
        const dxPlayer = ps.x - yx;
        const dzPlayer = ps.z - yz;
        const dist = Math.hypot(dxPlayer, dzPlayer);
        currentYandereDist = dist;

        // Furtividade: só vale fora das cenas de final e do pós-final
        const stealth = stealthRef.current;
        const stunned = ps.yandereStunTimer > 0;
        let seesPlayer = false;
        if (!endCfg && !p.peaceful && !p.interactionPaused && !stunned && !ps.lureTarget) {
          seesPlayer = updateStealth(stealth, {
            dt,
            player: { x: ps.x, z: ps.z },
            her: { x: yx, z: yz, facing: wr.yandereRig.group.rotation.y },
            boxes: wr.builtWorld?.colliders ?? [],
            eligible: p.chapter >= 3 || p.hiddenTension >= 0.54 || p.blackoutActive,
            hiding: ps.hiding,
            crouching: ps.crouching,
            sprinting: isSprinting,
            moving,
            flashlight: p.flashlightOn,
            chapter: p.chapter,
            jealousy: p.jealousy ?? 0,
            distrust: p.distrust ?? 0,
            control: p.control ?? 0,
            abandonmentFear: p.abandonmentFear ?? 0,
            muted: Boolean(p.phoneMuted),
            blackout: Boolean(p.blackoutActive),
          });
        } else if (stunned) {
          Object.assign(stealth, createStealthMemory());
        }
        // Sem ver o jogador, ela segue até o último ponto conhecido
        const known = !seesPlayer && (stealth.state === 'chasing' || stealth.state === 'searching') ? stealth.lastSeen : null;
        const mad = p.obsession ?? 0;
        let checkSpot: { x: number; z: number } | null = null;
        if (known && stealth.state === 'searching' && mad >= 55) {
          const near = [...(locDef.hidingSpots ?? [])].sort(
            (a, b) => Math.hypot(a.pos[0] - known.x, a.pos[2] - known.z) - Math.hypot(b.pos[0] - known.x, b.pos[2] - known.z)
          )[0];
          if (near && Math.hypot(near.pos[0] - known.x, near.pos[2] - known.z) < 7) checkSpot = { x: near.pos[0], z: near.pos[2] };
        }
        // Chegou ao seu esconderijo: só prender a respiração te salva
        if (checkSpot && ps.hiding && !p.holdingBreath && Math.hypot(checkSpot.x - ps.x, checkSpot.z - ps.z) < 0.5 && Math.hypot(checkSpot.x - yx, checkSpot.z - yz) < 1.6) {
          stealth.sawHide = true;
          stealth.state = 'chasing';
          stealth.lostTimer = 0;
          stealth.lastSeen = { x: ps.x, z: ps.z };
          p.onChaseEvent?.('found');
        }
        const lead = seesPlayer && stealth.state === 'chasing' && !ps.hiding && dist > 3 ? Math.min(0.7, mad / 140) : 0;
        const aim = checkSpot ?? known;
        const targetX = ps.lureTarget ? ps.lureTarget.x : aim ? aim.x : ps.x + ps.vx * lead;
        const targetZ = ps.lureTarget ? ps.lureTarget.z : aim ? aim.z : ps.z + ps.vz * lead;
        const dx = targetX - yx;
        const dz = targetZ - yz;
        const tDist = Math.hypot(dx, dz);

        // Calma, ela varre o ambiente com o olhar; alerta, encara o alvo
        const scanning = !endCfg && !p.peaceful && !ps.lureTarget && (stealth.state === 'calm' || stealth.state === 'searching');
        const targetRot = Math.atan2(dx, dz) + (scanning ? Math.sin(timeSec * 0.7) * 1.7 : 0);
        wr.yandereRig.group.rotation.y += normalizeAngle(targetRot - wr.yandereRig.group.rotation.y) * (1 - Math.exp(-6 * dt));
        wr.yandereRig.lookAtPoint(targetX, targetZ);

        // Check if player is currently looking away from her
        const lookDirX = Math.sin(ps.camYaw);
        const lookDirZ = Math.cos(ps.camYaw);
        const toYanX = -dxPlayer / (dist || 1);
        const toYanZ = -dzPlayer / (dist || 1);
        const dotLook = lookDirX * toYanX + lookDirZ * toYanZ;
        const playerLookingAtHer = dotLook > 0.48;

        if (endCfg) {
          // Bespoke real-time 3D Yandere choreography inside every playable ending!
          wr.yandereRig.setExpression(endCfg.isVictory ? 'hollow' : 'obsessed');
          wr.yandereRig.setChaseAura?.(!endCfg.isVictory, endCfg.isVictory ? 0.35 : 1.0);
          if (endCfg.yandereBehavior === 'distant_watcher') {
            // Freedom ending: stands silently at the start of Rua Sakura under the lamp watching him run
            wr.yandereRig.setWalkPhase(timeSec * 0.9, 0, timeSec);
          } else if (endCfg.yandereBehavior === 'blocking_door') {
            // Gently sways blocking the locked exit, creeping slightly closer as player turns around
            const driftX = Math.sin(timeSec * 0.8) * 0.45;
            wr.yanderePos[0] = THREE.MathUtils.lerp(wr.yanderePos[0], driftX, 0.08);
            wr.yandereRig.setWalkPhase(timeSec * 1.4, 0.12, timeSec);
          } else if (endCfg.yandereBehavior === 'altar_keeper') {
            wr.yandereRig.setWalkPhase(timeSec * 1.1, 0, timeSec);
          } else if (endCfg.yandereBehavior === 'shadow' || endCfg.yandereBehavior === 'vanishing') {
            // Creeps directly behind player when not looking; freezes eerie smile when stared at!
            if (!playerLookingAtHer && dist > 2.35 && !p.interactionPaused) {
              const spd = (endCfg.yandereBehavior === 'vanishing' ? 2.1 : 1.65) * dt;
              wr.yanderePos[0] = THREE.MathUtils.clamp(wr.yanderePos[0] + (dxPlayer / Math.max(0.01, dist)) * spd, locDef.bounds.minX + 0.6, locDef.bounds.maxX - 0.6);
              wr.yanderePos[2] = THREE.MathUtils.clamp(wr.yanderePos[2] + (dzPlayer / Math.max(0.01, dist)) * spd, locDef.bounds.minZ + 0.6, locDef.bounds.maxZ - 0.6);
              wr.yandereRig.setWalkPhase(timeSec * 6.5, 0.72, timeSec);
            } else {
              wr.yandereRig.setWalkPhase(timeSec * 1.0, 0, timeSec);
            }
          } else {
            // Stalker ending: relentlessly glides closer while keeping a chilling 2.1m bubble
            if (dist > 2.1 && !p.interactionPaused) {
              const spd = 1.45 * dt;
              wr.yanderePos[0] = THREE.MathUtils.clamp(wr.yanderePos[0] + (dxPlayer / Math.max(0.01, dist)) * spd, locDef.bounds.minX + 0.6, locDef.bounds.maxX - 0.6);
              wr.yanderePos[2] = THREE.MathUtils.clamp(wr.yanderePos[2] + (dzPlayer / Math.max(0.01, dist)) * spd, locDef.bounds.minZ + 0.6, locDef.bounds.maxZ - 0.6);
              wr.yandereRig.setWalkPhase(timeSec * 6.0, 0.65, timeSec);
            } else {
              wr.yandereRig.setWalkPhase(timeSec * 1.2, 0, timeSec);
            }
          }
          wr.yandereRig.group.position.set(wr.yanderePos[0], 0, wr.yanderePos[2]);
        } else {
          // Active chase mode (suppressed when stunned, distracted by coin, or player safely hidden)
          const muteFactor = p.phoneMuted ? 0.8 : 1.0;
          isChasingNow = !p.interactionPaused && !ps.lureTarget && ps.yandereStunTimer <= 0 && stealth.state === 'chasing';
          p.onAlertChange?.(stealth.state, Math.round(stealth.suspicion / 5) * 5);
          const previousPhase = lungeRef.current.phase;
          const lungeBoost = p.interactionPaused ? 1 : updateLunge(lungeRef.current, isChasingNow && seesPlayer, dist, mad, dt);
          if (previousPhase !== 'windup' && lungeRef.current.phase === 'windup') p.onChaseEvent?.('lunge');

          const activeExpr =
            ps.yandereStunTimer > 0
              ? 'hollow'
              : (isChasingNow && p.hiddenTension >= 0.5) || p.blackoutActive
              ? 'obsessed'
              : p.yandereExpression;
          wr.yandereRig.setExpression(activeExpr);
          wr.yandereRig.setChaseAura?.(isChasingNow || p.blackoutActive, Math.min(1, 0.6 + p.hiddenTension * 0.65));

          // Shadow repositioning behind player (suppressed if hidden, muted far, or stunned)
          if (
            !p.interactionPaused &&
            !ps.hiding &&
            !ps.lureTarget &&
            !p.peaceful &&
            stealth.state === 'calm' &&
            ps.yandereStunTimer <= 0 &&
            !playerLookingAtHer &&
            ps.yandereTeleportCooldown <= 0 &&
            dist > 6.8 &&
            (p.chapter >= 3 || p.hiddenTension > 0.48 || p.blackoutActive)
          ) {
            const behindDist = Math.max(4.0, 6.8 - p.chapter * 0.36);
            const bx = THREE.MathUtils.clamp(ps.x - lookDirX * behindDist, locDef.bounds.minX + 1, locDef.bounds.maxX - 1);
            const bz = THREE.MathUtils.clamp(ps.z - lookDirZ * behindDist, locDef.bounds.minZ + 1, locDef.bounds.maxZ - 1);
            wr.yanderePos[0] = bx;
            wr.yanderePos[2] = bz;
            ps.yandereTeleportCooldown = Math.max(9.0, (p.phoneMuted ? 26 : 18) - p.chapter * 1.4);
            soundEngine.playHeartbeat(0.75);
          }

          // When player is hiding during high tension, she creeps slowly past nearby peering around!
          if (ps.hiding && stealth.state !== 'chasing' && !p.interactionPaused && ps.yandereStunTimer <= 0 && p.hiddenTension > 0.45 && dist > 3.2 && dist < 9.5) {
            const orbitAngle = timeSec * 0.55;
            const patrolX = THREE.MathUtils.clamp(ps.x + Math.cos(orbitAngle) * 3.4, locDef.bounds.minX + 0.6, locDef.bounds.maxX - 0.6);
            const patrolZ = THREE.MathUtils.clamp(ps.z + Math.sin(orbitAngle) * 3.4, locDef.bounds.minZ + 0.6, locDef.bounds.maxZ - 0.6);
            wr.yanderePos[0] = THREE.MathUtils.lerp(wr.yanderePos[0], patrolX, dt * 0.45);
            wr.yanderePos[2] = THREE.MathUtils.lerp(wr.yanderePos[2], patrolZ, dt * 0.45);
            wr.yandereRig.setWalkPhase(timeSec * 3.5, 0.35, timeSec);
          } else {
            // Creep / stalk / lure / chase movement
            const shouldMove =
              !p.interactionPaused &&
              ps.yandereStunTimer <= 0 &&
              (ps.lureTarget
                ? tDist > 0.9
                : stealth.state === 'chasing' || stealth.state === 'searching'
                ? tDist > (seesPlayer ? 1.4 : 0.3)
                : !ps.hiding &&
                  dist > 1.52 &&
                  (p.chapter >= 4 || p.hiddenTension > 0.5 || !playerLookingAtHer));

            if (shouldMove) {
              const stealthFactor = ps.crouching ? 0.55 : 1.0;
              const backBoost = !playerLookingAtHer ? 1.24 : 0.94;
              const baseSpeed = ps.lureTarget
                ? 2.2
                : isChasingNow
                ? (0.95 + p.hiddenTension * 1.4 + p.chapter * 0.14 + (p.blackoutActive ? 0.35 : 0) + mad / 90) * muteFactor * lungeBoost
                : 0.36 + p.hiddenTension * 0.65;
              const speed = baseSpeed * stealthFactor * backBoost * dt;
              wr.yanderePos[0] = THREE.MathUtils.clamp(
                wr.yanderePos[0] + (dx / Math.max(0.01, tDist)) * speed,
                locDef.bounds.minX + 0.6,
                locDef.bounds.maxX - 0.6
              );
              wr.yanderePos[2] = THREE.MathUtils.clamp(
                wr.yanderePos[2] + (dz / Math.max(0.01, tDist)) * speed,
                locDef.bounds.minZ + 0.6,
                locDef.bounds.maxZ - 0.6
              );
              wr.yandereRig.setWalkPhase(timeSec * (isChasingNow ? 8.6 : 5.0), isChasingNow ? 0.95 : 0.5, timeSec);
            } else {
              wr.yandereRig.setWalkPhase(timeSec * (ps.yandereStunTimer > 0 ? 18 : 1.2), 0, timeSec);
            }
          }
          wr.yandereRig.group.position.set(wr.yanderePos[0], 0, wr.yanderePos[2]);
        }

        // Update 3D Red String of Fate tether when obsession/tension is high
        const sAttr = wr.redStringLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        sAttr.setXYZ(0, ps.x, 1.15, ps.z);
        sAttr.setXYZ(1, wr.yanderePos[0], 1.25, wr.yanderePos[2]);
        sAttr.needsUpdate = true;
        (wr.redStringLine.material as THREE.LineBasicMaterial).opacity =
          p.hiddenTension > 0.52 && !ps.hiding
            ? THREE.MathUtils.clamp((p.hiddenTension - 0.48) * 1.1, 0, 0.58)
            : 0;

        // Sanity / composure drain when chased or stared at closely; slow recovery while hidden
        ps.sanityAccum += dt;
        if (ps.sanityAccum >= 0.65 && !p.interactionPaused) {
          let sDelta = 0;
          if (ps.hiding) sDelta = 1.6;
          else if (isChasingNow && dist < 8) sDelta = -3.8;
          else if (dist < 4.5 && p.hiddenTension > 0.55) sDelta = -2.2;
          else if (dist > 9) sDelta = 0.8;
          if (sDelta !== 0) p.onSanityDrain?.(sDelta);
          ps.sanityAccum = 0;
        }

        // Tense catch ambush ONLY when genuinely chasing & very close
        if (
          !p.interactionPaused &&
          (!ps.hiding || stealth.sawHide) &&
          ps.yandereStunTimer <= 0 &&
          isChasingNow &&
          ps.yandereCatchCooldown <= 0 &&
          dist < 1.52 &&
          (p.chapter >= 4 || p.hiddenTension > 0.65) &&
          p.onYandereCatch
        ) {
          ps.yandereCatchCooldown = 14;
          p.onYandereCatch();
        }

        // Dynamic suspense audio tension + subtle fog crimson shift when close
        const proximityFactor = THREE.MathUtils.clamp(1 - dist / 13, 0, 1);
        soundEngine.updateTension(
          THREE.MathUtils.clamp(
            p.hiddenTension * 0.62 + proximityFactor * (0.28 + p.chapter * 0.06) * (ps.hiding ? 0.5 : 1),
            0,
            1
          )
        );
        if (wr.scene.fog instanceof THREE.FogExp2 && isChasingNow && dist < 8) {
          const targetFog = new THREE.Color('#2b0816');
          wr.scene.fog.color.lerp(targetFog, 0.024);
        }
      }

      // Subtle atmospheric indoor light flicker + power blackout horror events
      if (wr?.builtWorld?.flickerLights) {
        for (const fl of wr.builtWorld.flickerLights) {
          if (p.blackoutActive) {
            fl.intensity = Math.sin(timeSec * 42 + fl.position.x) > 0.92 ? 1.4 : 0.08;
          } else if (p.hiddenTension > 0.45 && Math.sin(timeSec * 29 + fl.position.x) > 0.94) {
            fl.intensity = 2.1;
          } else {
            fl.intensity = THREE.MathUtils.lerp(fl.intensity, p.location === 'yandere_home' ? 9.5 : 6.2, 0.25);
          }
        }
      }

      // Animate falling petals
      if (wr?.builtWorld?.petals && wr.builtWorld.petalData) {
        const pd = wr.builtWorld.petalData;
        for (let i = 0; i < pd.length; i++) {
          const item = pd[i];
          item.x += item.vx * dt;
          item.y += item.vy * dt;
          item.z += item.vz * dt;
          item.rot += dt * 1.4;
          if (item.y < 0.08) {
            item.y = 9 + Math.random() * 2;
            item.x = (Math.random() - 0.5) * 28;
            item.z = (Math.random() - 0.5) * 28;
          }
          _dummy.position.set(item.x, item.y, item.z);
          _dummy.rotation.set(item.rot, item.rot * 0.6, 0);
          _dummy.updateMatrix();
          wr.builtWorld.petals.setMatrixAt(i, _dummy.matrix);
        }
        wr.builtWorld.petals.instanceMatrix.needsUpdate = true;
      }

      // Gentle float for dust motes / fireflies & rising crimson ash
      if (wr?.builtWorld?.motes) {
        wr.builtWorld.motes.rotation.y += dt * 0.04;
      }
      if (wr?.builtWorld?.crimsonAsh) {
        const attr = wr.builtWorld.crimsonAsh.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let ay = attr.getY(i) + 0.55 * dt;
          if (ay > 4.2) ay = 0.08;
          attr.setY(i, ay);
        }
        attr.needsUpdate = true;
        wr.builtWorld.crimsonAsh.rotation.y += dt * 0.06;
      }

      // Animate night / late-chapter rain
      if (wr?.builtWorld?.rain) {
        const attr = wr.builtWorld.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let ry = attr.getY(i) - 14.5 * dt;
          if (ry < 0) ry = 13 + Math.random() * 2;
          attr.setY(i, ry);
        }
        attr.needsUpdate = true;
      }

      // Subtle pond shimmer
      if (wr?.builtWorld?.pondMesh) {
        const pm = wr.builtWorld.pondMesh.material as THREE.MeshStandardMaterial;
        pm.roughness = 0.05 + Math.sin(timeSec * 2.2) * 0.025;
      }

      // Clue orb, cassette tape & ending prop beacon animations
      if (wr?.builtWorld) {
        if (!endCfg) {
          for (const clue of locDef.clues) {
            const obj = wr.builtWorld.group.getObjectByName(`clue_${clue.id}`);
            if (obj) {
              const visible =
                p.chapter >= clue.minChapter &&
                (!clue.requireFlag || p.flags.includes(clue.requireFlag)) &&
                (!clue.hideIfFlag || !p.flags.includes(clue.hideIfFlag));
              obj.visible = visible;
              if (visible) {
                obj.position.y = 0.88 + Math.sin(timeSec * 3.1 + clue.pos[0]) * 0.1;
                obj.rotation.y += dt * 1.6;
              }
            }
          }
          for (const tape of CASSETTE_TAPES) {
            if (tape.location !== p.location) continue;
            const tObj = wr.builtWorld.group.getObjectByName(`tape_${tape.id}`);
            if (tObj) {
              const visible = p.chapter >= tape.minChapter && !p.flags.includes(`found_${tape.id}`);
              tObj.visible = visible;
              if (visible) {
                tObj.position.y = 0.72 + Math.sin(timeSec * 2.6 + tape.pos[2]) * 0.09;
                tObj.rotation.y += dt * 1.3;
              }
            }
          }
          if (p.houseObjects) {
            for (const ho of p.houseObjects) {
              const rObj = wr.builtWorld.group.getObjectByName(`houseobj_${ho.id}`);
              if (rObj) {
                const pulse = 1 + Math.sin(timeSec * 3.0 + ho.pos[0]) * 0.1;
                rObj.scale.set(pulse, pulse, 1);
              }
            }
          }
        } else {
          for (const ep of endCfg.props) {
            const done = p.endingCheckedIds.includes(ep.id);
            const ring = wr.builtWorld.group.getObjectByName(`endring_${ep.id}`);
            if (ring) {
              const pulse = 1 + Math.sin(timeSec * 4.2 + ep.pos[0]) * 0.1;
              ring.scale.set(pulse, pulse, 1);
              ring.visible = !done || ep.kind === 'train_gate';
            }
            const orb = wr.builtWorld.group.getObjectByName(`endorb_${ep.id}`);
            if (orb) {
              orb.visible = !done;
              orb.position.y = 0.92 + Math.sin(timeSec * 3.0) * 0.1;
              orb.rotation.y += dt * 1.9;
            }
          }
        }
      }

      // Camera choreography (with quick Look-Behind support!)
      const activeCamYaw = p.lookBehind ? ps.camYaw + Math.PI : ps.camYaw;
      const eyeH = (ps.crouching ? 1.12 : 1.56) * THREE.MathUtils.clamp(p.protagonist.heightCm / 170, 0.9, 1.1);

      // Subtle camera micro-tremor when very tense & close
      const yDist = wr ? Math.hypot(ps.x - wr.yanderePos[0], ps.z - wr.yanderePos[2]) : 99;
      const shake = yDist < 5 && p.hiddenTension > 0.55 ? (1 - yDist / 5) * 0.015 : 0;
      const sx = shake > 0 ? Math.sin(timeSec * 34) * shake : 0;
      const sy = shake > 0 ? Math.cos(timeSec * 28) * shake : 0;

      // Dynamic FOV surge & subtle Dutch angle tilt when sprinting/chased/low sanity
      const targetFov = (isChasingNow ? 69 : isSprinting && moving ? 66.5 : ps.hiding ? 54 : 62) + p.settings.fovOffset;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-5 * dt));
        camera.updateProjectionMatrix();
      }
      if (p.cameraMode === 'first_person') {
        const bob = speedNow > 0.4 ? Math.sin(ps.walkPhase) * (isSprinting ? 0.055 : 0.03) : 0;
        _camTarget.set(ps.x + sx, eyeH + bob + sy, ps.z);
        camera.position.lerp(_camTarget, 1 - Math.exp(-16 * dt));
        _lookTarget.set(
          ps.x + Math.sin(activeCamYaw) * 6,
          eyeH + Math.sin(ps.pitch) * 4.5,
          ps.z + Math.cos(activeCamYaw) * 6
        );
        camera.lookAt(_lookTarget);
      } else {
        const followDist = locDef.indoor ? 3.5 : 4.9;
        const camX = THREE.MathUtils.clamp(
          ps.x - Math.sin(activeCamYaw) * followDist,
          locDef.bounds.minX + 0.35,
          locDef.bounds.maxX - 0.35
        );
        const camZ = THREE.MathUtils.clamp(
          ps.z - Math.cos(activeCamYaw) * followDist,
          locDef.bounds.minZ + 0.35,
          locDef.bounds.maxZ - 0.35
        );
        _camTarget.set(camX + sx, (ps.crouching ? 2.15 : 2.55) - ps.pitch * 1.65 + sy, camZ);
        camera.position.lerp(_camTarget, 1 - Math.exp(-9 * dt));
        _lookTarget.set(
          ps.x + Math.sin(activeCamYaw) * 1.2,
          ps.crouching ? 1.05 : 1.32,
          ps.z + Math.cos(activeCamYaw) * 1.2
        );
        camera.lookAt(_lookTarget);
      }
      if (isChasingNow || p.sanity < 45) {
        camera.rotation.z += Math.sin(timeSec * 3.1) * ((isChasingNow ? 0.032 : 0.015));
      }

      // Phone flashlight follows view direction
      if (wr) {
        wr.flashlight.intensity = p.flashlightOn ? 14 : 0;
        wr.flashlight.position.set(ps.x, eyeH - 0.1, ps.z);
        wr.flashlight.target.position.set(
          ps.x + Math.sin(activeCamYaw) * 7,
          eyeH - 0.35 + Math.sin(ps.pitch) * 4,
          ps.z + Math.cos(activeCamYaw) * 7
        );
      }

      // Throttled UI state sync
      reportAccum += dt;
      if (reportAccum > 0.1) {
        reportAccum = 0;
        p.onStaminaChange?.(ps.stamina, ps.crouching);

        let best: { target: InteractableTarget; dist: number } | null = null;
        const consider = (target: InteractableTarget, tx: number, tz: number, maxDist: number) => {
          const d = Math.hypot(ps.x - tx, ps.z - tz);
          if (d <= maxDist && (!best || d < best.dist)) best = { target, dist: d };
        };

        if (endCfg) {
          for (const ep of endCfg.props) {
            const already = p.endingCheckedIds.includes(ep.id);
            if (!already || ep.kind === 'train_gate') {
              consider(
                { type: 'endprop', id: ep.id, label: ep.label, sublabel: ep.sublabel ?? 'Examinar' },
                ep.pos[0],
                ep.pos[2],
                ep.kind === 'train_gate' ? 3.2 : 2.5
              );
            }
          }
          if (wr && !endCfg.isVictory) {
            consider(
              { type: 'yandere', id: 'yandere', label: `${p.yandere.firstName}`, sublabel: 'Encarar' },
              wr.yanderePos[0],
              wr.yanderePos[2],
              3.3
            );
          }
        } else {
          for (const door of locDef.doors) {
            consider({ type: 'door', id: door.id, label: door.label, sublabel: 'Entrar' }, door.pos[0], door.pos[2], 2.5);
          }
          for (const clue of locDef.clues) {
            const visible =
              p.chapter >= clue.minChapter &&
              (!clue.requireFlag || p.flags.includes(clue.requireFlag)) &&
              (!clue.hideIfFlag || !p.flags.includes(clue.hideIfFlag));
            if (visible) {
              consider({ type: 'clue', id: clue.id, label: clue.label, sublabel: 'Examinar' }, clue.pos[0], clue.pos[2], 2.3);
            }
          }
          for (const tape of CASSETTE_TAPES) {
            if (tape.location === p.location && p.chapter >= tape.minChapter && !p.flags.includes(`found_${tape.id}`)) {
              consider({ type: 'tape', id: tape.id, label: `${tape.code}: ${tape.title}`, sublabel: 'Pegar Fita' }, tape.pos[0], tape.pos[2], 2.3);
            }
          }
          if (locDef.hidingSpots) {
            for (const hs of locDef.hidingSpots) {
              consider({ type: 'hide', id: hs.id, label: hs.label, sublabel: ps.hiding ? 'Sair' : 'Esconder' }, hs.pos[0], hs.pos[2], 2.2);
            }
          }
          if (p.houseObjects) {
            for (const ho of p.houseObjects) {
              consider({ type: 'houseprop', id: ho.id, label: ho.label, sublabel: ho.sublabel }, ho.pos[0], ho.pos[2], 1.75);
            }
          }
          if (wr) {
            for (const npc of wr.npcRigs) {
              consider(
                { type: 'npc', id: npc.id, label: NPC_PROFILES[npc.id].name, sublabel: 'Conversar' },
                npc.pos[0],
                npc.pos[2],
                2.5
              );
            }
            if (!p.hideYandere) {
              consider(
                { type: 'yandere', id: 'yandere', label: `${p.yandere.firstName} ${p.yandere.lastName}`, sublabel: 'Falar' },
                wr.yanderePos[0],
                wr.yanderePos[2],
                3.9
              );
            }
          }
        }

        const nextTarget = best ? (best as { target: InteractableTarget }).target : null;
        if (nextTarget?.id !== nearbyRef.current?.id || nextTarget?.type !== nearbyRef.current?.type) {
          nearbyRef.current = nextTarget;
          p.onNearbyTargetChange(nextTarget);
        }
        p.onPlayerMove?.([ps.x, 0, ps.z], ps.camYaw, wr ? [wr.yanderePos[0], 0, wr.yanderePos[2]] : undefined);
        p.onChaseStateChange?.(isChasingNow, currentYandereDist);
      }

      // Durante a conversa, enquadra o rosto de quem fala
      if (p.focusId && wr) {
        const npc = wr.npcRigs.find((n) => n.id === p.focusId);
        const target = p.focusId === 'yandere' ? wr.yanderePos : npc?.pos;
        const rig = p.focusId === 'yandere' ? wr.yandereRig : npc?.rig;
        if (target && rig) {
          const facing = Math.atan2(ps.x - target[0], ps.z - target[2]);
          rig.group.rotation.y = facing;
          if (wr.playerRig) wr.playerRig.group.visible = false;
          camera.position.set(target[0] + Math.sin(facing) * 1.25, 1.52, target[2] + Math.cos(facing) * 1.25);
          camera.lookAt(target[0], 1.27, target[2]);
        }
      }

      if (composerRef.current && p.settings.graphicsQuality === 'high') composerRef.current.render();
      else renderer.render(scene, camera);

      const counter = fpsCounter.current;
      counter.frames += 1;
      if (now - counter.since >= 500) {
        if (fpsRef.current) fpsRef.current.textContent = `${Math.round((counter.frames * 1000) / (now - counter.since))} FPS`;
        counter.frames = 0;
        counter.since = now;
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      const wr = worldRef.current;
      wr?.builtWorld?.dispose();
      wr?.playerRig?.dispose();
      wr?.yandereRig?.dispose();
      wr?.npcRigs.forEach((n) => n.rig.dispose());
      wr?.textures?.dispose();
      composerRef.current?.passes.forEach((pass) => pass.dispose?.());
      composerRef.current?.dispose();
      composerRef.current = null;
      renderer.dispose();
    };
  }, []);

  // Rebuild scene on location/time/character/ending updates
  useEffect(() => {
    const wr = worldRef.current;
    if (!wr || !wr.textures) return;

    const endCfg = endingId ? ENDING_3D_CONFIGS[endingId] : null;
    const lightCfg = LIGHTING_BY_TIME[timePeriod];
    const isDark = endCfg ? !endCfg.isVictory || timePeriod === 'night' : timePeriod === 'dusk' || timePeriod === 'night' || location === 'yandere_home';

    wr.scene.background = new THREE.Color(endCfg ? endCfg.fogColor : location === 'yandere_home' ? '#120c15' : lightCfg.sky);
    wr.scene.fog = new THREE.FogExp2(
      endCfg ? endCfg.fogColor : location === 'yandere_home' ? '#120c15' : lightCfg.fog,
      endCfg ? endCfg.fogDensity : LOCATIONS[location].indoor ? 0.045 : lightCfg.fogDensity * 0.85
    );
    wr.sunLight.color.set(endCfg ? endCfg.sunHex : lightCfg.sunColor);
    wr.sunLight.intensity = endCfg ? endCfg.sunIntensity : LOCATIONS[location].indoor ? lightCfg.sunIntensity * 0.55 : lightCfg.sunIntensity;
    wr.sunLight.position.set(...lightCfg.sunPos);
    wr.hemiLight.color.set(endCfg ? endCfg.ambientHex : lightCfg.hemiSky);
    wr.hemiLight.groundColor.set(endCfg ? endCfg.fogColor : lightCfg.hemiGround);
    wr.hemiLight.intensity = endCfg ? (endCfg.isVictory ? 0.72 : 0.42) : location === 'yandere_home' ? 0.35 : lightCfg.hemiIntensity;
    wr.renderer.toneMappingExposure = (endCfg ? endCfg.exposure : lightCfg.exposure) * propsRef.current.settings.brightness * BASE_EXPOSURE;

    if (wr.builtWorld) {
      wr.scene.remove(wr.builtWorld.group);
      wr.builtWorld.dispose();
    }
    wr.builtWorld = buildLocationWorld(location, timePeriod, wr.textures, isDark, chapter, {
      endingMode: Boolean(endCfg),
      isVictory: endCfg?.isVictory,
      barsLocked: endCfg?.barsLocked,
      bloodMoon: endCfg?.bloodMoon,
      redThreads: endCfg?.redThreads,
      obsessionLevel: endCfg ? 100 : obsessionLevel,
      endingProps: endCfg?.props,
      forceRain,
      decor: decorConfig,
      houseObjects: houseObjects?.map((ho) => ({ id: ho.id, pos: ho.pos })),
    });
    wr.scene.add(wr.builtWorld.group);

    if (wr.playerRig) {
      wr.scene.remove(wr.playerRig.group);
      wr.playerRig.dispose();
    }
    wr.playerRig = buildCharacterMesh(protagonist, wr.textures.contactShadow, false, 'curious');
    wr.scene.add(wr.playerRig.group);

    if (wr.yandereRig) {
      wr.scene.remove(wr.yandereRig.group);
      wr.yandereRig.dispose();
    }
    wr.yandereRig = buildCharacterMesh(yandere, wr.textures.contactShadow, true, endCfg ? (endCfg.isVictory ? 'hollow' : 'obsessed') : yandereExpression);
    const locDef = LOCATIONS[location];
    wr.yanderePos = endCfg ? [...endCfg.yandereStart] : [...(chapter % 2 === 0 ? locDef.yandereAltSpot : locDef.yandereSpot)];
    wr.yandereRig.group.position.set(...wr.yanderePos);
    wr.scene.add(wr.yandereRig.group);

    wr.npcRigs.forEach((n) => {
      wr.scene.remove(n.rig.group);
      n.rig.dispose();
    });
    wr.npcRigs = [];

    if (!endCfg) {
      (Object.keys(NPC_PROFILES) as NpcId[]).forEach((npcId) => {
        const profile = NPC_PROFILES[npcId];
        if (profile.schedule[timePeriod] === location && profile.posInLocation[location]) {
          const pos = profile.posInLocation[location]!;
          const cfg: CharacterConfig = {
            firstName: profile.name,
            lastName: '',
            hairColor: profile.hairColor,
            hairStyle: profile.hairStyle,
            eyeColor: profile.eyeColor,
            skinTone: profile.skinTone,
            heightCm: 172,
            outfit: 'uniform',
            outfitColor: profile.outfitColor,
            accessory: profile.accessory,
            personality: profile.role,
            voice: 'calm',
          };
          const rig = buildCharacterMesh(cfg, wr.textures!.contactShadow, npcId === 'mei' || npcId === 'keiko', 'curious');
          rig.group.position.set(...pos);
          wr.scene.add(rig.group);
          wr.npcRigs.push({ id: npcId, rig, pos });
        }
      });
    }
  }, [location, timePeriod, protagonist, yandere, chapter, endingId, forceRain, decorConfig?.curtainHex, decorConfig?.rugHex, decorConfig?.lightHex, decorConfig?.lampHex, decorConfig?.extraPlants, decorConfig?.extraRibbons]);

  // Brilho: ajusta a exposição sem reconstruir o cenário
  useEffect(() => {
    const wr = worldRef.current;
    if (!wr) return;
    const endCfg = endingId ? ENDING_3D_CONFIGS[endingId] : null;
    wr.renderer.toneMappingExposure = (endCfg ? endCfg.exposure : LIGHTING_BY_TIME[timePeriod].exposure) * settings.brightness * BASE_EXPOSURE;
  }, [settings.brightness, timePeriod, endingId]);

  // Qualidade gráfica: resolução, sombras e brilho difuso (bloom)
  useEffect(() => {
    const wr = worldRef.current;
    if (!wr || isSoftwareGl) return;
    const quality = settings.graphicsQuality;
    const ratio = Math.min(window.devicePixelRatio, quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2);
    wr.renderer.setPixelRatio(ratio);
    wr.sunLight.castShadow = quality !== 'low';
    if (quality === 'high' && !composerRef.current) {
      const size = wr.renderer.getSize(new THREE.Vector2());
      const composer = new EffectComposer(wr.renderer);
      composer.addPass(new RenderPass(wr.scene, wr.camera));
      composer.addPass(new UnrealBloomPass(size, 0.12, 0.3, 0.95));
      composer.addPass(new OutputPass());
      composerRef.current = composer;
    }
    composerRef.current?.setPixelRatio(ratio);
  }, [settings.graphicsQuality]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />

      {/* Mobile / Touch quick D-pad */}
      {!interactionPaused && (
        <div className="sm:hidden fixed bottom-24 left-4 z-20 grid grid-cols-3 gap-1 opacity-75">
          <div />
          <button
            type="button"
            onPointerDown={() => (virtualMoveRef.current.f = 1)}
            onPointerUp={() => (virtualMoveRef.current.f = 0)}
            onPointerLeave={() => (virtualMoveRef.current.f = 0)}
            className="w-10 h-10 bg-[#120f18]/90 border border-white/20 rounded-lg text-white text-xs"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => (virtualMoveRef.current.s = -1)}
            onPointerUp={() => (virtualMoveRef.current.s = 0)}
            onPointerLeave={() => (virtualMoveRef.current.s = 0)}
            className="w-10 h-10 bg-[#120f18]/90 border border-white/20 rounded-lg text-white text-xs"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => (virtualMoveRef.current.f = -1)}
            onPointerUp={() => (virtualMoveRef.current.f = 0)}
            onPointerLeave={() => (virtualMoveRef.current.f = 0)}
            className="w-10 h-10 bg-[#120f18]/90 border border-white/20 rounded-lg text-white text-xs"
          >
            ▼
          </button>
          <button
            type="button"
            onPointerDown={() => (virtualMoveRef.current.s = 1)}
            onPointerUp={() => (virtualMoveRef.current.s = 0)}
            onPointerLeave={() => (virtualMoveRef.current.s = 0)}
            className="w-10 h-10 bg-[#120f18]/90 border border-white/20 rounded-lg text-white text-xs"
          >
            ▶
          </button>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0b0a0e]/95 text-center p-6">
          <p className="text-sm text-[#e5dce0]">O contexto gráfico 3D foi interrompido. Restaurando cena...</p>
        </div>
      )}

      {/* Camera flash burst */}
      {flashBurst && (
        <div className="pointer-events-none absolute inset-0 bg-white/85 z-30 transition-opacity duration-150" />
      )}

      {/* Stealth Hiding Slit Overlay */}
      {settings.showFps && (
        <div ref={fpsRef} className="absolute bottom-1 right-2 text-[10px] text-white/80 tabular-nums pointer-events-none" />
      )}
      {isHiding && !interactionPaused && (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,4,8,0.92) 0%, rgba(6,4,8,0.18) 38%, rgba(6,4,8,0.18) 62%, rgba(6,4,8,0.92) 100%)',
          }}
        >
          <div className="pt-20 text-center text-xs tracking-wide text-[#8ce0cc]">
            Escondido · Pressione E para sair
          </div>
          <div className="pb-24 text-center text-[11px] text-[#c7d9d4]/75">
            Segure a respiração e ouça os passos dela lá fora...
          </div>
        </div>
      )}

      {/* Atmospheric vignette + heartbeat pulse when psychological tension spikes */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          hiddenTension > 0.6 || sanity < 40 ? 'animate-heartbeat-vignette' : ''
        }`}
        style={{
          background:
            sanity < 45
              ? 'radial-gradient(circle at center, rgba(14,4,10,0) 36%, rgba(88,4,22,0.92) 100%)'
              : 'radial-gradient(circle at center, rgba(10,6,14,0) 44%, rgba(22,3,12,0.92) 100%)',
          opacity: Math.min(0.95, 0.3 + hiddenTension * 0.55 + Math.max(0, (50 - sanity) / 90)),
        }}
      />
    </div>
  );
}
