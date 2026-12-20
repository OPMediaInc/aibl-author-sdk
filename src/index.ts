// ============================================================================
// AIBL AUTHOR OFFICIAL TYPESCRIPT SDK
// ============================================================================

// Client Factory & Options
export {
  createAiblClient,
  type AiblClient,
  type AiblClientOptions,
} from './client';

// Multipart Media Upload Helper
export {
  uploadMedia,
  type MediaAssetScope,
  type UploadMediaOptions,
} from './upload';

// Auto-generated API Contract Types (RouterInputs, RouterOutputs, granular procedure types)
export * from './types';

// Export decoupled client root router type for advanced custom client usage
export type { AppRouter } from './app-router';
