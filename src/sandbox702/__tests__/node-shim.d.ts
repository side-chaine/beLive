declare module 'node:fs' {
  export function existsSync(path: string): boolean
  export function readFileSync(path: string): Buffer
}
declare module 'node:path' {
  export function resolve(...paths: string[]): string
}
interface Buffer {
  length: number
  toString(encoding: string, start?: number, end?: number): string
  readUInt32LE(offset: number): number
  readUInt16LE(offset: number): number
  readInt16LE(offset: number): number
}
