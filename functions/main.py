"""HTTP entry points for the four tool functions (Cloud Run functions, gen2, Python 3.12).

One source folder, four functions: deploy_all.sh deploys each with its own
--entry-point. The catalog JSON is copied into ./data at deploy time.

Every function takes a JSON body (POST) or query string (GET), returns compact
JSON, and answers bad input with HTTP 400 {"error": "..."}.
"""
from __future__ import annotations

import json
import logging
import os
import time
from pathlib import Path

import functions_framework

import logic as L
from logic import BadRequest, Catalog, run_tool

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("re-tools")

CATALOG = Catalog.load(os.environ.get("CATALOG_DATA_DIR") or Path(__file__).parent / "data")

PROJECT_ID = os.environ.get("PROJECT_ID", "")
SEARCH_LOCATION = os.environ.get("SEARCH_DATASTORE_LOCATION", "global")
DATASTORE_ID = os.environ.get("CATALOG", "")
ENGINE_ID = os.environ.get("SEARCH_ENGINE_ID", "")

_search_client = None


def _payload(request) -> dict:
    if request.method == "GET":
        d = request.args.to_dict()
        if "ids" in d:
            d["ids"] = [x for x in d["ids"].split(",") if x]
        return d
    body = request.get_json(silent=True)
    if body is None:
        raise BadRequest("send a JSON body with Content-Type: application/json")
    return body


def _respond(name: str, request, fn) -> tuple:
    t0 = time.time()
    try:
        out = fn(_payload(request))
        status = 200
    except BadRequest as e:
        out, status = {"error": str(e)}, 400
    except Exception:  # pragma: no cover - logged for Cloud Logging
        log.exception("tool %s failed", name)
        out, status = {"error": "internal error"}, 500
    ms = int((time.time() - t0) * 1000)
    log.info(json.dumps({"tool": name, "status": status, "ms": ms, "total": out.get("total") if isinstance(out, dict) else None}))
    return json.dumps(out, ensure_ascii=False), status, {"Content-Type": "application/json; charset=utf-8"}


@functions_framework.http
def search_products(request):
    return _respond("search_products", request, lambda d: run_tool(CATALOG, "search_products", d))


@functions_framework.http
def get_product(request):
    return _respond("get_product", request, lambda d: run_tool(CATALOG, "get_product", d))


@functions_framework.http
def store_info(request):
    return _respond("store_info", request, lambda d: run_tool(CATALOG, "store_info", d))


def _agent_search_ids(query: str) -> list[str] | None:
    """Ranked product ids from Agent Search, or None if not configured / failing."""
    global _search_client
    if not (PROJECT_ID and (DATASTORE_ID or ENGINE_ID)):
        return None
    try:
        from google.cloud import discoveryengine_v1 as de  # imported lazily: keeps cold start small for other tools

        if _search_client is None:
            _search_client = de.SearchServiceClient()
        if ENGINE_ID:
            serving = f"projects/{PROJECT_ID}/locations/{SEARCH_LOCATION}/collections/default_collection/engines/{ENGINE_ID}/servingConfigs/default_search"
        else:
            serving = f"projects/{PROJECT_ID}/locations/{SEARCH_LOCATION}/collections/default_collection/dataStores/{DATASTORE_ID}/servingConfigs/default_config"
        resp = _search_client.search(de.SearchRequest(serving_config=serving, query=query, page_size=25))
        ids = []
        for r in resp.results:
            sd = dict(r.document.struct_data or {})
            pid = sd.get("product_id") or sd.get("id") or r.document.id
            if pid:
                ids.append(str(pid))
        return ids
    except Exception:
        log.exception("agent search failed; falling back to local ranking")
        return None


@functions_framework.http
def search_catalog(request):
    def go(d: dict) -> dict:
        args = L.validate_search_catalog(CATALOG, d)
        return L.search_catalog(CATALOG, args, ranked_ids=_agent_search_ids(args["query"]))

    return _respond("search_catalog", request, go)
