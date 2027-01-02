"""Original proportion and kit diagrams for the Phase 15.3A art pack."""
from html import escape
from pathlib import Path

ROOT = Path(__file__).parent / "assets"
# Species, franchise, existing primary/trim, plumage/mask, cranial profile,
# beak silhouette and practical equipment note.
ROSTER = [
    ("Pigeon", "Pigeon United", "2456cc", "ffffff", "607c88", "bad0ce", "plain", "soft", "Cere and iridescent neck band. Compact tail clears the pads."),
    ("Rooster", "Chicken Challengers", "ae163b", "ffc93b", "bc7637", "f6dfb2", "comb", "cone", "Comb slot and flexible wattles. Sweep tail above hip guards."),
    ("Eagle", "Eagle Titans", "161728", "ffbb32", "483226", "e9d4ae", "brow", "hook", "Heavy brow and hooked bill. High shoulder clearance for catches."),
    ("Crow", "Crow Strikers", "7435c8", "140f26", "26303d", "647388", "plain", "long", "Graphite layered neck feathers. Long straight bill needs a deep guard."),
    ("Duck", "Duck Dynamos", "ffd322", "102752", "416954", "e2d6b0", "plain", "flat", "Broad low bill and rounded cheeks. Shorter reach with normal feet."),
    ("Parrot", "Parrot Rangers", "008255", "ff8028", "4b9e55", "f2d970", "cheek", "hook", "High-contrast cheek patch and curved bill. Flexible short tail."),
    ("Owl", "Owl Guardians", "673921", "d79752", "836244", "dbbd83", "ears", "soft", "Facial disc and brow tufts. Restrict head turns inside the guard."),
    ("Peacock", "Peacock Emperors", "008187", "254bc2", "2d5f93", "72b5a0", "fan", "cone", "Crown pins and folded tail. Display fan only in safe celebrations."),
    ("Penguin", "Penguin Warriors", "f6fafc", "121827", "27313b", "eff1d9", "cheek", "cone", "Dark cap and pale face. Full elbows and fingers under tapered feathers."),
    ("Flamingo", "Flamingo Royals", "ee4b94", "ffffff", "db8496", "f2c6a7", "plain", "bend", "Curved bill and tall neck. Shorten stance without shrinking the head."),
    ("Sparrow", "Sparrow Superstars", "c58d56", "fff0c9", "8d644a", "edd0ad", "brow", "cone", "Small seed bill and cheek stripe. Share scale-corrected sprint clips."),
    ("Ostrich", "Ostrich Giants", "f26318", "252a35", "765f57", "dab798", "plain", "flat", "Long neck and legs. Preserve crease reach and check bat strike before export."),
]
# Personality, idle, celebration and species rig adapter.
DIRECTION = [
    ("Cheerful tactician", "Double head-bob", "Two-wing salute", "Short neck gimbal and cere"),
    ("Eager pace setter", "Heel rock and comb sway", "Three-step strut", "Comb sway and tail hinge"),
    ("Composed captain", "Slow shoulder flare", "Wide wing spread", "Brow and tall wing socket"),
    ("Playful strategist", "Head tilt and eye dart", "Wing-tip bow", "Long bill and cheek clearance"),
    ("Unflappable keeper", "Side-to-side waddle", "Quick foot shuffle", "Wide foot IK and flat bill"),
    ("Energetic teammate", "Cheek lift and toe tap", "Twist and wing flick", "Short neck and hooked bill"),
    ("Patient spinner", "Slow blink and tiny tilt", "Deliberate owl bow", "Eye discs and tuft controls"),
    ("Confident performer", "Tail-tip ripple", "Fan and bow between balls", "Fold/unfold fan with limits"),
    ("Determined opener", "Heel shuffle", "Small belly-slide flourish", "Short legs and tapered wings"),
    ("Elegant fielder", "Neck dip and rise", "Curved wing bow", "Longer neck spline and leg offsets"),
    ("Plucky sprinter", "Quick wing flick", "Two grounded hops", "Compact stride & small seed bill"),
    ("Friendly big hitter", "Soft neck bounce", "Long-stride salute", "Long neck / foot stride correction"),
]
PROPORTIONS = [
    (.88,1.0,0), (.93,.99,0), (1.01,1.07,3), (.9,1.04,2), (.96,.93,-3),
    (.88,1.01,1), (1.02,.95,-4), (.92,.97,3), (1.03,.93,-4),
    (.83,1.06,9), (.84,.97,-2), (.94,1.05,13),
]
BILLS = {
    "soft": "M-12 1 Q0 -10 12 1 Q10 11 1 15 Q-7 13 -12 1Z",
    "cone": "M-12 0 Q1 -5 13 2 L2 17 Q-11 12 -12 0Z",
    "hook": "M-14 0 Q6 -10 16 2 Q17 16 4 21 L4 11 Q-9 13 -14 0Z",
    "long": "M-15 0 Q-1 -6 15 -1 L26 10 3 14 Q-13 11 -15 0Z",
    "flat": "M-17 1 Q0 -6 17 1 L20 10 Q10 17 -14 12Z",
    "bend": "M-14 0 Q12 -5 18 6 L12 21 3 21 4 12 Q-8 12 -14 0Z",
}
SIDE_BILL = {
    "soft": "M32 0 Q65 -6 69 7 Q60 17 31 14Z",
    "cone": "M30 -2 Q49 -3 72 10 L36 18Z",
    "hook": "M30 -4 Q69 -13 73 7 Q74 20 59 24 L58 13 31 14Z",
    "long": "M30 -4 Q57 -4 85 6 L63 17 31 13Z",
    "flat": "M30 -1 Q59 -8 81 0 L81 13 Q59 20 33 13Z",
    "bend": "M29 -5 Q71 -10 78 8 L66 24 55 21 57 12 31 13Z",
}
CRESTS = {
    "comb": "M-25 -38 Q-30 -63 -17 -63 L-8 -51 Q-4 -79 8 -67 L15 -52 Q30 -67 34 -55 L29 -35Z",
    "ears": "M-29 -35 -44 -62 -17 -49 16 -48 43 -62 33 -35Z",
    "fan": "M-19 -41 Q-25 -61 -22 -72 Q-12 -79 -11 -69 L-8 -47 L-3 -71 Q5 -80 8 -69 L5 -46 L17 -66 Q23 -73 27 -63 L18 -44Z",
    "brow": "M-41 -23 Q-27 -50 11 -48 Q28 -49 40 -23 L12 -33 -8 -25Z",
    "cheek": "M-45 -24 Q-25 -48 6 -46 Q24 -46 43 -25 L31 -13 -29 -13Z",
    "plain": "M-35 -34 Q-23 -58 13 -46 L31 -38Z",
}

def head(feather, mask, cranial, bill, view, expression="ready"):
    profile = view == "side"
    rear = view == "rear"
    three = view == "three-quarter"
    eyes = [22] if profile else ([-17,19] if three else [-17,17])
    out = [f'<path d="{CRESTS[cranial]}" fill="{"#d45352" if cranial=="comb" else feather}"/>',
           f'<ellipse rx="{43 if profile else 47}" ry="47" fill="{feather}"/>']
    if rear:
        out += [f'<path d="M-38 12 Q0 36 38 12 L27 40 Q0 53 -25 39Z" fill="{mask}"/>',
                '<path d="M-13 29 Q1 33 15 29" fill="none"/>']
        return "".join(out)
    out.append(f'<path d="M-38 7 Q0 -13 36 7 L28 34 Q0 54 -30 33Z" fill="{mask}"/>')
    for eye in eyes:
        shift = 2 if three or profile else 0
        if expression == "joy":
            out.append(f'<path d="M{eye-9} -7q8 -14 17 0" class="detail"/>')
        else:
            eye_h = 13 if expression=="oops" else 16
            out += [f'<ellipse cx="{eye}" cy="-10" rx="12" ry="{eye_h}" fill="#fff7df"/>',
                    f'<ellipse cx="{eye+shift}" cy="-8" rx="7" ry="10" fill="#263344"/>',
                    f'<circle cx="{eye+shift-2}" cy="-12" r="2.7" fill="white" stroke="none"/>']
            tilt = -3 if expression=="focus" and eye<0 else 3 if expression=="focus" else 0
            out.append(f'<path d="M{eye-9} {-31+tilt}q8 -5 16 {4-tilt}" class="detail"/>')
    path = SIDE_BILL[bill] if profile else BILLS[bill]
    tone = "#424655" if bill == "long" else "#f1b862"
    out.append(f'<path d="{path}" transform="translate({12 if three else 0} 4)" fill="{tone}"/>')
    if expression=="oops":
        out.append('<ellipse cx="3" cy="22" rx="5" ry="7" fill="#513338"/>')
    return ''.join(out)

def figure(feather, mask, cranial, bill, kit, accent, view, body, face, neck):
    profile, rear, three = view == "side", view == "rear", view == "three-quarter"
    width = 34 if profile else 49 if three else 52
    sx = 14 if profile else 1
    face_x = 8 if profile else 4 if three else 0
    tail = (-25 if profile else 14 if three else 0)
    return f'''
      <ellipse cx="0" cy="220" rx="58" ry="7" fill="#8eaaa2" opacity=".25" stroke="none"/>
      <path d="M{tail-8} 146 q-29 15 -39 36 q32 3 52 -13 l13 -22Z" fill="{feather}"/>
      <path d="M-29 165q13 -6 25 0l-1 42h-25zM6 165q13 -6 25 0l3 42H10z" fill="#405266"/>
      <path d="M-30 198q14 -10 28 -2l4 19q-10 7 -42 3q-8 -12 10 -20zM10 198q13 -9 27 -1q17 6 13 20q-23 7 -40 1Z" fill="#263344"/>
      <path d="M-{width} 114q-15 7 -18 27l-3 19q10 11 21 -1l11 -26zM{width-9} 114q18 3 24 26l4 15q-10 15 -21 5l-12 -22z" fill="{feather}"/>
      <ellipse cx="{sx}" cy="130" rx="{width*body:.1f}" ry="50" fill="{kit}"/>
      <path d="M-{width-7} 121 Q0 137 {width-7} 119" fill="none" stroke="{accent}" stroke-width="6"/>
      <path d="M-13 93 Q0 105 14 94" fill="none" stroke="{accent}" stroke-width="5"/>
      {f'<text x="{sx}" y="153" text-anchor="middle" font-size="16" fill="{accent}" stroke="none">07</text>' if rear else ''}
      <g transform="translate({face_x} {59-neck}) scale({face*.83:.3f})">{head(feather,mask,cranial,bill,view)}</g>'''

def render(i, row):
    species, team, primary, trim, feather, mask, cranial, bill, equipment = row
    body, face, neck = PROPORTIONS[i]
    personality, idle, celebrate, rig = DIRECTION[i]
    kit,accent,feather,mask = (f'#{value}' for value in (primary,trim,feather,mask))
    views=[]
    for x,view in zip((155,400,642,876),("front","side","rear","three-quarter")):
        art=figure(feather,mask,cranial,bill,kit,accent,view,body,face,neck)
        views.append(f'<g transform="translate({x} 162)" class="drawing">{art}<text class="label" text-anchor="middle" y="254">{view.upper()}</text></g>')
    expressions=[]
    for x, expression in zip((153,295,438,581),("ready","focus","joy","oops")):
        art=head(feather,mask,cranial,bill,"front",expression)
        expressions.append(f'<g transform="translate({x} 513) scale(.73)" class="drawing">{art}<text class="label" text-anchor="middle" y="78">{expression.upper()}</text></g>')
    colors=''.join(f'<rect x="{744+j*47}" y="473" width="39" height="26" rx="8" fill="{c}"/>' for j,c in enumerate((kit,accent,feather,mask)))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1030" height="700" viewBox="0 0 1030 700" role="img">
<title>{species} cartoon concept and expressions</title>
<style>
text{{font:16px system-ui,sans-serif;fill:#223650;stroke:none}} .hero{{font:700 40px Georgia}}
.label{{font-weight:700;letter-spacing:1px}} .sub{{font-size:15px}} .drawing{{stroke:#273649;stroke-width:2.2;stroke-linejoin:round}}
.detail{{fill:none;stroke:#283749;stroke-linecap:round;stroke-width:3}}
</style>
<rect width="1030" height="700" fill="#fbf3df"/>
<rect x="26" y="24" width="978" height="106" rx="20" fill="#efe1be"/>
<text x="53" y="61" class="label">FEATHER CRICKET · ORIGINAL CARTOON CONCEPT</text>
<text x="51" y="107" class="hero">{species}</text><text x="711" y="91" class="label">{escape(team).upper()}</text>
<path d="M43 398H988" stroke="#d6c6aa"/>{''.join(views)}
<text x="50" y="451" class="label">EXPRESSION STUDIES</text>{''.join(expressions)}
<text x="744" y="451" class="label">KIT &amp; PLUMAGE</text>{colors}
<text x="744" y="524" class="sub">{3.0 if body>1 else 3.2:.1f} heads tall · rounded mass</text>
<text x="744" y="550" class="sub">{escape(personality)}</text>
<rect x="27" y="592" width="976" height="83" rx="15" fill="#efe1be"/>
<text x="51" y="622" class="sub">Gear · {escape(equipment)}</text>
<text x="51" y="652" class="sub">Idle · {escape(idle)}   |   Celebration · {escape(celebrate)}   |   Rig · {escape(rig)}</text>
</svg>
'''

if __name__ == "__main__":
    for i, row in enumerate(ROSTER):
        lines = render(i,row).splitlines()
        svg = "\n".join(line.rstrip() for line in lines) + "\n"
        (ROOT / f"{row[0].lower()}-concept.svg").write_text(svg,encoding="utf-8")
