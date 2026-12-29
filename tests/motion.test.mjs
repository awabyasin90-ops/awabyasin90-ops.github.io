import test from 'node:test';
import assert from 'node:assert/strict';
import {setupAssemblyScroll,transitionTheme} from '../app/static/motion.js';
import {handwriting} from '../app/static/handwriting.js';

test('assembly separates with scroll, recombines, and has a reduced-motion still',()=>{
 let observer,scroll,top=0;
 globalThis.innerHeight=800;globalThis.addEventListener=(event,cb)=>{if(event==='scroll')scroll=cb};globalThis.removeEventListener=()=>{};globalThis.requestAnimationFrame=cb=>cb();
 globalThis.IntersectionObserver=class{constructor(cb){observer=cb}observe(){}};
 const layers=Array.from({length:3},()=>({style:{}})),labels=Array.from({length:3},()=>({style:{}})),meter={style:{}},caption={};
 const root={getBoundingClientRect:()=>({top,height:1600}),querySelectorAll:s=>s==='[data-layer]'?layers:labels,querySelector:s=>s==='.assembly-progress'?meter:caption};
 setupAssemblyScroll(root);observer([{isIntersecting:true}]);top=-800;scroll();assert.equal(layers[0].style.transform,'translateY(-90px)');assert.equal(layers[2].style.transform,'translateY(90px)');top=0;scroll();assert.equal(layers[0].style.transform,'translateY(0px)');top=-800;setupAssemblyScroll(root,true);assert.equal(layers[0].style.transform,'translateY(0px)');
});
test('slower handwriting loops automatically, while Submitted plays only once',()=>{
 let frame,observer,time=0;
 globalThis.requestAnimationFrame=cb=>{frame=cb;return 1};globalThis.cancelAnimationFrame=()=>{};
 globalThis.IntersectionObserver=class{constructor(cb){observer=cb}observe(){}disconnect(){}};
 const durations=[];globalThis.document={hidden:false,createElementNS:()=>({style:{},setAttribute(){},animate(_,options){durations.push(options.duration);return {pause(){},cancel(){}}}})};
 const canvas=()=>({style:{},builds:0,append(){},replaceChildren(){this.builds++}});
 const advance=ms=>{for(let i=0;i<ms;i+=16)frame(time+=16)};
 const role=canvas();handwriting(role,['Design','Developer']);observer([{isIntersecting:true}]);advance(3200);assert.equal(role.builds,1);advance(800);assert.equal(role.builds,2);assert.ok(durations.includes(300));assert.ok(durations.includes(650));
 const submitted=canvas(),control=handwriting(submitted,['Submitted'],false,{once:true});observer([{isIntersecting:true}]);advance(16000);assert.equal(submitted.builds,1);assert.equal(submitted.style.opacity,1);control.destroy();
});

test('role handwriting starts with Innovation, then keeps De across the next three words',()=>{
 let frame,observer,time=0,removed=0;
 globalThis.requestAnimationFrame=cb=>{frame=cb;return 1};globalThis.cancelAnimationFrame=()=>{};
 globalThis.IntersectionObserver=class{constructor(cb){observer=cb}observe(){}disconnect(){}};
 const nodes=[];
 globalThis.document={hidden:false,createElementNS:()=>({style:{},setAttribute(){},remove(){removed++;nodes.splice(nodes.indexOf(this),1)},animate(){return {pause(){},cancel(){}}}})};
 const svg={style:{},rebuilds:0,append(node){nodes.push(node)},replaceChildren(){nodes.length=0;this.rebuilds++}};
 const control=handwriting(svg,['Innovation','Designer','Developer','Development'],false,{persistentPrefix:'De'});
 observer([{isIntersecting:true}]);
 for(let i=0;svg.rebuilds<2&&i<1000;i++)frame(time+=16);
 assert.equal(svg.rebuilds,2,'Designer starts with a fresh De after Innovation');
 const shared=nodes.slice(0,3),removedAtDesigner=removed;
 for(let i=0;removed===removedAtDesigner&&i<1000;i++)frame(time+=16);
 assert.ok(removed>0,'word transitions replace the suffix');
 assert.ok(shared.every(node=>nodes.includes(node)),'the De paths stay mounted for Developer');
 for(let i=0;nodes.includes(shared[0])&&i<2000;i++)frame(time+=16);
 assert.ok(shared.every(node=>!nodes.includes(node)),'Innovation starts a fresh word on the next cycle');
 assert.equal(svg.rebuilds,3);
 control.destroy();
});

test('Submitted uses the normal cadence and draws the smile afterward on each entry',()=>{
 let frame,observer,time=0,complete=0,replay=0;
 globalThis.requestAnimationFrame=cb=>{frame=cb;return 1};globalThis.cancelAnimationFrame=()=>{};
 globalThis.IntersectionObserver=class{constructor(cb){observer=cb}observe(){}disconnect(){}};
 globalThis.document={hidden:false,createElementNS:()=>({style:{},setAttribute(){},animate(){return {pause(){},cancel(){}}}})};
 const svg={style:{},append(){},replaceChildren(){}},advance=ms=>{for(let i=0;i<ms;i+=16)frame(time+=16)};
 const control=handwriting(svg,['Submitted'],false,{once:true,onComplete:()=>complete++,onReplay:()=>replay++});
 observer([{isIntersecting:true}]);advance(3600);assert.equal(complete,0);
 advance(700);assert.equal(complete,1);advance(2000);assert.equal(complete,1);
 observer([{isIntersecting:false}]);observer([{isIntersecting:true}]);assert.equal(replay,2);
 advance(4300);assert.equal(complete,2);control.destroy();
});

test('theme reveal switches once and unlocks the control',async()=>{
 let updates=0,finish;
 const classes=new Set();
 globalThis.document={documentElement:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}},startViewTransition(update){update();return {finished:new Promise(resolve=>finish=resolve)}}};
 const button={disabled:false};
 const running=transitionTheme(button,()=>updates++,false);
 assert.equal(updates,1);assert.equal(button.disabled,true);
 finish();await running;
 assert.equal(button.disabled,false);assert.equal(classes.size,0);
});

test('reduced motion changes theme without an animated transition',async()=>{
 let updates=0;
 globalThis.document={documentElement:{classList:{remove(){} }},startViewTransition(){throw Error('Animation should be skipped')}};
 const button={disabled:false};
 await transitionTheme(button,()=>updates++,true);
 assert.equal(updates,1);assert.equal(button.disabled,false);
});
