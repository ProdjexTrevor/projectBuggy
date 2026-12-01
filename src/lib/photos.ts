import { Directory, File, Paths } from "expo-file-system";

const photosDir = () => new Directory(Paths.document, "photos");

/**
 * The glasses module saves captured photos to a temp folder that iOS can clear.
 * Copy each one into the app's documents folder and keep just the file name,
 * since the absolute documents path can change between app updates.
 */
export async function persistPhoto(tempPath: string): Promise<string> {
  const dir = photosDir();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const uri = tempPath.startsWith("file://") ? tempPath : `file://${tempPath}`;
  const src = new File(uri);
  const ext = src.extension || ".jpg";
  const name = `ab_${Date.now()}${ext}`;
  await src.copy(new File(dir, name));
  return name;
}

export const photoUri = (name: string) => new File(photosDir(), name).uri;

export function deletePhoto(name: string) {
  try {
    const f = new File(photosDir(), name);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}
