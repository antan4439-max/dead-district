from pathlib import Path
src=Path('index.html').read_text()
code='\n'.join(line.removeprefix('export ') for mod in ['world','camera','actions','audio','input','navigation','combat','infected','figures','art','game'] for line in Path('src/'+mod+'.js').read_text().splitlines() if not line.startswith('import '))
src=src.replace('<link rel="stylesheet" href="style.css">','<style>'+Path('style.css').read_text()+'</style>').replace('<script type="module" src="src/game.js"></script>','<script type="module">'+code+'</script>')
Path('../Dead-District-0.2.1.html').write_text('\n'.join(line for line in src.splitlines() if not line.startswith('<link rel="icon"')))
