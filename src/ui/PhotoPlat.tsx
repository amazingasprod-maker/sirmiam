import type { Plat } from '../domain/types';
import { usePhotoUrl } from '../state/data';

/** La photo d'un plat, ou son nom en capitales quand il n'en a pas : jamais une image d'emprunt. */
export function PhotoPlat({ plat, alt = '' }: { plat: Plat | null | undefined; alt?: string }) {
  const url = usePhotoUrl(plat?.photo);
  if (url) return <img src={url} alt={alt} loading="lazy" />;
  return <span className="sans-photo">{plat?.court ?? 'Libre'}</span>;
}
