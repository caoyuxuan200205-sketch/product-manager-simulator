"""Draw the office UI sprites on their native pixel grid."""
from pathlib import Path
from PIL import Image, ImageDraw

ART = Path(__file__).resolve().parents[1] / "dist/assets/office/pixel"
INK, SHADE, MINT, PAPER = "#1a3342", "#668e9c", "#a8d8d7", "#e2eff1"
GOLD, HONEY, ROSE, BLUE = "#edca80", "#a98255", "#d79aa9", "#91b8d3"


def navigation():
    strip = Image.new("RGBA", (16*10, 16))
    for i in range(10):
        tile = Image.new("RGBA", (16, 16))
        pen = ImageDraw.Draw(tile)
        rect = lambda box, color: pen.rectangle(box, fill=color)
        line = lambda pts, color: pen.line(pts, fill=color)
        if i == 0:  # Isometric office tower
            pen.polygon([(2,5),(8,2),(14,5),(8,8)], fill=PAPER)
            pen.polygon([(2,6),(7,9),(7,14),(2,11)], fill=BLUE)
            pen.polygon([(8,9),(14,6),(14,11),(8,14)], fill=SHADE)
            for x,y in [(3,7),(5,8),(9,10),(12,8)]: rect((x,y,x,y+1), INK)
        elif i == 1:  # Envelope with a folded flap
            rect((1,4,14,12),HONEY); rect((2,4,13,11),PAPER)
            line([(2,5),(7,9),(8,9),(13,5)],HONEY)
        elif i == 2:  # Desk calendar
            rect((2,3,13,13),SHADE); rect((2,5,12,12),PAPER)
            rect((2,3,12,5),ROSE); rect((4,2,5,3),PAPER); rect((10,2,11,3),PAPER)
            for x in (4,7,10):
                for y in (7,10): rect((x,y,x+1,y),SHADE)
        elif i == 3:  # Project folder with a sheet
            rect((1,4,6,11),HONEY); rect((2,5,13,12),GOLD)
            rect((4,4,12,9),PAPER); rect((5,6,10,6),SHADE)
            pen.polygon([(3,8),(14,7),(13,12),(2,13)],fill=GOLD);rect((2,13,12,13),HONEY)
        elif i == 4:  # Trophy
            rect((1,3,14,6),GOLD); rect((3,4,12,5),INK)
            rect((4,2,11,7),GOLD); rect((5,2,10,2),PAPER)
            rect((5,7,10,8),HONEY);rect((7,9,8,11),GOLD);rect((4,12,11,13),GOLD)
        elif i == 5:  # Graduation cap
            rect((4,7,11,10),BLUE);rect((6,10,9,11),BLUE)
            pen.polygon([(0,5),(7,2),(15,5),(8,8)],fill=MINT)
            line([(8,4),(13,6),(13,10)],GOLD);rect((12,10,14,11),GOLD)
        elif i == 6:  # Corporate building
            rect((2,5,7,13),BLUE);rect((7,2,12,13),MINT);rect((1,13,14,14),SHADE)
            for x in (4,8,10):
                for y in (6,9): rect((x,y,x,y+1),INK)
        elif i == 7:  # Checklist
            rect((3,3,12,14),HONEY);rect((4,4,11,12),PAPER);rect((6,2,9,4),BLUE)
            for y in (6,9):
                line([(4,y),(5,y+1),(7,y-1)],SHADE);rect((8,y,10,y),HONEY)
        elif i == 8:
            for x,top,color in [(2,9,BLUE),(6,6,MINT),(10,3,GOLD)]:
                rect((x,top,x+2,12),color)
            rect((1,13,14,13),SHADE)
        else:
            rect((3,7,12,13),PAPER);rect((7,9,9,13),SHADE)
            pen.polygon([(0,8),(7,2),(8,2),(15,8),(12,8),(8,5),(7,5),(3,8)],fill=ROSE)
        strip.paste(tile,(i*16,0))
    strip.save(ART/"ui-navigation.webp",lossless=True)


def skyline():
    art = Image.new("RGB",(180,86),"#91afbd")
    d = ImageDraw.Draw(art)
    d.rectangle((0,26,180,55),fill="#b3c1c2")
    d.ellipse((118,11,140,33),fill="#f5dcb0")
    for x,y,w in [(9,14,17),(16,12,6),(74,21,20),(83,19,7),(151,9,14)]:
        d.rectangle((x,y,x+w,y+1),fill="#cbd8dc")
    for x,h,w in [(0,17,12),(16,25,9),(29,18,7),(41,14,13),(58,24,12),(76,17,9),(91,26,10),(103,20,12),(127,18,10),(144,23,8),(157,20,13),(172,13,8)]:
        d.rectangle((x,62-h,x+w,62),fill="#809eaa")
    for x,y,w in [(1,48,21),(24,35,15),(48,43,20),(77,32,11),(90,39,16),(115,29,12),(131,38,15),(153,43,20)]:
        d.rectangle((x,y,x+w,69),fill="#648391");d.rectangle((x+w-3,y,x+w,69),fill="#4d6f7e")
        for px in range(x+3,x+w-3,4):
            for py in range(y+4,63,5):
                d.rectangle((px,py,px+1,py+1),fill="#c1ced0")
    d.polygon([(112,29),(118,17),(121,7),(122,16),(127,29)],fill="#648391")
    d.rectangle((0,64,179,85), fill="#2d4d59")
    for x,y in [(0,60),(12,62),(40,60),(64,63),(103,62),(144,60),(159,61),(173,58)]:
        d.rectangle((x,y,x+7,67),fill="#45636e");d.rectangle((x+2,y-2,x+5,y),fill="#547480")
    art.save(ART/"ui-nanshan.webp",lossless=True)


def portraits():
    # Match the six selectable appearances per gender in the actor renderer.
    strip = Image.new("RGBA",(72*6,72*2))
    for row,(code,heads) in enumerate([("m",[3,1,8,6,4,10]),("f",[5,1,8,3,7,10])]):
        for column,head in enumerate(heads):
            with Image.open(ART/f"voxel-team-{code}{head//6}.webp") as atlas:
                left=(head%6*3+1)*120+17
                face=atlas.crop((left,1,left+86,87))
            strip.paste(face.resize((72,72),Image.Resampling.LANCZOS),(column*72,row*72))
    strip.save(ART/"ui-portraits.webp",lossless=True)


if __name__ == "__main__":
    navigation()
    skyline()
    portraits()
