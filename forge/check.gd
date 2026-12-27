# Headless verification of both shots, including playback controls.
extends SceneTree

func _initialize():
    call_deferred("run")

func press(court, code):
    var event=InputEventKey.new()
    event.keycode=code
    event.pressed=true
    court._unhandled_key_input(event)

func run():
    var court=load("res://Court.tscn").instantiate()
    root.add_child(court)
    court.set_process(false)
    assert(court.fighters.size()==2 and court.tracks.size()==17)
    for key in [KEY_1,KEY_2]:
        press(court,key)
        for frame in range(292):
            court._process(1.0/120.0)
            for fighter in court.fighters:
                assert(fighter.blade.global_transform.is_finite())
                for limb in fighter.limbs:
                    assert(limb.global_transform.is_finite())
            assert(court.camera.global_transform.is_finite())
        print(court.style, " passed")
    press(court,KEY_R)
    press(court,KEY_S)
    court._process(.4)
    assert(is_equal_approx(court.clock,.1))
    press(court,KEY_SPACE)
    court._process(.2)
    assert(is_equal_approx(court.clock,.1))
    press(court,KEY_RIGHT)
    assert(is_equal_approx(court.clock,.1+1.0/120))
    press(court,KEY_LEFT)
    assert(is_equal_approx(court.clock,.1))
    print("Playback controls passed")
    quit()
