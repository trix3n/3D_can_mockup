import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('bottle neck artwork stays separate and the can keeps its state',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await page.getByRole('button',{name:'Hard Flash',exact:true}).click();
 const chooser=page.getByRole('group',{name:'Choose mockup type'});
 await chooser.getByRole('button',{name:'Wine bottle'}).click();
 await page.getByRole('button',{name:/Sparkling Collio/}).click();
 await expect(page.getByRole('heading',{name:'Main label',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Neck label',exact:true})).toBeVisible();
 const presets=page.getByRole('group',{name:'Wine presets'});
 await expect(presets.getByRole('button')).toHaveCount(3);
 await presets.getByRole('button',{name:'Red',exact:true}).click();
 await expect(page.getByText('Dark Antique glass',{exact:true})).toBeVisible();
 await presets.getByRole('button',{name:'Rosé',exact:true}).click();
 await expect(page.getByText('Clear glass · neutral tint',{exact:true})).toBeVisible();
 const upload=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=768;c.height=200;
  const x=c.getContext('2d')!;x.fillStyle='#182e55';x.fillRect(0,62,768,85);x.fillRect(315,26,138,145);
  x.fillStyle='#ecb537';x.fillRect(362,65,44,55);return c.toDataURL().split(',')[1];
 });
 await page.locator('.bottle-panel input[type=file]').nth(1).setInputFiles({name:'neck-proof.png',mimeType:'image/png',buffer:Buffer.from(upload,'base64')});
 await expect(page.getByRole('button',{name:/neck-proof\.png/})).toBeVisible();
 await expect(page.getByRole('button',{name:/Upload your label/})).toBeVisible();
 const height=page.getByRole('slider',{name:'Neck label height'});
 await height.press('ArrowRight');await expect(height).toHaveValue('27');
 const turn=page.getByRole('slider',{name:'Rotate neck label'});
 await turn.press('ArrowRight');await expect(turn).toHaveValue('1');
 const still=page.locator('.bottle-app').getByRole('button',{name:/Download current frame/});
 await expect(still).toBeEnabled({timeout:30000});
 async function snapshot(){
  const [dl]=await Promise.all([page.waitForEvent('download'),still.click()]);
  const bytes=await readFile((await dl.path())!);
  expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  return bytes;
 }
 const visible=await snapshot();
 await page.getByRole('button',{name:'Hide',exact:true}).click();
 await expect(height).toHaveCount(0);
 const hidden=await snapshot();
 expect(visible.equals(hidden)).toBe(false);
 await page.getByRole('button',{name:'Show uploaded label'}).click();
 await expect(height).toHaveValue('27');
 await chooser.getByRole('button',{name:'Aluminum can'}).click();
 await expect(page.getByRole('button',{name:'Hard Flash',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:'Share preview',exact:true})).toBeEnabled();
 await chooser.getByRole('button',{name:'Wine bottle'}).click();
 await expect(page.getByRole('button',{name:/neck-proof\.png/})).toBeVisible();
 await expect(height).toHaveValue('27');
 expect(errors).toEqual([]);
});
