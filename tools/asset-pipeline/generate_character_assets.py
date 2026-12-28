"""
Tumble Rush 3D — Headless Blender Asset Pipeline
Generates low-poly stylized .glb models (base character + all accessories)
with named sockets (head_socket, face_socket, back_socket) and 128x128 PNG icons.

Run via:
    blender --background --python tools/asset-pipeline/generate_character_assets.py
"""

import math
import os
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
MODELS_DIR = os.path.join(PROJECT_ROOT, "client", "public", "assets", "models")
ICONS_DIR = os.path.join(PROJECT_ROOT, "client", "public", "assets", "icons")

os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(ICONS_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.42, metallic=0.08):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def export_glb(filename):
    path = os.path.join(MODELS_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"[AssetPipeline] Exported {path}")


def render_icon(filename):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 128
    scene.render.resolution_y = 128
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"

    # Camera
    cam_data = bpy.data.cameras.new("IconCam")
    cam_obj = bpy.data.objects.new("IconCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (1.1, -1.5, 0.85)
    direction = cam_obj.location.copy()
    direction.negate()
    rot_quat = direction.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = rot_quat.to_euler()
    scene.camera = cam_obj

    # Light
    light_data = bpy.data.lights.new("IconLight", type="SUN")
    light_data.energy = 3.2
    light_obj = bpy.data.objects.new("IconLight", light_data)
    bpy.context.collection.objects.link(light_obj)
    light_obj.rotation_euler = (math.radians(45), math.radians(20), math.radians(30))

    path = os.path.join(ICONS_DIR, filename)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[AssetPipeline] Rendered icon {path}")


def build_base_character():
    clear_scene()
    mat_body = make_mat("mat_body", (0.15, 0.39, 0.92, 1.0))
    mat_accent = make_mat("mat_accent", (0.98, 0.8, 0.08, 1.0))
    mat_skin = make_mat("mat_skin", (0.99, 0.84, 0.71, 1.0))
    mat_eye = make_mat("mat_eye", (0.06, 0.09, 0.16, 1.0), roughness=0.15)

    # Note: Blender Z-up -> glTF Y-up automatically rotates -90 deg X on export.
    # So Blender (x, y, z) maps to Three.js (x, z, -y). Front in Three.js (+Z) is Blender -Y.

    # Torso
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.35, location=(0, 0, 0.82))
    torso = bpy.context.active_object
    torso.scale = (1.0, 0.95, 1.25)
    torso.name = "torso"
    assign_mat(torso, mat_body)

    # Shorts / Belt
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.34, depth=0.22, location=(0, 0, 0.56))
    shorts = bpy.context.active_object
    shorts.name = "shorts"
    assign_mat(shorts, mat_accent)

    # Head
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=14, radius=0.35, location=(0, 0, 1.32))
    head = bpy.context.active_object
    head.name = "head"
    assign_mat(head, mat_skin)

    # Eyes (Blender -Y is Three.js +Z front)
    for sx in (-0.11, 0.11):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.052, location=(sx, -0.31, 1.35))
        eye = bpy.context.active_object
        assign_mat(eye, mat_eye)

    # Arms
    for side, sx in (("arm_l", -0.42), ("arm_r", 0.42)):
        empty = bpy.data.objects.new(side, None)
        empty.location = (sx, 0, 0.94)
        bpy.context.collection.objects.link(empty)

        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.1, depth=0.3, location=(sx, 0, 0.78))
        arm = bpy.context.active_object
        assign_mat(arm, mat_body)
        arm.parent = empty
        arm.matrix_parent_inverse = empty.matrix_world.inverted()

        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.105, location=(sx, 0, 0.61))
        hand = bpy.context.active_object
        assign_mat(hand, mat_skin)
        hand.parent = empty
        hand.matrix_parent_inverse = empty.matrix_world.inverted()

    # Legs
    for side, sx in (("leg_l", -0.16), ("leg_r", 0.16)):
        empty = bpy.data.objects.new(side, None)
        empty.location = (sx, 0, 0.44)
        bpy.context.collection.objects.link(empty)

        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.11, depth=0.28, location=(sx, 0, 0.28))
        leg = bpy.context.active_object
        assign_mat(leg, mat_accent)
        leg.parent = empty
        leg.matrix_parent_inverse = empty.matrix_world.inverted()

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, -0.05, 0.1))
        shoe = bpy.context.active_object
        shoe.scale = (0.22, 0.32, 0.14)
        assign_mat(shoe, mat_accent)
        shoe.parent = empty
        shoe.matrix_parent_inverse = empty.matrix_world.inverted()

    # Sockets
    for name, loc in (
        ("head_socket", (0, 0, 1.56)),
        ("face_socket", (0, -0.35, 1.35)),
        ("back_socket", (0, 0.34, 0.86)),
    ):
        sock = bpy.data.objects.new(name, None)
        sock.location = loc
        bpy.context.collection.objects.link(sock)

    export_glb("base_character.glb")


def build_hat_cap():
    clear_scene()
    mat_accent = make_mat("mat_accent", (0.95, 0.28, 0.28, 1.0))
    mat_brim = make_mat("mat_brim", (0.06, 0.09, 0.16, 1.0))

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.35, location=(0, 0, 0.02))
    dome = bpy.context.active_object
    dome.scale = (1.0, 1.0, 0.72)
    assign_mat(dome, mat_accent)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.28, 0.02))
    brim = bpy.context.active_object
    brim.scale = (0.46, 0.34, 0.06)
    assign_mat(brim, mat_brim)

    export_glb("hat_cap.glb")
    render_icon("hat_cap.png")


def build_hat_crown():
    clear_scene()
    mat_gold = make_mat("mat_gold", (0.98, 0.8, 0.08, 1.0), roughness=0.25, metallic=0.6)
    mat_gem = make_mat("mat_gem", (0.93, 0.2, 0.2, 1.0), roughness=0.15)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.27, depth=0.16, location=(0, 0, 0.1))
    assign_mat(bpy.context.active_object, mat_gold)

    for i in range(5):
        a = (i / 5.0) * math.pi * 2
        bpy.ops.mesh.primitive_cone_add(
            vertices=6, radius1=0.07, depth=0.18, location=(math.sin(a) * 0.22, -math.cos(a) * 0.22, 0.24)
        )
        assign_mat(bpy.context.active_object, mat_gold)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.06, location=(0, -0.27, 0.12))
    assign_mat(bpy.context.active_object, mat_gem)

    export_glb("hat_crown.glb")
    render_icon("hat_crown.png")


def build_hat_helmet():
    clear_scene()
    mat_shell = make_mat("mat_shell", (0.96, 0.98, 1.0, 1.0), roughness=0.2, metallic=0.2)
    mat_accent = make_mat("mat_accent", (0.15, 0.39, 0.92, 1.0))
    mat_visor = make_mat("mat_visor", (0.06, 0.09, 0.16, 1.0), roughness=0.1, metallic=0.7)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.4, location=(0, 0, -0.14))
    assign_mat(bpy.context.active_object, mat_shell)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.06))
    stripe = bpy.context.active_object
    stripe.scale = (0.11, 0.78, 0.45)
    assign_mat(stripe, mat_accent)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.31, -0.12))
    visor = bpy.context.active_object
    visor.scale = (0.56, 0.24, 0.2)
    assign_mat(visor, mat_visor)

    export_glb("hat_helmet.glb")
    render_icon("hat_helmet.png")


def build_hat_bandana():
    clear_scene()
    mat_accent = make_mat("mat_accent", (0.93, 0.26, 0.26, 1.0), roughness=0.55)

    bpy.ops.mesh.primitive_torus_add(major_segments=18, minor_segments=8, major_radius=0.32, minor_radius=0.065, location=(0, 0, 0.04))
    assign_mat(bpy.context.active_object, mat_accent)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=8, radius=0.08, location=(0, 0.34, 0.04))
    assign_mat(bpy.context.active_object, mat_accent)

    export_glb("hat_bandana.glb")
    render_icon("hat_bandana.png")


def build_hat_wizard():
    clear_scene()
    mat_hat = make_mat("mat_hat", (0.31, 0.27, 0.9, 1.0), roughness=0.5)
    mat_band = make_mat("mat_band", (0.98, 0.8, 0.08, 1.0), roughness=0.3)

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.5, depth=0.05, location=(0, 0, 0.03))
    assign_mat(bpy.context.active_object, mat_hat)

    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.32, depth=0.62, location=(0, 0.04, 0.34))
    cone = bpy.context.active_object
    cone.rotation_euler = (math.radians(-10), 0, 0)
    assign_mat(cone, mat_hat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.31, depth=0.08, location=(0, 0, 0.09))
    assign_mat(bpy.context.active_object, mat_band)

    export_glb("hat_wizard.glb")
    render_icon("hat_wizard.png")


def build_face_sunglasses():
    clear_scene()
    mat_dark = make_mat("mat_dark", (0.06, 0.09, 0.16, 1.0), roughness=0.15, metallic=0.6)
    for sx in (-0.12, 0.12):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0, 0))
        lens = bpy.context.active_object
        lens.scale = (0.18, 0.05, 0.11)
        assign_mat(lens, mat_dark)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.02))
    bridge = bpy.context.active_object
    bridge.scale = (0.1, 0.04, 0.03)
    assign_mat(bridge, mat_dark)

    export_glb("face_sunglasses.glb")
    render_icon("face_sunglasses.png")


def build_face_visor():
    clear_scene()
    mat_visor = make_mat("mat_visor", (0.22, 0.74, 0.97, 1.0), roughness=0.15, metallic=0.5)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    v = bpy.context.active_object
    v.scale = (0.46, 0.1, 0.14)
    assign_mat(v, mat_visor)

    export_glb("face_visor.glb")
    render_icon("face_visor.png")


def build_face_round_glasses():
    clear_scene()
    mat_frame = make_mat("mat_frame", (0.12, 0.16, 0.23, 1.0), roughness=0.3, metallic=0.5)
    for sx in (-0.12, 0.12):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=14, minor_segments=8, major_radius=0.085, minor_radius=0.018, location=(sx, 0, 0)
        )
        r = bpy.context.active_object
        r.rotation_euler = (math.radians(90), 0, 0)
        assign_mat(r, mat_frame)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    b = bpy.context.active_object
    b.scale = (0.08, 0.02, 0.02)
    assign_mat(b, mat_frame)

    export_glb("face_round_glasses.glb")
    render_icon("face_round_glasses.png")


def build_face_mask():
    clear_scene()
    mat_mask = make_mat("mat_mask", (0.12, 0.16, 0.23, 1.0), roughness=0.7)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.02, -0.11))
    m = bpy.context.active_object
    m.scale = (0.42, 0.12, 0.18)
    assign_mat(m, mat_mask)

    export_glb("face_mask.glb")
    render_icon("face_mask.png")


def build_back_jetpack():
    clear_scene()
    mat_metal = make_mat("mat_metal", (0.58, 0.64, 0.72, 1.0), roughness=0.25, metallic=0.65)
    mat_nozzle = make_mat("mat_nozzle", (0.98, 0.45, 0.09, 1.0), roughness=0.35)
    mat_accent = make_mat("mat_accent", (0.15, 0.39, 0.92, 1.0))

    for sx in (-0.12, 0.12):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.1, depth=0.42, location=(sx, 0, 0))
        assign_mat(bpy.context.active_object, mat_metal)
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.08, depth=0.14, location=(sx, 0, -0.25))
        assign_mat(bpy.context.active_object, mat_nozzle)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.06, 0))
    plate = bpy.context.active_object
    plate.scale = (0.32, 0.08, 0.26)
    assign_mat(plate, mat_accent)

    export_glb("back_jetpack.glb")
    render_icon("back_jetpack.png")


def build_back_backpack():
    clear_scene()
    mat_accent = make_mat("mat_accent", (0.06, 0.72, 0.51, 1.0), roughness=0.6)
    mat_pocket = make_mat("mat_pocket", (0.97, 0.98, 0.99, 1.0), roughness=0.5)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    bag = bpy.context.active_object
    bag.scale = (0.42, 0.22, 0.46)
    assign_mat(bag, mat_accent)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.13, -0.09))
    pocket = bpy.context.active_object
    pocket.scale = (0.3, 0.08, 0.18)
    assign_mat(pocket, mat_pocket)

    export_glb("back_backpack.glb")
    render_icon("back_backpack.png")


def build_back_cape():
    clear_scene()
    mat_accent = make_mat("mat_accent", (0.93, 0.26, 0.26, 1.0), roughness=0.65)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.06, -0.18))
    cape = bpy.context.active_object
    cape.scale = (0.56, 0.05, 0.72)
    cape.rotation_euler = (math.radians(10), 0, 0)
    assign_mat(cape, mat_accent)

    export_glb("back_cape.glb")
    render_icon("back_cape.png")


def build_back_wings():
    clear_scene()
    mat_wing = make_mat("mat_wing", (0.97, 0.98, 0.99, 1.0), roughness=0.35)
    for sx, ry in ((-0.28, -20), (0.28, 20)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0.04, 0.05))
        w = bpy.context.active_object
        w.scale = (0.44, 0.05, 0.26)
        w.rotation_euler = (0, math.radians(ry), math.radians(-ry * 0.6))
        assign_mat(w, mat_wing)

    export_glb("back_wings.glb")
    render_icon("back_wings.png")


def main():
    build_base_character()
    build_hat_cap()
    build_hat_crown()
    build_hat_helmet()
    build_hat_bandana()
    build_hat_wizard()
    build_face_sunglasses()
    build_face_visor()
    build_face_round_glasses()
    build_face_mask()
    build_back_jetpack()
    build_back_backpack()
    build_back_cape()
    build_back_wings()
    print("[AssetPipeline] All GLB models and PNG icons generated successfully!")


if __name__ == "__main__":
    main()
