import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersistenceController,type PersistenceState} from '../src/lib/play-builder-persistence-controller';

type Document={title:string;items:number[]};
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
function fixture(){
	let document:Document={title:'Original',items:[1]},now=100000,id=0;
	const key=(value:Document)=>JSON.stringify(value);
	const state:PersistenceState<Document>={key:key(document),savedKey:key(document),feedback:'idle',busy:false,canSave:true,autoSaveEnabled:true,ownershipReady:true,interactionActive:false,inTutorial:false,restoring:false,draftEnabled:true,draftAllowed:true,draftRestoreAllowed:true,draftHydrated:true,draftKey:'sport:builder',pendingDraft:null};
	const timers=new Map<number,{at:number;run:()=>void}>(),storage=new Map<string,string>(),writes:Document[]=[],events:string[]=[];
	let fail=false,storageBlocked=false,writer:((value:Document)=>Promise<string>)|null=null;
	const controller=createPersistenceController<Document,string>({
		read:()=>state,write:patch=>Object.assign(state,patch),snapshot:()=>document,key,
		normalize:value=>{const candidate=value as Document;if(!candidate||typeof candidate.title!=='string'||!Array.isArray(candidate.items))throw Error('Invalid');return structuredClone(candidate);},
		storage:()=>{if(storageBlocked)throw Error('Storage blocked');return {getItem:key=>storage.get(key)??null,setItem:(key,value)=>{storage.set(key,value);},removeItem:key=>{storage.delete(key);}};},
		persist:async value=>{writes.push(structuredClone(value));if(writer)return writer(value);if(fail)throw Error('Offline');return 'saved-id';},
		setSaving:value=>{state.busy=value;events.push(value?'saving':'done');},onSaving:()=>events.push('start'),onSaved:()=>{events.push('saved');},onError:error=>events.push((error as Error).message),
		applyDraft:value=>{document=structuredClone(value);state.key=key(document);},onRestored:()=>events.push('restored'),
		clock:{now:()=>now,set:(run,delay)=>{timers.set(++id,{at:now+delay,run});return id;},clear:handle=>{timers.delete(handle as number);}}
	});
	return {controller,state,storage,writes,events,timers,
		edit(title:string){document.title=title;state.key=key(document);controller.reconcileFeedback();},
		fail(){fail=true;},blockStorage(){storageBlocked=true;},writer(value:typeof writer){writer=value;},
		async advance(ms:number){const end=now+ms;await flush();for(;;){const next=[...timers].filter(([,timer])=>timer.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].run();await flush();}now=end;await flush();}
	};
}
test('save holds feedback for one second and preserves the submitted snapshot if editing continues',async()=>{
	const f=fixture();assert.equal(await f.controller.save(),false);f.edit('Submitted');const request=f.controller.save();assert.equal(f.state.busy,true);assert.equal(await f.controller.save(),false);
	f.edit('Newer edit');await f.advance(999);assert.equal(f.state.busy,true);assert.equal(f.events.includes('saved'),false);await f.advance(1);assert.equal(await request,true);
	assert.equal(f.state.feedback,'saved');assert.equal(f.controller.dirty(),true);assert.equal(JSON.parse(f.state.savedKey).title,'Submitted');assert.equal(f.writes[0].title,'Submitted');
	f.controller.reconcileFeedback();assert.equal(f.state.feedback,'idle');
});
test('autosave debounces, rechecks guards, and throttles failed attempts without preventing manual retry',async()=>{
	const f=fixture();f.fail();f.edit('First');f.controller.scheduleAutoSave();await f.advance(2000);assert.equal(f.writes.length,0);
	f.edit('Second');f.controller.scheduleAutoSave();await f.advance(2999);assert.equal(f.writes.length,0);await f.advance(1);assert.equal(f.writes.length,1);await f.advance(1000);assert.equal(f.state.feedback,'failed');
	f.controller.scheduleAutoSave();await f.advance(13999);assert.equal(f.writes.length,1);await f.advance(1);assert.equal(f.writes.length,2);await f.advance(1000);
	const retry=f.controller.save();assert.equal(f.writes.length,3);await f.advance(1000);assert.equal(await retry,false);
	f.edit('Another');f.controller.scheduleAutoSave();f.state.interactionActive=true;await f.advance(20000);assert.equal(f.writes.length,3);
});
test('autosave never writes a stale key or during blocked ownership/tutorial/restore states',async()=>{
	const f=fixture();f.edit('One');f.controller.scheduleAutoSave();f.edit('Two');await f.advance(3000);assert.equal(f.writes.length,0);
	for(const patch of [{autoSaveEnabled:false},{ownershipReady:false},{busy:true},{interactionActive:true},{inTutorial:true},{restoring:true}]){
		const prior={...f.state};Object.assign(f.state,patch);f.controller.scheduleAutoSave();await f.advance(20000);assert.equal(f.writes.length,0);Object.assign(f.state,prior);
	}
	f.state.canSave=false;assert.equal(await f.controller.save(),false);
});
test('drafts debounce, normalize before restoration, and keep restoration unsaved',async()=>{
	const f=fixture();f.edit('Draft');f.controller.scheduleDraft();await f.advance(499);assert.equal(f.storage.size,0);await f.advance(1);assert.equal(JSON.parse(f.storage.get(f.state.draftKey)!).document.title,'Draft');
	f.edit('Original');f.state.draftHydrated=false;f.controller.hydrateDraft();assert.equal(f.state.restoring,true);assert.equal(f.state.draftHydrated,false);assert.equal(f.state.pendingDraft!.document.title,'Draft');
	f.controller.restoreDraft();assert.equal(f.state.restoring,false);assert.equal(f.state.draftHydrated,true);assert.equal(f.controller.dirty(),true);assert.equal(f.events.at(-1),'restored');
	f.controller.discardDraft();assert.equal(f.storage.size,0);assert.equal(f.state.pendingDraft,null);
});
test('draft cleanup tolerates malformed/unavailable storage and respects write and restore capabilities separately',async()=>{
	const f=fixture();f.storage.set(f.state.draftKey,'broken');f.controller.hydrateDraft();assert.equal(f.state.draftHydrated,true);assert.equal(f.storage.size,0);
	f.storage.set(f.state.draftKey,JSON.stringify({document:{title:'Recovered',items:[2]},updatedAt:10}));f.state.draftAllowed=false;f.controller.hydrateDraft();assert.equal(f.state.pendingDraft!.updatedAt,10);
	f.controller.discardDraft();f.edit('No writes');f.controller.scheduleDraft();await f.advance(1000);assert.equal(f.storage.size,0);
	f.state.draftAllowed=true;f.state.draftEnabled=false;f.storage.set(f.state.draftKey,'discard');f.controller.hydrateDraft();assert.equal(f.storage.size,0);
	f.blockStorage();assert.doesNotThrow(()=>f.controller.hydrateDraft());f.state.draftEnabled=true;f.controller.scheduleDraft();await f.advance(500);assert.doesNotThrow(()=>f.controller.clearDraft());
});
test('successful saves clear local drafts while failed saves retain recoverable work',async()=>{
	const f=fixture();f.edit('Save me');f.controller.scheduleDraft();await f.advance(500);assert.equal(f.storage.size,1);
	const saved=f.controller.save();await f.advance(1000);assert.equal(await saved,true);assert.equal(f.controller.dirty(),false);assert.equal(f.storage.size,0);
	f.edit('Keep on failure');f.controller.scheduleDraft();await f.advance(500);f.fail();const failed=f.controller.save();await f.advance(1000);assert.equal(await failed,false);assert.equal(f.controller.dirty(),true);assert.equal(f.storage.size,1);
});
test('cancel/dispose stops scheduled work and releases a pending minimum display without later UI writes',async()=>{
	const f=fixture();f.edit('Pending');f.controller.scheduleDraft();f.controller.scheduleAutoSave();f.controller.cancelDraft();f.controller.cancelAutoSave();await f.advance(20000);assert.equal(f.writes.length,0);assert.equal(f.storage.size,0);
	const saving=f.controller.save();await flush();f.controller.dispose();const count=f.events.length;await f.advance(2000);assert.equal(await saving,false);assert.equal(f.events.length,count);assert.equal(f.timers.size,0);
	const g=fixture();g.edit('In flight');let resolve!:(value:string)=>void;g.writer(()=>new Promise(done=>resolve=done));const request=g.controller.save();g.controller.dispose();resolve('id');assert.equal(await request,false);assert.equal(g.events.includes('saved'),false);
});
