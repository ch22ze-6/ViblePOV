"""ViblePOV AI 서버 (선택).

초기에는 Spring Boot에서 VLM API를 직접 호출하고,
전처리·유사 사진 분류 등 Python이 필요해지면 이 서버로 분리한다.
"""

from fastapi import FastAPI

app = FastAPI(title="ViblePOV AI")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
