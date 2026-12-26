extends SceneTree
const Curves=preload("res://motion.gd")

func _initialize():
    var tracks={}
    for name in Curves.TRACKS:
        var anim=Curves.clip(name)
        var values=[]
        var count=ceili(anim.length*120)
        for i in range(count+1):
            var v=Curves.value(anim,anim.length*i/count)
            assert(v.is_finite())
            for n in [v.x,v.y,v.z]:
                values.append(roundi(n*10000))
        tracks[name]=values
        print(name," ",anim.length," s, ",count+1," samples")
    var file=FileAccess.open("res://moves.js",FileAccess.WRITE)
    file.store_string("const motions="+JSON.stringify(tracks)+";\n")
    file.close()
    quit()
