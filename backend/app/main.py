
import asyncio
import ipaddress
import socket
import traceback
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from playwright.async_api import async_playwright, TimeoutError as PlaywrightTimeoutError


app = FastAPI(
    title="ACCESSMIND AI",
    description="AI-Powered Website Accessibility Intelligence Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


AXE_CDN = (
    "https://cdnjs.cloudflare.com/ajax/libs/"
    "axe-core/4.10.3/axe.min.js"
)


class ScanRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2048)


def validate_public_url(url: str):
    parsed = urlparse(url)

    if parsed.scheme not in ("http", "https"):
        raise HTTPException(400, "Only HTTP and HTTPS websites are supported.")

    if not parsed.hostname:
        raise HTTPException(400, "Invalid website URL.")

    if parsed.username or parsed.password:
        raise HTTPException(400, "URLs containing credentials are not allowed.")

    hostname = parsed.hostname

    if hostname.lower() == "localhost":
        raise HTTPException(400, "Local websites cannot be scanned.")

    try:
        addresses = socket.getaddrinfo(
            hostname, None, type=socket.SOCK_STREAM
        )

        for address in addresses:
            ip = ipaddress.ip_address(address[4][0])

            if not ip.is_global:
                raise HTTPException(
                    400,
                    "Private or non-public IP addresses cannot be scanned."
                )

    except socket.gaierror:
        raise HTTPException(400, "Website domain could not be resolved.")

    except ValueError:
        raise HTTPException(400, "Invalid website address.")


def calculate_score(violations):
    weights = {
        "critical": 10,
        "serious": 7,
        "moderate": 4,
        "minor": 2
    }

    penalty = sum(
        weights.get(item["impact"], 3) * item["occurrences"]
        for item in violations
    )

    return max(0, 100 - min(100, penalty))


def categorize_violations(violations):
    categories = {
        "images": 0,
        "color_contrast": 0,
        "keyboard": 0,
        "navigation": 0,
        "forms": 0,
        "other": 0
    }

    for item in violations:
        tags = item.get("tags", [])
        rule_id = item.get("id", "")

        if rule_id == "image-alt":
            categories["images"] += item["occurrences"]

        elif rule_id == "color-contrast":
            categories["color_contrast"] += item["occurrences"]

        elif "keyboard" in tags or "focus" in rule_id:
            categories["keyboard"] += item["occurrences"]

        elif any(
            tag in tags
            for tag in ["region", "landmark-one-main", "bypass"]
        ):
            categories["navigation"] += item["occurrences"]

        elif any(
            word in rule_id
            for word in ["label", "input", "select"]
        ):
            categories["forms"] += item["occurrences"]

        else:
            categories["other"] += item["occurrences"]

    return categories


@app.get("/")
async def root():
    return {
        "project": "ACCESSMIND AI",
        "message": "Accessibility Intelligence API is running",
        "version": "1.0.0"
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "scanner": "Playwright + axe-core",
        "project": "ACCESSMIND AI"
    }


@app.post("/api/v1/scan")
async def scan_website(request: ScanRequest):

    validate_public_url(request.url)

    browser = None

    try:
        async with async_playwright() as playwright:

            browser = await playwright.chromium.launch(
                headless=True
            )

            page = await browser.new_page(
                viewport={
                    "width": 1440,
                    "height": 900
                }
            )

            # Prevent requests to private or local network addresses.
            async def protect_request(route):
                target = route.request.url

                if target.startswith(("data:", "blob:", "about:")):
                    await route.continue_()
                    return

                try:
                    validate_public_url(target)
                    await route.continue_()
                except Exception:
                    await route.abort()

            await page.route("**/*", protect_request)

            await page.goto(
                request.url,
                wait_until="domcontentloaded",
                timeout=30000
            )

            final_url = page.url
            validate_public_url(final_url)

            await page.add_script_tag(url=AXE_CDN)

            results = await page.evaluate("""
                async () => {
                    const result = await axe.run(document);

                    return {
                        violations: result.violations,
                        passes: result.passes.length,
                        incomplete: result.incomplete.length,
                        inapplicable: result.inapplicable.length,
                        title: document.title,
                        images: Array.from(
                            document.querySelectorAll("img")
                        ).map(img => ({
                            src: img.currentSrc || img.src,
                            alt: img.getAttribute("alt")
                        })),
                        headings: Array.from(
                            document.querySelectorAll("h1,h2,h3,h4,h5,h6")
                        ).map(h => ({
                            tag: h.tagName,
                            text: h.innerText.trim()
                        }))
                    };
                }
            """)

            violations = []

            for item in results["violations"]:
                nodes = item.get("nodes", [])

                violations.append({
                    "id": item["id"],
                    "impact": item.get("impact") or "moderate",
                    "description": item["description"],
                    "help": item["help"],
                    "help_url": item["helpUrl"],
                    "tags": item.get("tags", []),
                    "occurrences": len(nodes),
                    "affected_elements": [
                        {
                            "selector": node.get("target", []),
                            "html": node.get("html", "")[:300],
                            "failure_summary": node.get(
                                "failureSummary", ""
                            )
                        }
                        for node in nodes[:5]
                    ]
                })

            score = calculate_score(violations)

            summary = {
                "total_rules_violated": len(violations),
                "total_affected_elements": sum(
                    item["occurrences"] for item in violations
                ),
                "critical": sum(
                    1 for item in violations
                    if item["impact"] == "critical"
                ),
                "serious": sum(
                    1 for item in violations
                    if item["impact"] == "serious"
                ),
                "moderate": sum(
                    1 for item in violations
                    if item["impact"] == "moderate"
                ),
                "minor": sum(
                    1 for item in violations
                    if item["impact"] == "minor"
                )
            }

            categories = categorize_violations(violations)

            return {
                "success": True,
                "website": final_url,
                "title": results["title"],
                "accessibility_score": score,
                "grade": (
                    "Excellent" if score >= 90 else
                    "Good" if score >= 75 else
                    "Needs Improvement" if score >= 50 else
                    "Poor"
                ),
                "summary": summary,
                "categories": categories,
                "violations": violations,
                "checks": {
                    "passed_rules": results["passes"],
                    "incomplete_rules": results["incomplete"],
                    "inapplicable_rules": results["inapplicable"]
                },
                "image_analysis": {
                    "total_images": len(results["images"]),
                    "missing_alt": sum(
                        1 for img in results["images"]
                        if img["alt"] is None or not img["alt"].strip()
                    ),
                    "images": results["images"][:20]
                },
                "heading_structure": results["headings"],
                "notice": (
                    "Automated accessibility analysis. "
                    "Manual testing is also required for full WCAG evaluation."
                )
            }

    except HTTPException:
        raise

    except PlaywrightTimeoutError:
        raise HTTPException(
            504,
            "Website took too long to respond."
        )

    except Exception as error:
        print("\n========== ACCESSMIND SCANNER ERROR ==========")
        traceback.print_exc()
        print("ERROR DETAILS:", repr(error), flush=True)
        print("==============================================\n")

        raise HTTPException(
            500,
            f"Website scanning failed: {type(error).__name__}: {repr(error)}"
        )

    finally:
        if browser:
            await browser.close()
