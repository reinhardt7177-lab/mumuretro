"""Forearms between the navigator's rolled cuffs and the moving gloves.

The wrist pivot is the centre of both cuffs. A rounded leather lining stays
under the articulated hand through recoil and pronation. The outer sleeve
keeps its own weights so a turn of the wrist cannot pinch the bare arm.
"""
from math import cos, sin, tau
from mathutils import Vector


# Axial distance to wrist and two radii in millimetres, then linear RGB.
# The two leather colours at the ends pick up occlusion under the folds.
_PROFILE = [
    (-119, 15, 15, (.34, .14, .09)),
    (-105, 32, 32, (.46, .215, .145)),
    (-91, 37, 34.7, (.62, .307, .204)),
    (-84, 36.7, 34.5, (.727, .409, .291)),
    (-73, 34.7, 32, (.81, .49, .346)),
    (-65, 33.2, 30.1, (.827, .501, .361)),
    (-56, 31.7, 28, (.813, .497, .357)),
    (-45, 29.4, 25.8, (.786, .471, .343)),
    (-39, 28.6, 24.9, (.698, .39, .282)),
    (-35, 28.2, 24.3, (.521, .271, .188)),
    (-34, 28.2, 24.2, (.159, .059, .035)),
    (-35.6, 29.5, 25.9, (.077, .027, .021)),
    (-36.1, 31.7, 28.7, (.207, .082, .038)),
    (-35.4, 32.3, 29.6, (.257, .128, .068)),
    (-34.2, 32.5, 30, (.183, .077, .042)),
    (-33.5, 32.2, 29.7, (.114, .051, .032)),
    (-30.9, 32, 29.4, (.133, .058, .036)),
    (-30.2, 32.2, 29.65, (.475, .232, .094)),
    (-29.5, 32.2, 29.65, (.399, .18, .069)),
    (-29, 32, 29.5, (.115, .051, .034)),
    (-23.5, 31.5, 29, (.107, .049, .032)),
    (-18, 31.1, 28.7, (.084, .035, .026)),
    (-10, 30.8, 28.5, (.072, .028, .02)),
    (-5, 29.9, 27, (.071, .026, .019)),
    (1, 27.6, 26.1, (.069, .026, .019)),
    (9, 21, 20, (.06, .02, .016)),
    (15, 14.7, 14, (.049, .017, .015)),
    (19, 4, 4, (.044, .015, .012))]


def forearms(rig, vertex_object):
    vertices, faces, colors, skin = [], [], [], []
    count = 20
    for side, sign in [('Left', 1), ('Right', -1)]:
        elbow = side+'ForeArm'
        base = rig.matrix_world @ rig.data.bones[elbow].head_local
        end = rig.matrix_world @ rig.data.bones[side+'Hand'].head_local
        assert .174 < (end-base).length < .198, 'check elbow/wrist units'
        d = (end-base).normalized()
        w = Vector((sign, 0, 0))
        u = (w - d*d.dot(w)).normalized()
        v = d.cross(u)
        start = len(vertices)
        for j, (mm, rx, ry, pigment) in enumerate(_PROFILE):
            # Broad flexor mass under the cuff, then long extensor lines.
            soft = min(1., max(0., (-mm-37.)/44.)) if j < 10 else 0.
            outer = end + .001*(d*mm + 1.15*soft*u)
            offset = len(vertices)
            for k in range(count):
                a = tau*k/count
                r = 1. + soft*(.026*cos(a*3)-.014*cos(a*2))
                cross = u*(rx*cos(a))+v*(ry*sin(a))
                vertices.append(outer + cross*(r*.001))
                light = 1.+.044*cos(a+.84) - .019*soft*sin(4*a)
                colors.append(tuple(c*light for c in pigment) + (1.,))
                skin.append({elbow: 1.})
                if j:
                    left = offset+k
                    right = offset+(k+1)%count
                    faces.append((left-count, right-count, right, left))
        faces.append(tuple(range(start+count-1, start-1, -1)))
        faces.append(tuple(range(offset, offset+count)))
    return vertex_object('MarinerForearms', vertices, faces, colors, .68, .028), skin
