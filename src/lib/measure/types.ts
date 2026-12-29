export interface Point {
  x: number;
  y: number;
}

export interface Measurement {
  method: "manual" | "photo";
  /** Photo method only: pixels in the image's natural resolution. */
  referencePx?: [Point, Point];
  referenceLengthM?: number;
  outlinePx?: Point[];
  areaM2: number;
  lengthM: number;
  widthM: number;
}
