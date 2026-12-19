from pathlib import Path
import re,base64
p=Path
t=p('package/build/three.module.min.js').read_text()
a = t.rindex('export{')
exp = t[a+7:t.index('}',a)]
lib='const THREE=(()=>{\n/*'+p('package/LICENSE').read_text()+'*/\n'+t[:a]+'return {'+','.join(':'.join(v.split(' as ')[::-1]) for v in exp.split(','))+'}})();'
html=p('screen.html').read_text()
js=';'.join(p(f+'.js').read_text() for f in ['linkage','air','physics','balance','visual','assembly','geometry','drop','block','race','app','editor','panel','drag'])
js=js.replace('/*META*/' ,p('meta.json').read_text()).replace('/*BIN*/',base64.b64encode(p('model.z').read_bytes()).decode())
p('Epic-Block.html').write_text(html.replace('/*THREE*/',lib).replace('/*FILM*/',js))
