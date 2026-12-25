import sys,asyncio,base64,io,os
from PIL import Image
from playwright.async_api import async_playwright
B='/Fantasy-Map-Generator/'
tag,style=sys.argv[1],sys.argv[2]; levels=eval(sys.argv[3]) # [(scale,nx,ny)]
OUT=f'../img/{tag}'; os.makedirs(OUT,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        c=await b.new_context(viewport={'width':1600,'height':900}); pg=await c.new_page()
        await pg.goto(f'http://127.0.0.1:5199/Fantasy-Map-Generator/?maplink=http://127.0.0.1:5199/Fantasy-Map-Generator/_t/{tag}.map',timeout=120000)
        for i in range(60):
            await pg.wait_for_timeout(1500)
            if await pg.evaluate("()=>document.querySelectorAll('#burgIcons use').length")>5: break
        await pg.wait_for_timeout(1500)
        if style!='own':
            await pg.evaluate("async([B,st])=>{await (await import(B+'controllers/style/style-preset.ts')).StylePreset.change(st)}",[B,style]); await pg.wait_for_timeout(2000)
        await pg.evaluate("""async([B,tag])=>{const L=(await import(B+'renderers/layers.ts')).Layers;L.hide('markers','labels','burgIcons','vignette','scaleBar','grid');window.__E=(await import(B+'services/io/export.ts')).ExportMap;
          const s=document.querySelector('[id="searoutes"],[data-group="searoutes"]');window.__s=s&&s.outerHTML.slice(0,300);
          if(s&&tag==='reach'){for(const [k,v] of Object.entries({stroke:'#4a2f22','stroke-width':2.2,'stroke-dasharray':'7 3',opacity:1,filter:'none',mask:'none'})){s.setAttribute(k,v)}}
          if(s&&tag==='world')s.setAttribute('opacity',0)}""",[B,tag])
        print(await pg.evaluate("()=>window.__s"))
        for sc,nx,ny in levels:
            w,h=1600/nx,900/ny
            for i in range(nx):
                for j in range(ny):
                    u=await pg.evaluate("async r=>await __E.getRegionImage({x0:r[0],y0:r[1],x1:r[2],y1:r[3],width:r[4],height:r[5]},1,'image/png')",[i*w,j*h,(i+1)*w,(j+1)*h,round(w*sc),round(h*sc)])
                    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); im.save(f'{OUT}/{sc}_{i}_{j}.webp',quality=82,method=4)
            print(tag,sc,'done',flush=True)
        await b.close()
asyncio.run(main())
