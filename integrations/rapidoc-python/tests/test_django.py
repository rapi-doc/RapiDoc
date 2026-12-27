import os
import types

import pytest

django = pytest.importorskip("django")

from django.conf import settings

os.environ.setdefault("NINJA_SKIP_REGISTRY", "yes")
if not settings.configured:
    settings.configure(
        SECRET_KEY="test",
        ALLOWED_HOSTS=["testserver"],
        ROOT_URLCONF=__name__,
        MIDDLEWARE=[],
        DATABASES={},
        INSTALLED_APPS=[
            "django.contrib.contenttypes",
            "django.contrib.auth",
            "rest_framework",
            "drf_spectacular",
        ],
        REST_FRAMEWORK={"DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema"},
        SPECTACULAR_SETTINGS={"TITLE": "Pets"},
    )
    django.setup()

from django.test import Client
from django.test.utils import override_settings
from django.urls import include, path, reverse_lazy

from rapidoc import contract, rapidoc_manifest, rapidoc_version
from rapidoc.django import rapidoc_urls

urlpatterns = []


def client(patterns, **kwargs):
    """A test client on a URLconf of its own."""
    urlconf = types.ModuleType("urls")
    urlconf.urlpatterns = patterns
    override = override_settings(ROOT_URLCONF=urlconf)
    override.enable()
    client.overrides.append(override)
    return Client(**kwargs)


client.overrides = []


@pytest.fixture(autouse=True)
def _restore_urlconf():
    yield
    while client.overrides:
        client.overrides.pop().disable()


def test_serves_the_contracts_host_page():
    response = client(
        rapidoc_urls(spec_url="/openapi.json", options={"render_style": "focused"})
    ).get("/docs")
    assert response.status_code == 200
    assert response["content-type"] == "text/html; charset=utf-8"
    assert response.content.decode() == contract.render_host_page(
        {"specUrl": "/openapi.json", "options": {"render-style": "focused"}}
    )


def test_finds_the_page_with_a_trailing_slash_too():
    c = client(rapidoc_urls(ui_path="reference/", spec_url="/openapi.json"))
    assert c.get("/reference/").content == c.get("/reference").content
    assert 'src="/reference/rapidoc-min.js"' in c.get("/reference/").content.decode()


def test_serves_the_oauth_return_page_the_bundle_and_its_license():
    c = client(rapidoc_urls(spec_url="/openapi.json"))
    assert (
        c.get("/docs/oauth-receiver.html").content.decode() == contract.render_oauth_receiver_page()
    )

    bundle = c.get("/docs/rapidoc-min.js")
    assert bundle.status_code == 200
    assert bundle["content-type"] == "text/javascript; charset=utf-8"
    assert len(bundle.content) == rapidoc_manifest()["files"]["rapidoc-min.js"]["bytes"]

    license_file = c.get("/docs/rapidoc-min.js.LICENSE.txt")
    assert license_file.content.decode().startswith(
        "Third-party software bundled in rapidoc-min.js"
    )


def test_serves_the_language_pack_of_the_page():
    pack = rapidoc_manifest()["files"].get("lang/de.js")
    if not pack:
        pytest.skip("this rapidoc release has no language packs")
    c = client(rapidoc_urls(spec_url="/openapi.json", options={"language": "de"}))
    response = c.get("/docs/lang/de.js")
    assert response["content-type"] == "text/javascript; charset=utf-8"
    assert len(response.content) == pack["bytes"]
    assert c.get("/docs/lang/fr.js").status_code == 404


def test_answers_304_when_the_browser_already_has_the_bundle():
    c = client(rapidoc_urls(spec_url="/openapi.json"))
    etag = c.get("/docs/rapidoc-min.js")["etag"]
    assert rapidoc_manifest()["files"]["rapidoc-min.js"]["integrity"] in etag
    for header in (etag, f"W/{etag}", f'"other", W/{etag} , "more"', "*"):
        again = c.get("/docs/rapidoc-min.js", headers={"if-none-match": header})
        assert again.status_code == 304, header
        assert again.content == b""
        assert again["etag"] == etag
    for header in ('"other"', etag.strip('"')):
        assert c.get("/docs/rapidoc-min.js", headers={"if-none-match": header}).status_code == 200


def test_has_the_browser_revalidate_and_forbids_content_sniffing():
    c = client(rapidoc_urls(spec_url="/openapi.json"))
    for url in ("/docs", "/docs/rapidoc-min.js", "/docs/oauth-receiver.html"):
        response = c.get(url)
        assert response["cache-control"] == "no-cache", url
        assert response["x-content-type-options"] == "nosniff", url


def test_answers_get_and_head_only():
    c = client(rapidoc_urls(spec_url="/openapi.json"))
    assert c.head("/docs").status_code == 200
    assert c.post("/docs").status_code == 405
    assert c.post("/docs/rapidoc-min.js").status_code == 405


def test_needs_a_spec_url_or_a_spec():
    with pytest.raises(ValueError, match="spec_url"):
        rapidoc_urls()
    with pytest.raises(ValueError, match="spec_url"):
        rapidoc_urls(spec_url="")
    assert rapidoc_urls(spec={"openapi": "3.1.0"})


def test_returns_no_patterns_when_disabled():
    assert rapidoc_urls(enabled=False) == []
    assert client([path("", include(rapidoc_urls(enabled=False)))]).get("/docs").status_code == 404


def test_puts_the_include_prefix_into_the_page_and_not_into_the_spec_url():
    c = client([path("api/v1/", include(rapidoc_urls(spec_url="/api/v1/schema/")))])
    page = c.get("/api/v1/docs").content.decode()
    assert 'src="/api/v1/docs/rapidoc-min.js"' in page
    assert 'oauth-receiver="/api/v1/docs/oauth-receiver.html"' in page
    assert 'spec-url="/api/v1/schema/"' in page
    receiver = c.get("/api/v1/docs/oauth-receiver.html").content.decode()
    assert 'src="/api/v1/docs/rapidoc-min.js"' in receiver
    assert c.get("/api/v1/docs/rapidoc-min.js").status_code == 200


def test_puts_the_script_prefix_into_the_page_and_the_spec_url():
    c = client(rapidoc_urls(spec_url="/openapi.json"))
    page = c.get("/docs", SCRIPT_NAME="/gateway").content.decode()
    assert 'src="/gateway/docs/rapidoc-min.js"' in page
    assert 'spec-url="/gateway/openapi.json"' in page
    assert 'oauth-receiver="/gateway/docs/oauth-receiver.html"' in page


def test_takes_a_lazy_url_as_it_is():
    schema = path("api/schema/", lambda request: None, name="schema")
    c = client([schema, *rapidoc_urls(spec_url=reverse_lazy("schema"))])
    assert 'spec-url="/api/schema/"' in c.get("/docs").content.decode()


def test_serves_at_the_site_root_and_at_the_root_of_an_include():
    c = client(rapidoc_urls(ui_path="/", spec_url="/openapi.json"))
    assert 'src="/rapidoc-min.js"' in c.get("/").content.decode()
    assert c.get("/rapidoc-min.js").status_code == 200

    c = client([path("v1/", include(rapidoc_urls(ui_path="", spec_url="/openapi.json")))])
    assert c.get("/v1/docs").status_code == 200, "an empty ui_path is the default"
    c = client([path("v1/", include(rapidoc_urls(ui_path="/", spec_url="/openapi.json")))])
    page = c.get("/v1/").content.decode()
    assert 'src="/v1/rapidoc-min.js"' in page
    assert 'oauth-receiver="/v1/oauth-receiver.html"' in page


def test_takes_the_options_of_every_integration():
    spec = {"openapi": "3.1.0", "info": {"title": "Inline", "version": "1"}, "paths": {}}
    c = client(
        rapidoc_urls(
            spec=spec,
            title="Reference",
            assets={"script_url": "/static/rapidoc-min.js"},
            options={"allow_try": False, "schemaExpandLevel": 2},
            css="body{color:red}",
            lang="",
            nonce=lambda request: request.headers.get("x-nonce"),
        )
    )
    page = c.get("/docs", headers={"x-nonce": "abc"}).content.decode()
    assert '<script type="module" src="/static/rapidoc-min.js" nonce="abc"></script>' in page
    assert "<title>Reference</title>" in page
    assert '"title":"Inline"' in page
    assert 'allow-try="false"' in page
    assert 'schema-expand-level="2"' in page
    assert "body{color:red}" in page
    assert '<html lang="en">' in page
    assert "spec-url" not in page
    assert c.get("/docs/rapidoc-min.js").status_code == 404, "the bundle is not served"


def test_loads_the_pinned_version_from_the_cdn_when_asked():
    c = client(rapidoc_urls(spec_url="/openapi.json", assets="cdn"))
    page = c.get("/docs").content.decode()
    assert f"https://cdn.jsdelivr.net/npm/rapidoc@{rapidoc_version()}/dist/rapidoc-min.js" in page
    assert c.get("/docs/rapidoc-min.js").status_code == 404
    assert c.get("/docs/oauth-receiver.html").status_code == 200, "same origin"


def test_reads_the_schema_of_drf_spectacular():
    from drf_spectacular.views import SpectacularAPIView
    from rest_framework.decorators import api_view
    from rest_framework.response import Response

    @api_view(["GET"])
    def pets(request):
        return Response([])

    c = client(
        [
            path("api/pets/", pets),
            path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
            *rapidoc_urls(spec_url=reverse_lazy("schema")),
        ]
    )
    page = c.get("/docs").content.decode()
    assert 'spec-url="/api/schema/"' in page
    schema = c.get("/api/schema/", headers={"accept": "application/json"}).json()
    assert schema["info"]["title"] == "Pets"
    assert "/api/pets/" in schema["paths"]
    assert "/docs" not in schema["paths"], "the reference is not in the schema"


def test_reads_the_openapi_document_of_django_ninja():
    from ninja import NinjaAPI

    api = NinjaAPI(title="Pets", urls_namespace="pets-api", docs_url=None)

    @api.get("/pets")
    def pets(request):
        return []

    c = client([path("api/", api.urls), *rapidoc_urls(spec_url="/api/openapi.json")])
    assert 'spec-url="/api/openapi.json"' in c.get("/docs").content.decode()
    schema = c.get("/api/openapi.json").json()
    assert schema["info"]["title"] == "Pets"
    assert list(schema["paths"]) == ["/api/pets"]
