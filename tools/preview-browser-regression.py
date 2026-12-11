#!/usr/bin/env python3
"""Offline full-page regression. Requires an already installed Playwright and Chromium."""
import argparse
import json
from html import escape
import re
import shutil
import subprocess
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

PATH = '/_test/preview'
BASE = 1796990400000


def stamp(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def payload(group, ms):
    yt = group <= 16
    size = 4 if yt else 2 if group == 20 else 3
    platform = 'youtube' if yt else 'twitch'
    offset = (group - 1) * 4 if yt else (group - 17) * 3
    sources = [dict(id=('UC' + str(offset+i).zfill(22)) if yt else 'fixture_t' + str(offset+i),
                    name=f'Fixture {platform} {offset+i}', platform=platform, status='ok', diagnostic='')
               for i in range(size)]
    items = []
    for i in range(65 if yt else 8 if group == 20 else 2):
        c = sources[i % size]
        key = str(group * 1000 + i).zfill(11)
        state = ['live', 'upcoming', 'unknown'][i] if group == 1 and i < 3 else 'video' if yt else 'vod'
        title = 'Fixture <script>window.injected=1</script>' if group == 1 and i == 3 else f'Fixture G{group} I{i}'
        items.append(dict(id='youtube-' + key if yt else 'twitch-video-' + str(int(key)),
                          sourceId=c['id'], platform=platform, name=c['name'], title=title, state=state,
                          date=stamp(ms), url='https://www.youtube.com/watch?v=' + key if yt else 'https://www.twitch.tv/videos/' + str(int(key))))
    return dict(group=group, checkedAt=stamp(ms), sources=sources, items=items)


class Session:
    def __init__(self, browser, fixture):
        self.ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, service_workers='block', color_scheme='dark')
        self.page = self.ctx.new_page()
        self.page.set_default_timeout(10000)
        self.fixture = fixture
        self.calls, self.unexpected, self.errors, self.console = [], [], [], []
        self.attempts = Counter()
        self.fresh, self.overrides = {}, {}
        self.now = BASE
        self.ctx.route('**/*', self.block_request)
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.on('console', lambda msg: self.console.append((msg.type, msg.text)))
        self.page.expose_function('__fixtureFetch', self.mock_fetch)
        # No navigation/server is needed. The complete generated document is rendered by Chromium.
        # Meta CSP enforces the applicable response directives; frame-ancestors is header-only.
        self.page.evaluate(f"""window.__fixtureClock={{now:{BASE},ticks:[]}};
        Date.now=()=>window.__fixtureClock.now;
        window.setInterval=(fn,ms)=>{{window.__fixtureClock.ticks.push([fn,ms]);return window.__fixtureClock.ticks.length}};
        window.fetch=async (url,opt)=>{{const r=await window.__fixtureFetch(url,opt);return new Response(JSON.stringify(r.body),{{status:r.status,headers:{{'Content-Type':'application/json'}}}})}};void 0;""")
        headers = {k.lower(): v for k, v in fixture['headers'].items()}
        csp = '; '.join(x.strip() for x in headers['content-security-policy'].split(';') if not x.strip().startswith('frame-ancestors'))
        html = fixture['html'].replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' + escape(csp, quote=True) + '">', 1)
        assert html != fixture['html']
        self.page.set_content(html, wait_until='domcontentloaded')
        expect(self.loc('full-load')).to_be_enabled()

    def block_request(self, route):
        self.unexpected.append((route.request.method, route.request.url))
        route.abort()

    def mock_fetch(self, url, opt):
        u = urlsplit(url)
        query = parse_qs(u.query, keep_blank_values=True)
        if (not u.scheme and not u.netloc and u.path == PATH and not u.fragment
                and opt == {'method': 'GET', 'credentials': 'same-origin', 'cache': 'no-store', 'redirect': 'error'}
                and set(query) == {'batch', 'persist', 'group', 'snapshot'} and query['batch'] == ['lean']
                and query['persist'] == ['1'] and query['snapshot'] == ['1'] and len(query['group']) == 1
                and re.fullmatch(r'[1-9]|1[0-9]|20', query['group'][0])):
            group = int(query['group'][0])
            self.calls.append((group, opt['method']))
            self.attempts[group] += 1
            ms = self.fresh.get(group, BASE)
            status, body = (404, {'code': 'snapshot_expired'}) if self.now - ms > 86400000 else (200, payload(group, ms))
            if group in self.overrides:
                status, body = self.overrides[group](status, body, self.attempts[group])
            return dict(status=status, body=body)
        self.unexpected.append((opt.get('method'), url))
        return dict(status=403, body={'code': 'fixture_request_denied'})

    def loc(self, id):
        return self.page.locator('#' + id)

    def click(self, id):
        self.loc(id).click()

    def contains(self, id, text):
        expect(self.loc(id)).to_contain_text(text)

    def advance(self, ms, foreground=False):
        self.now += ms
        self.page.evaluate("""([now,foreground])=>{window.__fixtureClock.now=now;if(foreground)document.dispatchEvent(new Event('visibilitychange'));else for(const [fn] of window.__fixtureClock.ticks)fn()}""", [self.now, foreground])

    def done(self):
        expect(self.loc('full-load')).to_be_enabled()
        assert not self.unexpected, self.unexpected
        assert not self.errors, self.errors
        assert all(m == 'GET' for _, m in self.calls)
        assert not any('Content Security Policy' in msg or 'violates the following' in msg for _, msg in self.console), self.console

    def close(self):
        self.ctx.close()


def run(browser, fixture):
    s = Session(browser, fixture)
    p = s.page
    try:
        assert not s.calls
        assert not s.loc('full-admin').evaluate('(e)=>e.open')
        s.contains('full-status', '20 Gruppen nicht geladen')
        p.keyboard.press('Tab')
        expect(p.locator('.skip')).to_be_focused()
        p.keyboard.press('Enter')
        expect(s.loc('preview-main')).to_be_focused()
        s.done()
        print('PASS initial page, collapsed admin, skip link, zero snapshot calls')

        s.click('full-load')
        s.contains('full-status', '20/20 Gruppen · 75/75 ok')
        s.done()
        assert s.calls == [(g, 'GET') for g in range(1, 21)]
        expect(s.loc('full-metric-items')).to_have_text('1.054')
        expect(s.loc('full-feed').locator('article')).to_have_count(100)
        assert p.locator('[id]').evaluate_all('(es)=>new Set(es.map(e=>e.id)).size===es.length')
        s.loc('full-search').fill('<script>')
        expect(s.loc('full-feed').locator('article')).to_have_count(1)
        assert p.locator('script').count() == 1 and p.evaluate('typeof window.injected') == 'undefined'
        expect(s.loc('full-feed').locator('h2')).to_have_text('Fixture <script>window.injected=1</script>')
        s.click('full-reset')
        print('PASS 20 local snapshot responses, 75 profiles, 1054 items, escaped markup')

        for state, count in [('live', 1), ('upcoming', 1), ('video', 1037), ('vod', 14)]:
            s.click('full-quick-' + state)
            s.contains('full-count', f'von {count:,}'.replace(',', '.'))
            expect(s.loc('full-state')).to_have_value(state)
            expect(s.loc('full-quick-' + state)).to_have_attribute('aria-pressed', 'true')
        s.loc('full-platform').select_option('youtube')
        expect(s.loc('full-empty')).to_be_visible()
        s.loc('full-platform').select_option('twitch')
        expect(s.loc('full-feed').locator('article')).to_have_count(14)
        expect(s.loc('full-feed').locator('.platform-twitch')).to_have_count(14)
        s.loc('full-state').select_option('unknown')
        expect(s.loc('full-empty')).to_be_visible()
        s.loc('full-platform').select_option('youtube')
        expect(s.loc('full-feed').locator('article')).to_have_count(1)
        s.loc('full-reset').press('Enter')
        expect(s.loc('full-search')).to_be_focused()
        s.loc('full-search').fill('   ')
        expect(s.loc('full-reset')).to_be_enabled()
        s.loc('full-reset').press('Enter')
        expect(s.loc('full-search')).to_have_value('')
        s.loc('full-channel').select_option('youtube:UC' + '0'*22)
        assert s.loc('full-feed').locator('article').count() == 17
        s.click('full-reset')
        assert len(s.calls) == 20
        print('PASS all quick filters, combined platform/channel/search, empty state and reset')

        for theme in ['light', 'dark', 'auto']:
            s.loc('preview-theme').select_option(theme)
            expect(p.locator('html')).to_have_attribute('data-theme', theme)
            for width, height in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 720)]:
                p.set_viewport_size({'width': width, 'height': height})
                sizes = p.evaluate('({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,cols:getComputedStyle(document.querySelector("#full-feed")).gridTemplateColumns.split(" ").length})')
                assert sizes['scroll'] <= sizes['client'], (theme, width, sizes)
                assert sizes['cols'] == (3 if width == 1440 else 2 if width >= 768 else 1), (theme, width, sizes)
        p.set_viewport_size({'width': 1440, 'height': 900})
        assert 'system-ui' in p.locator('body').evaluate('(e)=>getComputedStyle(e).fontFamily')
        assert len(s.calls) == 20
        print('PASS 15 theme/viewport combinations, no horizontal overflow, responsive columns')

        s.loc('full-more').press('Enter')
        expect(s.loc('full-feed').locator('article')).to_have_count(200)
        expect(s.loc('full-feed').locator('article').nth(100).locator('a')).to_be_focused()
        link = s.loc('full-feed').locator('article').nth(2).locator('a')
        expect(link).to_have_attribute('rel', 'noopener noreferrer')
        assert link.get_attribute('aria-label').startswith('Zur Originalquelle: Fixture')
        link.focus()
        p.evaluate('window.__savedFocus=document.activeElement')
        s.advance(60000)
        assert p.evaluate('document.activeElement===window.__savedFocus')
        s.advance(840000)
        expect(s.loc('full-metric-live')).to_have_text('1')
        expect(s.loc('full-metric-upcoming')).to_have_text('1')
        s.advance(1, foreground=True)
        expect(s.loc('full-metric-live')).to_have_text('0')
        expect(s.loc('full-metric-upcoming')).to_have_text('0')
        expect(s.loc('full-metric-items')).to_have_text('1.052')
        assert p.evaluate('document.activeElement.getAttribute("aria-label")===window.__savedFocus.getAttribute("aria-label")')
        assert len(s.calls) == 20
        print('PASS keyboard pagination, focus, exact 15-minute boundary and foreground expiry')

        s.advance(86400000 - 900001)
        s.contains('full-status', '20/20 Gruppen')
        s.advance(1, foreground=True)
        s.contains('full-status', '0/20 Gruppen')
        s.contains('full-status', '20 Gruppen nicht geladen')
        s.contains('full-status', '20 abgelaufen')
        expect(s.loc('full-count')).to_be_focused()
        expect(s.loc('full-metric-items')).to_have_text('0')
        p.locator('#full-admin > summary').click()
        expect(s.loc('full-retry')).to_be_enabled()
        expect(s.loc('full-group-5')).to_have_text('YT 5 · abgelaufen')
        s.contains('full-diagnostics', 'lokal abgelaufen')
        assert len(s.calls) == 20
        s.click('full-group-5')
        s.done()
        expect(s.loc('full-group-5')).to_have_text('YT 5 · abgelaufen')
        assert s.calls[-1:] == [(5, 'GET')] and len(s.calls) == 21
        s.fresh[5] = s.now
        s.click('full-group-5')
        s.contains('full-status', '1/20 Gruppen · 4/75 ok')
        s.contains('full-status', '19 abgelaufen')
        expect(s.loc('full-group-5')).to_have_text('YT 5 · gespeichert')
        s.done()
        assert len(s.calls) == 22
        print('PASS exact 24-hour boundary, truthful expired labels, no auto-fetch, manual recovery')
    finally:
        s.close()

    s = Session(browser, fixture)
    try:
        def bad_url(status, body, attempt):
            body['items'][0]['url'] = 'javascript:window.injected=1'
            return status, body
        def bad_status(status, body, attempt):
            body['sources'][0]['status'] = 'fake'
            return status, body
        def bad_name(status, body, attempt):
            body['items'][0]['name'] = 'Not the source'
            return status, body
        s.overrides.update({1: bad_url, 2: bad_status, 3: bad_name,
                            6: lambda status, body, attempt: (503, {'code': 'storage_read_failed'}) if attempt == 1 else (status, body)})
        s.page.locator('#full-admin > summary').click()
        for g in [1, 2, 3]:
            s.click('full-group-' + str(g))
            s.done()
            expect(s.loc('full-group-' + str(g))).to_contain_text('erneut laden')
        expect(s.loc('full-metric-items')).to_have_text('0')
        s.contains('full-status', '20 Gruppen nicht geladen')
        s.contains('full-diagnostics', 'Gruppeninhalt ungültig')
        s.click('full-group-6')
        s.done()
        expect(s.loc('full-group-6')).to_contain_text('gespeichert')
        s.contains('full-diagnostics', '2 Versuche')
        assert s.calls == [(1, 'GET'), (2, 'GET'), (3, 'GET'), (6, 'GET'), (6, 'GET')]
        assert s.page.evaluate('typeof window.injected') == 'undefined'
        print('PASS malformed URL/status/source rejected; bounded transient GET retry')
    finally:
        s.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fixture', type=Path, help='Previously generated local JSON fixture; never a URL')
    parser.add_argument('--chromium', help='Path to existing Chromium executable')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    raw = args.fixture.read_text(encoding='utf-8') if args.fixture else subprocess.check_output(['node', str(root / 'tools' / 'preview-browser-fixture.mjs')], cwd=root, text=True, encoding='utf-8')
    fixture = json.loads(raw)
    headers = {k.lower(): v for k, v in fixture['headers'].items()}
    assert fixture['status'] == 200 and headers['cache-control'] == 'no-store'
    assert "font-src 'none'" in headers['content-security-policy'] and "connect-src 'self'" in headers['content-security-policy']
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium or shutil.which('chromium') or shutil.which('chromium-browser'), headless=True,
                                     args=['--no-sandbox', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND', '--no-proxy-server'])
        try:
            print('Chromium', browser.version)
            run(browser, fixture)
        finally:
            browser.close()
    print('7 full-page scenarios passed; all requests intercepted, zero external requests permitted')


if __name__ == '__main__':
    main()
