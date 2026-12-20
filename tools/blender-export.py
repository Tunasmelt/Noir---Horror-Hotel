import bpy,os
bpy.ops.wm.read_factory_settings(use_empty=True)
for i,name in enumerate(['Detective','Journalist','Hacker','Medic','Insider','Silencer']):
 old=set(bpy.data.objects);acts=set(bpy.data.actions)
 bpy.ops.import_scene.gltf(filepath=os.path.abspath('public/models/'+name+'.glb'),bone_heuristic='TEMPERANCE')
 added=set(bpy.data.objects)-old
 new=list(set(bpy.data.actions)-acts)
 rigs=[o for o in added if o.type=='ARMATURE']
 print('RESULT',name,len(rigs),[len(o.data.bones) for o in rigs],len(new),[o.name for o in new][:7])
 assert len(rigs)==1 and len(rigs[0].data.bones)==55 and len(new)==6
 rig=rigs[0];rig.name=name;rig.data.name=name+' • body'
 rig.show_in_front=False
 rig.data.display_type='STICK'
 col=bpy.data.collections.new(name)
 bpy.context.scene.collection.children.link(col)
 for obj in added:
  if obj.parent is None:
   obj.location.x+=(i-2.5)*1.25
  for oldcol in list(obj.users_collection):oldcol.objects.unlink(obj)
  col.objects.link(obj)
 for act in new:
  act.name=name+' '+act.name.split('_')[0]
  act.use_fake_user=True
  if 'Idle' in act.name:rig.animation_data.action=act
 if i==5:rig.scale*=1.15
bpy.context.scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.scene.frame_end=72
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active
   space.overlay.show_relationship_lines=False
   space.region_3d.view_location=(0,0,1.05)
   space.region_3d.view_distance=7.5
   space.region_3d.view_rotation=(.70710678,.70710678,0,0)
   space.region_3d.view_perspective='ORTHO'
   space.shading.color_type='TEXTURE'
for filename in ["CAST-CREDITS.md","CAST-REVIEW.md","motion/LICENSE"]:
 text=bpy.data.texts.new(filename)
 text.write(open(filename).read())
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('../NOIR-Cast.blend'),compress=True)
