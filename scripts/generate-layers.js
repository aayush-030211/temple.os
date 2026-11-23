const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function createLayers() {
  const input = path.join(__dirname, '..', 'public', 'boot', 'japan-samurai-sunrise.webp');
  const metadata = await sharp(input).metadata();
  const W = metadata.width;
  const H = metadata.height;
  console.log('Image dimensions:', W, H);

  // 1. Samurai & Cliff Cutout (Right Foreground)
  const samuraiSvg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="feather1" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <path d="
        M 770,310
        C 810,290 860,295 885,330
        C 910,360 950,400 990,430
        C 1010,460 1024,490 1024,530
        L 1024,765
        L 660,765
        C 660,720 680,690 705,660
        C 725,630 730,610 735,580
        C 740,550 750,530 760,500
        C 760,480 765,460 770,440
        C 770,420 765,390 770,360
        Z
      " fill="white" filter="url(#feather1)" />
    </svg>
  `);

  // 2. Sakura Tree & Top-Right Blossoms Cutout
  const sakuraSvg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="feather2" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <path d="
        M 380,0
        L 1024,0
        L 1024,420
        C 980,420 950,380 920,340
        C 880,310 850,280 800,260
        C 750,240 700,230 650,220
        C 580,210 500,200 450,150
        C 410,100 390,50 380,0
        Z
      " fill="white" filter="url(#feather2)" />
    </svg>
  `);

  // 3. Pagoda Temple Cutout
  const pagodaSvg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="feather3" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <path d="
        M 315,335
        C 325,335 330,350 330,380
        C 350,390 375,410 375,435
        C 375,450 370,470 370,500
        C 375,530 385,560 385,590
        C 385,620 370,640 350,650
        C 320,660 290,660 260,650
        C 245,630 245,600 250,570
        C 255,540 260,500 260,470
        C 255,440 270,400 290,380
        C 295,350 305,335 315,335
        Z
      " fill="white" filter="url(#feather3)" />
    </svg>
  `);

  // 4. Mount Fuji Cutout
  const fujiSvg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="feather4" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path d="
        M 270,165
        C 305,150 340,150 370,175
        C 430,220 500,270 580,350
        C 580,380 500,420 400,430
        C 300,435 200,430 100,410
        C 50,380 40,360 40,340
        C 100,280 180,220 270,165
        Z
      " fill="white" filter="url(#feather4)" />
    </svg>
  `);

  async function makeCutout(maskSvg, outName) {
    const mask = await sharp(maskSvg).png().toBuffer();
    const outPath = path.join(__dirname, '..', 'public', 'boot', outName);
    await sharp(input)
      .ensureAlpha()
      .composite([{
        input: mask,
        blend: 'dest-in'
      }])
      .png({ quality: 90, compressionLevel: 8 })
      .toFile(outPath);
    console.log('Created:', outName, fs.statSync(outPath).size, 'bytes');
  }

  await makeCutout(samuraiSvg, 'layer-samurai.png');
  await makeCutout(sakuraSvg, 'layer-sakura-tree.png');
  await makeCutout(pagodaSvg, 'layer-pagoda.png');
  await makeCutout(fujiSvg, 'layer-fuji.png');
  console.log('All layers created successfully!');
}

createLayers().catch(console.error);
