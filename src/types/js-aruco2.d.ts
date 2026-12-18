declare module "js-aruco2" {
  export const AR: {
    Detector: new (config?: {dictionaryName?: string}) => {detect(image: ImageData): {id:number;corners:{x:number;y:number}[];hammingDistance:number}[]};
    Dictionary: new (name: string) => {generateSVG(id:number): string};
  };
}
