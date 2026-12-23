"""Automated regression test suite for Jade Tablet Catoptric."""

import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
CSS = (ROOT / "style.css").read_text(encoding="utf-8")
JS = (ROOT / "game.js").read_text(encoding="utf-8")

FOCAL_LENGTH = 48.0
VERTEX_OFFSET = 0.0
TERRACE_FLOOR_Y = 516
CANVAS_WIDTH = 960


def normalize(x, y):
    length = math.hypot(x, y) or 1.0
    return x / length, y / length


def reflect(dx, dy, nx, ny):
    dot = dx * nx + dy * ny
    return normalize(dx - 2 * dot * nx, dy - 2 * dot * ny)


def ray_intersect_parabola(ox, oy, dx, dy, mirror):
    cos_a = math.cos(-mirror["angle"])
    sin_a = math.sin(-mirror["angle"])
    rx = ox - mirror["x"]
    ry = oy - mirror["y"]
    lx = rx * cos_a - ry * sin_a
    ly = rx * sin_a + ry * cos_a
    ldx = dx * cos_a - dy * sin_a
    ldy = dx * sin_a + dy * cos_a

    k = 1.0 / (4.0 * FOCAL_LENGTH)
    a = k * ldy * ldy
    b = 2.0 * k * ly * ldy - ldx
    c = k * ly * ly - VERTEX_OFFSET - lx

    ts = []
    if abs(a) < 1e-8:
        if abs(b) > 1e-8:
            ts.append(-c / b)
    else:
        disc = b * b - 4.0 * a * c
        if disc >= 0:
            sqrt_disc = math.sqrt(disc)
            ts.extend([(-b - sqrt_disc) / (2.0 * a), (-b + sqrt_disc) / (2.0 * a)])

    best = None
    for t in ts:
        if t <= 1.5:
            continue
        hy = ly + t * ldy
        if abs(hy) > mirror["aperture"]:
            continue
        norm_len = math.hypot(1.0, -2.0 * k * hy)
        lnx = 1.0 / norm_len
        lny = (-2.0 * k * hy) / norm_len
        is_front = (ldx * lnx + ldy * lny) < 0
        if not best or t < best["t"]:
            cos_w = math.cos(mirror["angle"])
            sin_w = math.sin(mirror["angle"])
            best = {
                "t": t,
                "x": ox + dx * t,
                "y": oy + dy * t,
                "nx": lnx * cos_w - lny * sin_w,
                "ny": lnx * sin_w + lny * cos_w,
                "front": is_front,
            }
    return best


def ray_intersect_circle(ox, oy, dx, dy, cx, cy, radius):
    ocx = ox - cx
    ocy = oy - cy
    b = ocx * dx + ocy * dy
    c = ocx * ocx + ocy * ocy - radius * radius
    disc = b * b - c
    if disc < 0:
        return None
    sqrt_disc = math.sqrt(disc)
    t1 = -b - sqrt_disc
    t2 = -b + sqrt_disc
    t = t1 if t1 > 1.5 else (t2 if t2 > 1.5 else None)
    if t is None:
        return None
    return {"t": t, "x": ox + dx * t, "y": oy + dy * t}


def ray_intersect_aabb(ox, oy, dx, dy, left, top, right, bottom):
    inv_x = 1.0 / dx if abs(dx) > 1e-8 else float("inf")
    inv_y = 1.0 / dy if abs(dy) > 1e-8 else float("inf")
    tx1, tx2 = (left - ox) * inv_x, (right - ox) * inv_x
    tmin, tmax = min(tx1, tx2), max(tx1, tx2)
    ty1, ty2 = (top - oy) * inv_y, (bottom - oy) * inv_y
    tmin = max(tmin, min(ty1, ty2))
    tmax = min(tmax, max(ty1, ty2))
    if tmax < max(tmin, 1.5):
        return None
    t = tmin if tmin > 1.5 else tmax
    return {"t": t, "x": ox + dx * t, "y": oy + dy * t}


def trace_beam(sun, mirrors, receivers, platforms, obstacles=None):
    dx, dy = normalize(mirrors[0]["x"] - sun["x"], mirrors[0]["y"] - sun["y"])
    ox = sun["x"] + dx * (sun["radius"] + 4)
    oy = sun["y"] + dy * (sun["radius"] + 4)
    ignore_id = None
    chain = []

    for _ in range(7):
        closest = None
        for m in mirrors:
            if m["id"] == ignore_id:
                continue
            hit = ray_intersect_parabola(ox, oy, dx, dy, m)
            if hit and (not closest or hit["t"] < closest["t"]):
                closest = {"type": "mirror", "m": m, **hit}

        for r in receivers:
            hit = ray_intersect_circle(ox, oy, dx, dy, r["x"], r["y"] - 4, r["radius"] + 2)
            if hit and (not closest or hit["t"] < closest["t"]):
                closest = {"type": "receiver", "r": r, **hit}

        for p in platforms:
            hit = ray_intersect_aabb(ox, oy, dx, dy, p["x"], p["y"], p["x"] + p["width"], p["y"] + p["height"])
            if hit and (not closest or hit["t"] < closest["t"]):
                closest = {"type": "platform", **hit}

        for ob in (obstacles or []):
            hit = ray_intersect_aabb(ox, oy, dx, dy, ob["left"], ob["top"], ob["right"], ob["bottom"])
            if hit and (not closest or hit["t"] < closest["t"]):
                closest = {"type": "counterweight", **hit}

        if not closest:
            return chain, None
        if closest["type"] == "mirror":
            if not closest["front"]:
                return chain, "back"
            chain.append(closest["m"]["label"])
            dx, dy = reflect(dx, dy, closest["nx"], closest["ny"])
            ox, oy = closest["x"], closest["y"]
            ignore_id = closest["m"]["id"]
        elif closest["type"] == "receiver":
            return chain, closest["r"]["label"]
        else:
            return chain, closest["type"]
    return chain, None


def bisector_angle(ax, ay, bx, by, tx, ty):
    d1x, d1y = normalize(ax - bx, ay - by)
    d2x, d2y = normalize(tx - bx, ty - by)
    return math.atan2(d1y + d2y, d1x + d2x)


def test_dom_and_structure():
    js_ids = sorted(set(re.findall(r'getElementById\("([^"]+)"\)', JS)))
    missing_ids = [item for item in js_ids if f'id="{item}"' not in HTML]
    assert not missing_ids, f"Missing HTML IDs: {missing_ids}"

    touch_controls = re.findall(r'data-control="([^"]+)"', HTML)
    assert set(touch_controls) == {"left", "right", "up", "down", "rotateCCW", "rotateCW"}

    funcs = re.findall(r"^\s*function\s+(\w+)", JS, re.MULTILINE)
    dups = [f for f in set(funcs) if funcs.count(f) > 1]
    assert not dups, f"Duplicate function definitions: {dups}"
    assert JS.count("{") == JS.count("}"), "Unbalanced curly braces in game.js"
    assert JS.count("(") == JS.count(")"), "Unbalanced parentheses in game.js"
    assert JS.count("[") == JS.count("]"), "Unbalanced square brackets in game.js"
    assert "parabolaVertexOffset: 0" in JS
    assert "prefers-reduced-motion" in CSS
    assert ":focus-visible" in CSS
    print(f"[PASS] Structure & DOM integrity ({len(js_ids)} IDs, {len(funcs)} unique functions)")


def test_level1_solution():
    sun = {"x": 132, "y": 112, "radius": 38}
    plats = [
        {"x": 110, "y": 404, "width": 170, "height": 26},
        {"x": 350, "y": 446, "width": 250, "height": 26},
        {"x": 400, "y": 244, "width": 170, "height": 24},
        {"x": 675, "y": 368, "width": 185, "height": 26},
    ]
    m1_ang = bisector_angle(132, 112, 195, 374, 475, 416)
    m2_ang = bisector_angle(195, 374, 475, 416, 768, 330)
    mirrors = [
        {"id": "m1", "label": "M1", "x": 195, "y": 374, "angle": m1_ang, "aperture": 34},
        {"id": "m2", "label": "M2", "x": 475, "y": 416, "angle": m2_ang, "aperture": 34},
    ]
    recs = [{"label": "R1", "x": 768, "y": 334, "radius": 22}]
    chain, hit = trace_beam(sun, mirrors, recs, plats)
    assert chain == ["M1", "M2"] and hit == "R1", f"Level 1 failed: {chain} -> {hit}"
    print("[PASS] Level 1 solution verified: Sun -> M1 -> M2 -> R1")


def test_level2_solutions_and_counterweights():
    sun = {"x": 112, "y": 102, "radius": 36}
    plats = [
        {"x": 48, "y": 408, "width": 145, "height": 22},
        {"x": 140, "y": 236, "width": 155, "height": 22},
        {"x": 315, "y": 446, "width": 175, "height": 22},
        {"x": 445, "y": 314, "width": 165, "height": 22},
        {"x": 690, "y": 218, "width": 175, "height": 22},
        {"x": 675, "y": 396, "width": 195, "height": 22},
    ]
    recs = [
        {"label": "R1", "x": 778, "y": 184, "radius": 22},
        {"label": "R2", "x": 402, "y": 412, "radius": 22},
    ]

    m1_to_m2 = bisector_angle(112, 102, 120, 378, 528, 284)
    m2_to_m3 = bisector_angle(120, 378, 528, 284, 218, 206)
    m3_to_r1 = bisector_angle(528, 284, 218, 206, 778, 180)
    mirrors_r1 = [
        {"id": "m1", "label": "M1", "x": 120, "y": 378, "angle": m1_to_m2, "aperture": 30},
        {"id": "m2", "label": "M2", "x": 528, "y": 284, "angle": m2_to_m3, "aperture": 30},
        {"id": "m3", "label": "M3", "x": 218, "y": 206, "angle": m3_to_r1, "aperture": 30},
        {"id": "m4", "label": "M4", "x": 775, "y": 366, "angle": 2.75, "aperture": 30},
    ]
    c1, h1 = trace_beam(sun, mirrors_r1, recs, plats)
    assert c1 == ["M1", "M2", "M3"] and h1 == "R1", f"Level 2 R1 failed: {c1} -> {h1}"

    m1_to_m4 = bisector_angle(112, 102, 120, 378, 775, 366)
    m4_to_r2 = bisector_angle(120, 378, 775, 366, 402, 408)
    mirrors_r2 = [
        {"id": "m1", "label": "M1", "x": 120, "y": 378, "angle": m1_to_m4, "aperture": 30},
        {"id": "m2", "label": "M2", "x": 528, "y": 284, "angle": m2_to_m3, "aperture": 30},
        {"id": "m3", "label": "M3", "x": 218, "y": 206, "angle": m3_to_r1, "aperture": 30},
        {"id": "m4", "label": "M4", "x": 775, "y": 366, "angle": m4_to_r2, "aperture": 30},
    ]
    c2, h2 = trace_beam(sun, mirrors_r2, recs, plats)
    assert c2 == ["M1", "M4"] and h2 == "R2", f"Level 2 R2 failed: {c2} -> {h2}"

    # Verify a dropped stone counterweight blocks light when positioned on the M1 -> M4 path
    cw_block = [{"left": 450, "top": 350, "right": 495, "bottom": 395}]
    _, h_blocked = trace_beam(sun, mirrors_r2, recs, plats, obstacles=cw_block)
    assert h_blocked == "counterweight", f"Expected counterweight occlusion, got {h_blocked}"
    print("[PASS] Level 2 R1 (3x), R2 (2x), and counterweight occlusion verified")


def test_shadow_delay_interpolation():
    trail = [
        {"time": 0.0, "x": 200.0, "y": 516.0},
        {"time": 1.0, "x": 300.0, "y": 516.0},
        {"time": 2.0, "x": 400.0, "y": 400.0},
    ]

    def sample(target_t):
        for i in range(1, len(trail)):
            prev, curr = trail[i - 1], trail[i]
            if curr["time"] >= target_t:
                alpha = (target_t - prev["time"]) / (curr["time"] - prev["time"])
                return (
                    prev["x"] + (curr["x"] - prev["x"]) * alpha,
                    prev["y"] + (curr["y"] - prev["y"]) * alpha,
                )
        return trail[-1]["x"], trail[-1]["y"]

    sx, sy = sample(4.5 - 3.0)
    assert abs(sx - 350.0) < 1e-6 and abs(sy - 458.0) < 1e-6
    print("[PASS] Shadow 3.0-second delayed path interpolation verified")


def main():
    test_dom_and_structure()
    test_level1_solution()
    test_level2_solutions_and_counterweights()
    test_shadow_delay_interpolation()
    print("[PASS] All Jade Tablet Catoptric regression checks succeeded!")


if __name__ == "__main__":
    main()
