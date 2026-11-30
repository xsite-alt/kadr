"""IMDb ratings endpoint for an API Gateway HTTP API (payload format 2.0)."""

import json
import logging
import os
import re
from functools import lru_cache

import boto3
from botocore.config import Config

LOGGER = logging.getLogger(__name__)
IMDB_ID = re.compile(r"tt[0-9]{7,12}")


@lru_cache(maxsize=1)
def data_exchange():
    return boto3.client(
        "dataexchange",
        region_name=os.environ.get("IMDB_AWS_REGION", "us-east-1"),
        config=Config(connect_timeout=1.0, read_timeout=2.0, retries={"total_max_attempts": 1}),
    )


def respond(status, data):
    return {
        "statusCode": status,
        "headers": {"content-type": "application/json", "cache-control": "no-store"},
        "body": json.dumps(data),
    }


def lambda_handler(event, context):
    requested = (event.get("queryStringParameters") or {}).get("id")
    if not isinstance(requested, str) or not IMDB_ID.fullmatch(requested):
        return respond(400, {"error": "invalid_imdb_id"})

    query = f'{{ title(id: "{requested}") {{ ratingsSummary {{ aggregateRating }} }} }}'
    try:
        upstream = data_exchange().send_api_asset(
            DataSetId=os.environ["IMDB_DATA_SET_ID"],
            RevisionId=os.environ["IMDB_REVISION_ID"],
            AssetId=os.environ["IMDB_ASSET_ID"],
            Method="POST",
            Path="/v1",
            Body=json.dumps({"query": query}),
            RequestHeaders={"x-api-key": os.environ["IMDB_API_KEY"]},
        )
        payload = json.loads(upstream["Body"])
        if payload.get("errors"):
            return respond(502, {"error": "imdb_request_failed"})
        title = (payload.get("data") or {}).get("title") or {}
        rating = (title.get("ratingsSummary") or {}).get("aggregateRating")
        if type(rating) not in (int, float) or not 1 <= rating <= 10:
            return respond(404, {"error": "rating_not_found"})
        return respond(200, {"rating": rating})
    except Exception as error:
        LOGGER.warning("IMDb request failed: %s", type(error).__name__)
        return respond(502, {"error": "imdb_request_failed"})
