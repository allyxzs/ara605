#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): torre do relógio com
ponteiros andando e a pauta de tarefas da demo. Determinístico, só PIL."""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 820, 460


def fonte(tamanho, negrito=False):
    nomes = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if negrito
        else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if negrito
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for nome in nomes:
        if os.path.exists(nome):
            return ImageFont.truetype(nome, tamanho)
    return ImageFont.load_default()


def engrenagem(d, cx, cy, r, angulo, cor):
    for k in range(8):
        a = math.radians(angulo + k * 45)
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
        d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=cor)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=cor, width=9)
    d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=cor)


def cena(quadro):
    img = Image.new("RGB", (W, H), (46, 61, 85))
    d = ImageDraw.Draw(img, "RGBA")
    # céu e lua
    d.ellipse([36, 30, 88, 82], fill=(247, 239, 219))
    d.ellipse([22, 22, 70, 74], fill=(46, 61, 85))
    # torre de pedra
    d.polygon([(196, 26), (300, 128), (92, 128)], fill=(55, 69, 92),
              outline=(23, 31, 46), width=3)
    d.rectangle([112, 128, 280, 438], fill=(138, 117, 88), outline=(43, 33, 22), width=3)
    for y in range(150, 430, 44):
        d.line([112, y, 280, y], fill=(107, 90, 68), width=2)
    # mostrador
    cx, cy, r = 196, 222, 74
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(247, 239, 219),
              outline=(58, 42, 22), width=10)
    for n in range(1, 13):
        a = math.radians(n * 30 - 90)
        d.text((cx + math.cos(a) * 54, cy + math.sin(a) * 54), str(n),
               font=fonte(17, True), fill=(58, 42, 22), anchor="mm")
    minutos = quadro * 30  # ponteiro de minutos avança meia hora por quadro
    am = math.radians(minutos * 6 - 90)
    ah = math.radians((2 + minutos / 60) * 30 - 90)
    d.line([cx, cy, cx + math.cos(ah) * 38, cy + math.sin(ah) * 38],
           fill=(43, 33, 22), width=8)
    d.line([cx, cy, cx + math.cos(am) * 58, cy + math.sin(am) * 58],
           fill=(122, 74, 22), width=5)
    d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=(185, 130, 46),
              outline=(58, 42, 22), width=2)
    engrenagem(d, 150, 352, 26, quadro * 18, (185, 130, 46))
    engrenagem(d, 222, 368, 19, -quadro * 26, (138, 154, 122))
    d.text((196, 406), "AGENDADOR UNIVERSAL", font=fonte(14, True),
           fill=(247, 239, 219), anchor="ma")
    # pauta de tarefas
    d.rounded_rectangle([322, 40, 786, 420], 6, fill=(246, 236, 212),
                        outline=(138, 106, 63), width=3)
    d.text((348, 58), "Pauta da torre — ARA 605", font=fonte(25, True), fill=(58, 42, 22))
    d.text((348, 92), "simulação de 7 dias desde 2026-12-15 (terça)",
           font=fonte(15), fill=(107, 84, 58))
    tarefas = [("02:00 todo dia", "Backup das fotos", "7x"),
               ("09:00 seg–sex", "Relatório da manhã", "5x"),
               ("03:30 domingos", "Limpeza semanal", "1x"),
               ("a cada 30 min", "Sincronizar notas", "110x"),
               ("10:00 e 15:00", "Lembrete de água", "14x")]
    for i, (hora, nome, vezes) in enumerate(tarefas):
        y = 132 + i * 46
        destaque = (quadro // 3) % len(tarefas) == i
        if destaque:
            d.rounded_rectangle([338, y - 4, 772, y + 36], 6, fill=(255, 207, 94, 90))
        d.text((348, y), hora, font=fonte(16, True), fill=(122, 74, 22))
        d.text((500, y), nome, font=fonte(17), fill=(58, 42, 22))
        d.text((760, y), vezes, font=fonte(16, True), fill=(93, 122, 82), anchor="ra")
        d.line([348, y + 34, 760, y + 34], fill=(180, 155, 109), width=1)
    d.text((348, 378), "Total: 137 execuções simuladas · 15 conflitos",
           font=fonte(17, True), fill=(58, 42, 22))
    return img


def main():
    assets = os.path.join(RAIZ, "assets")
    os.makedirs(assets, exist_ok=True)
    cena(4).save(os.path.join(assets, "print.png"))
    quadros = [cena(i) for i in range(12)]
    quadros[0].save(os.path.join(assets, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=240, loop=0)
    print("assets/print.png e assets/demo.gif gerados (820x460, 12 quadros)")


if __name__ == "__main__":
    main()
