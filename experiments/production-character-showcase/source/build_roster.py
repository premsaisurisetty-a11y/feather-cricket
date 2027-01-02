"""Build the ten Stage 2 designs, with their own atlas and editable LOD collections."""
import argparse
import json
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode=True
import build_pilots as pilot

OUT = HERE.parent / "public/models/roster"
PROFILES = json.loads((HERE / "roster_profiles.json").read_text())

# Width, front reach, tip height, and dome depth in one-metre model coordinates.
BILLS = {
    "hook": (.111,.191,-.091,.069), "spear": (.090,.212,-.016,.055),
    "paddle": (.135,.214,-.019,.038), "parrot": (.112,.133,-.126,.088),
    "owl": (.056,.092,-.056,.050), "small": (.070,.127,-.022,.046),
    "penguin": (.078,.166,-.021,.048), "crook": (.083,.216,-.108,.062),
    "seed": (.075,.097,-.024,.046), "flat": (.100,.134,-.016,.035),
}
TAILS = {
    "fan": (5,.33,.23,.085), "wedge": (3,.39,.14,.055),
    "nub": (3,.24,.11,.068), "streamer": (3,.52,.12,.045),
    "train": (7,.51,.4,.242), "plume": (5,.38,.28,.173),
}
SLOTS = ("species_main", "species_light", "species_accent", "species_bill", "species_tip")
RECOLOR = dict(zip(("pigeon","pigeon_high","teal","plum","slate"),
                   ("species_main","species_light","species_accent","species_main","species_accent")))


class Design:
    def __init__(self, name, detail):
        self.name = name
        self.detail = detail
        self.profile = PROFILES[name]
        self.width,self.leg,self.torso,self.neck,self.head,self.depth = self.profile["shape"]
        self.bill = BILLS[self.profile["bill"]]

    def adapt(self, point):
        x,y,z = point
        # Piecewise transforms keep the shoe/ground datum and allow long-legged,
        # long-necked and compact bodies to share the same semantic rig.
        rows = ((0,0,.99,1),(.155,.155,self.width**.45,self.depth**.42),
                (.65,.155+.495*self.leg,self.width,self.depth),
                (1.18,.155+.495*self.leg+.53*self.torso,self.width,self.depth),
                (1.37,.155+.495*self.leg+.53*self.torso+.19*self.neck,self.head,self.head),
                (1.80,.155+.495*self.leg+.53*self.torso+.19*self.neck+.43*self.head,self.head,self.head))
        if z < 0:
            return x,y,z
        for a,b in zip(rows, rows[1:]):
            if z <= b[0]:
                break
        t=(z-a[0])/(b[0]-a[0])
        return (x*(a[2]+t*(b[2]-a[2])), y*(a[3]+t*(b[3]-a[3])), a[1]+t*(b[1]-a[1]))

    def marker(self, name, point):
        if name in {"SOCKET_BAT_PRIMARY","SOCKET_BAT_SECONDARY","MARK_BAT_FACE"}:
            origin=Vector((.47,-.105,.77))
            return Vector(self.adapt(origin))+Vector(point)-origin
        return self.adapt(point)

    def anatomy(self, body):
        width,length,drop,dome=self.bill
        rings=[]
        bill_z=1.431 if self.name!="owl" else 1.394
        for t,spread in [(0,.67),(.22,1),(.64,.8 if self.profile["bill"] in {"paddle","flat"} else .55),(.88,.52 if self.name=="duck" else .30),(1,.05)]:
            rings.append((0,-.202-length*t,bill_z+drop*t*t,width*spread,dome*(.93-.85*t)))
        axis=Quaternion((1,0,0),1.57079632679)
        for offset,scale,weight in [(0,1,"head"),(-dome*.38,.53,"jaw")]:
            body.loft([(x,y,z+offset,a*.97,b*scale) for x,y,z,a,b in rings],(18,12,8)[self.detail],
                      lambda i,j:SLOTS[4] if i>=2 else SLOTS[3],[{weight:1}]*len(rings),axis)
        n,reach,spread,rise=TAILS[self.profile["tail"]]
        if self.detail==2: n=min(n,3)
        for j in range(n):
            f=2*j/(n-1)-1
            q=Quaternion((1,0,0),-1.02) @ Quaternion((0,1,0),f*.56)
            center=(f*spread*.55,.20+reach*.43,.81+rise*(1-abs(f)*.35))
            body.ellipsoid(center,(.049,.052,reach*.52),SLOTS[2] if j%2 else SLOTS[0],"tail",12,8,q)
            if self.name=="peacock":
                body.ellipsoid((center[0]*1.68,center[1]+.13,center[2]+.08),(.045,.065,.051),SLOTS[1],"tail",10,6)
                if self.detail<2:
                    body.ellipsoid((center[0]*1.68,center[1]+.183,center[2]+.08),(.025,.024,.028),SLOTS[0],"tail",8,5)
        face=self.profile["face"]
        for side,k in pilot.SIDE.items():
            turn=Quaternion((0,0,1),k*.5)
            if face=="discs":
                body.ellipsoid((k*.127,-.198,1.523),(.146,.048,.133),SLOTS[1],"head",18,9,turn)
                body.ellipsoid((k*.16,.01,1.673),(.075,.061,.097),SLOTS[0],"head",10,8,Quaternion((0,1,0),k*.24))
            elif face in {"mask","cheek"}:
                body.ellipsoid((k*.137,-.182,1.439),(.107,.047,.082),SLOTS[1],"head",14,8,turn)
            elif face=="brow":
                body.ellipsoid((k*.134,-.209,1.635),(.101,.043,.050),SLOTS[2],f"brow.{side}",13,7,turn)
        if face=="crest":
            for f in (-1,0,1):
                q=Quaternion((0,1,0),f*.31)
                body.ellipsoid((f*.05,.089,1.744),(.018,.023,.115),SLOTS[2],"comb",9,7,q)
                body.ellipsoid((f*.078,.087,1.837),(.036,.027,.042),SLOTS[1],"comb",9,6,q)

    def meshes(self, body, jersey, gear, bat, keeper):
        self.anatomy(body)
        body.faces=[(ids,RECOLOR.get(color,color),uv) for ids,color,uv in body.faces]
        for surface in (body,jersey,gear,keeper):
            for i,point in enumerate(surface.points):
                x,y,z=point
                # Sweep the helmet grille out ahead of species with longer bills.
                if surface is gear and z>1.29 and y<-.26:
                    y-=max(0,self.bill[1]-.12)*min(1,(-y-.26)/.105)
                surface.points[i]=self.adapt((x,y,z))
        bat.points=[self.marker("MARK_BAT_FACE",point) for point in bat.points]

    def retarget(self, settings):
        pose=pilot.DEFAULTS | settings
        for key in ("l","r","left","right"):
            pose[key]=self.adapt(pose[key])
        pose["hip"]*=min(1.16,self.leg)
        # Tall necks need less torso lean to keep head motion readable.
        pose["lean"]/=max(1,self.neck*.78)
        return pose


def make_tracks(name):
    tracks=pilot.COMMON | pilot.PIGEON | {
        ("Bowling follow through" if clip=="Follow through" else clip):frames
        for clip,frames in pilot.ROOSTER.items()
    }
    tracks.update({
        "Athletic stance": [(1,"ready_ball"),(18,"ready_ball"),(36,"ready_ball")],
        "Wicketkeeping stance": [(1,"keeper"),(16,"keeper"),(32,"keeper")],
        "Catch": [(1,"keeper"),(12,"catch"),(21,"catch"),(37,"keeper")],
        "Quick pickup": [(1,"stand"),(11,"keeper"),(22,"pickup"),(42,"stand")],
        "Turn and throw": [(1,"ready_ball"),(14,"gather"),(22,"release"),(43,"bowl_finish")],
    })
    alias={"Power loft":"Lofted stroke","Keeper take":"Catch",
           "Fan salute":"Celebration","Tall release":"Fast delivery"}.get(PROFILES[name]["action"])
    if alias:
        tracks[PROFILES[name]["action"]]=tracks[alias]
    return tracks


def build(name, transient):
    masters=[]
    for lod in range(3):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        scene=bpy.context.scene
        scene.unit_settings.system="METRIC"
        collection=bpy.data.collections.new(f"LOD{lod} · {name.capitalize()} export")
        scene.collection.children.link(collection)
        bpy.context.view_layer.active_layer_collection=bpy.context.view_layer.layer_collection.children[collection.name]
        design=Design(name,lod)
        rig=pilot.armature(name,lod,design.adapt)
        rig["Facial controls"]="brow.L, brow.R, jaw; LOD2 neutral"
        rig["Retarget profile"]=name
        image=pilot.make_atlas()
        pilot.model("pigeon",lod,rig,image,design)
        pilot.animate(rig,name,make_tracks(name),design.retarget)
        path=OUT/f"{name}-lod{lod}.glb"
        for track in rig.animation_data.nla_tracks:
            track.mute=False
        bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB",export_animations=True,
            export_animation_mode="NLA_TRACKS",export_force_sampling=True,export_yup=True,
            export_materials="EXPORT",export_skins=True,export_texcoords=True,export_normals=True)
        pilot.share_atlas(path,first=not (OUT/"pilot-atlas.png").exists())
        for track in rig.animation_data.nla_tracks:
            track.mute=True
        scene.frame_set(1)
        part=transient/f"{name}-{lod}.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(part),compress=True)
        masters.append(part)
    bpy.ops.wm.open_mainfile(filepath=str(masters[0]))
    for lod,part in enumerate(masters[1:],1):
        with bpy.data.libraries.load(str(part)) as (available, selected):
            selected.collections=[label for label in available.collections if label.startswith(f"LOD{lod} ·")]
        for collection in selected.collections:
            bpy.context.scene.collection.children.link(collection)
            collection.hide_viewport=True
            collection.hide_render=True
    bpy.context.scene["Stage 2"]="Species-specific rest, weights, retargeted motion studies and three export collections."
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/"roster"/f"{name}.blend"),compress=True)
    print(f"ROSTER {name}: three GLBs and editable master",flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("species",nargs="*",metavar="SPECIES")
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if any(name not in PROFILES for name in args.species):
        parser.error("Unknown species")
    pilot.OUT=OUT
    OUT.mkdir(exist_ok=True)
    (HERE/"roster").mkdir(exist_ok=True)
    # The original atlas has 64 tiles. Keep 26 equipment/cloth tiles and fit
    # four body tiles per design by sharing bill-tip tile with the darkest tone.
    pilot.SWATCHES[:]=pilot.SWATCHES[:24]
    for name,profile in PROFILES.items():
        for slot,color in zip(SLOTS[:4],profile["colors"]):
            key=f"{name}_{slot}"
            pilot.TILE[key]=len(pilot.SWATCHES)
            pilot.SWATCHES.append((key,tuple(int(color[i:i+2],16)/255 for i in (1,3,5))))
        pilot.TILE[f"{name}_{SLOTS[4]}"]=pilot.TILE[f"{name}_{SLOTS[0]}"] if name!="flamingo" else pilot.TILE["ink"]
    pilot.TILE.update(flannel_side=pilot.TILE["flannel_band"],slate=pilot.TILE["navy"])
    pilot.POSES.update({
        "keeper":{"hip":-.181,"lean":.29,"l":(-.23,-.09,.125),"r":(.23,.065,.125),"left":(-.23,-.30,.60),"right":(.23,-.30,.60)},
        "catch":{"hip":-.102,"lean":.22,"left":(-.085,-.43,1.11),"right":(.085,-.43,1.11)},
        "pickup":{"hip":-.189,"lean":.44,"l":(-.22,-.24,.125),"right":(.09,-.40,.42)},
    })
    with tempfile.TemporaryDirectory(prefix="feather-roster-") as folder:
        for name in args.species or PROFILES:
            for slot in SLOTS:
                pilot.TILE[slot]=pilot.TILE[f"{name}_{slot}"]
            build(name,Path(folder))


if __name__=="__main__":
    main()
