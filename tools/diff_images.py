#!/usr/bin/env python3
"""Compare before and after screenshots pixel by pixel."""
from pathlib import Path
from PIL import Image, ImageChops
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
BEFORE = ROOT / 'before'
AFTER = ROOT / 'after'

def diff_pair(before_path: Path, after_path: Path, out_diff_path: Path):
    if not before_path.is_file() or not after_path.is_file():
        print(f"Skipping {before_path.name} - file missing")
        return None
        
    im_b = Image.open(before_path).convert('RGB')
    im_a = Image.open(after_path).convert('RGB')
    
    if im_b.size != im_a.size:
        print(f"Size mismatch: {im_b.size} vs {im_a.size}")
        return None
        
    diff = ImageChops.difference(im_b, im_a)
    bbox = diff.getbbox()
    
    arr_b = np.asarray(im_b)
    arr_a = np.asarray(im_a)
    diff_mask = np.any(arr_b != arr_a, axis=2)
    diff_count = np.sum(diff_mask)
    total_pixels = im_b.size[0] * im_b.size[1]
    pct = (diff_count / total_pixels) * 100
    
    print(f"Comparison: {before_path.name} vs {after_path.name}")
    print(f"  Bounding box of differences: {bbox}")
    print(f"  Changed pixels: {diff_count} / {total_pixels} ({pct:.2f}%)")
    
    # Save visual diff where changed pixels are highlighted in neon red
    highlight = arr_a.copy()
    highlight[diff_mask] = [255, 30, 80]
    Image.fromarray(highlight).save(out_diff_path)
    print(f"  Diff highlight saved: {out_diff_path.name}")
    return bbox, diff_count, pct

def main():
    pairs = [
        ("before_silver_inventory_1920x1080.png", "after_silver_inventory_1920x1080.png", "diff_silver_1920x1080.png"),
        ("before_crimson_inventory_1920x1080.png", "after_crimson_inventory_1920x1080.png", "diff_crimson_1920x1080.png"),
        ("before_silver_inventory_1280x720.png", "after_silver_inventory_1280x720.png", "diff_silver_1280x720.png"),
        ("before_silver_inventory_2560x1440.png", "after_silver_inventory_2560x1440.png", "diff_silver_2560x1440.png"),
        ("before_silver_inventory_3440x1440.png", "after_silver_inventory_3440x1440.png", "diff_silver_3440x1440.png"),
    ]
    for b_name, a_name, d_name in pairs:
        diff_pair(BEFORE / b_name, AFTER / a_name, AFTER / d_name)

if __name__ == '__main__':
    main()
