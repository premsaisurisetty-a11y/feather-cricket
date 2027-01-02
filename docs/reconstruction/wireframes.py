"""Generate paired mobile and desktop annotated wireframes."""
from html import escape
from pathlib import Path

# Name, discrete layout, content, primary action, secondary action.
SCREENS = [
    ("Studio splash","splash","Small Potato Studios","Continue","Audio settings"),
    ("Main menu","menu","Feather Arena / Training ground","Play","Character Showcase"),
    ("Mode selection","cards","Classic · Feather Power · Online · Local","Select mode","Back"),
    ("Team selection","cards","Team crest · Kit swatch · Opponent","Confirm teams","Change kit"),
    ("Stadium selection","cards","Preview · Pitch · Weather","Confirm venue","Change time"),
    ("Match setup","menu","Format · Difficulty · Controls","Start match","Back"),
    ("Toss","action","Captains · Coin · Overs","Call heads","Call tails"),
    ("Batting","action","38/2 · 4.2 overs · Need 34 from 22","Swing","Pause"),
    ("Bowling","action","Target ring · Delivery · Release meter","Release","Pause"),
    ("Fielding","action","Ball · Runner and receiver creases","Throw","Change end"),
    ("Pause","menu","Resume · Accessibility · Exit","Resume","Settings"),
    ("Replay","action","Timeline · Camera · Speed","Play / pause","Skip"),
    ("Scorecard","table","Batters · Bowling figures · Extras","Continue","Tab"),
    ("Match result","splash","Winning side · Result · Match rewards","Play again","Scorecard"),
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
        out.append(rect(12,10,w-24,24,"#243747"))
        out.append(label(19,26,content))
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
    result=[f'<svg xmlns="http://www.w3.org/2000/svg" width="940" height="{height}" viewBox="0 0 940 {height}" role="img"><title>Feather Cricket interface screen flows</title>',
            '<style>text{font-family:system-ui,sans-serif}</style>',rect(0,0,940,height,"#17232b",0),
            label(30,42,"DESKTOP",20),label(536,42,"MOBILE LANDSCAPE",20)]
    for i, row in enumerate(SCREENS):
        y=63+i*224
        result.extend([label(30,y+21,row[0],16),f'<g transform="translate(30 {y+34})">',
                       screen(*row,470,168),'</g>',f'<g transform="translate(536 {y+55})">',
                       screen(*row,365,140),'</g>'])
    result.append('</svg>')
    (Path(__file__).parent/'assets'/'screen-flows.svg').write_text(''.join(result),encoding='utf-8')
