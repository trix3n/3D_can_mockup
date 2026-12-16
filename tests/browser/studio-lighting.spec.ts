import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('presets, independent controls, PNG works in the Studio',async({page})=>{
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
 await expect(page.getByRole('button',{name:'Record video',exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'Download WebM'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Share preview',exact:true})).toBeEnabled();
});
