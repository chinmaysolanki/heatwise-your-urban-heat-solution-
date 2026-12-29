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
  /** Camera scan only: gap when corner 1 was measured again at the end. */
  closureM?: number;
  /** Camera scan only: tape length ÷ scanned length of the side used to correct the scale. */
  tapeScale?: number;
  areaM2: number;
  lengthM: number;
  widthM: number;
}
