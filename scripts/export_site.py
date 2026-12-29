"""Create a GitHub Pages artifact with published content only."""
from pathlib import Path
import argparse,json,shutil
ROOT=Path(__file__).resolve().parents[1]
def export(output,base=''):
    out=Path(output);out.mkdir(parents=True,exist_ok=True)
    source=ROOT/'public/content.json'
    content=json.loads((source if source.exists() else ROOT/'data/initial.json').read_text())
    for name in ('projects','courses','skills'):content[name]=[x for x in content[name] if x.get('visible',True)]
    (out/'content.json').write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n')
    static=out/'static';static.mkdir(exist_ok=True)
    for name in ['app.js','contact.js','motion.js','handwriting.js','experiments.js','style.css','experiments.css','awab-yasin.webp','favicon.svg']:
        shutil.copy2(ROOT/'app/static'/name,static/name)
    if (ROOT/'app/static/graduation').exists():
        shutil.copytree(ROOT/'app/static/graduation',static/'graduation',dirs_exist_ok=True)
    if (ROOT/'app/static/tekno').exists():
        shutil.copytree(ROOT/'app/static/tekno',static/'tekno',dirs_exist_ok=True)
    if (ROOT/'app/static/insights').exists():
        shutil.copytree(ROOT/'app/static/insights',static/'insights',dirs_exist_ok=True)
    if (ROOT/'app/static/courses').exists():
        shutil.copytree(ROOT/'app/static/courses',static/'courses',dirs_exist_ok=True)
    if any(p.get('model') for p in content['projects']):
        shutil.copytree(ROOT/'app/static/vendor',static/'vendor',dirs_exist_ok=True)
    elif (ROOT/'app/static/graduation').exists():
        source=ROOT/'app/static/vendor/three';target=static/'vendor/three'
        for name in ('build/three.core.js','build/three.module.js','addons/controls/OrbitControls.js','addons/loaders/GLTFLoader.js','addons/utils/BufferGeometryUtils.js'):
            path=target/name;path.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(source/name,path)
    if (ROOT/'public/media').exists():shutil.copytree(ROOT/'public/media',out/'media',dirs_exist_ok=True)
    html=(ROOT/'app/templates/index.html').read_text().replace('data-base="" data-static="false"',f'data-base="{base}" data-static="true"').replace('"/static/',f'"{base}/static/').replace('href="/#',f'href="{base}/#')
    (out/'index.html').write_text(html);(out/'404.html').write_text(html);(out/'.nojekyll').touch()
    (out/'robots.txt').write_text('User-agent: *\nAllow: /\n')
    print('Static portfolio exported to',out)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',default=str(ROOT/'dist'));p.add_argument('--base',default='');a=p.parse_args();export(a.out,a.base.rstrip('/'))
