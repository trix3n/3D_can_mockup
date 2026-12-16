import {test,expect} from '@playwright/test';
test('sparkling share renders a separate read-only bottle viewer',async({page})=>{
 const id='12345678-1234-4234-8234-123456789abc',now=Date.now();
 const snapshot={version:4,kind:'bottle',model:'sparkling-collio',wine:'white',closure:'#af8c51',background:'gradient',studio:{key:100,width:80,fill:55,rim:45,side:'right',softness:80,density:35,background:'gradient'}, auto:false,
 design:{url:'',aspect:80/110,width:80,height:70,bottom:15,turn:0},neck:{url:'',visible:true,height:26,offset:-1,turn:15}};
 await page.route('**/api/review/'+id,route=>route.fulfill({json:{url:'/bottle-fixture.json',expiresAt:now+60000,serverNow:now}}));
 await page.route('**/bottle-fixture.json',route=>route.fulfill({json:snapshot}));
 await page.goto('/share?review='+id);
 await expect(page.getByRole('heading',{name:'Sparkling Collio'})).toBeVisible();
 await expect(page.locator('.shared-bottle canvas')).toBeVisible({timeout:30000});
 const pan=page.getByRole('button',{name:'Pan',exact:true});await pan.click();await expect(pan).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:/Upload|Create link/})).toHaveCount(0);
});
