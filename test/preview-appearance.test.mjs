import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {previewHeader,previewFooter,previewAppearanceCSS,previewAppearanceScript} from '../scripts/preview-appearance.mjs';
function fixture(value,blocked=false){
 const choice={value:'',handlers:{},addEventListener(e,fn){this.handlers[e]=fn}},root={dataset:{}},writes=[];
 vm.runInNewContext(previewAppearanceScript,{document:{documentElement:root,getElementById:id=>id==='preview-theme'?choice:null},localStorage:{getItem:k=>{assert.equal(k,'psr-preview-theme');if(blocked)throw Error('blocked');return value},setItem:(k,v)=>{if(blocked)throw Error('blocked');writes.push([k,v])}},fetch:()=>{throw Error('network')}});
 return {choice,root,writes,change(v){choice.value=v;choice.handlers.change()}};
}
test('theme supports system, light and dark with preference-only storage',()=>{const f=fixture('dark');assert.equal(f.root.dataset.theme,'dark');f.change('light');assert.equal(f.root.dataset.theme,'light');f.change('auto');assert.equal(f.root.dataset.theme,'auto');assert.deepEqual(f.writes,[['psr-preview-theme','light'],['psr-preview-theme','auto']])});
test('invalid or blocked storage cannot break appearance',()=>{const f=fixture('invalid');assert.equal(f.root.dataset.theme,'auto');f.change('bad');assert.equal(f.choice.value,'auto');const b=fixture(null,true);assert.equal(b.root.dataset.theme,'auto');b.change('dark');assert.equal(b.root.dataset.theme,'dark')});
test('local presentation includes skip link, theme control, top link and responsive reduced-motion styles',()=>{assert.match(previewHeader,/href="#preview-main"/);assert.match(previewHeader,/id="preview-theme"/);assert.match(previewFooter,/href="#preview-top"/);assert.match(previewAppearanceCSS,/min-height:44px/);assert.match(previewAppearanceCSS,/prefers-reduced-motion/);assert.match(previewAppearanceCSS,/max-width:420px/);assert.doesNotMatch(previewAppearanceCSS,/@import|url\(/);assert.doesNotMatch(previewAppearanceScript,/fetch\(|XMLHttpRequest/)});
