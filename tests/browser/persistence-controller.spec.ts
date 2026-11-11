import {test,expect,type Page} from '@playwright/test';
import {createAnimation,appendAnimationStep} from '../../src/lib/play-builder-animation';
import {defaultPlayBuilderFieldSettings,encodePlayBuilderDocument,type PlayBuilderScene} from '../../src/lib/play-builder-scene';

async function ready(page:Page){
	await page.goto('/diagram/flag-football');
	await page.waitForSelector('.tutorial-launch-bouncing');
	const consent=page.getByRole('button',{name:/^Essential Cookies Only/});if(await consent.isVisible())await consent.click();
}
test('shared persistence restores an animated local draft without losing dirty state or history boundaries',async({page})=>{
	const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
	await ready(page);await page.getByRole('button',{name:'Set up default play',exact:true}).click();
	await page.getByRole('button',{name:'Animate play',exact:true}).click();await page.getByRole('button',{name:'Add animation step',exact:true}).click();
	const seconds=page.getByRole('spinbutton',{name:'Step duration seconds',exact:true});await seconds.fill('3');await seconds.press('Enter');
	await expect.poll(()=>page.evaluate(()=>{const raw=localStorage.getItem('caseplay-play-builder-draft-v1:new');return raw?JSON.parse(raw).document.p[0][3]?.transitions[0]?.duration:null;})).toBe(3);
	await page.reload();const restore=page.getByRole('dialog',{name:'Restore Unsaved Draft?',exact:true});await expect(restore).toBeVisible();
	await restore.getByRole('button',{name:'Restore Draft',exact:true}).click();await expect(restore).toHaveCount(0);
	await expect(page.getByRole('button',{name:'Save play',exact:true})).toBeEnabled();await page.getByRole('button',{name:'Animate play',exact:true}).click();
	await expect(page.locator('[data-step-id]')).toHaveCount(2);await page.keyboard.press('2');await expect(page.getByRole('spinbutton',{name:'Step duration seconds',exact:true})).toHaveValue('3.00');
	await expect(page.getByRole('button',{name:'Undo',exact:true})).toBeDisabled();
	expect(errors).toEqual([]);
});
test('shared save keeps the forbidden-update copy fallback and browser ownership tokens',async({page})=>{
	const scene:PlayBuilderScene={markers:[],paths:[],guides:[],freeStrokes:[],layerOrder:[]};
	const document=encodePlayBuilderDocument({activePlayIndex:0,plays:[{name:'Original',scene,settings:defaultPlayBuilderFieldSettings()}]});
	const response=await page.request.post('/api/play-builders',{data:{document}});expect(response.status()).toBe(201);const original=await response.json();
	await page.addInitScript(({id,token})=>{
		localStorage.setItem('caseplay-play-builder-edit-tokens-v1',JSON.stringify({[id]:token}));
		localStorage.setItem('caseplay-play-builder-settings-v1',JSON.stringify({drafts:false}));
	},{id:original.id,token:original.editToken});
	let updates=0;await page.route(`**/api/play-builders/${original.id}`,async route=>{if(route.request().method()!=='PUT')return route.continue();updates++;await route.fulfill({status:403,contentType:'application/json',body:'{}'});});
	await page.goto(`/diagram/flag-football/${original.id}`);await page.waitForSelector('.tutorial-launch-bouncing');const consent=page.getByRole('button',{name:/^Essential Cookies Only/});if(await consent.isVisible())await consent.click();
	await page.getByRole('button',{name:'Set up default play',exact:true}).click();const created=page.waitForResponse(r=>r.url().endsWith('/api/play-builders')&&r.request().method()==='POST');
	await page.getByRole('button',{name:'Save play',exact:true}).click();const copyResponse=await created;expect(copyResponse.status()).toBe(201);const copy=await copyResponse.json();
	await page.waitForURL(`**/diagram/flag-football/${copy.id}`);expect(updates).toBe(1);expect(copy.id).not.toBe(original.id);
	await expect(page.getByRole('button',{name:'Play saved',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'Animate play',exact:true})).toBeVisible();
	expect(await page.evaluate(id=>!!JSON.parse(localStorage.getItem('caseplay-play-builder-edit-tokens-v1')??'{}')[id],copy.id)).toBe(true);
});
test('shared persistence discards stale/invalid drafts and honors disabled draft preferences',async({page})=>{
	await page.addInitScript(()=>{if(window===window.top&&!sessionStorage.getItem('invalid-draft-seeded')){localStorage.setItem('caseplay-play-builder-draft-v1:new','invalid-json');sessionStorage.setItem('invalid-draft-seeded','1');}});
	await ready(page);await expect(page.getByRole('dialog',{name:'Restore Unsaved Draft?',exact:true})).toHaveCount(0);
	expect(await page.evaluate(()=>localStorage.getItem('caseplay-play-builder-draft-v1:new'))).toBeNull();
	await page.evaluate(()=>{localStorage.setItem('caseplay-play-builder-settings-v1',JSON.stringify({drafts:false}));localStorage.setItem('caseplay-play-builder-draft-v1:new','disabled-draft');});
	await page.reload();await page.waitForSelector('.tutorial-launch-bouncing');await expect(page.getByRole('dialog',{name:'Restore Unsaved Draft?',exact:true})).toHaveCount(0);
	await page.getByRole('button',{name:'Set up default play',exact:true}).click();await page.waitForTimeout(600);expect(await page.evaluate(()=>localStorage.getItem('caseplay-play-builder-draft-v1:new'))).toBeNull();
});
test('shared persistence offers discard for a valid animated draft and leaves a clean new builder',async({page})=>{
	const scene:PlayBuilderScene={markers:[{id:1,kind:'team-a',label:'Draft player',x:200,y:200}],paths:[],guides:[],freeStrokes:[],layerOrder:[{type:'marker',id:1}]};
	const document=encodePlayBuilderDocument({activePlayIndex:0,plays:[{name:'Draft',scene,animation:appendAnimationStep(createAnimation(scene)),settings:defaultPlayBuilderFieldSettings()}]});
	await page.addInitScript(document=>localStorage.setItem('caseplay-play-builder-draft-v1:new',JSON.stringify({document,updatedAt:Date.now()})),document);
	await ready(page);const dialog=page.getByRole('dialog',{name:'Restore Unsaved Draft?',exact:true});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Discard Draft',exact:true}).click();
	await expect(dialog).toHaveCount(0);await expect(page.locator('[data-layer-type="marker"]')).toHaveCount(0);await expect(page.getByRole('button',{name:'Save play',exact:true})).toBeDisabled();
	expect(await page.evaluate(()=>localStorage.getItem('caseplay-play-builder-draft-v1:new'))).toBeNull();
});
