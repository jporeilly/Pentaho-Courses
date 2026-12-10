# =============================================================================
# agent.py — Maintenance Assessment Agent
# Agent as a Service  |  Pentaho Academy
#
# Single endpoint: POST /assess
# Receives: log_id, asset_id, log_text, history (list of {logged_at, log_text})
# Returns:  priority, fault_type, pattern, assessment, confidence
#
# Run, from the agent-maintenance folder (the one that holds this agent folder):
#   python -m venv .venv
#   .\.venv\Scripts\python -m pip install -r requirements.txt
#   .\.venv\Scripts\python -m uvicorn agent.agent:app --host 127.0.0.1 --port 8000
# =============================================================================

import os
import logging
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

# ── Configuration ─────────────────────────────────────────────────────────────
MODEL_URL   = os.getenv("AGENT_MODEL_URL",   "http://localhost:11434/api/generate")
MODEL_NAME  = os.getenv("AGENT_MODEL_NAME",  "gemma4:12b")
TEMPERATURE = float(os.getenv("AGENT_TEMPERATURE", "0.1"))
TIMEOUT     = int(os.getenv("AGENT_TIMEOUT",       "120"))
MAX_RETRIES = int(os.getenv("AGENT_MAX_RETRIES",   "2"))

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("maintenance-agent")

app = FastAPI(title="Maintenance Assessment Agent", version="1.0.0")


# ── Pydantic models ───────────────────────────────────────────────────────────
class HistoryEntry(BaseModel):
    logged_at: str
    log_text:  str

class AssessRequest(BaseModel):
    log_id:   str
    asset_id: str
    log_text: str
    history:  list[HistoryEntry]

Priority = Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
Pattern  = Literal["RECURRENCE", "ESCALATION", "NEW_FAULT", "NORMAL_VARIATION"]


class Assessment(BaseModel):
    """What the model must answer. Its JSON schema goes to Ollama as
    "format", so Ollama only lets the model write JSON of this shape:
    these five keys, and priority and pattern from their lists."""
    priority:   Priority
    fault_type: str   # descriptive snake_case label
    pattern:    Pattern
    assessment: str   # one-to-two sentence explanation
    confidence: int   # 0-100


ASSESSMENT_SCHEMA = Assessment.model_json_schema()


class AssessResponse(BaseModel):
    log_id:     str
    asset_id:   str
    priority:   Priority
    fault_type: str
    pattern:    Pattern
    assessment: str
    confidence: int


# ── Prompt builder ────────────────────────────────────────────────────────────
def build_prompt(req: AssessRequest) -> str:
    """
    Build the assessment prompt.

    History is presented BEFORE the current entry, oldest first.

    Key prompt design decisions:
    - The JSON shape is enforced by Ollama (ASSESSMENT_SCHEMA), so the prompt
      only says what each key means.
    - Priority rules use ANY-condition CRITICAL with explicit numeric example.
    - HIGH rule includes explicit symptom-type equivalences.
    """
    if req.history:
        hist_lines = []
        for i, h in enumerate(req.history, 1):
            hist_lines.append(f"  {i}. [{h.logged_at}] {h.log_text}")
        history_block = (
            f"Prior history for {req.asset_id} (oldest first):\n"
            + "\n".join(hist_lines)
        )
    else:
        history_block = (
            f"Prior history for {req.asset_id}: "
            "none (first recorded entry for this asset)"
        )

    return f"""You are a maintenance engineer assistant.
Assess the current log entry for asset {req.asset_id} given its history.
Answer in JSON with these keys:
- priority: CRITICAL, HIGH, MEDIUM or LOW
- fault_type: a descriptive snake_case label, such as bearing_degradation, high_temperature_alarm, valve_sticking or normal_variation
- pattern: RECURRENCE, ESCALATION, NEW_FAULT or NORMAL_VARIATION
- assessment: one or two sentences explaining your reasoning
- confidence: how sure you are, from 0 to 100

Priority rules - check CRITICAL first, then HIGH, then MEDIUM, then LOW:
- CRITICAL: apply if ANY of these are true:
    * a numeric reading exceeds a stated limit (e.g. 94C when limit is 85C)
    * an alarm has been triggered
    * the engineer states the fault is getting worse during the current shift
- HIGH: apply if the current symptom is the same TYPE as any prior history entry,
    even if the exact wording differs. Use these equivalences:
    * vibration on startup = vibration under load = rumble = rougher than usual = same type
    * temperature high = temperature alarm = temperature drift = same type
    * sticking = binding = resistance = same type
    Apply HIGH especially when a repair or replacement appears in the history
    and the same symptom type is now returning.
- MEDIUM: novel symptom with no history entry of the same symptom type,
    requires investigation within 48 hours
- LOW: engineer explicitly states the observation is within normal range
    and no action is needed

Pattern rules - return exactly one value:
- RECURRENCE: the current symptom TYPE matches any prior history entry for this asset
- ESCALATION: the fault is worsening within the current shift
    (same day entries for the same asset, second entry is more severe)
- NEW_FAULT: no prior history entry of the same symptom type exists
- NORMAL_VARIATION: engineer explicitly states normal, no concern raised

{history_block}

Current entry [{req.asset_id}]: {req.log_text}"""


# ── LLM call ──────────────────────────────────────────────────────────────────
async def call_llm(prompt: str) -> str:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        r = await client.post(MODEL_URL, json={
            "model":   MODEL_NAME,
            "prompt":  prompt,
            "stream":  False,
            "format":  ASSESSMENT_SCHEMA,
            # gemma4 thinks before every answer unless told not to: seconds
            # of reasoning per log entry, which this rule-following task
            # does not need. A model that cannot think ignores the setting.
            "think":   False,
            "options": {
                "temperature": TEMPERATURE,
                "num_predict": 300
            }
        })
        r.raise_for_status()
        return r.json()["response"]


# ── Endpoints ─────────────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/assess", response_model=AssessResponse)
async def assess(req: AssessRequest):
    log.info(
        f"Assessing {req.log_id} for {req.asset_id} "
        f"({len(req.history)} history entries)"
    )

    prompt     = build_prompt(req)
    last_error = None

    for attempt in range(MAX_RETRIES + 1):
        try:
            raw = await call_llm(prompt)
            # Ollama held the model to the schema, so this checks, it does
            # not repair. It fails only on an answer cut short by
            # num_predict, which the retry below handles.
            data = Assessment.model_validate_json(raw)
            data.confidence = max(0, min(100, data.confidence))

            return AssessResponse(log_id=req.log_id, asset_id=req.asset_id,
                                  **data.model_dump())

        except ValueError as e:   # pydantic's ValidationError is a ValueError
            last_error = e
            log.warning(f"Attempt {attempt + 1} failed for {req.log_id}: {e}")
            # On retry ask for a shorter answer, the usual cause
            prompt = (
                "Keep the assessment to one or two short sentences.\n\n"
                + build_prompt(req)
            )

        except httpx.HTTPError as e:
            log.error(f"LLM backend error for {req.log_id}: {e}")
            raise HTTPException(
                status_code=502,
                detail=f"LLM backend unavailable: {e}"
            )

    log.error(
        f"All {MAX_RETRIES + 1} attempts failed for {req.log_id}: {last_error}"
    )
    raise HTTPException(
        status_code=500,
        detail=f"Failed after {MAX_RETRIES + 1} attempts: {last_error}"
    )
