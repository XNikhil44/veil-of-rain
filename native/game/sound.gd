extends Node
# The imported, looping stereo beds stay in sync while distance changes the mix.
const BEDS = [preload("res://audio/rain.mp3"),preload("res://audio/brook.mp3"),preload("res://audio/grove.mp3")]
var layers = []
var effects = {}
var muted = false
var ambient = .8
var fx = .7
var voices = []
var slot = 0

func _ready():
    for stream in BEDS:
        var layer = AudioStreamPlayer.new()
        add_child(layer)
        layer.stream = stream
        layer.volume_db = -60
        layers.append(layer)
    for i in 6:
        var player = AudioStreamPlayer.new()
        add_child(player)
        voices.append(player)
    # Generate short, non-musical impact sounds once, never on a combat frame.
    effects.bell = impact(213,3.4,.008)
    effects.parry = impact(1260,.86,.16)
    effects.hit = impact(330,.21,.29)
    effects.wound = impact(114,.35,.25)
    effects.cut = impact(0,.26,.42)
    effects.foot = impact(79,.12,.27)
    effects.wood = impact(185,.18,.13)
    effects.dodge = impact(0,.36,.36)
    effects.warn = impact(354,.34,.04)

func impact(hz, seconds, noise):
    var sample = AudioStreamWAV.new()
    sample.format = AudioStreamWAV.FORMAT_16_BITS
    sample.mix_rate = 22050
    var bytes = PackedByteArray()
    bytes.resize(2*int(seconds*sample.mix_rate))
    var rng = RandomNumberGenerator.new()
    rng.seed = 193
    var low = 0.0
    for i in int(bytes.size()/2):
        var t = float(i)/sample.mix_rate
        var a = TAU*hz*t
        low = lerpf(low,rng.randf_range(-1,1),.28)
        var signal_value = .40*sin(a)+.18*sin(2.019*a)+.07*sin(2.71*a)+low*noise
        var envelope = minf(1,t*280)*exp(-7*t/seconds)
        bytes.encode_s16(i*2,int(signal_value*envelope*26000))
    sample.data = bytes
    return sample

func mix_at(z, listening, dt):
    var water = 1.0-smoothstep(.3,8.0,absf(z-3.5))
    var levels = [.45,.69*water,.37*(1-water)]
    for i in layers.size():
        var gain = levels[i]*ambient*(1.18 if listening else 1.0)
        layers[i].volume_db = lerpf(layers[i].volume_db,linear_to_db(maxf(.0005,gain)),1-exp(-3*dt))

func cue(event):
    if not effects.has(event) or muted: return
    var player = voices[slot]
    slot = (slot+1)%voices.size()
    player.stream = effects[event]
    player.volume_db = linear_to_db(maxf(.0005,fx)) - (17 if event in ["foot","wood"] else 9)
    player.pitch_scale = randf_range(.94,1.06) if event in ["foot","wood","cut"] else 1.0
    player.play()

func toggle_mute():
    muted = not muted
    AudioServer.set_bus_mute(0,muted)

func start():
    for layer in layers:
        if not layer.playing: layer.play()

func stop():
    # Leave the mixer time to retire looping MP3 playback before closing.
    for player in layers + voices:
        player.stop()
    await get_tree().create_timer(.16, true, false, true).timeout
