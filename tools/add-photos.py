#!/usr/bin/env python3
"""Drop originals in photos/original/ (+ optional name.json sidecar with title, category,
description, location, date, camera, lens, exif, order). Run: python3 tools/add-photos.py
Needs: pip install pillow. Writes photos/web (2000px WebP), photos/thumb (700px) and photos/photos.json.
Originals are never modified. Only metadata you provide is published."""
import json,pathlib
from PIL import Image,ImageOps,ExifTags
R=pathlib.Path(__file__).resolve().parent.parent/'photos';out=[]
for i,f in enumerate(sorted((R/'original').glob('*'))):
    if f.suffix.lower() not in('.jpg','.jpeg','.png','.tif','.tiff','.webp'):continue
    raw=Image.open(f);ex=raw.getexif();ex={**{ExifTags.TAGS.get(k,k):v for k,v in ex.items()},**{ExifTags.TAGS.get(k,k):v for k,v in ex.get_ifd(0x8769).items()}}
    auto={}  # real EXIF only; GPS is never published
    if ex.get('Model'):auto['camera']=str(ex['Model']).strip()
    if ex.get('LensModel'):auto['lens']=str(ex['LensModel']).strip()
    if ex.get('DateTimeOriginal'):auto['date']=str(ex['DateTimeOriginal'])[:10].replace(':','-')
    im=ImageOps.exif_transpose(raw).convert('RGB');w=im.copy();w.thumbnail((2000,2000));t=im.copy();t.thumbnail((700,700))
    w.save(R/'web'/(f.stem+'.webp'),quality=82);t.save(R/'thumb'/(f.stem+'.webp'),quality=78)
    meta=json.loads((R/'original'/(f.stem+'.json')).read_text()) if (R/'original'/(f.stem+'.json')).exists() else {}
    out.append({'title':f.stem.replace('-',' ').replace('_',' ').title(),'category':'Other','order':i,**auto,**meta,
      'web':f'photos/web/{f.stem}.webp','thumb':f'photos/thumb/{f.stem}.webp','w':t.width,'h':t.height})
(R/'photos.json').write_text(json.dumps(out,indent=2));(R/'photos.js').write_text('window.PHOTOS='+json.dumps(out)+';');print(len(out),'photos written')
