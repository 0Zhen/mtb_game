const {chromium}=require('playwright');
const fs=require('fs');
async function main(){
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
let page=await b.newPage({viewport:{width:+process.env.W||1260,height:+process.env.H||910}});
page.on('console',m=>console.log(m.text().slice(-2000)));
page.on('pageerror',m=>console.log('ERROR',m));
fs.writeFileSync('qa.html',fs.readFileSync('Epic-Block.html','utf8').replace('function raceStep()', 'window.advance=n=>{paused=true;while(n-->0)raceStep()};function raceStep()'));await page.goto('file://'+__dirname+'/qa.html',{timeout:40000});await page.waitForFunction(()=>document.querySelector('#stats').children.length>0,null,{timeout:40000});
await page.click('#run')
await page.keyboard.down('ArrowUp')
await page.evaluate(()=>advance(2000))
await page.waitForTimeout(400)
console.log(await page.innerText('#tip'))
await page.keyboard.press('r')
await page.keyboard.down('ArrowUp')
await page.evaluate(()=>advance(656))
await page.waitForTimeout(450)
console.log(await page.innerText('#msg'))
await page.keyboard.press('Space')
await page.evaluate(()=>advance(185))
await page.waitForTimeout(500)
console.log(await page.innerText('#msg'))
await page.screenshot({path:'Epic-Block.png'})
await page.evaluate(()=>advance(4000))
await page.waitForTimeout(400)
console.log(await page.innerText('#tip'),await page.innerText('#records'))
}finally{await b.close()}}
main()
