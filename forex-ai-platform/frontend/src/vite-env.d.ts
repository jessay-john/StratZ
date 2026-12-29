/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_USE_DEV_PROXY?: string;
  readonly VITE_ENABLE_PAPER_TRADING?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
