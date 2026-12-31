"""Optional browser smoke tests. Start the site locally before running.
Install: python -m pip install playwright; python -m playwright install chromium
Run: python qa/browser_check.py http://localhost:8080
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080").rstrip("/")
screens = Path(__file__).parent / "screenshots"
screens.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (375, 768, 1024, 1440):
        page = browser.new_page(viewport={"width": width, "height": 980})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        expect(page.get_by_role("heading", name="Your staff team. Finally organized.")).to_be_visible()
        page.locator("#preview-nav button[data-tab=tasks]").click()
        page.get_by_role("button", name="Verify", exact=True).click()
        expect(page.locator("#preview-content")).to_contain_text("Verified")
        page.screenshot(path=str(screens / f"home-{width}.png"), full_page=True)
        requests = []
        page.on("request", lambda r: requests.append(r.url))
        page.goto(url + "/demo?view=tasks")
        expect(page.get_by_role("heading", name="Assignments", exact=True)).to_be_visible()
        page.get_by_role("button", name="Board view").click()
        expect(page.get_by_text("In review", exact=True)).to_be_visible()
        page.get_by_role("button", name="Check staff reports").click()
        page.get_by_role("button", name="Verify", exact=True).click()
        page.get_by_label("Reason / evidence").fill("Checked sample proof")
        page.get_by_role("button", name="Save changes").click()
        expect(page.get_by_role("status").filter(has_text="Demo changes saved")).to_be_visible()
        page.screenshot(path=str(screens / f"demo-{width}.png"), full_page=True)
        assert not any("/api/" in request or "/auth/" in request for request in requests), requests
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.close()
    browser.close()
print("All browser smoke checks passed.")
