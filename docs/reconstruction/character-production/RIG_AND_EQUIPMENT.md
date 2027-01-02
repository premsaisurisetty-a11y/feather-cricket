# Shared skeleton, expressions and attachment

## Skeleton and transforms

Blender is metric with +Z up and −Y front. glTF exports +Y up and Babylon imports the original study orientation into the scene. Keep the sole plane at world zero, apply armature-space transforms and keep object scale at one. The standalone stage supplies actor root translation and heading. Author locomotion clips in place. Real gameplay would continue owning path, contact, release and collision. No graph from this experiment enters the live game.

| Chain | Hierarchy and responsibility |
| --- | --- |
| Core | Root → pelvis → spine → chest → neck → head. The pelvis leads body weight shift and feet compensate. Tail is under pelvis. Comb, jaw and brows are descendants of head. |
| Upper body | Chest → shoulder.L/R → upper_wing.L/R → lower_wing.L/R → grip.L/R. Shared mirrored shoulder and elbow placements, with variant grip socket offsets as needed. |
| Lower body | Pelvis → upper_leg.L/R → lower_leg.L/R → foot.L/R → toe.L/R. Knee points forward and slightly outward. Pose clips target fixed foot locations for planted beat frames. |
| LOD2 | Reparent upper wing to chest, fold weights for shoulders, brows, jaw, comb and toes into surviving parents. Keep head, each grip, each foot, leg and tail. LODs replace renderer instances only. |

The neutral rest pose has wings lowered in an A stance. Exported armature bones keep Blender local +Y along each segment with consistent rest roll. Skin rings blend at elbows, knees, neck and torso, stored as normalized GLB weights. Editable bones export as deform/marker hierarchy. The reach solver is an authoring helper, and no Blender-only IK dependency is shipped. For retargeting, map chain names, rest roll and meter scene. Retarget planted targets and sockets first, then pose root/hips, then elbows and knees. Keep neck/head length modular.

The editable scripts provide authoring reach bounds and ground targets. Suggested review limits are elbow bend 0–130°, knee 0–125°, wrist/grip ±40° lateral, neck yaw ±52°, head pitch −35° to +40° and chest axial twist ±45°. Treat them as artist review ranges. They are not automatically enforced constraints in the pilot clips. Add corrective roll and distributed tissue deformation before approving final extremes.

## Expression system

Eight expressions use a lightweight trio of brow-left, brow-right and jaw transforms on hero and nearby LODs. The clip evaluates first, then a nonaccumulating offset from each authored face orientation is applied. That adds no additional draw material or morph buffers. Distanced LOD removes those joints, using neutral face with body reactions. Brows, eyelids and gape need additional hand sculpting to improve emotion separation at face distance. [Rendered topology](assets/wireframe.png) · [Skeleton view](assets/skeleton.png)

## Marker ownership and gear

| Node name | Parent/owner | Role |
| --- | --- | --- |
| SOCKET_BAT_PRIMARY | grip.R | Handle reference, at right wing grip |
| SOCKET_BAT_SECONDARY | grip.R | Upper handle target for trailing wing, 0.112 m from primary in the prototype rest model |
| MARK_BAT_FACE | grip.R | Offset on bat blade face, a visual contact target |
| SOCKET_RELEASE | grip.R | Ball center at release, offset forward ahead of wrap grasp |
| SOCKET_HELMET | head | Helmet and grille parent anchor |
| SOCKET_GLOVE_L/R | grip.L/R | Glove seating and two-grip inspection |
| SOCKET_PAD_L/R | lower_leg.L/R | Pad shin ownership |
| SOCKET_KEEPER_L/R | grip.L/R | Optional wide catching glove |

Gear shells are hard-weighted to their assigned bones. Ball is an independent observed prop in the pitch study and samples the release socket before following its scripted path. The bat is hard-weighted to right grip. The left wing solves toward the secondary handle at authored batting poses. Field/keeper alternate gloves and pads/helmet are optional meshes. Keep pads above the footwear and grille ahead of the beak. The grille is simplified and requires clearance review for open jaw and extreme head pitch. No equipment collider or ball command has changed. [Bat grip](assets/pigeon-grip.png) · [Release](assets/bowling-release.png)
