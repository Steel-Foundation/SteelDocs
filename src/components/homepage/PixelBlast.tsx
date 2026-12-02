import * as React from 'react';
import { useEffect, useRef } from 'react';

type PixelBlastVariant = 'square' | 'circle' | 'triangle' | 'diamond';






type PixelBlastProps = {
  variant?: PixelBlastVariant;
  pixelSize?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
  antialias?: boolean;
  patternScale?: number;
  patternDensity?: number;
  liquid?: boolean;
  liquidStrength?: number;
  liquidRadius?: number;
  pixelSizeJitter?: number;
  enableRipples?: boolean;
  rippleIntensityScale?: number;
  rippleThickness?: number;
  rippleSpeed?: number;
  liquidWobbleSpeed?: number;
  autoPauseOffscreen?: boolean;
  speed?: number;
  transparent?: boolean;
  edgeFade?: number;
  noiseAmount?: number;
};





const SHAPE_MAP: Record<PixelBlastVariant, number> = {
  square: 0,
  circle: 1,
  triangle: 2,
  diamond: 3
};

const VERTEX_SRC = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;
const FRAGMENT_SRC = `#version 300 es
precision highp float;

uniform vec3  uColor;
uniform vec2  uResolution;
uniform float uTime;
uniform float uPixelSize;
uniform float uScale;
uniform float uDensity;
uniform float uPixelJitter;


uniform float uEdgeFade;

uniform int   uShapeType;
const int SHAPE_SQUARE   = 0;
const int SHAPE_CIRCLE   = 1;
const int SHAPE_TRIANGLE = 2;
const int SHAPE_DIAMOND  = 3;

out vec4 fragColor;

float Bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x / 2. + a.y * a.y * .75);
}
#define Bayer4(a) (Bayer2(.5*(a))*0.25 + Bayer2(a))
#define Bayer8(a) (Bayer4(.5*(a))*0.25 + Bayer2(a))

#define FBM_OCTAVES     5
#define FBM_LACUNARITY  1.25
#define FBM_GAIN        1.0

float hash11(float n){ return fract(sin(n)*43758.5453); }

float vnoise(vec3 p){
  vec3 ip = floor(p);
  vec3 fp = fract(p);
  float n000 = hash11(dot(ip + vec3(0.0,0.0,0.0), vec3(1.0,57.0,113.0)));
  float n100 = hash11(dot(ip + vec3(1.0,0.0,0.0), vec3(1.0,57.0,113.0)));
  float n010 = hash11(dot(ip + vec3(0.0,1.0,0.0), vec3(1.0,57.0,113.0)));
  float n110 = hash11(dot(ip + vec3(1.0,1.0,0.0), vec3(1.0,57.0,113.0)));
  float n001 = hash11(dot(ip + vec3(0.0,0.0,1.0), vec3(1.0,57.0,113.0)));
  float n101 = hash11(dot(ip + vec3(1.0,0.0,1.0), vec3(1.0,57.0,113.0)));
  float n011 = hash11(dot(ip + vec3(0.0,1.0,1.0), vec3(1.0,57.0,113.0)));
  float n111 = hash11(dot(ip + vec3(1.0,1.0,1.0), vec3(1.0,57.0,113.0)));
  vec3 w = fp*fp*fp*(fp*(fp*6.0-15.0)+10.0);
  float x00 = mix(n000, n100, w.x);
  float x10 = mix(n010, n110, w.x);
  float x01 = mix(n001, n101, w.x);
  float x11 = mix(n011, n111, w.x);
  float y0  = mix(x00, x10, w.y);
  float y1  = mix(x01, x11, w.y);
  return mix(y0, y1, w.z) * 2.0 - 1.0;
}

float fbm2(vec2 uv, float t){
  vec3 p = vec3(uv * uScale, t);
  float amp = 1.0;
  float freq = 1.0;
  float sum = 1.0;
  for (int i = 0; i < FBM_OCTAVES; ++i){
    sum  += amp * vnoise(p * freq);
    freq *= FBM_LACUNARITY;
    amp  *= FBM_GAIN;
  }
  return sum * 0.5 + 0.5;
}

float maskCircle(vec2 p, float cov){
  float r = sqrt(cov) * .25;
  float d = length(p - 0.5) - r;
  float aa = 0.5 * fwidth(d);
  return cov * (1.0 - smoothstep(-aa, aa, d * 2.0));
}

float maskTriangle(vec2 p, vec2 id, float cov){
  bool flip = mod(id.x + id.y, 2.0) > 0.5;
  if (flip) p.x = 1.0 - p.x;
  float r = sqrt(cov);
  float d  = p.y - r*(1.0 - p.x);
  float aa = fwidth(d);
  return cov * clamp(0.5 - d/aa, 0.0, 1.0);
}

float maskDiamond(vec2 p, float cov){
  float r = sqrt(cov) * 0.564;
  return step(abs(p.x - 0.49) + abs(p.y - 0.49), r);
}

void main(){
  float pixelSize = uPixelSize;
  vec2 fragCoord = gl_FragCoord.xy - uResolution * .5;
  float aspectRatio = uResolution.x / uResolution.y;

  vec2 pixelId = floor(fragCoord / pixelSize);
  vec2 pixelUV = fract(fragCoord / pixelSize);

  float cellPixelSize = 8.0 * pixelSize;
  vec2 cellId = floor(fragCoord / cellPixelSize);
  vec2 cellCoord = cellId * cellPixelSize;
  vec2 uv = cellCoord / uResolution * vec2(aspectRatio, 1.0);

  float base = fbm2(uv, uTime * 0.05);
  base = base * 0.5 - 0.65;

  float feed = base + (uDensity - 0.5) * 0.3;

  

  float bayer = Bayer8(fragCoord / uPixelSize) - 0.5;
  float bw = step(0.5, feed + bayer);

  float h = fract(sin(dot(floor(fragCoord / uPixelSize), vec2(127.1, 311.7))) * 43758.5453);
  float jitterScale = 1.0 + (h - 0.5) * uPixelJitter;
  float coverage = bw * jitterScale;
  float M;
  if      (uShapeType == SHAPE_CIRCLE)   M = maskCircle (pixelUV, coverage);
  else if (uShapeType == SHAPE_TRIANGLE) M = maskTriangle(pixelUV, pixelId, coverage);
  else if (uShapeType == SHAPE_DIAMOND)  M = maskDiamond(pixelUV, coverage);
  else                                   M = coverage;

  if (uEdgeFade > 0.0) {
    vec2 norm = gl_FragCoord.xy / uResolution;
    float edge = min(min(norm.x, norm.y), min(1.0 - norm.x, 1.0 - norm.y));
    float fade = smoothstep(0.0, uEdgeFade, edge);
    M *= fade;
  }

  vec3 color = uColor;

  // sRGB gamma correction - convert linear to sRGB for accurate color output
  vec3 srgbColor = mix(
    color * 12.92,
    1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055,
    step(0.0031308, color)
  );

  fragColor = vec4(srgbColor, M);
}
`;



function hexToLinearRGB(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return [
    toLinear(parseInt(clean.slice(0, 2), 16) / 255),
    toLinear(parseInt(clean.slice(2, 4), 16) / 255),
    toLinear(parseInt(clean.slice(4, 6), 16) / 255),
  ];
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return shader;
}

const PixelBlast: React.FC<PixelBlastProps> = ({
  variant = 'square',
  pixelSize = 3,
  color = '#B19EEF',
  className,
  style,
  antialias = true,
  patternScale = 2,
  patternDensity = 1,
  liquid = false,
  pixelSizeJitter = 0,
  autoPauseOffscreen = true,
  speed = 0.5,
  transparent = true,
  edgeFade = 0.5,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const speedRef = useRef(speed);
  const stateRef = useRef<{
    canvas: HTMLCanvasElement;
    updateUniforms: () => void;
    resizeObserver: ResizeObserver;
    raf: number;
  } | null>(null);

  const propsRef = useRef({ variant, pixelSize, color, patternScale, patternDensity, pixelSizeJitter, edgeFade });
  propsRef.current = { variant, pixelSize, color, patternScale, patternDensity, pixelSizeJitter, edgeFade };

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.imageRendering = 'pixelated';

    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, powerPreference: 'default' });
    if (!gl) return;
    container.appendChild(canvas);

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, transparent ? 0 : 1);

    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const name of ['uResolution', 'uTime', 'uColor', 'uShapeType', 'uPixelSize', 'uScale', 'uDensity', 'uPixelJitter', 'uEdgeFade']) {
      u[name] = gl.getUniformLocation(program, name);
    }

    const getScale = () => {
      const p = propsRef.current;
      return p.variant === 'square' && p.pixelSizeJitter === 0 && p.pixelSize >= 2 ? p.pixelSize : 1;
    };

    const updateUniforms = () => {
      const p = propsRef.current;
      const [r, g, b] = hexToLinearRGB(p.color);
      gl.uniform3f(u.uColor, r, g, b);
      gl.uniform1i(u.uShapeType, SHAPE_MAP[p.variant] ?? 0);
      gl.uniform1f(u.uPixelSize, p.pixelSize / getScale());
      gl.uniform1f(u.uScale, p.patternScale);
      gl.uniform1f(u.uDensity, p.patternDensity);
      gl.uniform1f(u.uPixelJitter, p.pixelSizeJitter);
      gl.uniform1f(u.uEdgeFade, p.edgeFade);
    };

    const setSize = () => {
      const scale = getScale();
      const w = Math.max(1, Math.ceil((container.clientWidth || 1) / scale));
      const h = Math.max(1, Math.ceil((container.clientHeight || 1) / scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.uResolution, w, h);
    };

    updateUniforms();
    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(container);

    const randomFloat = () => {
      if (window.crypto?.getRandomValues) {
        const u32 = new Uint32Array(1);
        window.crypto.getRandomValues(u32);
        return u32[0] / 0xffffffff;
      }
      return Math.random();
    };
    const timeOffset = randomFloat() * 1000;
    const startTime = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const FRAME_INTERVAL = 1000 / 30;
    let isIntersecting = true;
    let disposed = false;
    let lastFrame = 0;

    const renderFrame = () => {
      gl.uniform1f(u.uTime, timeOffset + ((performance.now() - startTime) / 1000) * speedRef.current);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const isActive = () => !disposed && !reducedMotion && !document.hidden && (!autoPauseOffscreen || isIntersecting);

    const animate = (now: number) => {
      if (!isActive()) {
        if (stateRef.current) stateRef.current.raf = 0;
        return;
      }
      if (now - lastFrame >= FRAME_INTERVAL) {
        lastFrame = now;
        renderFrame();
      }
      const nextRaf = requestAnimationFrame(animate);
      if (stateRef.current) stateRef.current.raf = nextRaf;
    };

    const syncPlayback = () => {
      const s = stateRef.current;
      if (!s) return;
      if (isActive()) {
        if (!s.raf) {
          lastFrame = 0;
          s.raf = requestAnimationFrame(animate);
        }
      } else if (s.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
    };

    const io = autoPauseOffscreen
      ? new IntersectionObserver(([entry]) => {
          isIntersecting = entry?.isIntersecting ?? true;
          syncPlayback();
        })
      : undefined;
    io?.observe(container);
    document.addEventListener('visibilitychange', syncPlayback);

    renderFrame();
    stateRef.current = {
      canvas,
      updateUniforms,
      resizeObserver: ro,
      raf: isActive() ? requestAnimationFrame(animate) : 0,
    };

    return () => {
      disposed = true;
      io?.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      const s = stateRef.current;
      if (s) {
        s.resizeObserver.disconnect();
        cancelAnimationFrame(s.raf);
        gl.deleteBuffer(buf);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (s.canvas.parentElement === container) container.removeChild(s.canvas);
        stateRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [antialias, liquid, autoPauseOffscreen, transparent]);

  useEffect(() => {
    stateRef.current?.updateUniforms();
  }, [variant, pixelSize, color, patternScale, patternDensity, pixelSizeJitter, edgeFade]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full relative overflow-hidden ${className ?? ''}`}
      style={style}
      aria-label="PixelBlast interactive background"
    />
  );
};

export default PixelBlast;
