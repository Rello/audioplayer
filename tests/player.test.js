/** Run with node --test tests/player.test.js. No browser or Nextcloud required. */
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function loadPlayer() {
    const elements = {};
    const element = id => elements[id] || (elements[id] = {id, textContent: '0:00', style: {}, attributes: {}, setAttribute(k, v) { this.attributes[k] = v; }, addEventListener() {}});
    const audio = element('html5Audio');
    Object.assign(audio, {currentTime: 0, duration: NaN});
    const context = vm.createContext({
        OCA: {Audioplayer: {Backend: {setUserValue() {}}}},
        document: {getElementById: element, addEventListener() {}},
        Number, Math, String
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/player.js'), 'utf8'), context);
    return {player: context.OCA.Audioplayer.Player, audio, element};
}

function tick(player, audio, element, currentTime, duration) {
    Object.assign(audio, {currentTime, duration});
    player.initProgressBar();
    return [element('startTime').textContent, element('endTime').textContent];
}

test('time labels follow playback across the minute boundary', () => {
    const {player, audio, element} = loadPlayer();
    assert.deepEqual(tick(player, audio, element, 59.9, 225), ['0:59', '3:45']);
    assert.deepEqual(tick(player, audio, element, 60, 225), ['1:00', '3:45']);
    assert.deepEqual(tick(player, audio, element, 61, 225), ['1:01', '3:45']);
});

test('seeking a paused track back to the start resets the elapsed time', () => {
    const {player, audio, element} = loadPlayer();
    assert.deepEqual(tick(player, audio, element, 92, 225), ['1:32', '3:45']);
    assert.deepEqual(tick(player, audio, element, 0, 225), ['0:00', '3:45']);
    assert.deepEqual(tick(player, audio, element, 1, 225), ['0:01', '3:45']);
});

test('loading a new track does not keep the previous track times', () => {
    const {player, audio, element} = loadPlayer();
    assert.deepEqual(tick(player, audio, element, 200, 225), ['3:20', '3:45']);
    assert.deepEqual(tick(player, audio, element, 0, NaN), ['0:00', '0:00']);
    assert.deepEqual(tick(player, audio, element, 0, 61), ['0:00', '1:01']);
});
