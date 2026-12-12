"""Render the portfolio's night photograph. From the repository root:
blender -b --factory-startup --disable-autoexec -t 6 -P scripts/blender/render_home_garage.py
For the second exposure set GARAGE_LAMPS=1 GARAGE_WIDTH=1680.
Set GARAGE_PROOF=1 for a quick composition check. The source scenes stay untouched.
"""

import math
import os
from pathlib import Path
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
proof = bool(os.environ.get("GARAGE_PROOF"))
width = int(os.environ.get("GARAGE_WIDTH", 900 if proof else 2340))
scene.render.engine = "CYCLES"
scene.cycles.samples = 6 if proof else 22
scene.cycles.max_bounces = 5
scene.cycles.use_denoising = True
scene.cycles.sample_clamp_indirect = 4
scene.render.resolution_percentage = 100
scene.render.resolution_x = width
scene.render.resolution_y = round(width / 2.52)
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 94
scene.render.filepath = str(
    Path(os.environ.get("GARAGE_OUT", "src/assets/front/garage/night.webp")).resolve()
)
scene.world = bpy.data.worlds.new("Before daylight")
scene.world.color = (0.006, 0.009, 0.019)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -0.35


def material(name, color, metallic=0.0, rough=0.48, strength=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    ins = m.node_tree.nodes.get("Principled BSDF").inputs
    ins["Base Color"].default_value = (*color, 1)
    ins["Metallic"].default_value = metallic
    ins["Roughness"].default_value = rough
    if strength:
        ins["Emission Color"].default_value = (*color, 1)
        ins["Emission Strength"].default_value = strength
    return m


def box(pos, dims, mat, angle=0, edge=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    ob = bpy.context.object
    ob.dimensions = dims
    ob.rotation_euler.z = math.radians(angle)
    ob.data.materials.append(mat)
    if edge:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bevel = ob.modifiers.new("Edge", "BEVEL")
        bevel.width = edge
        bevel.segments = 3
    return ob


def light(pos, at, dims, power, color):
    bpy.ops.object.light_add(type="AREA", location=pos)
    ob = bpy.context.object
    ob.rotation_euler = (Vector(at) - ob.location).to_track_quat("-Z", "Y").to_euler()
    ob.data.shape = "RECTANGLE"
    ob.data.size, ob.data.size_y = dims
    ob.data.energy = power
    ob.data.color = color
    return ob


cool = (0.065, 0.48, 1)
gold = (1, 0.76, 0.003)
white = (0.87, 0.94, 1)
rubber = material("Bump stop", (0.009, 0.012, 0.019), 0.12)
steel = material("Roller doors", (0.039, 0.05, 0.068), 0.64, 0.36)
concrete = material("Wall", (0.075, 0.079, 0.085), 0.12, 0.81)
paint = material("Lane paint", (0.86, 0.56, 0.008), 0.1, 0.32)
led = material("Fluorescent tubes", white, 0, 0.25, 6)
amber = material("Sodium lamps", gold, 0, 0.2, 4)
blue = material("Cool light", cool, 0, 0.2, 4)
tarmac = material("Wet aggregate", (0.03, 0.034, 0.044), 0.21, 0.23)
nodes = tarmac.node_tree.nodes
links = tarmac.node_tree.links
bs = nodes.get("Principled BSDF")
pos = nodes.new("ShaderNodeTexCoord")


def noise(scale, detail):
    n = nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    links.new(pos.outputs["Object"], n.inputs["Vector"])
    return n.outputs["Fac"]


puddle = nodes.new("ShaderNodeValToRGB")
for elem, value, t in zip(puddle.color_ramp.elements, [0.09, 0.43], [0.45, 0.57]):
    elem.position = t
    elem.color = (value, value, value, 1)
links.new(noise(0.89, 6), puddle.inputs[0])
links.new(puddle.outputs[0], bs.inputs["Roughness"])
bump = nodes.new("ShaderNodeBump")
bump.inputs["Distance"].default_value = 0.017
bump.inputs["Strength"].default_value = 0.34
links.new(noise(50, 3), bump.inputs["Height"])
links.new(bump.outputs[0], bs.inputs["Normal"])
floor = box((0, 0, -0.085), (44, 44, 0.16), tarmac)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
box((0, 4.7, 2), (34, 0.5, 7), concrete)
box((0, 0, 3.45), (40, 20, 0.2), rubber)
for i in range(-5, 6):
    x = i * 5.35
    box((x, 4.16, 1.6), (0.64, 0.8, 3.4), concrete)
    box((x, 3.72, 0.52), (0.67, 0.14, 1.1), rubber)
    for j in range(4):
        box((x, 3.63, 0.18 + j * 0.245), (0.64, 0.02, 0.082), paint)
    box((x, 3.75, 2.45), (0.098, 0.06, 1.55), led)
    box((x, -0.5, 3.27), (0.45, 10, 0.33), concrete)
for sign, glow, tint, car in [(-1, blue, cool, "s4"), (1, amber, gold, "s6")]:
    x = sign * 2.675
    box((x, 4.39, 1.55), (4.73, 0.12, 3.14), steel)
    for i in range(32):
        box((x, 4.315, i * 0.092), (4.68, 0.05, 0.014), rubber)
    for y in [-1.8, 1.5, 3.6]:
        box((x, y, 3.07), (4.45, 0.25, 0.135), steel)
        for off in [-0.065, 0.065]:
            box(
                (x, y + off, 2.99), (4.2, 0.044, 0.036), led if y < 0 else glow
            ).visible_glossy = y > 0
    for column in [x - 1.88, x + 1.88]:
        box((column, 4.22, 1.39), (0.028, 0.045, 2.51), glow)
    box((x, 4.25, 2.66), (3.8, 0.06, 0.035), glow)
    box((sign * 4, -0.55, 0.002), (0.10, 10, 0.008), paint)
    for i in range(15):
        box((sign * 4.35, -6 + i * 0.65, 0.004), (0.5, 0.24, 0.009), paint, sign * 36)
    light((x, 3.88, 2.58), (x, 0, 0.72), (3.7, 0.21), 340, tint)
    light((sign * 5.6, -0.5, 1.55), (sign * 1.65, -0.3, 0.78), (4.5, 0.6), 360, tint)
    light((x, 2.95, 2.95), (x, 4.35, 1.65), (4, 0.26), 62, tint)
    light(
        (x, -2.8, 3.08), (sign * 1.6, -0.6, 0.4), (3.8, 0.09), 48, white
    ).visible_glossy = False
    with bpy.data.libraries.load(
        str(Path(f"design/audi-{car}/ali-{car}.blend").resolve())
    ) as (src, dst):
        dst.scenes = src.scenes
    for obj in dst.scenes[0].objects:
        if obj.type not in ("LIGHT", "CAMERA"):
            scene.collection.objects.link(obj)
        if obj.name == "ali_" + car:
            obj.rotation_euler.z = math.radians(-sign * (29 if sign == -1 else 27))
            obj.location = (sign * 1.95, sign * 0.32, 0)

for m in bpy.data.materials:
    if not m.node_tree:
        continue
    node = m.node_tree.nodes.get("Principled BSDF")
    if not node:
        continue
    ins = node.inputs
    if "window_glass_tint" in m.name or "tinted_glass" in m.name:
        ins["Specular IOR Level"].default_value = 0.12
        ins["Coat Weight"].default_value = 0.08
        ins["Metallic"].default_value = 0.06
        ins["Roughness"].default_value = 0.18
    if "metallic_grey" in m.name or "Quartz_Gray" in m.name:
        ins["Coat Weight"].default_value = 0.68
        ins["Coat Roughness"].default_value = 0.105
        ins["Roughness"].default_value = 0.23
    if "illuminated_lamp" in m.name:
        ins["Emission Strength"].default_value = 12
    if "DRL_LED" in m.name:
        ins["Emission Strength"].default_value = 8
    if "low_beam_LED" in m.name:
        ins["Emission Strength"].default_value = 3
light((0, -5.5, 4.1), (0, -0.5, 0.7), (7.6, 1.4), 380, white).visible_glossy = False
light((0, -7, 1.05), (0, -0.45, 0.65), (6, 0.48), 94, (0.66, 0.77, 1))
light((0, 0.35, 3.28), (0, 0, 1.35), (4.7, 0.28), 125, white)
bpy.ops.object.camera_add(location=(-0.22, -10.55, 0.84))
scene.camera = bpy.context.object
scene.camera.data.lens = 41
scene.camera.rotation_euler = (
    (Vector((0, 0, 0.93)) - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
)
# Project through measured lamp centres onto the actual meshes. A second
# exposure lets the page throw real light over the bumper and the wet floor.
if os.environ.get("GARAGE_LAMPS"):
    if not os.environ.get("GARAGE_OUT"):
        scene.render.filepath = str(
            Path("src/assets/front/garage/lamps.webp").resolve()
        )
    bpy.context.view_layer.update()
    camera = scene.camera
    deps = bpy.context.evaluated_depsgraph_get()
    lens = material("Projector", (0.72, 0.9, 1), 0, 0.12, 48)
    for px, py, k in [(325, 274, -1), (516, 272, -1), (643, 261, 1), (825, 262, 1)]:
        ray = Vector(((px - 576) / 1152 * 36 / 41, (228.5 - py) / 1152 * 36 / 41, -1))
        ray = (camera.matrix_world.to_3x3() @ ray).normalized()
        hit, point, normal, _, obj, _ = scene.ray_cast(deps, camera.location, ray)
        if not hit or point.y > 0:
            raise ValueError("Projector missed the headlight")
        point -= ray * 0.055
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.031, location=point)
        orb = bpy.context.object
        orb.data.materials.append(lens)
        orb.visible_shadow = False
        light(
            point,
            point + Vector((-0.35 * k, -2, -0.65)),
            (0.17, 0.1),
            20,
            (0.59, 0.79, 1),
        )
        bpy.ops.object.light_add(type="SPOT", location=point)
        spot = bpy.context.object
        spot.data.energy = 115
        spot.data.color = (0.6, 0.82, 1)
        spot.data.shadow_soft_size = 0.06
        spot.data.spot_size = math.radians(39)
        spot.data.spot_blend = 0.68
        spot.rotation_euler = (
            Vector((-0.43 * k, -2, -0.55)).to_track_quat("-Z", "Y").to_euler()
        )
bpy.ops.render.render(write_still=True)
