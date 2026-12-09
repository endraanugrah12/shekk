import test from 'node:test';
import assert from 'node:assert/strict';
import {phapBaoCommand} from './phap-bao-command.mjs';
for(const value of ['#phapbao','phapbao','＃phapbao','  #PhapBao  ','#phapbao!','#pha\u200bpbao'])test('recognize info '+JSON.stringify(value),()=>assert.equal(phapBaoCommand(value),'phapbao'));
for(const value of ['#nangphapbao','nangphapbao','  ＃NANGPHAPBAO  ','#nangphapbao.'])test('recognize upgrade '+JSON.stringify(value),()=>assert.equal(phapBaoCommand(value),'nangphapbao'));
for(const value of ['xin chao','phapbao gioi thieu','tuluyen','#phapbao #nangphapbao'])test('ignore unrelated '+JSON.stringify(value),()=>assert.equal(phapBaoCommand(value),null));
