"""Read complete, feet-centred poses from an estudio strip."""
import json
from pathlib import Path
from PIL import Image


def load_frames(sheet_path, meta_path):
    sheet = Image.open(sheet_path).convert('RGBA')
    meta = json.loads(Path(meta_path).read_text())
    w, h = meta['frame']['w'], meta['frame']['h']
    if sheet.size != (4 * w, h) or len(meta['frames']) != 4:
        raise ValueError(f'{sheet_path}: expected four horizontal cells')
    poses = []
    for i, frame in enumerate(meta['frames']):
        cell = sheet.crop((i * w, 0, (i + 1) * w, h))
        # Feet are centred, so the left margin varies with the pose.
        bounds = cell.getchannel('A').getbbox()
        if frame['clipped'] or not bounds:
            raise ValueError(f'{sheet_path}: clipped or empty pose {i}')
        pose = cell.crop(bounds)
        if pose.size != (frame['w'], frame['h']):
            raise ValueError(f'{sheet_path}: incorrect bounds for pose {i}')
        poses.append(pose)
    return poses
