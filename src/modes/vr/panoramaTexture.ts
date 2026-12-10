import { SRGBColorSpace, type Texture, TextureLoader } from 'three';
import { mediaSrc } from '../../core/media';

/**
 * Carrega o panorama equirretangular como textura em sRGB, pela mesma origem. Quem recebe a
 * textura e responsavel por descarta-la (`dispose`) quando ela sair da tela.
 */
export async function loadPanoramaTexture(url: string): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(mediaSrc(url));
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
