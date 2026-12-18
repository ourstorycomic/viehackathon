import posters from "@/data/video-posters.json";
export function videoPoster(url: string) {
  return (posters as Record<string,{src:string;at:number;duration:number}>)[url] || null;
}
