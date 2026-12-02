import { SRGBColorSpace, type Texture, TextureLoader } from 'three';
import { loadPanoramaTexture } from './panoramaTexture';

const loadAsync = vi.spyOn(TextureLoader.prototype, 'loadAsync');

describe('loadPanoramaTexture', () => {
  afterEach(() => {
    loadAsync.mockReset();
  });

  it('carrega pela mesma origem e marca a textura como sRGB', async () => {
    const texture = { colorSpace: '' } as unknown as Texture;
    loadAsync.mockResolvedValue(texture);

    await expect(loadPanoramaTexture('/media/360.jpg')).resolves.toBe(texture);
    expect(loadAsync).toHaveBeenCalledWith('/media/360.jpg');
    expect(texture.colorSpace).toBe(SRGBColorSpace);
  });

  it('propaga a falha do carregamento', async () => {
    loadAsync.mockRejectedValue(new Error('404'));

    await expect(loadPanoramaTexture('/media/x.jpg')).rejects.toThrow('404');
  });
});
