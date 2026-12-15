import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useDevicePerformance } from '../hooks/useDevicePerformance';

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const ParticleFieldCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { particleCount, maxDpr, reducedMotion } = useDevicePerformance();
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    if (!checkWebGLAvailable()) {
      setWebglOk(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.z = 16;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const palette = [
      new THREE.Color('#22d3ee'),
      new THREE.Color('#3b82f6'),
      new THREE.Color('#8b5cf6'),
      new THREE.Color('#a855f7'),
    ];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 42;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let mouseX = 0;
    let mouseY = 0;
    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      if (!reducedMotion) {
        points.rotation.y = elapsed * 0.03 + mouseX * 0.14;
        points.rotation.x = Math.sin(elapsed * 0.15) * 0.04 - mouseY * 0.1;
      }
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [maxDpr, particleCount, reducedMotion]);

  if (!webglOk) return null;

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none fixed inset-0 -z-10 opacity-80 ${className}`}
      aria-hidden="true"
    />
  );
};

export const NeuralOrbCanvas: React.FC<{
  size?: 'hero' | 'mini';
  activePulse?: boolean;
  className?: string;
}> = ({ size = 'hero', activePulse = false, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { maxDpr, reducedMotion, lowPowerMode } = useDevicePerformance();
  const [webglOk, setWebglOk] = useState(true);
  const pulseRef = useRef(activePulse);
  pulseRef.current = activePulse;

  useEffect(() => {
    if (!checkWebGLAvailable()) {
      setWebglOk(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || (size === 'mini' ? 64 : 360);
    const height = container.clientHeight || (size === 'mini' ? 64 : 360);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / Math.max(height, 1), 0.1, 100);
    camera.position.z = size === 'mini' ? 4.2 : 5.2;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !lowPowerMode,
      powerPreference: lowPowerMode ? 'low-power' : 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Core glowing icosahedron
    const coreGeo = new THREE.IcosahedronGeometry(1.15, size === 'mini' ? 1 : 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#22d3ee'),
      emissive: new THREE.Color('#3b82f6'),
      emissiveIntensity: 0.9,
      metalness: 0.75,
      roughness: 0.18,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    // Outer geodesic wireframe shell
    const wireGeo = new THREE.IcosahedronGeometry(1.52, 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#a78bfa'),
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    group.add(wireMesh);

    // Orbital energy rings
    const ring1Geo = new THREE.TorusGeometry(1.92, 0.022, 12, 96);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.75,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 3;
    ring1.rotation.y = Math.PI / 6;
    group.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.15, 0.018, 12, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#c084fc'),
      transparent: true,
      opacity: 0.55,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI / 2.6;
    ring2.rotation.z = Math.PI / 4;
    group.add(ring2);

    // Orbiting neural nodes
    const nodeCount = size === 'mini' ? 16 : 48;
    const nodeGeo = new THREE.BufferGeometry();
    const nodePos = new Float32Array(nodeCount * 3);
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.72;
      nodePos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      nodePos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      nodePos[i * 3 + 2] = r * Math.cos(phi);
    }
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    const nodeMat = new THREE.PointsMaterial({
      size: size === 'mini' ? 0.09 : 0.065,
      color: new THREE.Color('#67e8f9'),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const nodes = new THREE.Points(nodeGeo, nodeMat);
    group.add(nodes);

    // Lighting
    const ambient = new THREE.AmbientLight('#94a3b8', 0.9);
    scene.add(ambient);
    const cyanLight = new THREE.PointLight('#22d3ee', 16, 15);
    cyanLight.position.set(3, 3, 4);
    scene.add(cyanLight);
    const violetLight = new THREE.PointLight('#a855f7', 14, 15);
    violetLight.position.set(-3, -2, 3);
    scene.add(violetLight);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (size === 'mini') return;
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let visible = true;
    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersection.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!visible) return;

      const t = clock.getElapsedTime();
      const speedMult = pulseRef.current ? 2.4 : 1;

      if (!reducedMotion) {
        coreMesh.rotation.y = t * 0.35 * speedMult;
        coreMesh.rotation.x = t * 0.2 * speedMult;
        wireMesh.rotation.y = -t * 0.22 * speedMult;
        wireMesh.rotation.z = t * 0.14;
        ring1.rotation.z = t * 0.45 * speedMult;
        ring2.rotation.y = -t * 0.38 * speedMult;
        nodes.rotation.y = t * 0.28;

        const scalePulse = pulseRef.current
          ? 1 + Math.sin(t * 7) * 0.07
          : 1 + Math.sin(t * 2) * 0.025;
        coreMesh.scale.setScalar(scalePulse);

        if (size === 'hero') {
          group.rotation.y += (pointerX * 0.35 - group.rotation.y) * 0.05;
          group.rotation.x += (pointerY * 0.25 - group.rotation.x) * 0.05;
          group.position.y = Math.sin(t * 1.4) * 0.12;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      intersection.disconnect();
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      renderer.dispose();
    };
  }, [lowPowerMode, maxDpr, reducedMotion, size]);

  if (!webglOk) {
    return (
      <div
        className={`flex items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 shadow-[0_0_50px_rgba(34,211,238,0.45)] ${className}`}
      >
        <div className="h-3/4 w-3/4 rounded-full border border-white/40 bg-white/10 backdrop-blur-md" />
      </div>
    );
  }

  return <div ref={containerRef} className={`relative ${className}`} aria-hidden="true" />;
};
