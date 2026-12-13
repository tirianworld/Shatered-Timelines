#!/usr/bin/env python3
"""
Post-build optimizer for dist/ before packaging into Android APK:
1. Removes duplicated / unreferenced files from dist/src/assets/ (Vite already bundles static imports).
2. Removes provably unreferenced hash-named uploads from dist/assets/aistudio/.
3. Converts PNG/JPG/JPEG images in dist/ to high-quality WebP (transparently served by GitHubAssetResolver.java)
   and caps oversized textures (e.g. 8907x9408) to crisp retina resolutions using Lanczos resampling.
4. Re-optimizes bloated WebP files when strictly smaller (>10% savings).

Original source files in public/ and src/assets/ are NEVER modified.
"""
import os
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image

Image.MAX_IMAGE_PIXELS = None  # Allow reading 8907x9408 images safely

DIST_DIR = 'dist'
KEEP_EXTS = {'.png', '.jpg', '.jpeg', '.webp'}
NO_RESIZE_PREFIXES = ('assets/cfxr/', 'assets/particles/', 'assets/phaser/')


def build_corpus() -> str:
    parts = []
    for base in ('src', 'export_data'):
        if not os.path.exists(base):
            continue
        for r, _, fs in os.walk(base):
            for f in fs:
                if f.endswith(('.ts', '.tsx', '.css', '.json', '.html')):
                    parts.append(open(os.path.join(r, f), encoding='utf-8', errors='ignore').read())
    if os.path.exists('index.html'):
        parts.append(open('index.html', encoding='utf-8', errors='ignore').read())
    return '\n'.join(parts)


def max_dim_for_rel(rel: str) -> int | None:
    if rel.startswith(NO_RESIZE_PREFIXES):
        return None
    if rel.startswith(('assets/items/', 'assets/portraits/', 'assets/skills/', 'assets/quest_icons/')):
        return 512
    if rel.startswith(('assets/combat/', 'assets/heropage/', 'assets/ui/', 'assets/forge/')):
        return 1024
    return 1280


def optimize_one_image(full_path: str, rel: str) -> tuple[int, int, str]:
    orig_size = os.path.getsize(full_path)
    ext = os.path.splitext(full_path)[1].lower()

    # Keep PWA icons untouched
    if rel.startswith(('pwa-', 'apple-touch-icon')):
        return (orig_size, orig_size, 'skip')

    max_dim = max_dim_for_rel(rel)

    # For already-compact WebP files, skip unless oversized in dimensions or > 90KB
    if ext == '.webp' and orig_size <= 90_000:
        try:
            with Image.open(full_path) as im:
                if max_dim is None or max(im.size) <= max_dim:
                    return (orig_size, orig_size, 'skip')
        except Exception:
            return (orig_size, orig_size, 'err')

    try:
        with Image.open(full_path) as im:
            w, h = im.size
            resized = False
            if max_dim is not None and max(w, h) > max_dim:
                scale = max_dim / float(max(w, h))
                nw = max(1, int(round(w * scale)))
                nh = max(1, int(round(h * scale)))
                if im.mode not in ('RGB', 'RGBA'):
                    im = im.convert('RGBA' if 'A' in im.getbands() or im.mode in ('P', 'LA') else 'RGB')
                im = im.resize((nw, nh), Image.LANCZOS)
                resized = True
            else:
                if im.mode not in ('RGB', 'RGBA'):
                    im = im.convert('RGBA' if 'A' in im.getbands() or im.mode in ('P', 'LA') else 'RGB')

            # Strip alpha channel if image is completely opaque (saves ~25% in WebP)
            if im.mode == 'RGBA':
                alpha_min, _ = im.getchannel('A').getextrema()
                if alpha_min == 255:
                    im = im.convert('RGB')

            out_webp = os.path.splitext(full_path)[0] + '.webp'
            tmp_webp = f'{out_webp}.{threading.get_ident()}.opt.tmp'

            quality = 84 if ext in ('.png', '.jpg', '.jpeg') else 82
            im.save(tmp_webp, format='WEBP', quality=quality, method=4)

        new_size = os.path.getsize(tmp_webp)

        if ext == '.webp':
            # Keep re-encoded WebP if resized OR strictly >=10% smaller
            if resized or new_size < orig_size * 0.90:
                os.replace(tmp_webp, full_path)
                return (orig_size, new_size, 'webp_opt')
            else:
                os.remove(tmp_webp)
                return (orig_size, orig_size, 'keep')
        else:
            # Converting PNG/JPG -> WebP: replace if smaller or resized
            if new_size < orig_size or resized:
                # If a .webp with the exact same stem already existed, only overwrite if smaller
                if os.path.exists(out_webp) and os.path.getsize(out_webp) <= new_size:
                    os.remove(tmp_webp)
                else:
                    os.replace(tmp_webp, out_webp)
                os.remove(full_path)
                return (orig_size, os.path.getsize(out_webp), 'to_webp')
            else:
                os.remove(tmp_webp)
                return (orig_size, orig_size, 'keep')
    except Exception:
        tmp_webp = f'{os.path.splitext(full_path)[0]}.webp.{threading.get_ident()}.opt.tmp'
        if os.path.exists(tmp_webp):
            try:
                os.remove(tmp_webp)
            except OSError:
                pass
        return (orig_size, orig_size, 'err')


def main():
    t0 = time.time()
    corpus = build_corpus()

    # 1. Prune duplicated / unreferenced files in dist/src/assets/images/
    str_refs = set(re.findall(r'/src/assets/images/([^\'"`\s\$\{?]+)', corpus))
    str_stems = {os.path.splitext(x)[0] for x in str_refs}
    pruned_src = 0
    pruned_src_bytes = 0
    src_img_dir = os.path.join(DIST_DIR, 'src', 'assets', 'images')
    if os.path.exists(src_img_dir):
        for r, _, fs in os.walk(src_img_dir):
            for f in fs:
                p = os.path.join(r, f)
                stem = os.path.splitext(f)[0]
                if f not in str_refs and stem not in str_stems:
                    pruned_src_bytes += os.path.getsize(p)
                    os.remove(p)
                    pruned_src += 1

    # 2. Prune provably unreferenced hash-named files in dist/assets/aistudio/
    pruned_ai = 0
    pruned_ai_bytes = 0
    ai_dir = os.path.join(DIST_DIR, 'assets', 'aistudio')
    if os.path.exists(ai_dir):
        for r, _, fs in os.walk(ai_dir):
            for f in fs:
                p = os.path.join(r, f)
                stem = os.path.splitext(f)[0]
                if f not in corpus and stem not in corpus:
                    pruned_ai_bytes += os.path.getsize(p)
                    os.remove(p)
                    pruned_ai += 1

    print(
        f'Pruned dist/src/assets/images: {pruned_src} files ({pruned_src_bytes/1024/1024:.2f} MB) | '
        f'Pruned dist/assets/aistudio: {pruned_ai} files ({pruned_ai_bytes/1024/1024:.2f} MB)'
    )

    # 3. Optimize all remaining images in dist/ in parallel
    tasks = []
    for r, _, fs in os.walk(DIST_DIR):
        for f in fs:
            if os.path.splitext(f)[1].lower() in KEEP_EXTS:
                full = os.path.join(r, f)
                rel = os.path.relpath(full, DIST_DIR).replace('\\', '/')
                tasks.append((full, rel))

    orig_total = new_total = 0
    counts = {'to_webp': 0, 'webp_opt': 0, 'skip': 0, 'keep': 0, 'err': 0}
    workers = max(4, min(16, (os.cpu_count() or 4)))

    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(optimize_one_image, full, rel) for full, rel in tasks]
        for fut in as_completed(futs):
            o, n, status = fut.result()
            orig_total += o
            new_total += n
            counts[status] = counts.get(status, 0) + 1

    # Measure final dist/ total size
    final_files = 0
    final_bytes = 0
    for r, _, fs in os.walk(DIST_DIR):
        for f in fs:
            final_files += 1
            final_bytes += os.path.getsize(os.path.join(r, f))

    dt = time.time() - t0
    print(
        f'Images optimized in {dt:.1f}s ({workers} threads): '
        f'to_webp={counts["to_webp"]}, webp_opt={counts["webp_opt"]}, '
        f'kept={counts["keep"]}, skipped={counts["skip"]}, err={counts["err"]}'
    )
    print(f'Image bytes: {orig_total/1024/1024:.2f} MB -> {new_total/1024/1024:.2f} MB (saved {(orig_total-new_total)/1024/1024:.2f} MB)')
    print(f'Final dist/ total: {final_files} files, {final_bytes/1024/1024:.2f} MB')


if __name__ == '__main__':
    main()
