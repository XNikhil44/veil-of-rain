extends CanvasLayer
signal selected(action: String)
signal levels(ambience: float, effects: float)
const PAPER = Color("fff2d7")
const GOLD = Color("f2c383")
const MIST = Color("85f4eb")
var panel = Panel.new()
var overlay = Control.new()
var title
var subtitle
var intro
var journey
var quiet
var title_action
var rain
var effects
var place
var objective
var help
var player_label
var enemy_label
var health
var stamina
var foe
var timing
var controls = []

func style(color, border = Color.TRANSPARENT):
    var s = StyleBoxFlat.new()
    s.bg_color = color
    s.border_color = border
    s.set_border_width_all(1)
    s.set_corner_radius_all(3)
    return s

func mount(parent, control, x, y, w, h):
    parent.add_child(control)
    control.position = Vector2(x,y)
    control.size = Vector2(w,h)
    return control

func label(parent, words, x, y, w, size_px, color = PAPER, center = false):
    var node = mount(parent,Label.new(),x,y,w,size_px+5)
    node.text = words
    node.add_theme_font_size_override("font_size",size_px)
    node.add_theme_color_override("font_color",color)
    node.add_theme_color_override("font_shadow_color",Color("111923"))
    node.add_theme_constant_override("shadow_offset_y",1)
    if center: node.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    node.mouse_filter = Control.MOUSE_FILTER_IGNORE
    return node

func button(action,y):
    var b = mount(panel,Button.new(),23,y,247,36)
    b.add_theme_font_size_override("font_size",14)
    b.add_theme_stylebox_override("normal",style(Color("283942"),Color("a38d6a")))
    b.add_theme_stylebox_override("hover",style(Color("465855"),GOLD))
    b.pressed.connect(func(): selected.emit(action))
    return b

func volume(text,y,start):
    controls.append(label(panel,text,24,y,125,12))
    var slider = mount(panel,HSlider.new(),149,y,118,20)
    slider.value = start
    controls.append(slider)
    slider.value_changed.connect(func(_v): levels.emit(rain.value/100,effects.value/100))
    return slider

func bar(x,y,w,h,color):
    var b = mount(overlay,ProgressBar.new(),x,y,w,h)
    b.show_percentage = false
    b.add_theme_stylebox_override("background",style(Color("101724ca")))
    b.add_theme_stylebox_override("fill",style(color))
    b.mouse_filter = Control.MOUSE_FILTER_IGNORE
    return b

func _ready():
    mount(self,panel,38,43,293,364)
    panel.add_theme_stylebox_override("panel",style(Color("091520ed"),Color("867151")))
    subtitle = label(panel,"C E D A R   H O L L O W",24,22,245,11,GOLD)
    title = label(panel,"Veil of Rain",22,43,254,33)
    intro = label(panel,"",24,98,255,13)
    journey = button("journey",158)
    quiet = button("quiet",202)
    title_action = button("home",202)
    rain = volume("Rain & nature",258,80)
    effects = volume("Effects",288,70)
    label(panel,"M   Mute     /     Esc   Pause",24,327,244,11,GOLD)
    mount(self,overlay,0,0,800,450)
    overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
    place = label(overlay,"C E D A R    H O L L O W",0,15,800,12,GOLD,true)
    player_label = label(overlay,"Traveller",20,13,140,14)
    enemy_label = label(overlay,"Ash Ronin",607,13,170,14)
    health = bar(20,38,171,8,Color("f46354"))
    stamina = bar(20,49,171,6,MIST)
    foe = bar(607,38,171,8,Color("ec814a"))
    timing = bar(303,44,194,6,GOLD)
    objective = label(overlay,"",0,364,800,16,PAPER,true)
    help = label(overlay,"",0,418,800,12,GOLD,true)
    show_page("title")

func show_page(mode):
    overlay.visible = mode=="play"
    panel.visible = not overlay.visible
    if overlay.visible: return
    quiet.visible = mode=="title"
    title_action.visible = not quiet.visible
    title_action.text = "Title screen"
    quiet.text = "Peaceful walk   /   2"
    title.text = {"title":"Veil of Rain","pause":"Shelter","fallen":"A quiet breath","won":"The bell wakes"}[mode]
    intro.text = {"title":"Cross the cedar bridge.\nWake the bell in the rain.",
        "pause":"Your journey is paused.\nListen for the stream.",
        "fallen":"The guardian awaits.\nTry a parry as the bar turns blue.",
        "won":"Cedar Hollow is at peace.\nStay and listen as long as you like."}[mode]
    journey.text = {"title":"Begin journey   /   1","pause":"Resume","fallen":"Retry duel","won":"Keep exploring"}[mode]
    journey.grab_focus()

func update(duel, caption, listening, peaceful, muted):
    for node in [player_label,enemy_label,health,stamina,foe]:
        node.visible = duel!=null
    timing.visible = duel!=null and duel.phase=="wind"
    place.visible = not listening
    objective.text = caption
    if duel:
        health.value = duel.hp
        stamina.value = duel.stamina
        foe.value = 100.0*duel.enemy_hp/150
        if timing.visible:
            var ready = duel.timer <= duel.PARRY
            timing.value = 100*(1-duel.timer/duel.move.time)
            timing.get_theme_stylebox("fill").bg_color = MIST if ready else GOLD
            objective.text = "K   PARRY NOW" if ready else duel.move.name+"   /   Watch the bar"
    if listening:
        help.text = "R   Stand"
    elif duel:
        help.text = "WASD   Move      J   Strike      K   Parry      Space   Dodge      E   Retreat      Esc   Pause"
    else:
        help.text = "WASD   Move      E   Interact      R   Listen      Esc   Pause"
        if peaceful: help.text = "Peaceful walk      /      " + help.text
    if muted: help.text += "      M   Unmute"
