import * as T from 'three';
import { Projector, RenderableFace, RenderableLine, RenderableSprite } from 'three/addons/renderers/Projector.js';

type TexturePixels = { data: Uint8ClampedArray; width: number; height: number };
type LitMaterial = T.Material & { color?: T.Color; emissive?: T.Color; map?: T.Texture; wireframe?: boolean; linewidth?: number };

/** CPU projection fallback: the same meshes and camera, drawn into one bitmap rather than thousands of SVG nodes. */
export class CanvasGeometryRenderer {
  readonly domElement = document.createElement('canvas');
  private context: CanvasRenderingContext2D;
  private projector = new Projector();
  private width = 1;
  private height = 1;
  private ratio = Math.min(devicePixelRatio, 1.25);
  private color = new T.Color();
  private diffuse = new T.Color();
  private textureColor = new T.Color();
  private normal = new T.Vector3();
  private pixels = new Map<number, TexturePixels | null>();
  private directions: { direction: T.Vector3; color: T.Color; intensity: number }[] = [];
  private ambient = new T.Color(0.2, 0.2, 0.2);

  constructor() {
    const ctx = this.domElement.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('Canvas rendering is unavailable');
    this.context = ctx;
  }
  setSize(w: number, h: number) { this.width = w; this.height = h; this.domElement.width = Math.round(w * this.ratio); this.domElement.height = Math.round(h * this.ratio); this.domElement.style.width = `${w}px`; this.domElement.style.height = `${h}px`; }
  setPixelRatio(ratio: number) { this.ratio = ratio; this.setSize(this.width, this.height); }
  private sample(texture: T.Texture, u: number, v: number) {
    if (!this.pixels.has(texture.id)) {
      try {
        const image = texture.image as CanvasImageSource;
        const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!; ctx.drawImage(image, 0, 0, 256, 256);
        this.pixels.set(texture.id, { data: ctx.getImageData(0, 0, 256, 256).data, width: 256, height: 256 });
      } catch { this.pixels.set(texture.id, null); }
    }
    const pixel = this.pixels.get(texture.id);
    if (!pixel) return this.textureColor.set(0xffffff);
    const x = Math.min(255, Math.max(0, Math.floor((u - Math.floor(u)) * 255)));
    const y = Math.min(255, Math.max(0, Math.floor((texture.flipY ? 1 - v : v) * 255)));
    const offset = (y * pixel.width + x) * 4;
    return this.textureColor.setRGB(pixel.data[offset] / 255, pixel.data[offset + 1] / 255, pixel.data[offset + 2] / 255, T.SRGBColorSpace);
  }
  render(scene: T.Scene, camera: T.Camera) {
    const ctx = this.context, hw = this.width / 2, hh = this.height / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.domElement.width, this.domElement.height);
    ctx.setTransform(this.ratio, 0, 0, this.ratio, hw * this.ratio, hh * this.ratio);
    const data = this.projector.projectScene(scene, camera, true, true) as { elements: (RenderableFace | RenderableLine | RenderableSprite)[]; lights: T.Light[] };
    this.directions = []; this.ambient.setRGB(0.12, 0.15, 0.2);
    for (const light of data.lights) {
      if (light instanceof T.AmbientLight) this.ambient.add(light.color.clone().multiplyScalar(light.intensity));
      if (light instanceof T.DirectionalLight) this.directions.push({ direction: new T.Vector3().setFromMatrixPosition(light.matrixWorld).normalize(), color: light.color, intensity: light.intensity });
    }
    for (const element of data.elements) {
      const material = element.material as LitMaterial;
      if (!material || material.opacity <= 0) continue;
      ctx.globalAlpha = material.opacity;
      if (element instanceof RenderableFace) {
        const p1 = element.v1.positionScreen, p2 = element.v2.positionScreen, p3 = element.v3.positionScreen;
        if (p1.z < -1 || p1.z > 1 || p2.z < -1 || p2.z > 1 || p3.z < -1 || p3.z > 1) continue;
        this.diffuse.copy(material.color || new T.Color(0xffffff));
        if (material.map && element.uvs.length >= 3) this.diffuse.multiply(this.sample(material.map, (element.uvs[0].x + element.uvs[1].x + element.uvs[2].x) / 3, (element.uvs[0].y + element.uvs[1].y + element.uvs[2].y) / 3));
        if (!(material instanceof T.MeshBasicMaterial)) {
          this.normal.copy(element.normalModel);
          if (element.vertexNormalsLength === 3) this.normal.copy(element.vertexNormalsModel[0]).add(element.vertexNormalsModel[1]).add(element.vertexNormalsModel[2]).normalize();
          this.color.copy(this.ambient);
          for (const light of this.directions) { const strength = Math.max(0, this.normal.dot(light.direction)) * light.intensity; this.color.r += light.color.r * strength; this.color.g += light.color.g * strength; this.color.b += light.color.b * strength; }
          this.color.multiply(this.diffuse); if (material.emissive) this.color.add(material.emissive);
        } else this.color.copy(this.diffuse);
        const style = this.color.getStyle(T.SRGBColorSpace);
        ctx.beginPath(); ctx.moveTo(p1.x * hw, -p1.y * hh); ctx.lineTo(p2.x * hw, -p2.y * hh); ctx.lineTo(p3.x * hw, -p3.y * hh); ctx.closePath();
        ctx.strokeStyle = style;
        if (!material.wireframe) { ctx.fillStyle = style; ctx.fill(); ctx.lineWidth = 0.35; } else ctx.lineWidth = 0.6;
        ctx.stroke();
      } else if (element instanceof RenderableLine) {
        if (element.v1.positionScreen.z < -1 || element.v1.positionScreen.z > 1) continue;
        ctx.strokeStyle = (material.color || this.color.set(0x7c9dca)).getStyle(T.SRGBColorSpace); ctx.lineWidth = material.linewidth || 0.7;
        ctx.beginPath(); ctx.moveTo(element.v1.positionScreen.x * hw, -element.v1.positionScreen.y * hh); ctx.lineTo(element.v2.positionScreen.x * hw, -element.v2.positionScreen.y * hh); ctx.stroke();
      } else if (element instanceof RenderableSprite && element.z >= -1 && element.z <= 1) {
        ctx.fillStyle = '#879dbc'; const size = Math.max(0.6, Math.abs(element.scale.x * hw)); ctx.fillRect(element.x * hw, -element.y * hh, size, size);
      }
    }
    ctx.globalAlpha = 1;
  }
  dispose() { this.pixels.clear(); }
}
