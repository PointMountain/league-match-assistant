import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { buildKnowledgeBase, filterAndRankComps, assetUrl, analyzeRunes, classifyPairSource,
  findAlternativeComps, formatNum, formatDelta, formatPct, craftFromTwoComponents } from '../src/engine.js'
import { specialRows, searchItems, searchUnits, readRoute, href, runeOptions, isCode, sourceText, findItemUses } from '../src/model.js'
const read = key => JSON.parse(readFileSync(new URL('../public/data/' + key + '.json', import.meta.url)))
const guides = read('guides')
const reference = read('reference')
const kb = buildKnowledgeBase(guides,reference)
const ready = filterAndRankComps(kb,{})
const find = filters => filterAndRankComps(kb, filters)
const pairs = candidates => analyzeRunes(kb,{candidates}).pairs
test('阵容默认顺序、前七条标注及主键',()=>{
  assert.deepEqual(ready.map(x=>x.comp.row),guides.comps.filter(c=>c.status==='ready').map(c=>c.row))
  assert.equal(ready.length,49)
  assert.ok(ready.slice(0,7).every(x=>x.comp.tierUncertain))
  assert.ok(ready.every(x=>isCode(x.comp.code)&&x.comp.builds.length&&x.comp.stages.length&&x.comp.image))
  assert.ok(kb.units.every(u=>!u.compRows.has(35)&&!u.compRows.has(62)))
  assert.equal(filterAndRankComps(kb,{favoritesOnly:true},new Set([8,35,62])).length,1)
})
test('直接访问、中文、加号、斜杠及重复参数往返',()=>{
  const route=readRoute(href('runes','阿卡丽·K/DA',{chosen:['投资++','知识下载 II'],options:['D个痛快！'],target:8}))
  assert.deepEqual(route.chosen,['投资++','知识下载 II'])
  assert.equal(route.id,'阿卡丽·K/DA')
  assert.equal(readRoute('#/broken/%zz').id,'')
  assert.equal(readRoute('#/comps/8?strict=1').strict,true)
})
test('仅本地图片、依据不展示外链、拒绝非法阵容码',()=>{
  for (const x of ['javascript:alert(1)','//example.test/a.png','data/../a.png','https://t.invalid/x.png','data/test.html']) {
    assert.equal(assetUrl(x),'')
  }
  assert.ok(assetUrl('data/reference/augments/DA_AllThatShimmers+.webp'))
  assert.equal(sourceText('https://example.test/'),'')
  assert.equal(sourceText(reference.pairs[0].source),reference.pairs[0].source)
  assert.ok(!isCode('TFTSet19')&&!isCode(ready[0].comp.code+' '))
})
test('只保留发布字段，核对阶段、配装、符文与特殊装备', () => {
  for (const meta of [guides.meta, reference.meta]) {
    for (const key of ['source','sheets','author','scopeAuthor','tab','title']) assert.ok(!(key in meta))
    assert.ok(meta.version.includes('19.1C') && meta.date)
  }
  for (const c of guides.comps) {
    for (const key of ['source','url','tierRow']) assert.ok(!(key in c))
  }
  assert.equal(ready.flatMap(({comp}) => comp.stages).length, 261)
  assert.equal(ready.flatMap(({comp}) => comp.builds).length, 224)
  for (const [key,count] of Object.entries({runes:347, artifacts:24, emblems:21, radiants:11, charts:5, units:94, items:171, pairs:60, traits:50})) {
    assert.equal(reference[key].length,count)
  }
  assert.match(reference.meta.runeMethod,/DataTFT/)
  assert.match(guides.meta.lineup,/未在游戏客户端验证/)
  assert.match(guides.comps.find(c=>c.row===21).note,/2至3经济.*3经济/)
  assert.deepEqual(readRoute('#/sources/21?target=8'),readRoute('#/comps'))
})
test('开局词、别名、配方、羁绊和符文组合',()=>{
  const match=find({units:['VN'],items:['反曲之弓','无用大棒'],traits:['主宰'],runes:['剑之工匠 II'],strict:true})
  assert.ok(match.some(x=>x.comp.row===8&&x.matched.some(m=>m.kind==='散件直合')))
  const query=find({query:'闭环VN男枪 羊刀',strict:true})
  assert.equal(query[0].comp.row,8)
  assert.equal(find({query:'VN 不存在的条件',strict:true}).length,0)
  assert.ok(find({query:'VN 不存在的条件'})[0].missing.length)
  assert.ok(findAlternativeComps(kb,ready[0].comp).every(x=>x.comp.row!==8&&x.comp.status==='ready'&&x.reason))
})
test('不把某一个字命中当作前置已满足',()=>{
  const partial=find({query:'合奏'}).find(x=>x.comp.row===21)
  assert.ok(partial.missingGate)
  const needed=find({specials:['海之歌纹章']}).find(x=>x.comp.row===18)
  assert.ok(needed.gateMet)
})
test('双同散件合成必须明确有两份',()=>{
  const all=craftFromTwoComponents(kb,'大剑','大剑')
  assert.ok(all.some(x=>x.name==='死亡之刃'))
  const selected=searchItems(kb,'',['暴风大剑','暴风大剑'])
  assert.ok(selected.length&&selected.every(x=>x.item.parts.every(p=>p==='暴风大剑')))
  assert.ok(find({items:['暴风大剑']}).every(x=>x.matched.every(m=>m.kind!=='散件直合')))
})
test('弈子别名、两种形态和按阵容保留优先顺序',()=>{
  assert.deepEqual(searchUnits(kb,'VN').map(x=>x.name),['薇恩'])
  assert.equal(searchUnits(kb,'阿卡丽').length,2)
  assert.ok(searchUnits(kb,'weien').some(x=>x.name==='薇恩'))
  const unit=kb.units.find(u=>u.name==='薇恩')
  assert.deepEqual(unit.orderedItems,reference.units.find(u=>u.name==='薇恩').items)
  assert.deepEqual(unit.compBuilds.find(b=>b.compRow===8).items,ready[0].comp.mainCarry.items)
  assert.ok(findItemUses(kb,'羊刀').some(u=>u.unit==='薇恩'&&u.compRow===8))
  assert.ok(kb.units.every(u=>u.refItems.every(name=>kb.resolveItem(name))))
})
test('符文异名与同名不同标点的效果分别保留',()=>{
  assert.equal(kb.resolveRune('剑之工匠II').name,'剑之工匠 II')
  assert.notEqual(kb.resolveRune('成吨的属性！').description,kb.resolveRune('成吨的属性').description)
  const names=runeOptions(kb).map(x=>x.name)
  assert.ok(reference.runes.every(r=>names.includes(r.name)))
  assert.equal(new Set(names).size,names.length)
})
test('多选去重、规则推断、重叠、冲突、同现和未知',()=>{
  const res=analyzeRunes(kb,{selected:['升级咯！'],candidates:['升级咯！','8级D干的传说','知识下载 II'],targetCompRow:8})
  assert.deepEqual(res.pairs.map(x=>x.status),['synergy','overlap','unknown'])
  assert.equal(res.evaluations[0].info.name,'8级D干的传说')
  assert.equal(res.pairs[0].sourceBadge.code,'rule')
  assert.equal(classifyPairSource('规则推断，非组合统计').code,'rule')
  const conflict=pairs(['清晰头脑','纷乱头脑'])[0]
  assert.equal(conflict.status,'conflict')
  assert.ok(conflict.sameStageOnly)
  const co=pairs(['利落保镖','飞升'])[0]
  assert.equal(co.status,'cooccur')
  assert.ok(co.sharedComps.some(c=>c.row===8))
  assert.equal(pairs(reference.runes.slice(0,12).map(r=>r.name)).length,66)
})
test('资料分数须在同一适配行，近似名称仅作待核线索',()=>{
  assert.equal(specialRows(kb,'artifacts',{comp:'贾克斯',unit:'萨勒芬妮'})[0].matches[0].score,2.39)
  assert.equal(specialRows(kb,'artifacts',{comp:'德莱文',unit:'格雷福斯',query:'巨型九头蛇'}).length,0)
  assert.ok(find({specials:['枯萎珠宝']}).find(x=>x.comp.row===9).matched[0].kind.includes('攻略'))
  assert.ok(specialRows(kb,'artifacts',{comp:'护卫贾克斯',unit:'萨勒芬妮'})[0].matches.every(m=>m.guide&&m.score===null))
  assert.equal(specialRows(kb,'emblems',{query:'编舞师纹章'})[0].matches[0].score,4.35)
})
test('光装反查只引用普通装，保留百分数、样本单位和负值',()=>{
  const rad=specialRows(kb,'radiants',{query:'羊刀',unit:'薇恩'})
  assert.equal(rad[0].ordinary,true)
  assert.equal(rad[0].name,'光明版鬼索的狂暴之刃')
  const x=kb.reference.radiants[0]
  assert.deepEqual([x.games,formatPct(x.pick),formatNum(x.avg),formatDelta(x.delta)],['5.1k','0.6%','3.95','-0.55'])
  assert.equal(formatNum(null),'–')
  assert.equal(formatPct(0),'0.0%')
})
test('分表缺失可独立降级，未知状态不会进入推荐',()=>{
  assert.equal(buildKnowledgeBase(guides,null).guides.comps.length,51)
  assert.equal(buildKnowledgeBase(null,reference).units.length,reference.units.length)
  assert.deepEqual(filterAndRankComps(buildKnowledgeBase({comps:[{name:'待查'}]},null),{}),[])
})
test('定稿覆盖开局、升本、配装和强化推荐',()=>{
  const rows=ready.map(x=>x.comp)
  assert.ok(rows.every(c=>c.start.length&&c.mainTank&&c.mainCarry&&c.augments.length))
  assert.equal(rows.flatMap(c=>c.stages).length,261)
  assert.equal(rows.flatMap(c=>c.builds).length,224)
  assert.equal(rows.flatMap(c=>c.augments).length,585)
  assert.ok(rows.flatMap(c=>c.augments).every(n=>kb.resolveRune(n)))
  assert.deepEqual(rows.filter(c=>c.tierUncertain).map(c=>c.row),[8,9,10,11,12,13,14])
  const [c21,c27,c56]=[21,27,56].map(i=>rows.find(c=>c.row===i))
  assert.equal(c21.codeUnits.length,6)
  assert.match(c21.note,/6张核心/)
  assert.equal(c27.codeUnits.length,10)
  assert.equal(c27.units.length,9)
  assert.match(c27.boardNote,/奈德丽/)
  assert.match(c56.note,/芮尔.*替换.*蔚.*泽丽/)
  assert.ok(c56.codeUnits.includes('蔚')&&c56.codeUnits.includes('泽丽')&&!c56.codeUnits.includes('芮尔'))
})
test('94 个条目保留 93 个原名与七套有条件的替换方案',()=>{
  assert.equal(kb.units.length,94)
  assert.equal(new Set(reference.units.map(u=>u.gameName)).size,93)
  const forms=searchUnits(kb,'阿卡丽')
  assert.notDeepEqual(forms[0].orderedItems,forms[1].orderedItems)
  const hero=kb.units.filter(u=>u.heroBuild)
  assert.equal(hero.length,7)
  for (const u of hero) {
    const h=u.heroBuild
    assert.equal(h.items.length,3)
    assert.equal(h.alts.length,2)
    assert.ok(kb.resolveRune(h.augment))
    assert.ok(searchUnits(kb,h.augment).some(x=>x.name===u.name))
    assert.deepEqual(u.orderedItems,reference.units.find(v=>v.name===u.name).items)
    for (const item of [...h.items,...h.alts])
      assert.ok(findItemUses(kb,item).some(r=>r.augment===h.augment&&r.unit===u.name))
  }
})
test('资料评级数量、别名、变体与同轮备选',()=>{
  const runes=runeOptions(kb)
  assert.deepEqual(['S','A',''].map(t=>runes.filter(x=>x.tier===t).length),[40,75,232])
  assert.equal(runes.reduce((sum,r)=>sum+(r.variants?.length||1),0),350)
  assert.equal(kb.resolveRune('Drop').name,'节拍')
  assert.ok(find({query:'Drop'}).some(x=>x.comp.row===9))
  assert.ok(find({runes:['Drop']}).some(x=>x.comp.row===9))
  assert.match(analyzeRunes(kb,{candidates:['盲盒']}).evaluations[0].summary,/仅首个阶段/)
  const kinds = ['联动','冲突','重叠']
  assert.deepEqual(kinds.map(k=>reference.pairs.filter(p=>p.kind===k).length),[43,11,6])
  assert.ok(reference.pairs.every(p=>classifyPairSource(p.source).code==='rule'))
  const same=reference.pairs.filter(p=>p.sameStageOnly)
  assert.equal(same.length,2)
  for (const {a,b} of same) {
    const {pairs,evaluations}=analyzeRunes(kb,{selected:[a],candidates:[b]})
    assert.ok(pairs[0].sameStageOnly&&pairs[0].status!=='synergy')
    assert.match(evaluations[0].summary,/同轮二选一/)
  }
})
test('118 处适配保留原阵容、携带者和原分，不用阵容主键补分',()=>{
  for (const [key, count] of [['artifacts',57],['emblems',61]]) {
    const expected=reference[key].flatMap(x=>x.matches.map(m=>[x.name,m.comp,m.unit,m.score]))
    const got=specialRows(kb,key,{}).flatMap(x=>x.matches.filter(m=>!m.guide).map(m=>[x.name,m.comp,m.unit,m.score]))
    assert.equal(expected.length,count)
    assert.deepEqual(got,expected)
  }
  for (const row of reference.radiants) {
    assert.deepEqual(['pick','top4','win'].map(k=>formatPct(row[k])),[row.pick+'%',row.top4+'%',row.win+'%'].map(v=>Number.parseFloat(v).toFixed(1)+'%'))
  }
})
