const { test } = require('node:test');
const assert = require('node:assert/strict');
const Campaign = require('../campaign.js');

test('the current project and the next actionable goal follow the permanent depth record', () => {
    assert.deepEqual(Campaign.projects.map(p => p.floor), [2, 5, 10, 15]);
    for (const [depth, count, target] of [
        [0, 0, 2], [1, 0, 2], [2, 1, 5], [4, 1, 5], [5, 2, 10],
        [9, 2, 10], [10, 3, 15], [14, 3, 15], [15, 4, null], [10000, 4, null]
    ]) {
        const stage = Campaign.status(depth);
        assert.equal(stage.projects, count);
        assert.equal(stage.target, target);
        assert.equal(stage.total, Campaign.projects.length);
        assert.equal(stage.complete, count === stage.total);
        if (target) {
            assert.equal(stage.title, Campaign.projects[count].name);
            assert.ok(stage.goal.includes('floor ' + target));
        }
    }
    for (const missing of [undefined, null, NaN, '15', 2.5]) {
        assert.deepEqual(Campaign.status(missing), Campaign.status(1));
    }
});

test('each village project changes the dialogue and Rowan only appears after the rescue', () => {
    for (const id of ['guide', 'smith', 'keeper', 'rowan']) {
        const lines = new Set();
        for (const depth of [1, 2, 5, 10, 15]) {
            const dialogue = Campaign.dialogue(id, depth);
            if (id === 'rowan' && depth < 5) {
                assert.equal(dialogue, null);
                continue;
            }
            assert.ok(dialogue.name && dialogue.role && dialogue.text && dialogue.hint);
            assert.ok(!lines.has(dialogue.text));
            lines.add(dialogue.text);
        }
    }
    assert.equal(Campaign.dialogue('rowan', 5).name, Campaign.sister);
    assert.equal(Campaign.dialogue('unknown', 5), null);
});

test('journal gives each campaign floor its own beat and preserves the ending deeper down', () => {
    assert.equal(Campaign.journal(0), Campaign.intro);
    const entries = Array.from({ length: 15 }, (_, i) => Campaign.journal(i + 1));
    assert.equal(new Set(entries).size, 15);
    assert.ok(entries.every(text => text && text.length <= 140));
    assert.equal(Campaign.journal(16), Campaign.journal(15));
});

test('the dry well leads to the family story without giving away the crossing on the opening floors',()=>{
    assert.match(Campaign.intro,/well ran dry/);
    assert.match(Campaign.intro,/Waygate.*floor 1.*pump/);
    assert.match(Campaign.dialogue('guide',1).hint,/chest.*guardian.*floor 2/i);
    const opening=Array.from({length:5},(_,i)=>Campaign.journal(i+1)).join(' ');
    assert.match(opening,/Rowan/);
    assert.match(opening,/quilt/);
    assert.doesNotMatch(opening,/Ascension|ancestors/);
    assert.match(Campaign.journal(10),/chose Ascension/);
    assert.match(Campaign.journal(11),/Those who stayed.*family name/);
    assert.match(Campaign.journal(14),/ancestors/);
    assert.ok(Campaign.journal(15).endsWith('would you go?'));
});
