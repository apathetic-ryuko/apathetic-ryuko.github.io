from PIL import Image
from pathlib import Path
import base64

# Optional separate black and white collision map, at the same resolution.
root = Path(__file__).parent
level = Image.open(root / 'level.png')
mask = Image.open(root / 'mask.png') if (root / 'mask.png').exists() else level
assert mask.size == level.size
mask = mask.convert('RGB')
if not (root / 'mask.png').exists():
    # The original BMP has a near-white seam across the final corridor.
    for y in range(713, 720):
        for x in range(164, 218):
            if min(mask.getpixel((x, y))) == 254:
                mask.putpixel((x, y), (255, 255, 255))
# Encode lengths of alternating solid and open runs, starting with solid.
runs = bytearray()
white = False
count = 0
for pixel in (mask.get_flattened_data() if hasattr(mask, 'get_flattened_data') else mask.getdata()):
    if (pixel == (255, 255, 255)) != white:
        runs.extend(count.to_bytes(2, 'little'))
        white = not white
        count = 0
    count += 1
runs.extend(count.to_bytes(2, 'little'))
(root / 'mask.js').write_text('const maskRuns = "' + base64.b64encode(runs).decode() + '";\n')
