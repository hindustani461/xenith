"""Isolated UI checks. No model weights, customer records or external calls."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

def check(p):
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page(viewport={'width': 390, 'height': 850})
    page.set_default_timeout(45000)
    errors, sent = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def route(r):
        if r.request.url == 'http://localhost/':
            r.fulfill(path=Path(__file__).resolve().parents[1] / 'index.html', content_type='text/html')
        elif r.request.url == 'http://localhost/api/mitra':
            if r.request.method == 'GET':
                r.fulfill(json={'mitra': True})
            else:
                sent.append(r.request.post_data_json)
                if len(sent) == 1:
                    r.fulfill(json={'answer': 'Abre My orders. <img src=x>'})
                else:
                    r.fulfill(status=503)
        else:
            r.abort()
    page.route('**/*', route)
    page.goto('http://localhost/')

    def action(name):
        page.locator(f'[data-go="{name}"]:visible').first.click()

    def ask(q):
        page.fill('#askForm input', q)
        page.press('#askForm input', 'Enter')
        page.wait_for_function('!mitraSession.request')
        return page.locator('#mitraLog p').last.inner_text()

    def layout():
        for width in (320, 375, 390, 768, 882, 1024, 1340):
            page.set_viewport_size({'width': width, 'height': 850})
            assert page.evaluate('document.body.scrollWidth <= innerWidth'), width
            assert page.evaluate("document.querySelector('.profile').getBoundingClientRect().right<=innerWidth"), width
        page.set_viewport_size({'width': 390, 'height': 850})

    try:
        action('enter:farmer')
        layout()
        action('helpBot')
        assert page.locator('#replyLang option').count() == 16
        assert page.evaluate("""Object.values(mitraPacks).every(pack=>
          coreTopics.every(id=>pack.topics[id].title && pack.topics[id].answer &&
            mitraMatch(pack.topics[id].title,'market').topic===id))""")
        assert '₹20/kg' in ask('टमाटर का भाव कितना है?')
        assert 'New offer' in ask('How do I sell my potatoes?')
        assert 'Receipt' in ask('paise kab milenge')
        page.select_option('#replyLang', 'ur')
        page.click('[data-topic="storage"]')
        assert page.locator('#mitraLog p').last.get_attribute('lang') == 'ur'
        page.locator('[data-chat="jump"]').last.click()
        assert page.evaluate("view==='storage' && role()==='farmer'")
        page.click('.brand')
        action('enter:consumer')
        layout()
        action('saveCrop:0')
        action('savedOnly')
        assert page.locator('.groceryCard').count() == 1
        page.click('.groceryCard [data-go^="add:"]')
        page.click('[data-form="add"] [type="submit"]')
        page.click('[aria-label="Add 1 kg"]')
        assert page.locator('.kgControl').inner_text().strip() == '2 kg'
        page.click('[aria-label="Remove 1 kg"]')
        assert page.locator('.kgControl').inner_text().strip() == '1 kg'
        action('helpBot')
        assert page.locator('#mitraLog p').count() == 1
        assert '₹30/kg' in ask('What is the price of tomatoes?')
        assert 'மையம்' in ask('எனது ஆர்டர் எங்கே?')
        assert 'estado del pedido' in ask('¿Dónde puedo ver mi pedido?')
        assert 'Cancel order' in ask('How do I cancel?')
        assert '5%' in ask('25 kg discount?')
        assert 'heart' in ask('how to save a product?')
        assert 'pickup' in ask('Is home delivery available?')
        assert not sent
        page.select_option('#mitraMode', 'online')
        page.select_option('#replyLang', 'es')
        question = '¿Dónde está mi pedido?'
        assert 'Abre My orders' in ask(question)
        assert page.locator('#mitraLog img').count() == 0
        assert sent == [{'language':'Spanish', 'audience':'consumer',
                          'messages':[{'role':'user', 'content':question}]}]
        assert 'My orders' in ask('track order')
        assert 'AI unavailable' in page.locator('#mitraLog').inner_text()
        page.click('[data-chat="clear"]')
        assert page.locator('#mitraLog p').count() == 1
        assert not errors, errors
        print('Multilingual help, AI opt-in and fallback, role changes, layouts, saved items and basket PASS')
    finally:
        browser.close()

if __name__ == '__main__':
    with sync_playwright() as playwright:
        check(playwright)
