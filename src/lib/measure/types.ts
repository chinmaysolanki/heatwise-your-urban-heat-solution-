export interface Point {
  x: number;
  y: number;
}

export interface Measurement {
  method: "manual" | "photo" | "ar";
  /** Photo method only: pixels in the image's natural resolution. */
  referencePx?: [Point, Point];
  referenceLengthM?: number;
  outlinePx?: Point[];
  /** Camera scan only: corners on the floor in metres. */
  outlineM?: Point[];
  areaM2: number;
  lengthM: number;
  widthM: number;
}
