"""Pack generated RGBA character sheets into the office animation atlas."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


ART = Path(__file__).resolve().parents[1] / "dist/assets/office"
MODELS = ("m2", "f3", "f1")
W, H = 120, 160


def poses(source):
    image = Image.open(source).convert("RGBA")
    alpha = np.asarray(image.getchannel("A"))
    labels, _ = ndimage.label(alpha > 64)
    boxes = []
    for region in ndimage.find_objects(labels):
        ys, xs = region
        if xs.stop-xs.start > image.width/14 and ys.stop-ys.start > image.height/10:
            boxes.append((xs.start, ys.start, xs.stop, ys.stop))
    if len(boxes) != 12:
        raise ValueError(f"{source.name}: expected 12 separate poses, found {len(boxes)}")
    boxes.sort(key=lambda box: (box[1]+box[3])/2)
    for row in range(4):
        for box in sorted(boxes[3*row:3*row+3]):
            pose = image.crop(box)
            pose.thumbnail((W-4,H-2), Image.Resampling.LANCZOS)
            yield pose


# Left eye centers on the six front-facing poses, measured after pose extraction.
# The second lens follows the slant of the front face in the isometric projection.
EYES = {
    "m2": [(48,59),(46,60),(49,59),(47,61),(47,61),(46,60)],
    "f3": [(52,66),(51,66),(52,65),(54,68),(54,68),(53,66)],
    "f1": [(50,61),(50,61),(50,61),(53,65),(53,65),(52,62)],
}
FRONT = [0, 1, 2, 6, 7, 9]
# Preserve the light and dark faces of each block when swapping its fabric.
FABRICS = [(0.84, 1.02, 1.14), (1.28, 1.21, 1.07), (0.67, 0.72, 0.76)]


def wardrobe(pose, name, variant):
    if variant == 0:
        return pose
    rgba = np.array(pose)
    rgb = rgba[:, :, :3].astype(float)
    r, g, b = rgb.transpose(2, 0, 1)
    # These are material masks for the ochre jacket, rose blouse and sage cardigan.
    if name == "m2":
        fabric = (r > 1.24*g) & (g > 1.48*b) & (r < 203)
    elif name == "f3":
        fabric = (r > 1.28*g) & (abs(g-b) < 0.16*g) & (r < 195)
    else:
        fabric = (g > r) & (g > 1.18*b)
    fabric &= rgba[:, :, 3] > 0
    lum = rgb @ [0.299, 0.587, 0.114]
    tint = np.array(FABRICS[variant-1])
    color = lum[..., None] * tint + (42 if variant == 2 else 0)
    rgba[:, :, :3][fabric] = np.clip(color[fabric], 0, 255).astype(np.uint8)
    return Image.fromarray(rgba)


def add_glasses(sprite, name, pose):
    if pose not in FRONT:
        return sprite
    result = sprite.copy()
    draw = ImageDraw.Draw(result)
    x,y = EYES[name][FRONT.index(pose)]
    gap = 16 if name == "m2" else 18
    ink = (53, 57, 62, 255)
    for cx,cy in [(x,y), (x+gap,y-7)]:
        corners = [(cx-6,cy-3),(cx+5,cy-8),(cx+5,cy+2),(cx-6,cy+7)]
        draw.line(corners+[corners[0]], fill=ink, width=2)
    draw.line([(x+5,y-4),(x+gap-6,y-6)], fill=ink, width=2)
    draw.line([(x-6,y-1),(x-16,y-5)], fill=ink, width=2)
    return result


def head_pairs(code):
    source = Image.open(ART / "voxel-actors-source" / f"heads-{code}.png").convert("RGBA")
    alpha = np.asarray(source.getchannel("A")).astype(float)
    # Remove the translucent studio backdrop from the generated cutouts.
    source.putalpha(Image.fromarray(np.clip((alpha-130)*255/105, 0, 255).astype("uint8")))
    labels, _ = ndimage.label(alpha > 148)
    boxes = [region for region in ndimage.find_objects(labels)
             if region and region[0].stop-region[0].start > 95
             and region[1].stop-region[1].start > 95]
    if len(boxes) != 24:
        raise ValueError(f"Expected 12 front/back pairs on sheet {code}, got {len(boxes)} cutouts")
    boxes.sort(key=lambda box: box[0].start + box[0].stop)
    for row in range(4):
        heads = []
        for ys, xs in sorted(boxes[6*row:6*row+6], key=lambda box: box[1].start):
            heads.append(source.crop((xs.start, ys.start, xs.stop, ys.stop)))
        yield from zip(heads[::2], heads[1::2])


# Lower edge of the head in each of the original animation frames.
JAW = {"m2": (77,77,77,71,71,71,80,80,81,77,72,72),
       "f1": (82,82,81,76,77,76,87,87,88,83,81,81)}


def assemble_body(frame, original, name, pose, heads, gains):
    pixels = np.array(frame)
    y, x = np.indices(pixels.shape[:2])
    head_center = round(np.flatnonzero(pixels[35,:,3] > 175).mean())
    jaw = JAW[name][pose]
    r, g, b = np.asarray(original)[:,:,:3].astype(float).transpose(2,0,1)
    # Keep raised mugs, lapels and shoulders alongside the sides of the jaw.
    jacket = ((r > 1.24*g) & (g > 1.48*b) & (r < 203) if name == "m2"
              else (g > r) & (g > 1.18*b))
    hair = np.maximum.reduce([r,g,b]) < (100 if name == "m2" else 85)
    edge = jaw - np.minimum(abs(x-head_center)*.40, 12)
    cut = (y < edge) | (hair & (y < jaw+1))
    pixels[:,:,3][cut & ~(jacket & (y > jaw-14))] = 0
    skin = (r > 145) & (r > 1.09*g) & (g > 1.08*b) & (b > .48*r) & ~jacket
    pixels[:,:,:3][skin] = np.clip(pixels[:,:,:3][skin]*gains, 0, 255).astype("uint8")
    body = Image.fromarray(pixels)
    head = heads[0 if pose in FRONT else 1]
    if pose == 8 or (name == "f1" and pose in (10,11)):
        head = head.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    head = head.copy()
    head.thumbnail((82, jaw+1), Image.Resampling.LANCZOS)
    tile = Image.new("RGBA", (W,H))
    left, top = (W-frame.width)//2, H-frame.height
    tile.alpha_composite(body,(left,top))
    tile.alpha_composite(head,(left+head_center-head.width//2,top+jaw-head.height+1))
    return tile


def pack_team(code, name):
    frames = list(poses(ART / "voxel-actors-source" / (name+".png")))
    outfits = [[wardrobe(frame, name, outfit) for frame in frames] for outfit in range(4)]
    pairs = list(head_pairs(code))
    for page in range(2):
        atlas = Image.new("RGBA", (6*3*W, 4*4*H))
        for slot in range(6):
            index = page*6+slot
            # Match exposed hands to the new face's skin value using its front cheek.
            front = np.array(pairs[index][0])
            r,g,b = front[:,:,:3].astype(float).transpose(2,0,1)
            y = np.indices(r.shape)[0]
            cheek = (front[:,:,3] > 230) & (y > .60*front.shape[0]) & (r > 1.12*g) & (g > 1.10*b) & (r > 95)
            gains = np.clip(np.median(front[:,:,:3][cheek], axis=0)/[235,188,150], .53, 1.12) if cheek.any() else np.ones(3)
            for outfit, suit in enumerate(outfits):
                for pose, frame in enumerate(suit):
                    tile = assemble_body(frame,frames[pose],name,pose,pairs[index],gains)
                    atlas.paste(tile, ((slot*3+pose%3)*W,(outfit*4+pose//3)*H))
        atlas.save(ART / f"pixel/voxel-team-{code}{page}.webp", quality=90, alpha_quality=100, method=4)


if __name__ == "__main__":
    # One column group per haircut/accessory, one row group per outfit.
    # Only the twelve unique poses are stored. The renderer mirrors them as needed.
    atlas = Image.new("RGBA", (len(MODELS)*2*3*W, (1+len(FABRICS))*4*H))
    for model, name in enumerate(MODELS):
        frames = list(poses(ART / "voxel-actors-source" / (name+".png")))
        for index, frame in enumerate(frames):
            for variant in range(1+len(FABRICS)):
                suit = wardrobe(frame, name, variant)
                for glasses in (0, 1):
                    sprite = add_glasses(suit, name, index) if glasses else suit
                    x = ((model*2+glasses)*3 + index%3)*W + (W-sprite.width)//2
                    y = (variant*4+index//3)*H + H-sprite.height
                    atlas.paste(sprite, (x,y))
    atlas.save(ART / "pixel/voxel-actors.webp", quality=94, alpha_quality=100, method=4)
    pack_team("m","m2")
    pack_team("f","f1")
