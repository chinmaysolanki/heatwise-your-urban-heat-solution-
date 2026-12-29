/** The small part of the WebXR API we use. TypeScript's DOM library does not include it. */
import type { Mat4 } from "./ar";

export interface XRTransform {
  matrix: Mat4;
  inverse: { matrix: Mat4 };
}
export interface XRSpaceLike extends EventTarget {
  readonly __space?: never;
}
export interface XRHitSource {
  cancel(): void;
}
export interface XRFrameLike {
  getViewerPose(space: XRSpaceLike): { transform: XRTransform; views: { projectionMatrix: Mat4; transform: XRTransform }[] } | null;
  getHitTestResults(source: XRHitSource): { getPose(space: XRSpaceLike): { transform: XRTransform } | null }[];
}
export interface XRSessionLike extends EventTarget {
  updateRenderState(state: { baseLayer: unknown }): void;
  requestReferenceSpace(type: "local" | "viewer"): Promise<XRSpaceLike>;
  requestHitTestSource(options: { space: XRSpaceLike }): Promise<XRHitSource>;
  requestAnimationFrame(callback: (time: number, frame: XRFrameLike) => void): number;
  end(): Promise<void>;
}
export interface XRSystemLike {
  isSessionSupported(mode: "immersive-ar"): Promise<boolean>;
  requestSession(
    mode: "immersive-ar",
    options: { requiredFeatures: string[]; domOverlay: { root: Element } },
  ): Promise<XRSessionLike>;
}
export type XRLayerConstructor = new (session: XRSessionLike, gl: WebGLRenderingContext) => { framebuffer: WebGLFramebuffer | null };

export const getXR = () => (navigator as Navigator & { xr?: XRSystemLike }).xr;
export const getXRLayer = () => (window as unknown as { XRWebGLLayer: XRLayerConstructor }).XRWebGLLayer;
