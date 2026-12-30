import fs from 'node:fs/promises';
import pngToIco from 'png-to-ico';
import { PNG } from 'pngjs';

await fs.mkdir('../build/windows', { recursive: true });
const source = PNG.sync.read(await fs.readFile('../public/pwa-512x512.png'));
const size = 256;
const resized = new PNG({ width: size, height: size });

for (let y = 0; y < size; y += 1) {
  for (let x = 0; x < size; x += 1) {
    const target = (y * size + x) * 4;
    const sourceTopLeft = ((y * 2) * source.width + x * 2) * 4;
    const sourceTopRight = sourceTopLeft + 4;
    const sourceBottomLeft = sourceTopLeft + source.width * 4;
    const sourceBottomRight = sourceBottomLeft + 4;

    for (let channel = 0; channel < 4; channel += 1) {
      resized.data[target + channel] = Math.round(
        (source.data[sourceTopLeft + channel] + source.data[sourceTopRight + channel] +
          source.data[sourceBottomLeft + channel] + source.data[sourceBottomRight + channel]) / 4,
      );
    }
  }
}

const imagePath = '../build/windows/sportpro-256.png';
await fs.writeFile(imagePath, PNG.sync.write(resized));
const icon = await pngToIco([imagePath]);
await fs.writeFile('../build/windows/sportpro.ico', icon);
