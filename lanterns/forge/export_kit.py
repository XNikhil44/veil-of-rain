"""Export the six edited equipment meshes from the open Blender scene."""
import bpy
import json
from pathlib import Path

def rgb(mat):
    value = 0
    for channel in mat.diffuse_color[:3]:
        value = (value << 8) + round(max(0, min(1, channel)) ** (1 / 2.2) * 255)
    return value

def export(destination):
    materials = bpy.data.meshes['cuirass'].materials
    data = {'palette': [rgb(m) for m in materials]}
    for name in ('cuirass', 'mask', 'kasa', 'kabuto', 'pauldron', 'katana'):
        mesh = bpy.data.meshes[name]
        mesh.calc_loop_triangles()
        verts = [[round(v.co.x, 4), round(v.co.z, 4), round(-v.co.y, 4)]
                 for v in mesh.vertices]
        triangles = [[*face.vertices, face.material_index] for face in mesh.loop_triangles]
        if not triangles or any(face[3] >= len(materials) for face in triangles):
            raise ValueError(f'Check geometry and material slots on {name}')
        data[name] = [verts, triangles]
        print(name, len(verts), len(triangles))
    payload = json.dumps(data, separators=(',', ':'))
    destination.write_text('const armour=' + payload + ';\n', encoding='utf-8')

if __name__ == '__main__':
    export(Path(__file__).resolve().with_name('armour.js'))
