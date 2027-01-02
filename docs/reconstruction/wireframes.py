"""Generate paired mobile and desktop annotated wireframes."""
from html import escape
from pathlib import Path

# Name, discrete layout, content, primary action, secondary action.
SCREENS = [
    ("Studio splash","splash","Small Potato Studios","Continue","Audio settings"),
    ("Main menu","menu","Feather Arena / Training ground","Play","Character Showcase"),
    ("Mode selection","cards","Classic · Feather Power · Online · Local","Select mode","Back"),
    ("Single-player teams","cards","Franchise · Opponent · Kit","Confirm teams","Change kit"),
    ("Multiplayer ready","table","Rules locked on commit · Teams pending","Ready","Leave"),
    ("Assigned teams","cards","Pigeon United vs Duck Dynamos · Assigned","Continue to toss","Leave"),
    ("Stadium selection","cards","Preview · Pitch · Weather","Confirm venue","Change time"),
    ("Match setup","menu","Format · Difficulty · Controls","Start match","Back"),
    ("Toss call","action","Caller · Pigeon United · Call before flip","Heads","Tails"),
    ("Toss result","action","Heads · United won · Winner chooses","Bat","Bowl"),
    ("Batting","action","PIG 38/2 (4.2) · Need 34 off 22 · RRR 9.27","Swing","Pause"),
    ("Bowling","action","PIG 38/2 (4.2) · In-swing · 121 km/h","Release","Field map"),
    ("Field placement","action","Plan: ring · Ball-side cover · Long-on","Confirm field","Reset"),
    ("Fielding","action","PIG 38/2 (4.2) · Ball live · Throw end","Throw","Change end"),
    ("Pause","menu","Resume · Accessibility · Exit","Resume","Settings"),
    ("Replay","action","Replay · Close run-out · Camera · Speed","Play / pause","Skip"),
    ("Scorecard","table","PIG 72/4 (8.0) · Batting · Bowling · Extras","Continue","View innings"),
    ("Match result","splash","United won by 5 runs","Play again","Scorecard"),
    ("Player of the match","splash","Arlo Kest · 42 (26) · Player of the match","Continue","Scorecard"),
    ("Career progression","table","Profile · XP · Unlocks · Goals","Next fixture","Cosmetics"),
    ("Tournament","table","Fixtures · Standings · Bracket","Play fixture","Standings"),
    ("Settings","menu","Controls · Graphics · Audio · Access","Apply","Back"),
]


def rect(x,y,w,h,fill="#263c4c",r=6):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'


def label(x,y,name,size=10,color="#ffeecb"):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}">{escape(name)}</text>'


def screen(name, layout, content, primary, secondary, w, h):
    mobile=w<400
    out=[rect(0,0,w,h,"#466450" if layout=="action" else "#233646",9)]
    if layout == "action":
        out.append(f'<path d="M{w*.47} 50h{w*.06} l{w*.17} {h-95}h-{w*.4}Z" fill="#b09367"/>')
        out.append(rect(12,10,w-24,24,"#15252e"))
        out.append(rect(12,10,4,24,"#c8ac72",2))
        out.append(label(22,26,content))
        if name=="Batting":
            out.append(rect(12,37,w-24,21,"#243947"))
            out.append(label(19,51,"Striker 18 (12) / Bowler 1–11 / Stand 22",10))
            out.append(rect(w/2-38,h-35,76,18,"#203743"))
            out.append(label(w/2-29,h-22,"TIMING: GOOD",9))
        elif name=="Field placement":
            out.append(f'<ellipse cx="{w/2}" cy="78" rx="50" ry="30" fill="none" stroke="#f0e7cc"/>')
            for dx,dy in [(-25,10),(-34,-3),(-6,17),(14,16),(35,8),(28,-12),(0,-20)]:
                out.append(f'<circle cx="{w/2+dx}" cy="{78+dy}" r="2.7" fill="#f4db94"/>')
        elif name in ("Toss call","Toss result"):
            out.append(f'<circle cx="{w/2}" cy="72" r="14" fill="#c8ac72" stroke="#f0e7cc"/>')
            out.append(label(w/2-3,76,"?" if name=="Toss call" else "H",10,"#243947"))
    if layout=="cards":
        for i in range(2 if mobile else 3):
            count=2 if mobile else 3
            cw=(w-42)/count
            out.append(rect(16+i*(cw+6),49,cw,54,"#57736c"))
        out.append(label(18,33,content))
    if layout=="menu":
        out.append(label(18,29,content))
        for k in range(3):
            out.append(rect(18,42+k*20,w*(.58 if mobile else .46),14,"#547177",4))
    if layout=="table":
        out.append(label(18,28,content))
        for k in range(3):
            out.append(rect(16,39+k*19,w-32,13,"#46606c",2))
    if layout=="splash":
        out.append(label(23,62,content,15))
    out += [
        rect(w-124,h-38,112,28,"#d9b365"),
        label(w-116,h-20,primary,10,"#252b31"),
        rect(12,h-38,99,28,"#324d5a"),
        label(19,h-20,secondary),
    ]
    return ''.join(out)

if __name__=="__main__":
    height=72+len(SCREENS)*224
    result=[f'<svg xmlns="http://www.w3.org/2000/svg" width="940" height="{height}" viewBox="0 0 940 {height}" role="img"><title>Feather Cricket professional broadcast screen flows</title>',
            '<style>text{font-family:system-ui,sans-serif}</style>',rect(0,0,940,height,"#17232b",0),
            label(30,42,"DESKTOP",20),label(536,42,"MOBILE LANDSCAPE",20)]
    for i, row in enumerate(SCREENS):
        y=63+i*224
        result.extend([label(30,y+21,row[0],16),f'<g transform="translate(30 {y+34})">',
                       screen(*row,470,168),'</g>',f'<g transform="translate(536 {y+55})">',
                       screen(*row,365,140),'</g>'])
    result.append('</svg>')
    (Path(__file__).parent/'assets'/'screen-flows.svg').write_text(''.join(result),encoding='utf-8')
