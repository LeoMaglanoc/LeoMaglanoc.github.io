"""Build the shared one-arm MJCF and its small-displacement IK contract."""
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

import mujoco as mj
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

PROJECT = Path(__file__).resolve().parents[1]
SOURCE = PROJECT.parent / "yam-sandbox"
SCENE = PROJECT / "scene" / "insertion.xml"
ORIGIN = np.array([-.22, -.22, .759])
HOME = np.array([0, 1.047, 1.047, 0, 0, 0])
ARM = [f"left_joint{i}" for i in range(1, 7)]


def build():
    root = ET.parse(SOURCE / "scene/bimanual_scene.xml").getroot()
    root.set("model", "yam_insertion")
    root.find("compiler").set("meshdir", "assets")
    world = root.find("worldbody")
    for element in list(world):
        if element.tag in {"body", "geom"} and element.get("name") not in {"left_arm", "tabletop", "floor"}:
            world.remove(element)
    for section in ("actuator", "equality"):
        parent = root.find(section)
        for element in list(parent):
            if any(value.startswith("right_") for value in element.attrib.values()):
                parent.remove(element)
    arm = world.find("body")
    for body in arm.iter("body"):
        body.set("gravcomp", "1")

    wrist = world.find(".//body[@name='left_link_6']")
    tool = ET.SubElement(wrist, "body", name="tool", gravcomp="1")
    ET.SubElement(tool, "geom", name="peg", type="cylinder", group="0",
                  pos="0 0 .1795", size=".0055 .023", mass=".015", rgba=".98 .69 .27 1",
                  contype="2", conaffinity="2", friction=".45 .005 .0001")
    ET.SubElement(tool, "site", name="peg_tip", pos="0 0 .2025", size=".001", group="4")
    ET.SubElement(tool, "site", name="peg_touch", type="box", pos="0 0 .18",
                  size=".008 .008 .026", group="4")
    ET.SubElement(ET.SubElement(root, "sensor"), "touch", name="peg_normal", site="peg_touch")

    fixture = ET.SubElement(world, "body", name="fixture", pos="-.22 -.22 .73")
    for suffix, xy, half in (
        ("east", (.02375, 0), (.01625, .04)),
        ("west", (-.02375, 0), (.01625, .04)),
        ("north", (0, .02375), (.0075, .01625)),
        ("south", (0, -.02375), (.0075, .01625)),
    ):
        ET.SubElement(fixture, "geom", name=f"wall_{suffix}", type="box",
                      pos=f"{xy[0]} {xy[1]} .0125", size=f"{half[0]} {half[1]} .0125",
                      rgba=".16 .58 .62 1", contype="2", conaffinity="2")
    ET.SubElement(fixture, "geom", name="fixture_floor", type="box", pos="0 0 .001",
                  size=".0075 .0075 .001", rgba=".075 .23 .28 1", contype="2", conaffinity="2")
    ET.indent(root)
    ET.ElementTree(root).write(SCENE, encoding="unicode")

    assets = {f"assets/{path.name}": path.read_bytes()
              for path in (SOURCE / "scene/assets").glob("*.stl")}
    model = mj.MjModel.from_xml_string(SCENE.read_text(), assets)
    data = mj.MjData(model)
    qidx = [model.joint(name).qposadr.item() for name in ARM]
    vidx = [model.joint(name).dofadr.item() for name in ARM]
    bounds = np.array([model.joint(name).range for name in ARM])
    site = model.site("peg_tip").id
    target_rotation = np.diag([1, -1, -1])

    def error(q):
        data.qpos[qidx] = q
        mj.mj_forward(model, data)
        rot = data.site_xmat[site].reshape(3, 3)
        return np.r_[data.site_xpos[site] - ORIGIN,
                     .2 * Rotation.from_matrix(target_rotation @ rot.T).as_rotvec()]

    fit = least_squares(error, HOME, bounds=tuple(bounds.T), gtol=1e-12, max_nfev=500)
    if np.linalg.norm(error(fit.x)) > 1e-6:
        raise ValueError(f"IK failed: {fit.x}, {error(fit.x)}")
    jp, jr = np.zeros((3, model.nv)), np.zeros((3, model.nv))
    mj.mj_jacSite(model, data, jp, jr, site)
    ik = np.linalg.solve(np.vstack([jp[:, vidx], jr[:, vidx]]), np.eye(6)[:, :3])
    config = dict(
        sceneSha256=hashlib.sha256(SCENE.read_bytes()).hexdigest(),
        assets=sorted(assets), arm=ARM, origin=ORIGIN.tolist(), home=fit.x.tolist(),
        ik=ik.tolist(), substeps=20, horizon=150, xyScale=.009, zTravel=.016,
        descendPerTick=.001, floor=.732, rim=.755, radialSlack=.002,
        depth=.008, dwell=5, forceScale=4., maxTilt=.025,
        standardCases={"centered": [0., 0.], "offset": [.004, -.004],
                       "edge": [-.006, .006], "outside": [.020, -.020]},
    )
    (PROJECT / "contract.json").write_text(json.dumps(config, indent=2) + "\n")


if __name__ == "__main__":
    build()
