"""Lift the island shadows and remove the baked mark for the live moon."""
import sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1:3]
img = Image.open(src).convert('RGB')
im = np.asarray(img, dtype=np.float32)
h, w = im.shape[:2]
y, x = np.indices((h, w), dtype=np.float32)
x /= w
y /= h
smooth = lambda v: np.clip(v,0,1)**2 * (3 - 2*np.clip(v,0,1))
# Composite a neighboring patch of the same cloud bank with a soft elliptical matte.
r = np.hypot((x-.72)*w, (y-.293)*h) / (h*.114)
matte = (1-smooth((r-.75)/.25))[...,None]
donor = np.roll(im, round(w*.114), axis=1)
im = im*(1-matte) + donor*matte
luma=.2126*im[:,:,0]+.7152*im[:,:,1]+.0722*im[:,:,2]
window=smooth((y-.334)/.050)*(1-smooth((y-.527)/.020))
green=smooth((im[:,:,1]-im[:,:,2]-2)/14)
shade=smooth(luma/24)*(1-smooth((luma-42)/43))*window*green
# Local, muted lift keeps palms legible without washing out the sky or water.
im += shade[...,None] * np.array([12,20,11],dtype=np.float32)
Image.fromarray(np.clip(im,0,255).astype('uint8')).save(dst,quality=93,subsampling=0,optimize=True)

if len(sys.argv) == 5:
    mark = Image.open(sys.argv[3]).convert('RGBA')
    mark.thumbnail((340, 340), Image.Resampling.LANCZOS)
    pixels = np.asarray(mark, dtype=np.float32)
    shade = (pixels[:, :, :3] @ np.array([.21,.71,.08])) / 255
    ink=np.array([37,67,104])
    light=np.array([190,227,246])
    pixels[:,:,:3] = ink + shade[...,None]*(light-ink)
    Image.fromarray(np.clip(pixels,0,255).astype('uint8')).save(sys.argv[4],optimize=True)
