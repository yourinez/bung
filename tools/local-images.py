#!/usr/bin/env python3
"""Make local-images.js, so that index.html can be opened straight from disk.

Opened as a file, the browser lets a page show its pictures but not draw with
them, and most scenes draw with them. This puts those pictures into a script
as text, which is allowed. The page loads it only when opened as a file.

Run it again after changing a picture:  python3 tools/local-images.py
"""
import base64, glob, json, mimetypes, os

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
mimetypes.add_type('image/webp', '.webp')
DRAWN = '''night-tall.jpg night-flakes.png paper-sheet.jpg fishw-*.webp fish-one.webp
  stall-layers.webp pair-layers.webp pastry-print.webp phone-map.jpg won-*.jpg price-*.webp
  mould.webp mould-tall.webp mould-fish.webp mould-torn.webp mould-tear.webp
  label-red.webp bench-wide-sky.webp bench-tall-sky.webp'''.split()
files = sorted({f for p in DRAWN for f in glob.glob('images/' + p)})

def data(f):
    return f"data:{mimetypes.guess_type(f)[0]};base64," + base64.b64encode(open(f, 'rb').read()).decode()

with open('local-images.js', 'w') as out:
    out.write('// Made by tools/local-images.py. Only used when index.html is opened as a file.\n(()=>{\nconst pictures=')
    json.dump({f: data(f) for f in files}, out, indent=0)
    out.write(''';
const Plain=window.Image,src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
window.Image=function(...size){
  const img=new Plain(...size);
  Object.defineProperty(img,'src',{get(){return src.get.call(this);},set(url){src.set.call(this,pictures[String(url).split('?')[0]]||url);}});
  return img;
};
window.Image.prototype=Plain.prototype;
// Masks are held to the same rule as drawing. They get a short address: with
// the whole picture written into the style sheet, every frame took 30ms.
const address=name=>{
  const [head,body]=pictures[name].split(','),raw=atob(body),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes],{type:head.slice(5,head.indexOf(';'))}));
};
const label=address('images/label-red.webp'),skies=['wide','tall'].map(n=>[n,address(`images/bench-${n}-sky.webp`)]);
const cut='linear-gradient(var(--cut,225deg),transparent calc(var(--tag-h)*var(--peel,.2)*.7071),#000 calc(var(--tag-h)*var(--peel,.2)*.7071 + .6px))';
const style=document.createElement('style');
style.textContent=`.card-face{-webkit-mask-image:url(${label}),${cut}!important;mask-image:url(${label}),${cut}!important}`
  +skies.map(([n,sky])=>`.bench-sky[style*="bench-${n}-sky"]{-webkit-mask-image:url(${sky})!important;mask-image:url(${sky})!important}`).join('');
document.head.append(style);
})();
''')
print(f'{len(files)} pictures, {os.path.getsize("local-images.js")/1e6:.1f} MB')
