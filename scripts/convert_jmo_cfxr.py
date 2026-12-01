#!/usr/bin/env python3
"""
100%-Faithful Unity JMO Assets (Cartoon FX Remaster 1-4) -> WebGL2/React Converter.
Reads directly (read-only) from the Unity project's JMO Assets folder and exports:
  - public/assets/jmo_cfxr/textures/<name>.webp  (lossless RGBA preserving exact R/A channels)
  - public/assets/jmo_cfxr/meshes.json           (exact vertices, normals, UVs, UV2s, indices from .fbx & .asset)
  - public/assets/jmo_cfxr/materials.json        (exact CFXR shader type, keywords, blend modes, uniforms, textures)
  - public/assets/jmo_cfxr/prefabs.json          (exact Transform hierarchy + Unity ParticleSystem modules, resolving Prefab Variants)
"""

import json
import math
import os
import re
import struct
import sys
import zlib
from pathlib import Path
from PIL import Image

UNITY_CFXR_ROOT = Path(
    r"C:\Users\anibal\Documents\unity\Proyecto Gordo\My project (7)\Assets\JMO Assets\Cartoon FX Remaster"
)
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "jmo_cfxr"
TEX_OUT_DIR = OUT_DIR / "textures"

# Shader GUID -> shader kind
SHADER_GUIDS = {
    "1a29b4d27eb8b04479ef89c00dea533d": "ubershader",
    "67dfcda17071f4a41be79c4049965e67": "glow",
    "1581eccce46ba384596a1dce7936ab19": "ring",
    "304630dc6079b47419e5333f284382fd": "distortion",
}

# Known FBX submesh fileIDs for cfxr mesh sword_slashes.fbx (guid e82f2cbd6def7ff4c98963f706f00d3e)
SWORD_SLASH_FILEID_TO_GEOM = {
    "-6902207613476042774": "cfxr sword_slash 180 edge",
    "-1184866291630926985": "cfxr sword_slash 180 progressive",
    "3704202257486002460": "cfxr sword_slash 180 thick",
    "-3774817905234982402": "cfxr sword_slash 180 thin",
    "-500900343127920443": "cfxr sword_slash 360 edge",
    "6340031047063490099": "cfxr sword_slash 360 progressive.004",
    "211244379364004032": "cfxr sword_slash 360 thick",
    "3215075968978754175": "cfxr sword_slash 360 thin.001",
}

# Curated comprehensive CFXR 1-4 prefabs covering all 18 heroes & 55+ combat skills
SELECTED_PREFABS = {
    # Electric / Lightning
    "lightning_strike": "Electric/CFXR Lightning Strike + Impact.prefab",
    "lightning_impact": "Electric/CFXR Lightning Impact.prefab",
    "electric_explosion": "Electric/CFXR Electric Explosion.prefab",
    "electric_explosion_green": "Electric/Variants/CFXR Electric Explosion (Green).prefab",
    "electric_barrier": "Electric/CFXR Electric Barrier Simple (HDR).prefab",
    "electric_barrier_green": "Electric/Variants/CFXR Electric Barrier Simple (HDR, Green).prefab",
    "hit_electric_a": "Electric/CFXR3 Hit Electric A (Air).prefab",
    "hit_electric_b": "Electric/CFXR3 Hit Electric B (Air).prefab",
    "sparks_hit_dir": "Electric/CFXR2 Sparks Hit Directional.prefab",
    "sparks_explosion_hdr": "Electric/CFXR4 Sparks Explosion (HDR).prefab",
    # Fire & Explosions
    "fireball_trail": "Fire/CFXR Fireball + Fire Trail.prefab",
    "fireball_a_trail": "Fire/CFXR3 Fireball A + Fire Trail.prefab",
    "fireball_b_trail": "Fire/CFXR3 Fireball B + Fire Trail.prefab",
    "fireball_b_trail_nosmoke": "Fire/Variants/CFXR3 Fireball B + Fire Trail (No Smoke).prefab",
    "hit_fire_a": "Fire/CFXR3 Hit Fire A (Air).prefab",
    "hit_fire_b": "Fire/CFXR3 Hit Fire B (Air).prefab",
    "fire_shield_a": "Fire/CFXR3 Fire Shield A.prefab",
    "fire_explosion_a": "Explosions/CFXR3 Fire Explosion A.prefab",
    "fire_explosion_b": "Explosions/CFXR3 Fire Explosion B.prefab",
    "fire_explosion_rainbow": "Explosions/Variants/CFXR3 Fire Explosion B (Rainbow).prefab",
    "explosion_2_bigger": "Explosions/CFXR Explosion 2 Bigger.prefab",
    "explosion_orange_hdr": "Explosions/CFXR4 Explosion Orange (HDR) + Smoke.prefab",
    "explosion_green_hdr": "Explosions/Variants/CFXR4 Explosion Green (HDR).prefab",
    "explosion_purple_hdr": "Explosions/Variants/CFXR4 Explosion Purple (HDR).prefab",
    "monster_explosion_purple": "Explosions/CFXR4 Monster Explosion Purple (HDR, Small).prefab",
    "wave_explosion_blue": "Explosions/Variants/CFXR4 Wave Explosion Blue.prefab",
    "wave_explosion_red": "Explosions/Variants/CFXR4 Wave Explosion Red.prefab",
    "wave_explosion_purple": "Explosions/CFXR4 Wave Explosion Purple.prefab",
    "muzzle_flash": "Explosions/CFXR2 Canon Muzzle Flash.prefab",
    # Ice
    "iceball_a_trail": "Ice/CFXR3 Iceball A + Ice Trail.prefab",
    "iceball_b_trail": "Ice/CFXR3 Iceball B + Ice Trail.prefab",
    "hit_ice_a": "Ice/CFXR3 Hit Ice A (Air).prefab",
    "hit_ice_b": "Ice/CFXR3 Hit Ice B (Air).prefab",
    "hit_ice_debris": "Ice/CFXR3 Ice Debris Hit (Lit).prefab",
    "ice_shield": "Ice/CFXR3 Ice Shield.prefab",
    # Sword Trails & Sword Hits (CFXR4)
    "sword_trail_fire_180": "Sword Trails/Fire/CFXR4 Sword Trail FIRE (180 Thick).prefab",
    "sword_trail_fire_360": "Sword Trails/Fire/CFXR4 Sword Trail FIRE (360 Thick).prefab",
    "sword_hit_fire_slash": "Sword Trails/Fire/CFXR4 Sword Hit FIRE (Slash).prefab",
    "sword_hit_fire_cross": "Sword Trails/Fire/CFXR4 Sword Hit FIRE (Cross).prefab",
    "sword_trail_ice_180": "Sword Trails/Ice/CFXR4 Sword Trail ICE (180 Thick).prefab",
    "sword_hit_ice_slash": "Sword Trails/Ice/CFXR4 Sword Hit ICE (Slash).prefab",
    "sword_hit_ice_cross": "Sword Trails/Ice/CFXR4 Sword Hit ICE (Cross).prefab",
    "sword_trail_light_180": "Sword Trails/Magical/CFXR4 Sword Trail LIGHT (180 Thick).prefab",
    "sword_trail_light_360": "Sword Trails/Magical/CFXR4 Sword Trail LIGHT (360 Thick).prefab",
    "sword_hit_light_slash": "Sword Trails/Magical/CFXR4 Sword Hit LIGHT (Slash).prefab",
    "sword_hit_light_cross": "Sword Trails/Magical/CFXR4 Sword Hit LIGHT (Cross).prefab",
    "sword_trail_ghost_180": "Sword Trails/Magical/CFXR4 Sword Trail GHOST (180 Spiral).prefab",
    "sword_trail_ghost_360": "Sword Trails/Magical/CFXR4 Sword Trail GHOST (360 Edge).prefab",
    "sword_hit_ghost_slash": "Sword Trails/Magical/CFXR4 Sword Hit GHOST (Slash).prefab",
    "sword_trail_poison_180": "Sword Trails/Magical/CFXR4 Sword Slash POISON (180 Thick).prefab",
    "sword_trail_poison_360": "Sword Trails/Magical/CFXR4 Sword Slash POISON (360 Spiral).prefab",
    "sword_hit_poison_slash": "Sword Trails/Magical/CFXR4 Sword Hit POISON (Slash).prefab",
    "sword_hit_poison_cross": "Sword Trails/Magical/CFXR4 Sword Hit POISON (Cross).prefab",
    "sword_trail_slash_180": "Sword Trails/Plain/CFXR4 Sword Trail SLASH (180 Thick).prefab",
    "sword_hit_slash_slash": "Sword Trails/Plain/CFXR4 Sword Hit SLASH (Slash).prefab",
    "sword_trail_tech_180": "Sword Trails/Tech/CFXR4 Sword Trail TECH (180 Thick).prefab",
    "sword_hit_tech_cross": "Sword Trails/Tech/CFXR4 Sword Hit TECH (Cross).prefab",
    # Light & Magic
    "hit_light_a": "Light/CFXR3 Hit Light A (Air).prefab",
    "hit_light_a_green": "Light/Variants/CFXR3 Hit Light A (Air, Green).prefab",
    "hit_light_b": "Light/CFXR3 Hit Light B (Air).prefab",
    "hit_light_c_pink": "Light/Variants/CFXR3 Hit Light C (Air, Pink).prefab",
    "hit_light_fireworks": "Light/CFXR3 Hit Light Fireworks.prefab",
    "lightball_a_trail": "Light/CFXR3 Lightball A + Trail.prefab",
    "lightball_b_trail": "Light/CFXR3 Lightball B + Trail.prefab",
    "resurrection_light": "Light/Variants/CFXR3 Resurrection Light (Circle).prefab",
    "magic_aura_a_runic": "Magic Misc/CFXR3 Magic Aura A (Runic).prefab",
    "magic_aura_b_runic": "Magic Misc/CFXR3 Magic Aura B (Runic).prefab",
    "hit_magic_stars_rainbow": "Magic Misc/CFXR3 Hit Magical Stars (Rainbow).prefab",
    "hit_magic_stars_pink": "Magic Misc/Variants/CFXR3 Hit Magical Stars (Pink).prefab",
    "falling_stars": "Magic Misc/CFXR4 Falling Stars.prefab",
    "shiny_treasure": "Magic Misc/CFXR4 Shiny Treasure Content.prefab",
    # Eerie / Necrotic / Poison
    "souls_escape": "Eerie/CFXR2 Souls Escape.prefab",
    "skull_fire_blue": "Eerie/Variants/CFXR2 Skull Head + Eyes (Fire HDR, Blue).prefab",
    "skull_resonance": "Eerie/CFXR2 Skull Head + Eyes Resonance.prefab",
    "poison_cloud_skulls": "Eerie/CFXR2 Poison Cloud + Skulls.prefab",
    "poison_cloud_purple": "Eerie/Variants/CFXR2 Poison Cloud + Skulls (Purple).prefab",
    "magic_exp_purple_blue": "Eerie/CFXR2 Magic Explosion Spherical (Lit, Purple+Blue).prefab",
    "magic_exp_red_yellow": "Eerie/Variants/CFXR2 Magic Explosion Spherical (Lit, Red+Yellow).prefab",
    "magic_exp_green": "Eerie/Variants/CFXR2 Magic Explosion (Lit, Green).prefab",
    # Space / Lasers / Plasma
    "laser_orange_trail": "Space/CFXR4 Laser + Trail (Orange).prefab",
    "laser_orange_impact": "Space/CFXR4 Laser Impact (Orange).prefab",
    "laser_blue_trail": "Space/Variants/CFXR4 Laser + Trail (Blue).prefab",
    "laser_blue_impact": "Space/Variants/CFXR4 Laser Impact (Blue).prefab",
    "laser_donut_blue_trail": "Space/Variants/CFXR4 Laser Donut + Trail (Blue).prefab",
    "plasma_shoot_blue": "Space/CFXR4 Plasma Shoot (Blue).prefab",
    "teleporter_rings_purple": "Space/CFXR4 Teleporter Rings Upwards (HDR, Purple).prefab",
    # Liquids / Nature / Misc
    "water_splash": "Liquids/CFXR Water Splash.prefab",
    "bubbles_hit": "Liquids/CFXR4 Bubbles Hit.prefab",
    "hit_leaves_a": "Nature/CFXR3 Hit Leaves A (Lit).prefab",
    "hit_petals": "Nature/CFXR3 Hit Petals (Lit).prefab",
    "wind_trails": "Nature/CFXR4 Wind Trails.prefab",
    "hit_pow_cartoon": "Misc/CFXR4 Hit Pow Cartoon.prefab",
    "hit_misc_a": "Misc/CFXR3 Hit Misc A.prefab",
    "smoke_poof": "Misc/CFXR Smoke Poof.prefab",
    "poison_cloud": "Misc/CFXR2 Poison Cloud.prefab",
    "power_aura": "Misc/CFXR2 Power Aura (Loop).prefab",
    # Expanded AAA library (+47 iconic CFXR 1-4 prefabs for multi-layered combos!)
    "fire_breath": "Fire/CFXR Fire Breath.prefab",
    "fire_ring": "Fire/CFXR Fire Ring.prefab",
    "flamethrower_smoke": "Fire/CFXR4 Flamethrower + Smoke.prefab",
    "hit_fire_c": "Fire/CFXR3 Hit Fire C (Air).prefab",
    "hit_fire_d_ground": "Fire/CFXR3 Hit Fire D (Ground).prefab",
    "explosion_1": "Explosions/CFXR Explosion 1.prefab",
    "explosion_3_bigger": "Explosions/CFXR Explosion 3 Bigger.prefab",
    "explosion_smoke_2_hdr": "Explosions/CFXR Explosion Smoke 2 (HDR).prefab",
    "explosion_projections": "Explosions/CFXR2 Explosion + Projections (Lit).prefab",
    "explosion_quick": "Explosions/CFXR4 Explosion Quick.prefab",
    "firework_glows_cyan_purple": "Explosions/CFXR4 Firework with Glows Cyan-Purple (HDR).prefab",
    "electrified_1": "Electric/CFXR Electrified 1.prefab",
    "electrified_2": "Electric/CFXR Electrified 2.prefab",
    "hit_electric_c": "Electric/CFXR3 Hit Electric C (Air).prefab",
    "sparks_exp_double": "Electric/CFXR4 Sparks Explosion Double.prefab",
    "sparks_exp_straight_double": "Electric/CFXR4 Sparks Explosion Straight Double.prefab",
    "sparks_hit_omni": "Electric/CFXR2 Sparks Hit Omni.prefab",
    "hit_ice_a_ground": "Ice/CFXR3 Hit Ice A (Ground).prefab",
    "hit_ice_b_ground": "Ice/CFXR3 Hit Ice B (Ground).prefab",
    "hit_light_c": "Light/CFXR3 Hit Light C (Air).prefab",
    "sky_rays": "Light/CFXR3 Sky Rays (Loop).prefab",
    "light_glow_a": "Light/CFXR3 LightGlow A (Loop).prefab",
    "magic_fountain": "Magic Misc/CFXR3 Magic Fountain.prefab",
    "disintegrate_hdr": "Magic Misc/CFXR4 Disintegrate (HDR).prefab",
    "disintegrate_cyan_hdr": "Magic Misc/Variants/CFXR4 Disintegrate Cyan (HDR).prefab",
    "shiny_star_field": "Magic Misc/CFXR4 Shiny Star Field.prefab",
    "bouncing_glows_bubble": "Magic Misc/CFXR4 Bouncing Glows Bubble (Blue Purple).prefab",
    "skull_heads_burst": "Eerie/CFXR2 Skull Heads Burst.prefab",
    "enemy_explosion_lit": "Eerie/CFXR2 Enemy Explosion (Lit).prefab",
    "blood_directional": "Liquids/CFXR2 Blood (Directional).prefab",
    "blood_shape_splash": "Liquids/CFXR2 Blood Shape Splash.prefab",
    "bubbles_whirl": "Liquids/CFXR4 Bubbles Whirl.prefab",
    "shield_leaves_a": "Nature/CFXR3 Shield Leaves A (Lit).prefab",
    "hit_leaves_b": "Nature/CFXR3 Hit Leaves B (Lit).prefab",
    "wind_zone": "Nature/CFXR4 Wind Zone.prefab",
    "flash": "Misc/CFXR Flash.prefab",
    "lines_poof": "Misc/CFXR Lines Poof.prefab",
    "magic_poof": "Misc/CFXR Magic Poof.prefab",
    "portal": "Misc/CFXR Portal.prefab",
    "hit_misc_b": "Misc/CFXR3 Hit Misc B.prefab",
    "hit_misc_d": "Misc/CFXR3 Hit Misc D.prefab",
    "sword_trail_fire_180_edge": "Sword Trails/Fire/CFXR4 Sword Trail FIRE (180 Edge).prefab",
    "sword_trail_ice_180_edge": "Sword Trails/Ice/CFXR4 Sword Trail ICE (180 Edge).prefab",
    "sword_trail_ice_360": "Sword Trails/Ice/CFXR4 Sword Trail ICE (360 Thick).prefab",
    "sword_trail_light_180_edge": "Sword Trails/Magical/CFXR4 Sword Trail LIGHT (180 Edge).prefab",
    "sword_trail_poison_180_edge": "Sword Trails/Magical/CFXR4 Sword Slash POISON (180 Edge).prefab",
    "sword_trail_tech_360": "Sword Trails/Tech/CFXR4 Sword Trail TECH (360 Thick).prefab",
}


# ============================================================================
# 1. UNITY YAML PARSER (handles %YAML 1.1, !u!classID &fileID, inline dicts)
# ============================================================================

def parse_scalar(val: str):
    val = val.strip()
    if val == "":
        return ""
    if val == "{}":
        return {}
    if val == "[]":
        return []
    if val.startswith("{") and val.endswith("}"):
        inner = val[1:-1].strip()
        if not inner:
            return {}
        out = {}
        for part in inner.split(","):
            if ":" in part:
                k, v = part.split(":", 1)
                out[k.strip()] = parse_scalar(v)
        return out
    if (val.startswith("'") and val.endswith("'")) or (val.startswith('"') and val.endswith('"')):
        return val[1:-1]
    try:
        if "." in val or "e" in val or "E" in val:
            return float(val)
        return int(val)
    except ValueError:
        return val


def parse_unity_yaml(text: str):
    """Parse multi-document Unity YAML into list of (class_id, file_id, root_type, data_dict)."""
    docs = []
    # Split on document headers: --- !u!<classID> &<fileID> [stripped]
    parts = re.split(r"^--- !u!(\d+) &(-?\d+)(?: stripped)?\r?$", text, flags=re.MULTILINE)
    # parts[0] is %YAML header; then triples (class_id, file_id, body)
    for i in range(1, len(parts), 3):
        class_id = int(parts[i])
        file_id = parts[i + 1]
        body = parts[i + 2]
        lines = body.splitlines()
        root_type = None
        parsed = {}
        # Stack of (indent, container, last_key)
        stack = [(-1, parsed)]
        idx = 0
        n = len(lines)
        while idx < n:
            raw = lines[idx]
            idx += 1
            if not raw.strip() or raw.lstrip().startswith("#"):
                continue
            indent = len(raw) - len(raw.lstrip(" "))
            stripped = raw.strip()

            # Join multi-line inline { ... } blocks
            if "{" in stripped and "}" not in stripped:
                while idx < n and "}" not in stripped:
                    stripped += " " + lines[idx].strip()
                    idx += 1

            # Pop stack to parent indent
            while len(stack) > 1 and indent <= stack[-1][0]:
                # Note: list items at same indent as parent key belong to parent list!
                if stripped.startswith("- ") and indent == stack[-1][0] and isinstance(stack[-1][1], list):
                    break
                stack.pop()

            parent_indent, parent = stack[-1]

            if indent == 0 and stripped.endswith(":") and not stripped.startswith("- "):
                root_type = stripped[:-1]
                stack = [(0, parsed)]
                continue

            if stripped.startswith("- "):
                rest = stripped[2:].strip()
                if not isinstance(parent, list):
                    # Convert previous empty placeholder or wrap
                    continue
                if not rest:
                    item = {}
                    parent.append(item)
                    stack.append((indent + 2, item))
                elif ":" in rest and not rest.startswith("{"):
                    k, v = rest.split(":", 1)
                    k = k.strip()
                    v = v.strip()
                    item = {}
                    parent.append(item)
                    if v == "":
                        # Peek next line to decide dict vs list
                        nxt_is_list = False
                        j = idx
                        while j < n and not lines[j].strip():
                            j += 1
                        if j < n and lines[j].strip().startswith("- "):
                            nxt_is_list = True
                        child = [] if nxt_is_list else {}
                        item[k] = child
                        stack.append((indent + 1, item))
                        stack.append((indent + 2, child))
                    else:
                        item[k] = parse_scalar(v)
                        stack.append((indent + 1, item))
                else:
                    parent.append(parse_scalar(rest))
            elif ":" in stripped:
                k, v = stripped.split(":", 1)
                k = k.strip()
                v = v.strip()
                if isinstance(parent, dict):
                    if v == "":
                        # Peek next non-empty line
                        j = idx
                        while j < n and not lines[j].strip():
                            j += 1
                        if j < n:
                            nxt = lines[j]
                            nxt_indent = len(nxt) - len(nxt.lstrip(" "))
                            nxt_strip = nxt.strip()
                            if nxt_strip.startswith("- ") and nxt_indent >= indent:
                                child = []
                                parent[k] = child
                                stack.append((nxt_indent, child))
                            elif nxt_indent > indent:
                                child = {}
                                parent[k] = child
                                stack.append((indent, child))
                            else:
                                parent[k] = ""
                        else:
                            parent[k] = ""
                    else:
                        parent[k] = parse_scalar(v)
        docs.append((class_id, file_id, root_type, parsed))
    return docs


# ============================================================================
# 2. BINARY FBX & UNITY .ASSET MESH EXTRACTOR
# ============================================================================

def parse_fbx_nodes(data: bytes):
    version = struct.unpack_from("<I", data, 23)[0]
    is64 = version >= 7500
    pos = 27
    null_size = 25 if is64 else 13

    def read_node(p):
        if is64:
            end_offset, num_props, prop_len, name_len = struct.unpack_from("<QQQB", data, p)
            p += 25
        else:
            end_offset, num_props, prop_len, name_len = struct.unpack_from("<IIIB", data, p)
            p += 13
        if end_offset == 0:
            return None, p
        name = data[p : p + name_len].decode("utf-8", "replace")
        p += name_len
        props = []
        for _ in range(num_props):
            t = chr(data[p])
            p += 1
            if t == "Y":
                val = struct.unpack_from("<h", data, p)[0]; p += 2
            elif t == "C":
                val = data[p] != 0; p += 1
            elif t == "I":
                val = struct.unpack_from("<i", data, p)[0]; p += 4
            elif t == "F":
                val = struct.unpack_from("<f", data, p)[0]; p += 4
            elif t == "D":
                val = struct.unpack_from("<d", data, p)[0]; p += 8
            elif t == "L":
                val = struct.unpack_from("<q", data, p)[0]; p += 8
            elif t in ("S", "R"):
                l = struct.unpack_from("<I", data, p)[0]; p += 4
                val = data[p : p + l]
                if t == "S":
                    val = val.decode("utf-8", "replace")
                p += l
            elif t in ("f", "d", "l", "i", "b"):
                arr_len, enc, comp_len = struct.unpack_from("<III", data, p); p += 12
                raw = data[p : p + comp_len]; p += comp_len
                if enc == 1:
                    raw = zlib.decompress(raw)
                fmt = {"f": "f", "d": "d", "l": "q", "i": "i", "b": "B"}[t]
                val = struct.unpack("<" + fmt * arr_len, raw)
            else:
                raise ValueError(f"Unknown FBX prop type {t}")
            props.append(val)
        children = []
        while p < end_offset - null_size:
            ch, p = read_node(p)
            if ch is None:
                break
            children.append(ch)
        return (name, props, children), end_offset

    nodes = []
    while pos < len(data) - null_size:
        n, pos = read_node(pos)
        if n is None:
            break
        nodes.append(n)
    return nodes


def extract_fbx_meshes(fbx_path: Path):
    """Returns dict of {geom_name: {pos, norm, uv, idx}} in Unity coordinate space (scale 0.01 if cm)."""
    data = fbx_path.read_bytes()
    nodes = parse_fbx_nodes(data)
    unit_scale = 0.01  # FBX default cm -> Unity m
    for n in nodes:
        if n[0] == "GlobalSettings":
            for ch in n[2]:
                if ch[0] == "Properties70":
                    for p in ch[2]:
                        if p[1] and p[1][0] == "UnitScaleFactor":
                            unit_scale = float(p[1][-1]) * 0.01
    meshes = {}
    for n in nodes:
        if n[0] != "Objects":
            continue
        for ch in n[2]:
            if ch[0] != "Geometry":
                continue
            raw_name = ch[1][1] if len(ch[1]) > 1 else "mesh"
            geom_name = raw_name.split("\x00")[0].strip()
            verts = None
            poly_idx = None
            normals = None
            normal_map = "ByPolygonVertex"
            normal_ref = "Direct"
            normal_idx = None
            uvs = None
            uv_idx = None
            uv_map = "ByPolygonVertex"
            uv_ref = "IndexToDirect"
            for sub in ch[2]:
                sn = sub[0]
                if sn == "Vertices":
                    verts = sub[1][0]
                elif sn == "PolygonVertexIndex":
                    poly_idx = sub[1][0]
                elif sn == "LayerElementNormal":
                    for ls in sub[2]:
                        if ls[0] == "Normals":
                            normals = ls[1][0]
                        elif ls[0] == "NormalsIndex":
                            normal_idx = ls[1][0]
                        elif ls[0] == "MappingInformationType":
                            normal_map = ls[1][0]
                        elif ls[0] == "ReferenceInformationType":
                            normal_ref = ls[1][0]
                elif sn == "LayerElementUV":
                    for ls in sub[2]:
                        if ls[0] == "UV":
                            uvs = ls[1][0]
                        elif ls[0] == "UVIndex":
                            uv_idx = ls[1][0]
                        elif ls[0] == "MappingInformationType":
                            uv_map = ls[1][0]
                        elif ls[0] == "ReferenceInformationType":
                            uv_ref = ls[1][0]
            if not verts or not poly_idx:
                continue

            # Triangulate polygons and expand per-corner vertices so UVs/normals match exactly
            out_pos = []
            out_norm = []
            out_uv = []
            out_idx = []
            vert_cache = {}

            poly = []
            pv_cursor = 0
            for raw_i in poly_idx:
                end_poly = raw_i < 0
                vi = (~raw_i) if end_poly else raw_i
                poly.append((vi, pv_cursor))
                pv_cursor += 1
                if end_poly:
                    # Fan triangulate (Unity flips X on FBX import, so reverse winding!)
                    for k in range(1, len(poly) - 1):
                        tri = [poly[0], poly[k + 1], poly[k]]
                        for v_i, pvi in tri:
                            px = -verts[v_i * 3] * unit_scale
                            py = verts[v_i * 3 + 1] * unit_scale
                            pz = verts[v_i * 3 + 2] * unit_scale

                            nx, ny, nz = 0.0, 1.0, 0.0
                            if normals:
                                ni = v_i if normal_map == "ByVertice" else pvi
                                if normal_ref == "IndexToDirect" and normal_idx:
                                    ni = normal_idx[ni]
                                if ni * 3 + 2 < len(normals):
                                    nx = -normals[ni * 3]
                                    ny = normals[ni * 3 + 1]
                                    nz = normals[ni * 3 + 2]

                            u, v = 0.0, 0.0
                            if uvs:
                                ui = v_i if uv_map == "ByVertice" else pvi
                                if uv_ref == "IndexToDirect" and uv_idx:
                                    ui = uv_idx[ui]
                                if ui * 2 + 1 < len(uvs):
                                    u = uvs[ui * 2]
                                    v = uvs[ui * 2 + 1]

                            key = (
                                round(px, 5), round(py, 5), round(pz, 5),
                                round(nx, 4), round(ny, 4), round(nz, 4),
                                round(u, 5), round(v, 5),
                            )
                            idx_out = vert_cache.get(key)
                            if idx_out is None:
                                idx_out = len(out_pos) // 3
                                vert_cache[key] = idx_out
                                out_pos.extend([round(px, 5), round(py, 5), round(pz, 5)])
                                out_norm.extend([round(nx, 4), round(ny, 4), round(nz, 4)])
                                out_uv.extend([round(u, 5), round(v, 5)])
                            out_idx.append(idx_out)
                    poly = []

            meshes[geom_name] = {
                "pos": out_pos,
                "norm": out_norm,
                "uv": out_uv,
                "idx": out_idx,
            }
    return meshes


def extract_unity_asset_mesh(asset_path: Path):
    """Extract Unity serialized Mesh .asset (raw hex m_IndexBuffer & _typelessdata)."""
    txt = asset_path.read_text(encoding="utf-8", errors="ignore")
    docs = parse_unity_yaml(txt)
    for cid, fid, rtype, d in docs:
        if rtype == "Mesh":
            idx_hex = str(d.get("m_IndexBuffer", "")).strip()
            vdata = d.get("m_VertexData", {})
            vcount = int(vdata.get("m_VertexCount", 0))
            data_hex = str(vdata.get("_typelessdata", "")).strip()
            channels = vdata.get("m_Channels", [])
            submeshes = d.get("m_SubMeshes", [])
            if not idx_hex or not data_hex or vcount == 0:
                continue
            idx_bytes = bytes.fromhex(idx_hex)
            icount = int(submeshes[0].get("indexCount", len(idx_bytes) // 2)) if submeshes else len(idx_bytes) // 2
            indices = list(struct.unpack_from(f"<{icount}H", idx_bytes, 0))
            vbytes = bytes.fromhex(data_hex)
            stride = len(vbytes) // vcount

            # Unity VertexChannel indices: 0=pos, 1=norm, 2=tangent, 3=color, 4=uv0, 5=uv1
            def get_ch(ch_idx):
                if ch_idx < len(channels):
                    dim = int(channels[ch_idx].get("dimension", 0))
                    off = int(channels[ch_idx].get("offset", 0))
                    if dim > 0:
                        return off, dim
                return None

            c_pos = get_ch(0)
            c_norm = get_ch(1)
            c_uv0 = get_ch(4)
            c_uv1 = get_ch(5)

            out_pos, out_norm, out_uv, out_uv2 = [], [], [], []
            for vi in range(vcount):
                base = vi * stride
                if c_pos:
                    x, y, z = struct.unpack_from("<3f", vbytes, base + c_pos[0])
                    out_pos.extend([round(x, 5), round(y, 5), round(z, 5)])
                else:
                    out_pos.extend([0.0, 0.0, 0.0])
                if c_norm:
                    nx, ny, nz = struct.unpack_from("<3f", vbytes, base + c_norm[0])
                    out_norm.extend([round(nx, 4), round(ny, 4), round(nz, 4)])
                else:
                    out_norm.extend([0.0, 0.0, 1.0])
                if c_uv0:
                    u, v = struct.unpack_from("<2f", vbytes, base + c_uv0[0])
                    out_uv.extend([round(u, 5), round(v, 5)])
                else:
                    out_uv.extend([0.0, 0.0])
                if c_uv1:
                    u2, v2 = struct.unpack_from("<2f", vbytes, base + c_uv1[0])
                    out_uv2.extend([round(u2, 5), round(v2, 5)])

            mesh_obj = {"pos": out_pos, "norm": out_norm, "uv": out_uv, "idx": indices}
            if out_uv2:
                mesh_obj["uv2"] = out_uv2
            return mesh_obj
    return None


# ============================================================================
# 3. INDEX ALL UNITY GUIDs IN CARTOON FX REMASTER
# ============================================================================

def index_guids(root: Path):
    guid_to_path = {}
    for meta in root.rglob("*.meta"):
        txt = meta.read_text(encoding="utf-8", errors="ignore")
        m = re.search(r"^guid:\s*([0-9a-f]{32})", txt, re.MULTILINE)
        if m:
            asset_path = meta.with_suffix("")
            if asset_path.exists():
                guid_to_path[m.group(1)] = asset_path
    return guid_to_path


# ============================================================================
# 4. RESOLVE PREFAB (INCLUDING NESTED PREFAB VARIANTS!)
# ============================================================================

def apply_modification(obj, prop_path: str, val, obj_ref):
    """Apply Unity PrefabInstance m_Modification propertyPath onto a parsed dict."""
    # Convert Array.data[N] to [N]
    tokens = []
    for seg in prop_path.split("."):
        if seg == "Array":
            continue
        m = re.match(r"data\[(\d+)\]$", seg)
        if m:
            tokens.append(int(m.group(1)))
        else:
            tokens.append(seg)

    target_val = obj_ref if (isinstance(obj_ref, dict) and obj_ref.get("fileID", 0) != 0) else parse_scalar(str(val))
    cur = obj
    for idx, tok in enumerate(tokens[:-1]):
        nxt = tokens[idx + 1]
        if isinstance(tok, int):
            if isinstance(cur, list):
                while len(cur) <= tok:
                    cur.append({} if not isinstance(nxt, int) else [])
                cur = cur[tok]
            else:
                return
        else:
            if not isinstance(cur, dict):
                return
            if tok not in cur or cur[tok] == "" or cur[tok] is None:
                cur[tok] = [] if isinstance(nxt, int) else {}
            cur = cur[tok]

    last = tokens[-1]
    if isinstance(last, int):
        if isinstance(cur, list):
            while len(cur) <= last:
                cur.append(None)
            cur[last] = target_val
    elif isinstance(cur, dict):
        cur[last] = target_val


def load_resolved_prefab_docs(prefab_path: Path, guid_to_path: dict, depth=0):
    """Returns dict of {fileID_str: (class_id, root_type, data_dict)} resolving nested PrefabInstance variants."""
    if depth > 8:
        return {}
    txt = prefab_path.read_text(encoding="utf-8", errors="ignore")
    # Detect which fileIDs are 'stripped' wrappers referencing a source prefab object
    stripped_ids = set(re.findall(r"^--- !u!\d+ &(-?\d+) stripped\r?$", txt, flags=re.MULTILINE))
    docs = parse_unity_yaml(txt)

    local_docs = {}
    stripped_map = {}  # stripped_fid -> source_fid (from m_CorrespondingSourceObject)
    prefab_instances = []
    for cid, fid, rtype, d in docs:
        if fid in stripped_ids:
            cso = d.get("m_CorrespondingSourceObject", {})
            src_fid = str(cso.get("fileID", "")) if isinstance(cso, dict) else ""
            if src_fid:
                stripped_map[fid] = src_fid
        elif rtype == "PrefabInstance":
            prefab_instances.append((fid, d))
        else:
            local_docs[fid] = (cid, rtype, d)

    # Start with resolved base prefab docs if this prefab is a Variant
    # Prefer root PrefabInstances (m_TransformParent == 0) first and avoid duplicate identical-GUID stubs
    def _pi_sort_key(item):
        tp = item[1].get("m_Modification", {}).get("m_TransformParent", {})
        tp_fid = str(tp.get("fileID", "0")) if isinstance(tp, dict) else "0"
        return 0 if tp_fid in ("0", "") else 1

    resolved = {}
    seen_src_guids = set()
    for pi_fid, pi in sorted(prefab_instances, key=_pi_sort_key):
        cso = pi.get("m_CorrespondingSourceObject", {})
        is_nested_override = isinstance(cso, dict) and str(cso.get("fileID", "0")) not in ("0", "")
        src = pi.get("m_SourcePrefab", {})
        src_guid = src.get("guid") if isinstance(src, dict) else None
        if is_nested_override or (src_guid and src_guid in seen_src_guids):
            # Override stub for an already-loaded PrefabInstance
            mods = pi.get("m_Modification", {}).get("m_Modifications", [])
            if isinstance(mods, list):
                for m in mods:
                    if not isinstance(m, dict):
                        continue
                    tgt = m.get("target", {})
                    tgt_fid = str(tgt.get("fileID", "")) if isinstance(tgt, dict) else ""
                    ppath = str(m.get("propertyPath", ""))
                    val = m.get("value", "")
                    oref = m.get("objectReference", {})
                    if tgt_fid in resolved and ppath:
                        apply_modification(resolved[tgt_fid][2], ppath, val, oref)
            continue
        if src_guid and src_guid in guid_to_path:
            seen_src_guids.add(src_guid)
            base_docs = load_resolved_prefab_docs(guid_to_path[src_guid], guid_to_path, depth + 1)
            base_copy = json.loads(json.dumps(base_docs))
            mods = pi.get("m_Modification", {}).get("m_Modifications", [])
            if isinstance(mods, list):
                for m in mods:
                    if not isinstance(m, dict):
                        continue
                    tgt = m.get("target", {})
                    tgt_fid = str(tgt.get("fileID", "")) if isinstance(tgt, dict) else ""
                    ppath = str(m.get("propertyPath", ""))
                    val = m.get("value", "")
                    oref = m.get("objectReference", {})
                    if tgt_fid in base_copy and ppath:
                        apply_modification(base_copy[tgt_fid][2], ppath, val, oref)

            # Unity Nested Prefab Variant IDs: every object inherited through PrefabInstance `pi_fid`
            # gets exposed to child variants under `orig_fid ^ pi_fid` (exact 64-bit Unity XOR formula!).
            pi_int = int(pi_fid) if pi_fid.lstrip("-").isdigit() else 0
            xor_remap = {}
            for k, v in base_copy.items():
                if k.lstrip("-").isdigit() and pi_int != 0:
                    new_k = str(int(k) ^ pi_int)
                    xor_remap[k] = new_k
                    resolved[new_k] = v
                else:
                    resolved[k] = v

            if xor_remap:
                def remap_xor_refs(node):
                    if isinstance(node, dict):
                        if "fileID" in node and len(node) <= 2 and "guid" not in node:
                            f = str(node["fileID"])
                            if f in xor_remap:
                                nk = xor_remap[f]
                                node["fileID"] = int(nk) if nk.lstrip("-").isdigit() else nk
                        else:
                            for vv in node.values():
                                remap_xor_refs(vv)
                    elif isinstance(node, list):
                        for vv in node:
                            remap_xor_refs(vv)

                for _, (_, _, dd) in resolved.items():
                    remap_xor_refs(dd)

    # Also apply any stripped_map aliases where Unity kept an explicit stripped ID
    alias_to_canonical = {}
    for s_fid, orig_fid in stripped_map.items():
        if s_fid not in resolved and orig_fid in resolved:
            resolved[s_fid] = resolved[orig_fid]
            alias_to_canonical[orig_fid] = s_fid
    if alias_to_canonical:
        for orig_fid in alias_to_canonical:
            resolved.pop(orig_fid, None)

        def remap_refs(node):
            if isinstance(node, dict):
                if "fileID" in node and len(node) <= 2 and "guid" not in node:
                    f = str(node["fileID"])
                    if f in alias_to_canonical:
                        nk = alias_to_canonical[f]
                        node["fileID"] = int(nk) if nk.lstrip("-").isdigit() else nk
                else:
                    for v in node.values():
                        remap_refs(v)
            elif isinstance(node, list):
                for v in node:
                    remap_refs(v)

        for _, (_, _, d) in resolved.items():
            remap_refs(d)

    # Add non-stripped local objects (e.g., child ParticleSystems added in this Prefab Variant!)
    for fid, item in local_docs.items():
        resolved[fid] = item

    return resolved


# ============================================================================
# 5. PARSE UNITY PARTICLE SYSTEM MODULES INTO COMPACT JSON
# ============================================================================

def safe_float(val, default=0.0, digits=4):
    try:
        f = float(val)
    except (TypeError, ValueError):
        return default
    if math.isnan(f):
        return default
    if math.isinf(f):
        return 1000.0 if f > 0 else -1000.0
    return round(f, digits)


def extract_curve(c):
    if not isinstance(c, dict):
        return [{"t": 0, "v": 1, "in": 0, "out": 0}, {"t": 1, "v": 1, "in": 0, "out": 0}]
    keys = c.get("m_Curve", [])
    if not isinstance(keys, list) or not keys:
        return [{"t": 0, "v": 1, "in": 0, "out": 0}, {"t": 1, "v": 1, "in": 0, "out": 0}]
    out = []
    for k in keys:
        if isinstance(k, dict):
            out.append({
                "t": safe_float(k.get("time", 0), 0.0, 4),
                "v": safe_float(k.get("value", 1), 1.0, 4),
                "in": safe_float(k.get("inSlope", 0), 0.0, 4),
                "out": safe_float(k.get("outSlope", 0), 0.0, 4),
            })
    return out


def extract_minmax_curve(mm, default_scalar=1.0):
    if not isinstance(mm, dict):
        return {"mode": 0, "s": default_scalar}
    mode = int(mm.get("minMaxState", 0))
    scalar = round(float(mm.get("scalar", default_scalar)), 5)
    min_scalar = round(float(mm.get("minScalar", scalar)), 5)
    if mode == 0:  # Constant
        return {"mode": 0, "s": scalar}
    elif mode == 3:  # RandomBetweenTwoConstants
        return {"mode": 3, "min": min_scalar, "max": scalar}
    elif mode == 1:  # Curve
        return {"mode": 1, "s": scalar, "c": extract_curve(mm.get("maxCurve"))}
    else:  # 2: RandomBetweenTwoCurves
        return {
            "mode": 2,
            "s": scalar,
            "cMax": extract_curve(mm.get("maxCurve")),
            "cMin": extract_curve(mm.get("minCurve")),
        }


def extract_color(c):
    if not isinstance(c, dict):
        return [1.0, 1.0, 1.0, 1.0]
    if "rgba" in c and "r" not in c:
        # Packed uint32 RGBA (Color32)
        rgba = int(c["rgba"]) & 0xFFFFFFFF
        r = (rgba & 0xFF) / 255.0
        g = ((rgba >> 8) & 0xFF) / 255.0
        b = ((rgba >> 16) & 0xFF) / 255.0
        a = ((rgba >> 24) & 0xFF) / 255.0
        return [round(r, 4), round(g, 4), round(b, 4), round(a, 4)]
    return [
        round(float(c.get("r", 1.0)), 4),
        round(float(c.get("g", 1.0)), 4),
        round(float(c.get("b", 1.0)), 4),
        round(float(c.get("a", 1.0)), 4),
    ]


def extract_gradient(g):
    if not isinstance(g, dict):
        return {"mode": 0, "ck": [[0, 1, 1, 1], [1, 1, 1, 1]], "ak": [[0, 1], [1, 1]]}
    num_c = int(g.get("m_NumColorKeys", 2))
    num_a = int(g.get("m_NumAlphaKeys", 2))
    gmode = int(g.get("m_Mode", 0))
    ck = []
    for i in range(max(1, min(num_c, 8))):
        col = extract_color(g.get(f"key{i}", {}))
        ct = round(float(g.get(f"ctime{i}", 0)) / 65535.0, 4)
        ck.append([ct, col[0], col[1], col[2]])
    ak = []
    for i in range(max(1, min(num_a, 8))):
        col = extract_color(g.get(f"key{i}", {}))
        at = round(float(g.get(f"atime{i}", 0)) / 65535.0, 4)
        ak.append([at, col[3]])
    return {"mode": gmode, "ck": ck, "ak": ak}


def extract_minmax_gradient(mm):
    if not isinstance(mm, dict):
        return {"mode": 0, "c": [1, 1, 1, 1]}
    mode = int(mm.get("minMaxState", 0))
    if mode == 0:  # Color
        return {"mode": 0, "c": extract_color(mm.get("maxColor"))}
    elif mode == 2:  # RandomBetweenTwoColors
        return {"mode": 2, "cMin": extract_color(mm.get("minColor")), "cMax": extract_color(mm.get("maxColor"))}
    elif mode == 1:  # Gradient
        return {"mode": 1, "g": extract_gradient(mm.get("maxGradient"))}
    elif mode == 3:  # RandomBetweenTwoGradients
        return {"mode": 3, "gMin": extract_gradient(mm.get("minGradient")), "gMax": extract_gradient(mm.get("maxGradient"))}
    else:  # 4: RandomColor
        return {"mode": 4, "g": extract_gradient(mm.get("maxGradient"))}


def parse_material(mat_path: Path, guid_to_path: dict, used_textures: dict):
    txt = mat_path.read_text(encoding="utf-8", errors="ignore")
    docs = parse_unity_yaml(txt)
    if not docs:
        return None
    _, _, _, m = docs[0]
    shader_ref = m.get("m_Shader", {})
    shader_guid = shader_ref.get("guid", "") if isinstance(shader_ref, dict) else ""
    shader_kind = SHADER_GUIDS.get(shader_guid, "ubershader")

    kw_list = m.get("m_ValidKeywords", [])
    if not isinstance(kw_list, list):
        kw_list = []
    kws = set(str(k) for k in kw_list)
    # Also check legacy m_ShaderKeywords space-separated string
    if "m_ShaderKeywords" in m and isinstance(m["m_ShaderKeywords"], str):
        for k in m["m_ShaderKeywords"].split():
            kws.add(k)

    sp = m.get("m_SavedProperties", {})
    floats = {}
    for item in sp.get("m_Floats", []) if isinstance(sp.get("m_Floats"), list) else []:
        if isinstance(item, dict):
            for k, v in item.items():
                floats[k] = float(v)
    colors = {}
    for item in sp.get("m_Colors", []) if isinstance(sp.get("m_Colors"), list) else []:
        if isinstance(item, dict):
            for k, v in item.items():
                colors[k] = extract_color(v)
    texs = {}
    tex_st = {}
    for item in sp.get("m_TexEnvs", []) if isinstance(sp.get("m_TexEnvs"), list) else []:
        if isinstance(item, dict):
            for k, v in item.items():
                if isinstance(v, dict):
                    tref = v.get("m_Texture", {})
                    tguid = tref.get("guid", "") if isinstance(tref, dict) else ""
                    if tguid and tguid in guid_to_path:
                        tpath = guid_to_path[tguid]
                        slug = re.sub(r"[^a-z0-9_]+", "_", tpath.stem.lower()).strip("_")
                        used_textures[slug] = tpath
                        texs[k] = f"/assets/jmo_cfxr/textures/{slug}.webp"
                    sc = v.get("m_Scale", {"x": 1, "y": 1})
                    of = v.get("m_Offset", {"x": 0, "y": 0})
                    if isinstance(sc, dict) and isinstance(of, dict):
                        tex_st[k] = [
                            round(float(sc.get("x", 1)), 4),
                            round(float(sc.get("y", 1)), 4),
                            round(float(of.get("x", 0)), 4),
                            round(float(of.get("y", 0)), 4),
                        ]

    src_blend = int(floats.get("_SrcBlend", 5))
    dst_blend = int(floats.get("_DstBlend", 10))
    # Determine blend mode from keywords or Unity BlendMode enum (1=One, 5=SrcAlpha, 10=OneMinusSrcAlpha)
    if "_CFXR_ADDITIVE" in kws or (dst_blend == 1):
        blend = "additive"
    elif "_ALPHAPREMULTIPLY_ON" in kws or (src_blend == 1 and dst_blend == 10):
        blend = "premultiply"
    elif "_ALPHAMODULATE_ON" in kws:
        blend = "modulate"
    else:
        blend = "alpha"

    glow_pow = 1
    if "_CFXR_GLOW_POW_P8" in kws:
        glow_pow = 8
    elif "_CFXR_GLOW_POW_P4" in kws:
        glow_pow = 4
    elif "_CFXR_GLOW_POW_P2" in kws:
        glow_pow = 2

    hdr_mult = floats.get("_HdrMultiply", 0.0)
    if "_CFXR_HDR_BOOST" not in kws and floats.get("_HdrBoost", 0.0) <= 0:
        hdr_mult = 0.0

    single_channel = ("_CFXR_SINGLE_CHANNEL" in kws) or (floats.get("_SingleChannel", 0.0) > 0)
    dissolve = ("_CFXR_DISSOLVE" in kws) or (floats.get("_UseDissolve", 0.0) > 0)
    dissolve_uvx = ("_CFXR_DISSOLVE_ALONG_UV_X" in kws) or (floats.get("_UseDissolveOffsetUV", 0.0) > 0)
    double_dissolve = floats.get("_DoubleDissolve", 0.0) > 0
    invert_dissolve = floats.get("_InvertDissolveTex", 0.0) > 0
    uv_distort = ("_CFXR_UV_DISTORTION" in kws) or (floats.get("_UseUVDistortion", 0.0) > 0)
    uv2_distort = floats.get("_UseUV2Distortion", 0.0) > 0
    uv_distort_add = floats.get("_UVDistortionAdd", 0.0) > 0
    overlay_mode = 2 if "_CFXR_OVERLAYTEX_2X" in kws else (1 if "_CFXR_OVERLAYTEX_1X" in kws else 0)
    overlay_blend = int(floats.get("_CFXR_OVERLAYBLEND", floats.get("_OVERLAYBLEND", 0)))
    second_color = ("_CFXR_SECONDCOLOR_LERP" in kws) or (floats.get("_UseSecondColor", 0.0) > 0)
    flipbook_blend = ("_FLIPBOOK_BLENDING" in kws) or (floats.get("_UseFB", 0.0) > 0)
    lighting = any(k in kws for k in ("_CFXR_LIGHTING_DIRECT", "_CFXR_LIGHTING_ALL", "_CFXR_LIGHTING_INDIRECT"))
    alpha_clip = ("_ALPHATEST_ON" in kws) or (floats.get("_UseAlphaClip", 0.0) > 0)
    world_space_ring = "_CFXR_WORLD_SPACE_RING" in kws

    return {
        "name": str(m.get("m_Name", mat_path.stem)),
        "shader": shader_kind,
        "blend": blend,
        "srcBlend": src_blend,
        "dstBlend": dst_blend,
        "singleChannel": single_channel,
        "hdrMultiply": round(hdr_mult, 3),
        "mainTex": texs.get("_MainTex"),
        "mainTexST": tex_st.get("_MainTex", [1, 1, 0, 0]),
        "dissolve": dissolve,
        "dissolveTex": texs.get("_DissolveTex"),
        "dissolveTexST": tex_st.get("_DissolveTex", [1, 1, 0, 0]),
        "dissolveSmooth": round(floats.get("_DissolveSmooth", 0.1), 4),
        "dissolveUvX": dissolve_uvx,
        "doubleDissolve": double_dissolve,
        "invertDissolve": invert_dissolve,
        "dissolveScroll": colors.get("_DissolveScroll", [0, 0, 0, 0])[:2],
        "uvDistort": uv_distort,
        "distortTex": texs.get("_DistortTex"),
        "distort": round(floats.get("_Distort", 0.1), 4),
        "distortScroll": colors.get("_DistortScrolling", [0, 0, 1, 1]),
        "uv2Distort": uv2_distort,
        "uvDistortAdd": uv_distort_add,
        "fadeAlongU": floats.get("_FadeAlongU", 0.0) > 0,
        "overlayMode": overlay_mode,
        "overlayTex": texs.get("_OverlayTex"),
        "overlayBlend": overlay_blend,
        "overlayScroll": colors.get("_OverlayTex_Scroll", [0.1, 0.1, 1, 1]),
        "secondColor": second_color,
        "secondColorTex": texs.get("_SecondColorTex"),
        "secondColorSmooth": round(floats.get("_SecondColorSmooth", 0.2), 4),
        "flipbookBlend": flipbook_blend,
        "lighting": lighting,
        "shadowColor": colors.get("_ShadowColor", [0.35, 0.35, 0.42, 1.0])[:3],
        "directRamp": round(floats.get("_DirectLightingRamp", 1.0), 3),
        "indirectMix": round(floats.get("_IndirectLightingMix", 0.5), 3),
        "alphaClip": alpha_clip,
        "cutoff": round(floats.get("_Cutoff", 0.1), 4),
        # Glow shader params
        "glowPow": glow_pow,
        "glowMin": round(floats.get("_GlowMin", 0.0), 4),
        "glowMax": round(floats.get("_GlowMax", 1.0), 4),
        "maxValue": round(floats.get("_MaxValue", 1.0), 4),
        # Ring shader params
        "ringTopOffset": round(floats.get("_RingTopOffset", 0.0), 4),
        "worldSpaceRing": world_space_ring,
    }


def extract_emitter(go_id: str, go_data: dict, tf_data: dict, ps_data: dict, psr_data: dict,
                    guid_to_path: dict, materials_out: dict, meshes_out: dict, used_textures: dict,
                    fbx_cache: dict, ps_id_to_index: dict):
    init = ps_data.get("InitialModule", {})
    emis = ps_data.get("EmissionModule", {})
    shape = ps_data.get("ShapeModule", {})
    vel = ps_data.get("VelocityModule", {})
    clamp_vel = ps_data.get("ClampVelocityModule", {})
    force = ps_data.get("ForceModule", {})
    col_mod = ps_data.get("ColorModule", {})
    size_mod = ps_data.get("SizeModule", {})
    rot_mod = ps_data.get("RotationModule", {})
    noise_mod = ps_data.get("NoiseModule", {})
    uv_mod = ps_data.get("UVModule", {})
    custom_mod = ps_data.get("CustomDataModule", {})
    sub_mod = ps_data.get("SubModule", {})

    # Resolve Material
    mat_id = None
    mats = psr_data.get("m_Materials", []) if isinstance(psr_data, dict) else []
    if isinstance(mats, list) and mats:
        mref = mats[0]
        mguid = mref.get("guid", "") if isinstance(mref, dict) else ""
        if mguid and mguid in guid_to_path:
            if mguid not in materials_out:
                parsed_mat = parse_material(guid_to_path[mguid], guid_to_path, used_textures)
                if parsed_mat:
                    materials_out[mguid] = parsed_mat
            mat_id = mguid

    # Resolve Mesh (if renderMode == 4)
    render_mode = int(psr_data.get("m_RenderMode", 0)) if isinstance(psr_data, dict) else 0
    mesh_id = None
    if render_mode == 4 and isinstance(psr_data, dict):
        mesh_ref = psr_data.get("m_Mesh", {})
        if isinstance(mesh_ref, dict):
            mguid = str(mesh_ref.get("guid", ""))
            mfid = str(mesh_ref.get("fileID", ""))
            if mguid == "0000000000000000e000000000000000":
                builtin_map = {"10207": "builtin_sphere", "10202": "builtin_cube", "10210": "builtin_quad", "10209": "builtin_plane", "10206": "builtin_cylinder"}
                mesh_id = builtin_map.get(mfid, "builtin_quad")
            elif mguid in guid_to_path:
                mpath = guid_to_path[mguid]
                if mpath.suffix.lower() == ".asset":
                    key = f"asset_{mpath.stem.lower().replace(' ', '_')}"
                    if key not in meshes_out:
                        mobj = extract_unity_asset_mesh(mpath)
                        if mobj:
                            meshes_out[key] = mobj
                    mesh_id = key
                elif mpath.suffix.lower() == ".fbx":
                    if mguid not in fbx_cache:
                        fbx_cache[mguid] = extract_fbx_meshes(mpath)
                    fbx_geoms = fbx_cache[mguid]
                    chosen_geom = None
                    if mguid == "e82f2cbd6def7ff4c98963f706f00d3e" and mfid in SWORD_SLASH_FILEID_TO_GEOM:
                        chosen_geom = SWORD_SLASH_FILEID_TO_GEOM[mfid]
                    if not chosen_geom or chosen_geom not in fbx_geoms:
                        # Pick first geometry in single-mesh FBX
                        chosen_geom = next(iter(fbx_geoms.keys()), None)
                    if chosen_geom:
                        key = re.sub(r"[^a-z0-9_]+", "_", f"{mpath.stem}_{chosen_geom}".lower()).strip("_")
                        if key not in meshes_out:
                            meshes_out[key] = fbx_geoms[chosen_geom]
                        mesh_id = key

    # Transform
    lp = tf_data.get("m_LocalPosition", {"x": 0, "y": 0, "z": 0})
    lr = tf_data.get("m_LocalRotation", {"x": 0, "y": 0, "z": 0, "w": 1})
    ls = tf_data.get("m_LocalScale", {"x": 1, "y": 1, "z": 1})

    # Bursts
    bursts = []
    raw_bursts = emis.get("m_Bursts", [])
    if isinstance(raw_bursts, list):
        for b in raw_bursts:
            if not isinstance(b, dict):
                continue
            cnt = extract_minmax_curve(b.get("countCurve"), float(b.get("minCount", 1)))
            bursts.append({
                "time": round(float(b.get("time", 0)), 4),
                "count": cnt,
                "cycles": int(b.get("cycleCount", 1)),
                "interval": round(float(b.get("repeatInterval", 0.01)), 4),
                "prob": round(float(b.get("probability", 1.0)), 3),
            })

    # Sub-emitters
    sub_emitters = []
    if isinstance(sub_mod, dict) and int(sub_mod.get("enabled", 0)) == 1:
        for se in sub_mod.get("subEmitters", []) if isinstance(sub_mod.get("subEmitters"), list) else []:
            if isinstance(se, dict):
                eref = se.get("emitter", {})
                efid = str(eref.get("fileID", "")) if isinstance(eref, dict) else ""
                if efid in ps_id_to_index:
                    sub_emitters.append({
                        "idx": ps_id_to_index[efid],
                        "type": int(se.get("type", 0)),  # 0=Birth, 1=Collision, 2=Death
                        "prob": round(float(se.get("emitProbability", 1.0)), 3),
                        "inherit": int(se.get("properties", 0)),
                    })

    # Custom data (drives CFXR dissolve & second color!)
    custom_data = None
    if isinstance(custom_mod, dict) and int(custom_mod.get("enabled", 0)) == 1:
        c0_mode = int(custom_mod.get("mode0", 0))
        c1_mode = int(custom_mod.get("mode1", 0))
        custom_data = {}
        if c0_mode == 1:  # Vector (custom1.xyzw)
            vcnt = int(custom_mod.get("vectorComponentCount0", 4))
            custom_data["v0"] = [
                extract_minmax_curve(custom_mod.get(f"vector0_{i}"), 0.0) for i in range(vcnt)
            ]
        elif c0_mode == 2:  # Color
            custom_data["col0"] = extract_minmax_gradient(custom_mod.get("color0"))
        if c1_mode == 1:
            vcnt = int(custom_mod.get("vectorComponentCount1", 4))
            custom_data["v1"] = [
                extract_minmax_curve(custom_mod.get(f"vector1_{i}"), 0.0) for i in range(vcnt)
            ]
        elif c1_mode == 2:
            custom_data["col1"] = extract_minmax_gradient(custom_mod.get("color1"))

    # Vertex streams (detect if Custom1 / Custom2 / UV2 / AnimFrame / Center are bound)
    vstreams = psr_data.get("m_VertexStreams", []) if isinstance(psr_data, dict) else []
    if isinstance(vstreams, str):
        vstreams = []

    out = {
        "name": str(go_data.get("m_Name", "PS")),
        "active": int(go_data.get("m_IsActive", 1)) == 1,
        "pos": [round(float(lp.get("x", 0)), 4), round(float(lp.get("y", 0)), 4), round(float(lp.get("z", 0)), 4)],
        "rot": [round(float(lr.get("x", 0)), 5), round(float(lr.get("y", 0)), 5), round(float(lr.get("z", 0)), 5), round(float(lr.get("w", 1)), 5)],
        "scale": [round(float(ls.get("x", 1)), 4), round(float(ls.get("y", 1)), 4), round(float(ls.get("z", 1)), 4)],
        "duration": round(float(ps_data.get("lengthInSec", 2.0)), 4),
        "looping": int(ps_data.get("looping", 0)) == 1,
        "prewarm": int(ps_data.get("prewarm", 0)) == 1,
        "simSpeed": round(float(ps_data.get("simulationSpeed", 1.0)), 4),
        "localSpace": int(ps_data.get("moveWithTransform", 0)) == 0,
        "startDelay": extract_minmax_curve(ps_data.get("startDelay"), 0.0),
        "maxParticles": int(init.get("maxNumParticles", 200)),
        "startLifetime": extract_minmax_curve(init.get("startLifetime"), 1.0),
        "startSpeed": extract_minmax_curve(init.get("startSpeed"), 0.0),
        "startSize3D": int(init.get("size3D", 0)) == 1,
        "startSize": extract_minmax_curve(init.get("startSize"), 1.0),
        "startSizeY": extract_minmax_curve(init.get("startSizeY"), 1.0) if int(init.get("size3D", 0)) == 1 else None,
        "startSizeZ": extract_minmax_curve(init.get("startSizeZ"), 1.0) if int(init.get("size3D", 0)) == 1 else None,
        "startRot3D": int(init.get("rotation3D", 0)) == 1,
        "startRot": extract_minmax_curve(init.get("startRotation"), 0.0),
        "startRotX": extract_minmax_curve(init.get("startRotationX"), 0.0) if int(init.get("rotation3D", 0)) == 1 else None,
        "startRotY": extract_minmax_curve(init.get("startRotationY"), 0.0) if int(init.get("rotation3D", 0)) == 1 else None,
        "flipRot": round(float(init.get("randomizeRotationDirection", 0.0)), 3),
        "startColor": extract_minmax_gradient(init.get("startColor")),
        "gravity": extract_minmax_curve(init.get("gravityModifier"), 0.0),
        "emission": {
            "enabled": int(emis.get("enabled", 1)) == 1,
            "rate": extract_minmax_curve(emis.get("rateOverTime"), 0.0),
            "rateDist": extract_minmax_curve(emis.get("rateOverDistance"), 0.0),
            "bursts": bursts,
        },
        "shape": {
            "enabled": int(shape.get("enabled", 0)) == 1,
            "type": int(shape.get("type", 4)),
            "angle": round(float(shape.get("angle", 25.0)), 3),
            "radius": round(float(shape.get("radius", {}).get("value", 1.0) if isinstance(shape.get("radius"), dict) else shape.get("radius", 1.0)), 4),
            "radiusThickness": round(float(shape.get("radiusThickness", 1.0)), 4),
            "arc": round(float(shape.get("arc", {}).get("value", 360.0) if isinstance(shape.get("arc"), dict) else shape.get("arc", 360.0)), 3),
            "arcMode": int(shape.get("arc", {}).get("mode", 0) if isinstance(shape.get("arc"), dict) else 0),
            "arcSpeed": extract_minmax_curve(shape.get("arc", {}).get("speed") if isinstance(shape.get("arc"), dict) else None, 1.0),
            "box": [
                round(float(shape.get("m_Scale", {}).get("x", 1.0) if isinstance(shape.get("m_Scale"), dict) else 1.0), 4),
                round(float(shape.get("m_Scale", {}).get("y", 1.0) if isinstance(shape.get("m_Scale"), dict) else 1.0), 4),
                round(float(shape.get("m_Scale", {}).get("z", 1.0) if isinstance(shape.get("m_Scale"), dict) else 1.0), 4),
            ],
            "pos": [
                round(float(shape.get("m_Position", {}).get("x", 0.0) if isinstance(shape.get("m_Position"), dict) else 0.0), 4),
                round(float(shape.get("m_Position", {}).get("y", 0.0) if isinstance(shape.get("m_Position"), dict) else 0.0), 4),
                round(float(shape.get("m_Position", {}).get("z", 0.0) if isinstance(shape.get("m_Position"), dict) else 0.0), 4),
            ],
            "rot": [
                round(float(shape.get("m_Rotation", {}).get("x", 0.0) if isinstance(shape.get("m_Rotation"), dict) else 0.0), 3),
                round(float(shape.get("m_Rotation", {}).get("y", 0.0) if isinstance(shape.get("m_Rotation"), dict) else 0.0), 3),
                round(float(shape.get("m_Rotation", {}).get("z", 0.0) if isinstance(shape.get("m_Rotation"), dict) else 0.0), 3),
            ],
            "align": int(shape.get("alignToDirection", 0)) == 1,
            "randDir": round(float(shape.get("randomDirectionAmount", 0.0)), 3),
        },
        "render": {
            "enabled": int(psr_data.get("m_Enabled", 1)) == 1 if isinstance(psr_data, dict) else True,
            "mode": render_mode,
            "mat": mat_id,
            "mesh": mesh_id,
            "velScale": round(float(psr_data.get("m_VelocityScale", 0.0)), 4) if isinstance(psr_data, dict) else 0.0,
            "lenScale": round(float(psr_data.get("m_LengthScale", 2.0)), 4) if isinstance(psr_data, dict) else 2.0,
            "pivot": [
                round(float(psr_data.get("m_Pivot", {}).get("x", 0.0) if isinstance(psr_data.get("m_Pivot"), dict) else 0.0), 4),
                round(float(psr_data.get("m_Pivot", {}).get("y", 0.0) if isinstance(psr_data.get("m_Pivot"), dict) else 0.0), 4),
                round(float(psr_data.get("m_Pivot", {}).get("z", 0.0) if isinstance(psr_data.get("m_Pivot"), dict) else 0.0), 4),
            ],
            "flip": [
                round(float(psr_data.get("m_Flip", {}).get("x", 0.0) if isinstance(psr_data.get("m_Flip"), dict) else 0.0), 3),
                round(float(psr_data.get("m_Flip", {}).get("y", 0.0) if isinstance(psr_data.get("m_Flip"), dict) else 0.0), 3),
                round(float(psr_data.get("m_Flip", {}).get("z", 0.0) if isinstance(psr_data.get("m_Flip"), dict) else 0.0), 3),
            ],
            "sortFudge": round(float(psr_data.get("m_SortingFudge", 0.0)), 3) if isinstance(psr_data, dict) else 0.0,
            "orderInLayer": int(psr_data.get("m_SortingOrder", 0)) if isinstance(psr_data, dict) else 0,
            "alignment": int(psr_data.get("m_RenderAlignment", 0)) if isinstance(psr_data, dict) else 0,
        },
    }

    if isinstance(vel, dict) and int(vel.get("enabled", 0)) == 1:
        out["vel"] = {
            "x": extract_minmax_curve(vel.get("x"), 0.0),
            "y": extract_minmax_curve(vel.get("y"), 0.0),
            "z": extract_minmax_curve(vel.get("z"), 0.0),
            "orbX": extract_minmax_curve(vel.get("orbitalX"), 0.0),
            "orbY": extract_minmax_curve(vel.get("orbitalY"), 0.0),
            "orbZ": extract_minmax_curve(vel.get("orbitalZ"), 0.0),
            "orbOffX": extract_minmax_curve(vel.get("orbitalOffsetX"), 0.0),
            "orbOffY": extract_minmax_curve(vel.get("orbitalOffsetY"), 0.0),
            "orbOffZ": extract_minmax_curve(vel.get("orbitalOffsetZ"), 0.0),
            "radial": extract_minmax_curve(vel.get("radial"), 0.0),
            "speedMod": extract_minmax_curve(vel.get("speedModifier"), 1.0),
            "inWorld": int(vel.get("inWorldSpace", 0)) == 1,
        }
    if isinstance(clamp_vel, dict) and int(clamp_vel.get("enabled", 0)) == 1:
        out["limitVel"] = {
            "mag": extract_minmax_curve(clamp_vel.get("magnitude"), 1.0),
            "dampen": round(float(clamp_vel.get("dampen", 1.0)), 4),
            "drag": extract_minmax_curve(clamp_vel.get("drag"), 0.0),
        }
    if isinstance(force, dict) and int(force.get("enabled", 0)) == 1:
        out["force"] = {
            "x": extract_minmax_curve(force.get("x"), 0.0),
            "y": extract_minmax_curve(force.get("y"), 0.0),
            "z": extract_minmax_curve(force.get("z"), 0.0),
            "inWorld": int(force.get("inWorldSpace", 0)) == 1,
        }
    if isinstance(col_mod, dict) and int(col_mod.get("enabled", 0)) == 1:
        out["colLife"] = extract_minmax_gradient(col_mod.get("gradient"))
    if isinstance(size_mod, dict) and int(size_mod.get("enabled", 0)) == 1:
        sep = int(size_mod.get("separateAxes", 0)) == 1
        out["sizeLife"] = {
            "sep": sep,
            "x": extract_minmax_curve(size_mod.get("curve"), 1.0),
            "y": extract_minmax_curve(size_mod.get("y"), 1.0) if sep else None,
            "z": extract_minmax_curve(size_mod.get("z"), 1.0) if sep else None,
        }
    if isinstance(rot_mod, dict) and int(rot_mod.get("enabled", 0)) == 1:
        sep = int(rot_mod.get("separateAxes", 0)) == 1
        out["rotLife"] = {
            "sep": sep,
            "x": extract_minmax_curve(rot_mod.get("x"), 0.0) if sep else None,
            "y": extract_minmax_curve(rot_mod.get("y"), 0.0) if sep else None,
            "z": extract_minmax_curve(rot_mod.get("curve"), 0.0),
        }
    if isinstance(noise_mod, dict) and int(noise_mod.get("enabled", 0)) == 1:
        out["noise"] = {
            "strength": extract_minmax_curve(noise_mod.get("strength"), 1.0),
            "freq": round(float(noise_mod.get("frequency", 0.5)), 4),
            "scroll": extract_minmax_curve(noise_mod.get("scrollSpeed"), 0.0),
            "damping": int(noise_mod.get("damping", 1)) == 1,
        }
    if isinstance(uv_mod, dict) and int(uv_mod.get("enabled", 0)) == 1:
        out["uvAnim"] = {
            "tx": int(uv_mod.get("tilesX", 1)),
            "ty": int(uv_mod.get("tilesY", 1)),
            "frame": extract_minmax_curve(uv_mod.get("frameOverTime"), 0.0),
            "start": extract_minmax_curve(uv_mod.get("startFrame"), 0.0),
            "cycles": round(float(uv_mod.get("cycles", 1.0)), 4),
            "mode": int(uv_mod.get("animationType", 0)),  # 0=WholeSheet, 1=SingleRow
            "rowMode": int(uv_mod.get("rowMode", 1)),  # 0=Custom, 1=Random
            "rowIdx": int(uv_mod.get("rowIndex", 0)),
            "timeMode": int(uv_mod.get("timeMode", 0)),  # 0=Lifetime, 1=Speed, 2=FPS
            "fps": round(float(uv_mod.get("fps", 30.0)), 3),
            "flipU": round(float(uv_mod.get("flipU", 0.0)), 3),
            "flipV": round(float(uv_mod.get("flipV", 0.0)), 3),
        }
    if custom_data:
        out["custom"] = custom_data
    if sub_emitters:
        out["subs"] = sub_emitters

    return out


def convert_prefab(prefab_key: str, rel_path: str, guid_to_path: dict,
                   materials_out: dict, meshes_out: dict, used_textures: dict, fbx_cache: dict):
    full_path = UNITY_CFXR_ROOT / "CFXR Prefabs" / rel_path
    if not full_path.exists():
        print(f"  [WARN] Missing prefab: {rel_path}")
        return None

    docs = load_resolved_prefab_docs(full_path, guid_to_path)
    # Build GameObject -> components map & Transform hierarchy
    gos = {}
    tfs = {}
    pss = {}
    psrs = {}
    for fid, (cid, rtype, d) in docs.items():
        if rtype == "GameObject":
            gos[fid] = d
        elif rtype == "Transform":
            tfs[fid] = d
        elif rtype == "ParticleSystem":
            pss[fid] = d
        elif rtype == "ParticleSystemRenderer":
            psrs[fid] = d

    # Map GameObject ID -> Transform, PS, PSR
    go_tf = {}
    go_ps = {}
    go_psr = {}
    tf_to_go = {}
    for fid, d in tfs.items():
        goid = str(d.get("m_GameObject", {}).get("fileID", ""))
        go_tf[goid] = (fid, d)
        tf_to_go[fid] = goid
    for fid, d in pss.items():
        goid = str(d.get("m_GameObject", {}).get("fileID", ""))
        go_ps[goid] = (fid, d)
    for fid, d in psrs.items():
        goid = str(d.get("m_GameObject", {}).get("fileID", ""))
        go_psr[goid] = (fid, d)

    # Order all GameObjects by DFS from root Transform(s)
    # Build children adjacency from BOTH m_Children AND m_Father (critical for Unity Prefab Variants that add child GameObjects!)
    children_map = {fid: [] for fid in tfs}
    for fid, d in tfs.items():
        ch_list = d.get("m_Children", [])
        if isinstance(ch_list, list):
            for ch in ch_list:
                cfid = str(ch.get("fileID", "")) if isinstance(ch, dict) else ""
                if cfid in tfs and cfid not in children_map[fid]:
                    children_map[fid].append(cfid)
    for fid, d in tfs.items():
        father = d.get("m_Father", {})
        pfid = str(father.get("fileID", "0")) if isinstance(father, dict) else "0"
        if pfid in children_map and fid not in children_map[pfid]:
            children_map[pfid].append(fid)

    ordered_go_ids = []
    visited_tfs = set()

    def dfs(tf_id, parent_idx):
        if tf_id in visited_tfs:
            return
        visited_tfs.add(tf_id)
        goid = tf_to_go.get(tf_id)
        if not goid or goid not in gos:
            return
        cur_idx = len(ordered_go_ids)
        ordered_go_ids.append((goid, parent_idx))
        for cfid in children_map.get(tf_id, []):
            dfs(cfid, cur_idx)

    roots = [
        fid for fid, d in tfs.items()
        if str(d.get("m_Father", {}).get("fileID", "0") if isinstance(d.get("m_Father"), dict) else "0") not in tfs
    ]
    for r in roots:
        dfs(r, -1)

    # Map ParticleSystem fileID -> index in emitters list
    emitters = []
    go_to_node_idx = {}
    ps_id_to_idx = {}
    nodes = []
    for node_idx, (goid, p_idx) in enumerate(ordered_go_ids):
        go_to_node_idx[goid] = node_idx
        if goid in go_ps:
            ps_id_to_idx[go_ps[goid][0]] = node_idx

    # Determine which PS are sub-emitters (they shouldn't auto-play on start unless also root!)
    sub_emitter_indices = set()
    for goid, _ in ordered_go_ids:
        if goid in go_ps:
            ps_d = go_ps[goid][1]
            sm = ps_d.get("SubModule", {})
            if isinstance(sm, dict) and int(sm.get("enabled", 0)) == 1:
                for se in sm.get("subEmitters", []) if isinstance(sm.get("subEmitters"), list) else []:
                    if isinstance(se, dict):
                        eref = se.get("emitter", {})
                        efid = str(eref.get("fileID", "")) if isinstance(eref, dict) else ""
                        if efid in ps_id_to_idx:
                            sub_emitter_indices.add(ps_id_to_idx[efid])

    for node_idx, (goid, p_idx) in enumerate(ordered_go_ids):
        go_d = gos[goid]
        tf_d = go_tf[goid][1] if goid in go_tf else {}
        if goid in go_ps:
            ps_d = go_ps[goid][1]
            psr_d = go_psr[goid][1] if goid in go_psr else {}
            em = extract_emitter(
                goid, go_d, tf_d, ps_d, psr_d,
                guid_to_path, materials_out, meshes_out, used_textures, fbx_cache, ps_id_to_idx
            )
            em["parent"] = p_idx
            em["isSub"] = node_idx in sub_emitter_indices
            nodes.append(em)
        else:
            # Empty Transform container node (preserves hierarchy transforms!)
            lp = tf_d.get("m_LocalPosition", {"x": 0, "y": 0, "z": 0})
            lr = tf_d.get("m_LocalRotation", {"x": 0, "y": 0, "z": 0, "w": 1})
            ls = tf_d.get("m_LocalScale", {"x": 1, "y": 1, "z": 1})
            nodes.append({
                "name": str(go_d.get("m_Name", "Node")),
                "active": int(go_d.get("m_IsActive", 1)) == 1,
                "parent": p_idx,
                "empty": True,
                "pos": [round(float(lp.get("x", 0)), 4), round(float(lp.get("y", 0)), 4), round(float(lp.get("z", 0)), 4)],
                "rot": [round(float(lr.get("x", 0)), 5), round(float(lr.get("y", 0)), 5), round(float(lr.get("z", 0)), 5), round(float(lr.get("w", 1)), 5)],
                "scale": [round(float(ls.get("x", 1)), 4), round(float(ls.get("y", 1)), 4), round(float(ls.get("z", 1)), 4)],
            })

    return {"id": prefab_key, "src": rel_path, "nodes": nodes}


def main():
    if not UNITY_CFXR_ROOT.exists():
        print(f"ERROR: Unity JMO path not found: {UNITY_CFXR_ROOT}")
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TEX_OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("1. Indexing Unity GUIDs in Cartoon FX Remaster...")
    guid_to_path = index_guids(UNITY_CFXR_ROOT)
    print(f"   Indexed {len(guid_to_path)} assets.")

    materials_out = {}
    meshes_out = {}
    used_textures = {}
    fbx_cache = {}
    prefabs_out = {}

    print(f"2. Converting {len(SELECTED_PREFABS)} Unity CFXR prefabs...")
    for key, rel in SELECTED_PREFABS.items():
        pf = convert_prefab(key, rel, guid_to_path, materials_out, meshes_out, used_textures, fbx_cache)
        if pf:
            prefabs_out[key] = pf
            ps_cnt = sum(1 for n in pf["nodes"] if not n.get("empty"))
            print(f"   OK {key:28s} ({ps_cnt} emitters)")

    print(f"3. Verifying/converting {len(used_textures)} referenced Unity PNG textures to crisp lossless WebP...")
    total_tex_bytes = 0
    for slug, src_path in sorted(used_textures.items()):
        dst = TEX_OUT_DIR / f"{slug}.webp"
        if not dst.exists():
            img = Image.open(src_path)
            if img.mode not in ("RGBA", "RGB"):
                img = img.convert("RGBA")
            img.save(dst, "WEBP", lossless=True, quality=100, method=4)
        total_tex_bytes += dst.stat().st_size

    (OUT_DIR / "meshes.json").write_text(json.dumps(meshes_out, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    (OUT_DIR / "materials.json").write_text(json.dumps(materials_out, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    (OUT_DIR / "prefabs.json").write_text(json.dumps(prefabs_out, separators=(",", ":"), allow_nan=False), encoding="utf-8")

    print("\n=== CONVERSION COMPLETE ===")
    print(f"Prefabs:   {len(prefabs_out)} -> {(OUT_DIR / 'prefabs.json').stat().st_size / 1024:.1f} KB")
    print(f"Materials: {len(materials_out)} -> {(OUT_DIR / 'materials.json').stat().st_size / 1024:.1f} KB")
    print(f"Meshes:    {len(meshes_out)} -> {(OUT_DIR / 'meshes.json').stat().st_size / 1024:.1f} KB")
    print(f"Textures:  {len(used_textures)} -> {total_tex_bytes / (1024 * 1024):.2f} MB (lossless WebP)")


if __name__ == "__main__":
    main()
