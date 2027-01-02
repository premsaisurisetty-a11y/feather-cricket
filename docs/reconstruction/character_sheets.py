"""Original proportion and kit diagrams for the Phase 15.3A art pack."""
from html import escape
from pathlib import Path

ROOT = Path(__file__).parent / "assets"
# Species, franchise, existing primary/trim, plumage/mask, cranial profile,
# beak silhouette, proportion policy and practical rigging note.
ROSTER = [
    ("Pigeon", "Pigeon United", "2456cc", "ffffff", "607c88", "bad0ce", "plain", "soft", "1.79 m · 7.5 heads", "Cere and iridescent neck band. Compact tail clears the pads."),
    ("Rooster", "Chicken Challengers", "ae163b", "ffc93b", "bc7637", "f6dfb2", "comb", "cone", "1.85 m · 7.5 heads", "Comb slot and flexible wattles. Sweep tail above hip guards."),
    ("Eagle", "Eagle Titans", "161728", "ffbb32", "483226", "e9d4ae", "brow", "hook", "1.92 m · 7.7 heads", "Heavy brow and hooked bill. High shoulder clearance for catches."),
    ("Crow", "Crow Strikers", "7435c8", "140f26", "26303d", "647388", "plain", "long", "1.84 m · 7.6 heads", "Graphite layered neck feathers. Long straight bill needs a deep guard."),
    ("Duck", "Duck Dynamos", "ffd322", "102752", "416954", "e2d6b0", "plain", "flat", "1.74 m · 7.2 heads", "Broad low bill and rounded cheeks. Shorter reach with normal feet."),
    ("Parrot", "Parrot Rangers", "008255", "ff8028", "4b9e55", "f2d970", "cheek", "hook", "1.78 m · 7.4 heads", "High-contrast cheek patch and curved bill. Flexible short tail."),
    ("Owl", "Owl Guardians", "673921", "d79752", "836244", "dbbd83", "ears", "soft", "1.81 m · 7.2 heads", "Facial disc and brow tufts. Restrict head turns inside the guard."),
    ("Peacock", "Peacock Emperors", "008187", "254bc2", "2d5f93", "72b5a0", "fan", "cone", "1.90 m · 7.6 heads", "Crown pins and folded tail. Display fan only in safe celebrations."),
    ("Penguin", "Penguin Warriors", "f6fafc", "121827", "27313b", "eff1d9", "cheek", "cone", "1.75 m · 7.3 heads", "Dark cap and pale face. Full elbows and fingers under tapered feathers."),
    ("Flamingo", "Flamingo Royals", "ee4b94", "ffffff", "db8496", "f2c6a7", "plain", "bend", "1.91 m · 7.7 heads", "Curved bill and tall neck. Shorten stance without shrinking the head."),
    ("Sparrow", "Sparrow Superstars", "c58d56", "fff0c9", "8d644a", "edd0ad", "brow", "cone", "1.69 m · 7.2 heads", "Small seed bill and cheek stripe. Share scale-corrected sprint clips."),
    ("Ostrich", "Ostrich Giants", "f26318", "252a35", "765f57", "dab798", "plain", "flat", "2.02 m · 7.8 heads", "Long neck and legs. Preserve crease reach and check bat strike before export."),
]

BEAK = {
    "soft": "M23 -11 Q49 -8 52 2 Q38 9 22 4Z",
    "cone": "M25 -10 L58 2 23 11Z",
    "hook": "M22 -15 Q65 -20 61 13 L50 20 49 7 23 6Z",
    "long": "M23 -11 L70 -1 30 11 21 8Z",
    "flat": "M26 -7 Q59 -12 65 -1 L64 10 21 11Z",
    "bend": "M25 -11 Q65 -11 69 3 Q72 14 52 24 L47 11 24 7Z",
}

CREST = {
    "comb": "M-26 -26 Q-20 -56 -10 -39 Q0 -62 8 -40 Q20 -54 25 -26Z",
    "ears": "M-29 -24 -36 -54 -13 -35 15 -35 36 -55 30 -22Z",
    "fan": "M-21 -34 Q-17 -61 -14 -65 L-9 -35 -1 -68 5 -34 18 -61 20 -33Z",
    "brow": "M-28 -21 Q3 -44 29 -25L21 -14 -23 -13Z",
    "cheek": "M-32 -12 Q-26 -34 11 -37 Q29 -27 29 -8Z",
    "plain": "M-30 -17 Q-17 -38 11 -38 Q31 -29 34 -14Z",
}

SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="690" viewBox="0 0 1100 690" role="img">'
STYLE = """<style>
text{font-family:system-ui,Arial,sans-serif;fill:#183c3d} .title{font:700 49px Georgia}
.overline{font-size:14px;font-weight:700;letter-spacing:2px}.body{font-size:17px}
.guides{stroke:#aebbb1;stroke-width:1;stroke-dasharray:5 6}.trim{fill:none;stroke-width:7}
.outline{stroke:#183c3d;stroke-width:2.5;stroke-linejoin:round}
</style>"""


def head(feather, mask, cranial, beak, profile, color, accent):
    crest = "#b64b3f" if cranial == "comb" else feather
    bill = "#33332b" if beak == "long" else "#d5a269"
    if profile:
        face = f'''<path d="{BEAK[beak]}" fill="{bill}" class="outline"/>
<path d="M-12 -21 Q21 -35 29 -3 Q29 20 8 25 L-15 17Z" fill="{mask}"/>
<path d="M6 -12 l17 4" stroke="#263837" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="18" cy="-6" rx="7" ry="8" fill="#f0e4c9"/><circle cx="20" cy="-6" r="4" fill="#202826"/>'''
    else:
        face = f'''<path d="M-30 -7 Q-19 -32 -4 -16 L0 -12 5 -15 Q20 -30 30 -7 L24 19 0 28 -24 19Z" fill="{mask}"/>
<ellipse cx="-15" cy="-7" rx="7" ry="8" fill="#f0e4c9"/><ellipse cx="15" cy="-7" rx="7" ry="8" fill="#f0e4c9"/>
<path d="M-20 -8h8 M12 -8h8" stroke="#203b38" stroke-width="5" stroke-linecap="round"/>
<path d="M-13 5 Q0 -4 13 5 L0 19Z" class="outline" fill="{bill}"/>'''
    return f'''<ellipse rx="32" ry="36" fill="{feather}" class="outline"/>
<path d="{CREST[cranial]}" fill="{crest}" class="outline"/>
{face}<path d="M-30 -24 Q-25 -42 9 -42 Q27 -39 32 -25 L35 -19 Q13 -25 -31 -18Z" fill="{color}" class="outline"/>
<path d="M-23 -30 Q2 -38 26 -28" stroke="{accent}" stroke-width="3" fill="none"/>'''


def figure(feather, mask, cranial, beak, color, accent, profile, tall):
    neck = 129 - tall
    torso = f'''<path d="M-46 154 Q-37 136 -17 137 L17 137 Q42 139 47 155 L36 244 Q20 277 12 292 H-13 Q-36 277 -35 243Z" fill="{color}" class="outline"/>'''
    if profile:
        torso = f'''<path d="M-27 155 Q-13 136 22 144 Q37 152 33 183 L24 217 26 250 18 286 -12 290 -22 273 -17 219 -29 193Z" fill="{color}" class="outline"/>'''
    feet = '''
<path d="M-32 486 l-8 30 -23 8 q-6 13 5 17 h48 l10 -12 -4 -44Z M10 486 l3 44 12 12 h41 q7 -10 -5 -18 l-20 -10 -5 -29Z" fill="#284044" class="outline"/>
<path d="M-60 536 h49 m39 0h35" stroke="#e1d9ba" stroke-width="4"/>'''
    legs = '''
<path d="M-40 265 Q-24 252 0 268 Q26 254 40 266 L35 360 46 500 9 514 0 384 -10 514 -46 510 -38 411 -37 369Z" fill="#365452" class="outline"/>
<path d="M-41 389 q17 -18 28 1 l-9 99 -24 -2Z M13 390 q15 -16 28 0 l6 96 -27 5Z" fill="#e4e3cc" class="outline"/>
<path d="M-32 399l-8 79 M25 401l8 77" stroke="#96a69a" stroke-width="3"/>'''
    arms = f'''<path d="M-45 154 C-59 156 -64 183 -64 217 L-74 269 -63 320 -52 320 -53 271 -44 224 -31 185Z M44 154 C58 158 65 186 63 220 L74 268 62 320 50 319 53 269 44 223 30 185Z" fill="{feather}" class="outline"/>
<path d="M-71 312 q13 -7 22 2 l-3 22 q-14 9 -23 -2Z M51 312 q12 -7 20 0 l3 22 q-12 11 -24 2Z" fill="#e6e3cd" class="outline"/>'''
    if profile:
        arms = f'''<path d="M-23 160 Q-38 158 -43 186 L-37 233 -33 268 -18 319 -6 315 -10 265 -8 222 -1 183Z" fill="{feather}" class="outline"/>
<path d="M-17 308 Q-7 307 0 314 L3 335 -10 342 -20 329Z" fill="#e6e3cd" class="outline"/>'''
    return f'''<path d="M-29 256 L-55 303 -25 298 -12 269Z" fill="{feather}" class="outline"/>
{legs}{feet}{arms}{torso}<path d="M-29 179 Q0 190 30 179" stroke="{accent}" class="trim"/>
<path d="M-13 {neck - 12} H14 L19 146 -16 146Z" fill="{feather}" class="outline"/>
<g transform="translate(0 {neck - 23})">{head(feather,mask,cranial,beak,profile,color,accent)}</g>'''


def sheet(number, data):
    name, franchise, ink, contrast, feather, mask, cranial, beak, height, note = data
    color, accent, feather, mask = ("#" + x for x in (ink, contrast, feather, mask))
    panels = []
    for centre, label, profile in ((218, "FRONT", False), (465, "PROFILE", True)):
        art = figure(feather, mask, cranial, beak, color, accent, profile, 12 if name in ("Flamingo","Ostrich") else 0)
        panels.append(f'<g transform="translate({centre} 70)">{art}</g><text x="{centre}" y="634" text-anchor="middle" class="overline">{label}</text>')
    bits = ''.join(f'<line x1="109" x2="575" y1="{y}" y2="{y}" class="guides"/>' for y in (136,209,350,461,610))
    detail = head(feather,mask,cranial,beak,True,color,accent)
    return SVG + STYLE + f'''
<title>{escape(name)} · Athletic humanoid concept sheet</title>
<rect width="1100" height="690" fill="#f1f0e6"/>
<text x="50" y="52" class="overline">FEATHER CRICKET   /   ATHLETE STUDY {number:02d}</text>
{bits}{''.join(panels)}
<path d="M616 53v584" stroke="#aebbb1"/>
<text x="661" y="121" class="title">{escape(name)}</text>
<text x="664" y="153" class="overline">{escape(franchise.upper())}</text>
<text x="662" y="185" class="body">{height}</text>
<rect x="663" y="217" width="78" height="27" rx="4" fill="{color}"/>
<rect x="747" y="217" width="78" height="27" rx="4" fill="{accent}"/>
<rect x="831" y="217" width="78" height="27" rx="4" fill="{feather}"/>
<rect x="915" y="217" width="78" height="27" rx="4" fill="{mask}"/>
<g transform="translate(753 382) scale(2.0)">{detail}</g>
<path d="M864 388 l85 -12 10 12 -2 20 -88 2 -49 -6 1 -13 Z" fill="#c99e65" class="outline"/>
<path d="M816 398h46" stroke="#2b4241" stroke-width="11" stroke-linecap="round"/>
<text x="663" y="515" class="overline">HELMET AND EQUIPMENT</text>
<foreignObject x="663" y="535" width="358" height="76"><div xmlns="http://www.w3.org/1999/xhtml" style="font:18px system-ui;color:#183c3d;line-height:1.45">{escape(note)}</div></foreignObject>
<text x="663" y="636" class="body">Small Potato Studios · Proportion concept</text>
</svg>'''


if __name__ == "__main__":
    ROOT.mkdir(exist_ok=True)
    for index, data in enumerate(ROSTER, 1):
        (ROOT / (data[0].lower() + "-concept.svg")).write_text(sheet(index, data), encoding="utf8")
