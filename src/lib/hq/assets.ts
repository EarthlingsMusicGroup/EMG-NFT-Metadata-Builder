export type HangoutAssetManifest = {
  roomUrl: string | null;
  boomboxUrl: string | null;
  /** Folder URL ending in a slash, with the Basis transcoder files. */
  basisPath: string | null;
};

/**
 * Real room art arrives later as glTF, with KTX2/Basis textures.
 * Empty values keep the placeholder geometry. Nothing here is bundled.
 */
export function hangoutAssetManifest(): HangoutAssetManifest {
  return {
    roomUrl: httpsUrl(process.env.NEXT_PUBLIC_HQ_ROOM_GLTF),
    boomboxUrl: httpsUrl(process.env.NEXT_PUBLIC_HQ_BOOMBOX_GLTF),
    basisPath: httpsFolder(process.env.NEXT_PUBLIC_HQ_BASIS_PATH),
  };
}

function httpsUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function httpsFolder(value: string | undefined): string | null {
  const url = httpsUrl(value);
  if (!url) return null;
  return url.endsWith("/") ? url : `${url}/`;
}
