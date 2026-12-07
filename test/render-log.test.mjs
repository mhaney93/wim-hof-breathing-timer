import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('const LOG_KEY'), html.indexOf('renderLog();\nsyncLog();'));

function setup() {
    const els = { logYesterdayLabel: { textContent: 'Yesterday' }, logYesterday: { textContent: '—' } };
    const document = { getElementById: id => els[id] };
    const localStorage = { getItem: () => null, setItem() {} };
    const api = new Function('document', 'localStorage', `${src}; return { renderLog, mergeLogs };`)(document, localStorage);
    return { els, ...api };
}

const DAY = 864e5;

test('yesterday has a session: labelled Yesterday with its time', () => {
    const { els, renderLog, mergeLogs } = setup();
    renderLog(mergeLogs([], [{ t: Date.now() - DAY, secs: 100, left: 35 }]));
    assert.equal(els.logYesterdayLabel.textContent, 'Yesterday');
    assert.equal(els.logYesterday.textContent, '0:35 left');
});

// Yesterday skipped; the last session was `ago` days back (the entry reaches the client via sync, so it goes through mergeLogs).
for (const ago of [3, 10, 20, 29]) {
    test(`yesterday skipped, last session ${ago} days ago: shows that time with a date label`, () => {
        const { els, renderLog, mergeLogs } = setup();
        renderLog(mergeLogs([], [{ t: Date.now() - ago * DAY, secs: 100, left: 35 }]));
        assert.notEqual(els.logYesterdayLabel.textContent, 'Yesterday');
        assert.equal(els.logYesterday.textContent, '0:35 left');
    });
}
