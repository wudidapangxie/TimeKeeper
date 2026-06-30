declare module 'sql.js' {
  export interface Database {
    run(sql: string, args?: unknown[]): void
    exec(sql: string, args?: unknown[]): { columns: string[], values: unknown[][] }[]
    prepare(sql: string): {
      run(args: unknown[]): void
    }
    export(): Uint8Array
  }

  export default function initSqlJs(config: {
    locateFile: (file: string) => string
  }): Promise<{
    Database: new (data?: Uint8Array) => Database
  }>
}