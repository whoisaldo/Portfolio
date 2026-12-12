"""Background stills for Clawtrate and Eternal Monitor. Run from the repo root.
blender -b -t 6 -P scripts/blender/portfolio_plates.py
"""

import math
import pathlib

import bpy
from mathutils import Euler, Vector

out = pathlib.Path.cwd() / "src/assets/front/plates"
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.render.resolution_x = 1680
scene.render.resolution_y = 1120
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 88
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Softbox")
scene.world.color = (0.14, 0.14, 0.14)
bpy.ops.object.camera_add(location=(0, 0, 14))
scene.camera = bpy.context.object
scene.camera.data.type = "ORTHO"
scene.camera.data.ortho_scale = 12


def light(p, w, h, power, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=p)
    obj = bpy.context.object
    obj.rotation_euler = (-obj.location).to_track_quat("-Z", "Y").to_euler()
    obj.data.shape = "RECTANGLE"
    obj.data.size, obj.data.size_y = w, h
    obj.data.energy, obj.data.color = power, color


light((-5, 4, 7), 9, 2, 1120)
light((6, -1, 3), 0.5, 9, 780)
light((-3, -6, 1), 9, 1, 520)
light((1, 7, 2), 7, 4, 460)


def mat(color, metal=0.2, rough=0.23):
    m = bpy.data.materials.new("Enamel")
    m.use_nodes = True
    inputs = m.node_tree.nodes.get("Principled BSDF").inputs
    inputs["Base Color"].default_value = (*color, 1)
    inputs["Metallic"].default_value = metal
    inputs["Roughness"].default_value = rough
    inputs["Coat Weight"].default_value = 0.36
    return m


def finish(m, bevel=0):
    ob = bpy.context.object
    ob.data.materials.append(m)
    if bevel:
        edge = ob.modifiers.new("Polished edge", "BEVEL")
        edge.width, edge.segments = bevel, 6
        ob.modifiers.new("Normals", "WEIGHTED_NORMAL")
    for face in ob.data.polygons:
        face.use_smooth = True


def block(p, dims, rot, m, bevel):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot)
    bpy.context.object.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(m, bevel)


def plate(name):
    scene.render.filepath = str(out / (name + ".webp"))
    bpy.ops.render.render(write_still=True)
    for obj in list(scene.objects):
        if obj.type == "MESH":
            bpy.data.objects.remove(obj, do_unlink=True)


def floor(color):
    bpy.ops.mesh.primitive_plane_add(size=90, location=(0, 0, -4.7))
    finish(mat(color, 0, 0.85))


# A mint ribbon built out of individual keys, like the curl of the claw.
floor((0.012, 0.36, 0.25))
teal = mat((0.018, 0.7, 0.52), 0.62, 0.17)
rim = mat((0.42, 1, 0.81), 0.7, 0.15)
for k in range(156):
    a = k * math.tau / 156
    pos = (5.28 * math.cos(a), 3.6 * math.sin(a), 0.7 * math.cos(2 * a + 0.4))
    block(
        pos,
        (3.8, 0.115, 2.75),
        (0, a * 1.5 + 0.5, a),
        rim if k % 13 == 0 else teal,
        0.05,
    )
plate("clawtrate")

# Parallel, machined slats echo the three bars of the display icon.
floor((0.26, 0.34, 0.006))
edge = mat((0.89, 1, 0.07), 0.52, 0.2)
lime = mat((0.54, 0.76, 0.005), 0.45, 0.23)
rotation = Euler((0.58, -0.32, 0.52))
for i in range(-15, 16):
    height = math.sin(i * 0.95) * 0.58
    p = rotation.to_matrix() @ Vector((0, i * 0.68, height))
    block(p, (23, 0.575, 2.45), rotation, lime, 0.14)
    block(
        p + rotation.to_matrix() @ Vector((0, 0, 1.25)),
        (23, 0.5, 0.095),
        rotation,
        edge,
        0.041,
    )
plate("eternal-monitor")
