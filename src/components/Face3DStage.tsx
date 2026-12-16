'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Pause, Play, Rotate3d, RotateCcw, Sparkles } from '@/components/Icons';
import {
  ANGLE_PRESETS,
  createStudioEnvironment,
  EXPRESSION_TARGETS,
  loadReal3DFace,
  type CameraAnglePreset,
  type ExpressionPreset,
  type FaceMaterialPreset,
  type LoadedFaceHandle,
} from '@/lib/faceGeometry';

const ANGLE_OPTIONS: Array<{ key: CameraAnglePreset; label: string }> = [
  { key: 'front', label: '正视' },
  { key: 'left45', label: '左 45°' },
  { key: 'right45', label: '右 45°' },
  { key: 'top', label: '俯视' },
  { key: 'closeup', label: '特写' },
];

const EXPRESSION_OPTIONS: Array<{ key: ExpressionPreset; label: string }> = [
  { key: 'neutral', label: '自然' },
  { key: 'smile', label: '微笑' },
  { key: 'curious', label: '挑眉' },
  { key: 'wink', label: '眨眼' },
];

const MATERIAL_OPTIONS: Array<{ key: FaceMaterialPreset; label: string }> = [
  { key: 'pbr', label: '写实 PBR' },
  { key: 'hologram', label: '全息线框' },
  { key: 'chrome', label: '液态金属' },
  { key: 'cyber', label: '赛博光影' },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapRadians(angle: number): number {
  let result = angle;
  while (result > Math.PI) result -= Math.PI * 2;
  while (result < -Math.PI) result += Math.PI * 2;
  return result;
}

export function Face3DStage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [materialPreset, setMaterialPreset] = useState<FaceMaterialPreset>('pbr');
  const [anglePreset, setAnglePreset] = useState<CameraAnglePreset>('front');
  const [expression, setExpression] = useState<ExpressionPreset>('neutral');
  const [followCursor, setFollowCursor] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hud, setHud] = useState({ yawDeg: 0, pitchDeg: 0, fps: 60 });

  const faceRef = useRef<LoadedFaceHandle | null>(null);
  const ctrlRef = useRef({
    yaw: ANGLE_PRESETS.front.yaw,
    pitch: ANGLE_PRESETS.front.pitch,
    distance: ANGLE_PRESETS.front.distance,
    pointerX: 0,
    pointerY: 0,
    followCursor: true,
    expression: 'neutral' as ExpressionPreset,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    ctrlRef.current.followCursor = followCursor;
  }, [followCursor]);

  useEffect(() => {
    ctrlRef.current.expression = expression;
  }, [expression]);

  useEffect(() => {
    faceRef.current?.applyMaterialPreset(materialPreset);
  }, [materialPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoading(false);
      setWebglError('当前浏览器暂不支持 WebGL，可点击右上角翻转查看开发者名片。');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTarget = createStudioEnvironment(renderer);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.02, ctrlRef.current.distance);

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.0);
    keyLight.position.set(2.8, 3.2, 4.2);
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    fillLight.position.set(-3.5, 1.2, 2.4);
    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 1.5);
    rimLight.position.set(0.3, 2.2, -3.8);
    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(keyLight, fillLight, rimLight, ambient);

    const updateSize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    const onWindowPointerMove = (event: PointerEvent) => {
      if (!ctrlRef.current.followCursor || ctrlRef.current.dragging) return;
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      ctrlRef.current.pointerX = clamp((event.clientX - cx) / Math.max(rect.width * 0.9, 180), -1, 1);
      ctrlRef.current.pointerY = clamp((event.clientY - cy) / Math.max(rect.height * 0.9, 180), -1, 1);
    };
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });

    let cancelled = false;
    loadReal3DFace(renderer, '/models/facecap.glb', materialPreset)
      .then((handle) => {
        if (cancelled) {
          handle.dispose();
          return;
        }
        faceRef.current = handle;
        scene.add(handle.root);
        setLoading(false);
      })
      .catch((err) => {
        console.error('[Face3DStage] loadReal3DFace failed:', err);
        if (!cancelled) {
          setLoading(false);
          setWebglError('3D 模型加载失败，请刷新重试。');
        }
      });

    const current = {
      yaw: ctrlRef.current.yaw,
      pitch: ctrlRef.current.pitch,
      distance: ctrlRef.current.distance,
    };

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    let frameCount = 0;
    let nextBlinkAt = 2.6;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      frameCount += 1;
      hudTimer += dt;

      const c = ctrlRef.current;
      const elapsed = now * 0.001;
      const damp = 1 - Math.exp(-8.5 * dt);

      const followYaw = c.followCursor && !c.dragging ? c.pointerX * 0.42 : 0;
      const followPitch = c.followCursor && !c.dragging ? c.pointerY * 0.22 : 0;
      const idleSway = c.followCursor && !c.dragging ? Math.sin(elapsed * 0.85) * 0.06 : 0;

      current.yaw += (c.yaw + followYaw + idleSway - current.yaw) * damp;
      current.pitch += (clamp(c.pitch + followPitch, -0.58, 0.58) - current.pitch) * damp;
      current.distance += (c.distance - current.distance) * damp;

      const face = faceRef.current;
      if (face) {
        face.headPivot.rotation.y = current.yaw;
        face.headPivot.rotation.x = current.pitch;
        face.headPivot.position.y = Math.sin(elapsed * 1.6) * 0.015;

        face.auraGroup.rotation.z = elapsed * 0.14;
        face.particles.rotation.z = -elapsed * 0.05;

        // Build combined ARKit 52-blendshape target weights (expression + gaze + natural blink)
        const weights: Record<string, number> = { ...EXPRESSION_TARGETS[c.expression] };

        const gx = c.followCursor ? c.pointerX : 0;
        const gy = c.followCursor ? c.pointerY : 0;
        if (gx > 0) {
          weights.eyeLookOut_L = Math.min(0.75, gx * 0.65);
          weights.eyeLookIn_R = Math.min(0.75, gx * 0.65);
        } else if (gx < 0) {
          weights.eyeLookIn_L = Math.min(0.75, -gx * 0.65);
          weights.eyeLookOut_R = Math.min(0.75, -gx * 0.65);
        }
        if (gy < 0) {
          weights.eyeLookUp_L = Math.min(0.65, -gy * 0.6);
          weights.eyeLookUp_R = Math.min(0.65, -gy * 0.6);
        } else if (gy > 0) {
          weights.eyeLookDown_L = Math.min(0.65, gy * 0.6);
          weights.eyeLookDown_R = Math.min(0.65, gy * 0.6);
        }

        // Periodic natural eye blink
        if (elapsed > nextBlinkAt + 0.18) {
          nextBlinkAt = elapsed + 2.8 + (Math.sin(elapsed * 13.7) * 0.5 + 0.5) * 2.4;
        }
        if (elapsed >= nextBlinkAt && elapsed <= nextBlinkAt + 0.18) {
          const blink = Math.sin(((elapsed - nextBlinkAt) / 0.18) * Math.PI);
          weights.eyeBlink_L = Math.max(weights.eyeBlink_L ?? 0, blink);
          weights.eyeBlink_R = Math.max(weights.eyeBlink_R ?? 0, blink);
        }

        face.updateMorphs(weights, 1 - Math.exp(-12 * dt));
      }

      camera.position.z = current.distance;
      camera.lookAt(0, 0.02, 0);
      renderer.render(scene, camera);

      if (hudTimer >= 0.25) {
        const fps = Math.round(frameCount / hudTimer);
        setHud({
          yawDeg: Math.round((wrapRadians(current.yaw) * 180) / Math.PI),
          pitchDeg: Math.round((current.pitch * 180) / Math.PI),
          fps: clamp(fps, 1, 144),
        });
        frameCount = 0;
        hudTimer = 0;
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onWindowPointerMove);
      resizeObserver.disconnect();
      faceRef.current?.dispose();
      faceRef.current = null;
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyAngle = (preset: CameraAnglePreset) => {
    setAnglePreset(preset);
    const cfg = ANGLE_PRESETS[preset];
    ctrlRef.current.yaw = cfg.yaw;
    ctrlRef.current.pitch = cfg.pitch;
    ctrlRef.current.distance = cfg.distance;
  };

  const resetView = () => {
    ctrlRef.current.pointerX = 0;
    ctrlRef.current.pointerY = 0;
    setFollowCursor(true);
    setExpression('neutral');
    applyAngle('front');
  };

  return (
    <div className="flip-scene w-full">
      <div className={`flip-card relative min-h-[480px] w-full ${flipped ? 'is-flipped' : ''}`}>
        {/* Front Face: Real 3D GLB + 52 ARKit Blendshapes Stage */}
        <div
          className={`flip-face relative flex min-h-[480px] flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[radial-gradient(circle_at_50%_20%,rgba(45,212,191,0.16),transparent_60%),#0f172a] shadow-xl ${
            flipped ? 'pointer-events-none z-0' : 'z-10'
          }`}
        >
          {/* Top HUD */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-4">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/75 px-3 py-1 text-[11px] font-mono text-slate-300 backdrop-blur-md">
              <Eye className="h-3.5 w-3.5 text-teal-400" />
              <span>Yaw {hud.yawDeg}°</span>
              <span>·</span>
              <span>Pitch {hud.pitchDeg}°</span>
              <span>·</span>
              <span className="text-teal-400">{hud.fps} FPS</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFollowCursor((prev) => !prev)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/75 text-slate-300 backdrop-blur-md transition hover:border-teal-400 hover:text-white"
                title={followCursor ? '暂停鼠标跟随' : '开启鼠标跟随'}
              >
                {followCursor ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={resetView}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/75 text-slate-300 backdrop-blur-md transition hover:border-teal-400 hover:text-white"
                title="复位视角与表情"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/50 bg-slate-950/80 px-3 py-1 text-xs font-medium text-teal-300 backdrop-blur-md transition hover:bg-teal-500 hover:text-slate-950"
              >
                <Rotate3d className="h-3.5 w-3.5" />
                <span>翻转背面</span>
              </button>
            </div>
          </div>

          {/* 3D WebGL Canvas */}
          <div className="relative h-[356px] w-full sm:h-[372px]">
            {loading && !webglError && (
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center text-xs text-slate-400">
                <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-700 border-t-teal-400" />
                <span className="mt-3">正在解码 3D GLB 模型与 KTX2 纹理...</span>
              </div>
            )}
            {webglError ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center text-sm text-slate-300">
                <Sparkles className="h-8 w-8 text-teal-400" />
                <p className="mt-3">{webglError}</p>
              </div>
            ) : (
              <div
                ref={mountRef}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  ctrlRef.current.dragging = true;
                  ctrlRef.current.lastX = event.clientX;
                  ctrlRef.current.lastY = event.clientY;
                }}
                onPointerMove={(event) => {
                  if (!ctrlRef.current.dragging) return;
                  const dx = event.clientX - ctrlRef.current.lastX;
                  const dy = event.clientY - ctrlRef.current.lastY;
                  ctrlRef.current.lastX = event.clientX;
                  ctrlRef.current.lastY = event.clientY;
                  ctrlRef.current.yaw += dx * 0.012;
                  ctrlRef.current.pitch = clamp(ctrlRef.current.pitch + dy * 0.008, -0.55, 0.55);
                }}
                onPointerUp={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                  ctrlRef.current.dragging = false;
                }}
                onPointerCancel={() => {
                  ctrlRef.current.dragging = false;
                }}
                onWheel={(event) => {
                  event.preventDefault();
                  ctrlRef.current.distance = clamp(ctrlRef.current.distance + event.deltaY * 0.0022, 2.0, 4.8);
                }}
                className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
              />
            )}
          </div>

          {/* Bottom Controls */}
          <div className="z-20 space-y-2 border-t border-slate-800 bg-slate-950/85 px-4 py-3 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {ANGLE_OPTIONS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => applyAngle(item.key)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      anglePreset === item.key
                        ? 'bg-teal-500 text-slate-950'
                        : 'border border-slate-700/80 bg-slate-900 text-slate-300 hover:border-teal-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span className="hidden text-[11px] text-slate-400 sm:inline">真 3D 网格 · 360° 拖拽 · 滚轮缩放</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {EXPRESSION_OPTIONS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setExpression(item.key)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      expression === item.key
                        ? 'border border-amber-400/70 bg-amber-500/15 text-amber-300'
                        : 'border border-slate-700/80 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MATERIAL_OPTIONS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setMaterialPreset(item.key)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      materialPreset === item.key
                        ? 'border border-teal-400/70 bg-teal-500/15 text-teal-300'
                        : 'border border-slate-700/80 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Back Face: 3D Flipped Developer Profile Card */}
        <div
          className={`flip-face flip-face-back absolute inset-0 flex flex-col justify-between rounded-3xl border border-[var(--accent)]/40 bg-[var(--surface)] p-6 shadow-xl ${
            flipped ? 'pointer-events-auto z-20' : 'pointer-events-none z-0'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                  3D 交互背面名片
                </div>
                <h2 className="mt-2 text-xl font-bold text-[var(--text)]">冉佳音</h2>
                <p className="text-xs text-[var(--text-muted)]">Frontend & Full-Stack Engineer · 河南大学软件工程本科</p>
              </div>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Rotate3d className="h-3.5 w-3.5" />
                <span>返回 3D 视图</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Next.js 15',
                'React 19',
                'TypeScript',
                'Vue / uni-app',
                'Three.js / WebGL',
                'ARKit Blendshapes',
                'Zustand',
                'Spring Boot',
              ].map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--text)]"
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="text-xs font-semibold text-[var(--text)]">当前真 3D 交互人脸实现要点</div>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                <li>• 真实 GLB 3D 网格 + Meshopt 压缩解码 + KTX2 GPU 压缩纹理（332KB 轻量化加载，支持 360° 无死角旋转）。</li>
                <li>• 实时驱动 52 组 ARKit 面部形变目标（Morph Targets），实现自然眨眼、鼠标视线追踪与微笑/挑眉/眨眼实时表情切换。</li>
                <li>• PMREM 摄影棚反射环境 + 4 套实时材质切换（写实 PBR / 全息线框 / 液态金属 / 赛博光影），卸载时完整回收显存。</li>
              </ul>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
            <span>联系方式：rjiayin0225@163.com</span>
            <span className="font-mono text-[var(--accent)]">GLTF + KTX2 + 52 Blendshapes</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Face3DStage;
