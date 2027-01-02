"""Editable original pilot meshes, baked pose studies and Babylon-compatible GLBs."""
import json
import math
import struct
from pathlib import Path
import bpy
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).parent
OUT = HERE.parent / "public/models"
SIDE = {"L": -1, "R": 1}
SWATCHES = [
    ("pigeon", (.36,.51,.66)), ("pigeon_high", (.70,.83,.88)), ("teal", (.16,.56,.53)),
    ("rooster", (.88,.62,.34)), ("cream", (.99,.84,.60)), ("gold", (.99,.68,.30)),
    ("comb", (.78,.13,.21)), ("comb_edge", (.95,.29,.28)), ("upper_bill", (.91,.61,.27)),
    ("lower_bill", (.68,.37,.15)), ("cere", (.91,.88,.75)), ("black", (.05,.08,.13)),
    ("white", (.99,.96,.88)), ("iris", (.53,.28,.15)), ("ink", (.09,.14,.23)),
    ("navy", (.13,.22,.32)), ("sole", (.21,.29,.35)), ("ivory", (.89,.88,.80)),
    ("metal", (.47,.54,.58)), ("wood", (.74,.57,.37)), ("leather", (.58,.086,.12)),
    ("stitch", (.96,.81,.64)), ("flannel", (.99,.99,.99)), ("flannel_band", (.66,.72,.78)),
    ("flannel_side", (.80,.84,.89)), ("plum", (.43,.38,.61)), ("slate", (.24,.33,.52)),
    ("dark_green", (.23,.34,.31)), ("beige", (.60,.50,.35)),
]
TILE = {n:i for i,(n,c) in enumerate(SWATCHES)}
BASE_BONES = {
    "root": ((0,0,0),(0,0,.16),None),
    "pelvis": ((0,0,.65),(0,0,.80),"root"),
    "spine": ((0,0,.80),(0,0,1.02),"pelvis"),
    "chest": ((0,0,1.02),(0,-.015,1.22),"spine"),
    "neck": ((0,-.015,1.22),(0,-.023,1.39),"chest"),
    "head": ((0,-.023,1.39),(0,-.018,1.70),"neck"),
    "tail": ((0,.212,.76),(0,.43,.89),"pelvis"),
    "comb": ((0,-.018,1.69),(0,.025,1.84),"head"),
    "jaw": ((0,-.20,1.43),(0,-.36,1.40),"head"),
}
for side,k in SIDE.items():
    BASE_BONES.update({
        f"shoulder.{side}": ((0,0,1.17),(.245*k,-.01,1.17),"chest"),
        f"upper_wing.{side}": ((.245*k,-.01,1.17),(.405*k,-.025,.96),f"shoulder.{side}"),
        f"lower_wing.{side}": ((.405*k,-.025,.96),(.47*k,-.105,.77),f"upper_wing.{side}"),
        f"grip.{side}": ((.47*k,-.105,.77),(.488*k,-.131,.69),f"lower_wing.{side}"),
        f"upper_leg.{side}": ((.14*k,0,.72),(.153*k,-.045,.42),"pelvis"),
        f"lower_leg.{side}": ((.153*k,-.045,.42),(.16*k,.01,.125),f"upper_leg.{side}"),
        f"foot.{side}": ((.16*k,.01,.125),(.16*k,-.22,.09),f"lower_leg.{side}"),
        f"toe.{side}": ((.16*k,-.14,.09),(.16*k,-.24,.075),f"foot.{side}"),
        f"brow.{side}": ((.123*k,-.245,1.584),(.123*k,-.245,1.63),"head"),
    })

def make_atlas():
    """Pack authored swatches with subtle fabric, grain, stitching and feather variation."""
    size=1024
    px=[0.]*(size*size*4)
    for y in range(size):
        for x in range(size):
            name,base=SWATCHES[min((y//128)*8+x//128,len(SWATCHES)-1)]
            u,v=x%128/127,y%128/127
            jitter=((x%8*13+y%8*17)^((x+y)%8*17))%9/9-.5
            lighting=.94+.045*math.sin(u*math.pi)*math.sin(v*math.pi)+.009*jitter
            if name.startswith("flannel"):
                lighting*=.96+.025*math.sin(2*math.pi*x/4)*math.sin(2*math.pi*y/4)
                if .16<v<.21 or .80<v<.84: lighting*=.88
            elif name=="wood":
                lighting*=.96+.056*math.sin(x*.62+1.4*math.sin(y*.027))
            elif name in ("pigeon","pigeon_high","rooster","cream","teal","plum"):
                lighting*=.95+.033*math.sin(22*v+2*math.sin(u*math.pi))
            off=4*(y*size+x)
            px[off:off+4]=[round(min(1,max(0,c*lighting))*127)/127 for c in base]+[1]
    img=bpy.data.images.new("Feather • Original 1024 atlas",size,size,alpha=False)
    img.pixels.foreach_set(px)
    img.pack()
    return img

def material(name,img):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Roughness"].default_value=.62
    p.inputs["Specular IOR Level"].default_value=.29
    t=m.node_tree.nodes.new("ShaderNodeTexImage")
    t.image=img
    m.node_tree.links.new(t.outputs["Color"],p.inputs["Base Color"])
    return m

class Surface:
    def __init__(self,name):
        self.name=name
        self.points=[]
        self.faces=[]
        self.weights=[]
        self.lod=0

    def add(self,points,faces,weights):
        start=len(self.points)
        self.points+=points
        self.weights+=weights
        self.faces.extend(([i+start for i in face],mat,uv) for face,mat,uv in faces)

    def loft(self,rings,n,swatches,weights,basis=None):
        """Closed surface of continuous cross sections, with blended ring weights."""
        points=[]
        for x,y,z,a,b in rings:
            for j in range(n):
                t=math.tau*j/n
                displacement=Vector((a*math.cos(t),b*math.sin(t),0))
                position=Vector((x,y,z))+(basis@displacement if basis else displacement)
                points.append(tuple(position))
        faces=[]
        for i in range(len(rings)-1):
            for j in range(n):
                nn=(j+1)%n
                ids=[i*n+j,i*n+nn,(i+1)*n+nn,(i+1)*n+j]
                color=swatches(i,j) if callable(swatches) else swatches
                uv=[(j/n,i/(len(rings)-1)),((j+1)/n,i/(len(rings)-1)),((j+1)/n,(i+1)/(len(rings)-1)),(j/n,(i+1)/(len(rings)-1))]
                faces.append((ids,color,uv))
        faces.append((list(reversed(range(n))),swatches(0,0) if callable(swatches) else swatches,[(.5,.5)]*n))
        faces.append((list(range((len(rings)-1)*n,len(rings)*n)),swatches(len(rings)-2,0) if callable(swatches) else swatches,[(.5,.5)]*n))
        self.add(points,faces,[weights[i] for i in range(len(rings)) for _ in range(n)])

    def ellipsoid(self,center,scale,color,bone,n=16,r=9,rotation=None):
        rings=[]
        if self.lod==1:
            n,r=min(n,10),min(r,5)
        elif self.lod==2:
            n,r=min(n,6),min(r,4)
        # Keep nonzero radii at both poles to avoid duplicate and degenerate vertices.
        for j in range(r+1):
            near=.02+(math.pi-.04)*j/r
            rings.append((*center[:2],center[2]-scale[2]*math.cos(near),scale[0]*math.sin(near),scale[1]*math.sin(near)))
        orig=len(self.points)
        self.loft(rings,n,color,[{bone:1}]*(r+1))
        if rotation is not None:
            center=Vector(center)
            self.points[orig:]=[tuple(center+rotation@(Vector(q)-center)) for q in self.points[orig:]]

    def tube(self,a,b,radius,color,bone,n=8):
        a,b=Vector(a),Vector(b)
        q=(b-a).to_track_quat("Z","Y")
        self.loft([(*a,radius,radius),(*b,radius,radius)],n,color,[{bone:1}]*2,q)

    def build(self,rig,material):
        mesh=bpy.data.meshes.new(self.name+" • topology")
        mesh.from_pydata(self.points,[],[f[0] for f in self.faces])
        mesh.update()
        uv=mesh.uv_layers.new(name="PaletteUV")
        for face,(_,swatch,coords) in zip(mesh.polygons,self.faces):
            face.use_smooth=len(face.vertices)==4
            tile=TILE[swatch]
            for loop, xy in zip(face.loop_indices,coords):
                uv.data[loop].uv=((tile%8+.055+xy[0]*.89)/8,(tile//8+.055+xy[1]*.89)/8)
        obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(material)
        vg={}
        for i,row in enumerate(self.weights):
            resolved={}
            for bone,w in row.items():
                while bone not in rig.data.bones:
                    bone=BASE_BONES[bone][2]
                resolved[bone]=resolved.get(bone,0)+w
            for bone,w in resolved.items():
                if w<=0: continue
                if bone not in vg: vg[bone]=obj.vertex_groups.new(name=bone)
                vg[bone].add([i],w,"REPLACE")
        obj.parent=rig
        mod=obj.modifiers.new("Linear blend • exported","ARMATURE")
        mod.object=rig
        return obj

def armature(species,lod,adapt=None):
    data=bpy.data.armatures.new("FC shared rig")
    rig=bpy.data.objects.new(species+" • deform rig",data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    rig.show_in_front=True
    bpy.ops.object.mode_set(mode="EDIT")
    for name,(a,b,parent) in BASE_BONES.items():
        if lod==2 and name.split(".")[0] in {"toe","brow","shoulder","comb","jaw"}:
            continue
        while parent and parent not in data.edit_bones:
            parent=BASE_BONES[parent][2]
        edit=data.edit_bones.new(name)
        edit.head,edit.tail=(adapt(a),adapt(b)) if adapt else (a,b)
        if parent: edit.parent=data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for bone in rig.pose.bones:
        bone.rotation_mode="QUATERNION"
        bone["Review limits"] = "Use joint-specific limits from pilot rig document"
    return rig

def socket(rig,name,bone,point):
    o=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(o)
    o.parent=rig
    o.parent_type="BONE"
    o.parent_bone=bone
    o.empty_display_type="ARROWS"
    o.empty_display_size=.065
    bpy.context.view_layer.update()
    o.matrix_world=Matrix.Translation(Vector(point))
    return o

def wing_or_leg(s,a,b,near,far,widths,depths,color,n):
    first,joint=map(Vector,BASE_BONES[near][:2])
    tip=Vector(BASE_BONES[far][1])
    rings=[]
    weights=[]
    for i,value in enumerate(a):
        if s.lod==2 and i not in (0,len(a)//2,len(a)-1) and i%2==1: continue
        pos=first.lerp(joint,1+value) if value<0 else joint.lerp(tip,value)
        mix=max(0,min(1,.5+value*2.1))
        rings.append((*pos,widths[i],depths[i]))
        weights.append({near:1-mix,far:mix})
    s.loft(rings,n,color,weights,b)

def model(species,lod,rig,img,design=None):
    pigeon=species=="pigeon"
    high=("pigeon_high" if pigeon else "cream")
    plume=("pigeon" if pigeon else "rooster")
    detail=(24,16,10)[lod]
    rounds=(14,10,6)[lod]
    seg=(16,10,6)[lod]
    ring=(9,5,4)[lod]
    body,jersey,gear,bat,keeper=[Surface(key) for key in ("Body","Jersey","PadsHelmet","Bat","Keeper")]
    for part in (body,jersey,gear,bat,keeper): part.lod=lod
    flesh=[(0,.01,.583,.095,.09),(0,.031,.63,.18,.13),(0,.025,.746,.247,.179),
           (0,.012,.925,.28,.209),(0,.002,1.08,.271,.195),(0,-.005,1.16,.225,.157),
           (0,-.019,1.226,.142,.118),(0,-.025,1.275,.124,.11),(0,-.033,1.32,.164,.141),
           (0,-.049,1.375,.225,.188),(0,-.04,1.466,.259,.218),
           (0,-.013,1.554,.248,.206),(0,.005,1.633,.199,.161),
           (0,.006,1.69,.106,.086),(0,.006,1.709,.022,.02)]
    if not pigeon:
        for part in (body,jersey,gear,bat,keeper): part.lod=lod
    flesh=[(x,y,z+(max(0,z-1.2)*.035),a*(.97 if z>=1.27 else 1),b) for x,y,z,a,b in flesh]
    blend=[{"pelvis":1},{"pelvis":1},{"pelvis":.8,"spine":.2},{"pelvis":.25,"spine":.75},
           {"spine":.55,"chest":.45},{"chest":1},{"chest":.5,"neck":.5},{"neck":1},
           {"neck":.65,"head":.35},{"neck":.25,"head":.75}]+[{"head":1}]*5
    def plume_panels(i,j):
        phase=(j+.5)/detail
        facing=.55<phase<.95
        if i in (6,7,8) and pigeon:return ("teal" if facing else "plum")
        if i in (6,7,8,9) and not pigeon:return "gold" if j%3 else "rooster"
        return high if facing and i in (9,10) else plume
    # Keep rings hidden beneath the fitted jersey, but omit their body faces.
    body.loft(flesh[6:],detail,lambda i,j:plume_panels(i+6,j),blend[6:])
    fit=[(x,y,z,a+.009,b+.009) for x,y,z,a,b in flesh[1:7]]
    jersey.loft(fit,detail,lambda i,j:"flannel_band" if i in (0,4) else ("flannel_side" if j% (detail//4) in (0,1) else "flannel"),blend[1:7])

    # Real curved bills, eyes recessed into cheek pockets and individual wing-tip feathers.
    if design is None:
        beak_center=(0,-.257,1.421 if pigeon else 1.446)
        q=Quaternion((1,0,0),-.16)
        body.ellipsoid(beak_center,(.111 if pigeon else .102,.132 if pigeon else .151,.058),"upper_bill","head",seg,ring,q)
        body.ellipsoid((0,beak_center[1],beak_center[2]-.039),(.092,.111,.034),"lower_bill","jaw",seg,ring,q)
        body.ellipsoid((0,-.284,beak_center[2]-.022),(.088,.096,.009),"ink","jaw",rounds,6,q)
        if pigeon: body.ellipsoid((0,-.254,1.474),(.067,.057,.024),"cere","head",rounds,6)
    for side,k in SIDE.items():
        pt=Vector((k*.124,-.211,1.538 if pigeon else 1.555))
        eye_rot=Quaternion((0,0,1),k*.51)
        outward=eye_rot@Vector((0,-1,0))
        body.ellipsoid(pt,(.094,.058,.103),plume,"head",seg,ring,eye_rot)
        body.ellipsoid(pt+outward*.026,(.081,.049,.084),"white","head",seg,ring,eye_rot)
        if lod<2:
            body.ellipsoid(pt+outward*.063,(.041,.02,.051),"iris","head",rounds,8,eye_rot)
        body.ellipsoid(pt+outward*.076,(.032,.012,.041) if lod==2 else (.026,.012,.034),"black","head",rounds,7,eye_rot)
        if lod<2:
            body.ellipsoid(pt+outward*.087+Vector((-.011,0,.017)),(.012,.008,.014),"white","head",8,6,eye_rot)
        body.ellipsoid(pt+Vector((0,.001,.075)),(.082,.039,.022),plume,f"brow.{side}",rounds,7,eye_rot)
        if lod<2: body.ellipsoid((k*.118,-.162,1.367),(.084,.052,.049),high,"head",rounds,7,eye_rot)

        wing_or_leg(body,[-1,-.83,-.56,-.27,0,.27,.56,.84,1],None,f"upper_wing.{side}",f"lower_wing.{side}",
                    [.07,.105,.126,.121,.100,.091,.076,.065,.056],[.069,.091,.1,.09,.082,.076,.065,.057,.051],
                    lambda i,j: high if i>4 and j%4 in (0,1) else plume,rounds)
        jacket=BASE_BONES[f"upper_wing.{side}"][0:2]
        a,b=map(Vector,jacket)
        jersey.loft([(*a.lerp(b,t),w,d) for t,w,d in [(0,.078,.078),(.25,.113,.091),(.52,.133,.108),(.61,.123,.103)]],rounds,
                   lambda i,j:"flannel_band" if i==2 else "flannel",[{"chest":.35,f"upper_wing.{side}":.65},{f"upper_wing.{side}":1},{f"upper_wing.{side}":1},{f"upper_wing.{side}":1}],(b-a).to_track_quat("Z","Y"))
        if lod==0:
            for offset in (-.024,.023):
                body.ellipsoid((k*.434,.008+offset,.898+offset),(.046,.035,.103),high,f"lower_wing.{side}",10,7,Quaternion((0,1,0),-k*.39))
        body.ellipsoid((k*.474,-.116,.740),(.068,.060,.066),high,f"grip.{side}",seg,ring)
        for j in range(3 if lod==0 else 1):
            body.ellipsoid((k*(.437+j*.027),-.156,.733),(.022,.025,.027),"ivory",f"grip.{side}",10,6)
        body.ellipsoid((k*.453,-.145,.761),(.034,.037,.036),"slate",f"grip.{side}",rounds,7)
        wing_or_leg(body,[-1,-.65,-.3,0,.3,.65,1],None,f"upper_leg.{side}",f"lower_leg.{side}",
                    [.107,.109,.096,.088,.077,.064,.051],[.104,.096,.087,.078,.073,.064,.055],
                    lambda i,j:"navy" if j%rounds not in (0,1) else "slate",rounds)
        body.ellipsoid((k*.16,-.08,.087),(.104,.169,.073),"ink",f"foot.{side}",seg,ring)
        body.ellipsoid((k*.16,-.089,.045),(.106,.167,.025),"sole",f"foot.{side}",rounds,7)
        for j in range(2 if lod<2 else 0):
            body.tube((k*.16-.05,-.101-j*.026,.151),(k*.16+.05,-.101-j*.026,.151),.007,"ivory",f"foot.{side}",6)
        gear.ellipsoid((k*.155,-.098,.286),(.087,.061,.150),"ivory",f"lower_leg.{side}",(10,8,6)[lod],(6,5,4)[lod])
        for j in range(2 if lod==0 else 1 if lod==1 else 0):
            gear.ellipsoid((k*.155+(j-1)*.035,-.155,.287),(.015,.017,.121),"white",f"lower_leg.{side}",8,6)
        gear.tube((k*.155-.078,-.116,.348),(k*.155+.078,-.116,.348),.013,"navy",f"lower_leg.{side}")
        keeper.ellipsoid((k*.48,-.163,.737),(.102,.078,.093),"ivory",f"grip.{side}",rounds,ring)
        keeper.ellipsoid((k*.425,-.228,.733),(.043,.035,.059),"teal",f"grip.{side}",rounds,ring)
    if design is None:
        if pigeon:
            for j in range(3):
                body.ellipsoid(((j-1)*.056,.285,.783),(.05,.058,.134),"pigeon_high" if j==1 else "slate","tail",rounds,ring,Quaternion((1,0,0),-.86))
        else:
            for j in range(3 if lod<2 else 2):
                body.ellipsoid((0,-.087+j*.064,1.712+(.057 if j==1 else .007)),(.055,.065,.106),"comb_edge" if j==1 else "comb","comb",rounds,ring,Quaternion((1,0,0),-.31))
            for k in [-1,1]:
                body.ellipsoid((k*.038,-.243,1.352),(.042,.062,.074),"comb","jaw",rounds,ring)
                body.ellipsoid((k*.052,.29,.83),(.056,.075,.18),"dark_green","tail",rounds,ring,Quaternion((1,0,0),-.67))
            body.ellipsoid((0,.357,.863),(.068,.078,.21),"teal","tail",rounds,ring,Quaternion((1,0,0),-.71))

    # One-piece helmet shell around the actual head contour. Lower rings open for the eyes.
    gear.loft([(0,.031,1.595,.264,.216),(0,.035,1.642,.268,.231),(0,.036,1.696,.244,.215),
             (0,.032,1.747,.185,.166),(0,.027,1.777,.104,.108),(0,.026,1.787,.017,.018)],detail,
             lambda i,j:"navy" if i==0 else "ink",[{"head":1}]*6)
    gear.ellipsoid((0,-.189,1.61),(.239,.122,.024),"navy","head",(12,8,6)[lod],(6,5,4)[lod])
    for k in [-1,1]:
        gear.ellipsoid((k*.231,-.007,1.547),(.045,.095,.112),"ink","head",(10,8,6)[lod],(6,5,4)[lod])
        for z in ((1.407,1.357) if lod<2 else (1.357,)):
            gear.tube((k*.258,-.054,1.511),(k*.227,-.289,z),.009,"metal","head")
            gear.tube((k*.227,-.289,z),(k*.17,-.398,z-.014),.009,"metal","head")
    gear.tube((-.17,-.398,1.343),(.17,-.398,1.343),.010,"metal","head")
    # Original bat with bevel-like flattened loft, cane grip and modest blade stamp.
    x,y,z=.47,-.105,.77
    bat.loft([(x,y,z-.60,.041,.018),(x,y,z-.589,.059,.020),(x,y,z-.31,.064,.025),
              (x,y,z-.193,.052,.023),(x,y,z-.137,.028,.018),(x,y,z-.104,.020,.014)],12,"wood",[{"grip.R":1}]*6)
    bat.tube((x,y,z-.108),(x,y,z+.169),.023,"ink","grip.R",10)
    bat.tube((x,y,z+.150),(x,y,z+.177),.031,"stitch","grip.R",10)
    if lod<2: bat.ellipsoid((x,y-.024,z-.337),(.032,.004,.053),"ivory","grip.R",10,7)
    # Original geometric club mark and roster number. Flush to the jersey surface.
    if design is None:
        cx=-.083
        crest=[(cx-.024,-.202,1.119),(cx+.031,-.199,1.141),(cx+.019,-.213,1.091),(cx-.013,-.221,1.079)]
        body.add(crest,[([0,1,2,3],"ivory",[(0,0),(1,0),(1,1),(0,1)])],[{"chest":1}]*4)
        for a,b in ([(-.05,.18,1.116),(.05,.18,1.116)],[(.05,.18,1.116),(-.022,.224,.94)]):
            body.tube(a,b,.012,"white","chest",7)
    if design:
        design.meshes(body,jersey,gear,bat,keeper)
    for tag,part in [("Pilot Atlas",body),("Franchise Fabric",jersey),("Pilot Atlas",gear),("Pilot Atlas",bat),("Pilot Atlas",keeper)]:
        found=bpy.data.materials.get(tag)
        part.build(rig,found if found is not None else material(tag,img))
    def attach(name,bone,point):
        return socket(rig,name,bone,design.marker(name,point) if design else point)
    for side,k in SIDE.items():
        attach("SOCKET_GLOVE_"+side,f"grip.{side}",(.47*k,-.105,.77))
        attach("SOCKET_KEEPER_"+side,f"grip.{side}",(.488*k,-.166,.735))
        attach("SOCKET_PAD_"+side,f"lower_leg.{side}",(.156*k,-.103,.286))
    attach("SOCKET_BAT_PRIMARY","grip.R",(.47,-.105,.77))
    attach("SOCKET_BAT_SECONDARY","grip.R",(.47,-.105,.882))
    attach("MARK_BAT_FACE","grip.R",(.47,-.130,.408))
    attach("SOCKET_RELEASE","grip.R",(.472,-.178,.733))
    attach("SOCKET_HELMET","head",(0,.03,1.665))
    for side,k in SIDE.items():
        attach("MARK_SOLE_"+side,f"foot.{side}",(.16*k,-.105,.023))
    if design:
        for side,k in SIDE.items():
            attach("SOCKET_SHOE_"+side,f"foot.{side}",(.16*k,-.085,.087))
        attach("KIT_FRONT","chest",(0,-.228,1.015))
        attach("KIT_BACK","chest",(0,.236,.990))

def reset_pose(rig):
    for bone in rig.pose.bones:
        bone.matrix_basis=Matrix.Identity(4)
    bpy.context.view_layer.update()

def rotate(rig,name,x=0,y=0,z=0):
    from mathutils import Euler
    rig.pose.bones[name].rotation_quaternion=Euler((x,y,z),'XYZ').to_quaternion()

def aim(rig,name,at,point):
    bone=rig.pose.bones[name]
    start=(bone.matrix.to_quaternion()@Vector((0,1,0))).normalized()
    rotation=start.rotation_difference((point-at).normalized()) @ bone.matrix.to_quaternion()
    bone.matrix=Matrix.Translation(at) @ rotation.to_matrix().to_4x4()
    bpy.context.view_layer.update()

def chain(rig,names,target,pole):
    """Bake a two-bone triangle from world-space hand or ankle targets."""
    upper,lower,end=names
    start=rig.pose.bones[upper].head.copy()
    dest=Vector(target)
    distance=(dest-start).length
    a,b=(rig.data.bones[name].length for name in (upper,lower))
    hypo=max(abs(a-b)+.001,min(a+b-.001,distance))
    bearing=(dest-start).normalized()
    bend=Vector(pole)
    perpendicular=(bend-bearing*bearing.dot(bend)).normalized()
    projected=(hypo*hypo+a*a-b*b)/(2*hypo)
    middle=start+bearing*projected+perpendicular*math.sqrt(max(0,a*a-projected*projected))
    dest=start+bearing*hypo
    aim(rig,upper,start,middle)
    aim(rig,lower,middle,dest)
    return rig.pose.bones[end],dest

def inside(point,center,radius):
    delta=point-center
    return center+delta.normalized()*radius if delta.length>radius else point

def hands(rig,left,right,blade=None):
    # Solve the bat origin inside both reachable grip volumes. The secondary center
    # is expressed relative to the primary so both constraints share one handle axis.
    angle=Vector((0,0,-1)).rotation_difference(Vector(blade).normalized()) if blade else None
    if angle:
        primary=Vector(right)
        offset=angle@Vector((0,0,.112))
        centers=[rig.pose.bones["upper_wing.R"].head.copy(),
                 rig.pose.bones["upper_wing.L"].head.copy()-offset]
        radii=[sum(rig.data.bones[name+"."+side].length for name in ("upper_wing","lower_wing"))-.0025
               for side in ("R","L")]
        for _ in range(12):
            for center,radius in zip(centers,radii):
                primary=inside(primary,center,radius)
        right=primary
    grip,right_at=chain(rig,("upper_wing.R","lower_wing.R","grip.R"),right,(.7,.62,-.29))
    if angle:
        grip.matrix=Matrix.Translation(right_at)@(angle@rig.data.bones["grip.R"].matrix_local.to_quaternion()).to_matrix().to_4x4()
        bpy.context.view_layer.update()
        left=right_at+offset
    trailing,trailing_at=chain(rig,("upper_wing.L","lower_wing.L","grip.L"),left,(-.73,.4,-.25))
    if angle:
        # Share the handle's roll while preserving mirrored rest orientations.
        trailing.matrix=Matrix.Translation(trailing_at)@(angle@rig.data.bones["grip.L"].matrix_local.to_quaternion()).to_matrix().to_4x4()
        bpy.context.view_layer.update()

def feet(rig,l,r):
    for side,target in [('L',l),('R',r)]:
        foot,pos=chain(rig,(f"upper_leg.{side}",f"lower_leg.{side}",f"foot.{side}"),target,(SIDE[side]*.12,-1,.03))
        foot.matrix=Matrix.Translation(pos)@rig.data.bones[foot.name].matrix_local.to_quaternion().to_matrix().to_4x4()
    bpy.context.view_layer.update()

def setup(rig,hip=0,lean=0,twist=0,tilt=0,l=(-.17,-.09,.125),r=(.17,.09,.125),
          left=(-.44,-.12,.78),right=(.44,-.12,.78),blade=None):
    reset_pose(rig)
    p=rig.pose.bones["pelvis"]
    # For planted targets only, keep the hip within the two leg segments before IK.
    # Swing feet are free to lift; the root remains at the simulation-owned origin.
    for side,target in [('L',l),('R',r)]:
        if target[2]>.133: continue
        origin=rig.data.bones[f"upper_leg.{side}"].head_local
        length=sum(rig.data.bones[name+"."+side].length for name in ("upper_leg","lower_leg"))-.003
        horizontal=(origin.x-target[0])**2+(origin.y-target[1])**2
        vertical=math.sqrt(max(.01,length*length-horizontal))
        influence=max(0,min(1,(.133-target[2])/.008))
        hip-=max(0,origin.z+hip-target[2]-vertical)*influence
    p.matrix=Matrix.Translation(Vector((0,0,hip))) @ p.matrix
    rotate(rig,"spine",lean*.7,tilt,twist*.4)
    rotate(rig,"chest",lean*.3,0,twist*.6)
    rotate(rig,"head",-lean*.2,0,-twist*.35)
    rotate(rig,"tail",tilt*.3,0,twist*.45)
    bpy.context.view_layer.update()
    feet(rig,l,r)
    hands(rig,left,right,blade)

# Authored movement phrases. Each type keeps timing and irreversible cricket outcomes outside the rig.
POSES={
 "stand":{},
 "idle_up":{"hip":.014,"lean":.025},
 "stance":{"hip":-.074,"l":(-.24,-.10,.12),"r":(.19,.10,.12),"lean":.13,"twist":-.31,"right":(.075,-.32,.91),"blade":(-.24,-.46,-.8)},
 "backlift":{"hip":-.08,"l":(-.24,-.10,.12),"r":(.19,.10,.12),"lean":.1,"twist":-.44,"right":(.22,-.25,1.03),"blade":(.58,.64,.49)},
 "stride":{"hip":-.109,"l":(-.24,-.39,.125),"r":(.19,.10,.12),"lean":.16,"twist":-.28,"right":(.18,-.25,.95),"blade":(.5,.08,.64)},
 "contact":{"hip":-.121,"l":(-.24,-.39,.125),"r":(.19,.10,.12),"lean":.22,"twist":.22,"right":(.025,-.38,.972),"blade":(-.26,-.39,-.89)},
 "defence":{"hip":-.133,"l":(-.24,-.39,.125),"r":(.19,.10,.12),"lean":.26,"twist":-.08,"right":(.02,-.37,.925),"blade":(-.10,-.24,-.96)},
 "loft":{"hip":-.086,"l":(-.24,-.39,.125),"r":(.22,.10,.120),"lean":.08,"twist":.27,"right":(.065,-.39,1.0),"blade":(-.26,-.63,-.66)},
 "finish":{"hip":-.071,"lean":.04,"twist":.43,"l":(-.24,-.39,.125),"r":(.19,.10,.125),"right":(-.075,-.305,1.21),"blade":(-.58,-.19,.82)},
 "def_finish":{"hip":-.132,"lean":.24,"twist":.05,"l":(-.24,-.39,.125),"r":(.19,.10,.12),"right":(-.012,-.353,.99),"blade":(-.313,-.245,-.92)},
 "loft_finish":{"hip":-.04,"lean":.03,"twist":.43,"l":(-.24,-.39,.125),"r":(.19,.10,.12),"right":(-.12,-.29,1.31),"blade":(-.39,.01,.92)},
 "celebrate":{"hip":.025,"lean":-.08,"tilt":.16,"left":(-.51,-.18,1.46),"right":(.49,-.16,1.45)},
 "ready_ball":{"hip":-.036,"lean":.095,"right":(.27,-.36,1.01),"left":(-.24,-.34,1.04)},
 "run_l":{"hip":-.01,"lean":.22,"twist":-.21,"l":(-.17,-.31,.15),"r":(.19,.23,.26),"right":(.30,-.4,1.12),"left":(-.43,.12,.98)},
 "run_r":{"hip":-.01,"lean":.22,"twist":.21,"l":(-.19,.24,.26),"r":(.17,-.31,.15),"right":(.47,.13,.98),"left":(-.31,-.4,1.12)},
 "gather":{"hip":.022,"lean":-.105,"twist":-.34,"l":(-.19,-.22,.34),"r":(.19,.2,.125),"right":(.37,-.19,1.48),"left":(-.37,-.29,1.52)},
 "bowl_plant":{"hip":-.07,"lean":-.07,"twist":-.5,"l":(-.2,-.38,.125),"r":(.18,.26,.145),"right":(.52,.1,1.15),"left":(-.25,-.34,1.35)},
 "release":{"hip":-.074,"lean":.15,"twist":.20,"tilt":-.12,"l":(-.2,-.38,.125),"r":(.18,.19,.27),"right":(.40,-.18,1.67),"left":(-.40,-.08,.84)},
 "bowl_finish":{"hip":-.085,"lean":.29,"twist":.36,"l":(-.2,-.38,.125),"r":(.19,-.20,.22),"right":(-.04,-.34,.92),"left":(-.44,.13,1.03)},
 "appeal":{"lean":-.082,"left":(-.52,-.22,1.49),"right":(.45,-.18,1.54)},
 "walk_l":{"hip":-.016,"twist":-.076,"l":(-.17,-.225,.125),"r":(.17,.163,.20),"left":(-.42,.10,.798),"right":(.40,-.256,.827)},
 "walk_r":{"hip":-.016,"twist":.076,"l":(-.17,.163,.20),"r":(.17,-.225,.125),"left":(-.40,-.256,.827),"right":(.42,.10,.798)},
 "catch_ready":{"hip":-.09,"lean":.17,"l":(-.23,-.09,.125),"r":(.23,.06,.125),"left":(-.23,-.34,.96),"right":(.23,-.34,.96)},
 "catch":{"hip":-.04,"lean":.08,"l":(-.23,-.15,.125),"r":(.23,.06,.125),"left":(-.107,-.35,1.38),"right":(.107,-.35,1.38)},
 "call":{"hip":-.02,"right":(.34,-.37,1.116),"left":(-.414,-.116,.78)},
 "watch":{"hip":-.04,"lean":.34,"right":(.4,-.15,.78),"left":(-.4,-.15,.78)},
 "lose":{"hip":-.04,"lean":.26,"tilt":-.078,"right":(.41,-.14,.72),"left":(-.41,-.14,.72)},
 "turn":{"hip":-.06,"twist":.48,"l":(-.21,-.17,.15),"r":(.22,.07,.125)},
}
COMMON={
 "Idle":[(1,"stand"),(19,"idle_up"),(37,"stand")],
 "Walk":[(1,"walk_l"),(9,"stand"),(17,"walk_r"),(25,"stand"),(33,"walk_l")],
 "Run":[(1,"run_l"),(8,"stand"),(15,"run_r"),(22,"stand"),(29,"run_l")],
 "Turn":[(1,"stand"),(12,"turn"),(30,"stand")],
 "Catch":[(1,"catch_ready"),(12,"catch"),(19,"catch"),(34,"catch_ready")],
 "Captain stance":[(1,"stand"),(24,"idle_up"),(42,"stand")],
 "Call heads or tails":[(1,"stand"),(12,"call"),(21,"call"),(38,"stand")],
 "Watch coin":[(1,"stand"),(12,"watch"),(29,"watch"),(42,"idle_up")],
 "Win reaction":[(1,"stand"),(14,"celebrate"),(28,"celebrate"),(46,"stand")],
 "Loss reaction":[(1,"stand"),(14,"lose"),(27,"lose"),(47,"stand")],
}
PIGEON={
 "Batting stance":[(1,"stance"),(26,"stance")],
 "Backlift":[(1,"stance"),(13,"backlift"),(26,"stance")],
 "Front foot":[(1,"stance"),(11,"backlift"),(25,"stride"),(40,"stance")],
 "Cover drive":[(1,"stance"),(12,"backlift"),(21,"stride"),(28,"contact"),(42,"finish"),(62,"stance")],
 "Defensive stroke":[(1,"stance"),(12,"backlift"),(21,"stride"),(28,"defence"),(37,"def_finish"),(57,"stance")],
 "Lofted stroke":[(1,"stance"),(12,"backlift"),(21,"stride"),(28,"loft"),(44,"loft_finish"),(66,"stance")],
 "Follow through":[(1,"contact"),(20,"finish"),(39,"stance")],
 "Celebration":[(1,"stand"),(12,"celebrate"),(22,"stand"),(35,"celebrate"),(53,"stand")],
}
ROOSTER={
 "Bowling preparation":[(1,"stand"),(15,"ready_ball"),(40,"ready_ball")],
 "Run-up":[(1,"ready_ball"),(17,"run_l"),(32,"run_r"),(45,"run_l"),(56,"run_r"),(70,"gather")],
 "Gather":[(1,"run_r"),(16,"gather"),(28,"bowl_plant")],
 "Delivery stride":[(1,"gather"),(17,"bowl_plant"),(31,"release"),(53,"bowl_finish")],
 "Fast delivery":[(1,"ready_ball"),(12,"run_l"),(24,"run_r"),(38,"run_l"),(51,"gather"),(65,"bowl_plant"),(77,"release"),(89,"bowl_finish"),(106,"stand")],
 "Follow through":[(1,"release"),(15,"bowl_finish"),(34,"stand")],
 "Appeal":[(1,"stand"),(17,"appeal"),(28,"appeal"),(50,"stand")],
}

DEFAULTS={"hip":0,"lean":0,"twist":0,"tilt":0,"l":(-.17,-.09,.125),"r":(.17,.09,.125),
          "left":(-.44,-.12,.78),"right":(.44,-.12,.78)}
BATTING={"Batting stance","Backlift","Front foot","Cover drive","Defensive stroke","Lofted stroke","Follow through"}

def phrase(frames,frame):
    for (first,a),(last,b) in zip(frames,frames[1:]):
        if frame<=last:
            break
    u=(frame-first)/(last-first)
    u=u*u*(3-2*u)
    pa,pb=POSES[a],POSES[b]
    values={}
    for key,base in DEFAULTS.items():
        x,y=pa.get(key,base),pb.get(key,base)
        values[key]=tuple(Vector(x).lerp(Vector(y),u)) if isinstance(base,tuple) else x+(y-x)*u
    if "blade" in pa and "blade" in pb:
        start=Vector(pa["blade"]).normalized()
        end=Vector(pb["blade"]).normalized()
        values["blade"]=Quaternion().slerp(start.rotation_difference(end),u)@start
    return values

def gait(values,frame,last,running):
    # Root stays in place. Over the grounded interval, the foot traces a constant
    # rearward velocity equal to the proposed forward root velocity. The swing
    # interval lifts clear and uses a smooth return.
    phase=(frame-1)/(last-1)
    stride=.56 if running else .42
    for i,side in enumerate(("l","r")):
        beat=(phase+.5*i)%1
        if beat<=.5:
            y=-stride/2+2*stride*beat
            z=.125
        else:
            swing=(beat-.5)*2
            y=stride/2-stride*(swing*swing*(3-2*swing))
            z=.125+(.15 if running else .095)*math.sin(math.pi*swing)**2
        values[side]=(SIDE[side.upper()]*(.175 if running else .16),y,z)
    return values

def animate(rig,species,tracks=None,retarget=None):
    rig.animation_data_create()
    if tracks is None:
        tracks=COMMON | (PIGEON if species=="pigeon" else ROOSTER)
    animated=[b for b in rig.pose.bones if not b.name.startswith("brow.") and b.name!="jaw"]
    bpy.context.scene.render.fps=30
    bpy.context.scene.frame_start=1
    bpy.context.scene.frame_end=110
    for name,frames in tracks.items():
        act=bpy.data.actions.new(name)
        rig.animation_data.action=act
        sampled=name in BATTING or name in {"Fast delivery","Run-up","Delivery stride","Walk","Run","Turn"}
        last=frames[-1][0]
        keys=range(1,last+1) if sampled else [frame for frame,_ in frames]
        if retarget and sampled:
            keys=sorted(set(range(1,last+1,2)) | {frame for frame,_ in frames})
        previous={}
        for frame in keys:
            parameters=phrase(frames,frame) if sampled else POSES[dict(frames)[frame]]
            if name in {"Walk","Run"}:
                parameters=gait(parameters,frame,last,name=="Run")
            setup(rig,**(retarget(parameters) if retarget else parameters))
            for bone in animated:
                q=bone.rotation_quaternion.copy()
                if bone.name in previous and q.dot(previous[bone.name])<0:q.negate()
                bone.rotation_quaternion=q
                previous[bone.name]=q
                bone.keyframe_insert(data_path="location",frame=frame,group=bone.name)
                bone.keyframe_insert(data_path="rotation_quaternion",frame=frame,group=bone.name)
        act.use_fake_user=True
        rig.animation_data.action=None
        track=rig.animation_data.nla_tracks.new()
        track.name=name
        strip=track.strips.new(name,1,act)
        strip.extrapolation="NOTHING"
        track.mute=True
    reset_pose(rig)
    bpy.context.scene.frame_set(1)

def share_atlas(path,first):
    """Move the common PNG into one browser-cacheable sidecar without a decoder."""
    data=path.read_bytes()
    length=struct.unpack_from("<I",data,12)[0]
    doc=json.loads(data[20:20+length])
    raw=data[28+length:]
    index=doc["images"][0].pop("bufferView")
    doc["images"][0].pop("mimeType")
    doc["images"][0]["uri"]="pilot-atlas.png"
    atlas=doc["bufferViews"][index]
    part=raw[atlas.get("byteOffset",0):atlas.get("byteOffset",0)+atlas["byteLength"]]
    filename=OUT/"pilot-atlas.png"
    if first:
        filename.write_bytes(part)
    elif filename.read_bytes()!=part:
        raise RuntimeError("Expected the identical atlas for all six exports")
    packed=bytearray()
    for i,view in enumerate(doc["bufferViews"]):
        if i==index: continue
        while len(packed)%4: packed.append(0)
        offset=view.get("byteOffset",0)
        view["byteOffset"]=len(packed)
        packed.extend(raw[offset:offset+view["byteLength"]])
    doc["bufferViews"].pop(index)
    for ac in doc["accessors"]:
        if ac.get("bufferView",-1)>index: ac["bufferView"]-=1
    while len(packed)%4: packed.append(0)
    doc["buffers"][0]["byteLength"]=len(packed)
    enc=json.dumps(doc,separators=(",",":")).encode()
    enc+=b" "*(-len(enc)%4)
    path.write_bytes(struct.pack("<4s4I",b"glTF",2,28+len(enc)+len(packed),len(enc),0x4e4f534a)
                     +enc+struct.pack("<2I",len(packed),0x004e4942)+packed)

def export_one(species,lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    bpy.context.preferences.filepaths.save_version=0
    scene.unit_settings.system="METRIC"
    scene.unit_settings.scale_length=1.
    img=make_atlas()
    rig=armature(species,lod)
    model(species,lod,rig,img)
    animate(rig,species)
    if lod==0:
        scene["Design"] = "Option A production pilot • one meter scale • Source rig / baked pose clips"
        bpy.ops.wm.save_as_mainfile(filepath=str(HERE/f"{species}.blend"),compress=True)
    # NLA tracks export as individually named animations; restore neutral for the mesh bind.
    for track in rig.animation_data.nla_tracks: track.mute=False
    bpy.ops.export_scene.gltf(filepath=str(OUT/f"{species}-lod{lod}.glb"),
                            export_format="GLB",export_animations=True,
                            export_animation_mode="NLA_TRACKS",
                            export_force_sampling=True,export_yup=True,
                            export_materials="EXPORT",export_skins=True,
                            export_texcoords=True,export_normals=True)
    share_atlas(OUT/f"{species}-lod{lod}.glb",first=species=="pigeon" and lod==0)
    print(f"EXPORT {species} LOD{lod}",flush=True)

if __name__ == "__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    for pilot in ("pigeon","rooster"):
        for detail in range(3):
            export_one(pilot,detail)
