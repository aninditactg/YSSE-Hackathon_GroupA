"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useScan } from "./ScanContext";

interface Fingerprint3DProps {
  scanning?: boolean;
}

type Point = [number, number, number];

function createRidges(): Point[][] {
  const ridges: Point[][] = [];

  for (let i = 0; i < 17; i++) {
    const points: Point[] = [];

    const radiusX = 0.14 + i * 0.078;
    const radiusY = 0.22 + i * 0.096;

    const start = -1.18 + i * 0.012;
    const end = Math.PI + 1.08 - i * 0.018;

    for (let j = 0; j <= 100; j++) {
      const angle = start + (end - start) * (j / 100);

      const y = radiusY * Math.sin(angle);

      const x =
        radiusX * Math.cos(angle) +
        0.12 * Math.sin(y * 2.1) -
        0.08 * y;

      const z =
        0.32 *
        Math.max(0, 1 - (x * x + y * y) / 5);

      points.push([x, y, z]);
    }

    ridges.push(points);
  }

  // Lower fingerprint ridges
  for (let i = 0; i < 6; i++) {
    const points: Point[] = [];

    for (let j = 0; j <= 60; j++) {
      const t = j / 60;

      const x = -0.72 + t * 1.44;

      const y =
        -1.15 -
        i * 0.105 +
        0.24 * Math.sin(t * Math.PI);

      points.push([x, y, 0.08]);
    }

    ridges.push(points);
  }

  return ridges;
}

const RIDGES = createRidges();

export default function Fingerprint3D({
  scanning,
}: Fingerprint3DProps) {
  const { isScanning } = useScan();
  const activeScanning = scanning ?? isScanning;
  const containerRef = useRef<HTMLDivElement>(null);
  const scanningRef = useRef(activeScanning);

  useEffect(() => {
  scanningRef.current = activeScanning;
}, [activeScanning]);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let cleanup: (() => void) | undefined;

    function initialize() {
      cleanup?.();
      cleanup = undefined;

      if (!container || motionQuery.matches) {
        return;
      }

      const canvas = document.createElement("canvas");

      const context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
      });

      if (!context) return;

      let renderer: THREE.WebGLRenderer;

      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          context,
          alpha: true,
          antialias: true,
        });
      } catch {
        return;
      }

      // Scene setup
      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(
        40,
        1,
        0.1,
        100
      );

      camera.position.z = 6.5;

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.5)
      );

      renderer.setClearColor(0x000000, 0);

      renderer.outputColorSpace = THREE.SRGBColorSpace;

      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.position = "absolute";
      canvas.style.inset = "0";
      canvas.style.pointerEvents = "none";

      canvas.setAttribute("aria-hidden", "true");

      container.appendChild(canvas);

      const fallback = container.querySelector("svg");

      // Fingerprint group
      const fingerprint = new THREE.Group();

      scene.add(fingerprint);

      // Glass appearance
      const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x9bdcff,
        metalness: 0.18,
        roughness: 0.16,
        transparent: true,
        opacity: 0.94,
        transmission: 0.18,
        thickness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        emissive: 0x164e70,
        emissiveIntensity: 0.35,
      });

      const geometries: THREE.BufferGeometry[] = [];

      // Generate fingerprint geometry
      RIDGES.forEach((ridge) => {
        const points = ridge.map(
          ([x, y, z]) => new THREE.Vector3(x, y, z)
        );

        const curve = new THREE.CatmullRomCurve3(points);

        const geometry = new THREE.TubeGeometry(
          curve,
          100,
          0.025,
          8,
          false
        );

        geometries.push(geometry);

        const mesh = new THREE.Mesh(
          geometry,
          glassMaterial
        );

        fingerprint.add(mesh);
      });

      // Lighting
      const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.2
      );

      scene.add(ambientLight);

      const mainLight = new THREE.DirectionalLight(
        0xd9f3ff,
        3
      );

      mainLight.position.set(3, 5, 5);

      scene.add(mainLight);

      const blueLight = new THREE.PointLight(
        0x63c9ff,
        14,
        12
      );

      blueLight.position.set(-2, 1, 3);

      scene.add(blueLight);

      const rimLight = new THREE.DirectionalLight(
        0x62e9ff,
        2
      );

      rimLight.position.set(-4, -2, 3);

      scene.add(rimLight);

      // Scanning light
      const scanGeometry = new THREE.PlaneGeometry(
        3.2,
        0.025
      );

      const scanMaterial = new THREE.MeshBasicMaterial({
        color: 0x70f5ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const scanLine = new THREE.Mesh(
        scanGeometry,
        scanMaterial
      );

      scanLine.position.z = 0.45;
      scanLine.visible = false;

      fingerprint.add(scanLine);

      const scanLight = new THREE.PointLight(
        0x80f8ff,
        0,
        3
      );

      fingerprint.add(scanLight);

      // Responsive sizing
      function resize() {
        if (!container) return;

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;

        camera.position.z =
          6.5 / Math.min(1, camera.aspect);

        camera.updateProjectionMatrix();

        renderer.setSize(width, height, false);
      }

      resize();

      const resizeObserver = new ResizeObserver(resize);

      resizeObserver.observe(container);

      // Pointer interaction
      let targetX = 0;
      let targetY = 0;

      function handlePointerMove(event: PointerEvent) {
        if (!container) return;

        const rect = container.getBoundingClientRect();

        targetX =
          ((event.clientX - rect.left) / rect.width - 0.5) *
          0.45;

        targetY =
          ((event.clientY - rect.top) / rect.height - 0.5) *
          0.35;
      }

      function resetPointer() {
        targetX = 0;
        targetY = 0;
      }

      container.addEventListener(
        "pointermove",
        handlePointerMove
      );

      container.addEventListener(
        "pointerleave",
        resetPointer
      );

      // Animation and performance control
      let animationId = 0;
      let isVisible = false;
      let disposed = false;
      let contextLost = false;

      function animate(time: number) {
        animationId = 0;

        if (
          disposed ||
          !isVisible ||
          document.hidden ||
          contextLost
        ) {
          return;
        }

        const elapsed = time * 0.001;

        fingerprint.rotation.y +=
          (targetX - fingerprint.rotation.y) * 0.06;

        fingerprint.rotation.x +=
          (-targetY - fingerprint.rotation.x) * 0.06;

        fingerprint.position.y =
          Math.sin(elapsed * 1.3) * 0.055;

        blueLight.position.x =
          Math.sin(elapsed * 0.7) * 2.5;

        // Activate scanning animation during checks
        if (scanningRef.current) {
          scanLine.visible = true;

          scanLine.position.y =
            1.85 - ((elapsed * 1.8) % 3.7);

          scanLight.position.set(
            0,
            scanLine.position.y,
            0.8
          );

          scanLight.intensity = 4;

          glassMaterial.emissiveIntensity = 0.65;
        } else {
          scanLine.visible = false;
          scanLight.intensity = 0;

          glassMaterial.emissiveIntensity = 0.35;
        }

        renderer.render(scene, camera);

        if (fallback) {
          fallback.style.display = "none";
        }

        animationId = requestAnimationFrame(animate);
      }

      function startRendering() {
        if (
          !animationId &&
          isVisible &&
          !disposed &&
          !document.hidden &&
          !contextLost
        ) {
          animationId = requestAnimationFrame(animate);
        }
      }

      function stopRendering() {
        cancelAnimationFrame(animationId);
        animationId = 0;
      }

      // Stop rendering when off-screen
      const observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;

          if (isVisible) {
            startRendering();
          } else {
            stopRendering();
          }
        }
      );

      observer.observe(container);

      function handleVisibility() {
        if (document.hidden) {
          stopRendering();
        } else {
          startRendering();
        }
      }

      document.addEventListener(
        "visibilitychange",
        handleVisibility
      );

      function handleContextLost(event: Event) {
        event.preventDefault();

        contextLost = true;

        stopRendering();

        if (fallback) {
          fallback.style.display = "block";
        }
      }

      function handleContextRestored() {
        contextLost = false;
        startRendering();
      }

      canvas.addEventListener(
        "webglcontextlost",
        handleContextLost
      );

      canvas.addEventListener(
        "webglcontextrestored",
        handleContextRestored
      );

      // Release GPU resources
      cleanup = () => {
        disposed = true;

        stopRendering();

        observer.disconnect();
        resizeObserver.disconnect();

        container.removeEventListener(
          "pointermove",
          handlePointerMove
        );

        container.removeEventListener(
          "pointerleave",
          resetPointer
        );

        document.removeEventListener(
          "visibilitychange",
          handleVisibility
        );

        canvas.removeEventListener(
          "webglcontextlost",
          handleContextLost
        );

        canvas.removeEventListener(
          "webglcontextrestored",
          handleContextRestored
        );

        geometries.forEach((geometry) => {
          geometry.dispose();
        });

        glassMaterial.dispose();
        scanGeometry.dispose();
        scanMaterial.dispose();

        scene.clear();

        renderer.dispose();

        canvas.remove();

        if (fallback) {
          fallback.style.display = "block";
        }
      };
    }

    initialize();

    motionQuery.addEventListener("change", initialize);

    return () => {
      motionQuery.removeEventListener(
        "change",
        initialize
      );

      cleanup?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        maxWidth: "440px",
        aspectRatio: "1 / 1",
        margin: "0 auto",
        overflow: "hidden",
      }}
    >
      {/* Static fallback for reduced motion and WebGL failure */}
      <svg
        viewBox="-2.3 -2.3 4.6 4.6"
        width="100%"
        height="100%"
        fill="none"
        aria-hidden="true"
        style={{
          display: "block",
          color: "var(--teal)",
        }}
      >
        {RIDGES.map((ridge, index) => (
          <polyline
            key={index}
            points={ridge
              .map(([x, y]) => `${x.toFixed(5)},${(-y).toFixed(5)}`)
              .join(" ")}
            stroke="currentColor"
            strokeWidth="0.045"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
}
