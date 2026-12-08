// Every entry point loads from the built package and does its job.
import * as main from '../dist/index.js';
import * as rules from '../dist/rules.js';
import * as judge from '../dist/judge.js';
import * as fix from '../dist/fix.js';
import * as pack from '../dist/pack.js';
import * as profile from '../dist/profile.js';
import * as node from '../dist/node.js';
import assert from 'node:assert/strict';
for (const [n, m, k] of [['index', main, 'createChisel'], ['rules', rules, 'lint'], ['judge', judge, 'judge'], ['fix', fix, 'applyFixes'], ['pack', pack, 'verifyPack'], ['profile', profile, 'profileFindings'], ['node', node, 'fileStorage']]) assert.equal(typeof m[k], 'function', `${n} exports ${k}`);
assert.equal((await pack.verifyPack(main.DEFAULT_PACK)).ok, true, 'the bundled pack verifies');
assert.equal(main.lint('I hope this helps!').ok, false);
console.log('smoke ok');
