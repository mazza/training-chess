/// <reference types="vite/client" />

/** Optional debug flag. Absent in the browser. */
declare const process: { env: { CHESS_DEBUG?: string } } | undefined;
