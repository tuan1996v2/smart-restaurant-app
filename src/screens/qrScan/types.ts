export interface BarcodeResult {
  type: string;
  data: string;
  bounds?: {
    width: number;
    height: number;
  };
}
