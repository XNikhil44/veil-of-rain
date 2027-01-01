extends Node3D
# Build the garden once. Batch by geometry and material, keeping collision simple.
var groups_by_material = {}
var rng = RandomNumberGenerator.new()
var ground = StaticBody3D.new()
var gate = Node3D.new()
var bell
var flame
var rain
var boxes = BoxMesh.new()
var stone = SphereMesh.new()
var pine = CylinderMesh.new()
var stem = CylinderMesh.new()
var time = 0.0

func place(geo, color, at, size, rot = Vector3.ZERO, parent = self):
    var key = str(geo.get_instance_id()) + color + str(parent.get_instance_id())
    if not groups_by_material.has(key):
        groups_by_material[key] = [geo,color,parent,[]]
    groups_by_material[key][3].append(Transform3D(Basis.from_euler(rot).scaled_local(size),at))

func box(color, at, size, rot = Vector3.ZERO, parent = self):
    place(boxes,color,at,size,rot,parent)

func bake():
    for entry in groups_by_material.values():
        var batch = MultiMesh.new()
        batch.transform_format = MultiMesh.TRANSFORM_3D
        batch.mesh = entry[0]
        batch.instance_count = entry[3].size()
        for i in batch.instance_count:
            batch.set_instance_transform(i,entry[3][i])
        var node = MultiMeshInstance3D.new()
        node.multimesh = batch
        var mat = StandardMaterial3D.new()
        var lit = entry[1].begins_with("+")
        mat.albedo_color = Color(entry[1].trim_prefix("+"))
        if lit: mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
        mat.roughness = .77
        node.material_override = mat
        entry[2].add_child(node)
    groups_by_material.clear()

func wall(at,size):
    var shape = CollisionShape3D.new()
    shape.shape = BoxShape3D.new()
    shape.shape.size = size
    shape.position = at
    ground.add_child(shape)

func light(at, energy):
    var lamp = OmniLight3D.new()
    lamp.position = at
    lamp.light_color = Color("ff9a47")
    lamp.light_energy = energy
    lamp.omni_range = 3.9
    add_child(lamp)
    return lamp

func lampstand(at):
    box("55586b",at+Vector3.UP*.14,Vector3(.64,.28,.64))
    box("2d3741",at+Vector3.UP*.58,Vector3(.28,.62,.28))
    box("31344a",at+Vector3.UP*.87,Vector3(.64,.14,.64))
    box("+ffdc83",at+Vector3.UP*1.14,Vector3(.43,.43,.43))
    place(pine,"202337",at+Vector3.UP*1.52,Vector3(.92,.46,.92))
    for side in [-1,1]:
        box("452b23",at+Vector3(side*.22,1.14,.22),Vector3(.045,.45,.045))
    light(at+Vector3.UP*1.14,3.7)
    wall(at+Vector3.UP,Vector3(.61,2,.61))

func maple(at):
    place(stem,"3a2228",at+Vector3.UP*2.1,Vector3(.54,4.2,.54))
    for j in 9:
        var u = j*2.4
        var d = Vector3(cos(u),0,sin(u))
        var canopy = at+Vector3.UP*rng.randf_range(3.6,5.9)+d*rng.randf_range(.54,2.15)
        var trunk = at+Vector3.UP*2.1
        var line = canopy-trunk
        box("44232a",(trunk+canopy)*.5,Vector3(.2,.2,line.length()),Basis.looking_at(line).get_euler())
        for i in 8:
            var p = canopy+Vector3(rng.randf_range(-1,1),rng.randf_range(-.4,.4),rng.randf_range(-1,1))
            place(stone,["c32f2e","ef5429","911b33","9b2131"][i%4],p,Vector3(1.74,1,1.48),Vector3(0,u,.2))

func torii(z):
    for s in [-1,1]:
        var base = Vector3(2.38*s,0,z)
        place(stem,"b43222",base+Vector3.UP*2,Vector3(.38,4,.38))
        place(stem,"151a2d",base+Vector3.UP*.36,Vector3(.45,.72,.45))
        wall(base+Vector3.UP*2,Vector3(.44,4,.44))
        var lantern = Vector3(1.8*s,2.48,z)
        place(stem,"+ff8734",lantern,Vector3(.34,.53,.34),Vector3.ZERO,gate)
        box("40252c",lantern+Vector3.UP*.43,Vector3(.05,.34,.05),Vector3.ZERO,gate)
        box("18192a",Vector3(3.14*s,4.2,z),Vector3(1.39,.19,.72),Vector3(0,0,s*.16),gate)
    box("c23720",Vector3(0,3.18,z),Vector3(6.05,.22,.31),Vector3.ZERO,gate)
    box("bc3626",Vector3(0,3.91,z),Vector3(6.9,.3,.53),Vector3.ZERO,gate)
    box("18192a",Vector3(0,4.1,z),Vector3(5.1,.21,.73),Vector3.ZERO,gate)
    box("46252d",Vector3(0,3.56,z+.12),Vector3(.55,.98,.35),Vector3.ZERO,gate)
    box("f0b553",Vector3(0,3.56,z+.32),Vector3(.25,.25,.06),Vector3(0,0,PI/4),gate)
    for i in range(-7,8):
        var y = 2.73+.006*i*i
        box("bb985e",Vector3(i*.23,y,z),Vector3(.26,.055,.06),Vector3(0,0,i*.05),gate)
        if i%2==0:
            box("fff4d4",Vector3(i*.23,y-.14,z),Vector3(.104,.3,.043),Vector3(0,0,.26),gate)

func shrine():
    var base = Vector3(0,0,-11.4)
    for s in [-1,1]:
        box("a42d23",base+Vector3(s*1.48,1.58,0),Vector3(.27,3.16,.33))
        box("3c4050",base+Vector3(s*1.48,.28,0),Vector3(.52,.56,.52))
    for i in 7:
        box("191d32",base+Vector3.UP*(3.1+.12*i),Vector3(4.83-.42*i,.15,2.56-.23*i))
    box("9f3c29",base+Vector3.UP*2.94,Vector3(4.2,.29,.65))
    bell = Node3D.new()
    add_child(bell)
    bell.position = base+Vector3.UP*2.86
    place(stem,"a57339",Vector3.DOWN*.92,Vector3(1.1,1.65,1.1),Vector3.ZERO,bell)
    for h in [.3,.58,1.43,1.74]:
        place(stem,"e3a04d",Vector3.DOWN*h,Vector3(1.23,.11,1.23),Vector3.ZERO,bell)
    box("bd854b",Vector3.DOWN*2.06,Vector3(.1,.67,.1),Vector3.ZERO,bell)
    flame = light(base+Vector3(0,1.57,.86),4)
    # Tiered temple roof and gold windows behind the belfry.
    for i in 3:
        var at = Vector3(0,2+i*2.35,-17)
        var w = 10-i*2
        box("492634",at,Vector3(w,3.63,5))
        for j in range(-3,4):
            box("+d98542",at+Vector3(w*j*.126,.12,2.52),Vector3(.39,1.05,.07))
        for k in 6:
            box("192132",at+Vector3.UP*(1.06+k*.19),Vector3(w+3-k*.84,.22,7-k*.48))

func landscape():
    # Real collision walls keep both banks accessible only via the plank deck.
    wall(Vector3(0,-.55,0),Vector3(30,1,36))
    for s in [-1,1]:
        wall(Vector3(s*6.36,1,0),Vector3(.7,3,30))
        wall(Vector3(s*4.05,1,3.5),Vector3(4.49,3,3.65))
        for z in [-10,-2,7,11]:
            lampstand(Vector3(s*4.72,0,z))
        for z in [-10,-1,7,16]:
            maple(Vector3(s*8.04,0,z))
        for i in 60:
            var p = Vector3(s*rng.randf_range(8.8,19),0,rng.randf_range(-26,19))
            var h = rng.randf_range(6,13)
            place(stem,"212439",p+Vector3.UP*(h*.38),Vector3(.62,h*.76,.62))
            for j in 4:
                place(pine,["173639","16303a","18273b"][i%3],p+Vector3.UP*(h*(.38+j*.156)),Vector3(5.7-j,h*.5,5.7-j))
    wall(Vector3(0,1,-11.13),Vector3(16,3,.55))
    wall(Vector3(0,1,12.5),Vector3(16,3,.65))
    box("244640",Vector3(0,-.55,-7),Vector3(31,1,18))
    box("244640",Vector3(0,-.55,11),Vector3(31,1,12))
    box("133747",Vector3(0,-.84,3.5),Vector3(40,1,3.45))
    for i in 18:
        box(["713b2d","844833"][i%2],Vector3(0,-.09,1.81+i*.2),Vector3(3.9,.17,.184))
    for s in [-1,1]:
        box("ba3621",Vector3(1.91*s,.66,3.5),Vector3(.138,.12,3.81))
        for i in 6:
            box("7b2926",Vector3(1.91*s,.34,1.74+i*.7),Vector3(.112,.82,.12))
            box("dca446",Vector3(1.91*s,.77,1.74+i*.7),Vector3(.14,.07,.14))
    for i in 230:
        var x = rng.randf_range(-12,12)
        if abs(x)>2.25:
            box("+568e99",Vector3(x,-.31,rng.randf_range(2,5)),Vector3(rng.randf_range(.08,.72),.018,.028))
    for i in range(-18,22):
        var z = i*.61
        if z>1.62 and z<5.36: continue
        for j in range(-2,3):
            box(["485c69","536472","465661","404d5f"][rng.randi()%4],Vector3(j*.66,-.044,z),Vector3(.632,.087,.586),Vector3(0,rng.randf_range(-.045,.045),0))
    for i in 3600:
        var x = rng.randf_range(-9,9)
        var z = rng.randf_range(-14,14)
        if abs(x)<1.74 or (z>1.83 and z<5.18): continue
        var h = rng.randf_range(.14,.39)
        if abs(x)<4.5 and z<0: h *= .4
        place(pine,["31715a","285254","5c926d","3e7169"][i%4],Vector3(x,h*.36,z),Vector3(.14,h,.12),Vector3(0,0,rng.randf_range(-.55,.42)))
        if abs(x)>6.1 and i%3==0:
            place(stone,"323f50",Vector3(x,.13,z),Vector3(1.4,rng.randf_range(.61,1.83),1.6))
    for i in 640:
        var p = Vector3(rng.randf_range(-6,6),.012,rng.randf_range(-12,13))
        if p.z<1.7 or p.z>5.3:
            box(["d03821","b72d21","f48635"][i%3],p,Vector3(.13,.01,.069),Vector3(0,i,0))

func weather():
    rain = CPUParticles3D.new()
    rain.amount = 780
    rain.lifetime = 1.15
    rain.preprocess = 1.15
    rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
    rain.emission_box_extents = Vector3(12,1,12)
    rain.direction = Vector3(.13,-1,0)
    rain.spread = 2
    rain.gravity = Vector3.ZERO
    rain.initial_velocity_min = 10
    rain.initial_velocity_max = 12
    rain.mesh = BoxMesh.new()
    rain.mesh.size = Vector3(.014,.23,.014)
    var mat = StandardMaterial3D.new()
    mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    mat.albedo_color = Color(.64,.82,.92,.36)
    rain.material_override = mat
    add_child(rain)

func _ready():
    rng.seed = 174
    add_child(ground)
    add_child(gate)
    stone.radial_segments = 7
    stone.rings = 3
    for geo in [pine,stem]:
        geo.radial_segments = 8
        geo.height = 1.0
        geo.bottom_radius = .5
    pine.top_radius = .02
    stem.top_radius = .5
    var world = WorldEnvironment.new()
    var env = Environment.new()
    world.environment = env
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color("364e65")
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color("b1c9e7")
    env.ambient_light_energy = .69
    env.fog_enabled = true
    env.fog_light_color = Color("577a93")
    env.fog_mode = Environment.FOG_MODE_DEPTH
    env.fog_depth_begin = 18
    env.fog_depth_end = 38
    add_child(world)
    var moon = DirectionalLight3D.new()
    moon.rotation_degrees = Vector3(-53,-28,0)
    moon.light_color = Color("c7ddff")
    moon.light_energy = 1.08
    moon.shadow_enabled = true
    moon.directional_shadow_max_distance = 38
    add_child(moon)
    landscape()
    torii(6.52)
    shrine()
    bake()
    weather()

func update(dt, at, awakened):
    time += dt
    rain.position = Vector3(at.x,10,at.z)
    gate.visible = at.z>6.25 or at.z<.4
    bell.rotation.z = sin(time*4.5)*(.19 if awakened else .026)
    flame.light_color = Color("68ffcd") if awakened else Color("ff973c")
    flame.light_energy = 4.4+sin(time*5.1)*.24
