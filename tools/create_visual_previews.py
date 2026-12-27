#!/usr/bin/env python3
"""Generate side-by-side before/after comparison previews and crop details."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BEFORE = ROOT / 'before'
AFTER = ROOT / 'after'
ARTIFACT_DIR = Path(r"C:\Users\amanj\.gemini\antigravity\brain\09be4f25-94b6-4177-a411-f133f7df1c16")
ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)

def side_by_side(before_im, after_im, label_b="BEFORE (R85/F86)", label_a="AFTER (R86)"):
    w, h = before_im.size
    combined = Image.new('RGB', (w * 2, h + 40), (20, 20, 24))
    combined.paste(before_im, (0, 40))
    combined.paste(after_im, (w, 40))
    
    draw = ImageDraw.Draw(combined)
    # Draw simple labels
    draw.text((w // 2 - 80, 10), label_b, fill=(220, 220, 230))
    draw.text((w + w // 2 - 80, 10), label_a, fill=(100, 240, 160))
    draw.line([(w, 0), (w, h + 40)], fill=(60, 65, 75), width=2)
    return combined

def main():
    b_sil = Image.open(BEFORE / "before_silver_inventory_1920x1080.png")
    a_sil = Image.open(AFTER / "after_silver_inventory_1920x1080.png")
    
    # 1. Full view scaled down for web presentation (1920x540 half-res each side -> 1920x580 total)
    b_small = b_sil.resize((960, 540), Image.Resampling.LANCZOS)
    a_small = a_sil.resize((960, 540), Image.Resampling.LANCZOS)
    full_comp = side_by_side(b_small, a_small)
    full_comp.save(ARTIFACT_DIR / "preview_silver_full_comparison.png")
    print("Saved preview_silver_full_comparison.png")
    
    # 2. Stats Column Detail Crop (coordinates in 1920x1080)
    # Stats column is around x: 1250..1880, y: 100..950 in 1920x1080
    # In 1920x1080: stage width = 1920, height = 1080.
    # Scale factor from 1672: 1920 / 1672 = 1.1483.
    # Stats bay: x ~ 1280 to 1820, y ~ 120 to 920.
    crop_box = (1270, 120, 1840, 920)
    b_stats = b_sil.crop(crop_box)
    a_stats = a_sil.crop(crop_box)
    stats_comp = side_by_side(b_stats, a_stats, "STATS BEFORE", "STATS AFTER (R86)")
    stats_comp.save(ARTIFACT_DIR / "preview_stats_comparison.png")
    print("Saved preview_stats_comparison.png")
    
    # 3. Footer Action Prompts Detail Crop (bottom center ink-fade housing)
    # In 1920x1080: footer rect is around x: 500..1420, y: 960..1060
    footer_box = (520, 970, 1400, 1060)
    b_footer = b_sil.crop(footer_box)
    a_footer = a_sil.crop(footer_box)
    footer_comp = side_by_side(b_footer, a_footer, "FOOTER BEFORE (No housing)", "FOOTER AFTER (Ink-fade housing)")
    footer_comp.save(ARTIFACT_DIR / "preview_footer_comparison.png")
    print("Saved preview_footer_comparison.png")
    
    # Also save direct after 1080p full capture for artifact display
    a_sil.resize((1280, 720), Image.Resampling.LANCZOS).save(ARTIFACT_DIR / "after_silver_preview_720p.png")
    a_crim = Image.open(AFTER / "after_crimson_inventory_1920x1080.png")
    a_crim.resize((1280, 720), Image.Resampling.LANCZOS).save(ARTIFACT_DIR / "after_crimson_preview_720p.png")
    print("All comparison previews generated in artifact directory!")

if __name__ == '__main__':
    main()
