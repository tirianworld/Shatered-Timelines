from PIL import Image

SHEET = '.cloud-attachments/cf5a23a29c1762e90e3dc58b4a8cf42f1fbcdd7e742ef8ea47e8c260e6e558b0.webp'
IDLE = '.cloud-attachments/53511086cc3537b1bdaf9ef8961a8649f9db27899b8174174d120431fe2c46a9.webp'

sheet = Image.open(SHEET).convert('RGBA')
w, h = sheet.size
print('sheet', sheet.size)

# Pose izquierda (golpe) y derecha (daño, con estrellas)
poses = {
    'attack': sheet.crop((0, 0, w // 2, h)),
    'hurt': sheet.crop((w // 2, 0, w, h)),
}
poses['idle'] = Image.open(IDLE).convert('RGBA')

CANVAS_W, CANVAS_H, FIG_H, BOTTOM_PAD = 640, 700, 640, 30

for name, im in poses.items():
    bb = im.getbbox()
    fig = im.crop(bb)
    ratio = FIG_H / fig.height
    new_size = (max(1, int(fig.width * ratio)), FIG_H)
    fig = fig.resize(new_size, Image.LANCZOS)
    canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    x = (CANVAS_W - fig.width) // 2
    y = CANVAS_H - BOTTOM_PAD - fig.height
    canvas.paste(fig, (x, y), fig)
    out = 'public/assets/combat/zombie_cubo_%s.webp' % name
    canvas.save(out, 'WEBP', quality=88, method=6)
    print(out, canvas.size, 'fig', fig.size)

# Retrato: recorte cuadrado de la cabeza
idle = poses['idle']
bb = idle.getbbox()
side = int((bb[3] - bb[1]) * 0.46)
cx = (bb[0] + bb[2]) // 2
top = bb[1]
thumb = idle.crop((cx - side // 2, top, cx + side // 2, top + side)).resize((256, 256), Image.LANCZOS)
thumb.save('public/assets/portraits/zombie_cubo_thumb.webp', 'WEBP', quality=90, method=6)
print('thumb ok', thumb.size)
