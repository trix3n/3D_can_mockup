import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('presets, independent controls, PNG and WebM work in the Studio',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Hard Flash',exact:true}).click();
 const softness=page.getByRole('slider',{name:'Shadow softness'});
 const width=page.getByRole('slider',{name:'Highlight width'});
 await expect(softness).toHaveValue('5');
 await expect(width).toHaveValue('12');
 const still=page.getByRole('button',{name:'Download current frame'});
 await expect(still).toBeEnabled({timeout:30000});
 const save=async()=>{
  const [download]=await Promise.all([page.waitForEvent('download'),still.click()]);
  const bytes=await readFile((await download.path())!);
  expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  return bytes;
 };
 await page.getByRole('slider',{name:'Shadow density'}).focus();
 await page.keyboard.press('Home');
 await page.waitForTimeout(350);
 const none=await save();
 await page.getByRole('slider',{name:'Shadow density'}).focus();
 await page.keyboard.press('End');
 await page.waitForTimeout(350);
 const solid=await save();
 expect(none.equals(solid)).toBe(false);
 await expect(width).toHaveValue('12');
 await expect(softness).toHaveValue('5');
 await page.getByLabel('Duration').selectOption('4');
 await page.getByLabel('Quality').selectOption('720');
 await page.getByRole('button',{name:'Record video',exact:true}).click();
 const link=page.getByRole('link',{name:'Download WebM'});
 await expect(link).toBeVisible({timeout:30000});
 const result=await page.locator('video').evaluate(async(e)=>{
  const blob=await fetch((e as HTMLVideoElement).src).then(r=>r.blob());
  return {size:blob.size,magic:Array.from(new Uint8Array(await blob.slice(0,4).arrayBuffer()))};
 });
 expect(result.magic).toEqual([26,69,223,163]);
 expect(result.size).toBeGreaterThan(10000);
});
