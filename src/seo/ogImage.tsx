import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { siteConfig } from '@/config/site';

const root = process.cwd();
const font = (f: string) => fs.readFile(path.join(root, 'node_modules/geist/dist/fonts', f));

/** A public image as a small JPEG data URL (the renderer cannot read webp or resize). */
async function dataUrl(publicPath: string, width: number, height: number): Promise<string> {
  const buf = await sharp(path.join(root, 'public', publicPath))
    .resize(width, height, { fit: 'cover' })
    .jpeg({ quality: 82 })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

interface Card {
  eyebrow: string;
  title: string;
  subtitle: string;
  chips: string[];
  image: { src: string; shape: 'portrait' | 'cover' } | null;
}

/** A 1200x630 preview: an AgentOS window on the violet-blue-orange wallpaper. Built at build time. */
export async function renderOgImage({ eyebrow, title, subtitle, chips, image }: Card) {
  const portrait = image?.shape === 'portrait';
  const [w, h] = portrait ? [300, 300] : [448, 252];
  const [medium, semibold, mono, src] = await Promise.all([
    font('geist-sans/Geist-Medium.ttf'),
    font('geist-sans/Geist-SemiBold.ttf'),
    font('geist-mono/GeistMono-Medium.ttf'),
    image ? dataUrl(image.src, w * 2, h * 2) : null,
  ]);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        padding: 56,
        fontFamily: 'Geist',
        color: '#eeecff',
        backgroundColor: '#0b0a1d',
        backgroundImage:
          'radial-gradient(circle at 8% 0%, #5a37ff 0%, transparent 52%), radial-gradient(circle at 96% 6%, #1f5bff 0%, transparent 48%), radial-gradient(circle at 72% 112%, #c9501f 0%, transparent 46%)',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 32,
          border: '1px solid rgba(255,255,255,0.18)',
          backgroundColor: 'rgba(16,14,32,0.78)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '22px 32px',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            fontFamily: 'Geist Mono',
            fontSize: 22,
            color: 'rgba(238,236,255,0.72)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                width: 14,
                height: 14,
                marginRight: 16,
                backgroundColor: '#a893ff',
                transform: 'rotate(45deg)',
              }}
            />
            {eyebrow}
          </div>
          <div style={{ display: 'flex' }}>{new URL(siteConfig.url).host}</div>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '0 44px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', paddingRight: 40 }}>
            <div
              style={{
                fontSize: title.length > 22 ? 54 : 72,
                fontWeight: 600,
                letterSpacing: '-0.035em',
                lineHeight: 1.05,
              }}
            >
              {title}
            </div>
            <div
              style={{
                marginTop: 18,
                fontSize: 29,
                lineHeight: 1.35,
                color: 'rgba(238,236,255,0.78)',
              }}
            >
              {subtitle}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 28 }}>
              {chips.map((c) => (
                <div
                  key={c}
                  style={{
                    display: 'flex',
                    marginRight: 12,
                    marginBottom: 12,
                    padding: '8px 18px',
                    borderRadius: 999,
                    fontSize: 21,
                    backgroundColor: 'rgba(168,147,255,0.2)',
                  }}
                >
                  {c}
                </div>
              ))}
            </div>
          </div>
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              width={w}
              height={h}
              style={{ borderRadius: portrait ? 40 : 20, objectFit: 'cover' }}
            />
          )}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Geist', data: medium, weight: 500 },
        { name: 'Geist', data: semibold, weight: 600 },
        { name: 'Geist Mono', data: mono, weight: 500 },
      ],
    },
  );
}
