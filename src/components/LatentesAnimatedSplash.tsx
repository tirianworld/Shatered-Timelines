import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef, useState } from 'react';

interface LatentesAnimatedSplashProps {
  src: string;
  alt: string;
  className?: string;
}

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_screenUv;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_screenUv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D u_tex;
uniform float u_time;
uniform vec2 u_canvasSize;
uniform vec2 u_imageSize;

varying vec2 v_screenUv;

float ellipseWeight(vec2 uv, vec2 center, vec2 radius) {
  vec2 d = (uv - center) / radius;
  float r2 = dot(d, d);
  float w = smoothstep(1.0, 0.0, clamp(r2, 0.0, 1.0));
  return w * w;
}

// Curva orgánica de respiración: inhalación fluida y exhalación con breve pausa
float breathWave(float t, float period, float phase) {
  float s = sin((t / period) * 6.2831853 + phase);
  float normalized = 0.5 + 0.5 * s;
  return pow(normalized, 1.35) - 0.32;
}

void main() {
  float canvasAspect = u_canvasSize.x / max(u_canvasSize.y, 1.0);
  float imageAspect = u_imageSize.x / max(u_imageSize.y, 1.0);

  // Réplica exacta de CSS object-cover object-top
  vec2 uv = v_screenUv;
  if (canvasAspect < imageAspect) {
    float scale = canvasAspect / imageAspect;
    uv.x = (v_screenUv.x - 0.5) * scale + 0.5;
  } else {
    float scale = imageAspect / canvasAspect;
    uv.y = v_screenUv.y * scale;
  }

  vec2 warped = uv;

  // 1. SMURPH DRACO (arriba centro): respiración profunda + movimiento de alas
  float bDraco = breathWave(u_time, 3.8, 0.2);
  float bDracoWings = breathWave(u_time, 3.8, -0.35);
  float wDracoChest = ellipseWeight(uv, vec2(0.495, 0.205), vec2(0.145, 0.125));
  float wDracoHead = ellipseWeight(uv, vec2(0.495, 0.105), vec2(0.10, 0.085));
  float wDracoWingL = ellipseWeight(uv, vec2(0.22, 0.165), vec2(0.21, 0.135));
  float wDracoWingR = ellipseWeight(uv, vec2(0.78, 0.165), vec2(0.21, 0.135));

  warped.y += 0.0055 * bDraco * (wDracoChest + 0.65 * wDracoHead);
  warped.x -= 0.022 * bDraco * (uv.x - 0.495) * wDracoChest;
  warped.y += 0.0078 * bDracoWings * (wDracoWingL + wDracoWingR);
  warped.x += 0.0062 * bDracoWings * wDracoWingL;
  warped.x -= 0.0062 * bDracoWings * wDracoWingR;

  // 2. RAXXAR (centro izquierda): respiración poderosa de bestia acorazada
  float bRaxxar = breathWave(u_time, 3.1, 1.7);
  float wRaxxar = ellipseWeight(uv, vec2(0.355, 0.355), vec2(0.185, 0.12));
  float wRaxxarHead = ellipseWeight(uv, vec2(0.355, 0.29), vec2(0.11, 0.075));
  warped.y += 0.0062 * bRaxxar * (wRaxxar + 0.6 * wRaxxarHead);
  warped.x -= 0.024 * bRaxxar * (uv.x - 0.355) * wRaxxar;

  // 3. BARLED (centro derecha): respiración relajada de bardo + ligero vaivén
  float bBarled = breathWave(u_time, 3.5, 3.1);
  float wBarled = ellipseWeight(uv, vec2(0.685, 0.375), vec2(0.145, 0.115));
  float wBarledHead = ellipseWeight(uv, vec2(0.70, 0.305), vec2(0.095, 0.07));
  warped.y += 0.0050 * bBarled * (wBarled + 0.55 * wBarledHead);
  warped.x -= 0.018 * bBarled * (uv.x - 0.685) * wBarled;

  // 4. PROMETEO (abajo izquierda): respiración arcana pausada
  float bPrometeo = breathWave(u_time, 4.1, 4.4);
  float wPrometeo = ellipseWeight(uv, vec2(0.225, 0.585), vec2(0.135, 0.125));
  float wPrometeoHead = ellipseWeight(uv, vec2(0.24, 0.505), vec2(0.095, 0.075));
  warped.y += 0.0052 * bPrometeo * (wPrometeo + 0.55 * wPrometeoHead);
  warped.x -= 0.020 * bPrometeo * (uv.x - 0.225) * wPrometeo;

  // 5. KAIRON (frente centro): respiración tensa de combate
  float bKairon = breathWave(u_time, 2.85, 0.9);
  float wKairon = ellipseWeight(uv, vec2(0.505, 0.595), vec2(0.145, 0.135));
  float wKaironHead = ellipseWeight(uv, vec2(0.505, 0.515), vec2(0.11, 0.08));
  warped.y += 0.0064 * bKairon * (wKairon + 0.65 * wKaironHead);
  warped.x -= 0.025 * bKairon * (uv.x - 0.505) * wKairon;

  // 6. RAGNAVALDR (abajo derecha): respiración fiera de guerrero
  float bRag = breathWave(u_time, 3.3, 2.5);
  float wRag = ellipseWeight(uv, vec2(0.815, 0.59), vec2(0.155, 0.13));
  float wRagHead = ellipseWeight(uv, vec2(0.815, 0.51), vec2(0.105, 0.075));
  warped.y += 0.0062 * bRag * (wRag + 0.6 * wRagHead);
  warped.x -= 0.024 * bRag * (uv.x - 0.815) * wRag;

  warped = clamp(warped, vec2(0.001), vec2(0.999));
  vec4 color = texture2D(u_tex, warped);

  // Sutil palpitar luminoso en las llamas y runas mágicas
  float glowBlue = ellipseWeight(warped, vec2(0.325, 0.19), vec2(0.075, 0.06));
  float glowOrange = ellipseWeight(warped, vec2(0.655, 0.19), vec2(0.075, 0.06));
  float glowRune = ellipseWeight(warped, vec2(0.30, 0.43), vec2(0.16, 0.06));
  float glowGreen = ellipseWeight(warped, vec2(0.10, 0.56), vec2(0.075, 0.06));

  float firePulseA = 0.5 + 0.5 * sin(u_time * 3.6);
  float firePulseB = 0.5 + 0.5 * sin(u_time * 4.2 + 1.5);
  color.rgb += vec3(0.02, 0.07, 0.11) * glowBlue * firePulseA;
  color.rgb += vec3(0.10, 0.05, 0.01) * glowOrange * firePulseB;
  color.rgb += vec3(0.09, 0.015, 0.015) * glowRune * (0.5 + 0.5 * sin(u_time * 2.8 + 0.7));
  color.rgb += vec3(0.04, 0.09, 0.02) * glowGreen * firePulseA;

  gl_FragColor = color;
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const LatentesAnimatedSplash: React.FC<LatentesAnimatedSplashProps> = ({
  src,
  alt,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const posLoc = gl.getAttribLocation(program, 'a_position');
    const texLoc = gl.getUniformLocation(program, 'u_tex');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const canvasSizeLoc = gl.getUniformLocation(program, 'u_canvasSize');
    const imageSizeLoc = gl.getUniformLocation(program, 'u_imageSize');

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let disposed = false;
    let rafId = 0;
    let imageW = 937;
    let imageH = 1679;
    let textureLoaded = false;

    const syncCanvasSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = getVfxCanvasDpr();
      const w = Math.max(1, Math.round(parent.clientWidth * dpr));
      const h = Math.max(1, Math.round(parent.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const startTime = performance.now();

    const renderFrame = (now: number) => {
      if (disposed || !textureLoaded) return;
      syncCanvasSize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(texLoc, 0);
      gl.uniform1f(timeLoc, prefersReducedMotion ? 0 : (now - startTime) * 0.001);
      gl.uniform2f(canvasSizeLoc, canvas.width, canvas.height);
      gl.uniform2f(imageSizeLoc, imageW, imageH);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;
      imageW = img.naturalWidth || 937;
      imageH = img.naturalHeight || 1679;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      textureLoaded = true;
      setWebglReady(true);
      renderFrame(performance.now());
    };
    img.src = src;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (textureLoaded && prefersReducedMotion) {
              renderFrame(performance.now());
            }
          })
        : null;
    if (resizeObserver && canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [src]);

  return (
    <div className={`relative w-full h-full ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`w-full h-full object-cover object-top transition-opacity duration-300 ${
          webglReady ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-300 ${
          webglReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
