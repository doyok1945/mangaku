export type ReadingMode = "vertical" | "paged";
export type ReadingDirection = "ltr" | "rtl";

export type ReaderSettings = {
  mode: ReadingMode;
  direction: ReadingDirection;
  doublePage: boolean;
  width: number;
  brightness: number;
};

export const defaultReaderSettings: ReaderSettings = {
  mode: "vertical",
  direction: "ltr",
  doublePage: false,
  width: 760,
  brightness: 100,
};
