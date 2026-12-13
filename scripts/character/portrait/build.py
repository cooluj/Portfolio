"""Rebuild the portrait variant against the exact source topology and original skeleton."""

from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

from anatomy import arms
from blink import blink
from features import face
from gesture import apply_gesture
from model import Model
from pack import pack
from tailor import dress
from waves import curls

INPUTS = {
    "human-guide.glb": "fa47183f8a1660b7d43b4eb9d16be1f225fe25a5b02f0341e7bd89ef9a811dfe",
    "base.obj": "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c",
    "weights.json": "9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473",
    "rig.json": "b324ddb4b707721c19630bfadb87c3e3b38eed3b6e4590bb3cead43ea918f799",
}


def build(source: Path, output: Path):
    for name, digest in INPUTS.items():
        path = source / name
        if output.resolve() == path.resolve():
            raise ValueError("Keep the input files separate from the export")
        if sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected input {path}. See README.md for the pinned files.")

    m = Model(source / "human-guide.glb")
    face(m)
    arms(m, source)
    curls(m)
    dress(m)
    apply_gesture(m)
    blink(m)
    pack(m)
    m.save(output)

    result = Model(output)
    for i in range(len(result.g["images"])):
        result.image(i).load()
    print(output, output.stat().st_size, "bytes")
    print(sum(len(result.prim(i)[-1]) for i in range(len(result.prims))), "triangles")
    print(sha256(result.raw).hexdigest())


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    args.add_argument("source", type=Path, help="folder containing the four original inputs")
    args.add_argument("output", type=Path, help="new GLB path")
    paths = args.parse_args()
    build(paths.source, paths.output)
